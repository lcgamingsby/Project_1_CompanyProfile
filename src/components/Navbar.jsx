import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, ShieldCheck, Stethoscope, User } from 'lucide-react';
import { BRAND } from '../data/siteData';
import { getPortalPathForRole } from '../lib/therapistAuth';
import { useDashboardDrawer } from '../lib/dashboardDrawerContext';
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
  const location = useLocation();
  const navigate = useNavigate();
  const { drawerConfig } = useDashboardDrawer();

  const drawerRef = useRef(null);
  const scrollerRef = useRef(null);
  const sheetRef = useRef(null);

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

  return (
    <>
      <nav
        aria-label="Navigasi Utama"
        className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
          scrolled
            ? 'bg-white/90 backdrop-blur-md shadow-sm border-b border-slate-100 py-3.5'
            : 'bg-transparent py-5'
        }`}
      >
        <div
          className={`max-w-7xl mx-auto px-6 flex items-center justify-between ${
            isDashboardRoute ? '' : 'lg:grid lg:grid-cols-[1fr_auto_1fr]'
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

          <div className="flex items-center gap-2.5 xl:gap-3 lg:justify-self-end">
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
                  className="px-4 py-2.5 min-h-[42px] bg-white/95 hover:bg-emerald-50/70 active:scale-[0.98] border border-emerald-200/90 hover:border-emerald-300 text-slate-800 text-xs xl:text-sm font-bold rounded-xl transition-all shadow-xs flex items-center gap-2 whitespace-nowrap"
                >
                  <User className="w-4 h-4 text-[#34b086] shrink-0" aria-hidden="true" />
                  <span className="text-pastel-gradient dark-text-white">Masuk Akun</span>
                </Link>
              )}
            </div>

            <button
              type="button"
              id="drawer-open"
              aria-label="Menu navigasi"
              aria-expanded={drawerOpen}
              aria-controls="mobile-nav-drawer"
              onClick={openMobileDrawer}
              className={`${
                isDashboardRoute ? '' : 'lg:hidden '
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
                            className={`w-4 h-4 shrink-0 ${
                              act.variant === 'danger' ? 'text-rose-600' : 'text-[#34b086]'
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
                      className={`block px-4 py-3 rounded-xl transition-colors ${
                        location.pathname === '/contact'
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
    </>
  );
}
