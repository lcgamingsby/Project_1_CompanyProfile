import { supabase, isSupabaseConfigured, getSupabaseConfigErrorMessage } from './supabaseClient';
import {
  assertClientMutationRateLimit,
  assertSafeDatabaseText,
  deriveComboPasswordHash,
  detectSqlInjectionAttempt,
  mapPasswordUpdateErrorMessage,
  sanitizeTextInput,
  validateNewPasswordSecurity,
} from './securityUtils';
import { isValidWhatsappNumber, normalizeWhatsappNumber } from './therapistAuth';
import { broadcastRowChange, markLocalMutation } from './globalRealtimeHub';

function ensureClient() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error(getSupabaseConfigErrorMessage());
  }
  return supabase;
}

function isMissingSchemaError(err) {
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

async function safeSyncCustomerRecords(client) {
  try {
    await client.rpc('sync_customer_records_by_whatsapp');
  } catch {

  }
}

export async function fetchCustomerPortalBundle(customerId) {
  const client = ensureClient();

  await safeSyncCustomerRecords(client);

  const [profileRes, bookingsRes, patientsRes, recordsRes] = await Promise.all([
    client.from('customer_profiles').select('*').eq('id', customerId).maybeSingle(),
    client
      .from('bookings')
      .select('*')
      .eq('customer_id', customerId)
      .order('booking_date', { ascending: false })
      .order('booking_time', { ascending: false }),
    client
      .from('patients')
      .select('*')
      .eq('customer_id', customerId)
      .order('updated_at', { ascending: false }),
    client
      .from('medical_records')
      .select('*')
      .order('session_date', { ascending: false })
      .order('created_at', { ascending: false }),
  ]);

  const schemaNeedsMigration = [
    profileRes.error,
    bookingsRes.error,
    patientsRes.error,
    recordsRes.error,
  ].some((err) => isMissingSchemaError(err));

  return {
    schemaNeedsMigration,
    profile: profileRes.data || null,
    bookings: bookingsRes.data || [],
    patientRecords: patientsRes.data || [],
    medicalRecords: recordsRes.data || [],
  };
}

export async function saveCustomerProfile(customerId, email, form) {
  assertClientMutationRateLimit('customer_profile_save', { minIntervalMs: 800, maxPerMinute: 10 });
  const fullName = assertSafeDatabaseText('Nama Lengkap', form.fullName, 120);
  const age = assertSafeDatabaseText('Umur', form.age || '-', 30) || '-';
  const occupation = assertSafeDatabaseText('Pekerjaan', form.occupation || '-', 100) || '-';
  const address = assertSafeDatabaseText('Alamat Lengkap Homecare', form.address || '', 350);
  const landmark = assertSafeDatabaseText('Patokan Lokasi', form.landmark || '', 250);
  const medicalNotes = assertSafeDatabaseText('Riwayat Medis / Alergi', form.medicalNotes || '', 500);

  if (fullName.length < 2) {
    throw new Error('Nama lengkap wajib diisi minimal 2 karakter.');
  }
  if (detectSqlInjectionAttempt(form.whatsapp) || !isValidWhatsappNumber(form.whatsapp)) {
    throw new Error('Masukkan nomor WhatsApp aktif yang valid (9–15 digit angka).');
  }
  const cleanWa = normalizeWhatsappNumber(form.whatsapp);
  const cleanGender = form.gender === 'Perempuan' ? 'Perempuan' : 'Laki-laki';
  const cleanBirthDate = form.birthDate ? String(form.birthDate).trim() : null;

  const client = ensureClient();

  const upsertPayload = {
    id: customerId,
    email: String(email || '').trim().toLowerCase(),
    full_name: fullName,
    whatsapp: cleanWa,
    birth_date: cleanBirthDate,
    age,
    gender: cleanGender,
    occupation,
    address,
    ...(landmark ? { landmark } : { landmark: '' }),
    medical_notes: medicalNotes,
  };

  let { data, error } = await client
    .from('customer_profiles')
    .upsert(upsertPayload, { onConflict: 'id' })
    .select('*')
    .single();

  if (error && isMissingSchemaError(error) && Object.prototype.hasOwnProperty.call(upsertPayload, 'landmark')) {
    const { landmark: _ignoredLandmark, ...fallbackUpsert } = upsertPayload;
    const retryRes = await client
      .from('customer_profiles')
      .upsert(fallbackUpsert, { onConflict: 'id' })
      .select('*')
      .single();
    data = retryRes.data;
    error = retryRes.error;
  }

  if (error) {
    if (isMissingSchemaError(error)) {
      throw new Error(
        'Tabel customer_profiles belum aktif di Supabase. Jalankan ulang file supabase/schema.sql di SQL Editor terlebih dahulu.'
      );
    }
    throw new Error(error.message || 'Gagal menyimpan profil pelanggan.');
  }

  await safeSyncCustomerRecords(client);
  return data;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function createCustomerPortalBooking(customerId, form) {
  assertClientMutationRateLimit('customer_booking_create', { minIntervalMs: 1500, maxPerMinute: 5 });

  const patientName = assertSafeDatabaseText('Nama Lengkap Pasien', form.patientName, 120);
  const patientAge = assertSafeDatabaseText('Umur Pasien', form.patientAge || '-', 30) || '-';
  const patientAddress = assertSafeDatabaseText('Alamat Kunjungan', form.patientAddress, 350);
  const patientLandmark = assertSafeDatabaseText('Patokan Lokasi', form.patientLandmark || '', 250);
  const patientOccupation =
    assertSafeDatabaseText('Pekerjaan', form.patientOccupation || '-', 100) || '-';
  const serviceName = assertSafeDatabaseText('Layanan Fisioterapi', form.serviceName, 140);
  const practitionerName = assertSafeDatabaseText('Pilihan Terapis', form.practitionerName, 140);
  const chiefComplaint = assertSafeDatabaseText('Keluhan Utama', form.chiefComplaint, 500);
  const medicalHistory =
    assertSafeDatabaseText('Riwayat Medis / Alergi', form.medicalHistory || 'Tidak ada', 500) ||
    'Tidak ada';

  if (patientName.length < 2) {
    throw new Error('Nama lengkap pasien wajib diisi.');
  }
  if (!practitionerName || practitionerName.length < 2) {
    throw new Error('Silakan pilih fisioterapis terlebih dahulu.');
  }
  if (!patientAddress || patientAddress.length < 4) {
    throw new Error('Alamat lengkap kunjungan rumah wajib diisi.');
  }
  if (!form.bookingDate) {
    throw new Error('Tanggal rencana kunjungan wajib dipilih.');
  }
  if (!chiefComplaint || chiefComplaint.length < 2) {
    throw new Error('Mohon tuliskan keluhan utama yang dirasakan.');
  }

  let cleanWa = '';
  if (form.patientWhatsapp && String(form.patientWhatsapp).trim()) {
    if (detectSqlInjectionAttempt(form.patientWhatsapp)) {
      throw new Error('Nomor WhatsApp ditolak oleh sistem keamanan.');
    }
    cleanWa = normalizeWhatsappNumber(form.patientWhatsapp);
  }

  const chosenTherapistId = UUID_REGEX.test(String(form.therapistId || ''))
    ? String(form.therapistId).trim()
    : null;
  const bookingType = form.bookingType === 'package_6' ? 'package_6' : 'single';

  const client = ensureClient();

  let resolvedTherapistId = chosenTherapistId;
  if (!resolvedTherapistId && practitionerName) {
    const { data: matchedCv } = await client
      .from('therapist_cvs')
      .select('therapist_id')
      .eq('display_name', practitionerName)
      .maybeSingle();
    if (matchedCv?.therapist_id) {
      resolvedTherapistId = matchedCv.therapist_id;
    }
  }

  if (resolvedTherapistId) {
    const { data: availRow } = await client
      .from('therapist_availability')
      .select('availability_status')
      .eq('therapist_id', resolvedTherapistId)
      .maybeSingle();
    if (availRow?.availability_status === 'leave') {
      throw new Error(
        `${practitionerName} sedang mengambil cuti/libur dan tidak dapat dipilih atau dipesan saat ini.`
      );
    }
  }

  const payload = {
    customer_id: customerId,
    ...(resolvedTherapistId ? { therapist_id: resolvedTherapistId } : {}),
    patient_name: patientName,
    ...(form.patientBirthDate ? { patient_birth_date: String(form.patientBirthDate).trim() } : {}),
    patient_age: patientAge,
    patient_gender: form.patientGender === 'Perempuan' ? 'Perempuan' : 'Laki-laki',
    patient_whatsapp: cleanWa,
    patient_address: patientAddress,
    ...(patientLandmark ? { patient_landmark: patientLandmark } : {}),
    patient_occupation: patientOccupation,
    service_name: sanitizeTextInput(serviceName, 140),
    booking_date: form.bookingDate,
    booking_time: form.bookingTime || '09:00',
    practitioner_name: sanitizeTextInput(practitionerName, 140),
    chief_complaint: chiefComplaint,
    medical_history: medicalHistory,
    booking_type: bookingType,
    session_number: 1,
    total_sessions: bookingType === 'package_6' ? 6 : 1,
    status: 'pending',
    source: 'website',
  };

  let { data, error } = await client.from('bookings').insert(payload).select('*').single();

  if (
    error &&
    isMissingSchemaError(error) &&
    (payload.patient_birth_date || payload.patient_landmark)
  ) {
    const {
      patient_birth_date: _ignoredBirthDate,
      patient_landmark: _ignoredLandmark,
      ...fallbackPayload
    } = payload;
    const retryRes = await client.from('bookings').insert(fallbackPayload).select('*').single();
    data = retryRes.data;
    error = retryRes.error;
  }

  if (error) {
    if (isMissingSchemaError(error)) {
      throw new Error(
        'Kolom customer_id pada tabel bookings belum aktif. Jalankan ulang file supabase/schema.sql di SQL Editor terlebih dahulu.'
      );
    }
    throw new Error(error.message || 'Gagal mengirim jadwal pemesanan.');
  }

  if (data?.id) {
    markLocalMutation(`booking:insert:${data.id}`);
    broadcastRowChange('bookings', 'INSERT', data, null);
  }

  return data;
}

export async function cancelCustomerPendingBooking(customerId, bookingId) {
  assertClientMutationRateLimit('customer_booking_cancel', { minIntervalMs: 800, maxPerMinute: 8 });
  markLocalMutation(`booking:${bookingId}:status:cancelled`);

  const client = ensureClient();

  const { data, error } = await client
    .from('bookings')
    .update({ status: 'cancelled' })
    .eq('id', bookingId)
    .eq('customer_id', customerId)
    .eq('status', 'pending')
    .select('*')
    .single();

  if (error) {
    throw new Error(
      error.message || 'Hanya jadwal yang masih berstatus Menunggu Konfirmasi yang dapat dibatalkan.'
    );
  }
  broadcastRowChange('bookings', 'UPDATE', data, { id: bookingId, status: 'pending' });
  return data;
}

export async function resetCustomerForgottenPasswordLoggedIn({
  email,
  newRawPassword,
  fullName = '',
}) {
  assertClientMutationRateLimit('customer_password_reset', { minIntervalMs: 2000, maxPerMinute: 4 });
  const raw = String(newRawPassword || '');
  validateNewPasswordSecurity(raw, { email, fullName });
  const client = ensureClient();

  const { data: sessionRes } = await client.auth.getSession();
  if (!sessionRes?.session?.user) {
    throw new Error('Akses ditolak: Silakan masuk terlebih dahulu.');
  }

  const { data: aalData } = await client.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aalData?.nextLevel === 'aal2' && aalData?.currentLevel !== 'aal2') {
    throw new Error('Selesaikan verifikasi kode 2FA Authenticator terlebih dahulu.');
  }

  const cleanEmail = String(email || '').trim().toLowerCase();
  const derivedPassword = await deriveComboPasswordHash(cleanEmail, raw);

  const { error } = await client.rpc('customer_reset_own_password', {
    p_derived_password: derivedPassword,
  });

  if (error) {
    if (/Could not find the function|does not exist/i.test(error.message)) {
      const { error: fallbackErr } = await client.auth.updateUser({ password: derivedPassword });
      if (fallbackErr) {
        throw new Error(
          mapPasswordUpdateErrorMessage(fallbackErr, 'Gagal memperbarui kata sandi akun pelanggan.')
        );
      }
      return true;
    }
    throw new Error(
      mapPasswordUpdateErrorMessage(error, 'Gagal memperbarui kata sandi akun pelanggan.')
    );
  }

  return true;
}

export function subscribeCustomerRealtime(customerId, onDataChange, onRealtimeNotify) {
  if (!isSupabaseConfigured || !supabase || !customerId) {
    return () => { };
  }

  const channel = supabase.channel(`kinetra-customer-${customerId}`);

  channel.on(
    'postgres_changes',
    { event: '*', schema: 'public', table: 'bookings', filter: `customer_id=eq.${customerId}` },
    (payload) => {
      if (onDataChange) onDataChange();
      if (!onRealtimeNotify || payload?.eventType !== 'UPDATE') return;

      const row = payload.new;
      const oldRow = payload.old || {};
      if (!row) return;

      if (
        row.status === 'rescheduled' &&
        (oldRow.status !== 'rescheduled' ||
          oldRow.booking_date !== row.booking_date ||
          oldRow.booking_time !== row.booking_time)
      ) {
        onRealtimeNotify({
          type: 'schedule',
          title: 'Jadwal Kunjungan Dijadwalkan Ulang',
          message: `Jadwal ${row.service_name} diperbarui fisioterapis ke ${row.booking_date} pukul ${row.booking_time} WIB.${row.therapist_notes ? ` Catatan: ${row.therapist_notes}` : ''
            }`,
        });
      } else if (row.status === 'confirmed' && oldRow.status !== 'confirmed') {
        onRealtimeNotify({
          type: 'schedule',
          title: 'Jadwal Kunjungan Dikonfirmasi!',
          message: `Fisioterapis telah mengonfirmasi kunjungan ${row.service_name} (${row.booking_date} • ${row.booking_time} WIB).`,
        });
      } else if (row.status === 'completed' && oldRow.status !== 'completed') {
        onRealtimeNotify({
          type: 'success',
          title: 'Sesi Fisioterapi Selesai',
          message: `Sesi kunjungan ${row.service_name} Anda telah ditandai selesai.`,
        });
      }
    }
  );
  channel.on(
    'postgres_changes',
    { event: '*', schema: 'public', table: 'patients', filter: `customer_id=eq.${customerId}` },
    (payload) => {
      if (onDataChange) onDataChange();
      if (onRealtimeNotify && payload?.eventType === 'UPDATE' && payload?.new) {
        onRealtimeNotify({
          type: 'info',
          title: 'Status Program Diperbarui',
          message: `Status program fisioterapi Anda baru saja diperbarui oleh fisioterapis.`,
        });
      }
    }
  );
  channel.on(
    'postgres_changes',
    { event: '*', schema: 'public', table: 'medical_records' },
    (payload) => {
      if (onDataChange) onDataChange();
      if (onRealtimeNotify && payload?.eventType === 'INSERT' && payload?.new) {
        onRealtimeNotify({
          type: 'info',
          title: 'Evaluasi & Latihan Mandiri Baru',
          message: 'Fisioterapis menambahkan catatan evaluasi & latihan mandiri baru.',
        });
      }
    }
  );

  channel.subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
