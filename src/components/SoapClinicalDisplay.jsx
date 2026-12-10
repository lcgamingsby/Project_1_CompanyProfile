import React from 'react';
import {
  MORSE_FALL_RISK_ITEMS,
  calculateFallRiskSummary,
  normalizeSoapDetailFromRecord,
} from '../lib/soapFormSchema';
import { BodyChartDiagram } from './BodyChartDiagram';

function BoxField({ label, value }) {
  return (
    <div className="p-2.5 rounded-lg bg-slate-50/70 border border-slate-200/70 space-y-0.5">
      <span className="text-[10px] font-extrabold uppercase tracking-wider text-teal-700 block">
        {label}
      </span>
      <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed">{value || '-'}</p>
    </div>
  );
}

export function SoapClinicalDisplay({ record }) {
  const d = normalizeSoapDetailFromRecord(record);
  const fallRisk = calculateFallRiskSummary(d.risikoJatuh);
  const pelaksanaan = d.pelaksanaanIntervensi.filter(
    (r) => String(r.tanggal || r.intervensi || r.paraf || '').trim() !== ''
  );
  const evaluasi = d.evaluasiIntervensi.filter(
    (r) => String(r.tanggal || r.hasilEvaluasi || r.paraf || '').trim() !== ''
  );

  return (
    <div className="space-y-3 text-xs">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="space-y-3">
          <div className="p-3.5 rounded-xl bg-white border border-slate-200/80 space-y-2">
            <strong className="text-teal-700 block text-[10px] uppercase tracking-wider">
              Identitas Pasien
            </strong>
            <div className="grid grid-cols-2 gap-2">
              <BoxField label="Nama" value={d.identitas.nama || record.patient_name} />
              <BoxField label="No. RM" value={d.identitas.noRm} />
              <BoxField label="Tanggal Lahir" value={d.identitas.tanggalLahir} />
              <BoxField
                label="Umur / (L/P)"
                value={`${d.identitas.umur || '-'} (${d.identitas.jenisKelamin || 'L'})`}
              />
              <BoxField label="Alamat" value={d.identitas.alamat} />
              <BoxField label="Pekerjaan" value={d.identitas.pekerjaan} />
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-white border border-slate-200/80 space-y-2">
            <strong className="text-teal-700 block text-[10px] uppercase tracking-wider">
              Anamnesis (Subjective)
            </strong>
            <div className="space-y-1.5">
              <BoxField label="1. Keluhan Utama" value={d.anamnesis.keluhanUtama} />
              <BoxField
                label="2. Riwayat Penyakit Sekarang"
                value={d.anamnesis.riwayatPenyakitSekarang}
              />
              <BoxField
                label="3. Riwayat Penyakit Dahulu"
                value={d.anamnesis.riwayatPenyakitDahulu}
              />
              <BoxField
                label="4. Riwayat Penyakit Keluarga"
                value={d.anamnesis.riwayatPenyakitKeluarga}
              />
              <BoxField
                label="5. Riwayat Penggunaan Obat"
                value={d.anamnesis.riwayatPenggunaanObat}
              />
              <BoxField label="6. Riwayat Alergi" value={d.anamnesis.riwayatAlergi} />
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-white border border-slate-200/80 space-y-2">
            <strong className="text-teal-700 block text-[10px] uppercase tracking-wider">
              Vital Sign
            </strong>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <BoxField label="Nadi" value={d.vitalSign.nadi} />
              <BoxField label="Tensi" value={d.vitalSign.tensi} />
              <BoxField label="Berat Badan" value={d.vitalSign.beratBadan} />
              <BoxField label="Suhu" value={d.vitalSign.suhu} />
              <BoxField label="Frekuensi Nafas" value={d.vitalSign.frekuensiNafas} />
              <BoxField label="Tinggi Badan" value={d.vitalSign.tinggiBadan} />
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <div className="p-3.5 rounded-xl bg-white border border-slate-200/80 space-y-2">
            <strong className="text-teal-700 block text-[10px] uppercase tracking-wider">
              Body Chart &amp; Pemeriksaan Fisik (Objective)
            </strong>
            <BodyChartDiagram value={d.bodyChart} editable={false} />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
              <BoxField label="Inspeksi Statis" value={d.pemeriksaanFisik.inspeksiStatis} />
              <BoxField label="Inspeksi Dinamis" value={d.pemeriksaanFisik.inspeksiDinamis} />
              <BoxField label="Palpasi" value={d.pemeriksaanFisik.palpasi} />
              <BoxField label="Perkusi" value={d.pemeriksaanFisik.perkusi} />
              <BoxField label="Auskultasi" value={d.pemeriksaanFisik.auskultasi} />
              <BoxField label="Kekuatan Otot (MMT)" value={d.pemeriksaanFisik.kekuatanOtotMmt} />
              <BoxField label="Lingkup Gerak Sendi" value={d.pemeriksaanFisik.lingkupGerakSendi} />
              <BoxField label="Antropometri" value={d.pemeriksaanFisik.antropometri} />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="p-3.5 rounded-xl bg-white border border-slate-200/80 space-y-2">
          <strong className="text-teal-700 block text-[10px] uppercase tracking-wider">
            Pemeriksaan Nyeri (VAS / VDS / NPRS)
          </strong>
          <div className="grid grid-cols-3 gap-2">
            <BoxField label="Nyeri Diam" value={d.pemeriksaanNyeri.nyeriDiam} />
            <BoxField label="Nyeri Tekan" value={d.pemeriksaanNyeri.nyeriTekan} />
            <BoxField label="Nyeri Gerak" value={d.pemeriksaanNyeri.nyeriGerak} />
          </div>
          <BoxField
            label="Faktor Pemberat / Peringan"
            value={d.pemeriksaanNyeri.faktorPemberatPeringan}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <BoxField label="Deskripsi Nyeri" value={d.pemeriksaanNyeri.deskripsiNyeri} />
            <BoxField label="Waktu / Onset Nyeri" value={d.pemeriksaanNyeri.waktuOnsetNyeri} />
          </div>
        </div>

        <div className="space-y-3">
          <div className="p-3.5 rounded-xl bg-white border border-slate-200/80 space-y-2">
            <strong className="text-teal-700 block text-[10px] uppercase tracking-wider">
              Hasil Pemeriksaan Penunjang (Rontgen / MRI / EMG / CT-Scan / Lab)
            </strong>
            <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed">
              {d.penunjang || record.supporting_exam || '-'}
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-white border border-slate-200/80 space-y-2">
            <strong className="text-teal-700 block text-[10px] uppercase tracking-wider">
              Pemeriksaan Kognitif dan Psikologi
            </strong>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <BoxField
                label="Pemeriksaan Kognitif"
                value={d.kognitifPsikologi.pemeriksaanKognitif}
              />
              <BoxField
                label="Pemeriksaan Psikologi"
                value={d.kognitifPsikologi.pemeriksaanPsikologi}
              />
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-white border border-slate-200/80 space-y-1">
            <strong className="text-teal-700 block text-[10px] uppercase tracking-wider">
              Pemeriksaan Khusus Lain
            </strong>
            <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed">
              {d.pemeriksaanKhususLain || '-'}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="p-3.5 rounded-xl bg-white border border-slate-200/80 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <strong className="text-teal-700 text-[10px] uppercase tracking-wider">
              Penilaian Risiko Jatuh
            </strong>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-bold text-teal-800">
              Total Skor: {fallRisk.total} — Kategori {fallRisk.kategori} ({fallRisk.rentang})
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-[11px] border-collapse border border-slate-200">
              <thead>
                <tr className="bg-slate-50 text-slate-700">
                  <th className="border border-slate-200 px-2 py-1 text-left w-8">No</th>
                  <th className="border border-slate-200 px-2 py-1 text-left">Risiko &amp; Jawaban</th>
                  <th className="border border-slate-200 px-2 py-1 text-right w-14">Skor</th>
                </tr>
              </thead>
              <tbody>
                {MORSE_FALL_RISK_ITEMS.map((item) => {
                  const chosenScore = Number(d.risikoJatuh?.[item.key] ?? 0);
                  const chosenOpt =
                    item.options.find((o) => o.score === chosenScore) || item.options[0];
                  return (
                    <tr key={item.key}>
                      <td className="border border-slate-200 px-2 py-1 font-mono">{item.no}</td>
                      <td className="border border-slate-200 px-2 py-1">
                        <div className="font-semibold text-slate-700">{item.question}</div>
                        <div className="text-teal-800 font-bold">Dipilih: {chosenOpt.label}</div>
                      </td>
                      <td className="border border-slate-200 px-2 py-1 text-right font-mono font-bold">
                        {chosenScore}
                      </td>
                    </tr>
                  );
                })}
                <tr className="bg-emerald-50/60 font-bold">
                  <td colSpan={2} className="border border-slate-200 px-2 py-1 text-right">
                    Total ({fallRisk.kategori}: {fallRisk.rentang})
                  </td>
                  <td className="border border-slate-200 px-2 py-1 text-right font-mono">
                    {fallRisk.total}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-3">
          <div className="p-3.5 rounded-xl bg-white border border-slate-200/80 space-y-2">
            <strong className="text-teal-700 block text-[10px] uppercase tracking-wider">
              Kode dan Keterangan Pemeriksaan ICF
            </strong>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              <BoxField label="Body Structures" value={d.icf.bodyStructures} />
              <BoxField label="Body Functions" value={d.icf.bodyFunctions} />
              <BoxField
                label="Activities and Participation"
                value={d.icf.activitiesParticipation}
              />
              <BoxField label="Environmental Factors" value={d.icf.environmentalFactors} />
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-white border border-slate-200/80 space-y-2">
            <strong className="text-teal-700 block text-[10px] uppercase tracking-wider">
              Diagnosa Fisioterapi (Assessment)
            </strong>
            <div className="space-y-1.5">
              <BoxField label="Impairment" value={d.diagnosaFisioterapi.impairment} />
              <BoxField
                label="Functional Limitation"
                value={d.diagnosaFisioterapi.functionalLimitation}
              />
              <BoxField
                label="Participation Restriction"
                value={d.diagnosaFisioterapi.participationRestriction}
              />
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-white border border-slate-200/80 space-y-1.5">
            <strong className="text-teal-700 block text-[10px] uppercase tracking-wider">
              Rencana Intervensi Fisioterapi (Plan)
            </strong>
            <ol className="list-decimal pl-4 space-y-1 text-slate-700">
              {d.rencanaIntervensi.map((item, idx) => (
                <li key={idx}>{item || '-'}</li>
              ))}
            </ol>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="p-3.5 rounded-xl bg-white border border-slate-200/80 space-y-2">
          <strong className="text-teal-700 block text-[10px] uppercase tracking-wider">
            Pelaksanaan Intervensi Fisioterapi
          </strong>
          <div className="overflow-x-auto">
            <table className="w-full text-[11px] border-collapse border border-slate-200">
              <thead>
                <tr className="bg-slate-50 text-slate-700">
                  <th className="border border-slate-200 px-2 py-1 w-8">No</th>
                  <th className="border border-slate-200 px-2 py-1 w-24">Tgl</th>
                  <th className="border border-slate-200 px-2 py-1 text-left">Intervensi</th>
                  <th className="border border-slate-200 px-2 py-1 w-20">Paraf</th>
                </tr>
              </thead>
              <tbody>
                {(pelaksanaan.length > 0 ? pelaksanaan : d.pelaksanaanIntervensi).map((row, idx) => (
                  <tr key={idx}>
                    <td className="border border-slate-200 px-2 py-1 text-center font-mono">
                      {row.no || idx + 1}
                    </td>
                    <td className="border border-slate-200 px-2 py-1 font-mono">
                      {row.tanggal || '-'}
                    </td>
                    <td className="border border-slate-200 px-2 py-1">{row.intervensi || '-'}</td>
                    <td className="border border-slate-200 px-2 py-1 text-center">
                      {row.paraf || '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-white border border-slate-200/80 space-y-2">
          <strong className="text-teal-700 block text-[10px] uppercase tracking-wider">
            Evaluasi Intervensi Fisioterapi
          </strong>
          <div className="overflow-x-auto">
            <table className="w-full text-[11px] border-collapse border border-slate-200">
              <thead>
                <tr className="bg-slate-50 text-slate-700">
                  <th className="border border-slate-200 px-2 py-1 w-24">Tgl</th>
                  <th className="border border-slate-200 px-2 py-1 text-left">Hasil Evaluasi</th>
                  <th className="border border-slate-200 px-2 py-1 w-20">Paraf</th>
                </tr>
              </thead>
              <tbody>
                {(evaluasi.length > 0 ? evaluasi : d.evaluasiIntervensi).map((row, idx) => (
                  <tr key={idx}>
                    <td className="border border-slate-200 px-2 py-1 font-mono">
                      {row.tanggal || '-'}
                    </td>
                    <td className="border border-slate-200 px-2 py-1">
                      {row.hasilEvaluasi || '-'}
                    </td>
                    <td className="border border-slate-200 px-2 py-1 text-center">
                      {row.paraf || '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {record.home_program && (
        <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80 text-xs space-y-1">
          <strong className="text-teal-800 block text-[10px] uppercase tracking-wider">
            Edukasi &amp; Latihan Mandiri di Rumah
          </strong>
          <p className="text-slate-700 leading-relaxed whitespace-pre-line">{record.home_program}</p>
        </div>
      )}
    </div>
  );
}
