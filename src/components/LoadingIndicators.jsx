import React, { useEffect, useRef, useState } from 'react';

export function LoadingSpinner({ label = 'Memuat...', size = 36, thickness = 3, className = '' }) {
  return (
    <progress
      aria-label={label}
      className={`loading-spinner ${className}`}
      style={{
        '--size': `${size}px`,
        '--thickness': `${thickness}px`,
      }}
    />
  );
}

export function FullPageLoading({ label = 'Memeriksa sesi akun...' }) {
  return (
    <div className="pt-32 pb-20 min-h-screen flex flex-col items-center justify-center gap-3.5 px-6">
      <LoadingSpinner label={label} size={42} thickness={3} />
      <p role="status" className="text-sm font-semibold text-slate-600">
        {label}
      </p>
    </div>
  );
}

export function CardListSkeleton({
  label = 'Memuat data...',
  count = 3,
  compact = false,
}) {
  const [statusText, setStatusText] = useState('');
  const lastMsgRef = useRef('');

  useEffect(() => {
    const timer = setTimeout(() => {
      const nextMsg = lastMsgRef.current === label ? `${label}\u00A0` : label;
      lastMsgRef.current = nextMsg;
      setStatusText(nextMsg);
    }, 100);
    return () => {
      clearTimeout(timer);
      setStatusText('');
    };
  }, [label]);

  return (
    <div className="space-y-3">
      <p className="visually-hidden" role="status">
        {statusText}
      </p>
      <div
        className="skeleton space-y-3.5"
        aria-busy="true"
        inert=""
        aria-hidden="true"
      >
        {Array.from({ length: count }).map((_, idx) => (
          <article
            key={idx}
            className="p-5 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-3"
          >
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="space-y-2 flex-1 min-w-0">
                <div className="flex flex-wrap gap-2">
                  <span className="skeleton-chip px-2.5 py-0.5 rounded-full text-[11px] font-bold">
                    Menunggu Konfirmasi
                  </span>
                  <span className="skeleton-chip px-2.5 py-0.5 rounded-lg text-[11px] font-bold">
                    20 Des 2026 • 09:00 WIB
                  </span>
                </div>
                <h3 className="text-base font-extrabold leading-snug w-3/4">
                  Nama Pasien Kinetra Physiotherapy
                </h3>
                {!compact && (
                  <p className="text-xs leading-relaxed w-2/3">
                    Kategori Layanan Fisioterapi Homecare
                  </p>
                )}
              </div>
              <div className="flex gap-2 shrink-0">
                <button
                  type="button"
                  tabIndex={-1}
                  className="px-3 py-1.5 min-h-[36px] rounded-xl border text-xs font-bold"
                >
                  Buka Detail
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
