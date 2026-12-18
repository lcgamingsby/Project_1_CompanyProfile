import {
  MORSE_FALL_RISK_ITEMS,
  calculateFallRiskSummary,
  normalizeSoapDetailFromRecord,
} from './soapFormSchema';

const SQL_INJECTION_PATTERNS = [
  /(\b(union\s+all\s+select|union\s+select|insert\s+into|delete\s+from|drop\s+table|drop\s+database|truncate\s+table|alter\s+table|update\s+\w+\s+set|exec\s*\(|execute\s*\(|xp_cmdshell)\b)/i,
  /(--|\/\*|\*\/|;\s*(select|insert|update|delete|drop|alter|create|truncate)\b)/i,
  /('|\b)(or|and)\s+['"]?\d+['"]?\s*=\s*['"]?\d+/i,
  /'\s*(or|and)\s*'[^']*'\s*=\s*'[^']*'/i,
  /\b(sleep|benchmark|pg_sleep)\s*\(/i,
  /\bwaitfor\s+delay\b/i,
];

const XSS_AND_SCHEME_PATTERNS = [
  /<\s*\/?\s*(script|iframe|object|embed|svg|math|meta|link|base|form|style)\b/i,
  /\b(javascript|vbscript)\s*:/i,
  /\bdata\s*:\s*(text\/html|application\/javascript|image\/svg\+xml)/i,
  /\bon(load|error|click|mouseover|focus|blur|submit|animationstart|toggle)\s*=/i,
];

const UNSAFE_CONTROL_AND_BIDI_REGEX =
  /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g;

export function detectSqlInjectionAttempt(rawValue) {
  const str = String(rawValue || '');
  if (!str) return false;
  if (str.includes('\0')) return true;
  return (
    SQL_INJECTION_PATTERNS.some((regex) => regex.test(str)) ||
    XSS_AND_SCHEME_PATTERNS.some((regex) => regex.test(str))
  );
}

export function sanitizeTextInput(rawValue, maxLength = 120) {
  return String(rawValue || '')
    .normalize('NFC')
    .replace(UNSAFE_CONTROL_AND_BIDI_REGEX, '')
    .trim()
    .slice(0, maxLength);
}

export function assertSafeDatabaseText(fieldLabel, rawValue, maxLength = 120) {
  if (detectSqlInjectionAttempt(rawValue)) {
    throw new Error(
      `Input pada kolom ${fieldLabel} mengandung pola karakter tidak aman dan ditolak oleh sistem keamanan.`
    );
  }
  return sanitizeTextInput(rawValue, maxLength);
}

let securityPoliciesInitialized = false;
let escapeHtmlPolicy = null;

function escapeHtmlString(input) {
  return String(input ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function sanitizeUntrustedHtmlMarkup(rawHtml) {
  const str = String(rawHtml ?? '');
  if (typeof DOMParser === 'undefined') {
    return escapeHtmlString(str);
  }
  const doc = new DOMParser().parseFromString(str, 'text/html');
  const blockedTags = 'script,iframe,object,embed,base,meta,link,form';
  doc.querySelectorAll(blockedTags).forEach((el) => el.remove());
  doc.querySelectorAll('*').forEach((el) => {
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      const val = attr.value.trim().toLowerCase();
      if (
        name.startsWith('on') ||
        name === 'srcdoc' ||
        val.startsWith('javascript:') ||
        val.startsWith('vbscript:') ||
        val.startsWith('data:text/html')
      ) {
        el.removeAttribute(attr.name);
      }
    }
  });
  return doc.body.innerHTML;
}

export function initBrowserSecurityPolicies() {
  if (securityPoliciesInitialized || typeof window === 'undefined') return;
  securityPoliciesInitialized = true;

  if (!window.trustedTypes) {
    window.trustedTypes = {
      createPolicy: (_name, rules) => rules,
    };
  }

  try {
    escapeHtmlPolicy = window.trustedTypes.createPolicy('kinetra-escape-html', {
      createHTML: (input) => escapeHtmlString(input),
    });
  } catch {

  }

  try {
    window.trustedTypes.createPolicy('default', {
      createHTML: (input) => sanitizeUntrustedHtmlMarkup(input),
      createScriptURL: (input) => {
        const parsed = new URL(String(input), window.location.origin);
        if (parsed.origin === window.location.origin) {
          return parsed.href;
        }
        throw new TypeError(`Blocked untrusted ScriptURL: ${parsed.origin}`);
      },
    });
  } catch {

  }
}

export function createTrustedEscapedHtml(input) {
  if (escapeHtmlPolicy && typeof escapeHtmlPolicy.createHTML === 'function') {
    return escapeHtmlPolicy.createHTML(input);
  }
  return escapeHtmlString(input);
}

export function isMedicalRecordInPackage(record, bookings = []) {
  if (!record || Number(record.session_number ?? 0) <= 0) return false;
  if (!Array.isArray(bookings) || bookings.length === 0) return false;
  if (record.booking_id) {
    const exact = bookings.find((b) => b.id === record.booking_id);
    if (exact) return exact.booking_type === 'package_6';
  }
  const byPatientId = record.patient_id
    ? bookings.filter((b) => b.patient_id === record.patient_id)
    : [];
  if (byPatientId.length > 0) {
    return byPatientId.some((b) => b.booking_type === 'package_6');
  }
  const normName = String(record.patient_name || '').trim().toLowerCase();
  const normSvc = String(record.service_name || '').trim().toLowerCase();
  return bookings.some(
    (b) =>
      b.booking_type === 'package_6' &&
      String(b.patient_name || '').trim().toLowerCase() === normName &&
      (!normSvc || String(b.service_name || '').trim().toLowerCase() === normSvc)
  );
}

export function openSafeSoapPrintWindow({
  record,
  formattedDate,
  therapistName,
  strNumber,
  showSessionNumber = false,
  subtitle = 'Dokumen Rekam Medis Fisioterapi Homecare',
  footerCaption = 'Dokumen medis resmi pasien — Kinetra Physiotherapy Surabaya',
}) {
  if (typeof window === 'undefined' || !record) return;
  const printWin = window.open('about:blank', '_blank', 'width=820,height=900');
  if (!printWin || !printWin.document) return;

  try {
    printWin.opener = null;
  } catch {

  }

  const doc = printWin.document;
  doc.title = `Rekam Medis - ${String(record.patient_name || '-')}`;
  if (doc.documentElement) {
    doc.documentElement.lang = 'id';
  }

  while (doc.head.firstChild) doc.head.removeChild(doc.head.firstChild);
  while (doc.body.firstChild) doc.body.removeChild(doc.body.firstChild);

  const metaCharset = doc.createElement('meta');
  metaCharset.setAttribute('charset', 'utf-8');
  doc.head.appendChild(metaCharset);

  const styleEl = doc.createElement('style');
  styleEl.textContent = `
    body { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; padding: 32px; line-height: 1.55; margin: 0; }
    .header { border-bottom: 2px solid #34b086; padding-bottom: 14px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; }
    .brand-row { display: flex; align-items: center; gap: 12px; }
    .brand-logo { width: 42px; height: 42px; object-fit: contain; border-radius: 8px; border: 1px solid #e2e8f0; background: #ffffff; padding: 3px; }
    .brand { font-size: 20px; font-weight: 800; color: #0f766e; letter-spacing: 0.02em; }
    .sub { font-size: 12px; color: #64748b; }
    .sub-right { font-size: 12px; color: #64748b; text-align: right; }
    .meta { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px 24px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px 18px; margin-bottom: 20px; font-size: 13px; }
    .section { border: 1px solid #e2e8f0; border-radius: 12px; padding: 12px 16px; margin-bottom: 12px; page-break-inside: avoid; }
    .section h3 { margin: 0 0 6px; font-size: 13px; text-transform: uppercase; letter-spacing: 0.04em; color: #0f766e; }
    .section p { margin: 0; font-size: 13.5px; color: #1e293b; white-space: pre-line; }
    .footer { margin-top: 28px; font-size: 12px; color: #64748b; display: flex; justify-content: space-between; border-top: 1px solid #e2e8f0; padding-top: 14px; gap: 16px; }
    .footer-right { text-align: right; }
    @media print { body { padding: 12px; } }
  `;
  doc.head.appendChild(styleEl);

  const appendLabeledValue = (parent, label, val) => {
    const item = doc.createElement('div');
    const strong = doc.createElement('strong');
    strong.textContent = `${label}: `;
    item.appendChild(strong);
    item.appendChild(doc.createTextNode(String(val ?? '-')));
    parent.appendChild(item);
  };

  const header = doc.createElement('div');
  header.className = 'header';

  const leftHdr = doc.createElement('div');
  leftHdr.className = 'brand-row';
  const logoImg = doc.createElement('img');
  logoImg.className = 'brand-logo';
  logoImg.src = `${window.location.origin}/icon.png`;
  logoImg.alt = 'Kinetra Physiotherapy';
  const brandTextWrap = doc.createElement('div');
  const brand = doc.createElement('div');
  brand.className = 'brand';
  brand.textContent = 'KINETRA PHYSIOTHERAPY';
  const sub = doc.createElement('div');
  sub.className = 'sub';
  sub.textContent = subtitle;
  brandTextWrap.appendChild(brand);
  brandTextWrap.appendChild(sub);
  leftHdr.appendChild(logoImg);
  leftHdr.appendChild(brandTextWrap);

  const rightHdr = doc.createElement('div');
  rightHdr.className = 'sub-right';
  const dateRow = doc.createElement('div');
  dateRow.appendChild(doc.createTextNode('Tanggal Sesi: '));
  const dateStrong = doc.createElement('strong');
  dateStrong.textContent = String(formattedDate || record.session_date || '-');
  dateRow.appendChild(dateStrong);
  rightHdr.appendChild(dateRow);
  if (showSessionNumber) {
    const sessRow = doc.createElement('div');
    sessRow.textContent = `Paket Sesi Ke-${String(record.session_number || 1)}`;
    rightHdr.appendChild(sessRow);
  }

  header.appendChild(leftHdr);
  header.appendChild(rightHdr);
  doc.body.appendChild(header);

  const meta = doc.createElement('div');
  meta.className = 'meta';
  appendLabeledValue(meta, 'Nama Pasien', record.patient_name || '-');
  appendLabeledValue(meta, 'Kategori Layanan', record.service_name || '-');
  appendLabeledValue(meta, 'Tanda Vital / Catatan', record.vital_notes || '-');
  appendLabeledValue(meta, 'Pemeriksaan Penunjang', record.supporting_exam || '-');
  doc.body.appendChild(meta);

  const d = normalizeSoapDetailFromRecord(record);
  const fallRisk = calculateFallRiskSummary(d.risikoJatuh);
  const markerSummary = (d.bodyChart?.markers || [])
    .map((mk, mIdx) => `#${mIdx + 1} [${String(mk.view || '').toUpperCase()}]: ${mk.label}`)
    .join('; ');

  const sections = [
    [
      'IDENTITAS PASIEN',
      [
        `Nama: ${d.identitas.nama || record.patient_name || '-'} | No. RM: ${d.identitas.noRm || '-'}`,
        `Tanggal Lahir: ${d.identitas.tanggalLahir || '-'} | Umur: ${d.identitas.umur || '-'} (${d.identitas.jenisKelamin || 'L'})`,
        `Alamat: ${d.identitas.alamat || '-'} | Pekerjaan: ${d.identitas.pekerjaan || '-'}`,
      ].join('\n'),
    ],
    [
      'ANAMNESIS (Subjective)',
      [
        `1. Keluhan utama: ${d.anamnesis.keluhanUtama || '-'}`,
        `2. Riwayat Penyakit Sekarang: ${d.anamnesis.riwayatPenyakitSekarang || '-'}`,
        `3. Riwayat Penyakit Dahulu: ${d.anamnesis.riwayatPenyakitDahulu || '-'}`,
        `4. Riwayat Penyakit Keluarga: ${d.anamnesis.riwayatPenyakitKeluarga || '-'}`,
        `5. Riwayat Penggunaan Obat: ${d.anamnesis.riwayatPenggunaanObat || '-'}`,
        `6. Riwayat Alergi: ${d.anamnesis.riwayatAlergi || '-'}`,
      ].join('\n'),
    ],
    [
      'VITAL SIGN',
      [
        `Nadi: ${d.vitalSign.nadi || '-'} | Suhu: ${d.vitalSign.suhu || '-'} | Tensi: ${d.vitalSign.tensi || '-'}`,
        `Frekuensi Nafas: ${d.vitalSign.frekuensiNafas || '-'} | Berat Badan: ${d.vitalSign.beratBadan || '-'} | Tinggi Badan: ${d.vitalSign.tinggiBadan || '-'}`,
      ].join('\n'),
    ],
    [
      'BODY CHART & PEMERIKSAAN FISIK (Objective)',
      [
        markerSummary ? `Penanda Body Chart: ${markerSummary}` : 'Penanda Body Chart: -',
        d.bodyChart?.catatan ? `Catatan Body Chart: ${d.bodyChart.catatan}` : '',
        `Inspeksi Statis: ${d.pemeriksaanFisik.inspeksiStatis || '-'}`,
        `Inspeksi Dinamis: ${d.pemeriksaanFisik.inspeksiDinamis || '-'}`,
        `Palpasi: ${d.pemeriksaanFisik.palpasi || '-'}`,
        `Perkusi: ${d.pemeriksaanFisik.perkusi || '-'}`,
        `Auskultasi: ${d.pemeriksaanFisik.auskultasi || '-'}`,
        `Pemeriksaan Kekuatan Otot (MMT): ${d.pemeriksaanFisik.kekuatanOtotMmt || '-'}`,
        `Pemeriksaan Lingkup Gerak Sendi: ${d.pemeriksaanFisik.lingkupGerakSendi || '-'}`,
        `Antropometri: ${d.pemeriksaanFisik.antropometri || '-'}`,
      ]
        .filter(Boolean)
        .join('\n'),
    ],
    [
      'PEMERIKSAAN NYERI (VAS/VDS/NPRS)',
      [
        `Nyeri Diam: ${d.pemeriksaanNyeri.nyeriDiam || '-'} | Nyeri Tekan: ${d.pemeriksaanNyeri.nyeriTekan || '-'} | Nyeri Gerak: ${d.pemeriksaanNyeri.nyeriGerak || '-'}`,
        `Faktor Pemberat / Peringan: ${d.pemeriksaanNyeri.faktorPemberatPeringan || '-'}`,
        `Deskripsi Nyeri: ${d.pemeriksaanNyeri.deskripsiNyeri || '-'}`,
        `Waktu / Onset Nyeri: ${d.pemeriksaanNyeri.waktuOnsetNyeri || '-'}`,
      ].join('\n'),
    ],
    [
      'HASIL PEMERIKSAAN PENUNJANG (Rontgen / MRI / EMG / CT-Scan / Lab)',
      d.penunjang || record.supporting_exam || '-',
    ],
    [
      'PEMERIKSAAN KOGNITIF, PSIKOLOGI & KHUSUS LAIN',
      [
        `Pemeriksaan Kognitif: ${d.kognitifPsikologi.pemeriksaanKognitif || '-'}`,
        `Pemeriksaan Psikologi: ${d.kognitifPsikologi.pemeriksaanPsikologi || '-'}`,
        `Pemeriksaan Khusus Lain: ${d.pemeriksaanKhususLain || '-'}`,
      ].join('\n'),
    ],
    [
      'PENILAIAN RISIKO JATUH',
      [
        ...MORSE_FALL_RISK_ITEMS.map((item) => {
          const score = Number(d.risikoJatuh?.[item.key] ?? 0);
          const opt = item.options.find((o) => o.score === score) || item.options[0];
          return `${item.no}. ${item.question}: ${opt.label} (Skor ${score})`;
        }),
        `Total Skor: ${fallRisk.total} — Kategori ${fallRisk.kategori} (${fallRisk.rentang})`,
      ].join('\n'),
    ],
    [
      'KODE DAN KETERANGAN PEMERIKSAAN ICF',
      [
        `Body structures: ${d.icf.bodyStructures || '-'}`,
        `Body functions: ${d.icf.bodyFunctions || '-'}`,
        `Activities and participation: ${d.icf.activitiesParticipation || '-'}`,
        `Environmental factors: ${d.icf.environmentalFactors || '-'}`,
      ].join('\n'),
    ],
    [
      'DIAGNOSA FISIOTERAPI (Assessment)',
      [
        `Impairment: ${d.diagnosaFisioterapi.impairment || '-'}`,
        `Functional Limitation: ${d.diagnosaFisioterapi.functionalLimitation || '-'}`,
        `Participation Restriction: ${d.diagnosaFisioterapi.participationRestriction || '-'}`,
      ].join('\n'),
    ],
    [
      'RENCANA INTERVENSI FISIOTERAPI (Plan)',
      d.rencanaIntervensi.map((item, idx) => `${idx + 1}. ${item || '-'}`).join('\n'),
    ],
    [
      'PELAKSANAAN INTERVENSI FISIOTERAPI',
      d.pelaksanaanIntervensi
        .map(
          (row, idx) =>
            `${row.no || idx + 1}. Tgl: ${row.tanggal || '-'} | Intervensi: ${row.intervensi || '-'} | Paraf: ${row.paraf || '-'}`
        )
        .join('\n'),
    ],
    [
      'EVALUASI INTERVENSI FISIOTERAPI',
      d.evaluasiIntervensi
        .map(
          (row, idx) =>
            `${idx + 1}. Tgl: ${row.tanggal || '-'} | Hasil Evaluasi: ${row.hasilEvaluasi || '-'} | Paraf: ${row.paraf || '-'}`
        )
        .join('\n'),
    ],
  ];
  if (record.home_program) {
    sections.push(['Edukasi & Program Latihan Mandiri', record.home_program]);
  }

  sections.forEach(([heading, bodyText]) => {
    const sec = doc.createElement('div');
    sec.className = 'section';
    const h3 = doc.createElement('h3');
    h3.textContent = heading;
    const p = doc.createElement('p');
    p.textContent = String(bodyText || '-');
    sec.appendChild(h3);
    sec.appendChild(p);
    doc.body.appendChild(sec);
  });

  const footer = doc.createElement('div');
  footer.className = 'footer';
  const fLeft = doc.createElement('div');
  fLeft.textContent = footerCaption;
  const fRight = doc.createElement('div');
  fRight.className = 'footer-right';
  const tStrong = doc.createElement('strong');
  tStrong.textContent = String(therapistName || 'Fisioterapis Mitra');
  fRight.appendChild(tStrong);
  fRight.appendChild(doc.createElement('br'));
  fRight.appendChild(
    doc.createTextNode(strNumber ? `STR: ${String(strNumber)}` : 'Fisioterapis Mitra Resmi')
  );
  footer.appendChild(fLeft);
  footer.appendChild(fRight);
  doc.body.appendChild(footer);

  setTimeout(() => {
    try {
      printWin.focus();
      printWin.print();
    } catch {

    }
  }, 150);
}

function extractOriginObject(candidate) {
  try {
    return globalThis.Origin.from(candidate);
  } catch (err) {
    if (typeof MessageEvent !== 'undefined' && candidate instanceof MessageEvent) {
      return globalThis.Origin.from(candidate.origin);
    }
    throw err;
  }
}

export function isTrustedSameOrigin(candidate) {
  if (typeof window === 'undefined') return false;
  try {
    if ('Origin' in globalThis) {
      const currentOrigin = globalThis.Origin.from(window.self);
      return extractOriginObject(candidate).isSameOrigin(currentOrigin);
    }
    const rawUrl =
      typeof candidate === 'string'
        ? candidate
        : typeof MessageEvent !== 'undefined' && candidate instanceof MessageEvent
          ? candidate.origin
          : candidate?.href ?? '';
    const parsed = new URL(rawUrl);
    return parsed.origin !== 'null' && parsed.origin === window.location.origin;
  } catch {
    return false;
  }
}

export function sanitizeSafeImageUrl(rawImageUrl, maxLength = 350000) {
  const raw = String(rawImageUrl || '').trim();
  if (!raw) return '';
  if (raw.length > maxLength) {
    throw new Error('Ukuran data foto terlalu besar. Gunakan foto berukuran lebih ringkas.');
  }

  if (raw.startsWith('/')) {
    if (
      raw.startsWith('//') ||
      raw.includes('..') ||
      raw.includes('\\') ||
      !/^\/[a-zA-Z0-9._/-]+\.(png|jpe?g|webp|svg)$/i.test(raw)
    ) {
      throw new Error('Path aset foto lokal tidak valid.');
    }
    return raw;
  }

  if (raw.startsWith('data:')) {
    if (!/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(raw)) {
      throw new Error(
        'Format unggahan foto hanya menerima gambar PNG, JPG, atau WebP terkompresi yang aman.'
      );
    }
    return raw;
  }

  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) {
      throw new Error('Tautan foto eksternal wajib menggunakan protokol HTTPS resmi.');
    }
    return parsed.href;
  } catch {
    throw new Error('Format foto profil harus berupa unggahan gambar atau tautan HTTPS yang valid.');
  }
}

const RATE_LIMIT_PREFIX = 'kinetra_sec_rl_';
const WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS_BEFORE_LOCK = 5;
const BASE_LOCK_MS = 60 * 1000;
const MAX_LOCK_MS = 15 * 60 * 1000;

function getRateLimitKey(scope, identifier = 'global') {
  const cleanId = String(identifier || 'global')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9@._-]/g, '')
    .slice(0, 80);
  return `${RATE_LIMIT_PREFIX}${scope}:${cleanId || 'global'}`;
}

function readRateLimitBucket(key) {
  if (typeof window === 'undefined' || !window.sessionStorage) {
    return { count: 0, firstAt: 0, lockedUntil: 0, strikes: 0 };
  }
  try {
    const raw = window.sessionStorage.getItem(key);
    if (!raw) return { count: 0, firstAt: 0, lockedUntil: 0, strikes: 0 };
    const parsed = JSON.parse(raw);
    return {
      count: Number(parsed?.count) || 0,
      firstAt: Number(parsed?.firstAt) || 0,
      lockedUntil: Number(parsed?.lockedUntil) || 0,
      strikes: Number(parsed?.strikes) || 0,
    };
  } catch {
    return { count: 0, firstAt: 0, lockedUntil: 0, strikes: 0 };
  }
}

function writeRateLimitBucket(key, bucket) {
  if (typeof window === 'undefined' || !window.sessionStorage) return;
  try {
    window.sessionStorage.setItem(key, JSON.stringify(bucket));
  } catch {

  }
}

export function assertAuthRateLimitAllowed(scope, identifier = 'global') {
  const key = getRateLimitKey(scope, identifier);
  const now = Date.now();
  const bucket = readRateLimitBucket(key);

  if (bucket.lockedUntil > now) {
    const waitSec = Math.max(1, Math.ceil((bucket.lockedUntil - now) / 1000));
    throw new Error(
      `Terlalu banyak percobaan gagal berturut-turut. Demi keamanan akun, silakan tunggu ${waitSec} detik sebelum mencoba kembali.`
    );
  }

  if (bucket.firstAt && now - bucket.firstAt > WINDOW_MS) {
    writeRateLimitBucket(key, { count: 0, firstAt: now, lockedUntil: 0, strikes: bucket.strikes });
  }
}

export function recordAuthAttemptFailure(scope, identifier = 'global') {
  const key = getRateLimitKey(scope, identifier);
  const now = Date.now();
  const prev = readRateLimitBucket(key);

  const expiredWindow = !prev.firstAt || now - prev.firstAt > WINDOW_MS;
  const nextCount = expiredWindow ? 1 : prev.count + 1;
  const firstAt = expiredWindow ? now : prev.firstAt;

  if (nextCount >= MAX_ATTEMPTS_BEFORE_LOCK) {
    const nextStrikes = prev.strikes + 1;
    const lockDuration = Math.min(MAX_LOCK_MS, BASE_LOCK_MS * 2 ** (nextStrikes - 1));
    writeRateLimitBucket(key, {
      count: 0,
      firstAt: now,
      lockedUntil: now + lockDuration,
      strikes: nextStrikes,
    });
    return;
  }

  writeRateLimitBucket(key, {
    count: nextCount,
    firstAt,
    lockedUntil: 0,
    strikes: prev.strikes,
  });
}

export function clearAuthRateLimit(scope, identifier = 'global') {
  if (typeof window === 'undefined' || !window.sessionStorage) return;
  try {
    window.sessionStorage.removeItem(getRateLimitKey(scope, identifier));
  } catch {

  }
}

const MUTATION_RL_MEMORY = new Map();

export function assertClientMutationRateLimit(
  actionScope,
  { minIntervalMs = 800, maxPerMinute = 12, windowMs = 60000 } = {}
) {
  const cleanScope = String(actionScope || 'mutation')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9:_-]/g, '')
    .slice(0, 60);
  const storageKey = `${RATE_LIMIT_PREFIX}mut:${cleanScope}`;
  const now = Date.now();

  let timestamps = MUTATION_RL_MEMORY.get(storageKey) || null;
  if (!timestamps && typeof window !== 'undefined' && window.sessionStorage) {
    try {
      const parsed = JSON.parse(window.sessionStorage.getItem(storageKey) || '[]');
      if (Array.isArray(parsed)) {
        timestamps = parsed.map(Number).filter((t) => Number.isFinite(t) && t > 0);
      }
    } catch {
      timestamps = [];
    }
  }
  const active = (timestamps || []).filter((ts) => now - ts < windowMs);

  if (active.length > 0 && minIntervalMs > 0) {
    const elapsed = now - active[active.length - 1];
    if (elapsed < minIntervalMs) {
      throw new Error(
        'Permintaan dikirim terlalu berdekatan (Proteksi Rate-Limit Lapis 1). Silakan tunggu sesaat sebelum menekan lagi.'
      );
    }
  }

  if (active.length >= maxPerMinute) {
    const oldest = active[0];
    const waitSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    throw new Error(
      `Batas keamanan aplikasi (Rate-Limit Lapis 1) tercapai: maksimal ${maxPerMinute} aksi per menit. Silakan tunggu ${waitSec} detik.`
    );
  }

  active.push(now);
  MUTATION_RL_MEMORY.set(storageKey, active);
  if (typeof window !== 'undefined' && window.sessionStorage) {
    try {
      window.sessionStorage.setItem(storageKey, JSON.stringify(active));
    } catch {

    }
  }
}

function bytesToBase64Url(uint8Array) {
  let binary = '';
  for (let i = 0; i < uint8Array.length; i += 1) {
    binary += String.fromCharCode(uint8Array[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function decodeBase64UrlJson(segment) {
  const padded = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const jsonStr = atob(padded + '='.repeat(padLen));
  return JSON.parse(jsonStr);
}

export async function deriveComboPasswordHash(email, rawPassword) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const passwordStr = String(rawPassword || '');

  if (passwordStr.length > 128) {
    throw new Error('Panjang kata sandi maksimal 128 karakter.');
  }

  if (typeof window === 'undefined' || !window.crypto?.subtle) {
    throw new Error('Browser tidak mendukung enkripsi Web Crypto API (HTTPS/localhost diperlukan).');
  }

  const encoder = new TextEncoder();
  const saltSeed = encoder.encode(`kinetra-physio-salt-v1:${normalizedEmail}`);
  const saltDigest = new Uint8Array(await window.crypto.subtle.digest('SHA-256', saltSeed));

  const baseKey = await window.crypto.subtle.importKey(
    'raw',
    encoder.encode(passwordStr),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );

  const pbkdf2Bits = await window.crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltDigest,
      iterations: 100000,
      hash: 'SHA-256',
    },
    baseKey,
    256
  );

  const finalSha256 = new Uint8Array(await window.crypto.subtle.digest('SHA-256', pbkdf2Bits));
  return `kp1$${bytesToBase64Url(finalSha256)}`;
}

const ALLOWED_JWT_ALGS = new Set(['HS256', 'RS256', 'ES256', 'EdDSA']);

export function inspectAndValidateJwt(accessToken) {
  if (!accessToken || typeof accessToken !== 'string') {
    return { valid: false, reason: 'missing_token' };
  }

  const parts = accessToken.split('.');
  if (parts.length !== 3 || !parts[2]) {
    return { valid: false, reason: 'malformed_jwt' };
  }

  try {
    const header = decodeBase64UrlJson(parts[0]);
    const payload = decodeBase64UrlJson(parts[1]);

    if (!header?.alg || !ALLOWED_JWT_ALGS.has(String(header.alg))) {
      return { valid: false, reason: 'insecure_alg' };
    }

    const nowSec = Math.floor(Date.now() / 1000);
    if (typeof payload.exp !== 'number' || payload.exp <= nowSec + 10) {
      return { valid: false, reason: 'expired_jwt', expiresAt: payload.exp || 0 };
    }

    if (typeof payload.iat === 'number' && payload.iat > nowSec + 300) {
      return { valid: false, reason: 'future_iat' };
    }

    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!payload.sub || !uuidRegex.test(payload.sub)) {
      return { valid: false, reason: 'invalid_sub' };
    }

    return {
      valid: true,
      sub: payload.sub,
      email: payload.email || null,
      role: payload.role || null,
      aal: payload.aal || 'aal1',
      expiresAt: payload.exp * 1000,
      remainingSeconds: payload.exp - nowSec,
    };
  } catch {
    return { valid: false, reason: 'decode_error' };
  }
}

export const SESSION_MAX_IDLE_MS = 24 * 60 * 60 * 1000;
const LAST_ACTIVITY_STORAGE_KEY = 'kinetra_last_activity_v1';
let lastActivityWriteAt = 0;

export function recordUserActivityTimestamp(userId, force = false) {
  if (typeof window === 'undefined' || !window.localStorage || !userId) return;
  const now = Date.now();
  if (!force && now - lastActivityWriteAt < 5000) return;
  lastActivityWriteAt = now;
  try {
    window.localStorage.setItem(
      LAST_ACTIVITY_STORAGE_KEY,
      JSON.stringify({ userId: String(userId), at: now })
    );
  } catch {

  }
}

export function readUserActivityTimestamp(userId) {
  if (typeof window === 'undefined' || !window.localStorage || !userId) return null;
  try {
    const raw = window.localStorage.getItem(LAST_ACTIVITY_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.userId !== String(userId)) return null;
    const at = Number(parsed?.at);
    return Number.isFinite(at) && at > 0 ? at : null;
  } catch {
    return null;
  }
}

export function isUserIdleExpired(userId, now = Date.now()) {
  const lastAt = readUserActivityTimestamp(userId);
  if (!lastAt) return false;
  return now - lastAt > SESSION_MAX_IDLE_MS;
}

export function clearUserActivityTimestamp() {
  lastActivityWriteAt = 0;
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.removeItem(LAST_ACTIVITY_STORAGE_KEY);
  } catch {

  }
}

export function purgeAllAuthTokensAndSession() {
  lastActivityWriteAt = 0;
  if (typeof window === 'undefined') return;

  const shouldPurgeKey = (key) =>
    !key.startsWith(RATE_LIMIT_PREFIX) &&
    (key.startsWith('kinetra_') ||
      key.startsWith('sb-') ||
      key.includes('supabase.auth.token'));

  try {
    for (let i = window.sessionStorage.length - 1; i >= 0; i -= 1) {
      const key = window.sessionStorage.key(i);
      if (key && shouldPurgeKey(key)) {
        window.sessionStorage.removeItem(key);
      }
    }
  } catch {

  }

  try {
    for (let i = window.localStorage.length - 1; i >= 0; i -= 1) {
      const key = window.localStorage.key(i);
      if (key && shouldPurgeKey(key)) {
        window.localStorage.removeItem(key);
      }
    }
  } catch {

  }

  try {
    const secureAttr = window.location?.protocol === 'https:' ? '; Secure' : '';
    const cookies = document.cookie ? document.cookie.split(';') : [];
    cookies.forEach((cookieStr) => {
      const eqIdx = cookieStr.indexOf('=');
      const name = (eqIdx > -1 ? cookieStr.slice(0, eqIdx) : cookieStr).trim();
      if (shouldPurgeKey(name)) {
        document.cookie = `${name}=; Max-Age=0; path=/; SameSite=Lax${secureAttr}`;
      }
    });
  } catch {

  }
}

const COMMON_WEAK_PASSWORDS = new Set([
  '123456',
  '12345678',
  '123456789',
  '1234567890',
  'password',
  'password123',
  'qwerty123',
  'admin123',
  'kinetra123',
  'abc12345',
  '11111111',
  '00000000',
]);

export function evaluatePasswordStrength(rawPassword, { email = '', fullName = '' } = {}) {
  const raw = String(rawPassword || '');
  const lower = raw.toLowerCase();
  const emailLocal = String(email || '').trim().toLowerCase().split('@')[0] || '';
  const nameTokens = String(fullName || '')
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length >= 3);

  const hasMinLength = raw.length >= 8;
  const hasMaxLength = raw.length <= 128;
  const hasUpper = /[A-Z]/.test(raw);
  const hasLower = /[a-z]/.test(raw);
  const hasDigit = /\d/.test(raw);
  const hasSymbol = /[^A-Za-z0-9\s]/.test(raw);
  const hasNoSpaces = !/\s/.test(raw);
  const notCommon = raw.length > 0 && !COMMON_WEAK_PASSWORDS.has(lower);
  const notContainsIdentity =
    (!emailLocal || emailLocal.length < 3 || !lower.includes(emailLocal)) &&
    nameTokens.every((token) => !lower.includes(token));

  const checks = [
    { key: 'length', label: 'Minimal 8 karakter', passed: hasMinLength && hasMaxLength },
    { key: 'upper', label: 'Minimal 1 huruf besar (A–Z)', passed: hasUpper },
    { key: 'lower', label: 'Minimal 1 huruf kecil (a–z)', passed: hasLower },
    { key: 'digit', label: 'Minimal 1 angka (0–9)', passed: hasDigit },
    { key: 'symbol', label: 'Minimal 1 simbol (!@#$%^&* dll.)', passed: hasSymbol },
    { key: 'nospace', label: 'Tidak mengandung spasi', passed: hasNoSpaces },
    { key: 'identity', label: 'Tidak mengandung nama/email & sandi umum', passed: notCommon && notContainsIdentity },
  ];

  const passedCount = checks.filter((c) => c.passed).length;
  const allPassed = passedCount === checks.length;
  return { checks, passedCount, totalCount: checks.length, allPassed };
}

export function validateNewPasswordSecurity(
  newRawPassword,
  { email = '', fullName = '', currentRawPassword = '' } = {}
) {
  const raw = String(newRawPassword || '');
  if (!raw) {
    throw new Error('Kata sandi baru wajib diisi.');
  }
  if (raw.includes('\0') || detectSqlInjectionAttempt(raw)) {
    throw new Error('Kata sandi mengandung karakter tidak aman dan ditolak oleh sistem.');
  }
  if (currentRawPassword && raw === String(currentRawPassword)) {
    throw new Error('Kata sandi baru tidak boleh sama dengan kata sandi lama.');
  }
  if (raw.length < 8) {
    throw new Error('Kata sandi baru wajib minimal 8 karakter.');
  }
  if (raw.length > 128) {
    throw new Error('Kata sandi baru maksimal 128 karakter.');
  }
  if (/\s/.test(raw)) {
    throw new Error('Kata sandi baru tidak boleh mengandung spasi.');
  }
  if (!/[A-Z]/.test(raw) || !/[a-z]/.test(raw) || !/\d/.test(raw) || !/[^A-Za-z0-9\s]/.test(raw)) {
    throw new Error(
      'Kata sandi baru wajib mengandung huruf besar, huruf kecil, angka, dan simbol.'
    );
  }
  const lower = raw.toLowerCase();
  if (COMMON_WEAK_PASSWORDS.has(lower)) {
    throw new Error('Kata sandi terlalu umum dan mudah ditebak. Gunakan kombinasi yang lebih kuat.');
  }
  const emailLocal = String(email || '').trim().toLowerCase().split('@')[0] || '';
  if (emailLocal.length >= 3 && lower.includes(emailLocal)) {
    throw new Error('Kata sandi baru tidak boleh mengandung nama email akun Anda.');
  }
  const nameTokens = String(fullName || '')
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length >= 3);
  if (nameTokens.some((token) => lower.includes(token))) {
    throw new Error('Kata sandi baru tidak boleh mengandung nama akun Anda.');
  }
  return true;
}

export function mapPasswordUpdateErrorMessage(err, fallbackMsg = 'Gagal memperbarui kata sandi.') {
  const msg = String(err?.message || '');
  if (/same password|different from the old password|tidak boleh sama/i.test(msg)) {
    return 'Kata sandi baru tidak boleh sama dengan kata sandi lama.';
  }
  if (/weak|strength|pwned/i.test(msg)) {
    return 'Kata sandi terlalu lemah. Gunakan kombinasi huruf besar, huruf kecil, angka, dan simbol.';
  }
  return msg || fallbackMsg;
}
