export const MORSE_FALL_RISK_ITEMS = [
  {
    key: 'riwayatJatuh',
    no: 1,
    question: 'Mempunyai riwayat jatuh, baru atau dalam tiga bulan terakhir',
    options: [
      { label: 'Tidak', score: 0 },
      { label: 'Ya', score: 25 },
    ],
  },
  {
    key: 'penyakitPenyerta',
    no: 2,
    question: 'Penyakit penyerta > 1',
    options: [
      { label: 'Tidak', score: 0 },
      { label: 'Ya', score: 15 },
    ],
  },
  {
    key: 'ambulasi',
    no: 3,
    question: 'Ambulasi berjalan',
    options: [
      { label: 'Bedrest / dibantu', score: 0 },
      { label: 'Penyangga / tongkat / walker / threepot / kursi roda', score: 15 },
      { label: 'Berpegangan pada benda-benda sekitar', score: 30 },
    ],
  },
  {
    key: 'infusObat',
    no: 4,
    question: 'Terpasang infus atau obat lain yang dikonsumsi dan mempunyai efek samping jatuh',
    options: [
      { label: 'Tidak', score: 0 },
      { label: 'Ya', score: 20 },
    ],
  },
  {
    key: 'caraBerjalan',
    no: 5,
    question: 'Cara berjalan / berpindah',
    options: [
      { label: 'Normal', score: 0 },
      { label: 'Kelelahan dan lemah', score: 10 },
      { label: 'Keterbatasan / terganggu', score: 20 },
    ],
  },
  {
    key: 'statusMental',
    no: 6,
    question: 'Status mental',
    options: [
      { label: 'Normal', score: 0 },
      { label: 'Penurunan kesadaran', score: 15 },
    ],
  },
];

export function calculateFallRiskSummary(risikoJatuh = {}) {
  const total = MORSE_FALL_RISK_ITEMS.reduce((acc, item) => {
    const val = Number(risikoJatuh?.[item.key] ?? 0);
    return acc + (Number.isFinite(val) ? val : 0);
  }, 0);

  let kategori = 'Rendah';
  let rentang = '0–24';
  if (total > 50) {
    kategori = 'Tinggi';
    rentang = '>51';
  } else if (total >= 25) {
    kategori = 'Sedang';
    rentang = '25–50';
  }

  return { total, kategori, rentang };
}

export function createEmptySoapDetail(overrides = {}) {
  const base = {
    identitas: {
      nama: '',
      noRm: '',
      tanggalLahir: '',
      umur: '',
      jenisKelamin: 'L',
      alamat: '',
      pekerjaan: '',
    },
    anamnesis: {
      keluhanUtama: '',
      riwayatPenyakitSekarang: '',
      riwayatPenyakitDahulu: '',
      riwayatPenyakitKeluarga: '',
      riwayatPenggunaanObat: '',
      riwayatAlergi: '',
    },
    vitalSign: {
      nadi: '',
      tensi: '',
      beratBadan: '',
      suhu: '',
      frekuensiNafas: '',
      tinggiBadan: '',
    },
    bodyChart: {
      markers: [],
      catatan: '',
    },
    pemeriksaanFisik: {
      inspeksiStatis: '',
      inspeksiDinamis: '',
      palpasi: '',
      perkusi: '',
      auskultasi: '',
      kekuatanOtotMmt: '',
      lingkupGerakSendi: '',
      antropometri: '',
    },
    pemeriksaanNyeri: {
      nyeriDiam: '',
      nyeriTekan: '',
      nyeriGerak: '',
      faktorPemberatPeringan: '',
      deskripsiNyeri: '',
      waktuOnsetNyeri: '',
    },
    penunjang: '',
    kognitifPsikologi: {
      pemeriksaanKognitif: '',
      pemeriksaanPsikologi: '',
    },
    pemeriksaanKhususLain: '',
    risikoJatuh: {
      riwayatJatuh: 0,
      penyakitPenyerta: 0,
      ambulasi: 0,
      infusObat: 0,
      caraBerjalan: 0,
      statusMental: 0,
    },
    icf: {
      bodyStructures: '',
      bodyFunctions: '',
      activitiesParticipation: '',
      environmentalFactors: '',
    },
    diagnosaFisioterapi: {
      impairment: '',
      functionalLimitation: '',
      participationRestriction: '',
    },
    rencanaIntervensi: ['', '', '', ''],
    pelaksanaanIntervensi: [
      { no: 1, tanggal: '', intervensi: '', paraf: '' },
      { no: 2, tanggal: '', intervensi: '', paraf: '' },
      { no: 3, tanggal: '', intervensi: '', paraf: '' },
    ],
    evaluasiIntervensi: [
      { tanggal: '', hasilEvaluasi: '', paraf: '' },
      { tanggal: '', hasilEvaluasi: '', paraf: '' },
      { tanggal: '', hasilEvaluasi: '', paraf: '' },
    ],
  };

  return {
    ...base,
    ...overrides,
    identitas: { ...base.identitas, ...(overrides.identitas || {}) },
    anamnesis: { ...base.anamnesis, ...(overrides.anamnesis || {}) },
    vitalSign: { ...base.vitalSign, ...(overrides.vitalSign || {}) },
    bodyChart: {
      ...base.bodyChart,
      ...(overrides.bodyChart || {}),
      markers: Array.isArray(overrides.bodyChart?.markers) ? overrides.bodyChart.markers : [],
    },
    pemeriksaanFisik: { ...base.pemeriksaanFisik, ...(overrides.pemeriksaanFisik || {}) },
    pemeriksaanNyeri: { ...base.pemeriksaanNyeri, ...(overrides.pemeriksaanNyeri || {}) },
    kognitifPsikologi: { ...base.kognitifPsikologi, ...(overrides.kognitifPsikologi || {}) },
    risikoJatuh: { ...base.risikoJatuh, ...(overrides.risikoJatuh || {}) },
    icf: { ...base.icf, ...(overrides.icf || {}) },
    diagnosaFisioterapi: {
      ...base.diagnosaFisioterapi,
      ...(overrides.diagnosaFisioterapi || {}),
    },
    rencanaIntervensi:
      Array.isArray(overrides.rencanaIntervensi) && overrides.rencanaIntervensi.length > 0
        ? overrides.rencanaIntervensi
        : base.rencanaIntervensi,
    pelaksanaanIntervensi:
      Array.isArray(overrides.pelaksanaanIntervensi) && overrides.pelaksanaanIntervensi.length > 0
        ? overrides.pelaksanaanIntervensi
        : base.pelaksanaanIntervensi,
    evaluasiIntervensi:
      Array.isArray(overrides.evaluasiIntervensi) && overrides.evaluasiIntervensi.length > 0
        ? overrides.evaluasiIntervensi
        : base.evaluasiIntervensi,
  };
}

export function normalizeSoapDetailFromRecord(rec) {
  if (!rec) return createEmptySoapDetail();
  const raw = rec.soap_detail && typeof rec.soap_detail === 'object' ? rec.soap_detail : null;
  if (raw) {
    return createEmptySoapDetail({
      ...raw,
      identitas: {
        nama: rec.patient_name || '',
        ...(raw.identitas || {}),
      },
      penunjang: raw.penunjang || rec.supporting_exam || '',
    });
  }

  return createEmptySoapDetail({
    identitas: {
      nama: rec.patient_name || '',
    },
    anamnesis: {
      keluhanUtama: rec.soap_subjective || '',
    },
    pemeriksaanFisik: {
      inspeksiStatis: rec.soap_objective || '',
    },
    penunjang: rec.supporting_exam || '',
    diagnosaFisioterapi: {
      impairment: rec.soap_assessment || '',
    },
    rencanaIntervensi: [rec.soap_plan || '', '', '', ''],
  });
}

export function buildSoapLegacyColumns(soapDetail, fallbackPainScale = 5) {
  const d = createEmptySoapDetail(soapDetail);

  const vitalParts = [
    d.vitalSign.nadi ? `Nadi: ${d.vitalSign.nadi}` : '',
    d.vitalSign.tensi ? `Tensi: ${d.vitalSign.tensi}` : '',
    d.vitalSign.suhu ? `Suhu: ${d.vitalSign.suhu}` : '',
    d.vitalSign.frekuensiNafas ? `RR: ${d.vitalSign.frekuensiNafas}` : '',
    d.vitalSign.beratBadan ? `BB: ${d.vitalSign.beratBadan}` : '',
    d.vitalSign.tinggiBadan ? `TB: ${d.vitalSign.tinggiBadan}` : '',
  ].filter(Boolean);

  const subjectiveParts = [
    d.anamnesis.keluhanUtama ? `Keluhan Utama: ${d.anamnesis.keluhanUtama}` : '',
    d.anamnesis.riwayatPenyakitSekarang ? `RPS: ${d.anamnesis.riwayatPenyakitSekarang}` : '',
    d.anamnesis.riwayatPenyakitDahulu ? `RPD: ${d.anamnesis.riwayatPenyakitDahulu}` : '',
    d.anamnesis.riwayatPenyakitKeluarga ? `RPK: ${d.anamnesis.riwayatPenyakitKeluarga}` : '',
    d.anamnesis.riwayatPenggunaanObat ? `Obat: ${d.anamnesis.riwayatPenggunaanObat}` : '',
    d.anamnesis.riwayatAlergi ? `Alergi: ${d.anamnesis.riwayatAlergi}` : '',
  ].filter(Boolean);

  const objectiveParts = [
    d.pemeriksaanFisik.inspeksiStatis ? `Inspeksi Statis: ${d.pemeriksaanFisik.inspeksiStatis}` : '',
    d.pemeriksaanFisik.inspeksiDinamis ? `Inspeksi Dinamis: ${d.pemeriksaanFisik.inspeksiDinamis}` : '',
    d.pemeriksaanFisik.palpasi ? `Palpasi: ${d.pemeriksaanFisik.palpasi}` : '',
    d.pemeriksaanFisik.perkusi ? `Perkusi: ${d.pemeriksaanFisik.perkusi}` : '',
    d.pemeriksaanFisik.auskultasi ? `Auskultasi: ${d.pemeriksaanFisik.auskultasi}` : '',
    d.pemeriksaanFisik.kekuatanOtotMmt ? `MMT: ${d.pemeriksaanFisik.kekuatanOtotMmt}` : '',
    d.pemeriksaanFisik.lingkupGerakSendi ? `LGS/ROM: ${d.pemeriksaanFisik.lingkupGerakSendi}` : '',
    d.pemeriksaanFisik.antropometri ? `Antropometri: ${d.pemeriksaanFisik.antropometri}` : '',
    d.pemeriksaanKhususLain ? `Khusus: ${d.pemeriksaanKhususLain}` : '',
  ].filter(Boolean);

  const assessmentParts = [
    d.diagnosaFisioterapi.impairment ? `Impairment: ${d.diagnosaFisioterapi.impairment}` : '',
    d.diagnosaFisioterapi.functionalLimitation
      ? `Functional Limitation: ${d.diagnosaFisioterapi.functionalLimitation}`
      : '',
    d.diagnosaFisioterapi.participationRestriction
      ? `Participation Restriction: ${d.diagnosaFisioterapi.participationRestriction}`
      : '',
  ].filter(Boolean);

  const planParts = d.rencanaIntervensi
    .map((item, idx) => (String(item || '').trim() ? `${idx + 1}. ${String(item).trim()}` : ''))
    .filter(Boolean);

  const numericPainCandidates = [
    d.pemeriksaanNyeri.nyeriGerak,
    d.pemeriksaanNyeri.nyeriTekan,
    d.pemeriksaanNyeri.nyeriDiam,
  ]
    .map((v) => {
      const m = String(v || '').match(/\d+/);
      return m ? Number(m[0]) : NaN;
    })
    .filter((n) => Number.isFinite(n) && n >= 0 && n <= 10);

  const parsedPain =
    numericPainCandidates.length > 0
      ? Math.max(...numericPainCandidates)
      : Math.min(10, Math.max(0, Number(fallbackPainScale ?? 5) || 0));

  return {
    painScale: parsedPain,
    vitalNotes: vitalParts.join(' | ') || '-',
    supportingExam: String(d.penunjang || '').trim(),
    soapSubjective: subjectiveParts.join('\n') || '-',
    soapObjective: objectiveParts.join('\n') || '-',
    soapAssessment: assessmentParts.join('\n') || '-',
    soapPlan: planParts.join('\n') || '-',
  };
}
