import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Activity,
  HeartPulse,
  Brain,
  Bandage,
  PersonStanding,
  Dumbbell,
  Sparkles,
  Video,
  Check,
  Clock,
  ArrowLeft,
  ArrowRight,
  Phone,
  Mail,
  MapPin,
  ShieldCheck,
  Calendar,
  GraduationCap,
  Briefcase,
  Award,
} from 'lucide-react';
import { BRAND, SERVICES, ARTICLES } from '../data/siteData';
import { WordReveal, ScrollStaggerGroup, MotionCard } from '../components/WordReveal';

const ICON_MAP = {
  HeartPulse,
  Brain,
  Bandage,
  PersonStanding,
  Dumbbell,
  Sparkles,
};

export function ServicesPage({ onOpenBooking }) {
  const { slug } = useParams();

  const allServices = SERVICES;
  const activeService = slug ? allServices.find((s) => s.slug === slug) : null;

  if (slug && activeService) {
    const DetailIcon = ICON_MAP[activeService.icon] || Activity;
    return (
      <div className="pt-28 pb-20 bg-transparent min-h-screen">
        <div className="max-w-4xl mx-auto px-6 space-y-8">
          <Link
            to="/layanan"
            className="inline-flex items-center gap-2 text-xs font-bold text-[#34b086] hover:opacity-80"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span className="text-pastel-gradient">Kembali ke Semua Layanan</span>
          </Link>

          <ScrollStaggerGroup>
            <MotionCard
              tilt={false}
              className="bg-white/95 border border-slate-200/80 rounded-3xl p-6 sm:p-8 md:p-10 shadow-sm space-y-6"
            >
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50/70 border border-emerald-100 text-xs font-bold">
                <DetailIcon className="w-4 h-4 text-[#34b086]" aria-hidden="true" />
                <span className="text-pastel-gradient">Layanan Spesialis Terverifikasi STR</span>
              </div>

              <WordReveal
                as="h1"
                className="text-3xl md:text-4xl font-extrabold text-slate-800 leading-tight"
                stagger={0.06}
                text={activeService.name}
              />

              <div className="space-y-3">
                <WordReveal
                  as="p"
                  className="text-sm md:text-base text-slate-600 leading-relaxed"
                  stagger={0.025}
                  text={activeService.fullDescription}
                />
                <p className="flex items-start sm:items-center gap-2 text-xs font-medium text-slate-500 leading-relaxed pt-0.5">
                  <ShieldCheck
                    className="w-3.5 h-3.5 text-[#34b086] shrink-0 mt-0.5 sm:mt-0"
                    aria-hidden="true"
                  />
                  <span>
                    <strong className="font-semibold text-slate-700">Standar Mutu Klinis:</strong>{' '}
                    Fisioterapis kompeten &amp; terverifikasi STR resmi · Dokumentasi rekam medis
                    digital · Transparansi biaya sebelum pemesanan
                  </span>
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70">
                  <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold block">
                    Durasi Sesi
                  </span>
                  <div className="mt-1 flex items-center gap-2 font-bold text-slate-800 text-sm">
                    <Clock className="w-4 h-4 text-[#34b086]" aria-hidden="true" />
                    <span>{activeService.duration}</span>
                  </div>
                </div>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70">
                  <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold block">
                    Estimasi Biaya Transparan
                  </span>
                  <div className="mt-1 font-mono font-bold text-slate-800 text-sm">
                    {activeService.priceRange}
                  </div>
                </div>
              </div>

              {activeService.whoNeedsIt && (
                <div className="bg-slate-50/90 border border-slate-200/80 rounded-2xl p-5 sm:p-6 space-y-4">
                  <div className="space-y-1">
                    <span className="text-[11px] font-bold uppercase tracking-widest text-pastel-gradient block">
                      Indikasi Layanan
                    </span>
                    <h2 className="text-base sm:text-lg font-extrabold text-slate-800 leading-snug">
                      Siapa yang Membutuhkan Layanan Ini?
                    </h2>
                  </div>

                  <ul
                    role="list"
                    className={`grid grid-cols-1 sm:grid-cols-2 gap-2.5 ${
                      activeService.whoNeedsIt.length === 7 ||
                      activeService.whoNeedsIt.length === 8
                        ? 'sm:grid-rows-4 sm:grid-flow-col'
                        : activeService.whoNeedsIt.length === 5 ||
                            activeService.whoNeedsIt.length === 6
                          ? 'sm:grid-rows-3 sm:grid-flow-col'
                          : activeService.whoNeedsIt.length === 3 ||
                              activeService.whoNeedsIt.length === 4
                            ? 'sm:grid-rows-2 sm:grid-flow-col'
                            : ''
                    }`}
                  >
                    {activeService.whoNeedsIt.map((item, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 p-3 rounded-xl bg-white border border-emerald-100/90 text-xs sm:text-sm text-slate-700 leading-relaxed shadow-2xs"
                      >
                        <Check
                          strokeWidth={2.75}
                          className="w-4 h-4 text-[#34b086] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span className="font-medium">{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {activeService.sessionSteps && (
                <div className="bg-slate-50/90 border border-slate-200/80 rounded-2xl p-5 sm:p-6 md:p-7 space-y-5">
                  <div className="space-y-1">
                    <span className="text-[11px] font-bold uppercase tracking-widest text-pastel-gradient block">
                      Alur Sesi Klinis
                    </span>
                    <h2 className="text-lg sm:text-xl font-extrabold text-slate-800">
                      Apa yang dilakukan saat sesi?
                    </h2>
                  </div>

                  <ol className="space-y-3.5">
                    {activeService.sessionSteps.map((step, idx) => (
                      <li
                        key={step.title}
                        className="flex items-start gap-3.5 p-4 rounded-xl bg-white border border-slate-200/70 shadow-2xs"
                      >
                        <span
                          aria-hidden="true"
                          className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#5eb5d7] via-[#43c39b] to-[#34b086] text-white font-extrabold text-xs font-mono flex items-center justify-center shrink-0 mt-0.5"
                        >
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <div className="space-y-1">
                          <h3 className="text-sm sm:text-base font-bold text-slate-800 leading-snug">
                            {step.title}
                          </h3>
                          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                            {step.description}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              <div className="pt-2 flex flex-col sm:flex-row gap-4">
                <button
                  type="button"
                  onClick={() => onOpenBooking(activeService.name)}
                  className="px-7 py-3.5 min-h-[48px] rounded-2xl bg-gradient-to-r from-[#5eb5d7] via-[#43c39b] to-[#34b086] hover:opacity-95 active:scale-95 text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 cursor-pointer transition-all"
                >
                  <span>Jadwalkan {activeService.name}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </MotionCard>
          </ScrollStaggerGroup>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-28 pb-20 bg-transparent min-h-screen">
      <div className="max-w-7xl mx-auto px-6 space-y-12">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <WordReveal
            as="span"
            className="text-xs font-bold text-pastel-gradient uppercase tracking-widest block"
            text="Katalog Layanan Medis"
          />
          <WordReveal
            as="h1"
            className="text-3xl md:text-4xl font-extrabold text-slate-800"
            stagger={0.06}
            text="Layanan Fisioterapi Homecare"
          />
          <WordReveal
            as="p"
            className="text-sm text-slate-500 leading-relaxed"
            stagger={0.025}
            text="Seluruh intervensi dilakukan oleh fisioterapis berlisensi STR resmi dengan pemantauan rekam medis digital."
          />
        </div>

        <ScrollStaggerGroup className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {allServices.map((srv) => {
            const IconComp = srv.icon === 'Video' ? Video : ICON_MAP[srv.icon] || Activity;
            return (
              <MotionCard
                key={srv.id}
                className="group relative overflow-hidden bg-slate-50 border border-slate-200/80 rounded-2xl p-6 shadow-sm flex flex-col justify-between gap-5"
              >
                {srv.imageUrl && (
                  <div
                    aria-hidden="true"
                    className="card-media-zoom !absolute inset-0 !z-0 pointer-events-none overflow-hidden"
                  >
                    <img
                      src={srv.imageUrl}
                      alt=""
                      width="600"
                      height="400"
                      loading="lazy"
                      className={`w-full h-full object-cover object-center ${
                        srv.catalogImageScale || srv.imageScale || ''
                      }`}
                    />
                  </div>
                )}

                <div
                  aria-hidden="true"
                  className="!absolute inset-0 !z-[1] pointer-events-none bg-gradient-to-t from-white/85 via-white/62 to-white/32 group-hover:from-white/78 group-hover:via-white/52 group-hover:to-white/22 transition-colors duration-300"
                />

                <div className="relative !z-[2] space-y-4">
                  <span className="card-icon-badge p-3 rounded-xl bg-white/95 text-[#34b086] shadow-sm border border-white/80 inline-block">
                    <IconComp className="w-6 h-6" aria-hidden="true" />
                  </span>
                  <h2 className="text-xl font-extrabold text-slate-900 drop-shadow-[0_1px_2px_rgba(255,255,255,0.95)]">
                    {srv.name}
                  </h2>
                  <p className="text-xs text-slate-800 font-semibold leading-relaxed drop-shadow-[0_1px_2px_rgba(255,255,255,0.95)]">
                    {srv.fullDescription}
                  </p>
                </div>

                <div className="relative !z-[2] pt-4 border-t border-slate-300/60 flex items-center justify-between">
                  <Link
                    to={`/layanan/${srv.slug}`}
                    className="text-xs font-extrabold text-slate-800 hover:text-sky-700 drop-shadow-[0_1px_1px_rgba(255,255,255,0.95)] transition-colors"
                  >
                    Detail Layanan
                  </Link>
                  <button
                    type="button"
                    onClick={() => onOpenBooking(srv.name)}
                    className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 active:scale-95 text-white text-xs font-bold shadow-sm transition-all cursor-pointer"
                  >
                    Pesan Sekarang
                  </button>
                </div>
              </MotionCard>
            );
          })}
        </ScrollStaggerGroup>
      </div>
    </div>
  );
}

export function BlogPage({ onOpenBooking }) {
  const { slug } = useParams();
  const activeArticle = slug ? ARTICLES.find((a) => a.slug === slug) : null;

  if (slug && activeArticle) {
    return (
      <div className="pt-28 pb-20 bg-transparent min-h-screen">
        <article className="max-w-3xl mx-auto px-6 space-y-8">
          <Link
            to="/blog"
            className="inline-flex items-center gap-2 text-xs font-bold text-[#34b086] hover:opacity-80"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span className="text-pastel-gradient">Semua Artikel Kesehatan</span>
          </Link>

          <ScrollStaggerGroup>
            <div className="bg-white/95 border border-slate-100 rounded-3xl overflow-hidden shadow-sm">
              <img
                src={activeArticle.imageUrl}
                alt={activeArticle.title}
                width="800"
                height="420"
                fetchPriority="high"
                className="w-full aspect-[40/21] object-cover"
              />
              <div className="p-8 md:p-10 space-y-6">
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                  <span className="bg-emerald-50/80 border border-emerald-100 px-2.5 py-0.5 rounded-md font-bold uppercase text-[10px]">
                    <span className="text-pastel-gradient">{activeArticle.category}</span>
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                    {activeArticle.date}
                  </span>
                  <span>•</span>
                  <span>{activeArticle.readTime}</span>
                </div>

                <WordReveal
                  as="h1"
                  className="text-2xl md:text-4xl font-extrabold text-slate-800 leading-tight"
                  stagger={0.05}
                  text={activeArticle.title}
                />

                <div className="space-y-4 text-sm md:text-base text-slate-600 leading-relaxed">
                  {activeArticle.content.map((para, idx) => (
                    <WordReveal key={idx} as="p" stagger={0.018} text={para} />
                  ))}
                </div>

                <div className="mt-8 p-6 rounded-2xl bg-sky-50 border border-sky-100 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div>
                    <h3 className="font-bold text-slate-800 text-sm">
                      Butuh pendampingan fisioterapis langsung di rumah?
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Jadwalkan sesi bersama mitra fisioterapis {BRAND.shortName} terverifikasi STR.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenBooking(activeArticle.category)}
                    className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 active:scale-95 text-white text-xs font-bold shrink-0 cursor-pointer transition-all"
                  >
                    Cari Fisioterapis
                  </button>
                </div>
              </div>
            </div>
          </ScrollStaggerGroup>
        </article>
      </div>
    );
  }

  return (
    <div className="pt-28 pb-20 bg-transparent min-h-screen">
      <div className="max-w-7xl mx-auto px-6 space-y-12">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <WordReveal
            as="span"
            className="text-xs font-bold text-pastel-gradient uppercase tracking-widest block"
            text="Pusat Edukasi Klinis"
          />
          <WordReveal
            as="h1"
            className="text-3xl md:text-4xl font-extrabold text-slate-800"
            stagger={0.06}
            text="Artikel & Panduan Rehabilitasi Fisik"
          />
          <WordReveal
            as="p"
            className="text-sm text-slate-500"
            stagger={0.025}
            text="Informasi berbasis bukti ilmiah seputar pemulihan stroke, nyeri otot, lansia, dan tumbuh kembang anak."
          />
        </div>

        <ScrollStaggerGroup className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {ARTICLES.map((article) => (
            <MotionCard
              key={article.id}
              as="article"
              maxTilt={2.5}
              className="bg-white border border-slate-100 rounded-2xl overflow-hidden shadow-sm flex flex-col justify-between"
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
                <div className="space-y-2">
                  <span className="text-[10px] bg-emerald-50/80 border border-emerald-100 px-2 py-0.5 rounded-md font-bold uppercase inline-block">
                    <span className="text-pastel-gradient">{article.category}</span>
                  </span>
                  <h2 className="font-bold text-slate-800 text-base leading-snug">
                    <Link
                      to={`/blog/${article.slug}`}
                      className="hover-pastel-gradient transition-colors"
                    >
                      {article.title}
                    </Link>
                  </h2>
                  <p className="text-xs text-slate-500 leading-relaxed line-clamp-3">
                    {article.excerpt}
                  </p>
                </div>
                <Link
                  to={`/blog/${article.slug}`}
                  className="text-xs font-bold text-[#34b086] hover:opacity-80 inline-flex items-center gap-1 pt-2"
                >
                  <span className="text-pastel-gradient">Baca selengkapnya</span>
                  <span className="card-arrow inline-block" aria-hidden="true">
                    →
                  </span>
                </Link>
              </div>
            </MotionCard>
          ))}
        </ScrollStaggerGroup>
      </div>
    </div>
  );
}

export function ContactPage() {
  return (
    <div className="pt-28 pb-20 bg-transparent min-h-screen">
      <div className="max-w-4xl mx-auto px-6 space-y-12">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <WordReveal
            as="span"
            className="text-xs font-bold text-pastel-gradient uppercase tracking-widest block"
            text="Pusat Bantuan & Informasi"
          />
          <WordReveal
            as="h1"
            className="text-3xl md:text-4xl font-extrabold text-slate-800"
            stagger={0.06}
            text="Hubungi Tim Layanan Pasien Kami"
          />
          <WordReveal
            as="p"
            className="text-sm text-slate-500"
            stagger={0.025}
            text="Kami siap membantu pertanyaan seputar pemesanan homecare, verifikasi STR terapis, maupun kebijakan pengembalian dana."
          />
        </div>

        <ScrollStaggerGroup className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <MotionCard className="bg-white/95 p-6 sm:p-7 rounded-2xl border border-slate-200/80 shadow-sm space-y-5">
            <div className="flex items-start gap-3">
              <Phone className="w-5 h-5 text-[#34b086] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h2 className="text-sm font-bold text-slate-800">WhatsApp Admin Resmi</h2>
                <a
                  href={BRAND.whatsappLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold text-pastel-gradient hover:underline mt-0.5 inline-block"
                >
                  {BRAND.whatsappDisplay}
                </a>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="w-5 h-5 text-[#34b086] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h2 className="text-sm font-bold text-slate-800">Email Dukungan</h2>
                <p className="text-xs text-slate-500 mt-0.5">{BRAND.email}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-[#34b086] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h2 className="text-sm font-bold text-slate-800">Operasional</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Senin – Minggu, 08.00 – 22.00 WIB (Surabaya)
                </p>
              </div>
            </div>
          </MotionCard>

          <MotionCard className="bg-white/95 p-6 sm:p-7 rounded-2xl border border-slate-200/80 shadow-sm space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <h2 className="text-sm font-bold text-slate-800">
                Ringkasan Kebijakan Perubahan Jadwal &amp; Refund (Aturan 8 Jam)
              </h2>
              <ul className="space-y-2 text-xs text-slate-600 leading-relaxed list-disc pl-4">
                <li>
                  <strong className="text-slate-800">Perubahan Jadwal:</strong> Tanpa biaya tambahan
                  maksimal 8 jam sebelum sesi terapi dimulai.
                </li>
                <li>
                  <strong className="text-slate-800">Pembatalan ≥ 8 Jam:</strong> Pengembalian dana
                  (refund) penuh sebesar 100%.
                </li>
                <li>
                  <strong className="text-slate-800">Pembatalan &lt; 8 Jam:</strong> Pengembalian
                  dana 50% (sisanya dialokasikan sebagai kompensasi waktu &amp; persiapan
                  fisioterapis).
                </li>
                <li>
                  <strong className="text-slate-800">Terapis Berangkat / Sesi Dimulai:</strong>{' '}
                  Proses pembatalan wajib dikonfirmasi langsung melalui admin Kinetra Physio.
                </li>
              </ul>
            </div>
            <p className="text-[11px] text-slate-400 pt-3 border-t border-slate-100">
              Kebijakan ini diterapkan untuk menjaga kenyamanan pasien sekaligus menghargai komitmen
              waktu fisioterapis.
            </p>
          </MotionCard>
        </ScrollStaggerGroup>
      </div>
    </div>
  );
}

export function LoginPage({ onNotify }) {
  const handleDummyLogin = (e) => {
    e.preventDefault();
    if (onNotify) {
      onNotify(`Portal Mitra Terapis ${BRAND.shortName}: Sistem autentikasi backend belum diaktifkan.`);
    }
  };

  return (
    <div className="pt-28 pb-20 bg-transparent min-h-screen flex items-center justify-center px-6">
      <ScrollStaggerGroup className="max-w-md w-full">
        <MotionCard
          tilt={false}
          className="bg-white/95 border border-slate-200/80 rounded-3xl shadow-xl w-full p-8 space-y-6"
        >
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50/80 border border-emerald-100 text-[11px] font-bold">
              <ShieldCheck className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
              <span className="text-pastel-gradient">Portal Resmi Mitra Fisioterapis STR</span>
            </div>
            <WordReveal
              as="h1"
              className="text-2xl font-extrabold text-slate-800"
              stagger={0.06}
              text="Masuk sebagai Terapis"
            />
            <p className="text-xs text-slate-500 leading-relaxed">
              Kelola jadwal kunjungan homecare, asesmen pasien, dan dokumentasi rekam medis digital
              Kinetra Physio.
            </p>
          </div>

          <form method="post" action="#login-terapis" onSubmit={handleDummyLogin} className="space-y-4">
            <div className="space-y-1">
              <label htmlFor="therapist-identifier" className="block text-xs font-semibold text-slate-600">
                Email Terdaftar atau Nomor STR / HP
              </label>
              <input
                id="therapist-identifier"
                name="username"
                type="text"
                autoComplete="username"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                required
                placeholder="nama@email.com"
                className="w-full px-4 py-3 min-h-[48px] text-base rounded-xl bg-slate-50 border border-slate-300 focus:border-[#34b086]"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="therapist-password" className="block text-xs font-semibold text-slate-600">
                Kata Sandi
              </label>
              <input
                id="therapist-password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                placeholder="••••••••"
                className="w-full px-4 py-3 min-h-[48px] text-base rounded-xl bg-slate-50 border border-slate-300 focus:border-[#34b086]"
              />
            </div>
            <button
              type="submit"
              className="w-full py-3.5 min-h-[48px] rounded-xl bg-gradient-to-r from-[#5eb5d7] via-[#43c39b] to-[#34b086] hover:opacity-95 active:scale-[0.98] text-white text-sm font-bold shadow-md transition-all cursor-pointer"
            >
              Masuk Portal Terapis
            </button>
          </form>

          <p className="text-center text-xs text-slate-400">
            <Link to="/" className="text-pastel-gradient font-semibold hover:underline">
              ← Kembali ke Beranda
            </Link>
          </p>
        </MotionCard>
      </ScrollStaggerGroup>
    </div>
  );
}

function formatIDR(amount) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function TherapistDetailPage({ therapists = [], onOpenBooking }) {
  const { slug } = useParams();
  const activeList = Array.isArray(therapists) ? therapists : [];
  const therapist = activeList.find((t) => t.slug === slug) || activeList[0] || null;
  const otherTherapists = activeList.filter((t) => t.slug !== therapist?.slug);

  if (!therapist) {
    return (
      <div className="pt-28 pb-20 bg-transparent min-h-screen">
        <div className="max-w-3xl mx-auto px-6 space-y-6">
          <Link
            to="/"
            state={{ scrollTo: 'therapists' }}
            className="inline-flex items-center gap-2 text-xs font-bold text-[#34b086] hover:opacity-80"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span className="text-pastel-gradient">Kembali ke Daftar Mitra Terapis</span>
          </Link>
          <div className="bg-white/95 border border-slate-100 rounded-3xl p-8 text-center space-y-2 shadow-sm">
            <h1 className="text-lg font-extrabold text-slate-800">
              Profil Fisioterapis Belum Tersedia
            </h1>
            <p className="text-xs text-slate-500">
              Profil CV fisioterapis yang Anda cari belum dipublikasikan atau telah dihapus.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const availStatus = therapist?.availabilityStatus || 'available';
  const availBadge =
    availStatus === 'busy'
      ? {
          text: 'Jadwal Penuh Sementara',
          cls: 'bg-amber-50 text-amber-800 border-amber-200',
        }
      : availStatus === 'leave'
        ? {
            text: 'Sedang Cuti / Libur',
            cls: 'bg-slate-100 text-slate-600 border-slate-300',
          }
        : {
            text: 'Aktif Menerima Pasien',
            cls: 'bg-emerald-50 text-emerald-800 border-emerald-200',
          };

  return (
    <div className="pt-28 pb-20 bg-transparent min-h-screen">
      <div className="max-w-6xl mx-auto px-6 space-y-8">
        <Link
          to="/"
          state={{ scrollTo: 'therapists' }}
          className="inline-flex items-center gap-2 text-xs font-bold text-[#34b086] hover:opacity-80"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span className="text-pastel-gradient">Kembali ke Daftar Mitra Terapis</span>
        </Link>

        <ScrollStaggerGroup>
          <MotionCard
            tilt={false}
            className="bg-white/95 border border-slate-100 rounded-3xl p-6 sm:p-8 md:p-10 shadow-sm"
          >
            <div className="flex flex-col md:flex-row gap-6 md:gap-8 items-start">
              <img
                src={therapist.imageUrl}
                alt={therapist.name}
                width="140"
                height="140"
                fetchPriority="high"
                className="w-28 h-28 sm:w-36 sm:h-36 rounded-3xl object-cover object-top bg-white border-2 border-emerald-100 shadow-md shrink-0"
              />

              <div className="flex-1 min-w-0 space-y-4 w-full">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-[11px] bg-emerald-50/90 px-3 py-1 rounded-full font-bold border border-emerald-200/70">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
                      <span className="text-pastel-gradient">STR Resmi Terverifikasi</span>
                    </span>
                    <span className="text-xs font-mono text-slate-400 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-100">
                      {therapist.strNumber}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border ${availBadge.cls}`}
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-current" aria-hidden="true" />
                      {availBadge.text}
                    </span>
                  </div>

                  <WordReveal
                    as="h1"
                    className="text-2xl sm:text-3xl font-extrabold text-slate-800 leading-tight pt-1"
                    stagger={0.05}
                    text={therapist.name}
                  />
                  <p className="text-sm font-semibold text-pastel-gradient">{therapist.role}</p>
                </div>

                <p className="text-sm text-slate-600 leading-relaxed">{therapist.summary}</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
                  <div className="p-3 rounded-2xl bg-slate-50/80 border border-slate-100">
                    <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold block">
                      Pengalaman
                    </span>
                    <span className="mt-0.5 flex items-center gap-1.5 font-extrabold text-slate-800 text-sm">
                      <Award className="w-4 h-4 text-[#34b086]" aria-hidden="true" />
                      {therapist.experienceYears} Tahun
                    </span>
                  </div>

                  <div className="p-3 rounded-2xl bg-slate-50/80 border border-slate-100">
                    <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold block">
                      Jam Praktik
                    </span>
                    <span className="mt-0.5 flex items-start gap-1.5 font-bold text-slate-800 text-xs leading-snug">
                      <Clock className="w-3.5 h-3.5 text-[#34b086] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{therapist.scheduleSummary || 'Senin – Sabtu • 09:00 – 19:00 WIB'}</span>
                    </span>
                  </div>

                  <div className="p-3 rounded-2xl bg-slate-50/80 border border-slate-100">
                    <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold block">
                      Area Praktik
                    </span>
                    <span className="mt-0.5 flex items-center gap-1 font-bold text-slate-800 text-xs leading-snug">
                      <MapPin className="w-3.5 h-3.5 text-[#34b086] shrink-0" aria-hidden="true" />
                      {therapist.location}
                    </span>
                  </div>

                  <div className="p-3 rounded-2xl bg-slate-50/80 border border-slate-100">
                    <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold block">
                      Estimasi Tarif
                    </span>
                    <span className="mt-0.5 font-mono font-extrabold text-slate-800 text-sm block">
                      {formatIDR(therapist.price)}
                    </span>
                  </div>
                </div>

                <div className="pt-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-t border-slate-100">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <Clock className="w-4 h-4 text-[#34b086] shrink-0" aria-hidden="true" />
                    <span>
                      {availStatus === 'leave' ? (
                        <strong className="text-slate-700">
                          Terapis sedang cuti / libur sementara dan tidak dapat dipesan saat ini.
                          {therapist.availabilityNotes ? ` (${therapist.availabilityNotes})` : ''}
                        </strong>
                      ) : (
                        <>
                          Jadwal Praktik Aktif:{' '}
                          <strong className="text-slate-700">
                            {therapist.scheduleSummary || 'Senin – Sabtu • 09:00 – 19:00 WIB'}
                          </strong>
                          {therapist.availabilityNotes ? ` (${therapist.availabilityNotes})` : ''}
                        </>
                      )}
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={availStatus === 'leave'}
                    onClick={() => onOpenBooking(therapist.name)}
                    className={`px-6 py-3 rounded-2xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all shrink-0 ${
                      availStatus === 'leave'
                        ? 'bg-slate-200 text-slate-500 border border-slate-300 cursor-not-allowed'
                        : 'bg-gradient-to-r from-[#5eb5d7] via-[#43c39b] to-[#34b086] hover:opacity-95 active:scale-95 text-white shadow-md cursor-pointer'
                    }`}
                  >
                    <span>
                      {availStatus === 'leave'
                        ? 'Sedang Cuti / Tidak Dapat Dipesan'
                        : 'Jadwalkan Sesi dengan Beliau'}
                    </span>
                    {availStatus !== 'leave' && <ArrowRight className="w-4 h-4" aria-hidden="true" />}
                  </button>
                </div>
              </div>
            </div>
          </MotionCard>
        </ScrollStaggerGroup>

        <ScrollStaggerGroup className="grid grid-cols-1 lg:grid-cols-12 gap-6" stagger={0.1}>

          <MotionCard
            tilt={false}
            className="lg:col-span-4 bg-white/95 border border-slate-100 rounded-3xl p-6 sm:p-8 shadow-sm space-y-5"
          >
            <div className="flex items-center gap-3">
              <span className="p-2.5 rounded-xl bg-emerald-50 text-[#34b086]">
                <GraduationCap className="w-5 h-5" aria-hidden="true" />
              </span>
              <h2 className="text-lg font-extrabold text-slate-800">Riwayat Pendidikan</h2>
            </div>

            <ol className="space-y-5 border-l-2 border-emerald-200/70 ml-3 pl-5">
              {therapist.education.map((edu, idx) => (
                <li key={idx} className="relative space-y-1">
                  <span
                    aria-hidden="true"
                    className="w-2.5 h-2.5 rounded-full bg-[#34b086] absolute -left-[26px] top-1.5 ring-4 ring-white"
                  />
                  <span className="text-[11px] font-mono font-bold text-pastel-gradient block">
                    {edu.period}
                  </span>
                  <h3 className="text-sm font-bold text-slate-800 leading-snug">{edu.degree}</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">{edu.institution}</p>
                </li>
              ))}
            </ol>
          </MotionCard>

          <MotionCard
            tilt={false}
            className="lg:col-span-8 bg-white/95 border border-slate-100 rounded-3xl p-6 sm:p-8 shadow-sm space-y-5"
          >
            <div className="flex items-center gap-3">
              <span className="p-2.5 rounded-xl bg-emerald-50 text-[#34b086]">
                <Briefcase className="w-5 h-5" aria-hidden="true" />
              </span>
              <h2 className="text-lg font-extrabold text-slate-800">Pengalaman Praktik Klinis</h2>
            </div>

            <ol className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {therapist.career.map((job, idx) => {
                const isLastOddItem =
                  therapist.career.length % 2 === 1 && idx === therapist.career.length - 1;
                return (
                  <li
                    key={idx}
                    className={`p-4 rounded-2xl bg-slate-50/80 border border-slate-100 space-y-1.5 ${
                      isLastOddItem ? 'sm:col-span-2' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="w-2 h-2 rounded-full bg-[#34b086] shrink-0"
                      />
                      <span className="text-[11px] font-mono font-bold text-pastel-gradient">
                        {job.period}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-800 leading-snug">
                      {job.position}
                    </h3>
                    <p className="text-xs font-semibold text-slate-600">{job.institution}</p>
                    <p className="text-xs text-slate-500 leading-relaxed">{job.detail}</p>
                  </li>
                );
              })}
            </ol>
          </MotionCard>

          <MotionCard
            tilt={false}
            className="lg:col-span-6 bg-white/95 border border-slate-100 rounded-3xl p-6 sm:p-8 shadow-sm space-y-4"
          >
            <div className="flex items-center gap-3">
              <span className="p-2.5 rounded-xl bg-emerald-50 text-[#34b086]">
                <Award className="w-5 h-5" aria-hidden="true" />
              </span>
              <h2 className="text-lg font-extrabold text-slate-800">
                Sertifikasi &amp; Pelatihan Klinis
              </h2>
            </div>

            <ul className="space-y-2.5">
              {therapist.certifications.map((cert, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-600 leading-relaxed">
                  <Check
                    strokeWidth={2.75}
                    className="w-4 h-4 text-[#34b086] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{cert}</span>
                </li>
              ))}
            </ul>
          </MotionCard>

          <MotionCard
            tilt={false}
            className="lg:col-span-6 bg-white/95 border border-slate-100 rounded-3xl p-6 sm:p-8 shadow-sm space-y-4"
          >
            <div className="flex items-center gap-3">
              <span className="p-2.5 rounded-xl bg-emerald-50 text-[#34b086]">
                <Activity className="w-5 h-5" aria-hidden="true" />
              </span>
              <h2 className="text-lg font-extrabold text-slate-800">Fokus Penanganan Klinis</h2>
            </div>

            <ul className="space-y-2.5">
              {therapist.clinicalFocus.map((item, idx) => {
                const colonIdx = item.indexOf(': ');
                return (
                  <li key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-600 leading-relaxed">
                    <Check
                      strokeWidth={2.75}
                      className="w-4 h-4 text-[#34b086] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>
                      {colonIdx > 0 ? (
                        <>
                          <strong className="font-bold text-slate-800">
                            {item.slice(0, colonIdx + 1)}
                          </strong>{' '}
                          {item.slice(colonIdx + 2)}
                        </>
                      ) : (
                        item
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          </MotionCard>
        </ScrollStaggerGroup>

        {otherTherapists.length > 0 && (
          <div className="pt-4 space-y-4">
            <h2 className="text-base font-extrabold text-slate-800">
              Mitra Fisioterapis Lainnya
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {otherTherapists.map((other) => (
                <MotionCard
                  key={other.id}
                  className="bg-white/90 border border-slate-100 rounded-2xl p-4 flex items-center justify-between gap-4 shadow-sm"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <img
                      src={other.imageUrl}
                      alt={other.name}
                      width="48"
                      height="48"
                      loading="lazy"
                      className="w-12 h-12 rounded-2xl object-cover object-top bg-white border border-slate-100 shrink-0"
                    />
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-slate-800 truncate">{other.name}</h3>
                      <p className="text-xs text-slate-500 truncate">{other.role}</p>
                    </div>
                  </div>
                  <Link
                    to={`/terapis/${other.slug}`}
                    className="shrink-0 text-xs font-bold text-[#34b086] flex items-center gap-1"
                  >
                    <span className="text-pastel-gradient">Lihat CV</span>
                    <ArrowRight className="card-arrow w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </MotionCard>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
