import { jsPDF } from 'jspdf';

function cleanPdfText(value) {
  return String(value ?? '-')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim();
}

function slugifyFilePart(value) {
  return String(value || 'pasien')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'pasien';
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

export function downloadCustomerProgressPdf({
  records,
  patientName = 'Pasien Kinetra',
  serviceName = 'Fisioterapi Homecare',
  therapistName = 'Tim Fisioterapis Kinetra',
  programStatusLabel = '-',
}) {
  const list = Array.isArray(records) ? [...records] : [];
  if (list.length === 0) {
    throw new Error('Pilih minimal 1 catatan sesi untuk diunduh sebagai PDF.');
  }

  list.sort((a, b) => {
    const numDiff = Number(a.session_number || 1) - Number(b.session_number || 1);
    if (numDiff !== 0) return numDiff;
    return String(a.session_date || '').localeCompare(String(b.session_date || ''));
  });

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
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('KINETRA PHYSIOTHERAPY', marginX + 5, y + 9);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    'Laporan Progres Pemulihan & Panduan Latihan Mandiri (Home Exercise Program)',
    marginX + 5,
    y + 15.5
  );
  y += 28;

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(marginX, y, contentWidth, 24, 2.5, 2.5, 'FD');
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
  doc.text(cleanPdfText(patientName).slice(0, 42), marginX + 28, y + 6.5);

  doc.setFont('helvetica', 'bold');
  doc.text('Layanan:', marginX + contentWidth / 2, y + 6.5);
  doc.setFont('helvetica', 'normal');
  doc.text(cleanPdfText(serviceName).slice(0, 38), marginX + contentWidth / 2 + 18, y + 6.5);

  doc.setFont('helvetica', 'bold');
  doc.text('Fisioterapis:', marginX + 4, y + 13);
  doc.setFont('helvetica', 'normal');
  doc.text(cleanPdfText(therapistName).slice(0, 42), marginX + 28, y + 13);

  doc.setFont('helvetica', 'bold');
  doc.text('Status Program:', marginX + contentWidth / 2, y + 13);
  doc.setFont('helvetica', 'normal');
  doc.text(cleanPdfText(programStatusLabel).slice(0, 34), marginX + contentWidth / 2 + 27, y + 13);

  doc.setFont('helvetica', 'bold');
  doc.text('Cakupan Dokumen:', marginX + 4, y + 19.5);
  doc.setFont('helvetica', 'normal');
  const scopeLabel =
    list.length === 1
      ? list[0]._isPackage
        ? `Paket Sesi Ke-${list[0].session_number || 1} (${formatDateIdSafe(list[0].session_date)})`
        : `Kunjungan ${formatDateIdSafe(list[0].session_date)}`
      : `Batch ${list.length} Catatan Evaluasi (Dicetak: ${printedAt})`;
  doc.text(scopeLabel, marginX + 36, y + 19.5);
  y += 30;

  const drawTextBlock = (label, rawBody, { bgRgb = null, borderRgb = [226, 232, 240], titleRgb = [15, 118, 110] } = {}) => {
    const bodyText = cleanPdfText(rawBody || '-');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    const wrapped = doc.splitTextToSize(bodyText, contentWidth - 8);
    const lineHeight = 4.6;
    const blockHeight = 9 + wrapped.length * lineHeight;

    ensureSpace(blockHeight + 3);

    if (bgRgb) {
      doc.setFillColor(bgRgb[0], bgRgb[1], bgRgb[2]);
      doc.setDrawColor(borderRgb[0], borderRgb[1], borderRgb[2]);
      doc.roundedRect(marginX, y, contentWidth, blockHeight, 2, 2, 'FD');
    } else {
      doc.setDrawColor(borderRgb[0], borderRgb[1], borderRgb[2]);
      doc.roundedRect(marginX, y, contentWidth, blockHeight, 2, 2, 'S');
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(titleRgb[0], titleRgb[1], titleRgb[2]);
    doc.text(label, marginX + 4, y + 5.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(30, 41, 59);
    doc.text(wrapped, marginX + 4, y + 10.5);

    y += blockHeight + 3;
  };

  list.forEach((rec, idx) => {
    ensureSpace(28);

    doc.setFillColor(240, 253, 250);
    doc.setDrawColor(153, 246, 228);
    doc.roundedRect(marginX, y, contentWidth, 9.5, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(15, 118, 110);
    const sessionHeaderTitle = rec._isPackage
      ? `Sesi Ke-${rec.session_number || 1}  •  ${formatDateIdSafe(rec.session_date)}`
      : `Evaluasi & Latihan  •  ${formatDateIdSafe(rec.session_date)}`;
    doc.text(sessionHeaderTitle, marginX + 4, y + 6.2);

    doc.setFontSize(9);
    doc.setTextColor(51, 65, 85);
    doc.text(
      `Skala Nyeri (VAS): ${rec.pain_scale ?? '-'}/10`,
      pageWidth - marginX - 4,
      y + 6.2,
      { align: 'right' }
    );
    y += 12.5;

    drawTextBlock('Evaluasi Fisioterapis (Assessment)', rec.soap_assessment);
    drawTextBlock('Program & Intervensi Terapi (Plan)', rec.soap_plan);

    if (rec.home_program) {
      drawTextBlock(
        'Panduan Latihan Mandiri di Rumah (Home Exercise Program)',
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
      'Dokumen resmi progres pasien — Kinetra Physiotherapy Surabaya',
      marginX,
      pageHeight - 9
    );
    doc.text(`Halaman ${p} dari ${totalPages}`, pageWidth - marginX, pageHeight - 9, {
      align: 'right',
    });
  }

  const patientSlug = slugifyFilePart(patientName);
  const fileName =
    list.length === 1
      ? list[0]._isPackage
        ? `Kinetra-Progres-Sesi-${list[0].session_number || 1}-${patientSlug}.pdf`
        : `Kinetra-Progres-${slugifyFilePart(list[0].session_date)}-${patientSlug}.pdf`
      : `Kinetra-Progres-Batch-${list.length}-Catatan-${patientSlug}.pdf`;

  doc.save(fileName);
  return fileName;
}
