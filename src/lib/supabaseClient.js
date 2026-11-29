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
    !isSecretKeyAccidentallyUsed &&
    !supabaseUrl.includes('https://euxxjibgrzqleulktsoe.supabase.co') &&
    !supabasePublishableKey.includes('sb_publishable_ezYbNklXtxkkWEmyP3e1Gg_H0sPNRUX') &&
    !supabasePublishableKey.includes('sb_publishable_ezYbNklXtxkkWEmyP3e1Gg_H0sPNRUX')
);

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
