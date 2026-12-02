import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  BellRing,
  CalendarClock,
  CheckCircle2,
  Info,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  isNotificationSoundMuted,
  playNotificationChime,
  setNotificationSoundMuted,
} from '../lib/notificationSound';

const TOAST_THEMES = {
  booking: {
    defaultTitle: 'Pesanan Kunjungan Masuk',
    icon: BellRing,
    cardCls: 'border-emerald-300 bg-white text-slate-800 shadow-xl shadow-emerald-900/10',
    accentBarCls: 'bg-gradient-to-b from-[#5eb5d7] via-[#43c39b] to-[#34b086]',
    iconWrapCls: 'bg-emerald-50 text-[#34b086] border border-emerald-200',
    titleCls: 'text-teal-900',
    defaultDuration: 6500,
  },
  schedule: {
    defaultTitle: 'Pembaruan Jadwal Terapi',
    icon: CalendarClock,
    cardCls: 'border-violet-300 bg-white text-slate-800 shadow-xl shadow-violet-900/10',
    accentBarCls: 'bg-gradient-to-b from-violet-500 to-indigo-600',
    iconWrapCls: 'bg-violet-50 text-violet-700 border border-violet-200',
    titleCls: 'text-violet-950',
    defaultDuration: 6000,
  },
  error: {
    defaultTitle: 'Periksa Kembali',
    icon: AlertCircle,
    cardCls: 'border-rose-300 bg-white text-slate-800 shadow-xl shadow-rose-900/10',
    accentBarCls: 'bg-gradient-to-b from-rose-500 to-red-600',
    iconWrapCls: 'bg-rose-50 text-rose-600 border border-rose-200',
    titleCls: 'text-rose-900',
    defaultDuration: 5500,
  },
  warning: {
    defaultTitle: 'Perhatian',
    icon: AlertTriangle,
    cardCls: 'border-amber-300 bg-white text-slate-800 shadow-xl shadow-amber-900/10',
    accentBarCls: 'bg-gradient-to-b from-amber-400 to-orange-500',
    iconWrapCls: 'bg-amber-50 text-amber-700 border border-amber-200',
    titleCls: 'text-amber-900',
    defaultDuration: 5000,
  },
  info: {
    defaultTitle: 'Informasi',
    icon: Info,
    cardCls: 'border-sky-300 bg-white text-slate-800 shadow-xl shadow-sky-900/10',
    accentBarCls: 'bg-gradient-to-b from-sky-400 to-teal-500',
    iconWrapCls: 'bg-sky-50 text-sky-700 border border-sky-200',
    titleCls: 'text-sky-950',
    defaultDuration: 4500,
  },
  success: {
    defaultTitle: 'Berhasil',
    icon: CheckCircle2,
    cardCls: 'border-emerald-200 bg-white text-slate-800 shadow-xl shadow-slate-900/10',
    accentBarCls: 'bg-gradient-to-b from-[#43c39b] to-[#34b086]',
    iconWrapCls: 'bg-emerald-50 text-[#34b086] border border-emerald-200',
    titleCls: 'text-slate-900',
    defaultDuration: 4200,
  },
};

export function inferToastPayload(input, extraOptions = {}) {
  if (!input) return null;

  if (typeof input === 'object') {
    const type = TOAST_THEMES[input.type] ? input.type : 'info';
    const theme = TOAST_THEMES[type];
    return {
      type,
      title: input.title || theme.defaultTitle,
      message: String(input.message || ''),
      duration: input.duration ?? theme.defaultDuration,
      delayAnnouncementMs: input.delayAnnouncementMs ?? 0,
      silent: Boolean(input.silent),
    };
  }

  const msg = String(input).trim();
  if (!msg) return null;

  let detectedType = extraOptions.type || 'success';
  if (!extraOptions.type) {
    if (
      /gagal|salah|tidak valid|ditolak|wajib|tidak cocok|kesalahan|minimal|belum cocok/i.test(msg)
    ) {
      detectedType = 'error';
    } else if (/silakan masuk|berakhir otomatis|dibatalkan|dinonaktifkan|dihapus/i.test(msg)) {
      detectedType = 'warning';
    } else if (/dijadwalkan ulang|reschedule|jadwal kunjungan berhasil dipesan/i.test(msg)) {
      detectedType = /dipesan/i.test(msg) ? 'booking' : 'schedule';
    } else if (/keluar dari/i.test(msg)) {
      detectedType = 'info';
    }
  }

  const theme = TOAST_THEMES[detectedType] || TOAST_THEMES.info;
  return {
    type: detectedType,
    title: extraOptions.title || theme.defaultTitle,
    message: msg,
    duration: extraOptions.duration ?? theme.defaultDuration,
    delayAnnouncementMs: extraOptions.delayAnnouncementMs ?? 0,
  };
}

function ToastCardItem({ toast, topOffsetPx, onDismiss, onHeightChange, registerCloseBtn }) {
  const popoverRef = useRef(null);
  const closeBtnRef = useRef(null);
  const [paused, setPaused] = useState(false);
  const theme = TOAST_THEMES[toast.type] || TOAST_THEMES.info;
  const IconComp = theme.icon;
  const domId = `kinetra-toast-${toast.id}`;

  useEffect(() => {
    registerCloseBtn(toast.id, closeBtnRef.current);
    return () => registerCloseBtn(toast.id, null);
  }, [toast.id, registerCloseBtn]);

  // Promote toast into Top Layer via popover="manual" when supported
  useEffect(() => {
    const el = popoverRef.current;
    if (!el) return undefined;

    if (typeof el.showPopover === 'function') {
      try {
        if (!el.matches(':popover-open')) {
          el.showPopover();
        }
      } catch {
        // Fallback CSS handles rendering when showPopover is unavailable
      }
    }

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (entry) {
          onHeightChange(toast.id, Math.ceil(entry.borderBoxSize?.[0]?.blockSize || el.offsetHeight));
        }
      });
      ro.observe(el);
      return () => ro.disconnect();
    }

    onHeightChange(toast.id, el.offsetHeight || 84);
    return undefined;
  }, [toast.id, onHeightChange]);

  // Auto-dismiss timer that pauses whenever the user hovers or focuses inside the toast
  useEffect(() => {
    if (paused || !toast.duration || toast.duration <= 0) return undefined;
    const timer = setTimeout(() => {
      const el = popoverRef.current;
      if (el && el.contains(document.activeElement)) {
        setPaused(true);
        return;
      }
      onDismiss(toast.id, false);
    }, toast.duration);
    return () => clearTimeout(timer);
  }, [paused, toast.duration, toast.id, onDismiss]);

  const handleManualClose = () => {
    const wasFocusedInside = Boolean(
      popoverRef.current && popoverRef.current.contains(document.activeElement)
    );
    onDismiss(toast.id, wasFocusedInside);
  };

  return (
    <div
      ref={popoverRef}
      id={domId}
      {...{ popover: 'manual' }}
      style={{ '--toast-top': `calc(4.75rem + ${topOffsetPx}px)` }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => {
        if (!popoverRef.current?.contains(document.activeElement)) {
          setPaused(false);
        }
      }}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          setPaused(false);
        }
      }}
      onToggle={(e) => {
        if (e.newState === 'closed') {
          const wasFocusedInside = Boolean(
            popoverRef.current && popoverRef.current.contains(document.activeElement)
          );
          onDismiss(toast.id, wasFocusedInside);
        }
      }}
      className={`kinetra-toast-item rounded-2xl border overflow-hidden ${theme.cardCls}`}
    >
      <div className="relative flex items-start gap-3 p-3.5 sm:p-4 pl-4">
        <span
          aria-hidden="true"
          className={`absolute inset-y-0 left-0 w-1.5 ${theme.accentBarCls}`}
        />

        <span
          aria-hidden="true"
          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${theme.iconWrapCls}`}
        >
          <IconComp className="w-4 h-4" />
        </span>

        <div className="flex-1 min-w-0 space-y-0.5 pr-1">
          <p className={`text-xs sm:text-[13px] font-extrabold leading-snug ${theme.titleCls}`}>
            {toast.title}
          </p>
          <p className="text-xs text-slate-600 leading-relaxed break-words">{toast.message}</p>
        </div>

        <button
          ref={closeBtnRef}
          type="button"
          {...{ popoverTarget: domId, popoverTargetAction: 'hide' }}
          onClick={handleManualClose}
          aria-label={`Tutup notifikasi: ${toast.title}`}
          className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors shrink-0 cursor-pointer"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export function ToastViewport({ toasts, onDismiss, liveAnnouncement }) {
  const [heights, setHeights] = useState({});
  const closeBtnsRef = useRef({});
  const lastExternalFocusRef = useRef(null);

  useEffect(() => {
    const trackFocus = (e) => {
      const target = e.target;
      if (target instanceof HTMLElement && !target.closest('.kinetra-toast-item')) {
        lastExternalFocusRef.current = target;
      }
    };
    document.addEventListener('focusin', trackFocus);
    return () => document.removeEventListener('focusin', trackFocus);
  }, []);

  const handleHeightChange = useCallback((id, h) => {
    setHeights((prev) => (prev[id] === h ? prev : { ...prev, [id]: h }));
  }, []);

  const registerCloseBtn = useCallback((id, btnEl) => {
    if (btnEl) closeBtnsRef.current[id] = btnEl;
    else delete closeBtnsRef.current[id];
  }, []);

  const handleDismissWithFocus = useCallback(
    (id, shouldManageFocus) => {
      if (shouldManageFocus) {
        const idx = toasts.findIndex((t) => t.id === id);
        const remaining = toasts.filter((t) => t.id !== id);
        const nextToast = remaining[idx] || remaining[idx - 1] || null;

        requestAnimationFrame(() => {
          if (nextToast && closeBtnsRef.current[nextToast.id]) {
            closeBtnsRef.current[nextToast.id].focus();
          } else if (
            lastExternalFocusRef.current &&
            document.contains(lastExternalFocusRef.current)
          ) {
            lastExternalFocusRef.current.focus();
          }
        });
      }

      setHeights((prev) => {
        if (!(id in prev)) return prev;
        const copy = { ...prev };
        delete copy[id];
        return copy;
      });
      onDismiss(id);
    },
    [toasts, onDismiss]
  );

  let cumulativeTop = 0;

  return (
    <>
      {/* Pre-populated ARIA live region fallback when document.ariaNotify() is unavailable */}
      {liveAnnouncement ? (
        <p className="visually-hidden">Pengumuman notifikasi sistem</p>
      ) : null}
      <div
        id="kinetra-toast-live-region"
        aria-live="assertive"
        aria-atomic="true"
        className="visually-hidden"
      >
        {liveAnnouncement}
      </div>

      {/* Consistent accessible Toast Region container */}
      <div role="region" aria-label="Notifikasi Sistem">
        {toasts.map((toast) => {
          const offset = cumulativeTop;
          cumulativeTop += (heights[toast.id] || 84) + 10;
          return (
            <ToastCardItem
              key={toast.id}
              toast={toast}
              topOffsetPx={offset}
              onDismiss={handleDismissWithFocus}
              onHeightChange={handleHeightChange}
              registerCloseBtn={registerCloseBtn}
            />
          );
        })}
      </div>
    </>
  );
}

export function NotificationSoundToggle({ onNotify }) {
  const [muted, setMuted] = useState(() => isNotificationSoundMuted());

  useEffect(() => {
    const syncPref = () => setMuted(isNotificationSoundMuted());
    window.addEventListener('kinetra:sound-pref-changed', syncPref);
    return () => window.removeEventListener('kinetra:sound-pref-changed', syncPref);
  }, []);

  const handleToggle = () => {
    const nextMuted = !muted;
    setNotificationSoundMuted(nextMuted);
    setMuted(nextMuted);
    if (!nextMuted) {
      playNotificationChime('info', true);
      if (onNotify) {
        onNotify({
          type: 'info',
          title: 'Suara Notifikasi Aktif',
          message: 'Nada pemberitahuan akan berbunyi otomatis saat ada pembaruan.',
          silent: true,
        });
      }
    } else if (onNotify) {
      onNotify({
        type: 'info',
        title: 'Suara Notifikasi Disenyapkan',
        message: 'Notifikasi tetap tampil di layar tanpa suara.',
        silent: true,
      });
    }
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-pressed={!muted}
      title={muted ? 'Aktifkan suara notifikasi' : 'Senyapkan suara notifikasi'}
      className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[44px] rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
        muted
          ? 'border-slate-200 bg-slate-100 text-slate-500 hover:bg-slate-200/70'
          : 'border-emerald-200 bg-white hover:bg-emerald-50/70 text-slate-700'
      }`}
    >
      {muted ? (
        <VolumeX className="w-4 h-4 text-slate-400" aria-hidden="true" />
      ) : (
        <Volume2 className="w-4 h-4 text-[#34b086]" aria-hidden="true" />
      )}
      <span>{muted ? 'Suara Mati' : 'Suara Aktif'}</span>
    </button>
  );
}
