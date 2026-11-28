import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, MapPin, Users, ArrowRight, X, CheckCircle2 } from 'lucide-react';
import { SERVICES } from '../data/siteData';

export function BookingModal({ isOpen, onClose, initialSelection, onNotify }) {
  const dialogRef = useRef(null);
  const [selectedService, setSelectedService] = useState('');
  const [city, setCity] = useState('Jakarta Selatan');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    setSelectedService(initialSelection || SERVICES[0].name);
    setSubmitted(false);
  }, [initialSelection, isOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  const handleSimulatedSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
    if (onNotify) {
      onNotify(`Simulasi pemesanan "${selectedService}" (${city}) berhasil dicatat!`);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="booking-modal-title"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      className="top-layer-modal m-auto p-0 bg-transparent border-0 max-w-md w-[calc(100%-2rem)] overflow-visible"
    >
      <div className="bg-white rounded-3xl w-full shadow-2xl relative overflow-hidden border border-slate-100">
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup dialog pemesanan"
          className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>

        {!submitted ? (
          <form onSubmit={handleSimulatedSubmit} className="p-7 sm:p-8 space-y-5">
            <div className="w-14 h-14 bg-sky-100 rounded-2xl flex items-center justify-center text-sky-600">
              <CalendarCheck className="w-7 h-7" aria-hidden="true" />
            </div>

            <div>
              <h3 id="booking-modal-title" className="text-2xl font-extrabold text-slate-800 mb-1.5">
                Lanjutkan Pemesanan
              </h3>
              <p className="text-slate-500 text-sm leading-relaxed">
                Pilih kategori layanan fisioterapi{' '}
                {initialSelection && (
                  <span className="font-semibold text-slate-700">({initialSelection})</span>
                )}{' '}
                dan area kunjungan rumah Anda (Mode Dummy Preview).
              </p>
            </div>

            <div className="space-y-3 pt-1">
              <label className="block">
                <span className="text-xs font-bold text-slate-600 uppercase tracking-wider block mb-1">
                  Kategori Layanan / Terapis
                </span>
                <div className="flex gap-3 items-center px-3.5 py-2.5 bg-slate-50 rounded-xl border border-slate-200 focus-within:border-sky-500">
                  <Users className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
                  <select
                    value={selectedService}
                    onChange={(e) => setSelectedService(e.target.value)}
                    className="w-full bg-transparent text-sm text-slate-800 font-medium rounded-md"
                  >
                    {initialSelection &&
                      !SERVICES.some((s) => s.name === initialSelection) && (
                        <option value={initialSelection}>{initialSelection}</option>
                      )}
                    {SERVICES.map((srv) => (
                      <option key={srv.id} value={srv.name}>
                        {srv.name}
                      </option>
                    ))}
                    <option value="Konsultasi Fisioterapi Online">
                      Konsultasi Fisioterapi Online
                    </option>
                  </select>
                </div>
              </label>

              <label className="block">
                <span className="text-xs font-bold text-slate-600 uppercase tracking-wider block mb-1">
                  Lokasi Kunjungan Homecare
                </span>
                <div className="flex gap-3 items-center px-3.5 py-2.5 bg-slate-50 rounded-xl border border-slate-200 focus-within:border-sky-500">
                  <MapPin className="w-4 h-4 text-teal-600 shrink-0" aria-hidden="true" />
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Contoh: Jakarta Selatan, Surabaya, Lamongan"
                    required
                    className="w-full bg-transparent text-sm text-slate-800 font-medium rounded-md"
                  />
                </div>
              </label>
            </div>

            <div className="pt-2 space-y-3">
              <button
                type="submit"
                className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-sky-600 to-teal-600 hover:from-sky-700 hover:to-teal-700 text-white font-bold py-3.5 rounded-xl transition-all shadow-md hover:shadow-lg cursor-pointer text-sm"
              >
                <span>Cek Jadwal &amp; Lanjutkan</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <p className="text-center text-xs text-slate-500">
                Sudah punya akun pasien?{' '}
                <Link
                  to="/login"
                  onClick={onClose}
                  className="text-pastel-gradient font-bold hover:underline"
                >
                  Masuk sekarang
                </Link>
              </p>
            </div>
          </form>
        ) : (
          <div className="p-8 text-center space-y-4">
            <div className="w-16 h-16 mx-auto bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" aria-hidden="true" />
            </div>
            <h3 className="text-xl font-extrabold text-slate-800">Slot Terapis Tersedia!</h3>
            <p className="text-sm text-slate-500 leading-relaxed">
              Ditemukan <strong className="text-slate-700">6 mitra fisioterapis STR aktif</strong>{' '}
              untuk layanan <strong className="text-pastel-gradient">{selectedService}</strong> di area{' '}
              <strong className="text-slate-700">{city}</strong>. Karena website masih dalam mode{' '}
              <em>company profile dummy</em>, sistem pembayaran dinonaktifkan sementara.
            </p>
            <div className="pt-2 flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-3 rounded-xl bg-slate-900 hover:bg-black text-white text-sm font-bold transition-colors cursor-pointer"
              >
                Selesai
              </button>
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
}
