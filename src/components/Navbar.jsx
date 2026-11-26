import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Activity, Menu, X, ShieldCheck, ArrowRight } from 'lucide-react';
import { BRAND } from '../data/siteData';

export function Navbar({ onOpenBooking }) {
  const [scrolled, setScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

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

  // IntersectionObserver + scroll-driven backdrop fallback per modern-web-guidance `navigation-drawer`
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
        const ratio = Math.max(0, Math.min(1, 1 - scroller.scrollLeft / sheet.offsetWidth));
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
    if (!drawer || !scroller) return;
    if (!drawer.open) {
      drawer.showModal();
    }
    setDrawerOpen(true);
    if (typeof CSS !== 'undefined' && !CSS.supports('scroll-initial-target', 'nearest')) {
      scroller.scrollTo({ left: scroller.offsetWidth, behavior: 'instant' });
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    }
    scroller.scrollTo({ left: 0, behavior: 'auto' });
  };

  const closeMobileDrawer = () => {
    const drawer = drawerRef.current;
    const scroller = scrollerRef.current;
    if (!drawer || !drawer.open || !scroller) return;
    scroller.scrollTo({ left: scroller.offsetWidth, behavior: 'auto' });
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

  const isServicesActive = location.pathname.startsWith('/layanan');
  const isBlogActive = location.pathname.startsWith('/blog');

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
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between">
          <Link
            to="/"
            aria-current={location.pathname === '/' ? 'page' : undefined}
            className="flex items-center gap-2 group text-left"
          >
            <div className="p-2 bg-gradient-to-tr from-sky-600 to-teal-500 text-white rounded-xl shadow-md group-hover:scale-105 transition-transform">
              <Activity className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <span className="font-extrabold text-xl tracking-tight text-slate-800 flex items-center gap-1">
                {BRAND.name}
                <span className="h-2 w-2 rounded-full bg-teal-500 motion-safe:animate-pulse" />
              </span>
              <span className="text-[10px] text-slate-400 block font-medium -mt-1 uppercase tracking-wider">
                {BRAND.tagline}
              </span>
            </div>
          </Link>

          <div className="hidden md:flex items-center gap-8 text-sm font-semibold text-slate-600">
            <Link
              to="/layanan"
              aria-current={isServicesActive ? 'page' : undefined}
              className={`hover:text-sky-600 transition-colors py-1 ${
                isServicesActive ? 'text-sky-700 border-b-2 border-sky-600' : ''
              }`}
            >
              Layanan
            </Link>
            <button
              type="button"
              onClick={() => scrollToSection('how-it-works')}
              className="hover:text-sky-600 transition-colors cursor-pointer"
            >
              Cara Kerja
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('therapists')}
              className="hover:text-sky-600 transition-colors cursor-pointer"
            >
              Terapis
            </button>
            <Link
              to="/blog"
              aria-current={isBlogActive ? 'page' : undefined}
              className={`hover:text-sky-600 transition-colors py-1 ${
                isBlogActive ? 'text-sky-700 border-b-2 border-sky-600' : ''
              }`}
            >
              Artikel
            </Link>
            <button
              type="button"
              onClick={() => scrollToSection('faq')}
              className="hover:text-sky-600 transition-colors cursor-pointer"
            >
              FAQ
            </button>
          </div>

          <div className="hidden md:flex items-center gap-4">
            <Link
              to="/login"
              aria-current={location.pathname === '/login' ? 'page' : undefined}
              className={`px-5 py-2.5 bg-white border hover:bg-slate-50 text-slate-700 text-sm font-bold rounded-xl transition-all shadow-sm ${
                location.pathname === '/login' ? 'border-sky-500 ring-2 ring-sky-100' : 'border-slate-200'
              }`}
            >
              Masuk
            </Link>
            <button
              type="button"
              onClick={() => onOpenBooking(null)}
              className="px-5 py-2.5 bg-gradient-to-r from-sky-600 to-teal-600 hover:from-sky-700 hover:to-teal-700 text-white text-sm font-bold rounded-xl transition-all shadow-md hover:shadow-lg hover:scale-[1.02] cursor-pointer"
            >
              Cari Fisioterapis
            </button>
          </div>

          <button
            type="button"
            id="drawer-open"
            aria-label="Menu navigasi"
            aria-expanded={drawerOpen}
            aria-controls="mobile-nav-drawer"
            onClick={openMobileDrawer}
            className="md:hidden p-2 text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
          >
            <Menu className="w-6 h-6" aria-hidden="true" />
          </button>
        </div>
      </nav>

      {/* Swipeable Top-Layer Mobile Navigation Drawer */}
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
              <div className="flex items-center gap-2">
                <div className="p-2 bg-gradient-to-tr from-sky-600 to-teal-500 text-white rounded-xl shadow-sm">
                  <Activity className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <span className="font-extrabold text-lg text-slate-800 block leading-none">
                    {BRAND.name}
                  </span>
                  <span className="text-[9px] text-slate-400 uppercase tracking-wider font-semibold">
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

            <ul className="py-6 space-y-2 text-sm font-semibold text-slate-700">
              <li>
                <Link
                  to="/"
                  onClick={closeMobileDrawer}
                  aria-current={location.pathname === '/' ? 'page' : undefined}
                  className={`block px-4 py-3 rounded-xl transition-colors ${
                    location.pathname === '/'
                      ? 'bg-sky-50 text-sky-700 font-bold border-l-4 border-sky-600'
                      : 'hover:bg-slate-50'
                  }`}
                >
                  Beranda
                </Link>
              </li>
              <li>
                <Link
                  to="/layanan"
                  onClick={closeMobileDrawer}
                  aria-current={isServicesActive ? 'page' : undefined}
                  className={`block px-4 py-3 rounded-xl transition-colors ${
                    isServicesActive
                      ? 'bg-sky-50 text-sky-700 font-bold border-l-4 border-sky-600'
                      : 'hover:bg-slate-50'
                  }`}
                >
                  Layanan Fisioterapi
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => scrollToSection('how-it-works')}
                  className="w-full text-left px-4 py-3 rounded-xl hover:bg-slate-50 transition-colors"
                >
                  Cara Kerja
                </button>
              </li>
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
                <Link
                  to="/blog"
                  onClick={closeMobileDrawer}
                  aria-current={isBlogActive ? 'page' : undefined}
                  className={`block px-4 py-3 rounded-xl transition-colors ${
                    isBlogActive
                      ? 'bg-sky-50 text-sky-700 font-bold border-l-4 border-sky-600'
                      : 'hover:bg-slate-50'
                  }`}
                >
                  Artikel Kesehatan
                </Link>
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
              <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-50 text-emerald-700 text-[11px] font-semibold">
                <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600" aria-hidden="true" />
                <span>100% Terapis Terverifikasi STR</span>
              </div>
              <Link
                to="/login"
                onClick={closeMobileDrawer}
                className="block w-full text-center py-3 rounded-xl border border-slate-200 font-bold text-sm text-slate-700 hover:bg-slate-50"
              >
                Masuk Akun
              </Link>
              <button
                type="button"
                onClick={() => {
                  closeMobileDrawer();
                  onOpenBooking(null);
                }}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-sky-600 to-teal-600 text-white font-bold text-sm shadow-md flex items-center justify-center gap-2"
              >
                <span>Cari Fisioterapis</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </nav>
        </div>
      </dialog>
    </>
  );
}
