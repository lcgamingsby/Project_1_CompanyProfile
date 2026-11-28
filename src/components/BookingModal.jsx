import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  CalendarCheck,
  Calendar,
  Clock,
  User,
  Stethoscope,
  MapPin,
  Home,
  AlertCircle,
  Send,
  X,
} from 'lucide-react';
import { BRAND, SERVICES, BOOKING_PRACTITIONERS } from '../data/siteData';

const TIME_SLOTS_24H = [
  '08:00',
  '08:30',
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
  '13:00',
  '13:30',
  '14:00',
  '14:30',
  '15:00',
  '15:30',
  '16:00',
  '16:30',
  '17:00',
  '17:30',
  '18:00',
  '18:30',
  '19:00',
  '19:30',
  '20:00',
  '20:30',
  '21:00',
  '21:30',
  '22:00',
];

function getTomorrowISO() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function getTodayISO() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function formatIndonesianDate(isoDate) {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    return '[Pilih Hari & Tanggal]';
  }
  const [y, m, d] = isoDate.split('-').map(Number);
  const dateObj = new Date(y, m - 1, d);
  if (Number.isNaN(dateObj.getTime())) return isoDate;
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(dateObj);
}

export function BookingModal({ isOpen, onClose, initialSelection, onNotify }) {
  const dialogRef = useRef(null);
  const fullNameRef = useRef(null);
  const baseId = useId();

  const [fullName, setFullName] = useState('');
  const [nameError, setNameError] = useState('');
  const [selectedService, setSelectedService] = useState(SERVICES[0].name);
  const [bookingDate, setBookingDate] = useState(getTomorrowISO);
  const [bookingTime, setBookingTime] = useState('09:00');
  const [practitioner, setPractitioner] = useState(BOOKING_PRACTITIONERS[0].name);
  const [bookingType, setBookingType] = useState('homecare');
  const [homeAddressNote, setHomeAddressNote] = useState('Surabaya');
  const [allergyNotes, setAllergyNotes] = useState('');

  const serviceOptions = useMemo(
    () => [...SERVICES.map((s) => s.name), 'Konsultasi Fisioterapi Online'],
    []
  );

  useEffect(() => {
    if (!isOpen) return;
    setNameError('');

    if (initialSelection) {
      const matchedService = serviceOptions.find(
        (s) => s.toLowerCase() === initialSelection.toLowerCase()
      );
      const matchedPractitioner = BOOKING_PRACTITIONERS.find((p) =>
        p.name.toLowerCase().includes(initialSelection.split(',')[0].toLowerCase())
      );

      if (matchedService) {
        setSelectedService(matchedService);
        setPractitioner(BOOKING_PRACTITIONERS[0].name);
      } else if (matchedPractitioner) {
        setSelectedService(SERVICES[0].name);
        setPractitioner(matchedPractitioner.name);
      } else {
        setSelectedService(SERVICES[0].name);
        setPractitioner(BOOKING_PRACTITIONERS[0].name);
      }
    } else {
      setSelectedService(SERVICES[0].name);
      setPractitioner(BOOKING_PRACTITIONERS[0].name);
    }
  }, [initialSelection, isOpen, serviceOptions]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  const formattedDate = useMemo(() => formatIndonesianDate(bookingDate), [bookingDate]);

  const formattedBookingType = useMemo(() => {
    if (bookingType === 'homecare') {
      const area = homeAddressNote.trim() || 'Surabaya';
      return `Datang ke Rumah / Homecare (${area})`;
    }
    return 'Datang ke Lokasi Klinik (Surabaya)';
  }, [bookingType, homeAddressNote]);

  const handleNameChange = (e) => {
    const val = e.target.value;
    setFullName(val);
    if (nameError && val.trim().length > 0) {
      setNameError('');
    }
  };

  const handleNameBlur = () => {
    if (fullName.length > 0 && fullName.trim().length === 0) {
      setNameError('Mohon masukkan nama lengkap pasien atau pemesan.');
    }
  };

  const resetFormToDefault = (formElement) => {
    if (formElement) {
      formElement.reset();
    }
    setFullName('');
    setNameError('');
    setSelectedService(SERVICES[0].name);
    setBookingDate(getTomorrowISO());
    setBookingTime('09:00');
    setPractitioner(BOOKING_PRACTITIONERS[0].name);
    setBookingType('homecare');
    setHomeAddressNote('Surabaya');
    setAllergyNotes('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const formElement = e.currentTarget;
    const cleanFullName = fullName.trim();
    if (!cleanFullName) {
      setNameError('Mohon masukkan nama lengkap pasien atau pemesan.');
      if (fullNameRef.current) fullNameRef.current.focus();
      return;
    }

    const cleanTime = bookingTime || '09:00';
    const cleanNotes = allergyNotes.trim()
      ? allergyNotes.trim()
      : 'Tidak ada riwayat alergi / catatan khusus';

    const inquiryMessage = [
      `Halo Admin ${BRAND.shortName} Physiotherapy,`,
      '',
      `Perkenalkan, saya ${cleanFullName} ingin menanyakan ketersediaan jadwal layanan fisioterapi dengan rincian rencana pemesanan berikut:`,
      '',
      `• Nama Lengkap: ${cleanFullName}`,
      `• Layanan: ${selectedService}`,
      `• Hari & Tanggal: ${formattedDate}`,
      `• Jam Rencana: Pukul ${cleanTime} WIB`,
      `• Pilihan Terapis / Dokter: ${practitioner}`,
      `• Tipe Pemesanan: ${formattedBookingType}`,
      `• Catatan Alergi / Penting: ${cleanNotes}`,
      '',
      'Apakah untuk jadwal, tipe layanan, serta terapis/dokter tersebut saat ini masih tersedia? Mohon konfirmasi ketersediaannya beserta informasi langkah pemesanan selanjutnya. Terima kasih.',
    ].join('\n');

    const waPhone = BRAND.bookingWhatsappNumber || '6281234567890';
    const waUrl = `https://wa.me/${waPhone}?text=${encodeURIComponent(inquiryMessage)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');

    resetFormToDefault(formElement);

    if (onNotify) {
      onNotify('Mengarahkan ke chat WhatsApp dengan pesan pertanyaan otomatis...');
    }
    onClose();
  };

  const fullNameFieldId = `${baseId}-full-name`;
  const fullNameErrId = `${baseId}-full-name-err`;
  const serviceFieldId = `${baseId}-service`;
  const dateFieldId = `${baseId}-date`;
  const timeFieldId = `${baseId}-time`;
  const timeHelpId = `${baseId}-time-help`;
  const homeAreaId = `${baseId}-home-area`;
  const notesFieldId = `${baseId}-notes`;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="booking-modal-title"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      className="top-layer-modal m-auto p-0 bg-transparent border-0 max-w-xl w-[calc(100%-1.5rem)] max-h-[92dvh] overflow-visible"
    >
      <div className="bg-white rounded-3xl w-full max-h-[92dvh] overflow-y-auto shadow-2xl relative border border-slate-200/80">
        <div className="sticky top-0 z-20 bg-white/95 backdrop-blur-md px-6 sm:px-8 pt-6 pb-4 border-b border-slate-100 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 bg-emerald-50 border border-emerald-100 rounded-2xl flex items-center justify-center text-[#34b086] shrink-0">
              <CalendarCheck className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <h3 id="booking-modal-title" className="text-xl font-extrabold text-slate-800 leading-tight">
                Formulir Cek Ketersediaan Jadwal
              </h3>
              <p className="text-slate-500 text-xs mt-0.5">
                Lengkapi rincian berikut untuk membuat pesan konfirmasi slot otomatis.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog pemesanan"
            className="w-9 h-9 flex items-center justify-center rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form
          method="post"
          action="#cek-jadwal"
          aria-labelledby="booking-modal-title"
          onSubmit={handleSubmit}
          className="p-6 sm:p-8 space-y-6"
        >
          {/* Nama Lengkap Pasien / Pemesan */}
          <div className="space-y-1.5">
            <label
              htmlFor={fullNameFieldId}
              className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-wider"
            >
              <User className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
              <span>
                Nama Lengkap <span aria-hidden="true" className="text-rose-500">*</span>
              </span>
            </label>
            <input
              ref={fullNameRef}
              type="text"
              id={fullNameFieldId}
              name="full_name"
              autoComplete="name"
              enterKeyHint="next"
              maxLength={100}
              required
              placeholder="Masukkan nama lengkap pasien / pemesan"
              value={fullName}
              onChange={handleNameChange}
              onBlur={handleNameBlur}
              aria-invalid={nameError ? 'true' : undefined}
              aria-describedby={nameError ? fullNameErrId : undefined}
              className="w-full px-3.5 py-2.5 min-h-[48px] text-base text-slate-800 font-medium bg-slate-50 rounded-xl border border-slate-300 focus:border-[#34b086]"
            />
            {nameError && (
              <p
                id={fullNameErrId}
                role="alert"
                className="text-xs font-semibold text-rose-600 flex items-center gap-1"
              >
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{nameError}</span>
              </p>
            )}
          </div>

          {/* Kategori Layanan (6+ options -> <select>) */}
          <div className="space-y-1.5">
            <label
              htmlFor={serviceFieldId}
              className="block text-xs font-bold text-slate-700 uppercase tracking-wider"
            >
              Kategori Layanan Fisioterapi <span aria-hidden="true" className="text-rose-500">*</span>
            </label>
            <select
              id={serviceFieldId}
              name="service"
              value={selectedService}
              onChange={(e) => setSelectedService(e.target.value)}
              required
              className="w-full px-3.5 py-3 min-h-[48px] text-base text-slate-800 font-medium bg-slate-50 rounded-xl border border-slate-300 focus:border-[#34b086] cursor-pointer"
            >
              {serviceOptions.map((srvName) => (
                <option key={srvName} value={srvName}>
                  {srvName}
                </option>
              ))}
            </select>
          </div>

          {/* 1 & 2. Pilihan Hari/Kalender & Jam (Format 24-Jam 08:00 – 22:00) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor={dateFieldId}
                className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-wider"
              >
                <Calendar className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
                <span>
                  Pilih Hari / Tanggal <span aria-hidden="true" className="text-rose-500">*</span>
                </span>
              </label>
              <input
                type="date"
                id={dateFieldId}
                name="booking_date"
                min={getTodayISO()}
                value={bookingDate}
                onChange={(e) => setBookingDate(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 min-h-[48px] text-base text-slate-800 font-medium bg-slate-50 rounded-xl border border-slate-300 focus:border-[#34b086]"
              />
              <span className="block text-[11px] text-slate-500 font-medium">
                Hari terpilih: <strong className="text-slate-700">{formattedDate}</strong>
              </span>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor={timeFieldId}
                className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-wider"
              >
                <Clock className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
                <span>
                  Jam Terapi (24-Jam) <span aria-hidden="true" className="text-rose-500">*</span>
                </span>
              </label>
              <select
                id={timeFieldId}
                name="booking_time"
                value={bookingTime}
                onChange={(e) => setBookingTime(e.target.value)}
                aria-describedby={timeHelpId}
                required
                className="w-full px-3.5 py-2.5 min-h-[48px] text-base font-mono text-slate-800 font-semibold bg-slate-50 rounded-xl border border-slate-300 focus:border-[#34b086] cursor-pointer"
              >
                {TIME_SLOTS_24H.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot} WIB
                  </option>
                ))}
              </select>
              <span id={timeHelpId} className="block text-[11px] text-slate-500">
                Tersedia pukul 08:00 – 22:00 WIB (format 24-jam).
              </span>
            </div>
          </div>

          {/* 3. Pilihan Terapis atau Dokter (3 Opsi -> Radio Group per Decision Matrix) */}
          <fieldset className="space-y-2 border-0 p-0 m-0">
            <legend className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              <Stethoscope className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
              <span>
                Pilihan Terapis / Dokter <span aria-hidden="true" className="text-rose-500">*</span>
              </span>
            </legend>
            <div className="space-y-2">
              {BOOKING_PRACTITIONERS.map((prac) => {
                const radioId = `${baseId}-${prac.id}`;
                const isSelected = practitioner === prac.name;
                return (
                  <div
                    key={prac.id}
                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl border transition-colors ${
                      isSelected
                        ? 'bg-emerald-50/60 border-[#43c39b]'
                        : 'bg-slate-50/70 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="radio"
                      id={radioId}
                      name="practitioner"
                      value={prac.name}
                      checked={isSelected}
                      onChange={() => setPractitioner(prac.name)}
                      className="w-4 h-4 accent-[#34b086] shrink-0 cursor-pointer"
                    />
                    <label htmlFor={radioId} className="flex-1 cursor-pointer leading-snug">
                      <span className="block text-sm font-bold text-slate-800">{prac.name}</span>
                      <span className="block text-[11px] text-slate-500">{prac.role}</span>
                    </label>
                  </div>
                );
              })}
            </div>
          </fieldset>

          {/* 4. Tipe Pemesanan: Datang ke Rumah vs Datang ke Lokasi (Surabaya) */}
          <fieldset className="space-y-2.5 border-0 p-0 m-0">
            <legend className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
              <span>
                Tipe Pemesanan <span aria-hidden="true" className="text-rose-500">*</span>
              </span>
            </legend>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div
                className={`flex items-start gap-2.5 p-3.5 rounded-xl border transition-colors ${
                  bookingType === 'homecare'
                    ? 'bg-emerald-50/60 border-[#43c39b]'
                    : 'bg-slate-50/70 border-slate-300 hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  id={`${baseId}-type-home`}
                  name="booking_type"
                  value="homecare"
                  checked={bookingType === 'homecare'}
                  onChange={() => setBookingType('homecare')}
                  className="mt-0.5 w-4 h-4 accent-[#34b086] shrink-0 cursor-pointer"
                />
                <label htmlFor={`${baseId}-type-home`} className="cursor-pointer leading-snug">
                  <span className="flex items-center gap-1.5 text-sm font-bold text-slate-800">
                    <Home className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
                    <span>Datang ke Rumah</span>
                  </span>
                  <span className="block text-[11px] text-slate-500 mt-0.5">
                    Terapis berkunjung ke alamat Anda (Surabaya)
                  </span>
                </label>
              </div>

              <div
                className={`flex items-start gap-2.5 p-3.5 rounded-xl border transition-colors ${
                  bookingType === 'clinic'
                    ? 'bg-emerald-50/60 border-[#43c39b]'
                    : 'bg-slate-50/70 border-slate-300 hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  id={`${baseId}-type-clinic`}
                  name="booking_type"
                  value="clinic"
                  checked={bookingType === 'clinic'}
                  onChange={() => setBookingType('clinic')}
                  className="mt-0.5 w-4 h-4 accent-[#34b086] shrink-0 cursor-pointer"
                />
                <label htmlFor={`${baseId}-type-clinic`} className="cursor-pointer leading-snug">
                  <span className="flex items-center gap-1.5 text-sm font-bold text-slate-800">
                    <MapPin className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
                    <span>Datang ke Lokasi</span>
                  </span>
                  <span className="block text-[11px] text-slate-500 mt-0.5">
                    Kunjungan ke cabang klinik: Surabaya
                  </span>
                </label>
              </div>
            </div>

            {bookingType === 'homecare' && (
              <div className="pt-1 space-y-1">
                <label htmlFor={homeAreaId} className="block text-xs font-semibold text-slate-600">
                  Area / Kecamatan Rumah (Surabaya)
                </label>
                <input
                  type="text"
                  id={homeAreaId}
                  name="home_area"
                  autoComplete="address-level2"
                  value={homeAddressNote}
                  onChange={(e) => setHomeAddressNote(e.target.value)}
                  placeholder="Contoh: Surabaya Timur / Gubeng"
                  className="w-full px-3.5 py-2.5 min-h-[46px] text-base text-slate-800 bg-slate-50 rounded-xl border border-slate-300 focus:border-[#34b086]"
                />
              </div>
            )}
          </fieldset>

          {/* 5. Catatan Alergi atau Catatan Penting */}
          <div className="space-y-1.5">
            <label
              htmlFor={notesFieldId}
              className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-wider"
            >
              <AlertCircle className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
              <span>Catatan Alergi / Catatan Medis Penting (Opsional)</span>
            </label>
            <textarea
              id={notesFieldId}
              name="allergy_notes"
              rows={2}
              value={allergyNotes}
              onChange={(e) => setAllergyNotes(e.target.value)}
              placeholder="Contoh: Alergi gel dingin/plester kinesio, riwayat pasang pen lutut kiri, atau tekanan darah tinggi..."
              className="w-full px-3.5 py-2.5 text-base text-slate-800 bg-slate-50 rounded-xl border border-slate-300 focus:border-[#34b086] resize-y"
            />
          </div>

          <div className="pt-1 flex flex-col sm:flex-row gap-3">
            <button
              type="submit"
              className="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-[#5eb5d7] via-[#43c39b] to-[#34b086] hover:opacity-95 active:scale-[0.98] text-white font-bold py-3.5 px-5 rounded-xl transition-all shadow-md cursor-pointer text-sm min-h-[48px]"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>Tanyakan Ketersediaan via WhatsApp</span>
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
