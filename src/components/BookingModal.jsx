import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  CalendarCheck,
  Calendar,
  Clock,
  User,
  Users,
  Briefcase,
  Stethoscope,
  MapPin,
  Activity,
  AlertCircle,
  Send,
  X,
} from 'lucide-react';
import { BRAND, SERVICES, BOOKING_PRACTITIONERS } from '../data/siteData';
import { sanitizeTextInput } from '../lib/securityUtils';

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

const GENDER_OPTIONS = ['Laki-laki', 'Perempuan'];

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

function normalizeAgeValue(raw) {
  const trimmed = raw.trim();
  if (/^\d{1,3}$/.test(trimmed)) {
    return `${trimmed} Tahun`;
  }
  return trimmed;
}

export function BookingModal({ isOpen, onClose, initialSelection, onNotify }) {
  const dialogRef = useRef(null);
  const fullNameRef = useRef(null);
  const baseId = useId();

  const [fullName, setFullName] = useState('');
  const [nameError, setNameError] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState(GENDER_OPTIONS[0]);
  const [fullAddress, setFullAddress] = useState('');
  const [occupation, setOccupation] = useState('');
  const [selectedService, setSelectedService] = useState(SERVICES[0].name);
  const [bookingDate, setBookingDate] = useState(getTomorrowISO);
  const [bookingTime, setBookingTime] = useState('09:00');
  const [practitioner, setPractitioner] = useState(BOOKING_PRACTITIONERS[0].name);
  const [chiefComplaint, setChiefComplaint] = useState('');
  const [allergyNotes, setAllergyNotes] = useState('');

  const serviceOptions = useMemo(() => SERVICES.map((s) => s.name), []);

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

  const handleAgeInputChange = (e) => {
    setAge(e.target.value);
  };

  const handleAgeBlur = () => {
    const normalized = normalizeAgeValue(age);
    if (normalized !== age) {
      setAge(normalized);
    }
  };

  const resetFormToDefault = (formElement) => {
    if (formElement) {
      formElement.reset();
    }
    setFullName('');
    setNameError('');
    setAge('');
    setGender(GENDER_OPTIONS[0]);
    setFullAddress('');
    setOccupation('');
    setSelectedService(SERVICES[0].name);
    setBookingDate(getTomorrowISO());
    setBookingTime('09:00');
    setPractitioner(BOOKING_PRACTITIONERS[0].name);
    setChiefComplaint('');
    setAllergyNotes('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const formElement = e.currentTarget;
    const cleanFullName = sanitizeTextInput(fullName, 100);
    if (!cleanFullName) {
      setNameError('Mohon masukkan nama lengkap pasien atau pemesan.');
      if (fullNameRef.current) fullNameRef.current.focus();
      return;
    }

    const cleanAge = sanitizeTextInput(normalizeAgeValue(age), 30) || '-';
    const cleanAddress = sanitizeTextInput(fullAddress, 300) || 'Surabaya';
    const cleanOccupation = sanitizeTextInput(occupation, 100) || '-';
    const cleanTime = bookingTime || '09:00';
    const cleanComplaint = sanitizeTextInput(chiefComplaint, 400) || '-';
    const cleanNotes = sanitizeTextInput(allergyNotes, 400)
      ? sanitizeTextInput(allergyNotes, 400)
      : 'Tidak ada riwayat penyakit penyerta / alergi / infeksius';

    const inquiryMessage = [
      `Halo Admin ${BRAND.shortName} Physiotherapy,`,
      '',
      `Perkenalkan, saya ${cleanFullName} ingin menanyakan ketersediaan jadwal layanan fisioterapi homecare dengan rincian data pasien & rencana pemesanan berikut:`,
      '',
      `• Nama Lengkap: ${cleanFullName}`,
      `• Umur: ${cleanAge}`,
      `• Jenis Kelamin: ${gender}`,
      `• Alamat Lengkap: ${cleanAddress}`,
      `• Pekerjaan: ${cleanOccupation}`,
      `• Layanan: ${selectedService}`,
      `• Hari & Tanggal: ${formattedDate}`,
      `• Jam Rencana: Pukul ${cleanTime} WIB`,
      `• Pilihan Terapis / Dokter: ${practitioner}`,
      `• Keluhan Utama: ${cleanComplaint}`,
      `• Riwayat Medis / Alergi / Infeksius: ${cleanNotes}`,
      '',
      'Apakah untuk jadwal, layanan kunjungan rumah, serta terapis/dokter tersebut saat ini masih tersedia? Mohon konfirmasi ketersediaannya beserta informasi langkah pemesanan selanjutnya. Terima kasih.',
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
  const ageFieldId = `${baseId}-age`;
  const addressFieldId = `${baseId}-full-address`;
  const occupationFieldId = `${baseId}-occupation`;
  const serviceFieldId = `${baseId}-service`;
  const dateFieldId = `${baseId}-date`;
  const timeFieldId = `${baseId}-time`;
  const timeHelpId = `${baseId}-time-help`;
  const complaintFieldId = `${baseId}-chief-complaint`;
  const notesFieldId = `${baseId}-medical-history`;
  const notesHelpId = `${baseId}-medical-history-help`;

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
                Lengkapi data kunjungan rumah berikut untuk konfirmasi jadwal otomatis via WhatsApp.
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
          className="p-6 sm:p-8 space-y-5"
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

          {/* Umur Pasien */}
          <div className="space-y-1.5">
            <label
              htmlFor={ageFieldId}
              className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-wider"
            >
              <User className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
              <span>
                Umur Pasien <span aria-hidden="true" className="text-rose-500">*</span>
              </span>
            </label>
            <input
              type="text"
              id={ageFieldId}
              name="patient_age"
              inputMode="numeric"
              enterKeyHint="next"
              maxLength={30}
              required
              placeholder="Masukkan umur pasien (contoh: 45 Tahun)"
              value={age}
              onChange={handleAgeInputChange}
              onBlur={handleAgeBlur}
              className="w-full px-3.5 py-2.5 min-h-[48px] text-base text-slate-800 font-medium bg-slate-50 rounded-xl border border-slate-300 focus:border-[#34b086]"
            />
          </div>

          {/* Pilihan Gender (di bawah Umur) */}
          <fieldset className="space-y-1.5 border-0 p-0 m-0">
            <legend className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              <Users className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
              <span>
                Jenis Kelamin / Gender <span aria-hidden="true" className="text-rose-500">*</span>
              </span>
            </legend>
            <div className="grid grid-cols-2 gap-3">
              {GENDER_OPTIONS.map((opt) => {
                const genderId = `${baseId}-gender-${opt}`;
                const isSelected = gender === opt;
                return (
                  <div
                    key={opt}
                    className={`flex items-center gap-2.5 px-3.5 py-3 min-h-[48px] rounded-xl border transition-colors ${
                      isSelected
                        ? 'bg-emerald-50/60 border-[#43c39b]'
                        : 'bg-slate-50/70 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="radio"
                      id={genderId}
                      name="gender"
                      value={opt}
                      checked={isSelected}
                      onChange={() => setGender(opt)}
                      className="w-4 h-4 accent-[#34b086] shrink-0 cursor-pointer"
                    />
                    <label
                      htmlFor={genderId}
                      className="flex-1 text-sm font-bold text-slate-800 cursor-pointer"
                    >
                      {opt}
                    </label>
                  </div>
                );
              })}
            </div>
          </fieldset>

          {/* Alamat Lengkap (di bawah Gender) */}
          <div className="space-y-1.5">
            <label
              htmlFor={addressFieldId}
              className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-wider"
            >
              <MapPin className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
              <span>
                Alamat Lengkap <span aria-hidden="true" className="text-rose-500">*</span>
              </span>
            </label>
            <textarea
              id={addressFieldId}
              name="full_address"
              rows={2}
              autoComplete="street-address"
              maxLength={300}
              required
              value={fullAddress}
              onChange={(e) => setFullAddress(e.target.value)}
              placeholder="Contoh: Jl. Dharmawangsa No. 14, Kel. Airlangga, Kec. Gubeng, Surabaya"
              className="w-full px-3.5 py-2.5 text-base text-slate-800 bg-slate-50 rounded-xl border border-slate-300 focus:border-[#34b086] resize-y"
            />
          </div>

          {/* Pekerjaan (di bawah Alamat Lengkap) */}
          <div className="space-y-1.5">
            <label
              htmlFor={occupationFieldId}
              className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-wider"
            >
              <Briefcase className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
              <span>
                Pekerjaan <span aria-hidden="true" className="text-rose-500">*</span>
              </span>
            </label>
            <input
              type="text"
              id={occupationFieldId}
              name="occupation"
              autoComplete="organization-title"
              enterKeyHint="next"
              maxLength={100}
              required
              value={occupation}
              onChange={(e) => setOccupation(e.target.value)}
              placeholder="Contoh: Karyawan Swasta, Wiraswasta, Ibu Rumah Tangga, Pelajar/Atlet"
              className="w-full px-3.5 py-2.5 min-h-[48px] text-base text-slate-800 font-medium bg-slate-50 rounded-xl border border-slate-300 focus:border-[#34b086]"
            />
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

          {/* Pilihan Hari/Kalender & Jam (Format 24-Jam 08:00 – 22:00) */}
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

          {/* Pilihan Terapis atau Dokter (3 Opsi -> Radio Group) */}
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

          {/* Keluhan Utama (sebelum Riwayat Medis / Alergi) */}
          <div className="space-y-1.5">
            <label
              htmlFor={complaintFieldId}
              className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-wider"
            >
              <Activity className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
              <span>
                Keluhan Utama <span aria-hidden="true" className="text-rose-500">*</span>
              </span>
            </label>
            <textarea
              id={complaintFieldId}
              name="chief_complaint"
              rows={2}
              required
              value={chiefComplaint}
              onChange={(e) => setChiefComplaint(e.target.value)}
              placeholder="Contoh: Nyeri pinggang bawah menjalar ke paha kanan sejak 2 minggu lalu saat membungkuk..."
              className="w-full px-3.5 py-2.5 text-base text-slate-800 bg-slate-50 rounded-xl border border-slate-300 focus:border-[#34b086] resize-y"
            />
          </div>

          {/* Riwayat Penyakit / Alergi / Infeksius */}
          <div className="space-y-1.5">
            <label
              htmlFor={notesFieldId}
              className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-wider"
            >
              <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0" aria-hidden="true" />
              <span>Riwayat Medis, Alergi &amp; Penyakit Infeksius (Opsional)</span>
            </label>
            <span id={notesHelpId} className="block text-[11px] text-slate-500 leading-relaxed">
              Cantumkan riwayat penyakit penyerta (terkait keluhan maupun tidak), alergi, atau
              kondisi infeksius (seperti TB, HIV, Hepatitis, dll.).
            </span>
            <textarea
              id={notesFieldId}
              name="medical_history"
              rows={2}
              aria-describedby={notesHelpId}
              value={allergyNotes}
              onChange={(e) => setAllergyNotes(e.target.value)}
              placeholder="Contoh: Tidak ada / Riwayat hipertensi, diabetes, TB dalam pengobatan, alergi plester kinesio, atau pasca pasang pen..."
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
