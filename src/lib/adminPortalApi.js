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

export async function fetchAdminGlobalBundle() {
  const client = ensureClient();

  const [therapistsRes, cvsRes, availRes, bookingsRes, patientsRes, recordsRes, mfaStatusRes] =
    await Promise.all([
      client
        .from('therapist_profiles')
        .select('*')
        .eq('account_role', 'therapist')
        .order('created_at', { ascending: true }),
      client.from('therapist_cvs').select('*').order('created_at', { ascending: true }),
      client.from('therapist_availability').select('*'),
      client
        .from('bookings')
        .select('*')
        .order('booking_date', { ascending: true })
        .order('booking_time', { ascending: true }),
      client.from('patients').select('*').order('updated_at', { ascending: false }),
      client
        .from('medical_records')
        .select('*')
        .order('session_date', { ascending: false })
        .order('created_at', { ascending: false }),
      client.rpc('admin_list_therapists_mfa_status'),
    ]);

  const schemaNeedsMigration = [
    therapistsRes.error,
    cvsRes.error,
    availRes.error,
    bookingsRes.error,
    patientsRes.error,
    recordsRes.error,
  ].some((err) => isMissingSchemaError(err));

  const mfaByUserId = {};
  if (Array.isArray(mfaStatusRes.data)) {
    mfaStatusRes.data.forEach((item) => {
      if (item?.user_id) {
        mfaByUserId[item.user_id] = Boolean(item.has_totp);
      }
    });
  }

  return {
    schemaNeedsMigration,
    therapists: therapistsRes.data || [],
    cvs: cvsRes.data || [],
    availabilities: availRes.data || [],
    bookings: bookingsRes.data || [],
    patients: patientsRes.data || [],
    medicalRecords: recordsRes.data || [],
    mfaByUserId,
  };
}

export async function adminToggleTherapistVerification(therapistId, nextVerified) {
  const client = ensureClient();
  const { data, error } = await client
    .from('therapist_profiles')
    .update({ is_verified: Boolean(nextVerified) })
    .eq('id', therapistId)
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message || 'Gagal mengubah status verifikasi STR terapis.');
  }
  markLocalMutation(`therapist:${therapistId}:verified:${Boolean(nextVerified)}`);
  broadcastRowChange('therapist_profiles', 'UPDATE', data, { id: therapistId });
  return data;
}

export async function adminUpdateTherapistAccount(therapistId, form) {
  const fullName = assertSafeDatabaseText('Nama Lengkap Terapis', form.fullName, 120);
  const strNumber = assertSafeDatabaseText('Nomor STR', form.strNumber || '', 60);
  const strValidUntil = assertSafeDatabaseText('Masa Berlaku STR', form.strValidUntil || 'Seumur Hidup', 60);
  const specialty = assertSafeDatabaseText('Spesialisasi', form.specialty || '', 140);

  if (fullName.length < 2) {
    throw new Error('Nama lengkap terapis wajib diisi.');
  }
  if (detectSqlInjectionAttempt(form.whatsapp) || !isValidWhatsappNumber(form.whatsapp)) {
    throw new Error('Nomor WhatsApp terapis tidak valid.');
  }
  const cleanWa = normalizeWhatsappNumber(form.whatsapp);

  const client = ensureClient();

  const { data, error } = await client
    .from('therapist_profiles')
    .update({
      full_name: fullName,
      whatsapp: cleanWa,
      str_number: strNumber || null,
      str_valid_until: strValidUntil || 'Seumur Hidup',
      specialty: specialty || 'Fisioterapi Umum & Homecare',
      is_verified: Boolean(form.isVerified),
    })
    .eq('id', therapistId)
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message || 'Gagal memperbarui data akun terapis.');
  }
  return data;
}

export async function adminUpdateBookingAssignmentOrStatus(bookingId, updates) {
  const payload = {};
  if (updates.status) {
    payload.status = updates.status;
    markLocalMutation(`booking:${bookingId}:status:${updates.status}`);
  }
  if (Object.hasOwn(updates, 'therapistId')) {
    payload.therapist_id = updates.therapistId || null;
  }
  if (updates.practitionerName) {
    payload.practitioner_name = sanitizeTextInput(updates.practitionerName, 140);
  }

  const client = ensureClient();

  const { data, error } = await client
    .from('bookings')
    .update(payload)
    .eq('id', bookingId)
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message || 'Gagal memperbarui jadwal booking.');
  }
  broadcastRowChange('bookings', 'UPDATE', data, { id: bookingId });
  return data;
}

export async function adminRescheduleBooking(
  bookingId,
  { bookingDate, bookingTime, therapistNotes = '' }
) {
  assertClientMutationRateLimit('admin_reschedule', { minIntervalMs: 700, maxPerMinute: 15 });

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

  const client = ensureClient();

  const { data, error } = await client
    .from('bookings')
    .update({
      booking_date: bookingDate,
      booking_time: bookingTime,
      therapist_notes: cleanNotes,
      status: 'rescheduled',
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

export async function adminAddPackageNextSession(
  parentBooking,
  { sessionNumber, bookingDate, bookingTime, therapistNotes = '' }
) {
  assertClientMutationRateLimit('admin_add_package_session', {
    minIntervalMs: 700,
    maxPerMinute: 20,
  });

  if (!parentBooking || parentBooking.booking_type !== 'package_6') {
    throw new Error('Jadwal ini bukan merupakan pesanan Paket 6 Sesi.');
  }
  const parsedSession = Number(sessionNumber);
  if (!Number.isInteger(parsedSession) || parsedSession < 2 || parsedSession > 6) {
    throw new Error('Nomor sesi lanjutan harus berada di antara sesi ke-2 sampai ke-6.');
  }
  if (!bookingDate || !/^\d{4}-\d{2}-\d{2}$/.test(String(bookingDate))) {
    throw new Error('Pilih tanggal kunjungan yang valid.');
  }
  if (!bookingTime || !/^[0-2][0-9]:[0-5][0-9]$/.test(String(bookingTime))) {
    throw new Error('Pilih jam kunjungan yang valid.');
  }

  const cleanNotes = assertSafeDatabaseText('Catatan Sesi Paket', therapistNotes || '', 400);
  const groupId = parentBooking.package_group_id || parentBooking.id;

  const payload = {
    therapist_id: parentBooking.therapist_id || null,
    customer_id: parentBooking.customer_id || null,
    patient_id: parentBooking.patient_id || null,
    patient_name: sanitizeTextInput(parentBooking.patient_name, 120),
    patient_age: sanitizeTextInput(parentBooking.patient_age || '-', 30) || '-',
    patient_gender: parentBooking.patient_gender === 'Perempuan' ? 'Perempuan' : 'Laki-laki',
    patient_whatsapp: parentBooking.patient_whatsapp || '',
    patient_address: sanitizeTextInput(parentBooking.patient_address || 'Surabaya', 350),
    patient_occupation: sanitizeTextInput(parentBooking.patient_occupation || '-', 100) || '-',
    service_name: sanitizeTextInput(parentBooking.service_name, 140),
    booking_date: bookingDate,
    booking_time: bookingTime,
    practitioner_name: sanitizeTextInput(parentBooking.practitioner_name, 140),
    chief_complaint: sanitizeTextInput(parentBooking.chief_complaint || '-', 500) || '-',
    medical_history: sanitizeTextInput(parentBooking.medical_history || 'Tidak ada', 500),
    therapist_notes: cleanNotes,
    booking_type: 'package_6',
    package_group_id: groupId,
    session_number: parsedSession,
    total_sessions: 6,
    status: 'confirmed',
    source: 'manual',
  };

  const client = ensureClient();

  const { data, error } = await client.from('bookings').insert(payload).select('*').single();

  if (error) {
    throw new Error(error.message || `Gagal menambahkan jadwal Sesi ke-${parsedSession}.`);
  }
  if (data?.id) {
    markLocalMutation(`booking:insert:${data.id}`);
    broadcastRowChange('bookings', 'INSERT', data, null);
  }
  return data;
}

export async function adminUpdatePatientAssignmentOrStatus(patientId, updates) {
  const payload = {};
  if (updates.status) {
    payload.status = updates.status;
    markLocalMutation(`patient:${patientId}:status:${updates.status}`);
  }
  if (Object.hasOwn(updates, 'therapistId')) {
    payload.therapist_id = updates.therapistId || null;
  }
  if (Object.hasOwn(updates, 'practitionerName')) {
    payload.practitioner_name = sanitizeTextInput(updates.practitionerName || '', 140);
  }

  const client = ensureClient();

  const { data, error } = await client
    .from('patients')
    .update(payload)
    .eq('id', patientId)
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message || 'Gagal memperbarui data pasien.');
  }
  broadcastRowChange('patients', 'UPDATE', data, { id: patientId });
  return data;
}

export async function adminDeleteSoapById(recordId) {
  const client = ensureClient();
  const { data, error } = await client
    .from('medical_records')
    .delete()
    .eq('id', recordId)
    .select('*')
    .maybeSingle();
  if (error) {
    throw new Error(error.message || 'Gagal menghapus dokumen rekam medis.');
  }
  if (!data) {
    throw new Error('Dokumen rekam medis tidak ditemukan.');
  }
  markLocalMutation(`soap:delete:${recordId}`);
  broadcastRowChange('medical_records', 'DELETE', null, data);
  return data;
}

export async function adminChangeTherapistPassword(
  therapistId,
  therapistEmail,
  newRawPassword,
  therapistName = ''
) {
  assertClientMutationRateLimit('admin_pw_reset', { minIntervalMs: 1500, maxPerMinute: 8 });
  const raw = String(newRawPassword || '');
  const cleanEmail = String(therapistEmail || '').trim().toLowerCase();
  if (!cleanEmail) {
    throw new Error('Alamat email terapis tidak valid.');
  }
  validateNewPasswordSecurity(raw, { email: cleanEmail, fullName: therapistName });

  const client = ensureClient();

  const derivedPassword = await deriveComboPasswordHash(cleanEmail, raw);
  const { error } = await client.rpc('admin_reset_therapist_password', {
    p_therapist_id: therapistId,
    p_derived_password: derivedPassword,
  });

  if (error) {
    if (/Could not find the function|does not exist/i.test(error.message)) {
      throw new Error(
        'Fungsi admin_reset_therapist_password belum aktif di Supabase. Jalankan ulang file supabase/schema.sql di SQL Editor terlebih dahulu.'
      );
    }
    throw new Error(
      mapPasswordUpdateErrorMessage(error, 'Gagal mengganti kata sandi akun terapis.')
    );
  }
  return true;
}

export async function adminResetTherapistMfa(therapistId) {
  assertClientMutationRateLimit('admin_mfa_reset', { minIntervalMs: 1500, maxPerMinute: 8 });
  const client = ensureClient();
  const { error } = await client.rpc('admin_reset_therapist_mfa', {
    p_therapist_id: therapistId,
  });
  if (error) {
    if (/Could not find the function|does not exist/i.test(error.message)) {
      throw new Error(
        'Fungsi admin_reset_therapist_mfa belum aktif di Supabase. Jalankan ulang file supabase/schema.sql di SQL Editor terlebih dahulu.'
      );
    }
    throw new Error(error.message || 'Gagal mereset 2FA Authenticator terapis.');
  }
  return true;
}

export function subscribeAdminRealtime(onDataChange, onRealtimeNotify) {
  if (!isSupabaseConfigured || !supabase) {
    return () => { };
  }

  const tables = [
    'therapist_profiles',
    'therapist_cvs',
    'therapist_availability',
    'bookings',
    'patients',
    'medical_records',
  ];

  let channel = supabase.channel('kinetra-admin-global');
  tables.forEach((tbl) => {
    channel = channel.on(
      'postgres_changes',
      { event: '*', schema: 'public', table: tbl },
      (payload) => {
        onDataChange();
        if (!onRealtimeNotify) return;

        if (tbl === 'bookings') {
          const row = payload?.new;
          if (payload?.eventType === 'INSERT' && row?.source === 'website') {
            onRealtimeNotify({
              type: 'booking',
              title: 'Pesanan Pelanggan Baru Masuk!',
              message: `${row.patient_name} memesan ${row.service_name} (${row.booking_date} • ${row.booking_time} WIB).`,
            });
          } else if (payload?.eventType === 'UPDATE' && row?.status === 'rescheduled') {
            onRealtimeNotify({
              type: 'schedule',
              title: 'Jadwal Kunjungan Dijadwalkan Ulang',
              message: `Terapis mengubah jadwal ${row.patient_name} ke ${row.booking_date} pukul ${row.booking_time} WIB.`,
            });
          }
        } else if (
          tbl === 'therapist_profiles' &&
          payload?.eventType === 'INSERT' &&
          payload?.new?.account_role === 'therapist'
        ) {
          onRealtimeNotify({
            type: 'info',
            title: 'Mitra Fisioterapis Baru',
            message: `${payload.new.full_name} baru saja mendaftarkan akun mitra fisioterapis.`,
          });
        }
      }
    );
  });
  channel.subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
