import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react';
import { SERVICES } from '../data/siteData';
import {
  MORSE_FALL_RISK_ITEMS,
  calculateFallRiskSummary,
  createEmptySoapDetail,
} from '../lib/soapFormSchema';
import { BodyChartDiagram } from './BodyChartDiagram';

const FORM_SECTION_KEYS = [
  'identitas',
  'anamnesis',
  'vitalSign',
  'bodyChartFisik',
  'pemeriksaanNyeri',
  'penunjang',
  'kognitifPsikologi',
  'pemeriksaanKhususLain',
  'risikoJatuh',
  'icf',
  'diagnosaFisioterapi',
  'rencanaIntervensi',
  'pelaksanaanIntervensi',
  'evaluasiIntervensi',
  'edukasiLatihanMandiri',
];

function SectionCollapseButton({ expanded, onClick, label }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={expanded}
      aria-label={`${expanded ? 'Tutup' : 'Buka'} bagian ${label}`}
      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-emerald-50 border border-slate-200 text-[11px] font-bold text-slate-600 hover:text-teal-800 transition-colors cursor-pointer shrink-0"
    >
      {expanded ? (
        <ChevronUp className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
      ) : (
        <ChevronDown className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
      )}
      <span>{expanded ? 'Tutup' : 'Buka'}</span>
    </button>
  );
}

export function SoapClinicalForm({
  soapForm,
  setSoapForm,
  editingSoapId,
  savingSoap,
  onSubmit,
  onCancel,
  patients = [],
  medicalRecords = [],
  therapists = [],
  showTherapistSelector = false,
}) {
  const d = createEmptySoapDetail(soapForm.soapDetail || {});
  const fallRisk = calculateFallRiskSummary(d.risikoJatuh);
  const [openSections, setOpenSections] = useState(() =>
    Object.fromEntries(FORM_SECTION_KEYS.map((key) => [key, true]))
  );

  const isSectionOpen = (key) => openSections[key] !== false;
  const toggleSection = (key) => {
    setOpenSections((prev) => ({
      ...prev,
      [key]: prev[key] === false,
    }));
  };
  const allSectionsOpen = FORM_SECTION_KEYS.every((key) => isSectionOpen(key));
  const toggleAllSections = () => {
    const nextState = !allSectionsOpen;
    setOpenSections(Object.fromEntries(FORM_SECTION_KEYS.map((key) => [key, nextState])));
  };

  const updateDetail = (section, patch) => {
    setSoapForm((prev) => {
      const current = createEmptySoapDetail(prev.soapDetail || {});
      return {
        ...prev,
        soapDetail: {
          ...current,
          [section]:
            typeof patch === 'function'
              ? patch(current[section])
              : { ...current[section], ...patch },
        },
      };
    });
  };

  const updateRootDetail = (field, val) => {
    setSoapForm((prev) => {
      const current = createEmptySoapDetail(prev.soapDetail || {});
      return {
        ...prev,
        soapDetail: {
          ...current,
          [field]: val,
        },
      };
    });
  };

  return (
    <form
      onSubmit={onSubmit}
      className="p-4 sm:p-6 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
        <h3 className="text-sm sm:text-base font-extrabold text-slate-800">
          {editingSoapId
            ? 'Edit Dokumen Rekam Medis Fisioterapi'
            : 'Formulir Pemeriksaan & Dokumentasi Rekam Medis Fisioterapi'}
        </h3>
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-[11px] font-semibold text-slate-500">
            Sesuai Standar Asesmen Klinis Fisioterapi
          </span>
          <button
            type="button"
            onClick={toggleAllSections}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-emerald-50 border border-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
          >
            {allSectionsOpen ? (
              <ChevronUp className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
            )}
            <span>{allSectionsOpen ? 'Tutup Semua Bagian' : 'Buka Semua Bagian'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {showTherapistSelector && (
          <div className="space-y-1">
            <label htmlFor="csoap-therapist" className="block text-xs font-bold text-slate-700">
              Terapis Pemeriksa *
            </label>
            <select
              id="csoap-therapist"
              required
              value={soapForm.therapistId || therapists[0]?.id || ''}
              onChange={(e) => setSoapForm((p) => ({ ...p, therapistId: e.target.value }))}
              className="w-full px-3 py-2.5 min-h-[42px] text-sm rounded-xl bg-white border border-slate-300"
            >
              {therapists.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.full_name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className={`space-y-1 ${showTherapistSelector ? 'sm:col-span-2' : 'sm:col-span-2'}`}>
          <label htmlFor="csoap-patient" className="block text-xs font-bold text-slate-700">
            Nama Pasien *
          </label>
          <div className="flex flex-col sm:flex-row gap-2 min-w-0">
            <input
              id="csoap-patient"
              type="text"
              required
              maxLength={120}
              value={soapForm.patientName}
              onChange={(e) => {
                const val = e.target.value;
                setSoapForm((p) => {
                  const cur = createEmptySoapDetail(p.soapDetail || {});
                  return {
                    ...p,
                    patientName: val,
                    soapDetail: {
                      ...cur,
                      identitas: { ...cur.identitas, nama: val },
                    },
                  };
                });
              }}
              placeholder="Ketik nama pasien atau pilih dari daftar..."
              className="w-full min-w-0 sm:flex-1 px-3 py-2.5 min-h-[42px] text-sm rounded-xl bg-white border border-slate-300"
            />
            {patients.length > 0 && (
              <select
                aria-label="Pilih dari daftar pasien"
                value={soapForm.patientId}
                onChange={(e) => {
                  const chosen = patients.find((pt) => pt.id === e.target.value);
                  if (chosen) {
                    const prevCount = medicalRecords.filter(
                      (r) =>
                        String(r.patient_name || '').trim().toLowerCase() ===
                        String(chosen.full_name || '').trim().toLowerCase()
                    ).length;
                    setSoapForm((p) => {
                      const cur = createEmptySoapDetail(p.soapDetail || {});
                      return {
                        ...p,
                        patientId: chosen.id,
                        patientName: chosen.full_name,
                        therapistId: showTherapistSelector
                          ? chosen.therapist_id || p.therapistId
                          : p.therapistId,
                        serviceName: chosen.service_name || p.serviceName,
                        sessionNumber: p.bookingId ? p.sessionNumber : prevCount + 1,
                        soapDetail: {
                          ...cur,
                          identitas: {
                            ...cur.identitas,
                            nama: chosen.full_name || cur.identitas.nama,
                            tanggalLahir: chosen.birth_date || cur.identitas.tanggalLahir,
                            umur: chosen.age || cur.identitas.umur,
                            jenisKelamin: chosen.gender === 'Perempuan' ? 'P' : 'L',
                            alamat: chosen.address || cur.identitas.alamat,
                            pekerjaan: chosen.occupation || cur.identitas.pekerjaan,
                          },
                          anamnesis: {
                            ...cur.anamnesis,
                            keluhanUtama:
                              cur.anamnesis.keluhanUtama ||
                              (chosen.chief_complaint && chosen.chief_complaint !== '-'
                                ? chosen.chief_complaint
                                : ''),
                          },
                        },
                      };
                    });
                  } else {
                    setSoapForm((p) => ({ ...p, patientId: '' }));
                  }
                }}
                className="w-full sm:w-40 min-w-0 shrink-0 px-2.5 py-2.5 min-h-[42px] text-xs rounded-xl bg-white border border-slate-300"
              >
                <option value="">Pilih Pasien...</option>
                {patients.map((pt) => (
                  <option key={pt.id} value={pt.id}>
                    {pt.full_name}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        <div className="space-y-1">
          <label htmlFor="csoap-date" className="block text-xs font-bold text-slate-700">
            Tanggal Sesi *
          </label>
          <input
            id="csoap-date"
            type="date"
            required
            value={soapForm.sessionDate}
            onChange={(e) => setSoapForm((p) => ({ ...p, sessionDate: e.target.value }))}
            className="w-full px-3 py-2.5 min-h-[42px] text-sm rounded-xl bg-white border border-slate-300"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="csoap-num" className="block text-xs font-bold text-slate-700">
            Sesi Ke- <span className="text-[11px] font-normal text-slate-500">(0 jika Sekali Datang)</span>
          </label>
          <input
            id="csoap-num"
            type="number"
            required
            min={0}
            max={500}
            value={soapForm.sessionNumber}
            onChange={(e) => setSoapForm((p) => ({ ...p, sessionNumber: e.target.value }))}
            className="w-full px-3 py-2.5 min-h-[42px] text-sm font-mono rounded-xl bg-white border border-slate-300"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="csoap-srv" className="block text-xs font-bold text-slate-700">
            Kategori Layanan *
          </label>
          <select
            id="csoap-srv"
            required
            value={soapForm.serviceName}
            onChange={(e) => setSoapForm((p) => ({ ...p, serviceName: e.target.value }))}
            className="w-full px-3 py-2.5 min-h-[42px] text-sm rounded-xl bg-white border border-slate-300"
          >
            {SERVICES.map((s) => (
              <option key={s.id} value={s.name}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-3">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-1.5">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-teal-800">
                IDENTITAS
              </h4>
              <SectionCollapseButton
                expanded={isSectionOpen('identitas')}
                onClick={() => toggleSection('identitas')}
                label="Identitas"
              />
            </div>
            {isSectionOpen('identitas') && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Nama *</label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={d.identitas.nama || soapForm.patientName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSoapForm((p) => {
                      const cur = createEmptySoapDetail(p.soapDetail || {});
                      return {
                        ...p,
                        patientName: val,
                        soapDetail: { ...cur, identitas: { ...cur.identitas, nama: val } },
                      };
                    });
                  }}
                  className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">No. RM *</label>
                <input
                  type="text"
                  required
                  maxLength={60}
                  value={d.identitas.noRm}
                  onChange={(e) => updateDetail('identitas', { noRm: e.target.value })}
                  placeholder="Contoh: RM-2026-001"
                  className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs font-mono"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Tanggal Lahir *</label>
                <input
                  type="date"
                  required
                  value={d.identitas.tanggalLahir}
                  onChange={(e) => updateDetail('identitas', { tanggalLahir: e.target.value })}
                  className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Umur &amp; Jenis Kelamin (L/P) *</label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    required
                    maxLength={30}
                    value={d.identitas.umur}
                    onChange={(e) => updateDetail('identitas', { umur: e.target.value })}
                    placeholder="Umur"
                    className="flex-1 px-2.5 py-2 rounded-lg border border-slate-300 text-xs"
                  />
                  <select
                    aria-label="Jenis Kelamin L/P"
                    value={d.identitas.jenisKelamin}
                    onChange={(e) => updateDetail('identitas', { jenisKelamin: e.target.value })}
                    className="w-16 px-2 py-2 rounded-lg border border-slate-300 text-xs font-bold"
                  >
                    <option value="L">L</option>
                    <option value="P">P</option>
                  </select>
                </div>
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Alamat *</label>
                <input
                  type="text"
                  required
                  maxLength={250}
                  value={d.identitas.alamat}
                  onChange={(e) => updateDetail('identitas', { alamat: e.target.value })}
                  className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Pekerjaan *</label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={d.identitas.pekerjaan}
                  onChange={(e) => updateDetail('identitas', { pekerjaan: e.target.value })}
                  className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs"
                />
              </div>
            </div>
            )}
          </div>

          <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-1.5">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-teal-800">
                ANAMNESIS
              </h4>
              <SectionCollapseButton
                expanded={isSectionOpen('anamnesis')}
                onClick={() => toggleSection('anamnesis')}
                label="Anamnesis"
              />
            </div>
            {isSectionOpen('anamnesis') && (
            <div className="space-y-2.5">
            {[
              ['keluhanUtama', '1. Keluhan utama *'],
              ['riwayatPenyakitSekarang', '2. Riwayat Penyakit Sekarang *'],
              ['riwayatPenyakitDahulu', '3. Riwayat Penyakit Dahulu *'],
              ['riwayatPenyakitKeluarga', '4. Riwayat Penyakit Keluarga *'],
              ['riwayatPenggunaanObat', '5. Riwayat Penggunaan Obat *'],
              ['riwayatAlergi', '6. Riwayat Alergi *'],
            ].map(([key, label]) => (
              <div key={key} className="space-y-1">
                <label className="font-bold text-slate-700 block">{label}</label>
                <textarea
                  rows={2}
                  required
                  maxLength={1000}
                  value={d.anamnesis[key]}
                  onChange={(e) => updateDetail('anamnesis', { [key]: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                />
              </div>
            ))}
            </div>
            )}
          </div>

          <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-1.5">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-teal-800">
                VITAL SIGN
              </h4>
              <SectionCollapseButton
                expanded={isSectionOpen('vitalSign')}
                onClick={() => toggleSection('vitalSign')}
                label="Vital Sign"
              />
            </div>
            {isSectionOpen('vitalSign') && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {[
                ['nadi', 'Nadi', 'x/menit'],
                ['tensi', 'Tensi', '120/80 mmHg'],
                ['beratBadan', 'Berat Badan', 'kg'],
                ['suhu', 'Suhu', '36.5 °C'],
                ['frekuensiNafas', 'Frekuensi Nafas', 'x/menit'],
                ['tinggiBadan', 'Tinggi Badan', 'cm'],
              ].map(([key, label, ph]) => (
                <div key={key} className="space-y-1">
                  <label className="font-bold text-slate-700 block">{label} *</label>
                  <input
                    type="text"
                    required
                    maxLength={60}
                    placeholder={ph}
                    value={d.vitalSign[key]}
                    onChange={(e) => updateDetail('vitalSign', { [key]: e.target.value })}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs"
                  />
                </div>
              ))}
            </div>
            )}
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-3 text-xs">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-1.5">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-teal-800">
              BODY CHART &amp; PEMERIKSAAN FISIK
            </h4>
            <SectionCollapseButton
              expanded={isSectionOpen('bodyChartFisik')}
              onClick={() => toggleSection('bodyChartFisik')}
              label="Body Chart & Pemeriksaan Fisik"
            />
          </div>

          {isSectionOpen('bodyChartFisik') && (
          <div className="space-y-3">

          <BodyChartDiagram
            value={d.bodyChart}
            onChange={(nextChart) => updateRootDetail('bodyChart', nextChart)}
            editable
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            {[
              ['inspeksiStatis', 'Inspeksi Statis *'],
              ['inspeksiDinamis', 'Inspeksi Dinamis *'],
              ['palpasi', 'Palpasi *'],
              ['perkusi', 'Perkusi *'],
              ['auskultasi', 'Auskultasi *'],
              ['kekuatanOtotMmt', 'Pemeriksaan Kekuatan Otot (MMT) *'],
              ['lingkupGerakSendi', 'Pemeriksaan Lingkup Gerak Sendi *'],
              ['antropometri', 'Antropometri *'],
            ].map(([key, label]) => (
              <div key={key} className="space-y-1">
                <label className="font-bold text-slate-700 block">{label}</label>
                <textarea
                  rows={2}
                  required
                  maxLength={800}
                  value={d.pemeriksaanFisik[key]}
                  onChange={(e) => updateDetail('pemeriksaanFisik', { [key]: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                />
              </div>
            ))}
          </div>
          </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2.5 text-xs">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-1.5">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-teal-800">
              PEMERIKSAAN NYERI (VAS/VDS/NPRS)
            </h4>
            <SectionCollapseButton
              expanded={isSectionOpen('pemeriksaanNyeri')}
              onClick={() => toggleSection('pemeriksaanNyeri')}
              label="Pemeriksaan Nyeri"
            />
          </div>
          {isSectionOpen('pemeriksaanNyeri') && (
          <div className="space-y-2.5">
          <div className="grid grid-cols-3 gap-2.5">
            <div className="space-y-1">
              <label className="font-bold text-slate-700 block">Nyeri Diam *</label>
              <input
                type="text"
                required
                maxLength={60}
                placeholder="0–10"
                value={d.pemeriksaanNyeri.nyeriDiam}
                onChange={(e) => updateDetail('pemeriksaanNyeri', { nyeriDiam: e.target.value })}
                className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="font-bold text-slate-700 block">Nyeri Tekan *</label>
              <input
                type="text"
                required
                maxLength={60}
                placeholder="0–10"
                value={d.pemeriksaanNyeri.nyeriTekan}
                onChange={(e) => updateDetail('pemeriksaanNyeri', { nyeriTekan: e.target.value })}
                className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="font-bold text-slate-700 block">Nyeri Gerak *</label>
              <input
                type="text"
                required
                maxLength={60}
                placeholder="0–10"
                value={d.pemeriksaanNyeri.nyeriGerak}
                onChange={(e) => updateDetail('pemeriksaanNyeri', { nyeriGerak: e.target.value })}
                className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs"
              />
            </div>
          </div>
          <div className="space-y-1">
            <label className="font-bold text-slate-700 block">Faktor Pemberat / Peringan *</label>
            <input
              type="text"
              required
              maxLength={250}
              value={d.pemeriksaanNyeri.faktorPemberatPeringan}
              onChange={(e) =>
                updateDetail('pemeriksaanNyeri', { faktorPemberatPeringan: e.target.value })
              }
              className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label className="font-bold text-slate-700 block">Deskripsi Nyeri *</label>
              <input
                type="text"
                required
                maxLength={250}
                value={d.pemeriksaanNyeri.deskripsiNyeri}
                onChange={(e) =>
                  updateDetail('pemeriksaanNyeri', { deskripsiNyeri: e.target.value })
                }
                className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="font-bold text-slate-700 block">Waktu / Onset Nyeri *</label>
              <input
                type="text"
                required
                maxLength={250}
                value={d.pemeriksaanNyeri.waktuOnsetNyeri}
                onChange={(e) =>
                  updateDetail('pemeriksaanNyeri', { waktuOnsetNyeri: e.target.value })
                }
                className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs"
              />
            </div>
          </div>
          </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-1.5">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-teal-800">
                HASIL PEMERIKSAAN PENUNJANG (Rontgen / MRI / EMG / CT-Scan / Lab) *
              </h4>
              <SectionCollapseButton
                expanded={isSectionOpen('penunjang')}
                onClick={() => toggleSection('penunjang')}
                label="Hasil Pemeriksaan Penunjang"
              />
            </div>
            {isSectionOpen('penunjang') && (
            <input
              type="text"
              required
              maxLength={400}
              value={d.penunjang}
              onChange={(e) => {
                const val = e.target.value;
                setSoapForm((p) => {
                  const cur = createEmptySoapDetail(p.soapDetail || {});
                  return {
                    ...p,
                    supportingExam: val,
                    soapDetail: { ...cur, penunjang: val },
                  };
                });
              }}
              placeholder="Contoh: MRI Lumbal L4-L5, Rontgen Genu, Lab..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
            )}
          </div>

          <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-1.5">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-teal-800">
                PEMERIKSAAN KOGNITIF DAN PSIKOLOGI
              </h4>
              <SectionCollapseButton
                expanded={isSectionOpen('kognitifPsikologi')}
                onClick={() => toggleSection('kognitifPsikologi')}
                label="Pemeriksaan Kognitif dan Psikologi"
              />
            </div>
            {isSectionOpen('kognitifPsikologi') && (
            <div className="space-y-2.5">
            <div className="space-y-1">
              <label className="font-bold text-slate-700 block">Pemeriksaan Kognitif *</label>
              <input
                type="text"
                required
                maxLength={400}
                value={d.kognitifPsikologi.pemeriksaanKognitif}
                onChange={(e) =>
                  updateDetail('kognitifPsikologi', { pemeriksaanKognitif: e.target.value })
                }
                className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="font-bold text-slate-700 block">Pemeriksaan Psikologi *</label>
              <input
                type="text"
                required
                maxLength={400}
                value={d.kognitifPsikologi.pemeriksaanPsikologi}
                onChange={(e) =>
                  updateDetail('kognitifPsikologi', { pemeriksaanPsikologi: e.target.value })
                }
                className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs"
              />
            </div>
            </div>
            )}
          </div>

          <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-1.5">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-teal-800">
                PEMERIKSAAN KHUSUS LAIN *
              </h4>
              <SectionCollapseButton
                expanded={isSectionOpen('pemeriksaanKhususLain')}
                onClick={() => toggleSection('pemeriksaanKhususLain')}
                label="Pemeriksaan Khusus Lain"
              />
            </div>
            {isSectionOpen('pemeriksaanKhususLain') && (
            <textarea
              rows={2}
              required
              maxLength={800}
              value={d.pemeriksaanKhususLain}
              onChange={(e) => updateRootDetail('pemeriksaanKhususLain', e.target.value)}
              placeholder="Contoh: SLR Test, Phalen Test, McMurray Test, dll..."
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
            />
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-1.5">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-teal-800">
              PENILAIAN RISIKO JATUH
            </h4>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-bold text-teal-800">
                Total: {fallRisk.total} ({fallRisk.kategori})
              </span>
              <SectionCollapseButton
                expanded={isSectionOpen('risikoJatuh')}
                onClick={() => toggleSection('risikoJatuh')}
                label="Penilaian Risiko Jatuh"
              />
            </div>
          </div>

          {isSectionOpen('risikoJatuh') && (
          <div className="space-y-3">

          <div className="overflow-x-auto">
            <table className="w-full text-[11px] border-collapse border border-slate-200">
              <thead>
                <tr className="bg-slate-50 text-slate-700">
                  <th className="border border-slate-200 px-2 py-1.5 w-8 text-center">No</th>
                  <th className="border border-slate-200 px-2 py-1.5 text-left">Risiko</th>
                  <th className="border border-slate-200 px-2 py-1.5 w-14 text-right">Skor</th>
                </tr>
              </thead>
              <tbody>
                {MORSE_FALL_RISK_ITEMS.map((item) => {
                  const selectedScore = Number(d.risikoJatuh[item.key] ?? 0);
                  return (
                    <tr key={item.key}>
                      <td className="border border-slate-200 px-2 py-1.5 text-center font-mono align-top">
                        {item.no}
                      </td>
                      <td className="border border-slate-200 px-2 py-1.5 space-y-1">
                        <div className="font-semibold text-slate-800">{item.question}</div>
                        <div className="space-y-1 pl-1">
                          {item.options.map((opt) => (
                            <label
                              key={opt.label}
                              className="flex items-center justify-between gap-2 cursor-pointer text-slate-700"
                            >
                              <span className="inline-flex items-center gap-1.5">
                                <input
                                  type="radio"
                                  name={`morse-${item.key}`}
                                  checked={selectedScore === opt.score}
                                  onChange={() =>
                                    updateDetail('risikoJatuh', { [item.key]: opt.score })
                                  }
                                  className="accent-[#34b086] cursor-pointer"
                                />
                                <span>{opt.label}</span>
                              </span>
                              <span className="font-mono text-slate-500">{opt.score}</span>
                            </label>
                          ))}
                        </div>
                      </td>
                      <td className="border border-slate-200 px-2 py-1.5 text-right font-mono font-bold align-middle">
                        {selectedScore}
                      </td>
                    </tr>
                  );
                })}
                <tr className="bg-slate-50 font-bold">
                  <td colSpan={2} className="border border-slate-200 px-2 py-1.5 text-right">
                    Total
                  </td>
                  <td className="border border-slate-200 px-2 py-1.5 text-right font-mono">
                    {fallRisk.total}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <table className="w-full text-[11px] border-collapse border border-slate-200">
            <thead>
              <tr className="bg-slate-50 text-slate-700">
                <th className="border border-slate-200 px-2 py-1 text-left">Skor Jatuh</th>
                <th className="border border-slate-200 px-2 py-1 text-left">Kategori</th>
              </tr>
            </thead>
            <tbody>
              {[
                ['0–24', 'Rendah'],
                ['25–50', 'Sedang'],
                ['>51', 'Tinggi'],
              ].map(([rng, cat]) => {
                const active = fallRisk.kategori === cat;
                return (
                  <tr key={cat} className={active ? 'bg-emerald-50 font-bold text-teal-900' : ''}>
                    <td className="border border-slate-200 px-2 py-1 font-mono">{rng}</td>
                    <td className="border border-slate-200 px-2 py-1">
                      ({active ? '✓' : ' '}) {cat}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-1.5">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-teal-800">
                KODE DAN KETERANGAN PEMERIKSAAN ICF
              </h4>
              <SectionCollapseButton
                expanded={isSectionOpen('icf')}
                onClick={() => toggleSection('icf')}
                label="Kode dan Keterangan Pemeriksaan ICF"
              />
            </div>
            {isSectionOpen('icf') && (
            <div className="space-y-2.5">
            {[
              ['bodyStructures', 'Body structures'],
              ['bodyFunctions', 'Body functions'],
              ['activitiesParticipation', 'Activities and participation'],
              ['environmentalFactors', 'Environmental factors'],
            ].map(([key, label]) => (
              <div key={key} className="space-y-1">
                <label className="font-bold text-slate-700 block">{label} *</label>
                <input
                  type="text"
                  required
                  maxLength={400}
                  value={d.icf[key]}
                  onChange={(e) => updateDetail('icf', { [key]: e.target.value })}
                  className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs"
                />
              </div>
            ))}
            </div>
            )}
          </div>

          <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-1.5">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-teal-800">
                DIAGNOSA FISIOTERAPI
              </h4>
              <SectionCollapseButton
                expanded={isSectionOpen('diagnosaFisioterapi')}
                onClick={() => toggleSection('diagnosaFisioterapi')}
                label="Diagnosa Fisioterapi"
              />
            </div>
            {isSectionOpen('diagnosaFisioterapi') && (
            <div className="space-y-2.5">
            {[
              ['impairment', 'Impairment *'],
              ['functionalLimitation', 'Functional Limitation *'],
              ['participationRestriction', 'Participation Restriction *'],
            ].map(([key, label]) => (
              <div key={key} className="space-y-1">
                <label className="font-bold text-slate-700 block">{label}</label>
                <textarea
                  rows={2}
                  required
                  maxLength={800}
                  value={d.diagnosaFisioterapi[key]}
                  onChange={(e) =>
                    updateDetail('diagnosaFisioterapi', { [key]: e.target.value })
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                />
              </div>
            ))}
            </div>
            )}
          </div>

          <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-1.5">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-teal-800">
                RENCANA INTERVENSI FISIOTERAPI
              </h4>
              <div className="flex items-center gap-2">
                {isSectionOpen('rencanaIntervensi') && (
                  <button
                    type="button"
                    onClick={() => updateRootDetail('rencanaIntervensi', [...d.rencanaIntervensi, ''])}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-700 hover:underline cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Poin</span>
                  </button>
                )}
                <SectionCollapseButton
                  expanded={isSectionOpen('rencanaIntervensi')}
                  onClick={() => toggleSection('rencanaIntervensi')}
                  label="Rencana Intervensi Fisioterapi"
                />
              </div>
            </div>
            {isSectionOpen('rencanaIntervensi') && (
            <div className="space-y-2.5">
            {d.rencanaIntervensi.map((item, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <span className="font-mono font-bold text-slate-600 w-5">{idx + 1}.</span>
                <input
                  type="text"
                  required
                  maxLength={400}
                  value={item}
                  onChange={(e) => {
                    const next = [...d.rencanaIntervensi];
                    next[idx] = e.target.value;
                    updateRootDetail('rencanaIntervensi', next);
                  }}
                  placeholder={`Rencana intervensi ${idx + 1} *`}
                  className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                />
                {d.rencanaIntervensi.length > 4 && (
                  <button
                    type="button"
                    onClick={() =>
                      updateRootDetail(
                        'rencanaIntervensi',
                        d.rencanaIntervensi.filter((_, i) => i !== idx)
                      )
                    }
                    className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
            </div>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2.5 text-xs">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-1.5">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-teal-800">
              PELAKSANAAN INTERVENSI FISIOTERAPI (MAKS. 1)
            </h4>
            <SectionCollapseButton
              expanded={isSectionOpen('pelaksanaanIntervensi')}
              onClick={() => toggleSection('pelaksanaanIntervensi')}
              label="Pelaksanaan Intervensi Fisioterapi"
            />
          </div>
          {isSectionOpen('pelaksanaanIntervensi') && (
          <div className="overflow-x-auto">
            <table className="w-full text-[11px] border-collapse border border-slate-200">
              <thead>
                <tr className="bg-slate-50 text-slate-700">
                  <th className="border border-slate-200 px-1.5 py-1 w-8">NO</th>
                  <th className="border border-slate-200 px-1.5 py-1 w-28">TGL *</th>
                  <th className="border border-slate-200 px-1.5 py-1 text-left">INTERVENSI *</th>
                  <th className="border border-slate-200 px-1.5 py-1 w-20">PARAF *</th>
                </tr>
              </thead>
              <tbody>
                {d.pelaksanaanIntervensi.slice(0, 1).map((row, idx) => (
                  <tr key={idx}>
                    <td className="border border-slate-200 px-1.5 py-1 text-center font-mono">
                      1
                    </td>
                    <td className="border border-slate-200 p-1">
                      <input
                        type="date"
                        required
                        value={row.tanggal}
                        onChange={(e) => {
                          const next = [{ ...row, no: 1, tanggal: e.target.value }];
                          updateRootDetail('pelaksanaanIntervensi', next);
                        }}
                        className="w-full px-1.5 py-1 rounded border border-slate-200 text-[11px]"
                      />
                    </td>
                    <td className="border border-slate-200 p-1">
                      <input
                        type="text"
                        required
                        maxLength={300}
                        value={row.intervensi}
                        onChange={(e) => {
                          const next = [{ ...row, no: 1, intervensi: e.target.value }];
                          updateRootDetail('pelaksanaanIntervensi', next);
                        }}
                        className="w-full px-2 py-1 rounded border border-slate-200 text-[11px]"
                      />
                    </td>
                    <td className="border border-slate-200 p-1">
                      <input
                        type="text"
                        required
                        maxLength={60}
                        value={row.paraf}
                        onChange={(e) => {
                          const next = [{ ...row, no: 1, paraf: e.target.value }];
                          updateRootDetail('pelaksanaanIntervensi', next);
                        }}
                        className="w-full px-1.5 py-1 rounded border border-slate-200 text-[11px]"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          )}
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2.5 text-xs">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-1.5">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-teal-800">
              EVALUASI INTERVENSI FISIOTERAPI (MAKS. 1)
            </h4>
            <SectionCollapseButton
              expanded={isSectionOpen('evaluasiIntervensi')}
              onClick={() => toggleSection('evaluasiIntervensi')}
              label="Evaluasi Intervensi Fisioterapi"
            />
          </div>
          {isSectionOpen('evaluasiIntervensi') && (
          <div className="overflow-x-auto">
            <table className="w-full text-[11px] border-collapse border border-slate-200">
              <thead>
                <tr className="bg-slate-50 text-slate-700">
                  <th className="border border-slate-200 px-1.5 py-1 w-28">TGL *</th>
                  <th className="border border-slate-200 px-1.5 py-1 text-left">HASIL EVALUASI *</th>
                  <th className="border border-slate-200 px-1.5 py-1 w-20">PARAF *</th>
                </tr>
              </thead>
              <tbody>
                {d.evaluasiIntervensi.slice(0, 1).map((row, idx) => (
                  <tr key={idx}>
                    <td className="border border-slate-200 p-1">
                      <input
                        type="date"
                        required
                        value={row.tanggal}
                        onChange={(e) => {
                          const next = [{ ...row, tanggal: e.target.value }];
                          updateRootDetail('evaluasiIntervensi', next);
                        }}
                        className="w-full px-1.5 py-1 rounded border border-slate-200 text-[11px]"
                      />
                    </td>
                    <td className="border border-slate-200 p-1">
                      <input
                        type="text"
                        required
                        maxLength={300}
                        value={row.hasilEvaluasi}
                        onChange={(e) => {
                          const next = [{ ...row, hasilEvaluasi: e.target.value }];
                          updateRootDetail('evaluasiIntervensi', next);
                        }}
                        className="w-full px-2 py-1 rounded border border-slate-200 text-[11px]"
                      />
                    </td>
                    <td className="border border-slate-200 p-1">
                      <input
                        type="text"
                        required
                        maxLength={60}
                        value={row.paraf}
                        onChange={(e) => {
                          const next = [{ ...row, paraf: e.target.value }];
                          updateRootDetail('evaluasiIntervensi', next);
                        }}
                        className="w-full px-1.5 py-1 rounded border border-slate-200 text-[11px]"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          )}
        </div>
      </div>

      <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2.5 text-xs">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-1.5">
          <label htmlFor="csoap-hep" className="text-xs font-extrabold uppercase tracking-wider text-teal-800">
            Edukasi &amp; Catatan Latihan Mandiri di Rumah *
          </label>
          <SectionCollapseButton
            expanded={isSectionOpen('edukasiLatihanMandiri')}
            onClick={() => toggleSection('edukasiLatihanMandiri')}
            label="Edukasi & Catatan Latihan Mandiri"
          />
        </div>
        {isSectionOpen('edukasiLatihanMandiri') && (
        <textarea
          id="csoap-hep"
          required
          rows={2}
          maxLength={1200}
          value={soapForm.homeProgram}
          onChange={(e) => setSoapForm((p) => ({ ...p, homeProgram: e.target.value }))}
          placeholder="Instruksi ergonomi atau latihan ringan di rumah beserta dosis repetisi..."
          className="w-full px-3.5 py-2 text-sm rounded-xl bg-white border border-slate-300 focus:border-[#34b086]"
        />
        )}
      </div>

      <div className="flex justify-end gap-2.5 pt-1">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-600 text-xs font-bold cursor-pointer"
        >
          Batal
        </button>
        <button
          type="submit"
          disabled={savingSoap}
          className="px-5 py-2.5 rounded-xl bg-[#34b086] hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
        >
          {savingSoap ? 'Menyimpan...' : 'Simpan Rekam Medis'}
        </button>
      </div>
    </form>
  );
}
