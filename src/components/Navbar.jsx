import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Bell,
  CheckCheck,
  CheckCircle2,
  Info,
  Menu,
  ShieldCheck,
  Stethoscope,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { BRAND } from '../data/siteData';
import { getPortalPathForRole } from '../lib/therapistAuth';
import { useDashboardDrawer } from '../lib/dashboardDrawerContext';
import { useNotificationHistory } from '../lib/notificationHistoryContext';
import { ThemeToggle } from './ThemeToggle';
import { NotificationSoundToggle } from './ToastViewport';

function KinetraWordmark() {
  return (
    <span className="inline-block whitespace-nowrap">
      <span className="visually-hidden">KINETRA PHYSIOTHERAPY</span>
      <span aria-hidden="true">
        {'K'}
        <svg
          viewBox="7.5 3.8 49 103"
          aria-hidden="true"
          focusable="false"
          className="kinetra-i-glyph"
        >
          <path
            fill="#2B8EB4"
            d="M41.3 3.8C25.58 9.74 15.15 19.22 15.15 32.5C15.15 51.97 37.6 71.52 37.6 81.8C37.6 93.99 27.63 100.52 22.1 106.8C42.73 101.86 48.85 88.69 48.85 80.5C48.85 61 26.78 45.12 26.78 29.5C26.78 18.19 34.11 13.3 41.3 3.8Z"
          />
          <circle cx="52.34" cy="15.09" r="3.55" fill="#2B8EB4" />
          <circle cx="47.07" cy="25.59" r="5.14" fill="#FAB60A" />
          <circle cx="41.52" cy="36.79" r="3.98" fill="#FAB60A" />
          <circle cx="22.81" cy="73.99" r="3.58" fill="#FAB60A" />
          <circle cx="17.69" cy="84.37" r="5.12" fill="#2B8EB4" />
          <circle cx="12.03" cy="95.59" r="3.95" fill="#FAB60A" />
        </svg>
        {'NETRA PHYSIOTHERAPY'}
      </span>
    </span>
  );
}

export function Navbar({ onOpenBooking, currentTherapist }) {
  const [scrolled, setScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifMounted, setNotifMounted] = useState(false);
  const [notifClosing, setNotifClosing] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { drawerConfig } = useDashboardDrawer();
  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    clearAllNotifications,
  } = useNotificationHistory();

  const drawerRef = useRef(null);
  const scrollerRef = useRef(null);
  const sheetRef = useRef(null);
  const notifCloseTimerRef = useRef(null);

  useEffect(() => {
    if (notifOpen) {
      if (notifCloseTimerRef.current) {
        clearTimeout(notifCloseTimerRef.current);
        notifCloseTimerRef.current = null;
      }
      setNotifMounted(true);
      setNotifClosing(false);
      return undefined;
    }

    if (notifMounted) {
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (prefersReduced) {
        setNotifMounted(false);
        setNotifClosing(false);
        return undefined;
      }
      setNotifClosing(true);
      notifCloseTimerRef.current = setTimeout(() => {
        setNotifMounted(false);
        setNotifClosing(false);
        notifCloseTimerRef.current = null;
      }, 220);
    }

    return () => {
      if (notifCloseTimerRef.current) {
        clearTimeout(notifCloseTimerRef.current);
        notifCloseTimerRef.current = null;
      }
    };
  }, [notifOpen, notifMounted]);

  useEffect(() => {
    if (!notifOpen) return undefined;
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        setNotifOpen(false);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [notifOpen]);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const drawer = drawerRef.current;
    const scroller = scrollerRef.current;
    const sheet = sheetRef.current;
    if (!drawer || !scroller || !sheet) return;

    const visibleThreshold = 1 / Math.max(window.innerWidth, 320);

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.at(-1);
        if (!entry) return;
        if (entry.intersectionRatio < visibleThreshold && drawer.open) {
          drawer.close();
          setDrawerOpen(false);
        } else if (entry.intersectionRatio === 1 && drawer.open) {
          setDrawerOpen(true);
        }
      },
      { root: drawer, threshold: [visibleThreshold, 1] }
    );
    observer.observe(sheet);

    let cleanupScroll = null;
    if (typeof CSS !== 'undefined' && !CSS.supports('animation-timeline: scroll()')) {
      const updateBackdrop = () => {
        if (!sheet.offsetWidth) return;
        const ratio = Math.max(0, Math.min(1, scroller.scrollLeft / sheet.offsetWidth));
        drawer.style.setProperty('--drawer-backdrop', String(ratio));
      };
      scroller.addEventListener('scroll', updateBackdrop, { passive: true });
      cleanupScroll = () => scroller.removeEventListener('scroll', updateBackdrop);
    }

    const handleCancel = (e) => {
      if (e.cancelable) {
        e.preventDefault();
        closeMobileDrawer();
      }
    };
    drawer.addEventListener('cancel', handleCancel);

    return () => {
      observer.disconnect();
      if (cleanupScroll) cleanupScroll();
      drawer.removeEventListener('cancel', handleCancel);
    };
  }, []);

  const openMobileDrawer = async () => {
    const drawer = drawerRef.current;
    const scroller = scrollerRef.current;
    const sheet = sheetRef.current;
    if (!drawer || !scroller) return;
    if (!drawer.open) {
      drawer.showModal();
    }
    setDrawerOpen(true);
    if (typeof CSS !== 'undefined' && !CSS.supports('scroll-initial-target', 'nearest')) {
      scroller.scrollTo({ left: 0, behavior: 'instant' });
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    }
    scroller.scrollTo({
      left: sheet?.offsetWidth || scroller.scrollWidth,
      behavior: 'auto',
    });
  };

  const closeMobileDrawer = () => {
    const drawer = drawerRef.current;
    const scroller = scrollerRef.current;
    if (!drawer || !drawer.open || !scroller) return;
    scroller.scrollTo({ left: 0, behavior: 'auto' });
  };

  const scrollToSection = (sectionId) => {
    closeMobileDrawer();
    if (location.pathname !== '/') {
      navigate('/', { state: { scrollTo: sectionId } });
      return;
    }
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const isHomePage = location.pathname === '/';
  const isServicesActive = location.pathname.startsWith('/layanan');
  const isBlogActive = location.pathname.startsWith('/blog');
  const isDashboardRoute =
    location.pathname.startsWith('/portal-pelanggan') ||
    location.pathname.startsWith('/portal-terapis') ||
    location.pathname.startsWith('/portal-admin');

  useEffect(() => {
    if (!notifOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setNotifOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [notifOpen]);

  const formatNotifTime = (iso) => {
    if (!iso) return '';
    try {
      return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(iso));
    } catch {
      return '';
    }
  };

  return (
    <>
      <nav
        aria-label="Navigasi Utama"
        className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${scrolled
          ? 'bg-white/90 backdrop-blur-md shadow-sm border-b border-slate-100 py-3.5'
          : 'bg-transparent py-5'
          }`}
      >
        <div
          className={`max-w-7xl mx-auto px-6 flex items-center justify-between ${isDashboardRoute ? '' : 'lg:grid lg:grid-cols-[1fr_auto_1fr]'
            }`}
        >
          <Link
            to="/"
            aria-current={location.pathname === '/' ? 'page' : undefined}
            className="flex items-center gap-2 group text-left lg:justify-self-start"
          >
            <img
              src={BRAND.logoUrl}
              alt=""
              width="36"
              height="36"
              className="w-8 h-8 sm:w-9 sm:h-9 object-contain rounded-lg shrink-0 group-hover:scale-105 transition-transform"
            />
            <div>
              <span className="font-extrabold text-xs sm:text-sm lg:text-[15px] tracking-tight text-slate-800 flex items-center gap-1.5 whitespace-nowrap leading-tight">
                <KinetraWordmark />
                <span className="h-1.5 w-1.5 rounded-full bg-teal-500 shrink-0 motion-safe:animate-pulse" />
              </span>
              <span className="text-[7.5px] sm:text-[8.5px] text-slate-400 block font-medium uppercase tracking-wider">
                {BRAND.tagline}
              </span>
            </div>
          </Link>

          {!isDashboardRoute && (
            <div className="hidden lg:flex items-center justify-center gap-6 xl:gap-8 text-sm font-semibold text-slate-600 lg:justify-self-center">
              {!isHomePage && (
                <Link
                  to="/"
                  className="hover-pastel-gradient transition-colors py-1"
                >
                  Beranda
                </Link>
              )}
              {!isServicesActive && (
                <Link
                  to="/layanan"
                  onMouseEnter={() => import('../pages/SubPages').catch(() => {})}
                  onFocus={() => import('../pages/SubPages').catch(() => {})}
                  className="hover-pastel-gradient transition-colors py-1"
                >
                  Layanan
                </Link>
              )}

              <button
                type="button"
                onClick={() => scrollToSection('therapists')}
                className="hover-pastel-gradient transition-colors cursor-pointer"
              >
                Terapis
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('faq')}
                className="hover-pastel-gradient transition-colors cursor-pointer"
              >
                FAQ
              </button>
            </div>
          )}

          <div className="flex items-center gap-2 xl:gap-3 lg:justify-self-end">
            {!isDashboardRoute && (
              <div className="hidden lg:flex items-center gap-2.5 xl:gap-3">
                <ThemeToggle />
                {currentTherapist ? (
                  <Link
                    to={getPortalPathForRole(currentTherapist.accountRole)}
                    className="px-4 py-2.5 min-h-[42px] bg-white/95 hover:bg-emerald-50/70 active:scale-[0.98] border border-emerald-200/90 hover:border-emerald-300 text-slate-800 text-xs xl:text-sm font-bold rounded-xl transition-all shadow-xs flex items-center gap-2 whitespace-nowrap"
                  >
                    {currentTherapist.accountRole === 'customer' ? (
                      <User className="w-4 h-4 text-[#34b086] shrink-0" aria-hidden="true" />
                    ) : (
                      <Stethoscope className="w-4 h-4 text-[#34b086] shrink-0" aria-hidden="true" />
                    )}
                    <span className="text-pastel-gradient dark-text-white">
                      {currentTherapist.accountRole === 'admin'
                        ? 'Dashboard Admin'
                        : currentTherapist.accountRole === 'customer'
                          ? 'Dashboard Pelanggan'
                          : 'Dashboard Terapis'}
                    </span>
                  </Link>
                ) : (
                  <Link
                    to="/login"
                    onMouseEnter={() => import('../pages/TherapistAuthPages').catch(() => { })}
                    onFocus={() => import('../pages/TherapistAuthPages').catch(() => { })}
                    className="px-4 py-2.5 min-h-[42px] bg-white/95 hover:bg-emerald-50/70 active:scale-[0.98] border border-emerald-200/90 hover:border-emerald-300 text-slate-800 text-xs xl:text-sm font-bold rounded-xl transition-all shadow-xs flex items-center gap-2 whitespace-nowrap"
                  >
                    <User className="w-4 h-4 text-[#34b086] shrink-0" aria-hidden="true" />
                    <span className="text-pastel-gradient dark-text-white">Masuk Akun</span>
                  </Link>
                )}
              </div>
            )}

            {(isDashboardRoute || currentTherapist) && (
              <button
                type="button"
                aria-label="Histori notifikasi"
                aria-expanded={notifOpen}
                aria-controls="notification-history-drawer"
                onClick={() => {
                  if (drawerOpen) closeMobileDrawer();
                  setNotifOpen((prev) => !prev);
                }}
                className="relative p-2 text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                <Bell className="w-5 h-5" aria-hidden="true" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-extrabold flex items-center justify-center leading-none">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>
            )}

            <button
              type="button"
              id="drawer-open"
              aria-label="Menu navigasi"
              aria-expanded={drawerOpen}
              aria-controls="mobile-nav-drawer"
              onClick={() => {
                setNotifOpen(false);
                openMobileDrawer();
              }}
              className={`${isDashboardRoute ? '' : 'lg:hidden '
                }p-2 text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer`}
            >
              <Menu className="w-6 h-6" aria-hidden="true" />
            </button>
          </div>
        </div>
      </nav>

      <dialog
        ref={drawerRef}
        id="mobile-nav-drawer"
        aria-label="Menu navigasi mobile"
        className="Drawer"
        onClick={(e) => {
          if (sheetRef.current && !sheetRef.current.contains(e.target)) {
            closeMobileDrawer();
          }
        }}
      >
        <div ref={scrollerRef} className="Drawer-scroller">
          <nav ref={sheetRef} aria-label="Menu Mobile" className="Drawer-sheet p-6">
            <div className="flex items-center justify-between pb-5 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <img
                  src={BRAND.logoUrl}
                  alt=""
                  width="36"
                  height="36"
                  className="w-9 h-9 object-contain rounded-lg shrink-0"
                />
                <div>
                  <span className="font-extrabold text-xs sm:text-sm tracking-tight text-slate-800 block leading-tight">
                    <KinetraWordmark />
                  </span>
                  <span className="text-[7.5px] text-slate-400 uppercase tracking-wider font-semibold block">
                    {BRAND.tagline}
                  </span>
                </div>
              </div>
              <button
                type="button"
                aria-label="Tutup menu"
                autoFocus
                onClick={closeMobileDrawer}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {isDashboardRoute ? (
              <div className="py-5 space-y-3">
                {drawerConfig?.roleLabel && (
                  <div className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                      {drawerConfig.roleLabel}
                    </span>
                    {drawerConfig.userName && (
                      <p className="text-xs font-extrabold text-slate-800 truncate mt-0.5">
                        {drawerConfig.userName}
                      </p>
                    )}
                    {drawerConfig.userEmail && (
                      <p className="text-[11px] text-slate-500 truncate">
                        {drawerConfig.userEmail}
                      </p>
                    )}
                  </div>
                )}

                <div className="space-y-2.5">
                  <ThemeToggle showLabel />
                  {drawerConfig?.showNotificationSound && (
                    <div className="w-full [&>button]:w-full [&>button]:justify-start">
                      <NotificationSoundToggle onNotify={drawerConfig.onNotify} />
                    </div>
                  )}
                  {(drawerConfig?.actions || []).map((act) => {
                    const IconComp = act.icon;
                    const variantClass =
                      act.variant === 'danger'
                        ? 'border-rose-200 bg-rose-50/70 hover:bg-rose-100/80 text-rose-700'
                        : act.variant === 'emerald'
                          ? 'border-emerald-200 bg-emerald-50/80 hover:bg-emerald-100 text-teal-800'
                          : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700';
                    return (
                      <button
                        key={act.id}
                        type="button"
                        disabled={act.disabled}
                        onClick={() => {
                          closeMobileDrawer();
                          act.onClick?.();
                        }}
                        className={`w-full inline-flex items-center justify-start gap-2.5 px-4 py-3 min-h-[44px] rounded-xl border text-xs font-bold transition-colors cursor-pointer disabled:opacity-60 ${variantClass}`}
                      >
                        {IconComp && (
                          <IconComp
                            className={`w-4 h-4 shrink-0 ${act.variant === 'danger' ? 'text-rose-600' : 'text-[#34b086]'
                              } ${act.spinning ? 'animate-spin' : ''}`}
                            aria-hidden="true"
                          />
                        )}
                        <span>{act.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <>
                <ul className="py-6 space-y-2 text-sm font-semibold text-slate-700">
                  {!isHomePage && (
                    <li>
                      <Link
                        to="/"
                        onClick={closeMobileDrawer}
                        className="block px-4 py-3 rounded-xl hover:bg-slate-50 transition-colors"
                      >
                        Beranda
                      </Link>
                    </li>
                  )}
                  {!isServicesActive && (
                    <li>
                      <Link
                        to="/layanan"
                        onClick={closeMobileDrawer}
                        className="block px-4 py-3 rounded-xl hover:bg-slate-50 transition-colors"
                      >
                        Layanan Fisioterapi
                      </Link>
                    </li>
                  )}

                  <li>
                    <button
                      type="button"
                      onClick={() => scrollToSection('therapists')}
                      className="w-full text-left px-4 py-3 rounded-xl hover:bg-slate-50 transition-colors"
                    >
                      Mitra Terapis
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => scrollToSection('faq')}
                      className="w-full text-left px-4 py-3 rounded-xl hover:bg-slate-50 transition-colors"
                    >
                      Tanya Jawab (FAQ)
                    </button>
                  </li>
                  <li>
                    <Link
                      to="/contact"
                      onClick={closeMobileDrawer}
                      aria-current={location.pathname === '/contact' ? 'page' : undefined}
                      className={`block px-4 py-3 rounded-xl transition-colors ${location.pathname === '/contact'
                        ? 'bg-sky-50 text-sky-700 font-bold border-l-4 border-sky-600'
                        : 'hover:bg-slate-50'
                        }`}
                    >
                      Pusat Bantuan & Kontak
                    </Link>
                  </li>
                </ul>

                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <ThemeToggle showLabel />
                  <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-50/70 border border-emerald-100 text-[11px] font-semibold">
                    <ShieldCheck className="w-4 h-4 shrink-0 text-[#34b086]" aria-hidden="true" />
                    <span className="text-pastel-gradient">100% Terapis Terverifikasi STR</span>
                  </div>
                  {currentTherapist ? (
                    <Link
                      to={getPortalPathForRole(currentTherapist.accountRole)}
                      onClick={closeMobileDrawer}
                      className="flex items-center justify-center gap-2 w-full py-3 min-h-[44px] rounded-xl bg-white border border-emerald-200/90 hover:bg-emerald-50/60 font-bold text-sm text-slate-800 transition-colors"
                    >
                      {currentTherapist.accountRole === 'customer' ? (
                        <User className="w-4 h-4 text-[#34b086] shrink-0" aria-hidden="true" />
                      ) : (
                        <Stethoscope className="w-4 h-4 text-[#34b086] shrink-0" aria-hidden="true" />
                      )}
                      <span className="text-pastel-gradient dark-text-white">
                        {currentTherapist.accountRole === 'admin'
                          ? 'Dashboard Admin'
                          : currentTherapist.accountRole === 'customer'
                            ? 'Dashboard Pelanggan'
                            : 'Dashboard Terapis'}
                      </span>
                    </Link>
                  ) : (
                    <Link
                      to="/login"
                      onMouseEnter={() => import('../pages/TherapistAuthPages').catch(() => { })}
                      onFocus={() => import('../pages/TherapistAuthPages').catch(() => { })}
                      onClick={closeMobileDrawer}
                      className="flex items-center justify-center gap-2 w-full py-3 min-h-[44px] rounded-xl bg-white border border-emerald-200/90 hover:bg-emerald-50/60 font-bold text-sm text-slate-800 transition-colors"
                    >
                      <User className="w-4 h-4 text-[#34b086] shrink-0" aria-hidden="true" />
                      <span className="text-pastel-gradient dark-text-white">Masuk Akun</span>
                    </Link>
                  )}
                </div>
              </>
            )}
          </nav>
        </div>
      </dialog>

      {notifMounted && (
        <div className="fixed inset-0 z-[70] flex justify-end">
          <div
            className={`notif-backdrop ${notifClosing ? 'is-closing' : 'is-opening'} fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]`}
            aria-hidden="true"
            onClick={() => setNotifOpen(false)}
          />
          <aside
            id="notification-history-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Histori Notifikasi"
            className={`notif-drawer-panel ${notifClosing ? 'is-closing' : 'is-opening'} relative z-10 w-[min(22rem,88dvw)] max-w-full h-full bg-white text-slate-900 border-l border-slate-200 shadow-2xl flex flex-col`}
          >
            <div className="flex items-center justify-between gap-2 px-5 py-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#34b086] shrink-0" aria-hidden="true" />
                <h2 className="text-sm font-extrabold text-slate-800">Histori Notifikasi</h2>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-extrabold">
                    {unreadCount} baru
                  </span>
                )}
              </div>
              <button
                type="button"
                aria-label="Tutup histori notifikasi"
                onClick={() => setNotifOpen(false)}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {notifications.length > 0 && (
              <div className="flex items-center justify-between gap-2 px-5 py-2.5 border-b border-slate-100 bg-slate-50/70">
                <button
                  type="button"
                  onClick={markAllAsRead}
                  disabled={unreadCount === 0}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-teal-800 text-xs font-bold disabled:opacity-50 cursor-pointer"
                >
                  <CheckCheck className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
                  <span>Baca Semua</span>
                </button>
                <button
                  type="button"
                  onClick={clearAllNotifications}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-bold cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Hapus Semua</span>
                </button>
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
              {notifications.length === 0 ? (
                <div className="py-14 text-center space-y-2">
                  <Bell className="w-8 h-8 text-slate-300 mx-auto" aria-hidden="true" />
                  <p className="text-xs font-bold text-slate-600">Belum ada histori notifikasi</p>
                  <p className="text-[11px] text-slate-400">
                    Semua pemberitahuan aktivitas akun dan jadwal akan tercatat di sini.
                  </p>
                </div>
              ) : (
                notifications.map((item) => {
                  const IconComp =
                    item.type === 'success'
                      ? CheckCircle2
                      : item.type === 'warning' || item.type === 'error'
                        ? AlertCircle
                        : Info;
                  const iconColor =
                    item.type === 'success'
                      ? 'text-emerald-600'
                      : item.type === 'error'
                        ? 'text-rose-600'
                        : item.type === 'warning'
                          ? 'text-amber-600'
                          : 'text-sky-600';

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => markAsRead(item.id)}
                      className={`w-full text-left p-3.5 rounded-2xl border transition-colors space-y-1 cursor-pointer ${item.read
                        ? 'bg-white border-slate-200/70 opacity-80'
                        : 'bg-emerald-50/50 border-emerald-200'
                        }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <IconComp className={`w-3.5 h-3.5 shrink-0 ${iconColor}`} aria-hidden="true" />
                          <span className="text-xs font-extrabold text-slate-800 truncate">
                            {item.title}
                          </span>
                        </div>
                        {!item.read && (
                          <span
                            className="w-2 h-2 rounded-full bg-rose-500 shrink-0 mt-1"
                            aria-label="Belum dibaca"
                          />
                        )}
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">{item.message}</p>
                      {item.createdAt && (
                        <span className="block text-[10px] font-mono text-slate-400">
                          {formatNotifTime(item.createdAt)}
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
