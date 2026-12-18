import { supabase, isSupabaseConfigured, getSupabaseConfigErrorMessage } from './supabaseClient';
import {
  assertClientMutationRateLimit,
  assertSafeDatabaseText,
  detectSqlInjectionAttempt,
  sanitizeSafeImageUrl,
  sanitizeTextInput,
} from './securityUtils';
import { isValidWhatsappNumber, normalizeWhatsappNumber } from './therapistAuth';
import {
  broadcastCrossTabPing,
  broadcastRowChange,
  markLocalMutation,
} from './globalRealtimeHub';
import { buildSoapLegacyColumns, createEmptySoapDetail } from './soapFormSchema';

function ensureClient() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error(getSupabaseConfigErrorMessage());
  }
  return supabase;
}

function isMissingTableOrColumnError(err) {
  if (!err) return false;
  const code = String(err.code || '');
  const msg = String(err.message || '');
  return (
    code === '42P01' ||
    code === '42703' ||
    code === 'PGRST204' ||
    code === 'PGRST205' ||
    /does not exist|Could not find the .* in the schema cache/i.test(msg)
  );
}

export async function submitPublicBookingToDatabase({
  customerId = null,
  whatsapp = '',
  fullName,
  age,
  gender,
  fullAddress,
  occupation,
  selectedService,
  bookingDate,
  bookingTime,
  practitioner,
  chiefComplaint,
  allergyNotes,
}) {
  if (!isSupabaseConfigured || !supabase) {
    return { saved: false, reason: 'unconfigured' };
  }

  try {
    assertClientMutationRateLimit('public_booking_create', { minIntervalMs: 1500, maxPerMinute: 5 });
  } catch (rlErr) {
    return { saved: false, reason: rlErr.message };
  }

  if (
    detectSqlInjectionAttempt(fullName) ||
    detectSqlInjectionAttempt(fullAddress) ||
    detectSqlInjectionAttempt(chiefComplaint) ||
    detectSqlInjectionAttempt(allergyNotes)
  ) {
    return { saved: false, reason: 'blocked_sqli' };
  }

  const cleanWa =
    whatsapp && !detectSqlInjectionAttempt(whatsapp) ? normalizeWhatsappNumber(whatsapp) : '';

  const payload = {
    ...(customerId ? { customer_id: customerId } : {}),
    patient_name: sanitizeTextInput(fullName, 120),
    patient_age: sanitizeTextInput(age, 30) || '-',
    patient_gender: gender === 'Perempuan' ? 'Perempuan' : 'Laki-laki',
    patient_whatsapp: cleanWa,
    patient_address: sanitizeTextInput(fullAddress, 350) || 'Surabaya',
    patient_occupation: sanitizeTextInput(occupation, 100) || '-',
    service_name: sanitizeTextInput(selectedService, 140),
    booking_date: bookingDate,
    booking_time: bookingTime || '09:00',
    practitioner_name: sanitizeTextInput(practitioner, 140),
    chief_complaint: sanitizeTextInput(chiefComplaint, 500) || '-',
    medical_history: sanitizeTextInput(allergyNotes, 500) || 'Tidak ada',
    status: 'pending',
    source: 'website',
  };

  const { error } = await supabase.from('bookings').insert(payload);
  if (error) {
    return { saved: false, reason: error.message };
  }
  return { saved: true };
}

export const DEFAULT_AVAILABILITY = {
  availability_status: 'available',
  active_days: ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'],
  start_time: '08:00',
  end_time: '20:00',
  max_daily_visits: 5,
  coverage_area: 'Surabaya (Homecare)',
  notes: '',
};

export async function fetchTherapistPortalBundle(therapistId) {
  const client = ensureClient();

  const [bookingsRes, patientsRes, recordsRes, availRes, profileRes, cvRes] = await Promise.all([
    client
      .from('bookings')
      .select('*')
      .eq('therapist_id', therapistId)
      .order('booking_date', { ascending: true })
      .order('booking_time', { ascending: true }),
    client
      .from('patients')
      .select('*')
      .eq('therapist_id', therapistId)
      .order('updated_at', { ascending: false }),
    client
      .from('medical_records')
      .select('*')
      .eq('therapist_id', therapistId)
      .order('session_date', { ascending: false })
      .order('created_at', { ascending: false }),
    client.from('therapist_availability').select('*').eq('therapist_id', therapistId).maybeSingle(),
    client.from('therapist_profiles').select('*').eq('id', therapistId).maybeSingle(),
    client.from('therapist_cvs').select('*').eq('therapist_id', therapistId).maybeSingle(),
  ]);

  const schemaNeedsMigration = [
    bookingsRes.error,
    patientsRes.error,
    recordsRes.error,
    availRes.error,
    cvRes.error,
  ].some((err) => isMissingTableOrColumnError(err));

  const bookingsList = bookingsRes.data || [];
  const customerIds = Array.from(
    new Set(bookingsList.map((b) => b.customer_id).filter(Boolean))
  );
  const customerBirthDateMap = new Map();
  const customerLandmarkMap = new Map();
  if (customerIds.length > 0) {
    try {
      const { data: custRows } = await client
        .from('customer_profiles')
        .select('id, birth_date, landmark')
        .in('id', customerIds);
      (custRows || []).forEach((row) => {
        if (row?.id && row?.birth_date) {
          customerBirthDateMap.set(row.id, row.birth_date);
        }
        if (row?.id && row?.landmark) {
          customerLandmarkMap.set(row.id, row.landmark);
        }
      });
    } catch {

    }
  }

  const enrichedBookings = bookingsList.map((b) => {
    const extra = {};
    if (b.customer_id && customerBirthDateMap.has(b.customer_id)) {
      extra._customerBirthDate = customerBirthDateMap.get(b.customer_id);
    }
    if (b.customer_id && customerLandmarkMap.has(b.customer_id)) {
      extra._customerLandmark = customerLandmarkMap.get(b.customer_id);
    }
    return Object.keys(extra).length > 0 ? { ...b, ...extra } : b;
  });

  return {
    schemaNeedsMigration,
    bookings: enrichedBookings,
    patients: patientsRes.data || [],
    medicalRecords: recordsRes.data || [],
    availability: availRes.data || { ...DEFAULT_AVAILABILITY, therapist_id: therapistId },
    profile: profileRes.data || null,
    cv: cvRes.data || null,
  };
}

export async function createManualBooking(therapistId, practitionerName, form) {
  assertClientMutationRateLimit('therapist_booking_write', { minIntervalMs: 600, maxPerMinute: 15 });
  const patientName = assertSafeDatabaseText('Nama Pasien', form.patientName, 120);
  const patientAge = assertSafeDatabaseText('Umur Pasien', form.patientAge || '-', 30);
  const patientAddress = assertSafeDatabaseText('Alamat Rumah', form.patientAddress || 'Surabaya', 350);
  const patientLandmark = assertSafeDatabaseText('Patokan Lokasi', form.patientLandmark || '', 250);
  const patientOccupation = assertSafeDatabaseText('Pekerjaan', form.patientOccupation || '-', 100);
  const serviceName = assertSafeDatabaseText('Kategori Layanan', form.serviceName, 140);
  const chiefComplaint = assertSafeDatabaseText('Keluhan Utama', form.chiefComplaint || '-', 500);
  const medicalHistory = assertSafeDatabaseText(
    'Riwayat Medis / Alergi',
    form.medicalHistory || 'Tidak ada',
    500
  );

  let cleanWa = '';
  if (form.patientWhatsapp && String(form.patientWhatsapp).trim()) {
    if (detectSqlInjectionAttempt(form.patientWhatsapp)) {
      throw new Error('Nomor WhatsApp pasien ditolak oleh proteksi keamanan.');
    }
    cleanWa = normalizeWhatsappNumber(form.patientWhatsapp);
  }

  if (patientName.length < 2) {
    throw new Error('Nama lengkap pasien wajib diisi minimal 2 karakter.');
  }
  if (!form.bookingDate) {
    throw new Error('Tanggal kunjungan wajib dipilih.');
  }

  const insertPayload = {
    therapist_id: therapistId,
    patient_name: patientName,
    patient_age: patientAge || '-',
    patient_gender: form.patientGender === 'Perempuan' ? 'Perempuan' : 'Laki-laki',
    patient_whatsapp: cleanWa,
    patient_address: patientAddress || 'Surabaya',
    ...(patientLandmark ? { patient_landmark: patientLandmark } : {}),
    patient_occupation: patientOccupation || '-',
    service_name: serviceName,
    booking_date: form.bookingDate,
    booking_time: form.bookingTime || '09:00',
    practitioner_name: sanitizeTextInput(practitionerName, 140),
    chief_complaint: chiefComplaint || '-',
    medical_history: medicalHistory || 'Tidak ada',
    booking_type: 'single',
    session_number: 1,
    total_sessions: 1,
    status: form.status || 'confirmed',
    source: 'manual',
  };

  const client = ensureClient();

  let { data, error } = await client
    .from('bookings')
    .insert(insertPayload)
    .select('*')
    .single();

  if (error && isMissingTableOrColumnError(error) && insertPayload.patient_landmark) {
    const { patient_landmark: _ignoredLandmark, ...fallbackInsert } = insertPayload;
    const retryRes = await client
      .from('bookings')
      .insert(fallbackInsert)
      .select('*')
      .single();
    data = retryRes.data;
    error = retryRes.error;
  }

  if (error) {
    if (isMissingTableOrColumnError(error)) {
      throw new Error('Tabel bookings belum aktif di Supabase. Jalankan file supabase/schema.sql di SQL Editor terlebih dahulu.');
    }
    throw new Error(error.message || 'Gagal menyimpan jadwal kunjungan.');
  }
  broadcastRowChange('bookings', 'INSERT', data, null);
  return data;
}

export async function updateBookingStatus(therapistId, bookingId, nextStatus) {
  const client = ensureClient();
  const allowed = ['pending', 'confirmed', 'completed', 'rescheduled', 'cancelled'];
  if (!allowed.includes(nextStatus)) {
    throw new Error('Status kunjungan tidak valid.');
  }
  markLocalMutation(`booking:${bookingId}:status:${nextStatus}`);

  const { data, error } = await client
    .from('bookings')
    .update({
      status: nextStatus,
      therapist_id: therapistId,
    })
    .eq('id', bookingId)
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message || 'Gagal memperbarui status booking.');
  }
  broadcastRowChange('bookings', 'UPDATE', data, { id: bookingId });
  return data;
}

export async function rescheduleBookingByTherapist(
  therapistId,
  bookingId,
  { bookingDate, bookingTime, therapistNotes = '' }
) {
  assertClientMutationRateLimit('therapist_reschedule', { minIntervalMs: 700, maxPerMinute: 12 });
  const client = ensureClient();

  if (!bookingDate || !/^\d{4}-\d{2}-\d{2}$/.test(String(bookingDate))) {
    throw new Error('Pilih tanggal kunjungan baru yang valid.');
  }
  if (!bookingTime || !/^[0-2][0-9]:[0-5][0-9]$/.test(String(bookingTime))) {
    throw new Error('Pilih jam kunjungan baru yang valid.');
  }
  const cleanNotes = assertSafeDatabaseText('Catatan Penjadwalan Ulang', therapistNotes || '', 400);
  markLocalMutation(
    `booking:${bookingId}:resched:${bookingDate}:${bookingTime}:${cleanNotes || ''}`
  );

  const { data, error } = await client
    .from('bookings')
    .update({
      booking_date: bookingDate,
      booking_time: bookingTime,
      therapist_notes: cleanNotes,
      status: 'rescheduled',
      therapist_id: therapistId,
    })
    .eq('id', bookingId)
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message || 'Gagal menyimpan penjadwalan ulang kunjungan.');
  }
  broadcastRowChange('bookings', 'UPDATE', data, { id: bookingId });
  return data;
}

export async function deleteBookingRecord(bookingId) {
  const client = ensureClient();
  const { data, error } = await client
    .from('bookings')
    .delete()
    .eq('id', bookingId)
    .select('*')
    .maybeSingle();

  if (error) {
    throw new Error(error.message || 'Gagal menghapus jadwal kunjungan.');
  }
  if (!data) {
    throw new Error(
      'Jadwal kunjungan tidak dapat dihapus atau belum memiliki hak akses. Pastikan SQL terbaru sudah dijalankan di Supabase.'
    );
  }
  markLocalMutation(`booking:delete:${bookingId}`);
  broadcastRowChange('bookings', 'DELETE', null, data);
  return data;
}

const ALLOWED_PATIENT_STATUSES = [
  'waiting_first_visit',
  'active',
  'home_program',
  'completed',
  'inactive',
];

export async function updatePatientProgramStatus(therapistId, patientId, nextStatus) {
  const client = ensureClient();
  if (!ALLOWED_PATIENT_STATUSES.includes(nextStatus)) {
    throw new Error('Status program pasien tidak valid.');
  }
  markLocalMutation(`patient:${patientId}:status:${nextStatus}`);

  const { data, error } = await client
    .from('patients')
    .update({
      status: nextStatus,
      therapist_id: therapistId,
    })
    .eq('id', patientId)
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message || 'Gagal memperbarui status program pasien.');
  }
  broadcastRowChange('patients', 'UPDATE', data, { id: patientId });
  return data;
}

export async function savePatientRecord(therapistId, form, existingId = null) {
  const fullName = assertSafeDatabaseText('Nama Pasien', form.fullName, 120);
  const age = assertSafeDatabaseText('Umur', form.age || '-', 30);
  const occupation = assertSafeDatabaseText('Pekerjaan', form.occupation || '-', 100);
  const address = assertSafeDatabaseText('Alamat Lengkap', form.address || 'Surabaya', 350);
  const landmark = assertSafeDatabaseText('Patokan Lokasi', form.landmark || '', 250);
  const serviceName = assertSafeDatabaseText(
    'Kategori Layanan',
    form.serviceName || 'Managemen Nyeri',
    140
  );
  const chiefComplaint = assertSafeDatabaseText('Keluhan Utama', form.chiefComplaint || '-', 500);
  const medicalRedFlags = assertSafeDatabaseText(
    'Riwayat Medis / Red Flags',
    form.medicalRedFlags || 'Tidak ada riwayat alergi / infeksius',
    500
  );

  if (fullName.length < 2) {
    throw new Error('Nama lengkap pasien wajib diisi.');
  }

  let cleanWa = '';
  if (form.whatsapp && String(form.whatsapp).trim()) {
    if (detectSqlInjectionAttempt(form.whatsapp)) {
      throw new Error('Format Nomor WhatsApp tidak aman.');
    }
    cleanWa = normalizeWhatsappNumber(form.whatsapp);
  }

  const cleanBirthDate = form.birthDate ? String(form.birthDate).trim() : null;

  const payload = {
    therapist_id: therapistId,
    full_name: fullName,
    birth_date: cleanBirthDate,
    age: age || '-',
    gender: form.gender === 'Perempuan' ? 'Perempuan' : 'Laki-laki',
    whatsapp: cleanWa,
    occupation: occupation || '-',
    address: address || 'Surabaya',
    ...(landmark ? { landmark } : { landmark: '' }),
    service_name: serviceName || 'Managemen Nyeri',
    chief_complaint: chiefComplaint || '-',
    medical_red_flags: medicalRedFlags || 'Tidak ada riwayat alergi / infeksius',
    status: ALLOWED_PATIENT_STATUSES.includes(form.status) ? form.status : 'active',
    ...(existingId ? {} : { source: 'manual' }),
  };

  const client = ensureClient();

  const runPatientWrite = async (writePayload) => {
    const query = existingId
      ? client.from('patients').update(writePayload).eq('id', existingId)
      : client.from('patients').insert(writePayload);
    return query.select('*').single();
  };

  let { data, error } = await runPatientWrite(payload);

  if (
    error &&
    isMissingTableOrColumnError(error) &&
    Object.prototype.hasOwnProperty.call(payload, 'landmark')
  ) {
    const { landmark: _ignoredLandmark, ...fallbackPayload } = payload;
    const retryRes = await runPatientWrite(fallbackPayload);
    data = retryRes.data;
    error = retryRes.error;
  }

  if (error) {
    if (isMissingTableOrColumnError(error)) {
      throw new Error('Tabel patients belum aktif di Supabase. Jalankan file supabase/schema.sql di SQL Editor terlebih dahulu.');
    }
    throw new Error(error.message || 'Gagal menyimpan data pasien.');
  }
  broadcastRowChange('patients', existingId ? 'UPDATE' : 'INSERT', data, null);
  return data;
}

export async function deletePatientRecord(_therapistId, patientId) {
  const client = ensureClient();
  const { data, error } = await client
    .from('patients')
    .delete()
    .eq('id', patientId)
    .select('*')
    .maybeSingle();

  if (error) {
    throw new Error(error.message || 'Gagal menghapus data pasien.');
  }
  if (!data) {
    throw new Error('Data pasien tidak ditemukan atau Anda tidak memiliki akses menghapus.');
  }
  markLocalMutation(`patient:delete:${patientId}`);
  broadcastRowChange('patients', 'DELETE', null, data);
  return data;
}

function sanitizeSoapDetailTree(node, depth = 0) {
  if (depth > 8 || node === null || node === undefined) return node;
  if (typeof node === 'string') {
    return assertSafeDatabaseText('Detail Rekam Medis', node, 1200);
  }
  if (typeof node === 'number' || typeof node === 'boolean') return node;
  if (Array.isArray(node)) {
    return node.slice(0, 100).map((item) => sanitizeSoapDetailTree(item, depth + 1));
  }
  if (typeof node === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(node)) {
      out[k] = sanitizeSoapDetailTree(v, depth + 1);
    }
    return out;
  }
  return node;
}

export async function saveMedicalRecordSoap(therapistId, form, existingId = null) {
  const hasDetail = Boolean(form.soapDetail && typeof form.soapDetail === 'object');
  const soapDetail = hasDetail
    ? sanitizeSoapDetailTree(
        createEmptySoapDetail({
          ...form.soapDetail,
          identitas: {
            ...(form.soapDetail.identitas || {}),
            nama: form.soapDetail.identitas?.nama || form.patientName || '',
          },
          penunjang: form.soapDetail.penunjang ?? form.supportingExam ?? '',
        })
      )
    : null;

  const derived = soapDetail ? buildSoapLegacyColumns(soapDetail, form.painScale) : null;

  const patientName = assertSafeDatabaseText(
    'Nama Pasien',
    form.patientName || soapDetail?.identitas?.nama || '',
    120
  );
  const serviceName = assertSafeDatabaseText('Layanan', form.serviceName, 140);
  const vitalNotes = assertSafeDatabaseText(
    'Tanda Vital / Catatan Awal',
    derived ? derived.vitalNotes : form.vitalNotes || '',
    350
  );
  const supportingExam = assertSafeDatabaseText(
    'Hasil Pemeriksaan Penunjang',
    derived ? derived.supportingExam : form.supportingExam || '',
    400
  );
  const subjective = assertSafeDatabaseText(
    'Subjective (S)',
    derived ? derived.soapSubjective : form.soapSubjective,
    2500
  );
  const objective = assertSafeDatabaseText(
    'Objective (O)',
    derived ? derived.soapObjective : form.soapObjective,
    2500
  );
  const assessment = assertSafeDatabaseText(
    'Assessment (A)',
    derived ? derived.soapAssessment : form.soapAssessment,
    2500
  );
  const plan = assertSafeDatabaseText(
    'Plan / Intervensi (P)',
    derived ? derived.soapPlan : form.soapPlan,
    2500
  );
  const homeProgram = assertSafeDatabaseText('Edukasi / Latihan Mandiri', form.homeProgram || '', 1200);

  if (patientName.length < 2) {
    throw new Error('Nama pasien wajib diisi.');
  }
  if (hasDetail) {
    const idn = soapDetail.identitas || {};
    const anm = soapDetail.anamnesis || {};
    const vs = soapDetail.vitalSign || {};
    const pf = soapDetail.pemeriksaanFisik || {};
    const pn = soapDetail.pemeriksaanNyeri || {};
    const kp = soapDetail.kognitifPsikologi || {};
    const icf = soapDetail.icf || {};
    const df = soapDetail.diagnosaFisioterapi || {};
    const pel = soapDetail.pelaksanaanIntervensi?.[0] || {};
    const evl = soapDetail.evaluasiIntervensi?.[0] || {};

    const requiredTextChecks = [
      ['Identitas: Nama', idn.nama],
      ['Identitas: No. RM', idn.noRm],
      ['Identitas: Tanggal Lahir', idn.tanggalLahir],
      ['Identitas: Umur', idn.umur],
      ['Identitas: Alamat', idn.alamat],
      ['Identitas: Pekerjaan', idn.pekerjaan],
      ['Anamnesis: 1. Keluhan utama', anm.keluhanUtama],
      ['Anamnesis: 2. Riwayat Penyakit Sekarang', anm.riwayatPenyakitSekarang],
      ['Anamnesis: 3. Riwayat Penyakit Dahulu', anm.riwayatPenyakitDahulu],
      ['Anamnesis: 4. Riwayat Penyakit Keluarga', anm.riwayatPenyakitKeluarga],
      ['Anamnesis: 5. Riwayat Penggunaan Obat', anm.riwayatPenggunaanObat],
      ['Anamnesis: 6. Riwayat Alergi', anm.riwayatAlergi],
      ['Vital Sign: Nadi', vs.nadi],
      ['Vital Sign: Tensi', vs.tensi],
      ['Vital Sign: Berat Badan', vs.beratBadan],
      ['Vital Sign: Suhu', vs.suhu],
      ['Vital Sign: Frekuensi Nafas', vs.frekuensiNafas],
      ['Vital Sign: Tinggi Badan', vs.tinggiBadan],
      ['Pemeriksaan Fisik: Inspeksi Statis', pf.inspeksiStatis],
      ['Pemeriksaan Fisik: Inspeksi Dinamis', pf.inspeksiDinamis],
      ['Pemeriksaan Fisik: Palpasi', pf.palpasi],
      ['Pemeriksaan Fisik: Perkusi', pf.perkusi],
      ['Pemeriksaan Fisik: Auskultasi', pf.auskultasi],
      ['Pemeriksaan Fisik: Kekuatan Otot (MMT)', pf.kekuatanOtotMmt],
      ['Pemeriksaan Fisik: Lingkup Gerak Sendi', pf.lingkupGerakSendi],
      ['Pemeriksaan Fisik: Antropometri', pf.antropometri],
      ['Pemeriksaan Nyeri: Nyeri Diam', pn.nyeriDiam],
      ['Pemeriksaan Nyeri: Nyeri Tekan', pn.nyeriTekan],
      ['Pemeriksaan Nyeri: Nyeri Gerak', pn.nyeriGerak],
      ['Pemeriksaan Nyeri: Faktor Pemberat / Peringan', pn.faktorPemberatPeringan],
      ['Pemeriksaan Nyeri: Deskripsi Nyeri', pn.deskripsiNyeri],
      ['Pemeriksaan Nyeri: Waktu / Onset Nyeri', pn.waktuOnsetNyeri],
      ['Hasil Pemeriksaan Penunjang', soapDetail.penunjang],
      ['Pemeriksaan Kognitif', kp.pemeriksaanKognitif],
      ['Pemeriksaan Psikologi', kp.pemeriksaanPsikologi],
      ['Pemeriksaan Khusus Lain', soapDetail.pemeriksaanKhususLain],
      ['ICF: Body structures', icf.bodyStructures],
      ['ICF: Body functions', icf.bodyFunctions],
      ['ICF: Activities and participation', icf.activitiesParticipation],
      ['ICF: Environmental factors', icf.environmentalFactors],
      ['Diagnosa Fisioterapi: Impairment', df.impairment],
      ['Diagnosa Fisioterapi: Functional Limitation', df.functionalLimitation],
      ['Diagnosa Fisioterapi: Participation Restriction', df.participationRestriction],
      ['Pelaksanaan Intervensi: TGL', pel.tanggal],
      ['Pelaksanaan Intervensi: Intervensi', pel.intervensi],
      ['Pelaksanaan Intervensi: Paraf', pel.paraf],
      ['Evaluasi Intervensi: TGL', evl.tanggal],
      ['Evaluasi Intervensi: Hasil Evaluasi', evl.hasilEvaluasi],
      ['Evaluasi Intervensi: Paraf', evl.paraf],
      ['Edukasi & Catatan Latihan Mandiri', homeProgram],
    ];

    for (const [label, val] of requiredTextChecks) {
      if (!String(val || '').trim()) {
        throw new Error(`Semua kolom rekam medis wajib diisi. Kolom "${label}" masih kosong.`);
      }
    }

    const plans = Array.isArray(soapDetail.rencanaIntervensi) ? soapDetail.rencanaIntervensi : [];
    if (plans.length === 0 || plans.some((p) => !String(p || '').trim())) {
      throw new Error('Semua poin pada Rencana Intervensi Fisioterapi wajib diisi.');
    }
  } else if (!subjective || !objective || !assessment || !plan) {
    throw new Error('Seluruh kolom inti S, O, A, dan P wajib dilengkapi.');
  }

  const parsedPain = Math.min(
    10,
    Math.max(0, Number(derived ? derived.painScale : (form.painScale ?? 5)) || 0)
  );
  const rawSessionNum = Number(form.sessionNumber ?? 0);
  const parsedSessionNo = Number.isFinite(rawSessionNum)
    ? Math.min(500, Math.max(0, Math.trunc(rawSessionNum)))
    : 0;

  const payload = {
    therapist_id: therapistId,
    patient_id: form.patientId || null,
    booking_id: form.bookingId || null,
    patient_name: patientName,
    session_date: form.sessionDate,
    session_number: parsedSessionNo,
    service_name: serviceName,
    pain_scale: parsedPain,
    vital_notes: vitalNotes,
    supporting_exam: supportingExam,
    soap_subjective: subjective,
    soap_objective: objective,
    soap_assessment: assessment,
    soap_plan: plan,
    home_program: homeProgram,
    ...(soapDetail ? { soap_detail: soapDetail } : {}),
  };

  const client = ensureClient();

  const query = existingId
    ? client.from('medical_records').update(payload).eq('id', existingId)
    : client.from('medical_records').insert(payload);

  const { data, error } = await query.select('*').single();

  if (error) {
    if (isMissingTableOrColumnError(error)) {
      if (/supporting_exam|soap_detail/i.test(String(error.message || ''))) {
        throw new Error(
          'Kolom supporting_exam / soap_detail pada tabel medical_records belum aktif di Supabase. Jalankan SQL migrasi terlebih dahulu.'
        );
      }
      throw new Error('Tabel medical_records belum aktif di Supabase. Jalankan file supabase/schema.sql di SQL Editor terlebih dahulu.');
    }
    throw new Error(error.message || 'Gagal menyimpan rekam medis.');
  }
  if (data?.id) {
    markLocalMutation(`soap:insert:${data.id}`);
    broadcastRowChange('medical_records', existingId ? 'UPDATE' : 'INSERT', data, null);
  }
  return data;
}

export async function deleteMedicalRecordSoap(therapistId, recordId) {
  const client = ensureClient();
  const { data, error } = await client
    .from('medical_records')
    .delete()
    .eq('id', recordId)
    .eq('therapist_id', therapistId)
    .select('*')
    .maybeSingle();

  if (error) {
    throw new Error(error.message || 'Gagal menghapus rekam medis.');
  }
  if (!data) {
    throw new Error('Dokumen rekam medis tidak ditemukan atau tidak dapat dihapus.');
  }
  markLocalMutation(`soap:delete:${recordId}`);
  broadcastRowChange('medical_records', 'DELETE', null, data);
  return data;
}

export async function saveTherapistAvailability(therapistId, form, currentTherapistName = '') {
  assertClientMutationRateLimit('therapist_avail_save', { minIntervalMs: 800, maxPerMinute: 10 });
  const coverageArea = assertSafeDatabaseText('Area Cakupan Homecare', form.coverageArea || 'Surabaya', 250);
  const notes = assertSafeDatabaseText('Catatan Ketersediaan', form.notes || '', 400);
  const maxVisits = Math.min(20, Math.max(1, Number(form.maxDailyVisits || 5)));

  const allowedStatus = ['available', 'busy', 'leave'];
  const status = allowedStatus.includes(form.availabilityStatus)
    ? form.availabilityStatus
    : 'available';

  const validDays = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
  const activeDays = Array.isArray(form.activeDays)
    ? form.activeDays.filter((d) => validDays.includes(d))
    : DEFAULT_AVAILABILITY.active_days;

  const availPayload = {
    therapist_id: therapistId,
    availability_status: status,
    active_days: activeDays,
    start_time: form.startTime || '08:00',
    end_time: form.endTime || '20:00',
    max_daily_visits: maxVisits,
    coverage_area: coverageArea || 'Surabaya (Homecare)',
    notes,
  };

  const client = ensureClient();

  const { data, error } = await client
    .from('therapist_availability')
    .upsert(
      {
        therapist_id: therapistId,
        availability_status: status,
        active_days: activeDays,
        start_time: form.startTime || '08:00',
        end_time: form.endTime || '20:00',
        max_daily_visits: maxVisits,
        coverage_area: coverageArea || 'Surabaya (Homecare)',
        notes,
      },
      { onConflict: 'therapist_id' }
    )
    .select('*')
    .single();

  if (error) {
    if (isMissingTableOrColumnError(error)) {
      throw new Error('Tabel therapist_availability belum aktif di Supabase. Jalankan file supabase/schema.sql di SQL Editor terlebih dahulu.');
    }
    throw new Error(error.message || 'Gagal menyimpan pengaturan jam praktik.');
  }

  broadcastCrossTabPing('therapist_availability');
  return data;
}

export async function updateTherapistAccountAndStr(therapistId, form) {
  const fullName = assertSafeDatabaseText('Nama Lengkap & Gelar', form.fullName, 120);
  const strNumber = assertSafeDatabaseText('Nomor STR Resmi', form.strNumber || '', 60);
  const strValidUntil = assertSafeDatabaseText('Masa Berlaku STR', form.strValidUntil || 'Seumur Hidup', 60);
  const specialty = assertSafeDatabaseText('Spesialisasi Layanan', form.specialty || '', 140);

  if (fullName.length < 2) {
    throw new Error('Nama lengkap beserta gelar wajib diisi.');
  }
  if (detectSqlInjectionAttempt(form.whatsapp) || !isValidWhatsappNumber(form.whatsapp)) {
    throw new Error('Masukkan nomor WhatsApp aktif yang valid (9–15 digit angka).');
  }
  const cleanWhatsapp = normalizeWhatsappNumber(form.whatsapp);

  const fullPayload = {
    full_name: fullName,
    whatsapp: cleanWhatsapp,
    str_number: strNumber || null,
    str_valid_until: strValidUntil || 'Seumur Hidup',
    specialty: specialty || 'Fisioterapi Umum & Homecare',
  };

  const client = ensureClient();

  let { data, error } = await client
    .from('therapist_profiles')
    .update(fullPayload)
    .eq('id', therapistId)
    .select('*')
    .single();

  if (error && isMissingTableOrColumnError(error)) {
    const basicPayload = {
      full_name: fullName,
      whatsapp: cleanWhatsapp,
      str_number: strNumber || null,
      specialty: specialty || 'Fisioterapi Umum & Homecare',
    };
    const retry = await client
      .from('therapist_profiles')
      .update(basicPayload)
      .eq('id', therapistId)
      .select('*')
      .single();
    data = retry.data;
    error = retry.error;
  }

  if (error) {
    throw new Error(error.message || 'Gagal memperbarui data akun & STR terapis.');
  }
  broadcastCrossTabPing('therapist_availability');
  return data;
}

export function subscribePortalRealtime(therapistId, onDataChange, onRealtimeNotify) {
  if (!isSupabaseConfigured || !supabase || !therapistId) {
    return () => { };
  }

  const channel = supabase
    .channel(`kinetra-portal-${therapistId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings' }, (payload) => {
      onDataChange();
      if (!onRealtimeNotify) return;

      const row = payload?.new;
      const isForThisTherapist =
        row && (!row.therapist_id || row.therapist_id === therapistId);

      if (payload?.eventType === 'INSERT' && isForThisTherapist && row.source === 'website') {
        onRealtimeNotify({
          type: 'booking',
          title: 'Pesanan Kunjungan Baru Masuk!',
          message: `${row.patient_name} memesan layanan ${row.service_name} (${row.booking_date} • ${row.booking_time} WIB).`,
        });
      }
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'patients' }, () => {
      onDataChange();
    })
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'medical_records',
        filter: `therapist_id=eq.${therapistId}`,
      },
      () => onDataChange()
    )
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'therapist_cvs',
        filter: `therapist_id=eq.${therapistId}`,
      },
      () => onDataChange()
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

const ORDERED_DAYS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];

export function slugifyTherapistName(name, therapistId = '') {
  const base = String(name || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  const shortSuffix = String(therapistId || '').replace(/[^a-z0-9]/gi, '').slice(0, 6).toLowerCase();
  return shortSuffix ? `${base || 'fisioterapis'}-${shortSuffix}` : base || 'fisioterapis';
}

export function buildAvatarFallbackDataUrl(fullName) {
  const words = String(fullName || 'Fisioterapis')
    .replace(/^(ftr\.?|dr\.?)\s+/i, '')
    .trim()
    .split(/\s+/);
  const initials = ((words[0]?.[0] || 'F') + (words[1]?.[0] || '')).toUpperCase();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#5eb5d7"/><stop offset="55%" stop-color="#43c39b"/><stop offset="100%" stop-color="#34b086"/></linearGradient></defs><rect width="240" height="240" rx="48" fill="url(#g)"/><text x="50%" y="54%" text-anchor="middle" dominant-baseline="middle" font-family="system-ui,sans-serif" font-weight="800" font-size="84" fill="#ffffff">${initials}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function formatPracticeScheduleSummary(avail) {
  if (!avail) {
    return {
      daysLabel: 'Senin – Sabtu',
      hoursLabel: '09:00 – 19:00 WIB',
      scheduleSummary: 'Senin – Sabtu • 09:00 – 19:00 WIB',
      availabilityStatus: 'available',
      coverageArea: 'Surabaya (Homecare & Klinik)',
      notes: '',
    };
  }

  const days = Array.isArray(avail.active_days)
    ? ORDERED_DAYS.filter((d) => avail.active_days.includes(d))
    : [];

  let daysLabel = 'Jadwal Fleksibel';
  if (days.length === 7) {
    daysLabel = 'Senin – Minggu';
  } else if (days.length >= 2) {
    const firstIdx = ORDERED_DAYS.indexOf(days[0]);
    const lastIdx = ORDERED_DAYS.indexOf(days[days.length - 1]);
    const isContiguous = lastIdx - firstIdx + 1 === days.length;
    daysLabel = isContiguous ? `${days[0]} – ${days[days.length - 1]}` : days.join(', ');
  } else if (days.length === 1) {
    daysLabel = days[0];
  } else {
    daysLabel = 'Tidak Ada Hari Aktif';
  }

  const start = avail.start_time || '08:00';
  const end = avail.end_time || '20:00';
  const hoursLabel = `${start} – ${end} WIB`;

  return {
    daysLabel,
    hoursLabel,
    scheduleSummary: `${daysLabel} • ${hoursLabel}`,
    availabilityStatus: avail.availability_status || 'available',
    coverageArea: avail.coverage_area || 'Surabaya (Homecare)',
    notes: avail.notes || '',
  };
}

export function buildInitialCvFormState(profile, existingCv) {
  if (existingCv) {
    return {
      displayName: existingCv.display_name || profile?.full_name || profile?.fullName || '',
      strNumber: existingCv.str_number || profile?.str_number || profile?.strNumber || '',
      role: existingCv.role || 'Fisioterapis Profesional',
      specialtyLabel: existingCv.specialty_label || profile?.specialty || 'Fisioterapi Umum & Homecare',
      gender: existingCv.gender === 'Perempuan' ? 'Perempuan' : 'Laki-laki',
      experienceYears: existingCv.experience_years ?? 1,
      price: existingCv.price ?? 250000,
      location: existingCv.location || 'Surabaya (Homecare & Klinik)',
      imageUrl: existingCv.image_url || '',
      summary: existingCv.summary || '',
      education:
        Array.isArray(existingCv.education) && existingCv.education.length > 0
          ? existingCv.education
          : [{ period: '', degree: '', institution: '' }],
      career:
        Array.isArray(existingCv.career) && existingCv.career.length > 0
          ? existingCv.career
          : [{ period: '', position: '', institution: '', detail: '' }],
      certifications:
        Array.isArray(existingCv.certifications) && existingCv.certifications.length > 0
          ? existingCv.certifications
          : [''],
      clinicalFocus:
        Array.isArray(existingCv.clinical_focus) && existingCv.clinical_focus.length > 0
          ? existingCv.clinical_focus
          : [''],
      isPublished: Boolean(existingCv.is_published),
    };
  }

  const candidateName = profile?.full_name || profile?.fullName || '';

  return {
    displayName: candidateName,
    strNumber: profile?.str_number || profile?.strNumber || '',
    role: 'Fisioterapis Profesional',
    specialtyLabel: profile?.specialty || 'Fisioterapi Homecare & Rehabilitasi Gerak',
    gender: 'Laki-laki',
    experienceYears: 2,
    price: 250000,
    location: 'Surabaya (Homecare)',
    imageUrl: '',
    summary: '',
    education: [{ period: '', degree: '', institution: '' }],
    career: [{ period: '', position: '', institution: '', detail: '' }],
    certifications: [''],
    clinicalFocus: [''],
    isPublished: true,
  };
}

export async function saveTherapistCv(therapistId, form) {
  assertClientMutationRateLimit('therapist_cv_save', { minIntervalMs: 900, maxPerMinute: 10 });

  const displayName = assertSafeDatabaseText('Nama Lengkap & Gelar', form.displayName, 140);
  const strNumber = assertSafeDatabaseText('Nomor Lisensi STR', form.strNumber || '', 60);
  const role = assertSafeDatabaseText('Jabatan / Peran Klinis', form.role || 'Fisioterapis Profesional', 140);
  const specialtyLabel = assertSafeDatabaseText(
    'Label Spesialisasi Kartu',
    form.specialtyLabel || 'Fisioterapi Umum & Homecare',
    160
  );
  const location = assertSafeDatabaseText(
    'Lokasi / Area Praktik',
    form.location || 'Surabaya (Homecare)',
    140
  );
  const summary = assertSafeDatabaseText('Ringkasan Profil CV', form.summary || '', 1200);

  if (displayName.length < 2) {
    throw new Error('Nama lengkap beserta gelar wajib diisi minimal 2 karakter.');
  }
  if (form.isPublished && strNumber.length < 3) {
    throw new Error(
      'Nomor STR resmi wajib diisi terlebih dahulu agar kartu profil & CV dapat tampil di Beranda.'
    );
  }
  if (form.isPublished && summary.length < 15) {
    throw new Error('Isi ringkasan profil profesional minimal 1 kalimat singkat sebelum mempublikasikan CV.');
  }

  const safeImage = sanitizeSafeImageUrl(form.imageUrl, 350000);

  const cleanEducation = (Array.isArray(form.education) ? form.education : [])
    .map((edu) => ({
      period: assertSafeDatabaseText('Periode Pendidikan', edu?.period || '', 50),
      degree: assertSafeDatabaseText('Jenjang Pendidikan', edu?.degree || '', 160),
      institution: assertSafeDatabaseText('Institusi Pendidikan', edu?.institution || '', 180),
    }))
    .filter((edu) => edu.degree || edu.institution);

  const cleanCareer = (Array.isArray(form.career) ? form.career : [])
    .map((job) => ({
      period: assertSafeDatabaseText('Periode Praktik', job?.period || '', 50),
      position: assertSafeDatabaseText('Posisi Praktik', job?.position || '', 140),
      institution: assertSafeDatabaseText('Institusi Praktik', job?.institution || '', 180),
      detail: assertSafeDatabaseText('Keterangan Praktik', job?.detail || '', 1200),
    }))
    .filter((job) => job.position || job.institution || job.detail);

  const cleanCertifications = (Array.isArray(form.certifications) ? form.certifications : [])
    .map((c) => assertSafeDatabaseText('Sertifikasi', c || '', 260))
    .filter(Boolean);

  const cleanClinicalFocus = (Array.isArray(form.clinicalFocus) ? form.clinicalFocus : [])
    .map((f) => assertSafeDatabaseText('Fokus Klinis', f || '', 360))
    .filter(Boolean);

  if (form.isPublished && cleanEducation.length === 0) {
    throw new Error('Tambahkan minimal 1 riwayat pendidikan sebelum menampilkan CV ke publik.');
  }

  const slug = slugifyTherapistName(displayName, therapistId);
  const parsedExp = Math.min(60, Math.max(0, Number(form.experienceYears ?? 1) || 0));
  const parsedPrice = Math.min(5000000, Math.max(50000, Number(form.price ?? 250000) || 250000));

  const payload = {
    therapist_id: therapistId,
    slug,
    display_name: displayName,
    str_number: strNumber,
    role,
    specialty_label: specialtyLabel,
    gender: form.gender === 'Perempuan' ? 'Perempuan' : 'Laki-laki',
    experience_years: parsedExp,
    price: parsedPrice,
    location,
    image_url: safeImage || '',
    summary,
    education: cleanEducation,
    career: cleanCareer,
    certifications: cleanCertifications,
    clinical_focus: cleanClinicalFocus,
    is_published: Boolean(form.isPublished),
  };

  const client = ensureClient();

  await client
    .from('therapist_profiles')
    .update({
      full_name: displayName,
      str_number: strNumber || null,
      specialty: specialtyLabel,
    })
    .eq('id', therapistId);

  const { data, error } = await client
    .from('therapist_cvs')
    .upsert(payload, { onConflict: 'therapist_id' })
    .select('*')
    .single();

  if (error) {
    if (isMissingTableOrColumnError(error)) {
      throw new Error(
        'Tabel therapist_cvs belum aktif di Supabase. Jalankan file supabase/schema.sql di SQL Editor terlebih dahulu.'
      );
    }
    throw new Error(error.message || 'Gagal menyimpan CV terapis ke database.');
  }

  broadcastCrossTabPing('therapist_availability');
  return data;
}

function mapDbCvRowToPublicTherapist(row, availMap) {
  const avail = availMap.get(row.therapist_id) || null;
  const scheduleInfo = formatPracticeScheduleSummary(avail);
  const fallbackImg = buildAvatarFallbackDataUrl(row.display_name);

  let safeRowImage = '';
  if (row.image_url) {
    try {
      safeRowImage = sanitizeSafeImageUrl(row.image_url, 350000);
    } catch {
      safeRowImage = '';
    }
  }

  return {
    id: row.therapist_id,
    therapistId: row.therapist_id,
    slug: row.slug,
    name: row.display_name,
    role: row.role || 'Fisioterapis Profesional',
    strNumber: row.str_number,
    specialtyLabel: row.specialty_label || 'Fisioterapi Homecare',
    gender: row.gender || 'Laki-laki',
    experienceYears: row.experience_years ?? 1,
    price: row.price ?? 250000,
    location: avail?.coverage_area || row.location || 'Surabaya (Homecare)',
    scheduleSummary: scheduleInfo.scheduleSummary,
    daysLabel: scheduleInfo.daysLabel,
    hoursLabel: scheduleInfo.hoursLabel,
    availabilityStatus: scheduleInfo.availabilityStatus,
    availabilityNotes: scheduleInfo.notes,
    imageUrl: safeRowImage || fallbackImg,
    summary: row.summary || '',
    education: Array.isArray(row.education) ? row.education : [],
    career: Array.isArray(row.career) ? row.career : [],
    certifications: Array.isArray(row.certifications) ? row.certifications : [],
    clinicalFocus: Array.isArray(row.clinical_focus) ? row.clinical_focus : [],
  };
}

export async function fetchPublicTherapistsDirectory() {
  if (!isSupabaseConfigured || !supabase) {
    return [];
  }

  try {
    const [cvsRes, availRes] = await Promise.all([
      supabase
        .from('therapist_cvs')
        .select('*')
        .eq('is_published', true)
        .order('created_at', { ascending: true }),
      supabase.from('therapist_availability').select('*'),
    ]);

    if (cvsRes.error) {
      return [];
    }

    const availMap = new Map();
    (availRes.data || []).forEach((a) => {
      availMap.set(a.therapist_id, a);
    });

    return (cvsRes.data || [])
      .filter(
        (r) =>
          String(r.display_name || '').trim().length >= 2 &&
          String(r.str_number || '').trim().length >= 3
      )
      .map((row) => mapDbCvRowToPublicTherapist(row, availMap));
  } catch {
    return [];
  }
}

export function subscribePublicTherapistsRealtime(onUpdate) {
  if (!isSupabaseConfigured || !supabase) {
    return () => { };
  }

  const channel = supabase
    .channel('kinetra-public-therapists')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'therapist_cvs' }, () => {
      onUpdate();
    })
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'therapist_availability' },
      () => {
        onUpdate();
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
