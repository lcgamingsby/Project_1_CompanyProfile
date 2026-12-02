import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Award,
  Briefcase,
  Check,
  ExternalLink,
  GraduationCap,
  ImagePlus,
  Plus,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  buildAvatarFallbackDataUrl,
  slugifyTherapistName,
} from '../lib/therapistPortalApi';

function compressPortraitFile(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Pilih file gambar (JPG, PNG, atau WebP).'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file foto.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak dapat diproses.'));
      img.onload = () => {
        const maxDim = 420;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const scale = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * scale);
          height = Math.round(height * scale);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        let dataUrl = canvas.toDataURL('image/webp', 0.82);
        if (!dataUrl.startsWith('data:image/webp')) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function TherapistCvEditor({
  therapistId,
  cvForm,
  setCvForm,
  savingCv,
  hasSavedCvInDb,
  onSubmitCv,
  onError,
}) {
  const fileInputRef = useRef(null);
  const [processingImage, setProcessingImage] = useState(false);

  const previewSlug = slugifyTherapistName(cvForm.displayName, therapistId);
  const previewAvatar =
    cvForm.imageUrl || buildAvatarFallbackDataUrl(cvForm.displayName || 'Fisioterapis');

  const isLiveReady =
    cvForm.isPublished &&
    String(cvForm.displayName || '').trim().length >= 2 &&
    String(cvForm.strNumber || '').trim().length >= 3;

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProcessingImage(true);
    try {
      const compressed = await compressPortraitFile(file);
      setCvForm((prev) => ({ ...prev, imageUrl: compressed }));
    } catch (err) {
      if (onError) onError(err.message || 'Gagal memproses foto profil.');
    } finally {
      setProcessingImage(false);
      e.target.value = '';
    }
  };

  // Dynamic Array Helpers
  const updateEducation = (idx, field, val) => {
    setCvForm((prev) => ({
      ...prev,
      education: prev.education.map((item, i) => (i === idx ? { ...item, [field]: val } : item)),
    }));
  };

  const addEducation = () => {
    setCvForm((prev) => ({
      ...prev,
      education: [...prev.education, { period: '', degree: '', institution: '' }],
    }));
  };

  const removeEducation = (idx) => {
    setCvForm((prev) => ({
      ...prev,
      education:
        prev.education.length > 1
          ? prev.education.filter((_, i) => i !== idx)
          : [{ period: '', degree: '', institution: '' }],
    }));
  };

  const updateCareer = (idx, field, val) => {
    setCvForm((prev) => ({
      ...prev,
      career: prev.career.map((item, i) => (i === idx ? { ...item, [field]: val } : item)),
    }));
  };

  const addCareer = () => {
    setCvForm((prev) => ({
      ...prev,
      career: [...prev.career, { period: '', position: '', institution: '', detail: '' }],
    }));
  };

  const removeCareer = (idx) => {
    setCvForm((prev) => ({
      ...prev,
      career:
        prev.career.length > 1
          ? prev.career.filter((_, i) => i !== idx)
          : [{ period: '', position: '', institution: '', detail: '' }],
    }));
  };

  const updateStringItem = (key, idx, val) => {
    setCvForm((prev) => ({
      ...prev,
      [key]: prev[key].map((item, i) => (i === idx ? val : item)),
    }));
  };

  const addStringItem = (key) => {
    setCvForm((prev) => ({
      ...prev,
      [key]: [...prev[key], ''],
    }));
  };

  const removeStringItem = (key, idx) => {
    setCvForm((prev) => ({
      ...prev,
      [key]: prev[key].length > 1 ? prev[key].filter((_, i) => i !== idx) : [''],
    }));
  };

  return (
    <form
      onSubmit={onSubmitCv}
      className="bg-white/95 border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-sm space-y-8"
    >
      {/* Header Status 1 Akun = 1 CV */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-bold text-teal-800">
              1 Akun Mitra = 1 CV Publik Resmi
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                isLiveReady && hasSavedCvInDb
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200'
              }`}
            >
              {isLiveReady && hasSavedCvInDb
                ? 'Aktif Tampil di Beranda & Booking'
                : 'Simpan CV & Nomor STR agar Tampil di Beranda'}
            </span>
          </div>
          <h2 className="text-xl font-extrabold text-slate-800 pt-1">
            Kelola Profil Kartu &amp; Halaman Detail CV Anda
          </h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            Begitu Nama Lengkap, Nomor STR, dan CV disimpan, kartu profil serta halaman detail CV
            Anda otomatis muncul di Beranda dan pilihan terapis pemesanan pasien. Jam praktik diambil
            otomatis dari tab <strong>Jam Praktik &amp; Status</strong>.
          </p>
        </div>

        {(hasSavedCvInDb || /tsaniodi/i.test(cvForm.displayName)) && (
          <Link
            to={`/terapis/${previewSlug}`}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-200 text-xs font-bold text-slate-700 shrink-0 transition-colors"
          >
            <span>Lihat Halaman CV Publik</span>
            <ExternalLink className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
          </Link>
        )}
      </div>

      {/* SECTION 1: FOTO PORTRAIT & IDENTITAS KARTU BERANDA */}
      <div className="space-y-5">
        <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-700">
          1. Identitas Utama, Foto Portrait &amp; Lisensi STR
        </h3>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 p-4 rounded-2xl bg-slate-50/90 border border-slate-200/80">
          <img
            src={previewAvatar}
            alt="Preview foto profil terapis"
            width="96"
            height="96"
            className="w-24 h-24 rounded-2xl object-cover object-top bg-white border-2 border-emerald-200 shadow-xs shrink-0"
          />

          <div className="space-y-2 flex-1 min-w-0">
            <p className="text-xs font-bold text-slate-800">Foto Portrait Kartu &amp; CV</p>
            <p className="text-xs text-slate-500">
              Unggah foto formal/klinis dari perangkat Anda (otomatis dikompresi agar cepat dimuat).
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handlePhotoUpload}
                className="sr-only"
                id="cv-portrait-upload"
              />
              <button
                type="button"
                disabled={processingImage}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white hover:bg-emerald-50 border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
              >
                <ImagePlus className="w-4 h-4 text-[#34b086]" aria-hidden="true" />
                <span>{processingImage ? 'Memproses Foto...' : 'Unggah Foto Baru'}</span>
              </button>

              {cvForm.imageUrl && !cvForm.imageUrl.startsWith('/potrait_odi') && (
                <button
                  type="button"
                  onClick={() => setCvForm((p) => ({ ...p, imageUrl: '' }))}
                  className="px-3 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 cursor-pointer"
                >
                  Reset Foto
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="cv-name" className="block text-xs font-bold text-slate-700">
              Nama Lengkap Beserta Gelar *
            </label>
            <input
              id="cv-name"
              type="text"
              required
              maxLength={140}
              value={cvForm.displayName}
              onChange={(e) => setCvForm((p) => ({ ...p, displayName: e.target.value }))}
              placeholder="Contoh: Ftr. Nama Lengkap, S.Ft."
              className="w-full px-3.5 py-2.5 min-h-[46px] text-sm rounded-xl bg-slate-50 border border-slate-300 focus:border-[#34b086]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="cv-str" className="block text-xs font-bold text-slate-700">
              Nomor Lisensi STR Resmi *
            </label>
            <input
              id="cv-str"
              type="text"
              required
              maxLength={60}
              value={cvForm.strNumber}
              onChange={(e) => setCvForm((p) => ({ ...p, strNumber: e.target.value }))}
              placeholder="Contoh: STR-3511601422108841"
              className="w-full px-3.5 py-2.5 min-h-[46px] text-sm font-mono rounded-xl bg-slate-50 border border-slate-300 focus:border-[#34b086]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="cv-role" className="block text-xs font-bold text-slate-700">
              Jabatan / Peran Profesional di Header CV *
            </label>
            <input
              id="cv-role"
              type="text"
              required
              maxLength={140}
              value={cvForm.role}
              onChange={(e) => setCvForm((p) => ({ ...p, role: e.target.value }))}
              placeholder="Contoh: Fisioterapis Profesional — Muskuloskeletal & Neurologis"
              className="w-full px-3.5 py-2.5 min-h-[46px] text-sm rounded-xl bg-slate-50 border border-slate-300 focus:border-[#34b086]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="cv-spec" className="block text-xs font-bold text-slate-700">
              Label Spesialisasi Kartu Beranda *
            </label>
            <input
              id="cv-spec"
              type="text"
              required
              maxLength={160}
              value={cvForm.specialtyLabel}
              onChange={(e) => setCvForm((p) => ({ ...p, specialtyLabel: e.target.value }))}
              placeholder="Contoh: Cedera Olahraga, Saraf & Manajemen Nyeri"
              className="w-full px-3.5 py-2.5 min-h-[46px] text-sm rounded-xl bg-slate-50 border border-slate-300 focus:border-[#34b086]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="cv-gender" className="block text-xs font-bold text-slate-700">
              Jenis Kelamin
            </label>
            <select
              id="cv-gender"
              value={cvForm.gender}
              onChange={(e) => setCvForm((p) => ({ ...p, gender: e.target.value }))}
              className="w-full px-3.5 py-2.5 min-h-[46px] text-sm rounded-xl bg-slate-50 border border-slate-300 focus:border-[#34b086]"
            >
              <option value="Laki-laki">Laki-laki</option>
              <option value="Perempuan">Perempuan</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="cv-exp" className="block text-xs font-bold text-slate-700">
              Pengalaman (Tahun) *
            </label>
            <input
              id="cv-exp"
              type="number"
              min={0}
              max={60}
              required
              value={cvForm.experienceYears}
              onChange={(e) => setCvForm((p) => ({ ...p, experienceYears: e.target.value }))}
              className="w-full px-3.5 py-2.5 min-h-[46px] text-sm font-mono rounded-xl bg-slate-50 border border-slate-300 focus:border-[#34b086]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="cv-price" className="block text-xs font-bold text-slate-700">
              Estimasi Tarif / Sesi (Rp) *
            </label>
            <input
              id="cv-price"
              type="number"
              min={50000}
              max={5000000}
              step={5000}
              required
              value={cvForm.price}
              onChange={(e) => setCvForm((p) => ({ ...p, price: e.target.value }))}
              className="w-full px-3.5 py-2.5 min-h-[46px] text-sm font-mono rounded-xl bg-slate-50 border border-slate-300 focus:border-[#34b086]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="cv-loc" className="block text-xs font-bold text-slate-700">
              Area Praktik Utama *
            </label>
            <input
              id="cv-loc"
              type="text"
              required
              maxLength={140}
              value={cvForm.location}
              onChange={(e) => setCvForm((p) => ({ ...p, location: e.target.value }))}
              placeholder="Surabaya (Homecare)"
              className="w-full px-3.5 py-2.5 min-h-[46px] text-sm rounded-xl bg-slate-50 border border-slate-300 focus:border-[#34b086]"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="cv-summary" className="block text-xs font-bold text-slate-700">
            Ringkasan Profil Profesional *
          </label>
          <textarea
            id="cv-summary"
            rows={3}
            required
            maxLength={1200}
            value={cvForm.summary}
            onChange={(e) => setCvForm((p) => ({ ...p, summary: e.target.value }))}
            placeholder="Jelaskan profil klinis, pendekatan terapi, serta keahlian utama Anda..."
            className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-slate-50 border border-slate-300 focus:border-[#34b086]"
          />
        </div>
      </div>

      {/* SECTION 2: RIWAYAT PENDIDIKAN */}
      <div className="space-y-4 pt-4 border-t border-slate-100">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-emerald-50 text-[#34b086]">
              <GraduationCap className="w-4 h-4" aria-hidden="true" />
            </span>
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-700">
              2. Riwayat Pendidikan *
            </h3>
          </div>
          <button
            type="button"
            onClick={addEducation}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-teal-800 text-xs font-bold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Tambah Pendidikan</span>
          </button>
        </div>

        <div className="space-y-3">
          {cvForm.education.map((edu, idx) => (
            <div
              key={idx}
              className="p-4 rounded-2xl bg-slate-50/90 border border-slate-200/80 grid grid-cols-1 sm:grid-cols-12 gap-3 items-start"
            >
              <div className="sm:col-span-3 space-y-1">
                <label className="block text-[11px] font-bold text-slate-600">Periode Tahun</label>
                <input
                  type="text"
                  maxLength={50}
                  value={edu.period}
                  onChange={(e) => updateEducation(idx, 'period', e.target.value)}
                  placeholder="2020 – 2024"
                  className="w-full px-3 py-2 text-xs font-mono rounded-xl bg-white border border-slate-300"
                />
              </div>

              <div className="sm:col-span-4 space-y-1">
                <label className="block text-[11px] font-bold text-slate-600">
                  Jenjang / Program Studi
                </label>
                <input
                  type="text"
                  maxLength={160}
                  value={edu.degree}
                  onChange={(e) => updateEducation(idx, 'degree', e.target.value)}
                  placeholder="Profesi Fisioterapi"
                  className="w-full px-3 py-2 text-xs rounded-xl bg-white border border-slate-300"
                />
              </div>

              <div className="sm:col-span-4 space-y-1">
                <label className="block text-[11px] font-bold text-slate-600">
                  Universitas / Institusi
                </label>
                <input
                  type="text"
                  maxLength={180}
                  value={edu.institution}
                  onChange={(e) => updateEducation(idx, 'institution', e.target.value)}
                  placeholder="Poltekkes Kemenkes Surakarta"
                  className="w-full px-3 py-2 text-xs rounded-xl bg-white border border-slate-300"
                />
              </div>

              <div className="sm:col-span-1 flex sm:justify-end sm:pt-5">
                <button
                  type="button"
                  onClick={() => removeEducation(idx)}
                  aria-label="Hapus baris pendidikan"
                  className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* SECTION 3: PENGALAMAN PRAKTIK KLINIS */}
      <div className="space-y-4 pt-4 border-t border-slate-100">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-emerald-50 text-[#34b086]">
              <Briefcase className="w-4 h-4" aria-hidden="true" />
            </span>
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-700">
              3. Pengalaman Praktik Klinis
            </h3>
          </div>
          <button
            type="button"
            onClick={addCareer}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-teal-800 text-xs font-bold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Tambah Pengalaman</span>
          </button>
        </div>

        <div className="space-y-3">
          {cvForm.career.map((job, idx) => (
            <div
              key={idx}
              className="p-4 rounded-2xl bg-slate-50/90 border border-slate-200/80 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
                <div className="sm:col-span-3 space-y-1">
                  <label className="block text-[11px] font-bold text-slate-600">Periode</label>
                  <input
                    type="text"
                    maxLength={50}
                    value={job.period}
                    onChange={(e) => updateCareer(idx, 'period', e.target.value)}
                    placeholder="2023 – Sekarang"
                    className="w-full px-3 py-2 text-xs font-mono rounded-xl bg-white border border-slate-300"
                  />
                </div>

                <div className="sm:col-span-4 space-y-1">
                  <label className="block text-[11px] font-bold text-slate-600">
                    Posisi / Peran
                  </label>
                  <input
                    type="text"
                    maxLength={140}
                    value={job.position}
                    onChange={(e) => updateCareer(idx, 'position', e.target.value)}
                    placeholder="Fisioterapis / Magang Fisioterapi"
                    className="w-full px-3 py-2 text-xs rounded-xl bg-white border border-slate-300"
                  />
                </div>

                <div className="sm:col-span-4 space-y-1">
                  <label className="block text-[11px] font-bold text-slate-600">
                    Rumah Sakit / Klinik / Instansi
                  </label>
                  <input
                    type="text"
                    maxLength={180}
                    value={job.institution}
                    onChange={(e) => updateCareer(idx, 'institution', e.target.value)}
                    placeholder="Kinetra Physiotherapy Surabaya"
                    className="w-full px-3 py-2 text-xs rounded-xl bg-white border border-slate-300"
                  />
                </div>

                <div className="sm:col-span-1 flex sm:justify-end sm:pt-5">
                  <button
                    type="button"
                    onClick={() => removeCareer(idx)}
                    aria-label="Hapus baris pengalaman"
                    className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-slate-600">
                  Keterangan Pencapaian / Kompetensi Klinis
                </label>
                <textarea
                  rows={2}
                  maxLength={1200}
                  value={job.detail}
                  onChange={(e) => updateCareer(idx, 'detail', e.target.value)}
                  placeholder="Jelaskan kasus klinis atau tanggung jawab utama..."
                  className="w-full px-3 py-2 text-xs rounded-xl bg-white border border-slate-300"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* SECTION 4 & 5: SERTIFIKASI & FOKUS PENANGANAN */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-4 border-t border-slate-100">
        {/* Sertifikasi */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-emerald-50 text-[#34b086]">
                <Award className="w-4 h-4" aria-hidden="true" />
              </span>
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-700">
                4. Sertifikasi &amp; Pelatihan
              </h3>
            </div>
            <button
              type="button"
              onClick={() => addStringItem('certifications')}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-teal-800 text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Tambah</span>
            </button>
          </div>

          <div className="space-y-2.5">
            {cvForm.certifications.map((cert, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <Check strokeWidth={2.75} className="w-4 h-4 text-[#34b086] shrink-0" aria-hidden="true" />
                <input
                  type="text"
                  maxLength={260}
                  value={cert}
                  onChange={(e) => updateStringItem('certifications', idx, e.target.value)}
                  placeholder="Contoh: Certified Dry Needling Practitioner (2026)"
                  className="flex-1 px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-300"
                />
                <button
                  type="button"
                  onClick={() => removeStringItem('certifications', idx)}
                  aria-label="Hapus sertifikasi"
                  className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Fokus Penanganan */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-emerald-50 text-[#34b086]">
                <Activity className="w-4 h-4" aria-hidden="true" />
              </span>
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-700">
                5. Fokus Penanganan Klinis
              </h3>
            </div>
            <button
              type="button"
              onClick={() => addStringItem('clinicalFocus')}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-teal-800 text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Tambah</span>
            </button>
          </div>

          <div className="space-y-2.5">
            {cvForm.clinicalFocus.map((foc, idx) => (
              <div key={idx} className="flex items-start gap-2">
                <Check
                  strokeWidth={2.75}
                  className="w-4 h-4 text-[#34b086] shrink-0 mt-2.5"
                  aria-hidden="true"
                />
                <textarea
                  rows={2}
                  maxLength={360}
                  value={foc}
                  onChange={(e) => updateStringItem('clinicalFocus', idx, e.target.value)}
                  placeholder="Contoh: Manajemen Nyeri: Asesmen dan intervensi fisioterapi..."
                  className="flex-1 px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-300"
                />
                <button
                  type="button"
                  onClick={() => removeStringItem('clinicalFocus', idx)}
                  aria-label="Hapus fokus penanganan"
                  className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer mt-1"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* PUBLISH SWITCH & SUBMIT */}
      <div className="pt-5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <label
          htmlFor="cv-publish-toggle"
          className="brand-check-label inline-flex items-center gap-2.5 text-xs sm:text-sm font-bold text-slate-700 cursor-pointer"
        >
          <input
            id="cv-publish-toggle"
            type="checkbox"
            checked={cvForm.isPublished}
            onChange={(e) => setCvForm((p) => ({ ...p, isPublished: e.target.checked }))}
            className="brand-check-fallback w-4 h-4 cursor-pointer"
          />
          <span>
            Tampilkan Kartu Profil &amp; CV Saya Secara Otomatis di Beranda dan Form Booking
          </span>
        </label>

        <button
          type="submit"
          disabled={savingCv}
          className="px-6 py-3 min-h-[48px] rounded-xl bg-gradient-to-r from-[#5eb5d7] via-[#43c39b] to-[#34b086] hover:opacity-95 disabled:opacity-60 text-white text-xs sm:text-sm font-bold shadow-md flex items-center justify-center gap-2 cursor-pointer shrink-0"
        >
          <ShieldCheck className="w-4 h-4" aria-hidden="true" />
          <span>{savingCv ? 'Menyimpan CV...' : 'Simpan & Publikasikan CV Saya'}</span>
        </button>
      </div>
    </form>
  );
}
