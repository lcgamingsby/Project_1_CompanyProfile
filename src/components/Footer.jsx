import React from 'react';
import { Link } from 'react-router-dom';
import { Phone, Mail, MapPin } from 'lucide-react';
import { BRAND, SERVICES } from '../data/siteData';
import { WordReveal } from './WordReveal';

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
        </div>

        <div className="space-y-4">
          <h2 className="text-sm font-bold text-white uppercase tracking-wider">
            Layanan Fisioterapi
          </h2>
          <ul className="space-y-2 text-xs">
            {SERVICES.map((service) => (
              <li key={service.id}>
                <Link
                  className="hover:text-emerald-400 transition-colors"
                  to={`/layanan/${service.slug}`}
                >
                  {service.name}
                </Link>
              </li>
            ))}
            <li>
              <Link
                className="hover:text-emerald-400 transition-colors"
                to="/layanan/konsultasi-fisioterapi-online"
              >
                Konsultasi Fisioterapi Online
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-4">
          <h2 className="text-sm font-bold text-white uppercase tracking-wider">
            Pusat Informasi
          </h2>
          <ul className="space-y-2 text-xs">
            <li>
              <Link className="hover:text-emerald-400 transition-colors" to="/blog">
                Artikel Edukasi Kesehatan
              </Link>
            </li>
            <li>
              <a className="hover:text-emerald-400 transition-colors" href="/#faq">
                Tanya Jawab (FAQ)
              </a>
            </li>
            <li>
              <Link className="hover:text-emerald-400 transition-colors" to="/contact">
                Kebijakan Pengembalian Dana (Refund)
              </Link>
            </li>
            <li>
              <Link className="hover:text-emerald-400 transition-colors" to="/contact">
                Pusat Bantuan &amp; Kontak
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-4">
          <h2 className="text-sm font-bold text-white uppercase tracking-wider">Hubungi Kami</h2>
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
