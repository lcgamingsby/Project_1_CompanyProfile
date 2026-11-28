import React from 'react';
import { Link } from 'react-router-dom';
import { Shield, Phone, Mail, MapPin } from 'lucide-react';
import { BRAND } from '../data/siteData';
import { WordReveal } from './WordReveal';

export function GooglePlayIcon({ className = 'w-6 h-6 fill-current' }) {
  return (
    <svg viewBox="0 0 512 512" className={className} aria-hidden="true">
      <path d="M325.3 234.3L104.6 13l280.8 161.2-60.1 60.1zM47 0C34 6.8 25.3 19.2 25.3 35.3v441.3c0 16.1 8.7 28.5 21.7 35.3l256.6-256L47 0zm425.2 225.6l-58.9-34.1-65.7 64.5 65.7 64.5 60.1-34.1c18-14.3 18-46.5-1.2-60.8zM104.6 499l280.8-161.2-60.1-60.1L104.6 499z" />
    </svg>
  );
}

export function AppleIcon({ className = 'w-6 h-6 fill-current' }) {
  return (
    <svg viewBox="0 0 384 512" className={className} aria-hidden="true">
      <path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z" />
    </svg>
  );
}

export function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-400 border-t border-slate-800 pt-16 pb-8 px-6">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-10 border-b border-slate-800 pb-12 mb-8">
        <div className="space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 bg-white rounded-xl shadow-md shrink-0">
              <img
                src={BRAND.logoUrl}
                alt=""
                width="32"
                height="32"
                loading="lazy"
                className="w-8 h-8 object-contain"
              />
            </div>
            <div>
              <span className="font-extrabold text-xl tracking-tight text-white flex items-center gap-1">
                {BRAND.name}
              </span>
              <span className="text-[10px] text-slate-500 block font-medium uppercase tracking-wider -mt-1">
                {BRAND.tagline}
              </span>
            </div>
          </div>
          <WordReveal
            as="p"
            className="text-xs leading-relaxed text-slate-400 font-normal"
            stagger={0.025}
            text="Layanan fisioterapi panggilan ke rumah dan konsultasi online dengan fisioterapis profesional terverifikasi STR, dilengkapi rekam medis digital dan program latihan di rumah."
          />
          <div className="flex items-center gap-2 text-[10px] text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-xl border border-emerald-500/20 w-fit">
            <Shield className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Data Rekam Medis Terenkripsi &amp; RLS-Secured</span>
          </div>
        </div>

        <div className="space-y-4">
          <h4 className="text-sm font-bold text-white uppercase tracking-wider">
            Layanan Fisioterapi
          </h4>
          <ul className="space-y-2 text-xs">
            <li>
              <Link
                className="hover:text-sky-400 transition-colors"
                to="/layanan/fisioterapi-stroke-di-rumah"
              >
                Fisioterapi Stroke &amp; Neurologi
              </Link>
            </li>
            <li>
              <Link
                className="hover:text-sky-400 transition-colors"
                to="/layanan/fisioterapi-cedera-olahraga"
              >
                Rehabilitasi Cedera Olahraga
              </Link>
            </li>
            <li>
              <Link
                className="hover:text-sky-400 transition-colors"
                to="/layanan/fisioterapi-lansia-di-rumah"
              >
                Terapi Lansia / Geriatri
              </Link>
            </li>
            <li>
              <Link
                className="hover:text-sky-400 transition-colors"
                to="/layanan/fisioterapi-anak"
              >
                Fisioterapi Tumbuh Kembang Anak
              </Link>
            </li>
            <li>
              <Link
                className="hover:text-sky-400 transition-colors"
                to="/layanan/fisioterapi-nyeri-punggung-leher"
              >
                Nyeri Punggung, Leher &amp; Sendi
              </Link>
            </li>
            <li>
              <Link
                className="hover:text-sky-400 transition-colors"
                to="/layanan/konsultasi-fisioterapi-online"
              >
                Konsultasi Fisioterapi Online
              </Link>
            </li>
            <li>
              <Link className="hover:text-sky-400 transition-colors" to="/layanan">
                Area Layanan
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-4">
          <h4 className="text-sm font-bold text-white uppercase tracking-wider">
            Pusat Informasi
          </h4>
          <ul className="space-y-2 text-xs">
            <li>
              <Link className="hover:text-sky-400 transition-colors" to="/blog">
                Artikel Edukasi Kesehatan
              </Link>
            </li>
            <li>
              <a className="hover:text-sky-400 transition-colors" href="/#faq">
                Tanya Jawab (FAQ)
              </a>
            </li>
            <li>
              <Link className="hover:text-sky-400 transition-colors" to="/contact">
                Kebijakan Pengembalian Dana (Refund)
              </Link>
            </li>
            <li>
              <Link className="hover:text-sky-400 transition-colors" to="/contact">
                Pusat Bantuan &amp; Kontak
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-4">
          <h4 className="text-sm font-bold text-white uppercase tracking-wider">Hubungi Kami</h4>
          <ul className="space-y-3 text-xs">
            <li className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-sky-500 shrink-0" aria-hidden="true" />
              <span>
                <a
                  href={BRAND.whatsappLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white underline-offset-2 hover:underline"
                >
                  Chat Admin WA {BRAND.whatsappDisplay}
                </a>
                {BRAND.notificationNumber && (
                  <span className="block text-[10px] text-slate-500 mt-0.5">
                    Nomor resmi {BRAND.notificationNumber} hanya mengirim notifikasi
                  </span>
                )}
              </span>
            </li>
            <li className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-sky-500 shrink-0" aria-hidden="true" />
              <span>{BRAND.email}</span>
            </li>
            <li className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" aria-hidden="true" />
              <span className="leading-relaxed">
                Layanan Berbasis Digital &amp; Homecare (Kunjungan Rumah)
              </span>
            </li>
          </ul>
          <a
            href="#aplikasi"
            className="inline-flex items-center gap-3 bg-black hover:bg-slate-950 border border-slate-700 text-white px-4 py-2.5 rounded-xl transition-colors"
          >
            <GooglePlayIcon className="w-6 h-6 fill-current" />
            <span className="text-left leading-tight">
              <span className="block text-[9px] uppercase tracking-wider text-slate-400 font-semibold">
                Unduh di
              </span>
              <span className="block text-sm font-bold">Google Play</span>
            </span>
          </a>
        </div>
      </div>

      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 border-t border-slate-800/50 pt-8">
        <div className="space-y-1 text-center sm:text-left">
          <p>
            © 2026 {BRAND.name}, dikelola oleh{' '}
            <span className="text-slate-300 font-semibold">{BRAND.legalName}</span>. Hak Cipta
            Dilindungi Undang-Undang.
          </p>
          <p className="text-[10px] text-slate-500">
            Terdaftar di Kementerian Hukum RI No. {BRAND.registrationNo} · {BRAND.location}
          </p>
        </div>
        <div className="flex flex-wrap gap-4 items-center justify-center">
          <Link className="hover:text-slate-300 transition-colors" to="/contact">
            Kebijakan Privasi
          </Link>
          <span>•</span>
          <Link className="hover:text-slate-300 transition-colors" to="/contact">
            Syarat &amp; Ketentuan
          </Link>
          <span>•</span>
          <Link className="hover:text-slate-300 transition-colors" to="/contact">
            Kebijakan Refund
          </Link>
          <span>•</span>
          <Link className="hover:text-slate-300 transition-colors" to="/contact">
            Kontak
          </Link>
        </div>
      </div>
    </footer>
  );
}
