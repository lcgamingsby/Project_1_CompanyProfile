import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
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
  ExternalLink,
} from 'lucide-react';
import {
  BRAND,
  HERO_STATS,
  SERVICES,
  SERVICE_PILLS,
  THERAPISTS,
  HOW_IT_WORKS,
  ARTICLES,
  MAIN_FEATURES,
  GOOGLE_MAPS_REVIEWS,
  TESTIMONIALS,
  FAQS,
} from '../data/siteData';
import { WordReveal, ScrollStaggerGroup, MotionCard } from '../components/WordReveal';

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

export function HomePage({ onOpenBooking }) {
  const articleTrackRef = useRef(null);
  const faqContainerRef = useRef(null);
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
      <header className="relative pt-28 md:pt-36 pb-16 md:pb-24 overflow-hidden bg-gradient-to-b from-sky-50/40 via-emerald-50/35 to-white/40">
        <div className="max-w-4xl mx-auto px-6 text-center space-y-7 relative z-10">
          <div className="space-y-3">
            <WordReveal
              as="h1"
              className="text-lg sm:text-2xl md:text-3xl lg:text-4xl font-extrabold tracking-tight text-slate-800 leading-snug max-w-4xl mx-auto text-balance"
              stagger={0.07}
              duration={0.75}
              once
              segments={[
                { text: 'Layanan Profesional Fisioterapi Terdekat ', className: '' },
                {
                  text: 'Ke Rumah Anda',
                  className: 'text-pastel-gradient',
                },
              ]}
            />

            <WordReveal
              as="p"
              className="text-xs sm:text-sm font-semibold text-slate-500 tracking-wide"
              stagger={0.045}
              delay={0.1}
              once
              text="REHAB I ENHANCE I PREVENT I WELLNESS"
            />
          </div>

          <div className="flex justify-center">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-white/85 border border-emerald-200/70 rounded-full text-xs font-bold shadow-sm">
              <ShieldCheck className="w-4 h-4 text-[#34b086] shrink-0" aria-hidden="true" />
              <span className="text-pastel-gradient">100% Fisioterapis Terverifikasi STR Resmi</span>
            </div>
          </div>

          <WordReveal
            as="p"
            className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto font-normal"
            stagger={0.03}
            delay={0.15}
            once
            text={`${BRAND.shortName} menghadirkan fisioterapis profesional langsung ke rumah Anda. Terintegrasi dengan rekam medis digital untuk memantau progres pemulihan Anda secara akurat.`}
          />

          <div className="flex items-center justify-center pt-1">
            <button
              type="button"
              onClick={() => onOpenBooking(null)}
              className="w-full sm:w-auto px-8 py-4 bg-gradient-to-r from-sky-600 to-teal-600 hover:from-sky-700 hover:to-teal-700 active:scale-[0.98] text-white font-bold rounded-2xl transition-all shadow-lg hover:shadow-xl hover:scale-[1.02] text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Pesan Fisioterapi</span>
              <CircleChevronRight className="w-5 h-5 text-sky-100" aria-hidden="true" />
            </button>
          </div>

          <ScrollStaggerGroup
            className="pt-6 border-t border-slate-200/60 grid grid-cols-2 gap-6 text-center max-w-xs mx-auto"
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
      </header>

      {/* 2. SERVICES SECTION */}
      <section id="services" className="py-20 bg-white/55 scroll-mt-20">
        <div className="max-w-7xl mx-auto px-6 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <WordReveal
              as="span"
              className="text-xs font-bold text-pastel-gradient uppercase tracking-widest block"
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
                  className="group relative overflow-hidden p-6 bg-slate-50 border border-slate-200/80 rounded-2xl text-left cursor-pointer min-h-[210px] flex flex-col justify-between"
                >
                  {service.imageUrl && (
                    <div
                      aria-hidden="true"
                      className="card-media-zoom !absolute inset-0 !z-0 pointer-events-none overflow-hidden"
                    >
                      <img
                        src={service.imageUrl}
                        alt=""
                        width="600"
                        height="400"
                        loading="lazy"
                        className={`w-full h-full object-cover object-center ${service.imageScale || ''}`}
                      />
                    </div>
                  )}

                  {/* Translucent separator layer: keeps background photo sharp & clearly visible while preserving text legibility */}
                  <div
                    aria-hidden="true"
                    className="!absolute inset-0 !z-[1] pointer-events-none bg-gradient-to-t from-white/80 via-white/58 to-white/32 group-hover:from-white/74 group-hover:via-white/48 group-hover:to-white/22 transition-colors duration-300"
                  />

                  <div className="relative !z-[2] space-y-4">
                    <span className="card-icon-badge text-[#34b086] bg-white/95 p-3 rounded-xl shadow-sm border border-white/80 inline-block">
                      <IconComp className="w-6 h-6" aria-hidden="true" />
                    </span>
                    <WordReveal
                      as="h3"
                      className="text-lg font-extrabold text-slate-900 drop-shadow-[0_1px_2px_rgba(255,255,255,0.95)]"
                      stagger={0.05}
                      text={service.name}
                    />
                    <WordReveal
                      as="p"
                      className="text-xs text-slate-800 font-semibold leading-relaxed drop-shadow-[0_1px_2px_rgba(255,255,255,0.95)]"
                      stagger={0.025}
                      text={service.description}
                    />
                  </div>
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
                    ? 'rounded-full border border-emerald-200/80 bg-emerald-50/50 px-3 py-1.5 font-semibold hover:border-emerald-300 hover:-translate-y-0.5 transition-all'
                    : 'rounded-full border border-slate-200 bg-white/85 px-3 py-1.5 font-semibold text-slate-700 hover:border-emerald-300 hover-pastel-gradient hover:-translate-y-0.5 transition-all'
                }
              >
                <span className={pill.highlight ? 'text-pastel-gradient font-bold' : ''}>
                  {pill.label}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* EDITORIAL SCRUBBED WORD-BY-WORD STATEMENT */}
      <section className="py-14 bg-gradient-to-r from-sky-50/35 via-emerald-50/45 to-teal-50/35 border-y border-emerald-100/60">
        <div className="max-w-4xl mx-auto px-6 text-center space-y-3">
          <span className="text-[11px] font-bold uppercase tracking-widest text-pastel-gradient">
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
                className: 'text-pastel-gradient',
              },
              {
                text: 'agar keluarga dan dokter dapat melihat progres nyata dari minggu ke minggu.',
                className: '',
              },
            ]}
          />
        </div>
      </section>

      {/* 3. FEATURED THERAPISTS SECTION */}
      <section id="therapists" className="py-20 bg-white/60 scroll-mt-20">
        <div className="max-w-7xl mx-auto px-6 space-y-12">
          <div className="text-center max-w-xl mx-auto space-y-3">
            <WordReveal
              as="span"
              className="text-xs font-bold text-pastel-gradient uppercase tracking-widest block"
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
                      <span className="inline-flex items-center gap-0.5 text-[9px] bg-emerald-50/80 px-2 py-0.5 rounded-full font-bold border border-emerald-200/60">
                        <ShieldCheck className="w-3 h-3 text-[#34b086]" aria-hidden="true" />
                        <span className="text-pastel-gradient">STR Terverifikasi</span>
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
                      <span className="bg-emerald-50/60 border border-emerald-100/80 px-2 py-0.5 rounded-md text-[10px] font-semibold">
                        <span className="text-pastel-gradient">{therapist.specialtyLabel}</span>
                      </span>
                      <span className="bg-sky-50/60 border border-sky-100/80 px-2 py-0.5 rounded-md text-[10px] font-semibold">
                        <span className="text-pastel-gradient">{therapist.gender}</span>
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
                        <Award className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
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
                  <Link
                    to={`/terapis/${therapist.slug}`}
                    className="flex items-center gap-1 text-xs font-bold text-[#34b086] hover:opacity-80 transition-opacity"
                  >
                    <span className="text-pastel-gradient">Lihat Detail</span>
                    <ArrowRight className="card-arrow w-4 h-4" aria-hidden="true" />
                  </Link>
                </div>
              </MotionCard>
            ))}
          </ScrollStaggerGroup>
        </div>
      </section>

      {/* 5. HOW IT WORKS SECTION (DISABLED TEMPORARILY)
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
      */}

      {/* 6. BLOG & ARTICLES CAROUSEL SECTION */}
      <section id="articles" className="py-20 bg-emerald-50/20 border-t border-emerald-100/50 scroll-mt-20">
        <div className="max-w-7xl mx-auto px-6 space-y-12">
          <div className="text-center max-w-xl mx-auto space-y-3">
            <WordReveal
              as="span"
              className="text-xs font-bold text-pastel-gradient uppercase tracking-widest block"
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
                        <span className="text-[10px] bg-emerald-50/80 border border-emerald-100 px-2 py-0.5 rounded-md font-bold uppercase inline-block">
                          <span className="text-pastel-gradient">{article.category}</span>
                        </span>
                        <h3 className="font-bold text-slate-800 text-sm md:text-base leading-snug line-clamp-3">
                          <Link
                            className="hover-pastel-gradient transition-colors"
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
                        className="text-xs font-bold text-[#34b086] hover:opacity-80 inline-flex items-center gap-1 pt-1 transition-opacity"
                        to={`/blog/${article.slug}`}
                      >
                        <span className="text-pastel-gradient">Baca selengkapnya</span>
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
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-emerald-200/80 bg-white/90 text-[#34b086] font-bold text-sm hover:bg-emerald-50/50 hover:border-emerald-300 active:scale-95 transition-all"
            >
              <span className="text-pastel-gradient">Lihat Semua Artikel</span>
              <CircleChevronRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* 7. MAIN FEATURES SECTION */}
      <section id="features" className="py-20 bg-white/60 scroll-mt-20">
        <div className="max-w-7xl mx-auto px-6 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <WordReveal
              as="span"
              className="text-xs font-bold text-pastel-gradient uppercase tracking-widest block"
              text="Fitur Utama"
            />
            <WordReveal
              as="h2"
              className="text-3xl font-extrabold text-slate-800"
              stagger={0.06}
              text={`Mengapa Memilih ${BRAND.shortName}?`}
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

      {/* 8. PATIENT TESTIMONIALS SECTION (GOOGLE MAPS REVIEWS) */}
      <section id="testimonials" className="py-20 bg-emerald-50/20 scroll-mt-20">
        <div className="max-w-7xl mx-auto px-6 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <WordReveal
              as="span"
              className="text-xs font-bold text-pastel-gradient uppercase tracking-widest block"
              text="Ulasan Google Maps"
            />
            <WordReveal
              as="h2"
              className="text-3xl font-extrabold text-slate-800"
              stagger={0.06}
              text="Apa Kata Mereka Tentang Kami?"
            />
            <WordReveal
              as="p"
              className="text-sm text-slate-500 font-normal leading-relaxed"
              stagger={0.025}
              text="Pengalaman nyata pasien layanan fisioterapi kami yang tercatat pada halaman ulasan Google Maps."
            />
          </div>

          {/* Google Maps Rating Summary Banner */}
          <ScrollStaggerGroup className="w-full">
            <MotionCard
              tilt={false}
              className="bg-white border border-slate-200/80 rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-center shrink-0">
                  <svg
                    viewBox="0 0 24 24"
                    className="w-6 h-6"
                    aria-hidden="true"
                  >
                    <path
                      fill="#4285F4"
                      d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                    />
                  </svg>
                </div>
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xl sm:text-2xl font-extrabold text-slate-800 font-mono">
                      {GOOGLE_MAPS_REVIEWS.ratingScore}
                    </span>
                    <span className="visually-hidden"> dari 5 bintang</span>
                    <span className="flex items-center gap-0.5 text-amber-400" aria-hidden="true">
                      {[...Array(5)].map((_, idx) => (
                        <Star key={idx} className="w-4 h-4 fill-current" />
                      ))}
                    </span>
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-50/80 border border-emerald-200/70">
                      <span className="text-pastel-gradient">{GOOGLE_MAPS_REVIEWS.ratingLabel}</span>
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Berdasarkan penilaian pasien di{' '}
                    <strong className="font-semibold text-slate-700">Google Maps</strong> ·{' '}
                    {GOOGLE_MAPS_REVIEWS.locationLabel}
                  </p>
                </div>
              </div>

              <a
                href={GOOGLE_MAPS_REVIEWS.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded-xl bg-gradient-to-r from-[#5eb5d7] via-[#43c39b] to-[#34b086] hover:opacity-95 active:scale-[0.98] text-white text-xs sm:text-sm font-bold shadow-sm transition-all shrink-0"
              >
                <span>Lihat Semua Ulasan di Google Maps</span>
                <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
              </a>
            </MotionCard>
          </ScrollStaggerGroup>

          {/* Invisible Infinite Horizontal Scroll Reviews */}
          <div className="reviews-marquee">
            <div className="reviews-marquee-track">
              {[0, 1].map((dupIdx) => (
                <div
                  key={dupIdx}
                  aria-hidden={dupIdx === 1 ? 'true' : undefined}
                  className={`reviews-marquee-group ${dupIdx === 1 ? 'reviews-marquee-duplicate' : ''}`}
                >
                  {TESTIMONIALS.map((item) => (
                    <MotionCard
                      key={`${dupIdx}-${item.id}`}
                      as="article"
                      maxTilt={2}
                      className="w-[300px] sm:w-[360px] shrink-0 bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col gap-4"
                    >
                      <header className="space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            {item.avatarUrl ? (
                              <img
                                src={item.avatarUrl}
                                alt=""
                                width="40"
                                height="40"
                                loading="lazy"
                                className="card-icon-badge w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0"
                              />
                            ) : (
                              <span
                                aria-hidden="true"
                                className={`card-icon-badge w-10 h-10 rounded-full ${item.avatarBg || 'bg-emerald-600'} text-white font-bold text-sm flex items-center justify-center shrink-0 shadow-xs`}
                              >
                                {item.initials}
                              </span>
                            )}
                            <div className="min-w-0">
                              <h3 className="font-bold text-slate-800 text-sm leading-snug truncate">
                                {item.name}
                              </h3>
                              <p className="text-[11px] text-slate-500 leading-tight mt-0.5 truncate">
                                {item.badge}
                              </p>
                            </div>
                          </div>

                          <svg
                            viewBox="0 0 24 24"
                            className="w-4 h-4 shrink-0 mt-1 opacity-90"
                            aria-hidden="true"
                          >
                            <path
                              fill="#4285F4"
                              d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                            />
                            <path
                              fill="#34A853"
                              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                            />
                            <path
                              fill="#FBBC05"
                              d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                            />
                            <path
                              fill="#EA4335"
                              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                            />
                          </svg>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <span className="flex text-amber-400" aria-hidden="true">
                            {[...Array(item.rating)].map((_, idx) => (
                              <Star key={idx} className="w-3.5 h-3.5 fill-current" />
                            ))}
                          </span>
                          <span className="visually-hidden">{item.rating} dari 5 bintang</span>
                          <span className="text-[11px] text-slate-500 font-medium">
                            {item.timeAgo}
                          </span>
                          {item.isNew && (
                            <span className="text-[10px] font-bold tracking-wide px-1.5 py-0.5 rounded border border-slate-300 text-slate-600 uppercase leading-none">
                              BARU
                            </span>
                          )}
                        </div>
                      </header>

                      <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed font-normal whitespace-pre-line flex-1">
                        {item.content}
                      </p>
                    </MotionCard>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 8. FAQ ACCORDION SECTION */}
      <section
        id="faq"
        aria-labelledby="faq-heading"
        className="py-20 bg-white/60 scroll-mt-20"
      >
        <div className="max-w-7xl mx-auto px-6 space-y-10">
          <div className="text-center max-w-xl mx-auto space-y-3">
            <WordReveal
              as="span"
              className="text-xs font-bold text-pastel-gradient uppercase tracking-widest block"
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
              className="text-xs font-semibold bg-white border border-emerald-200/80 hover:border-emerald-300 active:scale-95 px-3.5 py-1.5 rounded-full transition-all cursor-pointer"
            >
              <span className="text-pastel-gradient">
                {allFaqExpanded ? 'Tutup semua jawaban' : 'Buka semua jawaban'}
              </span>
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
