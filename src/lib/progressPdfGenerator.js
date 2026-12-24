import {
  MORSE_FALL_RISK_ITEMS,
  calculateFallRiskSummary,
  normalizeSoapDetailFromRecord,
} from './soapFormSchema';

let cachedLogoData = null;
let cachedLogoPromise = null;

function loadWebIconDataUrl() {
  if (cachedLogoData) return Promise.resolve(cachedLogoData);
  if (cachedLogoPromise) return cachedLogoPromise;
  if (typeof window === 'undefined' || typeof Image === 'undefined') {
    return Promise.resolve(null);
  }

  cachedLogoPromise = new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const cleanup = () => {
      img.onload = null;
      img.onerror = null;
    };
    img.onload = () => {
      try {
        const w = img.naturalWidth || 256;
        const h = img.naturalHeight || 256;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          cachedLogoPromise = null;
          cleanup();
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        cachedLogoData = {
          dataUrl: canvas.toDataURL('image/png'),
          width: w,
          height: h,
        };
        cleanup();
        resolve(cachedLogoData);
      } catch {
        cachedLogoPromise = null;
        cleanup();
        resolve(null);
      }
    };
    img.onerror = () => {
      cachedLogoPromise = null;
      cleanup();
      resolve(null);
    };
    img.src = `${window.location.origin}/icon.png`;
  });

  return cachedLogoPromise;
}

function cleanPdfText(value) {
  return String(value ?? '-')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim();
}

function slugifyFilePart(value) {
  return (
    String(value || 'pasien')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'pasien'
  );
}

function formatDateIdSafe(isoStr) {
  if (!isoStr) return '-';
  const parts = String(isoStr).slice(0, 10).split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return String(isoStr);
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export async function downloadCustomerProgressPdf({
  records,
  patientName = 'Pasien Kinetra',
  serviceName = 'Fisioterapi Homecare',
  therapistName = 'Mitra Fisioterapis',
  strNumber = '',
  programStatusLabel = '',
}) {
  const list = Array.isArray(records) ? [...records] : [];
  if (list.length === 0) {
    throw new Error('Pilih minimal 1 catatan sesi untuk diunduh sebagai PDF.');
  }

  list.sort((a, b) => {
    const numDiff = Number(a.session_number ?? 0) - Number(b.session_number ?? 0);
    if (numDiff !== 0) return numDiff;
    return String(a.session_date || '').localeCompare(String(b.session_date || ''));
  });

  const firstRec = list[0];
  const resolvedPatientName =
    list.length === 1 && firstRec?.patient_name ? firstRec.patient_name : patientName;
  const resolvedServiceName =
    list.length === 1 && firstRec?.service_name ? firstRec.service_name : serviceName;
  const resolvedTherapistName =
    list.length === 1 && firstRec?._therapistName ? firstRec._therapistName : therapistName;
  const resolvedStrNumber =
    list.length === 1 && firstRec?._strNumber !== undefined ? firstRec._strNumber : strNumber;

  const [{ jsPDF }, logoAsset] = await Promise.all([
    import('jspdf'),
    loadWebIconDataUrl(),
  ]);

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 16;
  const contentWidth = pageWidth - marginX * 2;
  const bottomLimit = pageHeight - 18;
  let y = 16;

  const ensureSpace = (neededMm) => {
    if (y + neededMm > bottomLimit) {
      doc.addPage();
      y = 18;
    }
  };

  doc.setFillColor(15, 118, 110);
  doc.roundedRect(marginX, y, contentWidth, 22, 3, 3, 'F');

  let titleStartX = marginX + 5;
  if (logoAsset?.dataUrl) {
    const boxSize = 15;
    const boxX = marginX + 4;
    const boxY = y + 3.5;
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(boxX, boxY, boxSize, boxSize, 2.2, 2.2, 'F');

    const pad = 1.3;
    const maxDim = boxSize - pad * 2;
    const ratio = logoAsset.width / Math.max(1, logoAsset.height);
    let drawW = maxDim;
    let drawH = maxDim / ratio;
    if (drawH > maxDim) {
      drawH = maxDim;
      drawW = maxDim * ratio;
    }
    const imgX = boxX + (boxSize - drawW) / 2;
    const imgY = boxY + (boxSize - drawH) / 2;
    doc.addImage(logoAsset.dataUrl, 'PNG', imgX, imgY, drawW, drawH);
    titleStartX = boxX + boxSize + 4;
  }

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('KINETRA PHYSIOTHERAPY', titleStartX, y + 9.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    'Dokumen Rekam Medis Fisioterapi Homecare',
    titleStartX,
    y + 15.8
  );
  y += 28;

  const showProgramStatus = Boolean(programStatusLabel && programStatusLabel !== '-');
  const metaBoxHeight = showProgramStatus ? 29 : 23.5;

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(marginX, y, contentWidth, metaBoxHeight, 2.5, 2.5, 'FD');
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(9);

  const printedAt = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date());

  doc.setFont('helvetica', 'bold');
  doc.text('Nama Pasien:', marginX + 4, y + 6.5);
  doc.setFont('helvetica', 'normal');
  doc.text(cleanPdfText(resolvedPatientName).slice(0, 40), marginX + 28, y + 6.5);

  doc.setFont('helvetica', 'bold');
  doc.text('Layanan:', marginX + contentWidth / 2, y + 6.5);
  doc.setFont('helvetica', 'normal');
  doc.text(cleanPdfText(resolvedServiceName).slice(0, 36), marginX + contentWidth / 2 + 17, y + 6.5);

  doc.setFont('helvetica', 'bold');
  doc.text('Fisioterapis:', marginX + 4, y + 13);
  doc.setFont('helvetica', 'normal');
  const therapistLine = resolvedStrNumber
    ? `${cleanPdfText(resolvedTherapistName)} (STR: ${cleanPdfText(resolvedStrNumber)})`
    : cleanPdfText(resolvedTherapistName);
  doc.text(therapistLine.slice(0, 44), marginX + 28, y + 13);

  doc.setFont('helvetica', 'bold');
  doc.text('Cakupan:', marginX + contentWidth / 2, y + 13);
  doc.setFont('helvetica', 'normal');
  const scopeLabel =
    list.length === 1
      ? firstRec._isPackage
        ? `Paket Sesi Ke-${firstRec.session_number || 1} (${formatDateIdSafe(firstRec.session_date)})`
        : `${formatDateIdSafe(firstRec.session_date)}`
      : `Batch ${list.length} Catatan (${printedAt})`;
  doc.text(scopeLabel.slice(0, 38), marginX + contentWidth / 2 + 17, y + 13);

  if (showProgramStatus) {
    doc.setFont('helvetica', 'bold');
    doc.text('Status Program:', marginX + 4, y + 19.5);
    doc.setFont('helvetica', 'normal');
    doc.text(cleanPdfText(programStatusLabel).slice(0, 50), marginX + 32, y + 19.5);
    doc.setFont('helvetica', 'bold');
    doc.text('Dicetak:', marginX + contentWidth / 2, y + 19.5);
    doc.setFont('helvetica', 'normal');
    doc.text(printedAt, marginX + contentWidth / 2 + 17, y + 19.5);
  } else {
    doc.setFont('helvetica', 'bold');
    doc.text('Tanggal Cetak:', marginX + 4, y + 19.5);
    doc.setFont('helvetica', 'normal');
    doc.text(printedAt, marginX + 30, y + 19.5);
  }

  y += metaBoxHeight + 6;

  const drawTextBlock = (
    label,
    rawBody,
    { bgRgb = null, borderRgb = [226, 232, 240], titleRgb = [15, 118, 110] } = {}
  ) => {
    const bodyText = cleanPdfText(rawBody || '-');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    const wrapped = doc.splitTextToSize(bodyText, contentWidth - 8);
    const lineHeight = 4.3;
    const blockHeight = 8.5 + wrapped.length * lineHeight;

    ensureSpace(blockHeight + 2.5);

    if (bgRgb) {
      doc.setFillColor(bgRgb[0], bgRgb[1], bgRgb[2]);
      doc.setDrawColor(borderRgb[0], borderRgb[1], borderRgb[2]);
      doc.roundedRect(marginX, y, contentWidth, blockHeight, 2, 2, 'FD');
    } else {
      doc.setDrawColor(borderRgb[0], borderRgb[1], borderRgb[2]);
      doc.roundedRect(marginX, y, contentWidth, blockHeight, 2, 2, 'S');
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(titleRgb[0], titleRgb[1], titleRgb[2]);
    doc.text(label, marginX + 4, y + 5.2);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(30, 41, 59);
    doc.text(wrapped, marginX + 4, y + 9.8);

    y += blockHeight + 2.5;
  };

  list.forEach((rec, idx) => {
    ensureSpace(34);

    doc.setFillColor(240, 253, 250);
    doc.setDrawColor(153, 246, 228);
    doc.roundedRect(marginX, y, contentWidth, 9.5, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(15, 118, 110);
    const sessionHeaderTitle = rec._isPackage
      ? `Paket Sesi Ke-${rec.session_number || 1}  •  ${formatDateIdSafe(rec.session_date)}`
      : `Rekam Medis  •  ${formatDateIdSafe(rec.session_date)}`;
    doc.text(sessionHeaderTitle, marginX + 4, y + 6.2);
    y += 12;

    if (list.length > 1) {
      const recTherapist = rec._therapistName || resolvedTherapistName;
      const recStr = rec._strNumber || resolvedStrNumber;
      drawTextBlock(
        'Informasi Sesi & Fisioterapis Pemeriksa',
        `Pasien: ${cleanPdfText(rec.patient_name || resolvedPatientName)} | Layanan: ${cleanPdfText(rec.service_name || resolvedServiceName)} | Terapis: ${cleanPdfText(recTherapist)}${recStr ? ` (STR: ${cleanPdfText(recStr)})` : ''}`
      );
    }

    const d = normalizeSoapDetailFromRecord(rec);
    const fallRisk = calculateFallRiskSummary(d.risikoJatuh);

    drawTextBlock(
      'IDENTITAS PASIEN',
      [
        `Nama: ${d.identitas.nama || rec.patient_name || '-'}   |   No. RM: ${d.identitas.noRm || '-'}`,
        `Tanggal Lahir: ${d.identitas.tanggalLahir || '-'}   |   Umur: ${d.identitas.umur || '-'} (${d.identitas.jenisKelamin || 'L'})`,
        `Alamat: ${d.identitas.alamat || '-'}   |   Pekerjaan: ${d.identitas.pekerjaan || '-'}`,
      ].join('\n')
    );

    drawTextBlock(
      'ANAMNESIS (Subjective)',
      [
        `1. Keluhan utama: ${d.anamnesis.keluhanUtama || '-'}`,
        `2. Riwayat Penyakit Sekarang: ${d.anamnesis.riwayatPenyakitSekarang || '-'}`,
        `3. Riwayat Penyakit Dahulu: ${d.anamnesis.riwayatPenyakitDahulu || '-'}`,
        `4. Riwayat Penyakit Keluarga: ${d.anamnesis.riwayatPenyakitKeluarga || '-'}`,
        `5. Riwayat Penggunaan Obat: ${d.anamnesis.riwayatPenggunaanObat || '-'}`,
        `6. Riwayat Alergi: ${d.anamnesis.riwayatAlergi || '-'}`,
      ].join('\n')
    );

    drawTextBlock(
      'VITAL SIGN',
      [
        `Nadi: ${d.vitalSign.nadi || '-'}   |   Suhu: ${d.vitalSign.suhu || '-'}   |   Tensi: ${d.vitalSign.tensi || '-'}`,
        `Frekuensi Nafas: ${d.vitalSign.frekuensiNafas || '-'}   |   Berat Badan: ${d.vitalSign.beratBadan || '-'}   |   Tinggi Badan: ${d.vitalSign.tinggiBadan || '-'}`,
      ].join('\n')
    );

    const markerSummary = (d.bodyChart?.markers || [])
      .map((mk, mIdx) => `#${mIdx + 1} [${String(mk.view || '').toUpperCase()}]: ${mk.label}`)
      .join('; ');
    drawTextBlock(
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
        .join('\n')
    );

    drawTextBlock(
      'PEMERIKSAAN NYERI (VAS/VDS/NPRS)',
      [
        `Nyeri Diam: ${d.pemeriksaanNyeri.nyeriDiam || '-'}   |   Nyeri Tekan: ${d.pemeriksaanNyeri.nyeriTekan || '-'}   |   Nyeri Gerak: ${d.pemeriksaanNyeri.nyeriGerak || '-'}`,
        `Faktor Pemberat / Peringan: ${d.pemeriksaanNyeri.faktorPemberatPeringan || '-'}`,
        `Deskripsi Nyeri: ${d.pemeriksaanNyeri.deskripsiNyeri || '-'}`,
        `Waktu / Onset Nyeri: ${d.pemeriksaanNyeri.waktuOnsetNyeri || '-'}`,
      ].join('\n')
    );

    drawTextBlock(
      'HASIL PEMERIKSAAN PENUNJANG (Rontgen / MRI / EMG / CT-Scan / Lab)',
      d.penunjang || rec.supporting_exam || '-'
    );

    drawTextBlock(
      'PEMERIKSAAN KOGNITIF, PSIKOLOGI & KHUSUS LAIN',
      [
        `Pemeriksaan Kognitif: ${d.kognitifPsikologi.pemeriksaanKognitif || '-'}`,
        `Pemeriksaan Psikologi: ${d.kognitifPsikologi.pemeriksaanPsikologi || '-'}`,
        `Pemeriksaan Khusus Lain: ${d.pemeriksaanKhususLain || '-'}`,
      ].join('\n')
    );

    const morseLines = MORSE_FALL_RISK_ITEMS.map((item) => {
      const score = Number(d.risikoJatuh?.[item.key] ?? 0);
      const opt = item.options.find((o) => o.score === score) || item.options[0];
      return `${item.no}. ${item.question}: ${opt.label} (Skor ${score})`;
    });
    morseLines.push(`Total Skor Risiko Jatuh: ${fallRisk.total} — Kategori ${fallRisk.kategori} (${fallRisk.rentang})`);
    drawTextBlock('PENILAIAN RISIKO JATUH', morseLines.join('\n'));

    drawTextBlock(
      'KODE DAN KETERANGAN PEMERIKSAAN ICF',
      [
        `Body structures: ${d.icf.bodyStructures || '-'}`,
        `Body functions: ${d.icf.bodyFunctions || '-'}`,
        `Activities and participation: ${d.icf.activitiesParticipation || '-'}`,
        `Environmental factors: ${d.icf.environmentalFactors || '-'}`,
      ].join('\n')
    );

    drawTextBlock(
      'DIAGNOSA FISIOTERAPI (Assessment)',
      [
        `Impairment: ${d.diagnosaFisioterapi.impairment || '-'}`,
        `Functional Limitation: ${d.diagnosaFisioterapi.functionalLimitation || '-'}`,
        `Participation Restriction: ${d.diagnosaFisioterapi.participationRestriction || '-'}`,
      ].join('\n')
    );

    drawTextBlock(
      'RENCANA INTERVENSI FISIOTERAPI (Plan)',
      d.rencanaIntervensi.map((item, rIdx) => `${rIdx + 1}. ${item || '-'}`).join('\n')
    );

    drawTextBlock(
      'PELAKSANAAN INTERVENSI FISIOTERAPI',
      d.pelaksanaanIntervensi
        .map(
          (row, rIdx) =>
            `${row.no || rIdx + 1}. Tgl: ${row.tanggal || '-'} | Intervensi: ${row.intervensi || '-'} | Paraf: ${row.paraf || '-'}`
        )
        .join('\n')
    );

    drawTextBlock(
      'EVALUASI INTERVENSI FISIOTERAPI',
      d.evaluasiIntervensi
        .map(
          (row, rIdx) =>
            `${rIdx + 1}. Tgl: ${row.tanggal || '-'} | Hasil Evaluasi: ${row.hasilEvaluasi || '-'} | Paraf: ${row.paraf || '-'}`
        )
        .join('\n')
    );

    if (rec.home_program) {
      drawTextBlock(
        'Edukasi & Program Latihan Mandiri di Rumah',
        rec.home_program,
        {
          bgRgb: [236, 253, 245],
          borderRgb: [167, 243, 208],
          titleRgb: [17, 94, 89],
        }
      );
    }

    if (idx < list.length - 1) {
      y += 4;
    }
  });

  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      'Dokumen medis resmi pasien — Kinetra Physiotherapy Surabaya',
      marginX,
      pageHeight - 9
    );
    doc.text(`Halaman ${p} dari ${totalPages}`, pageWidth - marginX, pageHeight - 9, {
      align: 'right',
    });
  }

  const patientSlug = slugifyFilePart(resolvedPatientName);
  const fileName =
    list.length === 1
      ? firstRec._isPackage
        ? `Kinetra-Rekam-Medis-Sesi-${firstRec.session_number || 1}-${patientSlug}.pdf`
        : `Kinetra-Rekam-Medis-${slugifyFilePart(firstRec.session_date)}-${patientSlug}.pdf`
      : `Kinetra-Rekam-Medis-Batch-${list.length}-Catatan-${patientSlug}.pdf`;

  doc.save(fileName);
  return fileName;
}
