// ============================================================================
// KINETRA PHYSIO — Mesin Suara Notifikasi (Web Audio API Synthesizer)
// Tanpa ketergantungan file audio eksternal (bebas gagal muat / 404),
// otomatis membuka kunci AudioContext pada interaksi pertama pengguna,
// dan menyediakan fitur Aktifkan / Senyapkan (Mute) suara notifikasi.
// ============================================================================

const SOUND_MUTE_STORAGE_KEY = 'ui_notification_sound_muted';

let sharedAudioCtx = null;
let unlockBound = false;
let lastSoundPlayedAt = 0;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    try {
      sharedAudioCtx = new AudioCtx();
    } catch {
      return null;
    }
  }
  return sharedAudioCtx;
}

export function initNotificationSoundUnlock() {
  if (typeof window === 'undefined' || unlockBound) return;
  unlockBound = true;

  const unlock = () => {
    const ctx = getAudioContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  };

  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('keydown', unlock, { passive: true });
}

export function isNotificationSoundMuted() {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(SOUND_MUTE_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function setNotificationSoundMuted(muted) {
  if (typeof window === 'undefined') return;
  try {
    if (muted) {
      window.localStorage.setItem(SOUND_MUTE_STORAGE_KEY, '1');
    } else {
      window.localStorage.removeItem(SOUND_MUTE_STORAGE_KEY);
    }
    window.dispatchEvent(new CustomEvent('kinetra:sound-pref-changed', { detail: { muted } }));
  } catch {
    // Abaikan jika mode privat membatasi localStorage
  }
}

function scheduleTone(ctx, { freq, startOffset, duration, peakGain = 0.14, wave = 'sine' }) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = wave;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffset);

  const start = ctx.currentTime + startOffset;
  const end = start + duration;

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(peakGain, start + 0.018);
  gain.gain.exponentialRampToValueAtTime(0.0001, end);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(start);
  osc.stop(end + 0.01);
}

/**
 * Memutar nada notifikasi lembut sesuai kategori toast:
 * - 'booking'  : Nada lonceng 3 tingkat naik yang jernih (pesanan baru masuk)
 * - 'schedule' : Nada bel 2 tingkat hangat (jadwal diubah / dikonfirmasi)
 * - 'error'    : Nada peringatan ganda rendah (kesalahan form / validasi)
 * - 'warning'  : Nada perhatian lembut
 * - 'success' / 'info' : Nada konfirmasi singkat
 */
export function playNotificationChime(type = 'info', forcePlay = false) {
  if (!forcePlay && isNotificationSoundMuted()) return;

  const nowMs = Date.now();
  if (!forcePlay && nowMs - lastSoundPlayedAt < 280) return;

  const ctx = getAudioContext();
  if (!ctx) return;

  const triggerChime = () => {
    lastSoundPlayedAt = Date.now();
    try {
      if (type === 'booking') {
        scheduleTone(ctx, { freq: 523.25, startOffset: 0, duration: 0.14, peakGain: 0.16, wave: 'triangle' });
        scheduleTone(ctx, { freq: 659.25, startOffset: 0.11, duration: 0.14, peakGain: 0.16, wave: 'triangle' });
        scheduleTone(ctx, { freq: 783.99, startOffset: 0.22, duration: 0.16, peakGain: 0.17, wave: 'triangle' });
        scheduleTone(ctx, { freq: 1046.5, startOffset: 0.34, duration: 0.32, peakGain: 0.18, wave: 'sine' });
      } else if (type === 'schedule') {
        scheduleTone(ctx, { freq: 587.33, startOffset: 0, duration: 0.15, peakGain: 0.15, wave: 'triangle' });
        scheduleTone(ctx, { freq: 880.0, startOffset: 0.13, duration: 0.28, peakGain: 0.16, wave: 'sine' });
      } else if (type === 'error') {
        scheduleTone(ctx, { freq: 349.23, startOffset: 0, duration: 0.13, peakGain: 0.13, wave: 'triangle' });
        scheduleTone(ctx, { freq: 277.18, startOffset: 0.13, duration: 0.2, peakGain: 0.13, wave: 'triangle' });
      } else if (type === 'warning') {
        scheduleTone(ctx, { freq: 440.0, startOffset: 0, duration: 0.13, peakGain: 0.13, wave: 'sine' });
        scheduleTone(ctx, { freq: 392.0, startOffset: 0.13, duration: 0.2, peakGain: 0.13, wave: 'sine' });
      } else {
        scheduleTone(ctx, { freq: 659.25, startOffset: 0, duration: 0.11, peakGain: 0.12, wave: 'sine' });
        scheduleTone(ctx, { freq: 880.0, startOffset: 0.09, duration: 0.2, peakGain: 0.13, wave: 'sine' });
      }
    } catch {
      // Abaikan apabila konteks audio dibatasi browser sebelum gesture pertama
    }
  };

  if (ctx.state === 'suspended') {
    ctx
      .resume()
      .then(() => triggerChime())
      .catch(() => {});
  } else {
    triggerChime();
  }
}
