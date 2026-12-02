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

function secureSupabaseFetch(input, init = {}) {
  const targetUrl = typeof input === 'string' ? input : input?.url || '';
  if (targetUrl && !targetUrl.startsWith('https://')) {
    return Promise.reject(new Error('Koneksi ke backend diblokir karena bukan protokol HTTPS.'));
  }

  if (!init.signal && typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
    return fetch(input, {
      ...init,
      credentials: 'omit',
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  }

  return fetch(input, {
    ...init,
    credentials: 'omit',
  });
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
