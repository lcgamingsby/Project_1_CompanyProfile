import { supabase, isSupabaseConfigured, getSupabaseConfigErrorMessage } from './supabaseClient';
import {
  assertSafeDatabaseText,
  deriveComboPasswordHash,
  detectSqlInjectionAttempt,
  sanitizeTextInput,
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

/**
 * Memuat seluruh data klinik untuk Administrator:
 * semua akun terapis, semua CV, semua jam praktik, semua booking, semua pasien, dan semua rekam medis SOAP.
 */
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
  const client = ensureClient();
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
  const client = ensureClient();
  if (updates.status === 'rescheduled') {
    throw new Error(
      'Penjadwalan ulang (Reschedule) hanya dapat dilakukan oleh Fisioterapis melalui Dashboard Terapis.'
    );
  }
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

export async function adminUpdatePatientAssignmentOrStatus(patientId, updates) {
  const client = ensureClient();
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
    throw new Error(error.message || 'Gagal menghapus dokumen rekam medis SOAP.');
  }
  if (!data) {
    throw new Error('Dokumen SOAP tidak ditemukan.');
  }
  markLocalMutation(`soap:delete:${recordId}`);
  broadcastRowChange('medical_records', 'DELETE', null, data);
  return data;
}

/**
 * KHUSUS ADMIN: Mengganti kata sandi akun mitra terapis menggunakan hash berlapis
 * PBKDF2-HMAC-SHA-256 + SHA-256 (kp1$...) -> Bcrypt di Supabase Auth.
 */
export async function adminChangeTherapistPassword(therapistId, therapistEmail, newRawPassword) {
  const client = ensureClient();
  const raw = String(newRawPassword || '');
  if (raw.length < 6) {
    throw new Error('Kata sandi baru terapis minimal terdiri dari 6 karakter.');
  }
  const cleanEmail = String(therapistEmail || '').trim().toLowerCase();
  if (!cleanEmail) {
    throw new Error('Alamat email terapis tidak valid.');
  }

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
    throw new Error(error.message || 'Gagal mengganti kata sandi akun terapis.');
  }
  return true;
}

/**
 * KHUSUS ADMIN: Mereset Verifikasi Dua Langkah (2FA Authenticator) terapis jika ganti/hilang HP.
 */
export async function adminResetTherapistMfa(therapistId) {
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
    return () => {};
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
