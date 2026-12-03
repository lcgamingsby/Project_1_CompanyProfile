import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() || '';
const supabasePublishableKey = (
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  ''
).trim();

function detectServiceRoleJwtInFrontend(key) {
  if (!key || typeof key !== 'string') return false;
  if (key.startsWith('sb_secret_')) return true;
  const parts = key.split('.');
  if (parts.length !== 3) return false;
  try {
    const padded = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padLen = (4 - (padded.length % 4)) % 4;
    const payload = JSON.parse(atob(padded + '='.repeat(padLen)));
    return payload?.role === 'service_role' || payload?.role === 'supabase_admin';
  } catch {
    return false;
  }
}

function isValidSupabaseHttpsEndpoint(rawUrl) {
  if (!rawUrl || rawUrl.includes('PROJECT_ID_ANDA')) return false;
  try {
    const parsed = new URL(rawUrl);
    return (
      parsed.protocol === 'https:' &&
      !parsed.username &&
      !parsed.password &&
      (parsed.hostname.endsWith('.supabase.co') || parsed.hostname.endsWith('.supabase.in'))
    );
  } catch {
    return false;
  }
}

const isSecretKeyAccidentallyUsed = detectServiceRoleJwtInFrontend(supabasePublishableKey);
if (isSecretKeyAccidentallyUsed) {
  console.error(
    '[Keamanan Supabase] Jangan pernah gunakan Secret / Service Role Key di frontend! Gunakan Publishable / Anon Key.'
  );
}

export const isSupabaseConfigured = Boolean(
  isValidSupabaseHttpsEndpoint(supabaseUrl) &&
    supabasePublishableKey &&
    !isSecretKeyAccidentallyUsed &&
    !supabasePublishableKey.includes('ISI_PUBLISHABLE_KEY_ANDA') &&
    !supabasePublishableKey.includes('ISI_SUPABASE_ANON_PUBLIC_KEY_ANDA')
);

export function getSupabaseConfigErrorMessage() {
  if (isSecretKeyAccidentallyUsed) {
    return 'Terdeteksi Secret / Service Role Key di frontend. Demi keamanan database, ganti segera dengan Publishable / Anon Key.';
  }
  const missingVars = [];
  if (!isValidSupabaseHttpsEndpoint(supabaseUrl)) {
    missingVars.push('VITE_SUPABASE_URL');
  }
  if (
    !supabasePublishableKey ||
    supabasePublishableKey.includes('ISI_PUBLISHABLE_KEY_ANDA') ||
    supabasePublishableKey.includes('ISI_SUPABASE_ANON_PUBLIC_KEY_ANDA')
  ) {
    missingVars.push('VITE_SUPABASE_PUBLISHABLE_KEY');
  }

  const isLocal =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

  if (isLocal) {
    return `Variabel ${missingVars.join(' dan ') || 'Supabase'} belum terbaca di .env. Pastikan sudah diisi lalu restart terminal npm run dev.`;
  }

  return `Variabel ${missingVars.join(' dan ') || 'Supabase'} belum terbaca di server deployment. Pastikan sudah ditambahkan di Vercel (Settings -> Environment Variables) lalu klik Redeploy.`;
}

const safeSessionStorage =
  typeof window !== 'undefined' && window.sessionStorage ? window.sessionStorage : undefined;

const REQUEST_TIMEOUT_MS = 25000;

const TRANSPORT_BUCKETS = {
  read: {
    timestamps: [],
    maxPerMinute: 160,
    burstLimit: 45,
    burstWindowMs: 5000,
  },
  mutation: {
    timestamps: [],
    maxPerMinute: 35,
    burstLimit: 10,
    burstWindowMs: 4000,
  },
};
let gatewayCooldownUntil = 0;

function classifyTransportRequest(targetUrl, method) {
  const upperMethod = String(method || 'GET').toUpperCase();
  if (
    targetUrl.includes('grant_type=refresh_token') ||
    targetUrl.includes('/auth/v1/logout')
  ) {
    return 'exempt';
  }
  if (upperMethod === 'GET' || upperMethod === 'HEAD' || upperMethod === 'OPTIONS') {
    return 'read';
  }
  if (
    targetUrl.includes('/rpc/admin_list_therapists_mfa_status') ||
    targetUrl.includes('/rpc/sync_customer_records_by_whatsapp')
  ) {
    return 'read';
  }
  return 'mutation';
}

function enforceTransportLayerRateLimit(targetUrl, method) {
  const now = Date.now();
  if (gatewayCooldownUntil > now) {
    const waitSec = Math.max(1, Math.ceil((gatewayCooldownUntil - now) / 1000));
    throw new Error(
      `Lalu lintas ke server sedang ditahan sementara (Rate-Limit Lapis 2 — Gateway Cooldown). Silakan coba lagi dalam ${waitSec} detik.`
    );
  }

  const kind = classifyTransportRequest(targetUrl, method);
  if (kind === 'exempt') return;

  const bucket = TRANSPORT_BUCKETS[kind];
  bucket.timestamps = bucket.timestamps.filter((ts) => now - ts < 60000);

  const recentBurst = bucket.timestamps.filter((ts) => now - ts < bucket.burstWindowMs).length;
  if (recentBurst >= bucket.burstLimit || bucket.timestamps.length >= bucket.maxPerMinute) {
    throw new Error(
      kind === 'mutation'
        ? 'Terlalu banyak permintaan perubahan data ke server dalam waktu singkat (Rate-Limit Lapis 2). Tunggu beberapa detik.'
        : 'Terlalu banyak permintaan jaringan dalam waktu singkat (Rate-Limit Lapis 2). Tunggu beberapa detik.'
    );
  }

  bucket.timestamps.push(now);
}

function parseRetryAfterMs(response) {
  const raw = response?.headers?.get?.('Retry-After');
  if (!raw) return 15000;
  const sec = Number(raw);
  if (Number.isFinite(sec) && sec > 0) {
    return Math.min(120000, Math.max(5000, sec * 1000));
  }
  const parsedDate = Date.parse(raw);
  if (!Number.isNaN(parsedDate)) {
    return Math.min(120000, Math.max(5000, parsedDate - Date.now()));
  }
  return 15000;
}

async function secureSupabaseFetch(input, init = {}) {
  const targetUrl = typeof input === 'string' ? input : input?.url || '';
  if (targetUrl && !targetUrl.startsWith('https://')) {
    throw new Error('Koneksi ke backend diblokir karena bukan protokol HTTPS.');
  }

  const reqMethod = init?.method || (typeof input !== 'string' ? input?.method : 'GET') || 'GET';
  enforceTransportLayerRateLimit(targetUrl, reqMethod);

  const fetchOptions = {
    ...init,
    credentials: 'omit',
    ...(!init.signal &&
    typeof AbortSignal !== 'undefined' &&
    typeof AbortSignal.timeout === 'function'
      ? { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) }
      : {}),
  };

  const response = await fetch(input, fetchOptions);
  if (response.status === 429) {
    gatewayCooldownUntil = Date.now() + parseRetryAfterMs(response);
  }
  return response;
}

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        flowType: 'pkce',
        storage: safeSessionStorage,
        storageKey: 'kinetra_therapist_jwt_session',
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
      global: {
        headers: {
          'X-Client-Info': 'kinetra-physio-web/1.0',
        },
        fetch: secureSupabaseFetch,
      },
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
        heartbeatIntervalMs: 15000,
      },
    })
  : null;
