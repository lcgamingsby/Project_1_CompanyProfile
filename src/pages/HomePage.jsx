import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import gsap from 'gsap';
import {
  Activity,
  ShieldCheck,
  CircleChevronRight,
  Brain,
  Trophy,
  Baby,
  HeartHandshake,
  Wind,
  Star,
  Award,
  ArrowRight,
  Search,
  Users,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Pause,
  Play,
  Copy,
  Check,
} from 'lucide-react';
import {
  BRAND,
  HERO_STATS,
  SERVICES,
  SERVICE_PILLS,
  PROMOTIONS,
  THERAPISTS,
  HOW_IT_WORKS,
  ARTICLES,
  MAIN_FEATURES,
  TESTIMONIALS,
  FAQS,
} from '../data/siteData';
import { WordReveal, ScrollStaggerGroup, MotionCard } from '../components/WordReveal';
import { GooglePlayIcon, AppleIcon } from '../components/Footer';

const SERVICE_ICONS = {
  Activity,
  Brain,
  Trophy,
  Baby,
  HeartHandshake,
  Wind,
};

const STEP_ICONS = {
  Search,
  Users,
  Calendar,
  Activity,
};

function formatIDR(amount) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

function HeroPromoCarousel({ promotions, onClaimPromo }) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const heroCardRef = useRef(null);

  useEffect(() => {
    const el = heroCardRef.current;
    if (!el) return;
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.fromTo(
        el,
        { opacity: 0, y: 36, scale: 0.94 },
        { opacity: 1, y: 0, scale: 1, duration: 0.9, delay: 0.2, ease: 'back.out(1.2)' }
      );
    });
    return () => mm.revert();
  }, []);

  useEffect(() => {
    if (!promotions || promotions.length <= 1 || isPaused) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const timer = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % promotions.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [promotions, isPaused]);

  return (
    <MotionCard
      as="div"
      maxTilt={2.5}
      className="w-full h-full rounded-3xl overflow-hidden shadow-2xl group"
    >
      <div ref={heroCardRef} className="relative w-full h-full">
        {promotions.map((promo, idx) => {
          const isCurrent = idx === activeIdx;
          return (
            <div
              key={promo.id}
              aria-hidden={!isCurrent}
              className={`absolute inset-0 transition-opacity duration-700 ${
                isCurrent ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
              }`}
            >
              <img
                src={promo.imageUrl}
                alt={promo.title}
                width="800"
                height="500"
                fetchPriority={idx === 0 ? 'high' : 'low'}
                loading={idx === 0 ? undefined : 'lazy'}
                className="card-media-zoom absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-slate-900/40 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-6 md:p-8 transform translate-y-1 group-hover:translate-y-0 transition-transform duration-500">
                <span className="inline-block px-3 py-1 bg-teal-500 text-white text-[10px] font-bold uppercase tracking-widest rounded-full mb-3">
                  Promo Spesial
                </span>
                <h3 className="text-2xl md:text-3xl font-extrabold text-white leading-tight mb-2">
                  {promo.title}
                </h3>
                <p className="text-sm text-slate-200 line-clamp-2 mb-4">{promo.description}</p>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="bg-white/20 backdrop-blur-md border border-white/30 text-white px-4 py-2 rounded-xl flex items-center gap-2">
                    <span className="text-[10px] uppercase font-medium tracking-wider text-slate-300">
                      Kode:
                    </span>
                    <span className="font-mono font-bold text-sm">{promo.promoCode}</span>
                  </div>
                  <button
                    type="button"
                    tabIndex={isCurrent ? 0 : -1}
                    onClick={() => onClaimPromo(promo)}
                    className="bg-white text-sky-700 font-bold px-5 py-2.5 rounded-xl hover:bg-sky-50 transition-colors text-sm cursor-pointer"
                  >
                    Klaim Sekarang
                  </button>
                </div>
              </div>
            </div>
          );
        })}

        {promotions.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Promo sebelumnya"
              onClick={() =>
                setActiveIdx((prev) => (prev - 1 + promotions.length) % promotions.length)
              }
              className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/20 hover:bg-white/40 backdrop-blur-sm flex items-center justify-center text-white z-20 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Promo berikutnya"
              onClick={() => setActiveIdx((prev) => (prev + 1) % promotions.length)}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/20 hover:bg-white/40 backdrop-blur-sm flex items-center justify-center text-white z-20 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" aria-hidden="true" />
            </button>

            <div className="absolute top-4 right-4 z-20 flex items-center gap-2 bg-slate-900/40 backdrop-blur-md px-2.5 py-1.5 rounded-full border border-white/15">
              <div className="flex items-center gap-1.5">
                {promotions.map((p, idx) => (
                  <button
                    key={p.id}
                    type="button"
                    aria-label={`Tampilkan promo ${idx + 1}`}
                    onClick={() => setActiveIdx(idx)}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      idx === activeIdx ? 'bg-white w-5' : 'bg-white/45 hover:bg-white/80 w-2'
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => setIsPaused((p) => !p)}
                aria-label={isPaused ? 'Putar slide promo otomatis' : 'Jeda slide promo otomatis'}
                className="text-white/90 hover:text-white p-0.5 rounded-full cursor-pointer"
              >
                {isPaused ? (
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>
            </div>
          </>
        )}
      </div>
    </MotionCard>
  );
}

function AppPhoneMockup() {
  return (
    <div className="w-full h-full bg-slate-50 pt-8 px-3.5 pb-4 flex flex-col justify-between text-left select-none">
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[9px] text-slate-400 font-semibold block">Selamat Pagi,</span>
            <span className="text-xs font-extrabold text-slate-800">Bpk. Budi Santoso</span>
          </div>
          <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-sky-600 to-teal-500 text-white text-[10px] font-bold flex items-center justify-center">
            BS
          </div>
        </div>

        <div className="p-3 rounded-2xl bg-gradient-to-r from-sky-600 to-teal-600 text-white space-y-1.5 shadow-md">
          <span className="text-[8px] uppercase tracking-wider bg-white/20 px-2 py-0.5 rounded-full font-bold inline-block">
            Sesi Berikutnya
          </span>
          <div className="text-[11px] font-bold leading-snug">Rehabilitasi Pasca-Stroke #3</div>
          <div className="text-[9px] text-sky-100">Kamis, 09:00 WIB • Kunjungan Rumah</div>
        </div>

        <div className="bg-white p-3 rounded-2xl border border-slate-100 shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-800">Progres SOAP Digital</span>
            <span className="text-[9px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">
              +24% Gerak
            </span>
          </div>
          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
            <div className="bg-gradient-to-r from-sky-500 to-teal-500 h-full w-3/4 rounded-full" />
          </div>
          <p className="text-[9px] text-slate-500 leading-relaxed">
            Rentang fleksi bahu meningkat dari 95° ke 130°. Skala nyeri turun menjadi 2/10.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="bg-white p-2.5 rounded-xl border border-slate-100">
            <span className="text-sm block mb-0.5">🏠</span>
            <span className="text-[9px] font-bold text-slate-700 block">Home Visit</span>
            <span className="text-[8px] text-slate-400">STR Aktif</span>
          </div>
          <div className="bg-white p-2.5 rounded-xl border border-slate-100">
            <span className="text-sm block mb-0.5">📹</span>
            <span className="text-[9px] font-bold text-slate-700 block">Tele-Fisio</span>
            <span className="text-[8px] text-slate-400">Konsultasi</span>
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-100 rounded-2xl py-2 px-3 flex items-center justify-around text-[8px] font-bold text-slate-400">
        <span className="text-sky-600">Beranda</span>
        <span>Jadwal</span>
        <span>SOAP</span>
        <span>Profil</span>
      </div>
    </div>
  );
}

export function HomePage({ onOpenBooking, onNotify }) {
  const articleTrackRef = useRef(null);
  const faqContainerRef = useRef(null);
  const [copiedCode, setCopiedCode] = useState(null);
  const [allFaqExpanded, setAllFaqExpanded] = useState(false);
  const location = useLocation();

  useEffect(() => {
    if (location.state?.scrollTo) {
      const id = location.state.scrollTo;
      requestAnimationFrame(() => {
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  }, [location.state]);

  const scrollArticles = (dir) => {
    const track = articleTrackRef.current;
    if (!track) return;
    track.scrollBy({ left: dir * track.clientWidth * 0.85, behavior: 'smooth' });
  };

  const handleCopyPromo = (promo) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(promo.promoCode).catch(() => {});
    }
    setCopiedCode(promo.promoCode);
    if (onNotify) {
      onNotify(`Kode voucher ${promo.promoCode} berhasil disalin!`);
    }
    setTimeout(() => setCopiedCode(null), 2500);
  };

  const toggleAllFaqs = () => {
    const container = faqContainerRef.current;
    if (!container) return;
    const nextExpand = !allFaqExpanded;
    const detailsList = container.querySelectorAll('details.faq-details');
    detailsList.forEach((d) => {
      d.open = nextExpand;
    });
    setAllFaqExpanded(nextExpand);
  };

  const syncFaqState = () => {
    const container = faqContainerRef.current;
    if (!container) return;
    const detailsList = Array.from(container.querySelectorAll('details.faq-details'));
    if (detailsList.length > 0) {
      setAllFaqExpanded(detailsList.every((d) => d.open));
    }
  };

  return (
    <div>
      {/* 1. HERO SECTION */}
      <header className="relative pt-24 md:pt-32 pb-16 md:pb-24 overflow-hidden bg-gradient-to-b from-sky-50 via-slate-50/30 to-slate-50">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6 text-center lg:text-left z-10">
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-sky-500/10 border border-sky-200/50 text-sky-700 rounded-full text-xs font-bold shadow-sm">
                <ShieldCheck className="w-4 h-4 text-sky-600 shrink-0" aria-hidden="true" />
                <span>100% Fisioterapis Terverifikasi STR Resmi</span>
              </div>
              <a
                href="#aplikasi"
                className="inline-flex items-center gap-2 px-3 py-1.5 bg-teal-500/10 border border-teal-200/60 text-teal-700 hover:bg-teal-500/20 rounded-full text-xs font-bold shadow-sm transition-colors"
              >
                <span className="relative flex h-2 w-2">
                  <span className="motion-safe:animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-500 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-teal-600" />
                </span>
                <span>Baru! Aplikasi {BRAND.name} kini di Google Play</span>
              </a>
            </div>

            <WordReveal
              as="h1"
              className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-800 leading-tight"
              stagger={0.07}
              duration={0.75}
              once
              segments={[
                { text: 'Fisioterapis Datang ke Rumah, ', className: '' },
                {
                  text: 'Aman & Profesional',
                  className:
                    'text-transparent bg-clip-text bg-gradient-to-r from-sky-600 to-teal-600',
                },
              ]}
            />

            <WordReveal
              as="p"
              className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl mx-auto lg:mx-0 font-normal"
              stagger={0.03}
              delay={0.15}
              once
              text={`${BRAND.name} menghadirkan fisioterapis profesional langsung ke rumah Anda. Terintegrasi dengan rekam medis digital untuk memantau progres pemulihan Anda secara akurat.`}
            />

            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
              <button
                type="button"
                onClick={() => onOpenBooking(null)}
                className="w-full sm:w-auto px-8 py-4 bg-gradient-to-r from-sky-600 to-teal-600 hover:from-sky-700 hover:to-teal-700 active:scale-[0.98] text-white font-bold rounded-2xl transition-all shadow-lg hover:shadow-xl hover:scale-[1.02] text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Pesan Fisioterapi</span>
                <CircleChevronRight className="w-5 h-5 text-sky-100" aria-hidden="true" />
              </button>
              <a
                href="#aplikasi"
                className="w-full sm:w-auto px-6 py-4 bg-slate-900 hover:bg-black active:scale-[0.98] text-white font-bold rounded-2xl transition-all shadow-lg text-sm flex items-center justify-center gap-2"
              >
                <GooglePlayIcon className="w-5 h-5 fill-current" />
                <span>Unduh di Google Play</span>
              </a>
            </div>

            <ScrollStaggerGroup
              className="pt-6 border-t border-slate-200/60 grid grid-cols-3 gap-4 text-center lg:text-left max-w-md mx-auto lg:mx-0"
              stagger={0.12}
            >
              {HERO_STATS.map((stat) => (
                <div key={stat.label} className="space-y-1">
                  <span className="text-2xl font-extrabold text-slate-800 block">{stat.value}</span>
                  <span className="text-[10px] text-slate-500 font-medium uppercase tracking-wider block">
                    {stat.label}
                  </span>
                </div>
              ))}
            </ScrollStaggerGroup>
          </div>

          <div className="lg:col-span-5 h-[350px] sm:h-[450px] lg:h-[500px] flex items-center justify-center relative">
            <div className="absolute inset-0 z-0">
              <HeroPromoCarousel
                promotions={PROMOTIONS}
                onClaimPromo={(promo) => {
                  handleCopyPromo(promo);
                  onOpenBooking(promo.title);
                }}
              />
            </div>
          </div>
        </div>
      </header>

      {/* 2. SERVICES SECTION */}
      <section id="services" className="py-20 bg-white scroll-mt-20">
        <div className="max-w-7xl mx-auto px-6 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <WordReveal
              as="span"
              className="text-xs font-bold text-sky-600 uppercase tracking-widest block"
              text="Layanan Medis"
            />
            <WordReveal
              as="h2"
              className="text-3xl font-extrabold text-slate-800"
              stagger={0.06}
              text="Pilihan Layanan Fisioterapi"
            />
            <WordReveal
              as="p"
              className="text-sm text-slate-500 leading-relaxed font-normal"
              stagger={0.03}
              text="Pilih layanan rehabilitasi sesuai dengan kebutuhan keluhan medis Anda."
            />
          </div>

          <ScrollStaggerGroup
            className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6"
            stagger={0.08}
          >
            {SERVICES.map((service) => {
              const IconComp = SERVICE_ICONS[service.icon] || Activity;
              return (
                <MotionCard
                  key={service.id}
                  as="button"
                  type="button"
                  onClick={() => onOpenBooking(service.name)}
                  className="group p-6 bg-slate-50 hover:bg-sky-50/70 border border-slate-100 rounded-2xl space-y-4 text-left cursor-pointer"
                >
                  <span className="card-icon-badge text-sky-600 bg-white p-3 rounded-xl shadow-sm inline-block">
                    <IconComp className="w-6 h-6" aria-hidden="true" />
                  </span>
                  <WordReveal
                    as="h3"
                    className="text-lg font-bold text-slate-800"
                    stagger={0.05}
                    text={service.name}
                  />
                  <WordReveal
                    as="p"
                    className="text-xs text-slate-500 leading-relaxed font-normal"
                    stagger={0.025}
                    text={service.description}
                  />
                </MotionCard>
              );
            })}
          </ScrollStaggerGroup>

          <div className="flex flex-wrap justify-center gap-2 text-xs">
            <span className="text-slate-500 py-1.5">Pelajari layanan:</span>
            {SERVICE_PILLS.map((pill) => (
              <Link
                key={pill.slug}
                to={`/layanan/${pill.slug}`}
                className={
                  pill.highlight
                    ? 'rounded-full border border-sky-200 bg-sky-50 px-3 py-1.5 font-semibold text-sky-700 hover:border-sky-400 hover:-translate-y-0.5 transition-all'
                    : 'rounded-full border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:border-sky-300 hover:text-sky-700 hover:-translate-y-0.5 transition-all'
                }
              >
                {pill.label}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* EDITORIAL SCRUBBED WORD-BY-WORD STATEMENT */}
      <section className="py-14 bg-gradient-to-r from-sky-50/70 via-teal-50/50 to-sky-50/70 border-y border-slate-100">
        <div className="max-w-4xl mx-auto px-6 text-center space-y-3">
          <span className="text-[11px] font-bold uppercase tracking-widest text-teal-700">
            Standar Klinis Homecare Indonesia
          </span>
          <WordReveal
            as="p"
            scrub
            className="text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-800 leading-snug tracking-tight"
            segments={[
              {
                text: 'Setiap sesi pemulihan dirancang secara personal oleh fisioterapis berlisensi STR aktif, dipantau lewat ',
                className: '',
              },
              {
                text: 'rekam medis SOAP digital ',
                className: 'text-sky-600',
              },
              {
                text: 'agar keluarga dan dokter dapat melihat progres nyata dari minggu ke minggu.',
                className: '',
              },
            ]}
          />
        </div>
      </section>

      {/* 3. PROMOTIONS SECTION */}
      <section id="promotions" className="py-20 bg-slate-50/50 scroll-mt-20">
        <div className="max-w-7xl mx-auto px-6 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <WordReveal
              as="span"
              className="text-xs font-bold text-teal-600 uppercase tracking-widest block"
              text="Promo Spesial"
            />
            <WordReveal
              as="h2"
              className="text-3xl font-extrabold text-slate-800"
              stagger={0.06}
              text="Penawaran Menarik Saat Ini"
            />
          </div>

          <ScrollStaggerGroup className="grid grid-cols-1 md:grid-cols-2 gap-8" stagger={0.12}>
            {PROMOTIONS.map((promo) => (
              <MotionCard
                key={promo.id}
                maxTilt={3}
                className="bg-white rounded-3xl overflow-hidden shadow-sm border border-slate-100 flex flex-col sm:flex-row group"
              >
                <div className="sm:w-2/5 h-48 sm:h-auto relative overflow-hidden">
                  <img
                    src={promo.imageUrl}
                    alt={promo.title}
                    width="400"
                    height="300"
                    loading="lazy"
                    className="card-media-zoom absolute inset-0 w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t sm:bg-gradient-to-r from-black/50 to-transparent" />
                </div>
                <div className="p-6 sm:w-3/5 space-y-4">
                  <div className="inline-block bg-teal-50 text-teal-700 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider">
                    {promo.badge}
                  </div>
                  <div>
                    <WordReveal
                      as="h3"
                      className="text-xl font-bold text-slate-800"
                      stagger={0.05}
                      text={promo.title}
                    />
                    <WordReveal
                      as="p"
                      className="text-xs text-slate-500 mt-2 leading-relaxed"
                      stagger={0.025}
                      text={promo.description}
                    />
                  </div>
                  <div className="pt-2">
                    <span className="block text-[10px] text-slate-400 font-medium uppercase mb-1">
                      Gunakan Kode
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyPromo(promo)}
                      className="inline-flex items-center gap-2 bg-slate-100 hover:bg-sky-50 active:scale-95 px-4 py-2 rounded-lg text-slate-800 font-mono font-bold text-sm tracking-wider border border-slate-200 border-dashed transition-all cursor-pointer"
                    >
                      <span>{promo.promoCode}</span>
                      {copiedCode === promo.promoCode ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>
              </MotionCard>
            ))}
          </ScrollStaggerGroup>
        </div>
      </section>

      {/* 4. FEATURED THERAPISTS SECTION */}
      <section id="therapists" className="py-20 bg-white scroll-mt-20">
        <div className="max-w-7xl mx-auto px-6 space-y-12">
          <div className="text-center max-w-xl mx-auto space-y-3">
            <WordReveal
              as="span"
              className="text-xs font-bold text-sky-600 uppercase tracking-widest block"
              text="Fisioterapis Unggulan"
            />
            <WordReveal
              as="h2"
              className="text-3xl font-extrabold text-slate-800"
              stagger={0.06}
              text="Mitra Fisioterapis Terdekat"
            />
            <WordReveal
              as="p"
              className="text-sm text-slate-500 font-normal leading-relaxed"
              stagger={0.025}
              text="Semua mitra terapis kami wajib memiliki STR (Surat Tanda Registrasi) aktif dan bersertifikasi klinis resmi."
            />
          </div>

          <ScrollStaggerGroup className="grid grid-cols-1 md:grid-cols-3 gap-6" stagger={0.08}>
            {THERAPISTS.map((therapist) => (
              <MotionCard
                key={therapist.id}
                className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm flex flex-col justify-between h-full"
              >
                <div className="space-y-4">
                  <div className="flex gap-4 items-start">
                    <img
                      src={therapist.imageUrl}
                      alt={therapist.name}
                      width="56"
                      height="56"
                      loading="lazy"
                      className="card-icon-badge w-14 h-14 rounded-2xl object-cover border border-slate-100 bg-slate-50 shrink-0"
                    />
                    <div className="space-y-1">
                      <span className="inline-flex items-center gap-0.5 text-[9px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full font-bold border border-emerald-100/50">
                        <ShieldCheck className="w-3 h-3 text-emerald-600" aria-hidden="true" />
                        <span>STR Terverifikasi</span>
                      </span>
                      <h4 className="font-bold text-slate-800 text-sm md:text-base leading-snug">
                        {therapist.name}
                      </h4>
                      <p className="text-[10px] text-slate-400 font-mono -mt-0.5">
                        {therapist.strNumber}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="flex flex-wrap items-center gap-1">
                      <span className="bg-sky-50 text-sky-700 px-2 py-0.5 rounded-md text-[10px] font-semibold">
                        {therapist.specialtyLabel}
                      </span>
                      <span className="bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-md text-[10px] font-semibold">
                        {therapist.gender}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-slate-500 border-t border-slate-50 pt-2.5 mt-2">
                      <div className="flex items-center gap-1">
                        <Star
                          className="w-3.5 h-3.5 text-amber-400 fill-amber-400"
                          aria-hidden="true"
                        />
                        <span className="font-semibold text-slate-700 text-[11px]">
                          {therapist.rating}
                        </span>
                        <span className="text-[10px]">({therapist.reviewsCount} ulasan)</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Award className="w-3.5 h-3.5 text-sky-600" aria-hidden="true" />
                        <span className="font-semibold text-slate-700 text-[11px]">
                          {therapist.experienceYears} Thn
                        </span>
                        <span className="text-[10px]">Pengalaman</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-slate-400 block leading-tight">
                      Biaya per sesi
                    </span>
                    <strong className="text-sm md:text-base text-slate-800 font-mono">
                      {formatIDR(therapist.price)}
                    </strong>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenBooking(therapist.name)}
                    className="flex items-center gap-1 text-xs font-bold text-sky-600 hover:text-sky-700 transition-colors cursor-pointer"
                  >
                    <span>Pesan Sesi</span>
                    <ArrowRight className="card-arrow w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </MotionCard>
            ))}
          </ScrollStaggerGroup>
        </div>
      </section>

      {/* 5. HOW IT WORKS SECTION */}
      <section id="how-it-works" className="py-20 bg-slate-50/50 scroll-mt-20">
        <div className="max-w-7xl mx-auto px-6 space-y-12">
          <div className="text-center max-w-xl mx-auto space-y-3">
            <WordReveal
              as="span"
              className="text-xs font-bold text-teal-600 uppercase tracking-widest block"
              text="Proses Layanan"
            />
            <WordReveal
              as="h2"
              className="text-3xl font-extrabold text-slate-800"
              stagger={0.06}
              text="4 Langkah Mudah Menuju Pemulihan"
            />
            <WordReveal
              as="p"
              className="text-sm text-slate-500 font-normal"
              stagger={0.025}
              text="Memulai perjalanan pemulihan fisik di rumah secara profesional hanya dalam hitungan menit."
            />
          </div>

          <ScrollStaggerGroup
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
            stagger={0.1}
          >
            {HOW_IT_WORKS.map((item) => {
              const StepIcon = STEP_ICONS[item.icon] || Activity;
              return (
                <MotionCard
                  key={item.step}
                  className="bg-white p-6 border border-slate-100 rounded-2xl shadow-sm"
                >
                  <span className="absolute top-4 right-4 text-3xl font-black text-slate-100 pointer-events-none">
                    {item.step}
                  </span>
                  <span
                    className={`card-icon-badge p-3 ${item.iconBg} rounded-xl inline-block mb-4`}
                  >
                    <StepIcon className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <WordReveal
                    as="h4"
                    className="font-bold text-slate-800 text-sm md:text-base mb-1"
                    stagger={0.05}
                    text={item.title}
                  />
                  <WordReveal
                    as="p"
                    className="text-xs text-slate-500 leading-relaxed font-normal"
                    stagger={0.025}
                    text={item.description}
                  />
                </MotionCard>
              );
            })}
          </ScrollStaggerGroup>
        </div>
      </section>

      {/* 6. BLOG & ARTICLES CAROUSEL SECTION */}
      <section id="articles" className="py-20 bg-white scroll-mt-20">
        <div className="max-w-7xl mx-auto px-6 space-y-12">
          <div className="text-center max-w-xl mx-auto space-y-3">
            <WordReveal
              as="span"
              className="text-xs font-bold text-sky-600 uppercase tracking-widest block"
              text="Blog & Artikel"
            />
            <WordReveal
              as="h2"
              className="text-3xl font-extrabold text-slate-800"
              stagger={0.06}
              text="Edukasi Kesehatan Rehabilitasi"
            />
            <WordReveal
              as="p"
              className="text-sm text-slate-500 font-normal"
              stagger={0.025}
              text="Pelajari tips pemulihan fisik dan informasi klinis yang disusun oleh pakar kesehatan kami."
            />
          </div>

          <div className="relative">
            <button
              type="button"
              aria-label="Artikel sebelumnya"
              onClick={() => scrollArticles(-1)}
              className="hidden md:flex absolute -left-5 top-1/3 z-10 w-11 h-11 items-center justify-center rounded-full bg-white border border-slate-200 shadow-md text-slate-600 hover:text-sky-600 hover:border-sky-300 active:scale-95 transition-all cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Artikel berikutnya"
              onClick={() => scrollArticles(1)}
              className="hidden md:flex absolute -right-5 top-1/3 z-10 w-11 h-11 items-center justify-center rounded-full bg-white border border-slate-200 shadow-md text-slate-600 hover:text-sky-600 hover:border-sky-300 active:scale-95 transition-all cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" aria-hidden="true" />
            </button>

            <ScrollStaggerGroup
              as="div"
              stagger={0.08}
              className="w-full"
              selector=".article-card-entry"
            >
              <div
                ref={articleTrackRef}
                className="article-snap-scroller no-scrollbar flex gap-6 overflow-x-auto snap-x snap-mandatory scroll-smooth py-2 -mx-6 px-6 md:mx-0 md:px-0"
              >
                {ARTICLES.map((article) => (
                  <MotionCard
                    key={article.id}
                    as="article"
                    maxTilt={2.5}
                    className="article-card-entry snap-start shrink-0 w-[85%] sm:w-[calc(50%-12px)] lg:w-[calc(33.333%-16px)] bg-slate-50 border border-slate-100 rounded-2xl overflow-hidden shadow-sm flex flex-col justify-between"
                  >
                    <div className="w-full aspect-[40/21] overflow-hidden bg-slate-200">
                      <img
                        src={article.imageUrl}
                        alt={article.title}
                        width="600"
                        height="315"
                        loading="lazy"
                        className="card-media-zoom w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-5 space-y-3 flex-1 flex flex-col justify-between">
                      <div className="space-y-1.5">
                        <span className="text-[10px] bg-sky-100 text-sky-700 px-2 py-0.5 rounded-md font-bold uppercase inline-block">
                          {article.category}
                        </span>
                        <h3 className="font-bold text-slate-800 text-sm md:text-base leading-snug line-clamp-3">
                          <Link
                            className="hover:text-sky-600 transition-colors"
                            to={`/blog/${article.slug}`}
                          >
                            {article.title}
                          </Link>
                        </h3>
                        <p className="text-xs text-slate-500 leading-relaxed font-normal line-clamp-3">
                          {article.excerpt}
                        </p>
                      </div>
                      <Link
                        className="text-xs font-bold text-sky-600 hover:text-sky-700 inline-flex items-center gap-1 pt-1"
                        to={`/blog/${article.slug}`}
                      >
                        <span>Baca selengkapnya</span>
                        <span className="card-arrow inline-block" aria-hidden="true">
                          →
                        </span>
                      </Link>
                    </div>
                  </MotionCard>
                ))}
              </div>
            </ScrollStaggerGroup>
          </div>

          <div className="text-center">
            <Link
              to="/blog"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-sky-200 bg-white text-sky-700 font-bold text-sm hover:bg-sky-50 hover:border-sky-400 active:scale-95 transition-all"
            >
              <span>Lihat Semua Artikel</span>
              <CircleChevronRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* 7. MAIN FEATURES SECTION */}
      <section id="features" className="py-20 bg-slate-50/50 scroll-mt-20">
        <div className="max-w-7xl mx-auto px-6 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <WordReveal
              as="span"
              className="text-xs font-bold text-sky-600 uppercase tracking-widest block"
              text="Fitur Utama"
            />
            <WordReveal
              as="h2"
              className="text-3xl font-extrabold text-slate-800"
              stagger={0.06}
              text={`Mengapa Memilih ${BRAND.name}?`}
            />
            <WordReveal
              as="p"
              className="text-sm text-slate-500 leading-relaxed font-normal"
              stagger={0.025}
              text="Fisioterapi membutuhkan perawatan ekstra, kami menjawab kebutuhan tersebut secara digital dan profesional."
            />
          </div>

          <ScrollStaggerGroup
            className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto"
            stagger={0.12}
          >
            {MAIN_FEATURES.map((feat) => (
              <MotionCard
                key={feat.id}
                className="p-6 bg-white border border-slate-100 rounded-2xl space-y-4 shadow-sm"
              >
                <span
                  className={`card-icon-badge text-3xl p-3 ${feat.badgeBg} rounded-xl inline-block`}
                  aria-hidden="true"
                >
                  {feat.emoji}
                </span>
                <WordReveal
                  as="h3"
                  className="text-lg font-bold text-slate-800"
                  stagger={0.05}
                  text={feat.title}
                />
                <WordReveal
                  as="p"
                  className="text-xs text-slate-500 leading-relaxed font-normal"
                  stagger={0.022}
                  text={feat.description}
                />
              </MotionCard>
            ))}
          </ScrollStaggerGroup>
        </div>
      </section>

      {/* 8. PATIENT TESTIMONIALS SECTION */}
      <section id="testimonials" className="py-20 bg-white scroll-mt-20">
        <div className="max-w-7xl mx-auto px-6 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <WordReveal
              as="span"
              className="text-xs font-bold text-teal-600 uppercase tracking-widest block"
              text="Ulasan Pasien"
            />
            <WordReveal
              as="h2"
              className="text-3xl font-extrabold text-slate-800"
              stagger={0.06}
              text="Apa Kata Mereka Tentang Kami?"
            />
          </div>

          <ScrollStaggerGroup className="grid grid-cols-1 md:grid-cols-3 gap-6" stagger={0.1}>
            {TESTIMONIALS.map((item) => (
              <MotionCard
                key={item.id}
                className="bg-slate-50 p-6 rounded-2xl border border-slate-100 space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-4">
                  <div className="flex text-amber-400" aria-label={`Rating ${item.rating} dari 5`}>
                    {[...Array(item.rating)].map((_, idx) => (
                      <Star key={idx} className="w-4 h-4 fill-current" aria-hidden="true" />
                    ))}
                  </div>
                  <WordReveal
                    as="p"
                    className="text-sm text-slate-600 italic leading-relaxed"
                    stagger={0.022}
                    text={`"${item.content}"`}
                  />
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    width="40"
                    height="40"
                    loading="lazy"
                    className="card-icon-badge w-10 h-10 rounded-full object-cover border border-slate-200"
                  />
                  <div>
                    <h4 className="font-bold text-slate-800 text-sm">{item.name}</h4>
                    <p className="text-[10px] text-slate-500 uppercase tracking-wider">
                      {item.role}
                    </p>
                  </div>
                </div>
              </MotionCard>
            ))}
          </ScrollStaggerGroup>
        </div>
      </section>

      {/* 9. MOBILE APP SHOWCASE BANNER */}
      <section id="aplikasi" className="py-20 bg-sky-600 relative overflow-hidden scroll-mt-20">
        <div className="absolute inset-0 opacity-10 pointer-events-none">
          <div className="absolute top-0 right-0 w-96 h-96 bg-white rounded-full blur-3xl -translate-y-1/2 translate-x-1/3" />
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-teal-300 rounded-full blur-3xl translate-y-1/3 -translate-x-1/3" />
        </div>

        <div className="max-w-7xl mx-auto px-6 relative z-10 grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          <div className="text-center md:text-left space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-sky-500/50 border border-sky-400 text-white rounded-full text-xs font-bold shadow-sm">
              <span className="relative flex h-2 w-2">
                <span className="motion-safe:animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-white" />
              </span>
              <span>Tersedia Sekarang</span>
            </div>

            <WordReveal
              as="h2"
              className="text-3xl md:text-4xl font-extrabold text-white leading-tight"
              stagger={0.055}
              text={`Aplikasi ${BRAND.name} Kini Hadir di Genggaman Anda!`}
            />

            <WordReveal
              as="p"
              className="text-sky-100 leading-relaxed font-medium"
              stagger={0.025}
              text="Nikmati kemudahan memesan layanan fisioterapi homecare, memantau rekam medis SOAP, dan berkonsultasi langsung dari smartphone Anda."
            />

            <div className="flex flex-col sm:flex-row gap-4 justify-center md:justify-start pt-4">
              <button
                type="button"
                onClick={() =>
                  onNotify &&
                  onNotify(`Simulasi unduhan aplikasi ${BRAND.name} di Google Play (Mode Dummy).`)
                }
                className="flex items-center gap-3 border text-white px-6 py-3 rounded-2xl transition-all backdrop-blur-sm bg-slate-900 hover:bg-black hover:-translate-y-0.5 active:scale-95 border-slate-700 cursor-pointer"
              >
                <GooglePlayIcon className="w-8 h-8 fill-current" />
                <div className="text-left">
                  <div className="text-[10px] font-semibold text-slate-300 uppercase tracking-wider">
                    Unduh di
                  </div>
                  <div className="font-bold text-sm md:text-base leading-tight">Google Play</div>
                </div>
              </button>

              <div className="flex items-center gap-3 border text-white px-6 py-3 rounded-2xl transition-all backdrop-blur-sm bg-slate-900/40 border-slate-700/50 cursor-not-allowed opacity-80">
                <AppleIcon className="w-8 h-8 fill-current" />
                <div className="text-left">
                  <div className="text-[10px] font-semibold text-slate-300 uppercase tracking-wider">
                    Segera di
                  </div>
                  <div className="font-bold text-sm md:text-base leading-tight">App Store</div>
                </div>
              </div>
            </div>
          </div>

          <ScrollStaggerGroup
            className="relative flex justify-center items-center h-full min-h-[400px]"
            stagger={0.14}
          >
            <div className="relative w-[230px] sm:w-64 h-[460px] sm:h-[500px] bg-slate-900 rounded-[3rem] border-[8px] border-slate-800 shadow-2xl overflow-hidden z-20 rotate-[-5deg] transform transition-transform hover:rotate-0 hover:scale-[1.03] duration-500">
              <div className="absolute top-0 inset-x-0 h-6 bg-slate-800 rounded-b-xl w-32 mx-auto z-30" />
              <AppPhoneMockup />
            </div>
            <div className="absolute top-1/4 right-2 sm:right-6 bg-white p-3 rounded-2xl shadow-xl z-30 motion-safe:animate-bounce hidden sm:block">
              <Activity className="w-6 h-6 text-teal-500" aria-hidden="true" />
            </div>
            <div className="absolute bottom-1/4 left-2 sm:left-6 bg-white p-3 rounded-2xl shadow-xl z-30 motion-safe:animate-bounce hidden sm:block">
              <ShieldCheck className="w-6 h-6 text-sky-500" aria-hidden="true" />
            </div>
          </ScrollStaggerGroup>
        </div>
      </section>

      {/* 10. FAQ ACCORDION SECTION */}
      <section
        id="faq"
        aria-labelledby="faq-heading"
        className="py-20 bg-slate-50/50 scroll-mt-20"
      >
        <div className="max-w-7xl mx-auto px-6 space-y-10">
          <div className="text-center max-w-xl mx-auto space-y-3">
            <WordReveal
              as="span"
              className="text-xs font-bold text-sky-600 uppercase tracking-widest block"
              text="Tanya Jawab"
            />
            <h2 id="faq-heading" className="text-3xl font-extrabold text-slate-800">
              <WordReveal as="span" stagger={0.06} text="Pertanyaan Umum" />
            </h2>
          </div>

          <div className="max-w-3xl mx-auto flex justify-end">
            <button
              type="button"
              aria-expanded={allFaqExpanded}
              onClick={toggleAllFaqs}
              className="text-xs font-semibold text-sky-700 hover:text-sky-800 bg-white border border-slate-200 hover:border-sky-300 active:scale-95 px-3.5 py-1.5 rounded-full transition-all cursor-pointer"
            >
              {allFaqExpanded ? 'Tutup semua jawaban' : 'Buka semua jawaban'}
            </button>
          </div>

          <ScrollStaggerGroup
            as="div"
            stagger={0.07}
            y={28}
            rotateX={4}
            className="w-full max-w-3xl mx-auto"
            selector="details.faq-details"
          >
            <div ref={faqContainerRef} onToggle={syncFaqState} className="space-y-4">
              {FAQS.map((faq) => (
                <MotionCard
                  key={faq.id}
                  as="details"
                  tilt={false}
                  className="faq-details bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden"
                >
                  <summary className="w-full px-6 py-5 text-left flex items-center justify-between gap-4 hover:bg-slate-50/60 transition-colors cursor-pointer font-bold text-slate-800 text-sm md:text-base leading-tight">
                    <span>{faq.question}</span>
                    <span
                      className="p-1.5 rounded-full bg-slate-50 text-slate-500 border border-slate-100 shrink-0"
                      aria-hidden="true"
                    >
                      <ChevronDown className="faq-chevron w-4 h-4" />
                    </span>
                  </summary>
                  <div className="border-t border-slate-100 py-5 px-6 bg-slate-50/30">
                    <p className="text-xs md:text-sm text-slate-600 leading-relaxed font-normal">
                      {faq.answer}
                    </p>
                  </div>
                </MotionCard>
              ))}
            </div>
          </ScrollStaggerGroup>
        </div>
      </section>
    </div>
  );
}
