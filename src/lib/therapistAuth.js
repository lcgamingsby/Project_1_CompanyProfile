import { supabase, isSupabaseConfigured, getSupabaseConfigErrorMessage } from './supabaseClient';
import {
  assertAuthRateLimitAllowed,
  assertClientMutationRateLimit,
  assertSafeDatabaseText,
  clearAuthRateLimit,
  detectSqlInjectionAttempt,
  deriveComboPasswordHash,
  inspectAndValidateJwt,
  isUserIdleExpired,
  mapPasswordUpdateErrorMessage,
  purgeAllAuthTokensAndSession,
  recordAuthAttemptFailure,
  recordUserActivityTimestamp,
  validateNewPasswordSecurity,
} from './securityUtils';
import { broadcastCrossTabPing } from './globalRealtimeHub';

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
  if (!/^\+?[0-9]{9,15}$/.test(cleaned)) return false;
  const digitsOnly = cleaned.replace(/\D/g, '');
  if (digitsOnly === '0800000000' || /^(\d)\1{7,}$/.test(digitsOnly)) return false;
  return true;
}

export function getPortalPathForRole(accountRole) {
  if (accountRole === 'admin') return '/portal-admin';
  if (accountRole === 'customer') return '/portal-pelanggan';
  return '/portal-terapis';
}

function assertSupabaseReady() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error(getSupabaseConfigErrorMessage());
  }
}

async function buildVerifiedSessionProfile(session) {
  if (!session?.access_token || !session?.user || !supabase) return null;

  if (isUserIdleExpired(session.user.id)) {
    await logoutTherapist();
    return null;
  }

  let activeSession = session;
  let jwtCheck = inspectAndValidateJwt(activeSession.access_token);

  if (!jwtCheck.valid || jwtCheck.sub !== activeSession.user.id) {

    if (jwtCheck.reason === 'expired_jwt') {
      const { data: refreshed, error: refreshErr } = await supabase.auth.refreshSession();
      if (refreshed?.session?.access_token) {
        const retryCheck = inspectAndValidateJwt(refreshed.session.access_token);
        if (retryCheck.valid && retryCheck.sub === refreshed.session.user.id) {
          activeSession = refreshed.session;
          jwtCheck = retryCheck;
        } else {
          await logoutTherapist();
          return null;
        }
      } else if (
        refreshErr &&
        (refreshErr.status === 400 || refreshErr.status === 401 || refreshErr.status === 403)
      ) {
        await logoutTherapist();
        return null;
      } else {
        return null;
      }
    } else {
      await logoutTherapist();
      return null;
    }
  }

  const { data: serverUserData, error: serverUserErr } = await supabase.auth.getUser(
    activeSession.access_token
  );
  if (serverUserErr) {
    const isNetworkRetryable =
      serverUserErr.name === 'AuthRetryableFetchError' || serverUserErr.status === 0;
    if (!isNetworkRetryable) {
      await logoutTherapist();
      return null;
    }
  } else if (!serverUserData?.user || serverUserData.user.id !== activeSession.user.id) {
    await logoutTherapist();
    return null;
  }

  const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aalData?.nextLevel === 'aal2' && aalData?.currentLevel !== 'aal2') {
    return null;
  }

  const profile = await mapSupabaseUserWithJwt(serverUserData?.user || activeSession.user, jwtCheck);
  if (!profile) {
    await logoutTherapist();
    return null;
  }
  return profile;
}

async function mapSupabaseUserWithJwt(authUser, jwtMeta) {
  if (!authUser || !supabase) return null;

  const [therapistRes, customerRes] = await Promise.all([
    supabase.from('therapist_profiles').select('*').eq('id', authUser.id).maybeSingle(),
    supabase.from('customer_profiles').select('*').eq('id', authUser.id).maybeSingle(),
  ]);

  const profile = therapistRes?.data || null;
  const customerProfile = customerRes?.data || null;

  if (!profile && !customerProfile) {
    return null;
  }

  if (profile?.account_role === 'admin') {
    return {
      id: authUser.id,
      fullName: profile.full_name || authUser.user_metadata?.full_name || 'Administrator',
      email: profile.email || authUser.email,
      whatsapp: profile.whatsapp || authUser.user_metadata?.whatsapp || '-',
      accountRole: 'admin',
      strNumber: profile.str_number || '',
      strValidUntil: profile.str_valid_until || 'Seumur Hidup',
      specialty: profile.specialty || 'Administrator Utama',
      isVerified: true,
      createdAt: profile.created_at || authUser.created_at,
      jwtExpiresAt: jwtMeta?.expiresAt || null,
    };
  }

  if (customerProfile) {
    return {
      id: authUser.id,
      fullName:
        customerProfile.full_name || authUser.user_metadata?.full_name || 'Pelanggan Kinetra',
      email: customerProfile.email || authUser.email,
      whatsapp: customerProfile.whatsapp || authUser.user_metadata?.whatsapp || '',
      accountRole: 'customer',
      age: customerProfile.age || '-',
      gender: customerProfile.gender || 'Laki-laki',
      occupation: customerProfile.occupation || '-',
      address: customerProfile.address || '',
      medicalNotes: customerProfile.medical_notes || '',
      createdAt: customerProfile.created_at || authUser.created_at,
      jwtExpiresAt: jwtMeta?.expiresAt || null,
    };
  }

  return {
    id: authUser.id,
    fullName: profile.full_name || authUser.user_metadata?.full_name || 'Mitra Fisioterapis',
    email: profile.email || authUser.email,
    whatsapp: profile.whatsapp || authUser.user_metadata?.whatsapp || '-',
    accountRole: 'therapist',
    strNumber: profile.str_number || '',
    strValidUntil: profile.str_valid_until || 'Seumur Hidup',
    specialty: profile.specialty || 'Fisioterapi Umum & Homecare',
    isVerified: Boolean(profile.is_verified),
    createdAt: profile.created_at || authUser.created_at,
    jwtExpiresAt: jwtMeta?.expiresAt || null,
  };
}

export async function registerCustomer({ fullName, email, whatsapp, password }) {
  assertSupabaseReady();

  const cleanName = assertSafeDatabaseText('Nama Lengkap', fullName, 120);
  const cleanEmail = assertSafeDatabaseText('Email', email, 100).toLowerCase();
  if (detectSqlInjectionAttempt(whatsapp)) {
    throw new Error('Format Nomor WhatsApp ditolak oleh sistem keamanan.');
  }
  const cleanWhatsapp = normalizeWhatsappNumber(whatsapp);

  if (cleanName.length < 2) {
    throw new Error('Nama lengkap wajib diisi minimal 2 karakter.');
  }
  if (!isValidGmailAddress(cleanEmail)) {
    throw new Error('Pendaftaran menggunakan alamat email aktif berakhiran @gmail.com.');
  }
  if (!isValidWhatsappNumber(cleanWhatsapp)) {
    throw new Error('Masukkan nomor WhatsApp aktif yang valid (9–15 digit angka).');
  }
  validateNewPasswordSecurity(password, { email: cleanEmail, fullName: cleanName });

  assertAuthRateLimitAllowed('register', cleanEmail);
  const derivedPassword = await deriveComboPasswordHash(cleanEmail, password);

  const redirectLoginUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/login?verified=1&role=customer`
      : undefined;

  const { data, error } = await supabase.auth.signUp({
    email: cleanEmail,
    password: derivedPassword,
    options: {
      emailRedirectTo: redirectLoginUrl,
      data: {
        full_name: cleanName,
        whatsapp: cleanWhatsapp,
        role: 'customer',
      },
    },
  });

  if (error) {
    recordAuthAttemptFailure('register', cleanEmail);
    if (/already registered/i.test(error.message)) {
      throw new Error('Alamat email Gmail tersebut sudah terdaftar. Silakan langsung masuk.');
    }
    if (/rate limit/i.test(error.message)) {
      throw new Error(
        'Batas pengiriman email verifikasi tercapai sementara. Silakan coba sesaat lagi.'
      );
    }
    throw new Error(error.message || 'Gagal mendaftarkan akun pelanggan.');
  }
  clearAuthRateLimit('register', cleanEmail);

  if (Array.isArray(data?.user?.identities) && data.user.identities.length === 0) {
    throw new Error(
      'Alamat email Gmail tersebut sudah pernah didaftarkan. Silakan masuk atau periksa kotak masuk Gmail Anda.'
    );
  }

  if (data?.session && data?.user) {
    await supabase.from('customer_profiles').upsert(
      {
        id: data.user.id,
        full_name: cleanName,
        email: cleanEmail,
        whatsapp: cleanWhatsapp,
      },
      { onConflict: 'id' }
    );
    broadcastCrossTabPing('customer_profiles');
    await logoutTherapist();
    return {
      requiresEmailVerification: false,
    };
  }

  broadcastCrossTabPing('customer_profiles');

  purgeAllAuthTokensAndSession();
  return {
    requiresEmailVerification: true,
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
  validateNewPasswordSecurity(password, { email: cleanEmail, fullName: cleanName });

  assertAuthRateLimitAllowed('register', cleanEmail);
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
    recordAuthAttemptFailure('register', cleanEmail);
    if (/already registered/i.test(error.message)) {
      throw new Error('Alamat email Gmail tersebut sudah terdaftar. Silakan masuk.');
    }
    if (/rate limit/i.test(error.message)) {
      throw new Error(
        'Batas pengiriman email verifikasi tercapai sementara. Silakan tunggu beberapa saat lalu coba lagi.'
      );
    }
    throw new Error(error.message || 'Gagal mendaftarkan akun terapis ke database.');
  }
  clearAuthRateLimit('register', cleanEmail);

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

const verificationCallbackCache = new Map();

export async function completeEmailVerificationFromUrl(search = '', hash = '') {
  if (!isSupabaseConfigured || !supabase) return { verified: false };

  const params = new URLSearchParams(search || '');
  const code = params.get('code');
  const tokenHash = params.get('token_hash');
  const otpType = params.get('type') || 'signup';
  const errDesc = params.get('error_description') || params.get('error');
  const isVerifiedFlag = params.get('verified') === '1';

  if (errDesc) {
    throw new Error(
      'Tautan verifikasi email tidak valid atau sudah kedaluwarsa. Silakan kirim ulang email verifikasi.'
    );
  }

  const dedupeKey = code ? `code:${code}` : tokenHash ? `token:${tokenHash}` : null;
  if (dedupeKey && verificationCallbackCache.has(dedupeKey)) {
    return verificationCallbackCache.get(dedupeKey);
  }

  const runVerification = async () => {
    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      await logoutTherapist();
      if (error) {
        const msg = String(error.message || '').toLowerCase();
        if (isVerifiedFlag && (msg.includes('code verifier') || msg.includes('both auth code'))) {
          return { verified: true };
        }
        throw new Error(
          'Tautan verifikasi email sudah kedaluwarsa atau sudah digunakan. Jika belum bisa masuk, silakan kirim ulang email verifikasi.'
        );
      }
      return { verified: true };
    }

    if (tokenHash) {
      const { error } = await supabase.auth.verifyOtp({
        token_hash: tokenHash,
        type: otpType,
      });
      await logoutTherapist();
      if (error) {
        if (isVerifiedFlag) {
          return { verified: true };
        }
        throw new Error('Kode verifikasi email tidak valid atau sudah kedaluwarsa.');
      }
      return { verified: true };
    }

    if (hash && hash.includes('access_token=')) {
      await logoutTherapist();
      return { verified: true };
    }

    return { verified: isVerifiedFlag };
  };

  const promise = runVerification();
  if (dedupeKey) {
    verificationCallbackCache.set(dedupeKey, promise);
  }
  return promise;
}

export async function resendAccountVerificationEmail(email) {
  assertSupabaseReady();
  const cleanEmail = assertSafeDatabaseText('Email', email, 100).toLowerCase();
  if (!isValidGmailAddress(cleanEmail)) {
    throw new Error('Masukkan alamat email @gmail.com yang Anda daftarkan.');
  }

  assertClientMutationRateLimit('resend_verification_email', {
    minIntervalMs: 15000,
    maxPerMinute: 3,
  });

  const redirectLoginUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/login?verified=1` : undefined;

  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: cleanEmail,
    options: {
      emailRedirectTo: redirectLoginUrl,
    },
  });

  if (error) {
    if (/rate limit/i.test(error.message)) {
      throw new Error('Permintaan kirim ulang terlalu sering. Silakan tunggu sekitar 1 menit sebelum mengirim lagi.');
    }
    throw new Error(error.message || 'Gagal mengirim ulang email verifikasi.');
  }

  return true;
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

  assertAuthRateLimitAllowed('login_global', 'browser');
  assertAuthRateLimitAllowed('login', cleanEmail);

  const derivedPassword = await deriveComboPasswordHash(cleanEmail, password);

  const { data, error } = await supabase.auth.signInWithPassword({
    email: cleanEmail,
    password: derivedPassword,
  });

  if (error) {
    recordAuthAttemptFailure('login_global', 'browser');
    recordAuthAttemptFailure('login', cleanEmail);
    if (/email not confirmed/i.test(error.message)) {
      throw new Error('Email belum dikonfirmasi. Silakan klik tautan verifikasi di kotak masuk Gmail Anda.');
    }
    if (/invalid login credentials/i.test(error.message)) {
      try {
        const { data: emailExists, error: rpcError } = await supabase.rpc(
          'check_account_exists_by_email',
          { p_email: cleanEmail }
        );
        if (!rpcError && emailExists === false) {
          throw new Error('Akun belum terdaftar, harap mendaftarkan akun.');
        }
        if (!rpcError && emailExists === true) {
          throw new Error('Email atau kata sandi salah. Periksa kembali kata sandi Anda.');
        }
      } catch (checkErr) {
        if (
          checkErr?.message === 'Akun belum terdaftar, harap mendaftarkan akun.' ||
          checkErr?.message === 'Email atau kata sandi salah. Periksa kembali kata sandi Anda.'
        ) {
          throw checkErr;
        }
      }
      throw new Error('Akun belum terdaftar, harap mendaftarkan akun.');
    }
    throw new Error(error.message || 'Gagal masuk ke portal Kinetra.');
  }

  clearAuthRateLimit('login_global', 'browser');
  clearAuthRateLimit('login', cleanEmail);

  const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aalData?.nextLevel === 'aal2' && aalData?.currentLevel !== 'aal2') {
    const { data: factorsData } = await supabase.auth.mfa.listFactors();
    const verifiedTotp = (factorsData?.totp || []).find((f) => f.status === 'verified');
    if (verifiedTotp) {
      return {
        requiresMfa: true,
        factorId: verifiedTotp.id,
        email: cleanEmail,
      };
    }
  }

  const verifiedProfile = await buildVerifiedSessionProfile(data.session);
  if (!verifiedProfile) {
    await logoutTherapist();
    throw new Error('Akun tidak ditemukan atau telah dihapus dari sistem Kinetra.');
  }

  recordUserActivityTimestamp(verifiedProfile.id, true);

  if (verifiedProfile.accountRole === 'customer') {
    await supabase
      .from('customer_profiles')
      .update({ last_login_at: new Date().toISOString() })
      .eq('id', verifiedProfile.id);
  } else {
    await supabase
      .from('therapist_profiles')
      .update({ last_login_at: new Date().toISOString() })
      .eq('id', verifiedProfile.id);
  }

  return {
    requiresMfa: false,
    profile: verifiedProfile,
  };
}

export async function verifyLoginTotpCode({ factorId, code }) {
  assertSupabaseReady();
  assertAuthRateLimitAllowed('mfa_totp', factorId);
  const cleanCode = String(code || '').replace(/\D/g, '');
  if (!/^\d{6}$/.test(cleanCode)) {
    throw new Error('Masukkan tepat 6 digit angka kode dari aplikasi Authenticator Anda.');
  }

  const { data, error } = await supabase.auth.mfa.challengeAndVerify({
    factorId,
    code: cleanCode,
  });

  if (error) {
    recordAuthAttemptFailure('mfa_totp', factorId);
    if (/invalid totp|invalid .* code|expired/i.test(error.message)) {
      throw new Error('Kode 6 digit Authenticator salah atau sudah berganti. Silakan cek kode terbaru di aplikasi Anda.');
    }
    throw new Error(error.message || 'Verifikasi kode dua langkah gagal.');
  }

  clearAuthRateLimit('mfa_totp', factorId);

  const { data: sessionRes } = await supabase.auth.getSession();
  const activeSession = sessionRes?.session || data;
  const verifiedProfile = await buildVerifiedSessionProfile(activeSession);
  if (!verifiedProfile) {
    await logoutTherapist();
    throw new Error('Akun tidak ditemukan atau sesi 2FA tidak valid. Silakan masuk ulang.');
  }

  recordUserActivityTimestamp(verifiedProfile.id, true);

  if (verifiedProfile.accountRole === 'customer') {
    await supabase
      .from('customer_profiles')
      .update({ last_login_at: new Date().toISOString() })
      .eq('id', verifiedProfile.id);
  } else {
    await supabase
      .from('therapist_profiles')
      .update({ last_login_at: new Date().toISOString() })
      .eq('id', verifiedProfile.id);
  }

  return verifiedProfile;
}

export async function getAuthenticatorMfaStatus() {
  if (!isSupabaseConfigured || !supabase) {
    return { enabled: false, factorId: null, friendlyName: '' };
  }
  const { data, error } = await supabase.auth.mfa.listFactors();
  if (error || !data) {
    return { enabled: false, factorId: null, friendlyName: '' };
  }
  const verified = (data.totp || []).find((f) => f.status === 'verified');
  return {
    enabled: Boolean(verified),
    factorId: verified?.id || null,
    friendlyName: verified?.friendly_name || '',
  };
}

export async function startEnrollAuthenticatorMfa(accountEmail = '') {
  assertSupabaseReady();

  const { data: existing } = await supabase.auth.mfa.listFactors();
  const staleUnverified = (existing?.all || []).filter(
    (f) => f.factor_type === 'totp' && f.status === 'unverified'
  );
  for (const stale of staleUnverified) {
    await supabase.auth.mfa.unenroll({ factorId: stale.id });
  }

  const label = accountEmail ? `Kinetra (${accountEmail})` : `Kinetra-${Date.now()}`;
  const { data, error } = await supabase.auth.mfa.enroll({
    factorType: 'totp',
    issuer: 'Kinetra Physiotherapy',
    friendlyName: label,
  });

  if (error || !data?.totp) {
    throw new Error(error?.message || 'Gagal membuat kode QR aplikasi Authenticator.');
  }

  const rawQr = String(data.totp.qr_code || '');
  const qrCodeUrl = rawQr.startsWith('data:')
    ? rawQr
    : `data:image/svg+xml;utf-8,${encodeURIComponent(rawQr)}`;

  return {
    factorId: data.id,
    qrCodeUrl,
    secret: data.totp.secret,
    uri: data.totp.uri,
  };
}

export async function confirmEnrollAuthenticatorMfa({ factorId, code }) {
  assertSupabaseReady();
  assertAuthRateLimitAllowed('mfa_enroll', factorId);
  const cleanCode = String(code || '').replace(/\D/g, '');
  if (!/^\d{6}$/.test(cleanCode)) {
    throw new Error('Masukkan 6 digit angka yang tampil di aplikasi Authenticator Anda.');
  }

  const { error } = await supabase.auth.mfa.challengeAndVerify({
    factorId,
    code: cleanCode,
  });

  if (error) {
    recordAuthAttemptFailure('mfa_enroll', factorId);
    throw new Error('Kode verifikasi 6 digit tidak cocok. Pastikan waktu di HP Anda sinkron otomatis.');
  }

  clearAuthRateLimit('mfa_enroll', factorId);
  return true;
}

export async function disableAuthenticatorMfa({ factorId, code }) {
  assertSupabaseReady();
  if (!factorId) {
    throw new Error('Faktor Authenticator tidak ditemukan.');
  }
  assertAuthRateLimitAllowed('mfa_disable', factorId);
  const cleanCode = String(code || '').replace(/\D/g, '');
  if (!/^\d{6}$/.test(cleanCode)) {
    throw new Error('Masukkan tepat 6 digit angka kode dari aplikasi Authenticator Anda untuk menonaktifkan 2FA.');
  }

  const { error: verifyError } = await supabase.auth.mfa.challengeAndVerify({
    factorId,
    code: cleanCode,
  });

  if (verifyError) {
    recordAuthAttemptFailure('mfa_disable', factorId);
    if (/invalid totp|invalid .* code|expired/i.test(verifyError.message)) {
      throw new Error('Kode 6 digit Authenticator salah atau sudah berganti. Silakan cek kode terbaru di aplikasi Anda.');
    }
    throw new Error(verifyError.message || 'Verifikasi kode Authenticator gagal.');
  }

  clearAuthRateLimit('mfa_disable', factorId);

  const { error } = await supabase.auth.mfa.unenroll({ factorId });
  if (error) {
    throw new Error(error.message || 'Gagal menonaktifkan Verifikasi Dua Langkah.');
  }
  return true;
}

export async function changeCurrentAccountPassword(email, newPassword, fullName = '') {
  assertSupabaseReady();
  const raw = String(newPassword || '');
  validateNewPasswordSecurity(raw, { email, fullName });
  const derivedPassword = await deriveComboPasswordHash(email, raw);
  const { error } = await supabase.auth.updateUser({ password: derivedPassword });
  if (error) {
    throw new Error(mapPasswordUpdateErrorMessage(error, 'Gagal memperbarui kata sandi akun.'));
  }
}

export async function logoutTherapist() {
  try {
    if (isSupabaseConfigured && supabase) {
      try {
        supabase.realtime.setAuth('');
      } catch {

      }
      await supabase.auth.signOut({ scope: 'local' });
    }
  } finally {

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
    return () => { };
  }

  const { data } = supabase.auth.onAuthStateChange(async (event, session) => {
    if (event === 'SIGNED_OUT') {
      purgeAllAuthTokensAndSession();
      callback(null);
      return;
    }
    if (!session) {
      callback(null);
      return;
    }
    const verified = await buildVerifiedSessionProfile(session);
    callback(verified);
  });

  return () => data.subscription.unsubscribe();
}
