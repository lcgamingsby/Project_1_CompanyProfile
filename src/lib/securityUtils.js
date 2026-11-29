// ============================================================================
// KINETRA PHYSIO — Utilitas Keamanan: Anti-SQLi, Sanitasi Input,
// Combo Password Hashing (PBKDF2-HMAC-SHA-256 + SHA-256 -> Server Bcrypt),
// Validasi JWT Token, & Pembersihan Otomatis Session/Storage
// ============================================================================

const SQL_INJECTION_PATTERNS = [
  /(\b(union\s+all\s+select|union\s+select|insert\s+into|delete\s+from|drop\s+table|drop\s+database|truncate\s+table|alter\s+table|update\s+\w+\s+set|exec\s*\(|execute\s*\(|xp_cmdshell)\b)/i,
  /(--|\/\*|\*\/|;\s*(select|insert|update|delete|drop|alter|create|truncate)\b)/i,
  /('|\b)(or|and)\s+['"]?\d+['"]?\s*=\s*['"]?\d+/i,
  /'\s*(or|and)\s*'[^']*'\s*=\s*'[^']*'/i,
  /\b(sleep|benchmark|pg_sleep)\s*\(/i,
  /\bwaitfor\s+delay\b/i,
];

export function detectSqlInjectionAttempt(rawValue) {
  const str = String(rawValue || '');
  if (!str) return false;
  if (str.includes('\0')) return true;
  return SQL_INJECTION_PATTERNS.some((regex) => regex.test(str));
}

export function sanitizeTextInput(rawValue, maxLength = 120) {
  return String(rawValue || '')
    .replace(/[\u0000-\u001F\u007F<>]/g, '')
    .trim()
    .slice(0, maxLength);
}

export function assertSafeDatabaseText(fieldLabel, rawValue, maxLength = 120) {
  if (detectSqlInjectionAttempt(rawValue)) {
    throw new Error(
      `Input pada kolom ${fieldLabel} mengandung pola karakter tidak aman dan ditolak oleh sistem keamanan.`
    );
  }
  return sanitizeTextInput(rawValue, maxLength);
}

function bytesToBase64Url(uint8Array) {
  let binary = '';
  for (let i = 0; i < uint8Array.length; i += 1) {
    binary += String.fromCharCode(uint8Array[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function decodeBase64UrlJson(segment) {
  const padded = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const jsonStr = atob(padded + '='.repeat(padLen));
  return JSON.parse(jsonStr);
}

/**
 * Kombo Keamanan Password Berlapis:
 * 1. Client-side: Salted SHA-256 + PBKDF2-HMAC-SHA-256 (100.000 iterasi, 256-bit)
 *    menghasilkan digest 47-byte (`kp1$<43-char-base64url>`) sehingga password asli
 *    tidak pernah dikirim dalam bentuk plaintext melalui jaringan, sekaligus muat
 *    utuh 100% di dalam batas blok 72-byte Bcrypt tanpa pemotongan bit.
 * 2. Server-side (Supabase Auth): Digest tersebut kembali di-hash menggunakan
 *    algoritma Bcrypt + random salt sebelum disimpan ke `auth.users`.
 */
export async function deriveComboPasswordHash(email, rawPassword) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const passwordStr = String(rawPassword || '');

  if (passwordStr.length > 128) {
    throw new Error('Panjang kata sandi maksimal 128 karakter.');
  }

  if (typeof window === 'undefined' || !window.crypto?.subtle) {
    throw new Error('Browser tidak mendukung enkripsi Web Crypto API (HTTPS/localhost diperlukan).');
  }

  const encoder = new TextEncoder();
  const saltSeed = encoder.encode(`kinetra-physio-salt-v1:${normalizedEmail}`);
  const saltDigest = new Uint8Array(await window.crypto.subtle.digest('SHA-256', saltSeed));

  const baseKey = await window.crypto.subtle.importKey(
    'raw',
    encoder.encode(passwordStr),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );

  const pbkdf2Bits = await window.crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltDigest,
      iterations: 100000,
      hash: 'SHA-256',
    },
    baseKey,
    256
  );

  const finalSha256 = new Uint8Array(await window.crypto.subtle.digest('SHA-256', pbkdf2Bits));
  return `kp1$${bytesToBase64Url(finalSha256)}`;
}

/**
 * Memeriksa struktur dan klaim masa berlaku JWT Access Token sesi pengguna.
 */
export function inspectAndValidateJwt(accessToken) {
  if (!accessToken || typeof accessToken !== 'string') {
    return { valid: false, reason: 'missing_token' };
  }

  const parts = accessToken.split('.');
  if (parts.length !== 3) {
    return { valid: false, reason: 'malformed_jwt' };
  }

  try {
    const header = decodeBase64UrlJson(parts[0]);
    const payload = decodeBase64UrlJson(parts[1]);

    if (!header?.alg || header.alg === 'none') {
      return { valid: false, reason: 'insecure_alg' };
    }

    const nowSec = Math.floor(Date.now() / 1000);
    if (typeof payload.exp !== 'number' || payload.exp <= nowSec + 10) {
      return { valid: false, reason: 'expired_jwt', expiresAt: payload.exp || 0 };
    }

    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!payload.sub || !uuidRegex.test(payload.sub)) {
      return { valid: false, reason: 'invalid_sub' };
    }

    return {
      valid: true,
      sub: payload.sub,
      email: payload.email || null,
      role: payload.role || null,
      expiresAt: payload.exp * 1000,
      remainingSeconds: payload.exp - nowSec,
    };
  } catch {
    return { valid: false, reason: 'decode_error' };
  }
}

/**
 * Menghapus bersih seluruh token JWT, session state, dan sisa storage saat Logout
 * atau ketika sesi terdeteksi kedaluwarsa.
 */
export function purgeAllAuthTokensAndSession() {
  if (typeof window === 'undefined') return;

  const shouldPurgeKey = (key) =>
    key.startsWith('kinetra_') ||
    key.startsWith('sb-') ||
    key.includes('supabase.auth.token');

  try {
    for (let i = window.sessionStorage.length - 1; i >= 0; i -= 1) {
      const key = window.sessionStorage.key(i);
      if (key && shouldPurgeKey(key)) {
        window.sessionStorage.removeItem(key);
      }
    }
  } catch {
    // Ignore storage access errors in restricted contexts
  }

  try {
    for (let i = window.localStorage.length - 1; i >= 0; i -= 1) {
      const key = window.localStorage.key(i);
      if (key && shouldPurgeKey(key)) {
        window.localStorage.removeItem(key);
      }
    }
  } catch {
    // Ignore storage access errors in restricted contexts
  }

  try {
    const cookies = document.cookie ? document.cookie.split(';') : [];
    cookies.forEach((cookieStr) => {
      const eqIdx = cookieStr.indexOf('=');
      const name = (eqIdx > -1 ? cookieStr.slice(0, eqIdx) : cookieStr).trim();
      if (shouldPurgeKey(name)) {
        document.cookie = `${name}=; Max-Age=0; path=/; SameSite=Lax`;
      }
    });
  } catch {
    // Ignore cookie access errors
  }
}
