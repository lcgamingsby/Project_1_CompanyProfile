import { supabase, isSupabaseConfigured } from './supabaseClient';

const LOCAL_USERS_KEY = 'kinetra_local_therapists_v1';
const LOCAL_SESSION_KEY = 'kinetra_local_therapist_session_v1';
const localListeners = new Set();

export function isValidGmailAddress(email) {
  const normalized = String(email || '').trim().toLowerCase();
  return /^[a-z0-9._%+-]+@gmail\.com$/.test(normalized);
}

export function normalizeWhatsappNumber(raw) {
  const digitsAndPlus = String(raw || '').trim().replace(/[^\d+]/g, '');
  return digitsAndPlus;
}

export function isValidWhatsappNumber(raw) {
  const digitsOnly = String(raw || '').replace(/\D/g, '');
  return digitsOnly.length >= 9 && digitsOnly.length <= 15;
}

async function hashPasswordSHA256(password) {
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const encoder = new TextEncoder();
    const data = encoder.encode(`kinetra-salt:${password}`);
    const digest = await window.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return btoa(unescape(encodeURIComponent(password)));
}

function readLocalUsers() {
  try {
    const raw = localStorage.getItem(LOCAL_USERS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeLocalUsers(users) {
  localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
}

function readLocalSession() {
  try {
    const raw = localStorage.getItem(LOCAL_SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeLocalSession(sessionUser) {
  if (sessionUser) {
    localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(sessionUser));
  } else {
    localStorage.removeItem(LOCAL_SESSION_KEY);
  }
  localListeners.forEach((cb) => cb(sessionUser));
}

async function mapSupabaseUser(authUser) {
  if (!authUser) return null;
  let profile = null;
  if (supabase) {
    const { data } = await supabase
      .from('therapist_profiles')
      .select('full_name, email, whatsapp, str_number, specialty, is_verified, created_at')
      .eq('id', authUser.id)
      .maybeSingle();
    profile = data;
  }
  return {
    id: authUser.id,
    fullName: profile?.full_name || authUser.user_metadata?.full_name || 'Mitra Fisioterapis',
    email: profile?.email || authUser.email,
    whatsapp: profile?.whatsapp || authUser.user_metadata?.whatsapp || '-',
    strNumber: profile?.str_number || null,
    isVerified: Boolean(profile?.is_verified),
    createdAt: profile?.created_at || authUser.created_at,
    provider: 'supabase',
  };
}

export async function registerTherapist({ fullName, email, whatsapp, password }) {
  const cleanName = String(fullName || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanWhatsapp = normalizeWhatsappNumber(whatsapp);

  if (!cleanName) {
    throw new Error('Nama lengkap beserta gelar wajib diisi.');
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

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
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
      throw new Error(error.message || 'Gagal mendaftarkan akun terapis.');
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
      // Sign out auto-session agar pengguna diarahkan untuk login secara eksplisit di halaman /login
      await supabase.auth.signOut();
      return {
        requiresEmailVerification: false,
      };
    }

    return {
      requiresEmailVerification: true,
    };
  }

  // Fallback penyimpanan lokal apabila variabel .env Supabase belum diisi
  const users = readLocalUsers();
  if (users.some((u) => u.email === cleanEmail)) {
    throw new Error('Alamat email Gmail tersebut sudah terdaftar. Silakan masuk.');
  }

  const passwordHash = await hashPasswordSHA256(password);
  const newUser = {
    id: `local-${Date.now()}`,
    fullName: cleanName,
    email: cleanEmail,
    whatsapp: cleanWhatsapp,
    passwordHash,
    isVerified: false,
    createdAt: new Date().toISOString(),
    provider: 'local',
  };

  writeLocalUsers([...users, newUser]);

  return {
    requiresEmailVerification: false,
  };
}

export async function loginTherapist({ email, password }) {
  const cleanEmail = String(email || '').trim().toLowerCase();

  if (!isValidGmailAddress(cleanEmail)) {
    throw new Error('Gunakan alamat email @gmail.com yang terdaftar.');
  }
  if (String(password || '').length < 6) {
    throw new Error('Kata sandi minimal terdiri dari 6 karakter.');
  }

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

    if (error) {
      if (/invalid login credentials/i.test(error.message)) {
        throw new Error('Email atau kata sandi salah. Pastikan akun sudah terdaftar.');
      }
      if (/email not confirmed/i.test(error.message)) {
        throw new Error('Email belum dikonfirmasi. Silakan cek kotak masuk Gmail Anda.');
      }
      throw new Error(error.message || 'Gagal masuk ke portal terapis.');
    }

    const userProfile = await mapSupabaseUser(data.user);
    return userProfile;
  }

  const users = readLocalUsers();
  const matched = users.find((u) => u.email === cleanEmail);
  if (!matched) {
    throw new Error('Akun dengan email Gmail tersebut belum ditemukan. Silakan daftar akun terlebih dahulu.');
  }

  const passwordHash = await hashPasswordSHA256(password);
  if (matched.passwordHash !== passwordHash) {
    throw new Error('Kata sandi yang Anda masukkan tidak sesuai.');
  }

  const sessionProfile = {
    id: matched.id,
    fullName: matched.fullName,
    email: matched.email,
    whatsapp: matched.whatsapp,
    isVerified: matched.isVerified,
    createdAt: matched.createdAt,
    provider: 'local',
  };
  writeLocalSession(sessionProfile);
  return sessionProfile;
}

export async function logoutTherapist() {
  if (isSupabaseConfigured && supabase) {
    await supabase.auth.signOut();
    return;
  }
  writeLocalSession(null);
}

export async function getActiveTherapistSession() {
  if (isSupabaseConfigured && supabase) {
    const { data } = await supabase.auth.getSession();
    if (!data?.session?.user) return null;
    return mapSupabaseUser(data.session.user);
  }
  return readLocalSession();
}

export function subscribeTherapistSession(callback) {
  if (isSupabaseConfigured && supabase) {
    const { data } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        const mapped = await mapSupabaseUser(session.user);
        callback(mapped);
      } else {
        callback(null);
      }
    });
    return () => data.subscription.unsubscribe();
  }

  localListeners.add(callback);
  return () => localListeners.delete(callback);
}
