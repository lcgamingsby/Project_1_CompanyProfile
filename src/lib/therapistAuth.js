import { supabase, isSupabaseConfigured } from './supabaseClient';
import {
  assertSafeDatabaseText,
  detectSqlInjectionAttempt,
  deriveComboPasswordHash,
  inspectAndValidateJwt,
  purgeAllAuthTokensAndSession,
} from './securityUtils';

export function isValidGmailAddress(email) {
  const normalized = String(email || '').trim().toLowerCase();
  if (normalized.length > 100 || detectSqlInjectionAttempt(normalized)) return false;
  return /^[a-z0-9._%+-]+@gmail\.com$/.test(normalized);
}

export function normalizeWhatsappNumber(raw) {
  return String(raw || '').trim().replace(/[^\d+]/g, '');
}

export function isValidWhatsappNumber(raw) {
  if (detectSqlInjectionAttempt(raw)) return false;
  const cleaned = normalizeWhatsappNumber(raw);
  return /^\+?[0-9]{9,15}$/.test(cleaned);
}

function assertSupabaseReady() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error(
      'Koneksi database belum terbaca. Pastikan VITE_SUPABASE_URL dan VITE_SUPABASE_PUBLISHABLE_KEY sudah diisi di .env, lalu restart terminal `npm run dev`.'
    );
  }
}

async function buildVerifiedSessionProfile(session) {
  if (!session?.access_token || !session?.user) return null;

  const jwtCheck = inspectAndValidateJwt(session.access_token);
  if (!jwtCheck.valid || jwtCheck.sub !== session.user.id) {
    // Jika token kedaluwarsa, coba refresh satu kali sebelum memutus sesi
    if (jwtCheck.reason === 'expired_jwt' && supabase) {
      const { data: refreshed } = await supabase.auth.refreshSession();
      if (refreshed?.session?.access_token) {
        const retryCheck = inspectAndValidateJwt(refreshed.session.access_token);
        if (retryCheck.valid && retryCheck.sub === refreshed.session.user.id) {
          return mapSupabaseUserWithJwt(refreshed.session.user, retryCheck);
        }
      }
    }
    purgeAllAuthTokensAndSession();
    return null;
  }

  return mapSupabaseUserWithJwt(session.user, jwtCheck);
}

async function mapSupabaseUserWithJwt(authUser, jwtMeta) {
  if (!authUser || !supabase) return null;

  const { data: profile } = await supabase
    .from('therapist_profiles')
    .select('full_name, email, whatsapp, str_number, specialty, is_verified, created_at')
    .eq('id', authUser.id)
    .maybeSingle();

  return {
    id: authUser.id,
    fullName: profile?.full_name || authUser.user_metadata?.full_name || 'Mitra Fisioterapis',
    email: profile?.email || authUser.email,
    whatsapp: profile?.whatsapp || authUser.user_metadata?.whatsapp || '-',
    strNumber: profile?.str_number || null,
    isVerified: Boolean(profile?.is_verified),
    createdAt: profile?.created_at || authUser.created_at,
    jwtExpiresAt: jwtMeta?.expiresAt || null,
  };
}

export async function registerTherapist({ fullName, email, whatsapp, password }) {
  assertSupabaseReady();

  const cleanName = assertSafeDatabaseText('Nama Lengkap', fullName, 120);
  const cleanEmail = assertSafeDatabaseText('Email', email, 100).toLowerCase();
  if (detectSqlInjectionAttempt(whatsapp)) {
    throw new Error('Format Nomor WhatsApp ditolak oleh sistem keamanan.');
  }
  const cleanWhatsapp = normalizeWhatsappNumber(whatsapp);

  if (cleanName.length < 2) {
    throw new Error('Nama lengkap beserta gelar wajib diisi dengan benar.');
  }
  if (!isValidGmailAddress(cleanEmail)) {
    throw new Error('Pendaftaran hanya menerima alamat email dengan domain @gmail.com.');
  }
  if (!isValidWhatsappNumber(cleanWhatsapp)) {
    throw new Error('Masukkan nomor WhatsApp aktif yang valid (9–15 digit angka).');
  }
  if (String(password || '').length < 6) {
    throw new Error('Kata sandi wajib memiliki panjang minimal 6 karakter.');
  }

  // Enkripsi berlapis: PBKDF2-HMAC-SHA-256 + SHA-256 di sisi klien sebelum Bcrypt di server
  const derivedPassword = await deriveComboPasswordHash(cleanEmail, password);

  const redirectLoginUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/login?verified=1` : undefined;

  const { data, error } = await supabase.auth.signUp({
    email: cleanEmail,
    password: derivedPassword,
    options: {
      emailRedirectTo: redirectLoginUrl,
      data: {
        full_name: cleanName,
        whatsapp: cleanWhatsapp,
        role: 'therapist',
      },
    },
  });

  if (error) {
    if (/already registered/i.test(error.message)) {
      throw new Error('Alamat email Gmail tersebut sudah terdaftar. Silakan masuk.');
    }
    if (/rate limit/i.test(error.message)) {
      throw new Error(
        'Batas pengiriman email verifikasi tercapai sementara. Coba beberapa saat lagi atau nonaktifkan Confirm Email di pengaturan Auth Supabase.'
      );
    }
    throw new Error(error.message || 'Gagal mendaftarkan akun terapis ke database.');
  }

  // Deteksi respons tersamar ketika Confirm Email aktif & email sudah terdaftar sebelumnya
  if (Array.isArray(data?.user?.identities) && data.user.identities.length === 0) {
    throw new Error('Alamat email Gmail tersebut sudah pernah didaftarkan. Silakan masuk atau cek kotak masuk Gmail Anda.');
  }

  if (data?.session && data?.user) {
    await supabase.from('therapist_profiles').upsert(
      {
        id: data.user.id,
        full_name: cleanName,
        email: cleanEmail,
        whatsapp: cleanWhatsapp,
      },
      { onConflict: 'id' }
    );
    // Hapus sesi sementara pasca-registrasi agar pengguna login resmi melalui halaman /login
    await logoutTherapist();
    return {
      requiresEmailVerification: false,
    };
  }

  purgeAllAuthTokensAndSession();
  return {
    requiresEmailVerification: true,
  };
}

export async function loginTherapist({ email, password }) {
  assertSupabaseReady();

  const cleanEmail = assertSafeDatabaseText('Email', email, 100).toLowerCase();

  if (!isValidGmailAddress(cleanEmail)) {
    throw new Error('Gunakan alamat email @gmail.com yang terdaftar.');
  }
  if (String(password || '').length < 6) {
    throw new Error('Kata sandi minimal terdiri dari 6 karakter.');
  }

  const derivedPassword = await deriveComboPasswordHash(cleanEmail, password);

  const { data, error } = await supabase.auth.signInWithPassword({
    email: cleanEmail,
    password: derivedPassword,
  });

  if (error) {
    if (/invalid login credentials/i.test(error.message)) {
      throw new Error('Email atau kata sandi salah. Pastikan akun sudah terdaftar dan terverifikasi.');
    }
    if (/email not confirmed/i.test(error.message)) {
      throw new Error('Email belum dikonfirmasi. Silakan klik tautan verifikasi di kotak masuk Gmail Anda.');
    }
    throw new Error(error.message || 'Gagal masuk ke portal terapis.');
  }

  const verifiedProfile = await buildVerifiedSessionProfile(data.session);
  if (!verifiedProfile) {
    throw new Error('Token sesi autentikasi tidak valid. Silakan coba masuk kembali.');
  }

  // Catat waktu login terakhir menggunakan parameter terikat (anti-SQLi)
  await supabase
    .from('therapist_profiles')
    .update({ last_login_at: new Date().toISOString() })
    .eq('id', verifiedProfile.id);

  return verifiedProfile;
}

export async function logoutTherapist() {
  try {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
  } finally {
    // Autoclear seluruh JWT token, sessionStorage, localStorage, dan cookie sesi
    purgeAllAuthTokensAndSession();
  }
}

export async function getActiveTherapistSession() {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data } = await supabase.auth.getSession();
  if (!data?.session) return null;
  return buildVerifiedSessionProfile(data.session);
}

export function subscribeTherapistSession(callback) {
  if (!isSupabaseConfigured || !supabase) {
    return () => {};
  }

  const { data } = supabase.auth.onAuthStateChange(async (event, session) => {
    if (event === 'SIGNED_OUT' || !session) {
      purgeAllAuthTokensAndSession();
      callback(null);
      return;
    }
    const verified = await buildVerifiedSessionProfile(session);
    callback(verified);
  });

  return () => data.subscription.unsubscribe();
}
