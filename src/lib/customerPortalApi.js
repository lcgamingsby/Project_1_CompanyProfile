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

async function safeSyncCustomerRecords(client) {
  try {
    await client.rpc('sync_customer_records_by_whatsapp');
  } catch {
    // Abaikan jika fungsi sinkronisasi opsional belum dijalankan di SQL Editor
  }
}

/**
 * Memuat data Dashboard Pelanggan:
 * profil akun pelanggan, jadwal booking sendiri, status program fisioterapi,
 * serta ringkasan evaluasi sesi & program latihan mandiri di rumah (home_program).
 */
export async function fetchCustomerPortalBundle(customerId) {
  const client = ensureClient();

  // Tautkan otomatis riwayat booking/pasien lama yang memiliki nomor WA sama dengan akun ini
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
      .select(
        'id, patient_id, patient_name, session_date, session_number, service_name, pain_scale, soap_assessment, soap_plan, home_program, created_at'
      )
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

/**
 * Menyimpan perubahan data diri pelanggan agar booking kunjungan berikutnya otomatis terisi.
 */
export async function saveCustomerProfile(customerId, email, form) {
  const client = ensureClient();

  const fullName = assertSafeDatabaseText('Nama Lengkap', form.fullName, 120);
  const age = assertSafeDatabaseText('Umur', form.age || '-', 30) || '-';
  const occupation = assertSafeDatabaseText('Pekerjaan', form.occupation || '-', 100) || '-';
  const address = assertSafeDatabaseText('Alamat Lengkap Homecare', form.address || '', 350);
  const medicalNotes = assertSafeDatabaseText('Riwayat Medis / Alergi', form.medicalNotes || '', 500);

  if (fullName.length < 2) {
    throw new Error('Nama lengkap wajib diisi minimal 2 karakter.');
  }
  if (detectSqlInjectionAttempt(form.whatsapp) || !isValidWhatsappNumber(form.whatsapp)) {
    throw new Error('Masukkan nomor WhatsApp aktif yang valid (9–15 digit angka).');
  }
  const cleanWa = normalizeWhatsappNumber(form.whatsapp);
  const cleanGender = form.gender === 'Perempuan' ? 'Perempuan' : 'Laki-laki';

  const { data, error } = await client
    .from('customer_profiles')
    .upsert(
      {
        id: customerId,
        email: String(email || '').trim().toLowerCase(),
        full_name: fullName,
        whatsapp: cleanWa,
        age,
        gender: cleanGender,
        occupation,
        address,
        medical_notes: medicalNotes,
      },
      { onConflict: 'id' }
    )
    .select('*')
    .single();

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

/**
 * Membuat pesanan jadwal kunjungan homecare langsung dari Dashboard Pelanggan.
 * Menargetkan secara eksklusif fisioterapis yang dipilih oleh pelanggan (`therapist_id`).
 */
export async function createCustomerPortalBooking(customerId, form) {
  const client = ensureClient();

  const patientName = assertSafeDatabaseText('Nama Lengkap Pasien', form.patientName, 120);
  const patientAge = assertSafeDatabaseText('Umur Pasien', form.patientAge || '-', 30) || '-';
  const patientAddress = assertSafeDatabaseText('Alamat Kunjungan', form.patientAddress, 350);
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

  const payload = {
    customer_id: customerId,
    ...(chosenTherapistId ? { therapist_id: chosenTherapistId } : {}),
    patient_name: patientName,
    patient_age: patientAge,
    patient_gender: form.patientGender === 'Perempuan' ? 'Perempuan' : 'Laki-laki',
    patient_whatsapp: cleanWa,
    patient_address: patientAddress,
    patient_occupation: patientOccupation,
    service_name: sanitizeTextInput(serviceName, 140),
    booking_date: form.bookingDate,
    booking_time: form.bookingTime || '09:00',
    practitioner_name: sanitizeTextInput(practitionerName, 140),
    chief_complaint: chiefComplaint,
    medical_history: medicalHistory,
    status: 'pending',
    source: 'website',
  };

  const { data, error } = await client.from('bookings').insert(payload).select('*').single();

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

/**
 * Membatalkan pesanan pelanggan sendiri selama statusnya masih 'pending' (Menunggu Konfirmasi).
 */
export async function cancelCustomerPendingBooking(customerId, bookingId) {
  const client = ensureClient();
  markLocalMutation(`booking:${bookingId}:status:cancelled`);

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

/**
 * Ganti / Reset Kata Sandi Akun Pelanggan saat sudah login:
 * Memverifikasi sesi JWT login aktif (+ level AAL2 jika 2FA Authenticator aktif)
 * lalu menyimpan hash berlapis PBKDF2-HMAC-SHA-256 + SHA-256 (kp1$...) -> Bcrypt.
 */
export async function resetCustomerForgottenPasswordLoggedIn({ email, newRawPassword }) {
  const client = ensureClient();

  const { data: sessionRes } = await client.auth.getSession();
  if (!sessionRes?.session?.user) {
    throw new Error('Akses ditolak: Silakan masuk terlebih dahulu.');
  }

  const { data: aalData } = await client.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aalData?.nextLevel === 'aal2' && aalData?.currentLevel !== 'aal2') {
    throw new Error('Selesaikan verifikasi kode 2FA Authenticator terlebih dahulu.');
  }

  const raw = String(newRawPassword || '');
  if (raw.length < 6) {
    throw new Error('Kata sandi baru minimal terdiri dari 6 karakter.');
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
        throw new Error(fallbackErr.message || 'Gagal memperbarui kata sandi akun pelanggan.');
      }
      return true;
    }
    throw new Error(error.message || 'Gagal memperbarui kata sandi akun pelanggan.');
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
          message: `Fisioterapis menambahkan catatan evaluasi Sesi ke-${payload.new.session_number || 1}.`,
        });
      }
    }
  );

  channel.subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
