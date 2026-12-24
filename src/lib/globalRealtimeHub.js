import { supabase, isSupabaseConfigured } from './supabaseClient';
import { isTrustedSameOrigin, sanitizeTextInput } from './securityUtils';

const localMutations = new Map();
const emittedToastEvents = new Map();
const processedRowEvents = new Map();
const rowEventListeners = new Set();

const ALLOWED_SYNC_TABLES = new Set([
  'bookings',
  'patients',
  'medical_records',
  'therapist_profiles',
  'customer_profiles',
  'therapist_cvs',
  'therapist_availability',
]);
const ALLOWED_SYNC_EVENTS = new Set(['INSERT', 'UPDATE', 'DELETE', 'SYNC']);
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function sanitizeUuidOrNull(val) {
  const s = String(val || '').trim();
  return UUID_REGEX.test(s) ? s : null;
}

const BROADCAST_CHANNEL_NAME = 'kinetra_realtime_bus_v1';
const WS_BROADCAST_CHANNEL_NAME = 'kinetra-ws-broadcast-v1';
const INSTANCE_TAB_ID = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

let sharedBroadcast = null;
function getBroadcastBus() {
  if (typeof window === 'undefined' || typeof window.BroadcastChannel === 'undefined') {
    return null;
  }
  if (!sharedBroadcast) {
    try {
      sharedBroadcast = new window.BroadcastChannel(BROADCAST_CHANNEL_NAME);
    } catch {
      return null;
    }
  }
  return sharedBroadcast;
}

let sharedWsChannel = null;
let sharedWsSubscribed = false;
let activeWsSyncHandler = null;

function ensureWsBroadcastChannel() {
  if (!isSupabaseConfigured || !supabase) return null;
  if (!sharedWsChannel) {
    sharedWsChannel = supabase.channel(WS_BROADCAST_CHANNEL_NAME, {
      config: {
        broadcast: { self: false, ack: false },
      },
    });
    sharedWsChannel.on('broadcast', { event: 'db_row_sync' }, (packet) => {
      if (typeof activeWsSyncHandler === 'function') {
        activeWsSyncHandler(packet?.payload);
      }
    });
    sharedWsChannel.subscribe((status) => {
      sharedWsSubscribed = status === 'SUBSCRIBED';
    });
  }
  return sharedWsChannel;
}

const MAX_DEDUPE_CACHE_SIZE = 500;

function cleanupMap(map, ttlMs) {
  const now = Date.now();
  for (const [k, ts] of map.entries()) {
    if (now - ts > ttlMs) {
      map.delete(k);
    }
  }
  if (map.size > MAX_DEDUPE_CACHE_SIZE) {
    const excess = map.size - MAX_DEDUPE_CACHE_SIZE;
    let removed = 0;
    for (const k of map.keys()) {
      map.delete(k);
      removed += 1;
      if (removed >= excess) break;
    }
  }
}

export function markLocalMutation(key) {
  if (!key) return;
  cleanupMap(localMutations, 12000);
  localMutations.set(String(key), Date.now());
}

function wasRecentlyMutatedLocally(key) {
  cleanupMap(localMutations, 12000);
  return localMutations.has(String(key));
}

function shouldEmitToastOnce(eventKey) {
  cleanupMap(emittedToastEvents, 15000);
  if (emittedToastEvents.has(eventKey)) return false;
  emittedToastEvents.set(eventKey, Date.now());
  return true;
}

function shouldProcessRowEventOnce(eventSig) {
  cleanupMap(processedRowEvents, 8000);
  if (processedRowEvents.has(eventSig)) return false;
  processedRowEvents.set(eventSig, Date.now());
  return true;
}

function buildSafeBroadcastMeta(row, oldRow) {
  const src = row || oldRow || {};
  return {
    id: sanitizeUuidOrNull(src.id),
    therapist_id: sanitizeUuidOrNull(src.therapist_id),
    customer_id: sanitizeUuidOrNull(src.customer_id),
    patient_id: sanitizeUuidOrNull(src.patient_id),
    patient_name: sanitizeTextInput(src.patient_name || src.full_name || '', 120),
    full_name: sanitizeTextInput(src.full_name || src.patient_name || '', 120),
    service_name: sanitizeTextInput(src.service_name || '', 140),
    booking_date: sanitizeTextInput(src.booking_date || '', 20),
    booking_time: sanitizeTextInput(src.booking_time || '', 10),
    booking_type: sanitizeTextInput(src.booking_type || '', 20),
    session_number: Number.isFinite(Number(src.session_number)) ? Number(src.session_number) : null,
    total_sessions: Number.isFinite(Number(src.total_sessions)) ? Number(src.total_sessions) : null,
    status: sanitizeTextInput(src.status || '', 30),
    source: sanitizeTextInput(src.source || '', 20),
    session_number: Number.isFinite(Number(src.session_number)) ? Number(src.session_number) : null,
    therapist_notes: sanitizeTextInput(src.therapist_notes || '', 400),
    is_verified: typeof src.is_verified === 'boolean' ? src.is_verified : undefined,
    updated_at: sanitizeTextInput(src.updated_at || '', 40),
  };
}

export function broadcastRowChange(table, eventType, newRow = null, oldRow = null) {
  const bus = getBroadcastBus();
  if (bus) {
    try {
      bus.postMessage({
        kind: 'row_event',
        senderTabId: INSTANCE_TAB_ID,
        table,
        eventType,
        new: newRow,
        old: oldRow,
      });
    } catch {

    }
  }

  if (!isSupabaseConfigured || !supabase) return;
  const meta = buildSafeBroadcastMeta(newRow, oldRow);
  const recordId = meta.id || meta.therapist_id || null;
  if (!recordId && table !== 'therapist_cvs' && table !== 'therapist_availability') return;

  const wsPayload = {
    kind: 'ws_row_sync',
    senderTabId: INSTANCE_TAB_ID,
    table,
    eventType,
    recordId,
    meta,
  };

  const ws = ensureWsBroadcastChannel();
  if (!ws) return;

  if (sharedWsSubscribed) {
    ws.send({
      type: 'broadcast',
      event: 'db_row_sync',
      payload: wsPayload,
    }).catch(() => { });
  } else if (typeof ws.httpSend === 'function') {
    ws.httpSend('db_row_sync', wsPayload).catch(() => { });
  }
}

export function broadcastCrossTabPing(table = 'therapist_cvs') {
  broadcastRowChange(table, 'SYNC', null, null);
}

function dispatchRowEventToSubscribers(evt) {
  rowEventListeners.forEach((fn) => {
    try {
      fn(evt);
    } catch {

    }
  });
}

export function subscribeRealtimeRowEvent(listener) {
  ensureWsBroadcastChannel();
  rowEventListeners.add(listener);
  return () => {
    rowEventListeners.delete(listener);
  };
}

const PATIENT_STATUS_LABELS = {
  waiting_first_visit: 'Menunggu Sesi Perdana',
  active: 'Aktif Menjalani Program',
  home_program: 'Evaluasi & Latihan Mandiri',
  completed: 'Program Selesai / Pulih Optimal',
  inactive: 'Program Ditunda Sementara',
};

export function startGlobalUserRealtimeHub(userId, role, initialVerified, onNotify) {
  if (!isSupabaseConfigured || !supabase || !userId || !role) {
    return () => { };
  }

  let disposed = false;
  let activePostgresChannel = null;
  let reconnectTimer = null;
  let ownVerifiedSnap = Boolean(initialVerified);

  const bookingsMemory = new Map();
  const patientsMemory = new Map();
  const soapMemory = new Map();

  const fireToastOnce = (eventKey, toastObj) => {
    if (disposed || !onNotify) return;
    if (wasRecentlyMutatedLocally(eventKey)) return;
    if (!shouldEmitToastOnce(eventKey)) return;
    onNotify(toastObj);
  };

  const seedMemoryOnce = async () => {
    try {
      const bQuery =
        role === 'customer'
          ? supabase
            .from('bookings')
            .select('id, customer_id, therapist_id, patient_name, service_name, booking_date, booking_time, status, therapist_notes')
            .eq('customer_id', userId)
          : supabase
            .from('bookings')
            .select('id, customer_id, therapist_id, patient_name, service_name, booking_date, booking_time, status, therapist_notes');

      const pQuery =
        role === 'customer'
          ? supabase.from('patients').select('id, customer_id, therapist_id, full_name, status').eq('customer_id', userId)
          : supabase.from('patients').select('id, customer_id, therapist_id, full_name, status');

      const sQuery = supabase
        .from('medical_records')
        .select('id, patient_id, therapist_id, patient_name, session_number');

      const [bRes, pRes, sRes] = await Promise.all([bQuery, pQuery, sQuery]);
      (bRes.data || []).forEach((b) => bookingsMemory.set(b.id, b));
      (pRes.data || []).forEach((p) => patientsMemory.set(p.id, p));
      (sRes.data || []).forEach((s) => soapMemory.set(s.id, s));
    } catch {

    }
  };

  const processIncomingEvent = ({ table, eventType, new: row, old: oldRow }) => {
    if (disposed || !table || !eventType) return;

    const pk =
      row?.id ||
      row?.therapist_id ||
      oldRow?.id ||
      oldRow?.therapist_id ||
      'unknown';
    const stamp =
      eventType === 'DELETE'
        ? 'del'
        : row?.updated_at || `${row?.status || ''}:${row?.booking_date || ''}:${row?.booking_time || ''}`;
    const sig = `${table}:${eventType}:${pk}:${stamp}`;
    if (pk !== 'unknown' && !shouldProcessRowEventOnce(sig)) {
      return;
    }

    dispatchRowEventToSubscribers({ table, eventType, new: row, old: oldRow });

    if (table === 'bookings') {
      if (eventType === 'INSERT' && row?.id) {
        bookingsMemory.set(row.id, row);

        const insertKey = `booking:insert:${row.id}`;
        const isPackageFollowup =
          row.booking_type === 'package_6' && Number(row.session_number || 1) > 1;
        if (role === 'customer' && row.customer_id === userId && isPackageFollowup) {
          fireToastOnce(insertKey, {
            type: 'schedule',
            title: `Jadwal Paket Sesi ke-${row.session_number}/6 Ditambahkan`,
            message: `Admin menjadwalkan Sesi ke-${row.session_number} layanan ${row.service_name} pada ${row.booking_date} pukul ${row.booking_time} WIB.`,
          });
        } else if (role === 'therapist') {
          if (row.therapist_id === userId && isPackageFollowup) {
            fireToastOnce(insertKey, {
              type: 'schedule',
              title: `Jadwal Paket Sesi ke-${row.session_number}/6`,
              message: `Admin menambahkan jadwal Sesi ke-${row.session_number} untuk ${row.patient_name} (${row.booking_date} • ${row.booking_time} WIB).`,
            });
          } else if (row.therapist_id === userId && row.source === 'website') {
            fireToastOnce(insertKey, {
              type: 'booking',
              title: 'Pesanan Kunjungan Baru Masuk!',
              message: `${row.patient_name} memesan layanan ${row.service_name}${row.booking_type === 'package_6' ? ' (Paket 6 Sesi • Sesi 1/6)' : ''} (${row.booking_date} • ${row.booking_time} WIB).`,
            });
          }
        } else if (role === 'admin' && row.source === 'website') {
          fireToastOnce(insertKey, {
            type: 'booking',
            title: 'Pesanan Pelanggan Baru Masuk!',
            message: `${row.patient_name} memesan ${row.service_name}${row.booking_type === 'package_6' ? ' (Paket 6 Sesi • Sesi 1/6)' : ''} (${row.booking_date} • ${row.booking_time} WIB).`,
          });
        }
      } else if (eventType === 'UPDATE' && row?.id) {
        const prev = bookingsMemory.get(row.id) || oldRow || {};
        bookingsMemory.set(row.id, { ...prev, ...row });

        const dateOrTimeChanged =
          (prev.booking_date && prev.booking_date !== row.booking_date) ||
          (prev.booking_time && prev.booking_time !== row.booking_time);
        const scheduleChanged =
          dateOrTimeChanged ||
          (row.status === 'rescheduled' && prev.status !== 'rescheduled') ||
          (row.status === 'rescheduled' &&
            prev.therapist_notes !== undefined &&
            prev.therapist_notes !== (row.therapist_notes || ''));

        const statusChanged = !prev.status || prev.status !== row.status;
        const newlyAssignedToMe =
          role === 'therapist' &&
          row.therapist_id === userId &&
          prev.therapist_id &&
          prev.therapist_id !== userId;

        if (role === 'customer' && row.customer_id === userId) {
          if (scheduleChanged && row.status === 'rescheduled') {
            fireToastOnce(
              `booking:${row.id}:resched:${row.booking_date}:${row.booking_time}:${row.therapist_notes || ''}`,
              {
                type: 'schedule',
                title: 'Jadwal Kunjungan Dijadwalkan Ulang',
                message: `Jadwal ${row.service_name} diperbarui ke ${row.booking_date} pukul ${row.booking_time} WIB.${row.therapist_notes ? ` Catatan: ${row.therapist_notes}` : ''
                  }`,
              }
            );
          } else if (statusChanged && row.status === 'confirmed') {
            fireToastOnce(`booking:${row.id}:status:confirmed`, {
              type: 'schedule',
              title: 'Jadwal Kunjungan Dikonfirmasi!',
              message: `Fisioterapis mengonfirmasi kunjungan ${row.service_name} (${row.booking_date} • ${row.booking_time} WIB).`,
            });
          } else if (statusChanged && row.status === 'completed') {
            fireToastOnce(`booking:${row.id}:status:completed`, {
              type: 'success',
              title: 'Sesi Fisioterapi Selesai',
              message: `Sesi layanan ${row.service_name} Anda telah selesai dilaksanakan.`,
            });
          } else if (statusChanged && row.status === 'cancelled') {
            fireToastOnce(`booking:${row.id}:status:cancelled`, {
              type: 'warning',
              title: 'Jadwal Kunjungan Dibatalkan',
              message: `Jadwal kunjungan ${row.service_name} (${row.booking_date}) telah dibatalkan.`,
            });
          }
        } else if (role === 'therapist') {
          if (row.therapist_id !== userId) return;

          if (newlyAssignedToMe) {
            fireToastOnce(`booking:${row.id}:assigned:${userId}`, {
              type: 'booking',
              title: 'Penugasan Jadwal Kunjungan Baru',
              message: `Admin menugaskan kunjungan pasien ${row.patient_name} (${row.booking_date} • ${row.booking_time} WIB) kepada Anda.`,
            });
          } else if (scheduleChanged && row.status === 'rescheduled') {
            fireToastOnce(
              `booking:${row.id}:resched:${row.booking_date}:${row.booking_time}:${row.therapist_notes || ''}`,
              {
                type: 'schedule',
                title: 'Jadwal Kunjungan Dijadwalkan Ulang',
                message: `Admin menjadwalkan ulang kunjungan ${row.patient_name} ke ${row.booking_date} pukul ${row.booking_time} WIB.${row.therapist_notes ? ` Catatan: ${row.therapist_notes}` : ''}`,
              }
            );
          } else if (statusChanged && row.status === 'cancelled') {
            fireToastOnce(`booking:${row.id}:status:cancelled`, {
              type: 'warning',
              title: 'Pesanan Kunjungan Dibatalkan',
              message: `Jadwal ${row.patient_name} (${row.booking_date} • ${row.booking_time} WIB) telah dibatalkan.`,
            });
          }
        } else if (role === 'admin') {
          if (scheduleChanged && row.status === 'rescheduled') {
            fireToastOnce(
              `booking:${row.id}:resched:${row.booking_date}:${row.booking_time}:${row.therapist_notes || ''}`,
              {
                type: 'schedule',
                title: 'Jadwal Diubah oleh Fisioterapis',
                message: `Kunjungan ${row.patient_name} dijadwalkan ulang ke ${row.booking_date} pukul ${row.booking_time} WIB.`,
              }
            );
          } else if (statusChanged && row.status === 'cancelled') {
            fireToastOnce(`booking:${row.id}:status:cancelled`, {
              type: 'warning',
              title: 'Jadwal Kunjungan Dibatalkan',
              message: `Pesanan atas nama ${row.patient_name} (${row.booking_date}) dibatalkan.`,
            });
          }
        }
      } else if (eventType === 'DELETE' && oldRow?.id) {
        const mem = bookingsMemory.get(oldRow.id);
        const mergedOld = { ...(mem || {}), ...oldRow };
        bookingsMemory.delete(oldRow.id);

        const delKey = `booking:delete:${oldRow.id}`;
        if (role === 'customer' && (mergedOld.customer_id === userId || mem)) {
          fireToastOnce(delKey, {
            type: 'warning',
            title: 'Jadwal Kunjungan Dihapus',
            message: `Jadwal ${mergedOld.service_name || 'fisioterapi'}${mergedOld.booking_date ? ` (${mergedOld.booking_date})` : ''
              } telah dihapus dari daftar jadwal.`,
          });
        } else if (
          role === 'therapist' &&
          (mergedOld.therapist_id === userId || mem)
        ) {
          fireToastOnce(delKey, {
            type: 'warning',
            title: 'Jadwal Kunjungan Dihapus',
            message: `Jadwal ${mergedOld.patient_name || 'pasien'}${mergedOld.booking_date ? ` (${mergedOld.booking_date})` : ''
              } telah dihapus oleh Administrator.`,
          });
        } else if (role === 'admin') {
          fireToastOnce(delKey, {
            type: 'warning',
            title: 'Jadwal Kunjungan Dihapus',
            message: `Jadwal ${mergedOld.patient_name || 'pasien'}${mergedOld.booking_date ? ` (${mergedOld.booking_date})` : ''
              } telah dihapus oleh fisioterapis.`,
          });
        }
      }
    } else if (table === 'patients') {
      if ((eventType === 'INSERT' || eventType === 'UPDATE') && row?.id) {
        const prev = patientsMemory.get(row.id) || oldRow || {};
        patientsMemory.set(row.id, { ...prev, ...row });

        if (eventType === 'UPDATE' && role === 'customer' && row.customer_id === userId) {
          if (!prev.status || prev.status !== row.status) {
            fireToastOnce(`patient:${row.id}:status:${row.status}`, {
              type: 'info',
              title: 'Progres Program Diperbarui',
              message: `Status program terapi Anda kini: ${PATIENT_STATUS_LABELS[row.status] || row.status
                }.`,
            });
          }
        }
      } else if (eventType === 'DELETE' && oldRow?.id) {
        const mem = patientsMemory.get(oldRow.id);
        const mergedOld = { ...(mem || {}), ...oldRow };
        patientsMemory.delete(oldRow.id);

        const delKey = `patient:delete:${oldRow.id}`;
        if (role === 'customer' && (mergedOld.customer_id === userId || mem)) {
          fireToastOnce(delKey, {
            type: 'warning',
            title: 'Data Program Pasien Dihapus',
            message: `Data program terapi${mergedOld.service_name ? ` (${mergedOld.service_name})` : ''
              } telah dihapus oleh fisioterapis/admin.`,
          });
        } else if (role === 'admin') {
          fireToastOnce(delKey, {
            type: 'warning',
            title: 'Data Pasien Dihapus',
            message: `Data pasien ${mergedOld.full_name || ''} telah dihapus dari direktori.`,
          });
        } else if (
          role === 'therapist' &&
          (mergedOld.therapist_id === userId || mem)
        ) {
          fireToastOnce(delKey, {
            type: 'warning',
            title: 'Data Pasien Dihapus',
            message: `Data pasien ${mergedOld.full_name || ''} telah dihapus oleh Administrator.`,
          });
        }
      }
    } else if (table === 'medical_records') {
      if (eventType === 'INSERT' && row?.id) {
        soapMemory.set(row.id, row);
        if (role === 'customer') {
          fireToastOnce(`soap:insert:${row.id}`, {
            type: 'info',
            title: 'Evaluasi & Latihan Mandiri Baru',
            message: 'Fisioterapis menambahkan catatan evaluasi & latihan mandiri baru.',
          });
        } else if (role === 'admin') {
          fireToastOnce(`soap:insert:${row.id}`, {
            type: 'info',
            title: 'Rekam Medis Baru',
            message: `Dokumen rekam medis untuk ${row.patient_name} telah disimpan.`,
          });
        }
      } else if (eventType === 'UPDATE' && row?.id) {
        soapMemory.set(row.id, row);
        if (role === 'customer') {
          fireToastOnce(`soap:update:${row.id}:${row.updated_at || Date.now()}`, {
            type: 'info',
            title: 'Evaluasi Sesi Diperbarui',
            message: 'Catatan evaluasi & latihan mandiri telah diperbarui oleh fisioterapis.',
          });
        }
      } else if (eventType === 'DELETE' && oldRow?.id) {
        const mem = soapMemory.get(oldRow.id);
        const mergedOld = { ...(mem || {}), ...oldRow };
        soapMemory.delete(oldRow.id);

        const delKey = `soap:delete:${oldRow.id}`;
        const belongsToCustomerPatient =
          mergedOld.patient_id && patientsMemory.get(mergedOld.patient_id)?.customer_id === userId;

        if (role === 'customer' && (belongsToCustomerPatient || mem)) {
          fireToastOnce(delKey, {
            type: 'warning',
            title: 'Catatan Evaluasi Dihapus',
            message: 'Catatan evaluasi & latihan mandiri telah dihapus oleh fisioterapis.',
          });
        } else if (role === 'therapist' && (mergedOld.therapist_id === userId || mem)) {
          fireToastOnce(delKey, {
            type: 'warning',
            title: 'Dokumen Rekam Medis Dihapus',
            message: `Dokumen rekam medis ${mergedOld.patient_name || 'pasien'} telah dihapus oleh Administrator.`,
          });
        } else if (role === 'admin') {
          fireToastOnce(delKey, {
            type: 'warning',
            title: 'Dokumen Rekam Medis Dihapus',
            message: `Dokumen rekam medis ${mergedOld.patient_name || 'pasien'} telah dihapus.`,
          });
        }
      }
    } else if (table === 'therapist_profiles') {
      if (
        role === 'therapist' &&
        eventType === 'UPDATE' &&
        row?.id === userId &&
        Boolean(row.is_verified) !== ownVerifiedSnap
      ) {
        ownVerifiedSnap = Boolean(row.is_verified);
        fireToastOnce(`therapist:${userId}:verified:${ownVerifiedSnap}`, {
          type: ownVerifiedSnap ? 'success' : 'warning',
          title: ownVerifiedSnap ? 'Lisensi STR Terverifikasi!' : 'Status Verifikasi STR Diubah',
          message: ownVerifiedSnap
            ? 'Administrator telah memverifikasi lisensi STR akun mitra Anda.'
            : 'Status verifikasi STR akun Anda telah diperbarui oleh Administrator.',
        });
      } else if (role === 'admin' && eventType === 'INSERT' && row?.account_role === 'therapist') {
        fireToastOnce(`therapist:insert:${row.id}`, {
          type: 'info',
          title: 'Mitra Fisioterapis Baru',
          message: `${row.full_name} baru saja mendaftarkan akun mitra fisioterapis.`,
        });
      } else if (eventType === 'DELETE' && oldRow?.id === userId && typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('kinetra:account-deleted', { detail: { userId, table } })
        );
      }
    } else if (table === 'customer_profiles') {
      if (role === 'admin' && eventType === 'INSERT' && row?.id) {
        fireToastOnce(`customer:insert:${row.id}`, {
          type: 'info',
          title: 'Akun Pelanggan Baru',
          message: `${row.full_name} baru saja membuat akun pelanggan.`,
        });
      } else if (eventType === 'DELETE' && oldRow?.id === userId && typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('kinetra:account-deleted', { detail: { userId, table } })
        );
      }
    }
  };

  const handleWsBroadcastSync = async (msg) => {
    if (disposed || !msg || msg.senderTabId === INSTANCE_TAB_ID || msg.kind !== 'ws_row_sync') {
      return;
    }

    const { table, eventType } = msg;
    if (!ALLOWED_SYNC_TABLES.has(table) || !ALLOWED_SYNC_EVENTS.has(eventType)) {
      return;
    }

    const safeMeta = buildSafeBroadcastMeta(msg.meta, null);
    const recordId = sanitizeUuidOrNull(msg.recordId);

    if (eventType === 'DELETE') {
      if (!recordId) return;
      try {
        const pkCol =
          table === 'therapist_cvs' || table === 'therapist_availability' ? 'therapist_id' : 'id';
        const { data: stillExists, error: verifyErr } = await supabase
          .from(table)
          .select(pkCol)
          .eq(pkCol, recordId)
          .maybeSingle();

        if (!verifyErr && stillExists) {
          return;
        }
      } catch {

      }

      processIncomingEvent({
        table,
        eventType: 'DELETE',
        new: null,
        old: { ...safeMeta, id: recordId },
      });
      return;
    }

    if (table === 'therapist_cvs' || table === 'therapist_availability') {
      dispatchRowEventToSubscribers({ table, eventType, new: safeMeta, old: null });
      return;
    }

    if (!recordId) return;

    const meta = safeMeta;

    if (role === 'customer') {
      if (table === 'bookings' && meta?.customer_id && meta.customer_id !== userId) return;
      if (table === 'patients' && meta?.customer_id && meta.customer_id !== userId) return;
      if (
        table === 'medical_records' &&
        meta?.patient_id &&
        patientsMemory.size > 0 &&
        !patientsMemory.has(meta.patient_id)
      ) {
        return;
      }
      if (table === 'therapist_profiles' || table === 'customer_profiles') return;
    } else if (role === 'therapist') {
      if (
        (table === 'bookings' || table === 'patients' || table === 'medical_records') &&
        meta?.therapist_id &&
        meta.therapist_id !== userId &&
        !(table === 'bookings' && eventType === 'UPDATE' && bookingsMemory.has(recordId)) &&
        !(table === 'patients' && eventType === 'UPDATE' && patientsMemory.has(recordId))
      ) {
        return;
      }
      if (table === 'customer_profiles') return;
    }

    try {
      const { data: freshRow, error } = await supabase
        .from(table)
        .select('*')
        .eq('id', recordId)
        .maybeSingle();

      if (!error && freshRow) {
        processIncomingEvent({
          table,
          eventType,
          new: freshRow,
          old: meta || null,
        });
      }
    } catch {

    }
  };

  const connectAuthenticatedRealtimeChannels = async () => {
    if (disposed) return;

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      if (sessionData?.session?.access_token) {
        await supabase.realtime.setAuth(sessionData.session.access_token);
      }
    } catch {

    }

    if (disposed) return;

    ensureWsBroadcastChannel();
    activeWsSyncHandler = handleWsBroadcastSync;

    if (activePostgresChannel) {
      supabase.removeChannel(activePostgresChannel);
      activePostgresChannel = null;
    }

    const watchedTables = [
      'bookings',
      'patients',
      'medical_records',
      'therapist_profiles',
      'customer_profiles',
      'therapist_cvs',
      'therapist_availability',
    ];

    let ch = supabase.channel(`kinetra-pg-${role}-${userId}-${Date.now()}`);
    watchedTables.forEach((tbl) => {
      ch = ch.on('postgres_changes', { event: '*', schema: 'public', table: tbl }, (payload) => {
        processIncomingEvent({
          table: tbl,
          eventType: payload.eventType,
          new: payload.new || null,
          old: payload.old || null,
        });
      });
    });

    ch.subscribe((status) => {
      if (disposed) return;
      if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        clearTimeout(reconnectTimer);
        reconnectTimer = setTimeout(() => {
          connectAuthenticatedRealtimeChannels();
        }, 3000);
      }
    });

    activePostgresChannel = ch;
  };

  const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
    if (disposed) return;
    if ((event === 'TOKEN_REFRESHED' || event === 'SIGNED_IN') && session?.access_token) {
      supabase.realtime.setAuth(session.access_token);
    }
  });

  const bus = getBroadcastBus();
  const handleBusMessage = (ev) => {
    if (disposed) return;
    if (ev?.origin && !isTrustedSameOrigin(ev)) return;
    const msg = ev?.data;
    if (!msg || msg.senderTabId === INSTANCE_TAB_ID || msg.kind !== 'row_event') return;
    if (!ALLOWED_SYNC_TABLES.has(msg.table) || !ALLOWED_SYNC_EVENTS.has(msg.eventType)) return;
    processIncomingEvent({
      table: msg.table,
      eventType: msg.eventType,
      new: msg.new || null,
      old: msg.old || null,
    });
  };
  if (bus) {
    bus.addEventListener('message', handleBusMessage);
  }

  seedMemoryOnce().then(() => {
    if (!disposed) {
      connectAuthenticatedRealtimeChannels();
    }
  });

  return () => {
    disposed = true;
    clearTimeout(reconnectTimer);
    if (activeWsSyncHandler === handleWsBroadcastSync) {
      activeWsSyncHandler = null;
    }
    authListener?.subscription?.unsubscribe();
    if (bus) {
      bus.removeEventListener('message', handleBusMessage);
    }
    if (activePostgresChannel) {
      supabase.removeChannel(activePostgresChannel);
    }
  };
}
