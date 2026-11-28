import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Activity,
  Brain,
  Trophy,
  Baby,
  HeartHandshake,
  Wind,
  Video,
  CheckCircle2,
  Clock,
  ArrowLeft,
  ArrowRight,
  Phone,
  Mail,
  MapPin,
  ShieldCheck,
  Calendar,
} from 'lucide-react';
import { BRAND, SERVICES, ARTICLES } from '../data/siteData';
import { WordReveal, ScrollStaggerGroup, MotionCard } from '../components/WordReveal';

const ICON_MAP = {
  Activity,
  Brain,
  Trophy,
  Baby,
  HeartHandshake,
  Wind,
};

export function ServicesPage({ onOpenBooking }) {
  const { slug } = useParams();

  const onlineService = {
    id: 'srv-online',
    name: 'Konsultasi Fisioterapi Online',
    slug: 'konsultasi-fisioterapi-online',
    icon: 'Video',
    imageUrl:
      'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=800&q=80',
    imageScale: 'scale-[1.08]',
    catalogImageScale: 'scale-[1.08]',
    description:
      'Konsultasi jarak jauh via video call untuk asesmen awal, edukasi ergonomi, dan panduan latihan mandiri.',
    fullDescription:
      'Berada di luar area jangkauan homecare atau ingin berkonsultasi cepat mengenai nyeri otot/sendi? Sesi tele-fisioterapi memungkinkan fisioterapis berlisensi STR melakukan asesmen gerak visual via video serta menyusun program latihan mandiri terstruktur di aplikasi.',
    duration: '30 – 45 Menit / Sesi Video',
    priceRange: 'Rp 95.000 – Rp 135.000',
    highlights: [
      'Evaluasi gerak fungsional secara live lewat kamera smartphone/laptop',
      'Program latihan rumah personal beserta panduan repetisi aman',
      'Rangkuman catatan medis SOAP digital pasca-konsultasi',
    ],
  };

  const allServices = [...SERVICES, onlineService];
  const activeService = slug ? allServices.find((s) => s.slug === slug) : null;

  if (slug && activeService) {
    const DetailIcon =
      activeService.icon === 'Video' ? Video : ICON_MAP[activeService.icon] || Activity;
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
              className="bg-white/90 border border-slate-100 rounded-3xl p-8 md:p-10 shadow-sm space-y-6"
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

              <WordReveal
                as="p"
                className="text-sm md:text-base text-slate-600 leading-relaxed"
                stagger={0.025}
                text={activeService.fullDescription}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                  <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold block">
                    Durasi Sesi
                  </span>
                  <div className="mt-1 flex items-center gap-2 font-bold text-slate-800 text-sm">
                    <Clock className="w-4 h-4 text-sky-600" aria-hidden="true" />
                    <span>{activeService.duration}</span>
                  </div>
                </div>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                  <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold block">
                    Estimasi Biaya Transparan
                  </span>
                  <div className="mt-1 font-mono font-bold text-slate-800 text-sm">
                    {activeService.priceRange}
                  </div>
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <h2 className="text-base font-bold text-slate-800">Cakupan Penanganan Klinis:</h2>
                <ul className="space-y-2.5">
                  {activeService.highlights.map((h, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-sm text-slate-600">
                      <CheckCircle2
                        className="w-4 h-4 text-teal-600 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 flex flex-col sm:flex-row gap-4">
                <button
                  type="button"
                  onClick={() => onOpenBooking(activeService.name)}
                  className="px-7 py-3.5 rounded-2xl bg-gradient-to-r from-sky-600 to-teal-600 hover:from-sky-700 hover:to-teal-700 active:scale-95 text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 cursor-pointer transition-all"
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
            text="Layanan Fisioterapi Homecare & Online"
          />
          <WordReveal
            as="p"
            className="text-sm text-slate-500 leading-relaxed"
            stagger={0.025}
            text="Seluruh intervensi dilakukan oleh fisioterapis berlisensi STR resmi dengan pemantauan rekam medis SOAP digital."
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

                {/* Translucent separator layer matching Homepage service cards */}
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

export function ContactPage({ onNotify }) {
  const [sent, setSent] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSent(true);
    if (onNotify) onNotify('Pesan simulasi berhasil terkirim ke tim layanan pasien!');
  };

  return (
    <div className="pt-28 pb-20 bg-transparent min-h-screen">
      <div className="max-w-5xl mx-auto px-6 space-y-12">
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

        <ScrollStaggerGroup className="grid grid-cols-1 md:grid-cols-5 gap-8">
          <div className="md:col-span-2 space-y-4">
            <MotionCard className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
              <div className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-sky-600 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h2 className="text-sm font-bold text-slate-800">WhatsApp Admin Resmi</h2>
                  <p className="text-xs text-slate-500 mt-0.5">{BRAND.whatsappDisplay}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-sky-600 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h2 className="text-sm font-bold text-slate-800">Email Dukungan</h2>
                  <p className="text-xs text-slate-500 mt-0.5">{BRAND.email}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-sky-600 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h2 className="text-sm font-bold text-slate-800">Operasional</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Senin – Minggu, 08.00 – 20.00 WIB ({BRAND.location})
                  </p>
                </div>
              </div>
            </MotionCard>

            <MotionCard className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-2">
              <h2 className="text-sm font-bold text-slate-800">Ringkasan Aturan Refund 6 Jam</h2>
              <p className="text-xs text-slate-500 leading-relaxed">
                Perubahan jadwal gratis maksimal 6 jam sebelum sesi dimulai. Pembatalan ≥ 6 jam
                mendapatkan pengembalian dana 100%.
              </p>
            </MotionCard>
          </div>

          <MotionCard
            as="form"
            tilt={false}
            onSubmit={handleSubmit}
            className="md:col-span-3 bg-white p-8 rounded-3xl border border-slate-100 shadow-sm space-y-4"
          >
            <h2 className="text-lg font-extrabold text-slate-800">Kirim Pesan (Dummy Form)</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-600">Nama Lengkap</span>
                <input
                  type="text"
                  required
                  placeholder="Nama Anda"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-slate-50 border border-slate-200 focus:border-sky-500"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-600">Nomor WhatsApp</span>
                <input
                  type="tel"
                  required
                  placeholder="0812xxxx"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-slate-50 border border-slate-200 focus:border-sky-500"
                />
              </label>
            </div>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-600">Keluhan / Pertanyaan</span>
              <textarea
                rows={4}
                required
                placeholder="Ceritakan kebutuhan fisioterapi Anda..."
                className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-slate-50 border border-slate-200 focus:border-sky-500"
              />
            </label>
            <button
              type="submit"
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-sky-600 to-teal-600 active:scale-95 text-white text-sm font-bold shadow-md hover:shadow-lg transition-all cursor-pointer"
            >
              {sent ? 'Terkirim ✓' : 'Kirim Pesan'}
            </button>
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
      onNotify(`Mode Dummy ${BRAND.shortName}: Sistem autentikasi backend belum diaktifkan.`);
    }
  };

  return (
    <div className="pt-28 pb-20 bg-transparent min-h-screen flex items-center justify-center px-6">
      <ScrollStaggerGroup className="max-w-md w-full">
        <MotionCard
          tilt={false}
          className="bg-white/95 border border-slate-100 rounded-3xl shadow-xl w-full p-8 space-y-6"
        >
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50/80 border border-emerald-100 text-[11px] font-bold">
              <ShieldCheck className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
              <span className="text-pastel-gradient">Portal Pasien &amp; Mitra STR</span>
            </div>
            <WordReveal
              as="h1"
              className="text-2xl font-extrabold text-slate-800"
              stagger={0.06}
              text={`Masuk ke ${BRAND.shortName}`}
            />
            <p className="text-xs text-slate-500">
              Pantau jadwal kunjungan homecare dan buku rekam medis SOAP digital Anda.
            </p>
          </div>

          <form onSubmit={handleDummyLogin} className="space-y-4">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-600">Email atau Nomor HP</span>
              <input
                type="text"
                required
                placeholder="nama@email.com"
                className="w-full px-4 py-3 text-sm rounded-xl bg-slate-50 border border-slate-200 focus:border-sky-500"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-600">Kata Sandi</span>
              <input
                type="password"
                required
                placeholder="••••••••"
                className="w-full px-4 py-3 text-sm rounded-xl bg-slate-50 border border-slate-200 focus:border-sky-500"
              />
            </label>
            <button
              type="submit"
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-sky-600 to-teal-600 hover:from-sky-700 hover:to-teal-700 active:scale-[0.98] text-white text-sm font-bold shadow-md transition-all cursor-pointer"
            >
              Masuk (Simulasi Dummy)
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
