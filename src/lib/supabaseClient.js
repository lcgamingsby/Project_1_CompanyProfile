import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() || '';
const supabasePublishableKey = (
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  ''
).trim();

const isSecretKeyAccidentallyUsed = supabasePublishableKey.startsWith('sb_secret_');
if (isSecretKeyAccidentallyUsed) {
  console.error(
    '[Keamanan Supabase] Jangan gunakan Secret Key (sb_secret_...) di frontend! Gunakan Publishable Key (sb_publishable_...).'
  );
}

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabasePublishableKey &&
    supabaseUrl.startsWith('https://') &&
    !isSecretKeyAccidentallyUsed &&
    !supabaseUrl.includes('PROJECT_ID_ANDA') &&
    !supabasePublishableKey.includes('ISI_PUBLISHABLE_KEY_ANDA') &&
    !supabasePublishableKey.includes('ISI_SUPABASE_ANON_PUBLIC_KEY_ANDA')
);

export function getSupabaseConfigErrorMessage() {
  if (isSecretKeyAccidentallyUsed) {
    return 'Terdeteksi Secret Key (sb_secret_...) di frontend. Ganti dengan Publishable Key (sb_publishable_...).';
  }
  const missingVars = [];
  if (!supabaseUrl || supabaseUrl.includes('PROJECT_ID_ANDA')) {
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

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        storage: safeSessionStorage,
        storageKey: 'kinetra_therapist_jwt_session',
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    })
  : null;
