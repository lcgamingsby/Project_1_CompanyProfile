import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  Calendar,
  CalendarCheck,
  Check,
  ClipboardList,
  Clock,
  Download,
  Edit3,
  ExternalLink,
  FileText,
  LogOut,
  MapPin,
  MessageCircle,
  Plus,
  Printer,
  RefreshCw,
  Search,
  ShieldCheck,
  Stethoscope,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { SERVICES } from '../data/siteData';
import { MotionCard, ScrollStaggerGroup } from '../components/WordReveal';
import { TherapistCvEditor } from '../components/TherapistCvEditor';
import { AuthenticatorMfaCard } from '../components/AuthenticatorMfaCard';
import { NotificationSoundToggle } from '../components/ToastViewport';
import { subscribeRealtimeRowEvent } from '../lib/globalRealtimeHub';
import { isMedicalRecordInPackage, openSafeSoapPrintWindow } from '../lib/securityUtils';
import { downloadCustomerProgressPdf } from '../lib/progressPdfGenerator';
import { getPortalPathForRole, logoutTherapist } from '../lib/therapistAuth';
import {
  DEFAULT_AVAILABILITY,
  buildInitialCvFormState,
  createManualBooking,
  deleteBookingRecord,
  deleteMedicalRecordSoap,
  deletePatientRecord,
  fetchTherapistPortalBundle,
  rescheduleBookingByTherapist,
  saveMedicalRecordSoap,
  savePatientRecord,
  saveTherapistAvailability,
  saveTherapistCv,
  updateBookingStatus,
  updatePatientProgramStatus,
  updateTherapistAccountAndStr,
} from '../lib/therapistPortalApi';

const PORTAL_TABS = [
  { id: 'bookings', label: 'Antrean & Jadwal', icon: CalendarCheck },
  { id: 'patients', label: 'Pasien Pegangan', icon: Users },
  { id: 'soap', label: 'Rekam Medis (SOAP)', icon: ClipboardList },
  { id: 'cv', label: 'Kelola CV Publik', icon: FileText },
  { id: 'availability', label: 'Jam Praktik & Status', icon: Clock },
  { id: 'account', label: 'Akun & Lisensi STR', icon: ShieldCheck },
];

const DAYS_OF_WEEK = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];

const TIME_OPTIONS_24H = [
  '07:00',
  '08:00',
  '08:30',
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
  '13:00',
  '13:30',
  '14:00',
  '14:30',
  '15:00',
  '15:30',
  '16:00',
  '16:30',
  '17:00',
  '17:30',
  '18:00',
  '18:30',
  '19:00',
  '19:30',
  '20:00',
  '20:30',
  '21:00',
  '21:30',
  '22:00',
];

const BOOKING_STATUS_META = {
  pending: {
    label: 'Menunggu Konfirmasi',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  confirmed: {
    label: 'Dikonfirmasi',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
  },
  completed: {
    label: 'Selesai',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  rescheduled: {
    label: 'Reschedule',
    badgeClass: 'bg-violet-50 text-violet-800 border-violet-200',
  },
  cancelled: {
    label: 'Dibatalkan',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
  },
};

const PATIENT_PROGRAM_STATUS_META = {
  waiting_first_visit: {
    label: 'Menunggu Sesi Perdana',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  active: {
    label: 'Aktif Menjalani Program',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  home_program: {
    label: 'Evaluasi & Latihan Mandiri',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
  },
  completed: {
    label: 'Selesai / Pulih Optimal',
    badgeClass: 'bg-teal-50 text-teal-800 border-teal-200',
  },
  inactive: {
    label: 'Nonaktif / Ditunda',
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-300',
  },
};

const AVAILABILITY_META = {
  available: {
    label: 'Aktif Menerima Pasien',
    desc: 'Siap menerima penugasan kunjungan homecare sesuai hari dan jam praktik.',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  busy: {
    label: 'Jadwal Penuh Sementara',
    desc: 'Kuota kunjungan sedang penuh; hanya melayani pasien lanjutan terjadwal.',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  leave: {
    label: 'Sedang Cuti / Libur',
    desc: 'Tidak menerima jadwal kunjungan baru hingga status diaktifkan kembali.',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-300',
  },
};

function getTodayISO() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function formatDateID(isoStr) {
  if (!isoStr) return '-';
  const parts = String(isoStr).slice(0, 10).split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoStr;
  const dateObj = new Date(parts[0], parts[1] - 1, parts[2]);
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(dateObj);
}

function buildWhatsappUrl(rawPhone, message = '') {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits) return null;
  const normalized = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
  const query = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${normalized}${query}`;
}

function buildMapsUrl(address) {
  if (!address || address === '-') return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
}

function printSoapRecordWindow(record, therapistName, strNumber, showSessionNumber = false) {
  openSafeSoapPrintWindow({
    record,
    formattedDate: formatDateID(record.session_date),
    therapistName,
    strNumber,
    showSessionNumber,
  });
}

export function TherapistDashboardPage({
  currentTherapist,
  initialTab = 'bookings',
  onAuthUpdate,
  onLogoutSuccess,
  onNotify,
  onPublicTherapistsChanged,
}) {
  const navigate = useNavigate();
  const tabRefs = useRef({});

  const [activeTab, setActiveTab] = useState(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);
  const [loadingData, setLoadingData] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [schemaNeedsMigration, setSchemaNeedsMigration] = useState(false);
  const [actionError, setActionErrorState] = useState('');

  const setActionError = useCallback(
    (msg) => {
      setActionErrorState(msg);
      if (msg && onNotify) {
        onNotify({
          type: 'error',
          title: 'Periksa Pengisian / Proses',
          message: msg,
        });
      }
    },
    [onNotify]
  );

  const [bookings, setBookings] = useState([]);
  const [patients, setPatients] = useState([]);
  const [medicalRecords, setMedicalRecords] = useState([]);
  const [availability, setAvailability] = useState({
    availabilityStatus: DEFAULT_AVAILABILITY.availability_status,
    activeDays: DEFAULT_AVAILABILITY.active_days,
    startTime: DEFAULT_AVAILABILITY.start_time,
    endTime: DEFAULT_AVAILABILITY.end_time,
    maxDailyVisits: DEFAULT_AVAILABILITY.max_daily_visits,
    coverageArea: DEFAULT_AVAILABILITY.coverage_area,
    notes: '',
  });
  const [accountForm, setAccountForm] = useState({
    fullName: '',
    whatsapp: '',
    strNumber: '',
    strValidUntil: 'Seumur Hidup',
    specialty: 'Fisioterapi Umum & Homecare',
  });

  const [bookingStatusFilter, setBookingStatusFilter] = useState('all');
  const [bookingSearch, setBookingSearch] = useState('');
  const [showAddBookingForm, setShowAddBookingForm] = useState(false);
  const [savingBooking, setSavingBooking] = useState(false);
  const [confirmDeleteBookingId, setConfirmDeleteBookingId] = useState(null);
  const [reschedulingBookingId, setReschedulingBookingId] = useState(null);
  const [savingReschedule, setSavingReschedule] = useState(false);
  const [rescheduleForm, setRescheduleForm] = useState({
    bookingDate: getTodayISO(),
    bookingTime: '09:00',
    therapistNotes: '',
  });
  const [manualBookingForm, setManualBookingForm] = useState({
    patientName: '',
    patientAge: '',
    patientGender: 'Laki-laki',
    patientWhatsapp: '',
    patientOccupation: '',
    patientAddress: '',
    serviceName: SERVICES[0].name,
    bookingDate: getTodayISO(),
    bookingTime: '09:00',
    chiefComplaint: '',
    medicalHistory: '',
    status: 'confirmed',
  });

  const [patientStatusFilter, setPatientStatusFilter] = useState('all');
  const [patientSearch, setPatientSearch] = useState('');
  const [showPatientForm, setShowPatientForm] = useState(false);
  const [editingPatientId, setEditingPatientId] = useState(null);
  const [savingPatient, setSavingPatient] = useState(false);
  const [confirmDeletePatientId, setConfirmDeletePatientId] = useState(null);
  const [patientForm, setPatientForm] = useState({
    fullName: '',
    age: '',
    gender: 'Laki-laki',
    whatsapp: '',
    occupation: '',
    address: '',
    serviceName: SERVICES[0].name,
    chiefComplaint: '',
    medicalRedFlags: '',
    status: 'active',
  });

  const [soapSearch, setSoapSearch] = useState('');
  const [showSoapForm, setShowSoapForm] = useState(false);
  const [editingSoapId, setEditingSoapId] = useState(null);
  const [savingSoap, setSavingSoap] = useState(false);
  const [confirmDeleteSoapId, setConfirmDeleteSoapId] = useState(null);
  const [soapForm, setSoapForm] = useState({
    patientId: '',
    bookingId: '',
    patientName: '',
    sessionDate: getTodayISO(),
    sessionNumber: 1,
    serviceName: SERVICES[0].name,
    painScale: 5,
    vitalNotes: '',
    supportingExam: '',
    soapSubjective: '',
    soapObjective: '',
    soapAssessment: '',
    soapPlan: '',
    homeProgram: '',
  });

  const [savingAvailability, setSavingAvailability] = useState(false);
  const [savingAccount, setSavingAccount] = useState(false);
  const [savingCv, setSavingCv] = useState(false);
  const [hasSavedCvInDb, setHasSavedCvInDb] = useState(false);
  const [cvForm, setCvForm] = useState(() => buildInitialCvFormState(currentTherapist, null));

  const loadPortalBundle = useCallback(
    async (isSilent = false, backgroundAuto = false) => {
      if (!currentTherapist?.id) return;
      if (isSilent && !backgroundAuto) {
        setRefreshing(true);
      } else if (!isSilent) {
        setLoadingData(true);
      }
      try {
        const bundle = await fetchTherapistPortalBundle(currentTherapist.id);
        setSchemaNeedsMigration(bundle.schemaNeedsMigration);
        setBookings(bundle.bookings);
        setPatients(bundle.patients);
        setMedicalRecords(bundle.medicalRecords);
        setHasSavedCvInDb(Boolean(bundle.cv));

        if (!backgroundAuto) {
          if (bundle.availability) {
            setAvailability({
              availabilityStatus:
                bundle.availability.availability_status || DEFAULT_AVAILABILITY.availability_status,
              activeDays: Array.isArray(bundle.availability.active_days)
                ? bundle.availability.active_days
                : DEFAULT_AVAILABILITY.active_days,
              startTime: bundle.availability.start_time || '08:00',
              endTime: bundle.availability.end_time || '20:00',
              maxDailyVisits: bundle.availability.max_daily_visits ?? 5,
              coverageArea: bundle.availability.coverage_area || 'Surabaya (Homecare)',
              notes: bundle.availability.notes || '',
            });
          }
          const prof = bundle.profile;
          setAccountForm({
            fullName: prof?.full_name || currentTherapist.fullName || '',
            whatsapp: prof?.whatsapp || currentTherapist.whatsapp || '',
            strNumber: prof?.str_number || currentTherapist.strNumber || '',
            strValidUntil:
              prof?.str_valid_until || currentTherapist.strValidUntil || 'Seumur Hidup',
            specialty:
              prof?.specialty || currentTherapist.specialty || 'Fisioterapi Umum & Homecare',
          });
          setCvForm(buildInitialCvFormState(prof || currentTherapist, bundle.cv));
        }
      } catch (err) {
        if (!backgroundAuto) {
          setActionError(err.message || 'Gagal memuat data portal dari Supabase.');
        }
      } finally {
        if (!isSilent) setLoadingData(false);
        if (!backgroundAuto) setRefreshing(false);
      }
    },
    [currentTherapist, setActionError]
  );

  useEffect(() => {
    if (!currentTherapist) {
      navigate('/login', { replace: true });
      return undefined;
    }
    if (currentTherapist.accountRole !== 'therapist') {
      navigate(getPortalPathForRole(currentTherapist.accountRole), { replace: true });
      return undefined;
    }

    if (currentTherapist.jwtExpiresAt) {
      const msUntilExpiry = currentTherapist.jwtExpiresAt - Date.now();
      if (msUntilExpiry <= 0) {
        logoutTherapist().then(() => {
          if (onLogoutSuccess) onLogoutSuccess();
          navigate('/login', { replace: true });
        });
        return undefined;
      }
      const expiryTimer = setTimeout(async () => {
        await logoutTherapist();
        if (onLogoutSuccess) onLogoutSuccess();
        if (onNotify) onNotify('Sesi JWT Anda telah berakhir otomatis demi keamanan.');
        navigate('/login', { replace: true });
      }, msUntilExpiry);
      return () => clearTimeout(expiryTimer);
    }

    return undefined;
  }, [currentTherapist, navigate, onLogoutSuccess, onNotify]);

  useEffect(() => {
    if (!currentTherapist?.id || currentTherapist.accountRole !== 'therapist') return undefined;
    loadPortalBundle(false, false);

    const therapistId = currentTherapist.id;
    const sortBookingsAsc = (list) =>
      [...list].sort((a, b) => {
        const dCmp = String(a.booking_date || '').localeCompare(String(b.booking_date || ''));
        if (dCmp !== 0) return dCmp;
        return String(a.booking_time || '').localeCompare(String(b.booking_time || ''));
      });

    const unsubscribeEvents = subscribeRealtimeRowEvent(
      ({ table, eventType, new: row, old: oldRow }) => {
        if (table === 'bookings') {
          if ((eventType === 'INSERT' || eventType === 'UPDATE') && row?.id) {
            const relevant = row.therapist_id === therapistId;
            setBookings((prev) => {
              if (!relevant) return prev.filter((b) => b.id !== row.id);
              const exists = prev.some((b) => b.id === row.id);
              const next = exists
                ? prev.map((b) => (b.id === row.id ? { ...b, ...row } : b))
                : [...prev, row];
              return sortBookingsAsc(next);
            });
          } else if (eventType === 'DELETE' && oldRow?.id) {
            setBookings((prev) => prev.filter((b) => b.id !== oldRow.id));
          }
        } else if (table === 'patients') {
          if ((eventType === 'INSERT' || eventType === 'UPDATE') && row?.id) {
            const relevant = row.therapist_id === therapistId;
            setPatients((prev) => {
              if (!relevant) return prev.filter((p) => p.id !== row.id);
              const exists = prev.some((p) => p.id === row.id);
              return exists
                ? prev.map((p) => (p.id === row.id ? { ...p, ...row } : p))
                : [row, ...prev];
            });
          } else if (eventType === 'DELETE' && oldRow?.id) {
            setPatients((prev) => prev.filter((p) => p.id !== oldRow.id));
          }
        } else if (table === 'medical_records') {
          if ((eventType === 'INSERT' || eventType === 'UPDATE') && row?.id) {
            if (row.therapist_id === therapistId) {
              setMedicalRecords((prev) => {
                const exists = prev.some((r) => r.id === row.id);
                return exists
                  ? prev.map((r) => (r.id === row.id ? { ...r, ...row } : r))
                  : [row, ...prev];
              });
            }
          } else if (eventType === 'DELETE' && oldRow?.id) {
            setMedicalRecords((prev) => prev.filter((r) => r.id !== oldRow.id));
          }
        }
      }
    );

    return () => unsubscribeEvents();
  }, [currentTherapist?.id, currentTherapist?.accountRole, loadPortalBundle]);

  const selectTab = (tabId, shouldFocus = false) => {
    setActiveTab(tabId);
    setActionError('');
    requestAnimationFrame(() => {
      const btn = tabRefs.current[tabId];
      if (btn) {
        if (shouldFocus) btn.focus();
        btn.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    });
  };

  const handleTabKeyDown = (e, idx) => {
    let nextIdx = null;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % PORTAL_TABS.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + PORTAL_TABS.length) % PORTAL_TABS.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = PORTAL_TABS.length - 1;

    if (nextIdx !== null) {
      e.preventDefault();
      selectTab(PORTAL_TABS[nextIdx].id, true);
    }
  };

  const todayISO = useMemo(() => getTodayISO(), []);

  const kpiStats = useMemo(() => {
    const activeQueue = bookings.filter(
      (b) => b.status === 'pending' || b.status === 'confirmed'
    ).length;
    const todayVisits = bookings.filter(
      (b) => b.booking_date === todayISO && b.status !== 'cancelled'
    ).length;
    const activePatientsCount = patients.filter(
      (p) =>
        p.status === 'waiting_first_visit' ||
        p.status === 'active' ||
        p.status === 'home_program'
    ).length;
    return {
      activeQueue,
      todayVisits,
      activePatientsCount,
      totalSoapCount: medicalRecords.length,
    };
  }, [bookings, patients, medicalRecords, todayISO]);

  const filteredBookings = useMemo(() => {
    const q = bookingSearch.trim().toLowerCase();
    return bookings.filter((b) => {
      if (bookingStatusFilter !== 'all' && b.status !== bookingStatusFilter) return false;
      if (!q) return true;
      return (
        String(b.patient_name || '').toLowerCase().includes(q) ||
        String(b.service_name || '').toLowerCase().includes(q) ||
        String(b.patient_address || '').toLowerCase().includes(q) ||
        String(b.chief_complaint || '').toLowerCase().includes(q)
      );
    });
  }, [bookings, bookingStatusFilter, bookingSearch]);

  const filteredPatients = useMemo(() => {
    const q = patientSearch.trim().toLowerCase();
    return patients.filter((p) => {
      if (patientStatusFilter !== 'all' && p.status !== patientStatusFilter) return false;
      if (!q) return true;
      return (
        String(p.full_name || '').toLowerCase().includes(q) ||
        String(p.service_name || '').toLowerCase().includes(q) ||
        String(p.chief_complaint || '').toLowerCase().includes(q) ||
        String(p.address || '').toLowerCase().includes(q)
      );
    });
  }, [patients, patientStatusFilter, patientSearch]);

  const filteredSoapRecords = useMemo(() => {
    const q = soapSearch.trim().toLowerCase();
    if (!q) return medicalRecords;
    return medicalRecords.filter(
      (r) =>
        String(r.patient_name || '').toLowerCase().includes(q) ||
        String(r.service_name || '').toLowerCase().includes(q) ||
        String(r.soap_assessment || '').toLowerCase().includes(q)
    );
  }, [medicalRecords, soapSearch]);

  const soapCountByPatientName = useMemo(() => {
    const counts = {};
    medicalRecords.forEach((r) => {
      const key = String(r.patient_name || '').trim().toLowerCase();
      if (key) counts[key] = (counts[key] || 0) + 1;
    });
    return counts;
  }, [medicalRecords]);

  if (!currentTherapist || currentTherapist.accountRole !== 'therapist') {
    return null;
  }

  const handleLogout = async () => {
    await logoutTherapist();
    if (onLogoutSuccess) onLogoutSuccess();
    if (onNotify) onNotify('Anda telah keluar dari Portal Terapis.');
    navigate('/login');
  };

  const handleCreateManualBooking = async (e) => {
    e.preventDefault();
    if (savingBooking) return;
    setSavingBooking(true);
    setActionError('');
    try {
      const created = await createManualBooking(
        currentTherapist.id,
        accountForm.fullName || currentTherapist.fullName,
        manualBookingForm
      );
      setBookings((prev) =>
        [...prev, created].sort((a, b) =>
          `${a.booking_date}${a.booking_time}`.localeCompare(`${b.booking_date}${b.booking_time}`)
        )
      );
      setShowAddBookingForm(false);
      setManualBookingForm({
        patientName: '',
        patientAge: '',
        patientGender: 'Laki-laki',
        patientWhatsapp: '',
        patientOccupation: '',
        patientAddress: '',
        serviceName: SERVICES[0].name,
        bookingDate: getTodayISO(),
        bookingTime: '09:00',
        chiefComplaint: '',
        medicalHistory: '',
        status: 'confirmed',
      });
      if (onNotify) onNotify('Jadwal kunjungan homecare berhasil disimpan ke database.');
    } catch (err) {
      setActionError(err.message);
    } finally {
      setSavingBooking(false);
    }
  };

  const openReschedulePanel = (booking) => {
    setActionError('');
    setReschedulingBookingId(booking.id);
    setRescheduleForm({
      bookingDate: booking.booking_date || getTodayISO(),
      bookingTime: booking.booking_time || '09:00',
      therapistNotes: booking.therapist_notes || '',
    });
  };

  const handleSaveReschedule = async (e, bookingId) => {
    e.preventDefault();
    if (savingReschedule) return;
    setSavingReschedule(true);
    setActionError('');
    try {
      const updated = await rescheduleBookingByTherapist(
        currentTherapist.id,
        bookingId,
        rescheduleForm
      );
      setBookings((prev) => prev.map((b) => (b.id === bookingId ? updated : b)));
      setReschedulingBookingId(null);
      if (onNotify) {
        onNotify(
          `Jadwal kunjungan berhasil dijadwalkan ulang ke ${formatDateID(
            updated.booking_date
          )} pukul ${updated.booking_time} WIB!`
        );
      }
    } catch (err) {
      setActionError(err.message);
    } finally {
      setSavingReschedule(false);
    }
  };

  const handleBookingStatusChange = async (booking, nextStatus) => {
    setActionError('');
    if (nextStatus === 'rescheduled') {
      openReschedulePanel(booking);
      return;
    }
    try {
      const updated = await updateBookingStatus(currentTherapist.id, booking.id, nextStatus);
      setBookings((prev) => prev.map((b) => (b.id === booking.id ? updated : b)));
      if (reschedulingBookingId === booking.id) {
        setReschedulingBookingId(null);
      }
      if (onNotify) {
        onNotify(
          `Status kunjungan diperbarui ke: ${BOOKING_STATUS_META[nextStatus]?.label || nextStatus}`
        );
      }
    } catch (err) {
      setActionError(err.message);
    }
  };

  const handleDeleteBooking = async (bookingId) => {
    setActionError('');
    try {
      await deleteBookingRecord(bookingId);
      setBookings((prev) => prev.filter((b) => b.id !== bookingId));
      setConfirmDeleteBookingId(null);
      if (onNotify) onNotify('Data jadwal kunjungan telah dihapus.');
    } catch (err) {
      setActionError(err.message);
    }
  };

  const handleSaveBookingToPatients = async (booking) => {
    setActionError('');
    try {
      const existing = patients.find(
        (p) => p.full_name.trim().toLowerCase() === booking.patient_name.trim().toLowerCase()
      );
      if (existing) {
        if (onNotify) onNotify(`${booking.patient_name} sudah terdaftar di Direktori Pasien Pegangan.`);
        selectTab('patients');
        return;
      }
      const saved = await savePatientRecord(currentTherapist.id, {
        fullName: booking.patient_name,
        age: booking.patient_age,
        gender: booking.patient_gender,
        whatsapp: booking.patient_whatsapp || '',
        occupation: booking.patient_occupation || '-',
        address: booking.patient_address || 'Surabaya',
        chiefComplaint: booking.chief_complaint || '-',
        medicalRedFlags: booking.medical_history || 'Tidak ada riwayat alergi / infeksius',
        status: 'active',
      });
      setPatients((prev) => [saved, ...prev]);
      if (onNotify) onNotify(`Data pasien ${saved.full_name} berhasil ditambahkan ke Pasien Pegangan!`);
    } catch (err) {
      setActionError(err.message);
    }
  };

  const handleOpenSoapFromBooking = (booking) => {
    const matchedPatient = patients.find(
      (p) =>
        (booking.patient_id && p.id === booking.patient_id) ||
        p.full_name.trim().toLowerCase() === booking.patient_name.trim().toLowerCase()
    );
    const isPackageBooking = booking.booking_type === 'package_6';
    setEditingSoapId(null);
    setSoapForm({
      patientId: matchedPatient?.id || booking.patient_id || '',
      bookingId: booking.id,
      patientName: booking.patient_name,
      sessionDate: booking.booking_date || getTodayISO(),
      sessionNumber: isPackageBooking ? Number(booking.session_number || 1) : 0,
      serviceName: booking.service_name || SERVICES[0].name,
      painScale: 5,
      vitalNotes: '',
      supportingExam: '',
      soapSubjective:
        booking.chief_complaint && booking.chief_complaint !== '-' ? booking.chief_complaint : '',
      soapObjective: '',
      soapAssessment: '',
      soapPlan: '',
      homeProgram: '',
    });
    setShowSoapForm(true);
    selectTab('soap');
  };

  const resetPatientForm = () => {
    setEditingPatientId(null);
    setPatientForm({
      fullName: '',
      age: '',
      gender: 'Laki-laki',
      whatsapp: '',
      occupation: '',
      address: '',
      serviceName: SERVICES[0].name,
      chiefComplaint: '',
      medicalRedFlags: '',
      status: 'active',
    });
  };

  const handlePatientProgramStatusChange = async (patientId, nextStatus) => {
    setActionError('');
    try {
      const updated = await updatePatientProgramStatus(currentTherapist.id, patientId, nextStatus);
      setPatients((prev) => prev.map((p) => (p.id === patientId ? updated : p)));
      if (onNotify) {
        onNotify(
          `Status program pasien diperbarui ke: ${PATIENT_PROGRAM_STATUS_META[nextStatus]?.label || nextStatus
          }`
        );
      }
    } catch (err) {
      setActionError(err.message);
    }
  };

  const handleSavePatient = async (e) => {
    e.preventDefault();
    if (savingPatient) return;
    setSavingPatient(true);
    setActionError('');
    try {
      const saved = await savePatientRecord(currentTherapist.id, patientForm, editingPatientId);
      setPatients((prev) =>
        editingPatientId ? prev.map((p) => (p.id === editingPatientId ? saved : p)) : [saved, ...prev]
      );
      setShowPatientForm(false);
      resetPatientForm();
      if (onNotify) {
        onNotify(
          editingPatientId
            ? 'Profil pasien berhasil diperbarui di database.'
            : 'Pasien baru berhasil disimpan ke database.'
        );
      }
    } catch (err) {
      setActionError(err.message);
    } finally {
      setSavingPatient(false);
    }
  };

  const handleEditPatient = (patient) => {
    setEditingPatientId(patient.id);
    setPatientForm({
      fullName: patient.full_name || '',
      age: patient.age || '',
      gender: patient.gender || 'Laki-laki',
      whatsapp: patient.whatsapp || '',
      occupation: patient.occupation || '',
      address: patient.address || '',
      serviceName: patient.service_name || SERVICES[0].name,
      chiefComplaint: patient.chief_complaint || '',
      medicalRedFlags: patient.medical_red_flags || '',
      status: patient.status || 'active',
    });
    setShowPatientForm(true);
  };

  const handleDeletePatient = async (patientId) => {
    setActionError('');
    try {
      await deletePatientRecord(currentTherapist.id, patientId);
      setPatients((prev) => prev.filter((p) => p.id !== patientId));
      setConfirmDeletePatientId(null);
      if (onNotify) onNotify('Data pasien telah dihapus dari direktori.');
    } catch (err) {
      setActionError(err.message);
    }
  };

  const handleOpenSoapFromPatient = (patient) => {
    const prevCount =
      soapCountByPatientName[String(patient.full_name || '').trim().toLowerCase()] || 0;
    setEditingSoapId(null);
    setSoapForm({
      patientId: patient.id,
      bookingId: '',
      patientName: patient.full_name,
      sessionDate: getTodayISO(),
      sessionNumber: prevCount + 1,
      serviceName: patient.service_name || SERVICES[0].name,
      painScale: 5,
      vitalNotes: '',
      supportingExam: '',
      soapSubjective:
        patient.chief_complaint && patient.chief_complaint !== '-' ? patient.chief_complaint : '',
      soapObjective: '',
      soapAssessment: '',
      soapPlan: '',
      homeProgram: '',
    });
    setShowSoapForm(true);
    selectTab('soap');
  };

  const resetSoapForm = () => {
    setEditingSoapId(null);
    setSoapForm({
      patientId: '',
      bookingId: '',
      patientName: '',
      sessionDate: getTodayISO(),
      sessionNumber: 1,
      serviceName: SERVICES[0].name,
      painScale: 5,
      vitalNotes: '',
      supportingExam: '',
      soapSubjective: '',
      soapObjective: '',
      soapAssessment: '',
      soapPlan: '',
      homeProgram: '',
    });
  };

  const handleSaveSoap = async (e) => {
    e.preventDefault();
    if (savingSoap) return;
    setSavingSoap(true);
    setActionError('');
    try {
      const saved = await saveMedicalRecordSoap(currentTherapist.id, soapForm, editingSoapId);
      setMedicalRecords((prev) =>
        editingSoapId ? prev.map((r) => (r.id === editingSoapId ? saved : r)) : [saved, ...prev]
      );
      setShowSoapForm(false);
      resetSoapForm();
      if (onNotify) {
        onNotify(
          editingSoapId
            ? 'Rekam medis SOAP berhasil diperbarui.'
            : 'Rekam medis SOAP baru berhasil disimpan ke database.'
        );
      }
    } catch (err) {
      setActionError(err.message);
    } finally {
      setSavingSoap(false);
    }
  };

  const handleEditSoap = (rec) => {
    setEditingSoapId(rec.id);
    setSoapForm({
      patientId: rec.patient_id || '',
      bookingId: rec.booking_id || '',
      patientName: rec.patient_name || '',
      sessionDate: rec.session_date || getTodayISO(),
      sessionNumber: rec.session_number ?? 0,
      serviceName: rec.service_name || SERVICES[0].name,
      painScale: rec.pain_scale ?? 5,
      vitalNotes: rec.vital_notes || '',
      supportingExam: rec.supporting_exam || '',
      soapSubjective: rec.soap_subjective || '',
      soapObjective: rec.soap_objective || '',
      soapAssessment: rec.soap_assessment || '',
      soapPlan: rec.soap_plan || '',
      homeProgram: rec.home_program || '',
    });
    setShowSoapForm(true);
  };

  const handleDeleteSoap = async (recordId) => {
    setActionError('');
    try {
      await deleteMedicalRecordSoap(currentTherapist.id, recordId);
      setMedicalRecords((prev) => prev.filter((r) => r.id !== recordId));
      setConfirmDeleteSoapId(null);
      if (onNotify) onNotify('Dokumen rekam medis SOAP telah dihapus.');
    } catch (err) {
      setActionError(err.message);
    }
  };

  const togglePracticeDay = (day) => {
    setAvailability((prev) => {
      const exists = prev.activeDays.includes(day);
      const nextDays = exists
        ? prev.activeDays.filter((d) => d !== day)
        : DAYS_OF_WEEK.filter((d) => d === day || prev.activeDays.includes(d));
      return { ...prev, activeDays: nextDays };
    });
  };

  const handleSaveAvailability = async (e) => {
    e.preventDefault();
    if (savingAvailability) return;
    setSavingAvailability(true);
    setActionError('');
    try {
      await saveTherapistAvailability(
        currentTherapist.id,
        availability,
        accountForm.fullName || currentTherapist.fullName
      );
      if (onPublicTherapistsChanged) onPublicTherapistsChanged();
      if (onNotify) onNotify('Pengaturan jam praktik & status ketersediaan berhasil disimpan!');
    } catch (err) {
      setActionError(err.message);
    } finally {
      setSavingAvailability(false);
    }
  };

  const handleSaveCv = async (e) => {
    e.preventDefault();
    if (savingCv) return;
    setSavingCv(true);
    setActionError('');
    try {
      const savedCv = await saveTherapistCv(currentTherapist.id, cvForm);
      setHasSavedCvInDb(true);
      setAccountForm((prev) => ({
        ...prev,
        fullName: savedCv.display_name,
        strNumber: savedCv.str_number || prev.strNumber,
        specialty: savedCv.specialty_label || prev.specialty,
      }));
      if (onAuthUpdate) {
        onAuthUpdate({
          ...currentTherapist,
          fullName: savedCv.display_name,
          strNumber: savedCv.str_number || '',
          specialty: savedCv.specialty_label || '',
        });
      }
      if (onPublicTherapistsChanged) onPublicTherapistsChanged();
      if (onNotify) {
        onNotify(
          savedCv.is_published
            ? 'CV & Lisensi STR berhasil disimpan dan kini otomatis tampil di Beranda & Halaman Detail!'
            : 'Draf CV berhasil disimpan ke akun Anda.'
        );
      }
    } catch (err) {
      setActionError(err.message);
    } finally {
      setSavingCv(false);
    }
  };

  const handleSaveAccount = async (e) => {
    e.preventDefault();
    if (savingAccount) return;
    setSavingAccount(true);
    setActionError('');
    try {
      const updated = await updateTherapistAccountAndStr(currentTherapist.id, accountForm);
      if (onAuthUpdate && updated) {
        onAuthUpdate({
          ...currentTherapist,
          fullName: updated.full_name,
          whatsapp: updated.whatsapp,
          strNumber: updated.str_number || '',
          strValidUntil: updated.str_valid_until || accountForm.strValidUntil,
          specialty: updated.specialty || accountForm.specialty,
        });
      }
      setCvForm((prev) => ({
        ...prev,
        displayName: updated?.full_name || prev.displayName,
        strNumber: updated?.str_number || prev.strNumber,
      }));
      if (onPublicTherapistsChanged) onPublicTherapistsChanged();
      if (onNotify) onNotify('Data akun mitra & lisensi STR berhasil diperbarui di Supabase!');
    } catch (err) {
      setActionError(err.message);
    } finally {
      setSavingAccount(false);
    }
  };

  const currentAvailMeta =
    AVAILABILITY_META[availability.availabilityStatus] || AVAILABILITY_META.available;

  return (
    <div className="pt-28 pb-20 bg-transparent min-h-screen px-4 sm:px-6">
      <div className="max-w-6xl mx-auto space-y-6">

        <ScrollStaggerGroup>
          <MotionCard
            tilt={false}
            className="bg-white/95 border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6"
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-6">
              <div className="space-y-2 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50/90 border border-emerald-200/70 text-xs font-bold">
                    <Stethoscope className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
                    <span className="text-pastel-gradient">Portal Operasional Mitra Fisioterapis</span>
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] font-bold ${currentAvailMeta.badgeClass}`}
                  >
                    <span className="w-2 h-2 rounded-full bg-current" aria-hidden="true" />
                    {currentAvailMeta.label}
                  </span>
                </div>

                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-800 leading-tight">
                  {accountForm.fullName || currentTherapist.fullName}
                </h1>

                <p className="text-xs text-slate-500 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span>{currentTherapist.email}</span>
                  <span aria-hidden="true">•</span>
                  <span className="font-mono">
                    {accountForm.strNumber
                      ? `STR: ${accountForm.strNumber}`
                      : 'Nomor STR belum dilengkapi'}
                  </span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => selectTab('cv', false)}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-emerald-200 bg-emerald-50/80 hover:bg-emerald-100 text-teal-800 text-xs font-bold transition-colors cursor-pointer"
                >
                  <FileText className="w-4 h-4 text-[#34b086]" aria-hidden="true" />
                  <span>{hasSavedCvInDb ? 'Edit CV Saya' : 'Buat CV Saya'}</span>
                </button>

                <NotificationSoundToggle onNotify={onNotify} />

                <button
                  type="button"
                  onClick={() => loadPortalBundle(true)}
                  disabled={refreshing || loadingData}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
                >
                  <RefreshCw
                    className={`w-4 h-4 text-[#34b086] ${refreshing ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>Sinkronkan Data</span>
                </button>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl border border-rose-200 bg-rose-50/70 hover:bg-rose-100/80 text-rose-700 text-xs font-bold transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  <span>Keluar Akun</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="p-4 rounded-2xl bg-slate-50/90 border border-slate-200/70 space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                  Antrean Aktif
                </span>
                <p className="text-2xl font-extrabold text-slate-800">{kpiStats.activeQueue}</p>
                <span className="text-[11px] text-slate-500 block">Menunggu &amp; terkonfirmasi</span>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50/90 border border-slate-200/70 space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                  Kunjungan Hari Ini
                </span>
                <p className="text-2xl font-extrabold text-[#34b086]">{kpiStats.todayVisits}</p>
                <span className="text-[11px] text-slate-500 block">{formatDateID(todayISO)}</span>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50/90 border border-slate-200/70 space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                  Pasien Pegangan
                </span>
                <p className="text-2xl font-extrabold text-slate-800">
                  {kpiStats.activePatientsCount}
                </p>
                <span className="text-[11px] text-slate-500 block">Pasien program aktif</span>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50/90 border border-slate-200/70 space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                  Dokumen SOAP
                </span>
                <p className="text-2xl font-extrabold text-slate-800">{kpiStats.totalSoapCount}</p>
                <span className="text-[11px] text-slate-500 block">Rekam medis tersimpan</span>
              </div>
            </div>

            {schemaNeedsMigration && (
              <div
                role="status"
                className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs leading-relaxed flex items-start gap-3"
              >
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <strong className="font-bold block mb-0.5">
                    Sinkronisasi Tabel Baru Diperlukan Satu Kali di Supabase
                  </strong>
                  Salin dan jalankan isi file <code>supabase/schema.sql</code> pada menu{' '}
                  <strong>Supabase Dashboard → SQL Editor → Run</strong> agar tabel{' '}
                  <code>bookings</code>, <code>patients</code>, <code>medical_records</code>, dan{' '}
                  <code>therapist_availability</code> langsung aktif.
                </div>
              </div>
            )}

            {actionError && (
              <div
                role="alert"
                className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{actionError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setActionError('')}
                  aria-label="Tutup pesan kesalahan"
                  className="text-rose-500 hover:text-rose-800 cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            )}

            <div
              role="tablist"
              aria-label="Modul Operasional Portal Terapis"
              className="portal-tablist gap-1 pt-1"
            >
              {PORTAL_TABS.map((tab, idx) => {
                const TabIcon = tab.icon;
                const isSelected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    ref={(el) => {
                      tabRefs.current[tab.id] = el;
                    }}
                    type="button"
                    role="tab"
                    id={`portal-tab-${tab.id}`}
                    aria-selected={isSelected}
                    tabIndex={isSelected ? 0 : -1}
                    onClick={() => selectTab(tab.id, false)}
                    onKeyDown={(e) => handleTabKeyDown(e, idx)}
                    className="portal-tab inline-flex items-center gap-2 px-4 py-3 min-h-[46px] text-xs sm:text-sm font-bold cursor-pointer"
                  >
                    <TabIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </MotionCard>
        </ScrollStaggerGroup>

        <div
          role="tabpanel"
          aria-labelledby="portal-tab-bookings"
          hidden={activeTab !== 'bookings'}
        >
          <div className="bg-white/95 border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-extrabold text-slate-800">
                  Antrean Booking &amp; Jadwal Kunjungan Homecare
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pesanan dari form website otomatis masuk ke daftar ini. Anda juga dapat mencatat
                  jadwal kunjungan manual.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowAddBookingForm((prev) => !prev)}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-gradient-to-r from-[#5eb5d7] via-[#43c39b] to-[#34b086] hover:opacity-95 text-white text-xs font-bold shadow-sm cursor-pointer shrink-0"
              >
                {showAddBookingForm ? (
                  <>
                    <X className="w-4 h-4" aria-hidden="true" />
                    <span>Tutup Form Jadwal</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>Tambah Jadwal Kunjungan</span>
                  </>
                )}
              </button>
            </div>

            {showAddBookingForm && (
              <form
                onSubmit={handleCreateManualBooking}
                className="p-5 sm:p-6 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-4"
              >
                <h3 className="text-sm font-extrabold text-slate-800">
                  Catat Jadwal Kunjungan Homecare Baru
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label htmlFor="mb-name" className="block text-xs font-bold text-slate-700">
                      Nama Lengkap Pasien *
                    </label>
                    <input
                      id="mb-name"
                      type="text"
                      required
                      maxLength={120}
                      value={manualBookingForm.patientName}
                      onChange={(e) =>
                        setManualBookingForm((p) => ({ ...p, patientName: e.target.value }))
                      }
                      placeholder="Contoh: Bpk. Ahmad Fauzi"
                      className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-xl bg-white border border-slate-300 focus:border-[#34b086]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="mb-age" className="block text-xs font-bold text-slate-700">
                      Umur &amp; Gender
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        id="mb-age"
                        type="text"
                        maxLength={30}
                        value={manualBookingForm.patientAge}
                        onChange={(e) =>
                          setManualBookingForm((p) => ({ ...p, patientAge: e.target.value }))
                        }
                        placeholder="52 Tahun"
                        className="w-full px-3 py-2.5 min-h-[44px] text-sm rounded-xl bg-white border border-slate-300 focus:border-[#34b086]"
                      />
                      <select
                        aria-label="Jenis kelamin pasien"
                        value={manualBookingForm.patientGender}
                        onChange={(e) =>
                          setManualBookingForm((p) => ({ ...p, patientGender: e.target.value }))
                        }
                        className="w-full px-3 py-2.5 min-h-[44px] text-sm rounded-xl bg-white border border-slate-300 focus:border-[#34b086]"
                      >
                        <option value="Laki-laki">Laki-laki</option>
                        <option value="Perempuan">Perempuan</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="mb-wa" className="block text-xs font-bold text-slate-700">
                      No. WhatsApp Pasien
                    </label>
                    <input
                      id="mb-wa"
                      type="tel"
                      maxLength={20}
                      value={manualBookingForm.patientWhatsapp}
                      onChange={(e) =>
                        setManualBookingForm((p) => ({ ...p, patientWhatsapp: e.target.value }))
                      }
                      placeholder="081234567890"
                      className="w-full px-3.5 py-2.5 min-h-[44px] text-sm font-mono rounded-xl bg-white border border-slate-300 focus:border-[#34b086]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="mb-service" className="block text-xs font-bold text-slate-700">
                      Kategori Layanan *
                    </label>
                    <select
                      id="mb-service"
                      value={manualBookingForm.serviceName}
                      onChange={(e) =>
                        setManualBookingForm((p) => ({ ...p, serviceName: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-xl bg-white border border-slate-300 focus:border-[#34b086]"
                    >
                      {SERVICES.map((s) => (
                        <option key={s.id} value={s.name}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="mb-date" className="block text-xs font-bold text-slate-700">
                      Tanggal Kunjungan *
                    </label>
                    <input
                      id="mb-date"
                      type="date"
                      required
                      value={manualBookingForm.bookingDate}
                      onChange={(e) =>
                        setManualBookingForm((p) => ({ ...p, bookingDate: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-xl bg-white border border-slate-300 focus:border-[#34b086]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="mb-time" className="block text-xs font-bold text-slate-700">
                      Jam Terapi (WIB) *
                    </label>
                    <select
                      id="mb-time"
                      value={manualBookingForm.bookingTime}
                      onChange={(e) =>
                        setManualBookingForm((p) => ({ ...p, bookingTime: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 min-h-[44px] text-sm font-mono rounded-xl bg-white border border-slate-300 focus:border-[#34b086]"
                    >
                      {TIME_OPTIONS_24H.map((t) => (
                        <option key={t} value={t}>
                          {t} WIB
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label htmlFor="mb-addr" className="block text-xs font-bold text-slate-700">
                      Alamat Lengkap Kunjungan *
                    </label>
                    <textarea
                      id="mb-addr"
                      rows={2}
                      required
                      maxLength={350}
                      value={manualBookingForm.patientAddress}
                      onChange={(e) =>
                        setManualBookingForm((p) => ({ ...p, patientAddress: e.target.value }))
                      }
                      placeholder="Jl. Dharmawangsa No. 14, Gubeng, Surabaya"
                      className="w-full px-3.5 py-2 text-sm rounded-xl bg-white border border-slate-300 focus:border-[#34b086]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="mb-comp" className="block text-xs font-bold text-slate-700">
                      Keluhan Utama &amp; Catatan Medis
                    </label>
                    <textarea
                      id="mb-comp"
                      rows={2}
                      maxLength={500}
                      value={manualBookingForm.chiefComplaint}
                      onChange={(e) =>
                        setManualBookingForm((p) => ({ ...p, chiefComplaint: e.target.value }))
                      }
                      placeholder="Keluhan nyeri pinggang menjalar / pasca operasi..."
                      className="w-full px-3.5 py-2 text-sm rounded-xl bg-white border border-slate-300 focus:border-[#34b086]"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowAddBookingForm(false)}
                    className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-600 text-xs font-bold cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={savingBooking}
                    className="px-5 py-2.5 rounded-xl bg-[#34b086] hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
                  >
                    {savingBooking ? 'Menyimpan...' : 'Simpan Jadwal ke Database'}
                  </button>
                </div>
              </form>
            )}

            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {[
                  { key: 'all', label: 'Semua' },
                  { key: 'pending', label: 'Menunggu' },
                  { key: 'confirmed', label: 'Dikonfirmasi' },
                  { key: 'completed', label: 'Selesai' },
                  { key: 'rescheduled', label: 'Reschedule' },
                  { key: 'cancelled', label: 'Dibatalkan' },
                ].map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setBookingStatusFilter(f.key)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${bookingStatusFilter === f.key
                      ? 'bg-emerald-50 border-[#34b086] text-teal-800'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full lg:w-72">
                <Search
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={bookingSearch}
                  onChange={(e) => setBookingSearch(e.target.value)}
                  placeholder="Cari nama pasien, alamat, layanan..."
                  aria-label="Cari jadwal booking"
                  className="w-full pl-9 pr-3.5 py-2 min-h-[40px] text-xs rounded-xl bg-slate-50 border border-slate-200 focus:border-[#34b086]"
                />
              </div>
            </div>

            {loadingData ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                Memuat antrean jadwal kunjungan dari Supabase...
              </p>
            ) : filteredBookings.length === 0 ? (
              <div className="p-8 rounded-2xl bg-slate-50/80 border border-dashed border-slate-200 text-center space-y-2">
                <Calendar className="w-8 h-8 text-slate-400 mx-auto" aria-hidden="true" />
                <p className="text-sm font-bold text-slate-700">Belum ada jadwal kunjungan</p>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Setiap pengisian formulir booking di website atau penambahan manual oleh terapis
                  akan langsung tampil secara otomatis di sini.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredBookings.map((booking) => {
                  const statusMeta =
                    BOOKING_STATUS_META[booking.status] || BOOKING_STATUS_META.pending;
                  const waLink = buildWhatsappUrl(
                    booking.patient_whatsapp,
                    `Halo ${booking.patient_name}, saya ${accountForm.fullName || currentTherapist.fullName
                    } dari Kinetra Physiotherapy terkait jadwal kunjungan homecare tanggal ${formatDateID(
                      booking.booking_date
                    )} pukul ${booking.booking_time} WIB.`
                  );
                  const mapsLink = buildMapsUrl(booking.patient_address);

                  return (
                    <div
                      key={booking.id}
                      className="p-5 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-4"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${statusMeta.badgeClass}`}
                            >
                              {statusMeta.label}
                            </span>
                            {booking.booking_type === 'package_6' ? (
                              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-violet-50 text-violet-800 border border-violet-200">
                                Paket 6 Sesi • Sesi {booking.session_number || 1}/6
                              </span>
                            ) : (
                              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                                Sekali Datang
                              </span>
                            )}
                            <span className="px-2.5 py-0.5 rounded-lg bg-white border border-slate-200 text-[11px] font-mono font-bold text-slate-700">
                              {formatDateID(booking.booking_date)} • {booking.booking_time} WIB
                            </span>
                            <span className="text-[11px] font-semibold text-slate-400">
                              Sumber: {booking.source === 'website' ? 'Form Website' : 'Input Terapis'}
                            </span>
                          </div>

                          <h3 className="text-base font-extrabold text-slate-800 pt-0.5">
                            {booking.patient_name}{' '}
                            <span className="text-xs font-semibold text-slate-500">
                              ({booking.patient_age} • {booking.patient_gender})
                            </span>
                          </h3>
                          <p className="text-xs font-bold text-pastel-gradient">
                            {booking.service_name} — Terapis: {booking.practitioner_name}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              reschedulingBookingId === booking.id
                                ? setReschedulingBookingId(null)
                                : openReschedulePanel(booking)
                            }
                            className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-xl border text-xs font-bold cursor-pointer ${reschedulingBookingId === booking.id
                              ? 'bg-violet-700 border-violet-700 text-white'
                              : 'bg-violet-50 hover:bg-violet-100 border-violet-200 text-violet-800'
                              }`}
                          >
                            <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Jadwalkan Ulang</span>
                          </button>

                          <label htmlFor={`status-${booking.id}`} className="sr-only">
                            Ubah status kunjungan
                          </label>
                          <select
                            id={`status-${booking.id}`}
                            value={booking.status}
                            onChange={(e) => handleBookingStatusChange(booking, e.target.value)}
                            className="px-3 py-2 min-h-[38px] rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer focus:border-[#34b086]"
                          >
                            <option value="pending">Menunggu Konfirmasi</option>
                            <option value="confirmed">Dikonfirmasi</option>
                            <option value="completed">Selesai</option>
                            <option value="rescheduled">Jadwalkan Ulang (Pilih Tanggal/Jam)</option>
                            <option value="cancelled">Dibatalkan</option>
                          </select>
                        </div>
                      </div>

                      {booking.therapist_notes && reschedulingBookingId !== booking.id && (
                        <div className="p-3 rounded-xl bg-violet-50/80 border border-violet-200 text-xs text-violet-900">
                          <strong>Catatan Penjadwalan Ulang:</strong> {booking.therapist_notes}
                        </div>
                      )}

                      {reschedulingBookingId === booking.id && (
                        <form
                          onSubmit={(e) => handleSaveReschedule(e, booking.id)}
                          className="p-4 sm:p-5 rounded-2xl bg-violet-50/60 border border-violet-200 space-y-3.5"
                        >
                          <div className="space-y-0.5">
                            <h4 className="text-xs sm:text-sm font-extrabold text-violet-950">
                              Penjadwalan Ulang Kunjungan — {booking.patient_name}
                            </h4>
                            <p className="text-[11px] text-violet-800/80">
                              Pilih tanggal dan jam kunjungan pengganti. Perubahan ini otomatis
                              tersinkron ke Dashboard Pelanggan.
                            </p>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div className="space-y-1">
                              <label
                                htmlFor={`resched-date-${booking.id}`}
                                className="block text-xs font-bold text-slate-700"
                              >
                                Tanggal Kunjungan Baru *
                              </label>
                              <input
                                id={`resched-date-${booking.id}`}
                                type="date"
                                required
                                value={rescheduleForm.bookingDate}
                                onChange={(e) =>
                                  setRescheduleForm((p) => ({ ...p, bookingDate: e.target.value }))
                                }
                                className="w-full px-3 py-2 min-h-[40px] text-xs sm:text-sm rounded-xl bg-white border border-violet-300"
                              />
                            </div>

                            <div className="space-y-1">
                              <label
                                htmlFor={`resched-time-${booking.id}`}
                                className="block text-xs font-bold text-slate-700"
                              >
                                Jam Terapi Baru (WIB) *
                              </label>
                              <select
                                id={`resched-time-${booking.id}`}
                                value={rescheduleForm.bookingTime}
                                onChange={(e) =>
                                  setRescheduleForm((p) => ({ ...p, bookingTime: e.target.value }))
                                }
                                className="w-full px-3 py-2 min-h-[40px] text-xs sm:text-sm font-mono rounded-xl bg-white border border-violet-300"
                              >
                                {!TIME_OPTIONS_24H.includes(rescheduleForm.bookingTime) && (
                                  <option value={rescheduleForm.bookingTime}>
                                    {rescheduleForm.bookingTime} WIB
                                  </option>
                                )}
                                {TIME_OPTIONS_24H.map((slot) => (
                                  <option key={slot} value={slot}>
                                    {slot} WIB
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div className="space-y-1">
                              <label
                                htmlFor={`resched-notes-${booking.id}`}
                                className="block text-xs font-bold text-slate-700"
                              >
                                Catatan untuk Pasien (Opsional)
                              </label>
                              <input
                                id={`resched-notes-${booking.id}`}
                                type="text"
                                maxLength={400}
                                placeholder="Mis. Digeser sesuai konfirmasi WA..."
                                value={rescheduleForm.therapistNotes}
                                onChange={(e) =>
                                  setRescheduleForm((p) => ({
                                    ...p,
                                    therapistNotes: e.target.value,
                                  }))
                                }
                                className="w-full px-3 py-2 min-h-[40px] text-xs sm:text-sm rounded-xl bg-white border border-violet-300"
                              />
                            </div>
                          </div>

                          <div className="flex flex-wrap justify-end gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => setReschedulingBookingId(null)}
                              className="px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 text-xs font-bold cursor-pointer"
                            >
                              Batal
                            </button>
                            <button
                              type="submit"
                              disabled={savingReschedule}
                              className="px-4 py-2 rounded-xl bg-violet-700 hover:bg-violet-800 text-white text-xs font-bold cursor-pointer"
                            >
                              {savingReschedule ? 'Menyimpan...' : 'Simpan Jadwal Baru'}
                            </button>
                          </div>
                        </form>
                      )}

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-slate-600 bg-white p-3.5 rounded-xl border border-slate-200/70">
                        <div className="space-y-1">
                          <p>
                            <strong className="text-slate-800">Alamat Rumah:</strong>{' '}
                            {booking.patient_address}
                          </p>
                          <p>
                            <strong className="text-slate-800">Pekerjaan:</strong>{' '}
                            {booking.patient_occupation || '-'}
                          </p>
                        </div>
                        <div className="space-y-1">
                          <p>
                            <strong className="text-slate-800">Keluhan Utama:</strong>{' '}
                            {booking.chief_complaint}
                          </p>
                          <p>
                            <strong className="text-amber-700">Riwayat Medis / Red Flags:</strong>{' '}
                            {booking.medical_history || 'Tidak ada'}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenSoapFromBooking(booking)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-teal-800 text-xs font-bold cursor-pointer"
                          >
                            <ClipboardList className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Isi Rekam Medis SOAP</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleSaveBookingToPatients(booking)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                          >
                            <UserCheck className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
                            <span>Buka Profil Pasien</span>
                          </button>

                          {mapsLink && (
                            <a
                              href={mapsLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold"
                            >
                              <MapPin className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
                              <span>Maps Rumah</span>
                              <ExternalLink className="w-3 h-3 text-slate-400" aria-hidden="true" />
                            </a>
                          )}

                          {waLink && (
                            <a
                              href={waLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-emerald-700 text-xs font-bold"
                            >
                              <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Chat WA Pasien</span>
                            </a>
                          )}
                        </div>

                        {booking.therapist_id === currentTherapist.id && (
                          <div>
                            {confirmDeleteBookingId === booking.id ? (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteBooking(booking.id)}
                                  className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer"
                                >
                                  Ya, Hapus
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteBookingId(null)}
                                  className="px-2.5 py-1.5 rounded-lg bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                                >
                                  Batal
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteBookingId(booking.id)}
                                aria-label={`Hapus jadwal ${booking.patient_name}`}
                                className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div
          role="tabpanel"
          aria-labelledby="portal-tab-patients"
          hidden={activeTab !== 'patients'}
        >
          <div className="bg-white/95 border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-extrabold text-slate-800">
                  Direktori &amp; Status Program Pasien Pegangan
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Data pasien otomatis terisi saat pasien mengirim formulir ke WhatsApp dari
                  website. Anda tinggal memperbarui status program pasien secara langsung.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (showPatientForm) {
                    setShowPatientForm(false);
                    resetPatientForm();
                  } else {
                    resetPatientForm();
                    setShowPatientForm(true);
                  }
                }}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-gradient-to-r from-[#5eb5d7] via-[#43c39b] to-[#34b086] hover:opacity-95 text-white text-xs font-bold shadow-sm cursor-pointer shrink-0"
              >
                {showPatientForm ? (
                  <>
                    <X className="w-4 h-4" aria-hidden="true" />
                    <span>Tutup Form Pasien</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>Tambah Pasien Pegangan</span>
                  </>
                )}
              </button>
            </div>

            {showPatientForm && (
              <form
                onSubmit={handleSavePatient}
                className="p-5 sm:p-6 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-4"
              >
                <h3 className="text-sm font-extrabold text-slate-800">
                  {editingPatientId ? 'Perbarui Data Pasien' : 'Tambah Data Pasien Baru'}
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label htmlFor="pt-name" className="block text-xs font-bold text-slate-700">
                      Nama Lengkap Pasien *
                    </label>
                    <input
                      id="pt-name"
                      type="text"
                      required
                      maxLength={120}
                      value={patientForm.fullName}
                      onChange={(e) => setPatientForm((p) => ({ ...p, fullName: e.target.value }))}
                      placeholder="Nama lengkap pasien"
                      className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-xl bg-white border border-slate-300 focus:border-[#34b086]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="pt-age" className="block text-xs font-bold text-slate-700">
                      Umur &amp; Gender
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        id="pt-age"
                        type="text"
                        maxLength={30}
                        value={patientForm.age}
                        onChange={(e) => setPatientForm((p) => ({ ...p, age: e.target.value }))}
                        placeholder="48 Tahun"
                        className="w-full px-3 py-2.5 min-h-[44px] text-sm rounded-xl bg-white border border-slate-300 focus:border-[#34b086]"
                      />
                      <select
                        aria-label="Gender pasien"
                        value={patientForm.gender}
                        onChange={(e) => setPatientForm((p) => ({ ...p, gender: e.target.value }))}
                        className="w-full px-3 py-2.5 min-h-[44px] text-sm rounded-xl bg-white border border-slate-300 focus:border-[#34b086]"
                      >
                        <option value="Laki-laki">Laki-laki</option>
                        <option value="Perempuan">Perempuan</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="pt-wa" className="block text-xs font-bold text-slate-700">
                      Nomor WhatsApp
                    </label>
                    <input
                      id="pt-wa"
                      type="tel"
                      maxLength={20}
                      value={patientForm.whatsapp}
                      onChange={(e) => setPatientForm((p) => ({ ...p, whatsapp: e.target.value }))}
                      placeholder="081234567890"
                      className="w-full px-3.5 py-2.5 min-h-[44px] text-sm font-mono rounded-xl bg-white border border-slate-300 focus:border-[#34b086]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="pt-occ" className="block text-xs font-bold text-slate-700">
                      Pekerjaan / Aktivitas Utama
                    </label>
                    <input
                      id="pt-occ"
                      type="text"
                      maxLength={100}
                      value={patientForm.occupation}
                      onChange={(e) => setPatientForm((p) => ({ ...p, occupation: e.target.value }))}
                      placeholder="Karyawan / Lansia / Atlet"
                      className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-xl bg-white border border-slate-300 focus:border-[#34b086]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="pt-status" className="block text-xs font-bold text-slate-700">
                      Status Program Terapi
                    </label>
                    <select
                      id="pt-status"
                      value={patientForm.status}
                      onChange={(e) => setPatientForm((p) => ({ ...p, status: e.target.value }))}
                      className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-xl bg-white border border-slate-300 focus:border-[#34b086]"
                    >
                      <option value="waiting_first_visit">Menunggu Sesi Perdana</option>
                      <option value="active">Aktif Menjalani Program</option>
                      <option value="home_program">Evaluasi &amp; Latihan Mandiri</option>
                      <option value="completed">Selesai / Pulih Optimal</option>
                      <option value="inactive">Nonaktif / Ditunda</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="pt-addr" className="block text-xs font-bold text-slate-700">
                      Alamat Rumah *
                    </label>
                    <input
                      id="pt-addr"
                      type="text"
                      required
                      maxLength={350}
                      value={patientForm.address}
                      onChange={(e) => setPatientForm((p) => ({ ...p, address: e.target.value }))}
                      placeholder="Alamat lengkap homecare pasien"
                      className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-xl bg-white border border-slate-300 focus:border-[#34b086]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label htmlFor="pt-complaint" className="block text-xs font-bold text-slate-700">
                      Keluhan Utama *
                    </label>
                    <textarea
                      id="pt-complaint"
                      rows={2}
                      required
                      maxLength={500}
                      value={patientForm.chiefComplaint}
                      onChange={(e) =>
                        setPatientForm((p) => ({ ...p, chiefComplaint: e.target.value }))
                      }
                      placeholder="Keluhan utama & riwayat singkat kondisi gerak pasien..."
                      className="w-full px-3.5 py-2 text-sm rounded-xl bg-white border border-slate-300 focus:border-[#34b086]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="pt-flags" className="block text-xs font-bold text-slate-700">
                      Riwayat Medis, Alergi &amp; Red Flags
                    </label>
                    <textarea
                      id="pt-flags"
                      rows={2}
                      maxLength={500}
                      value={patientForm.medicalRedFlags}
                      onChange={(e) =>
                        setPatientForm((p) => ({ ...p, medicalRedFlags: e.target.value }))
                      }
                      placeholder="Hipertensi, DM, alergi kinesio tape, riwayat operasi/pen, infeksius..."
                      className="w-full px-3.5 py-2 text-sm rounded-xl bg-white border border-slate-300 focus:border-[#34b086]"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setShowPatientForm(false);
                      resetPatientForm();
                    }}
                    className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-600 text-xs font-bold cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={savingPatient}
                    className="px-5 py-2.5 rounded-xl bg-[#34b086] hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
                  >
                    {savingPatient ? 'Menyimpan...' : 'Simpan Profil Pasien'}
                  </button>
                </div>
              </form>
            )}

            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {[
                  { key: 'all', label: 'Semua' },
                  { key: 'waiting_first_visit', label: 'Menunggu Sesi Perdana' },
                  { key: 'active', label: 'Aktif Program' },
                  { key: 'home_program', label: 'Latihan Mandiri' },
                  { key: 'completed', label: 'Selesai / Pulih' },
                  { key: 'inactive', label: 'Nonaktif' },
                ].map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setPatientStatusFilter(f.key)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${patientStatusFilter === f.key
                      ? 'bg-emerald-50 border-[#34b086] text-teal-800'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full lg:w-72">
                <Search
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={patientSearch}
                  onChange={(e) => setPatientSearch(e.target.value)}
                  placeholder="Cari nama pasien, layanan, keluhan..."
                  aria-label="Cari pasien pegangan"
                  className="w-full pl-9 pr-3.5 py-2 min-h-[40px] text-xs rounded-xl bg-slate-50 border border-slate-200 focus:border-[#34b086]"
                />
              </div>
            </div>

            {filteredPatients.length === 0 ? (
              <div className="p-8 rounded-2xl bg-slate-50/80 border border-dashed border-slate-200 text-center space-y-2">
                <Users className="w-8 h-8 text-slate-400 mx-auto" aria-hidden="true" />
                <p className="text-sm font-bold text-slate-700">Belum ada data pasien pada filter ini</p>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Begitu pasien mengirim form pemesanan ke WhatsApp dari website, profil klinisnya
                  akan langsung muncul otomatis di sini.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredPatients.map((pt) => {
                  const sessionCount =
                    soapCountByPatientName[String(pt.full_name || '').trim().toLowerCase()] || 0;
                  const statusMeta =
                    PATIENT_PROGRAM_STATUS_META[pt.status] || PATIENT_PROGRAM_STATUS_META.active;
                  const mapsUrl = buildMapsUrl(pt.address);
                  const waUrl = buildWhatsappUrl(pt.whatsapp);
                  return (
                    <div
                      key={pt.id}
                      className="p-5 rounded-2xl bg-slate-50/80 border border-slate-200/80 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${statusMeta.badgeClass}`}
                              >
                                {statusMeta.label}
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[10px] font-bold text-slate-600">
                                {sessionCount} Sesi SOAP
                              </span>
                              {pt.source === 'website' && (
                                <span className="text-[10px] font-semibold text-slate-400">
                                  • Otomatis dari WA Website
                                </span>
                              )}
                            </div>

                            <h3 className="text-base font-extrabold text-slate-800 pt-0.5">
                              {pt.full_name}
                            </h3>
                            <p className="text-xs text-slate-500">
                              {pt.age} • {pt.gender} • {pt.occupation || '-'}
                            </p>
                            {pt.service_name && (
                              <p className="text-xs font-bold text-pastel-gradient">
                                Layanan: {pt.service_name}
                              </p>
                            )}
                          </div>

                          <div className="shrink-0">
                            <label htmlFor={`pt-prog-${pt.id}`} className="sr-only">
                              Ubah status program {pt.full_name}
                            </label>
                            <select
                              id={`pt-prog-${pt.id}`}
                              value={pt.status}
                              onChange={(e) =>
                                handlePatientProgramStatusChange(pt.id, e.target.value)
                              }
                              className="w-full sm:w-auto px-3 py-2 min-h-[38px] rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer focus:border-[#34b086]"
                            >
                              <option value="waiting_first_visit">Menunggu Sesi Perdana</option>
                              <option value="active">Aktif Menjalani Program</option>
                              <option value="home_program">Evaluasi &amp; Latihan Mandiri</option>
                              <option value="completed">Selesai / Pulih Optimal</option>
                              <option value="inactive">Nonaktif / Ditunda</option>
                            </select>
                          </div>
                        </div>

                        <div className="text-xs text-slate-600 space-y-1.5 bg-white p-3.5 rounded-xl border border-slate-200/70">
                          <p>
                            <strong className="text-slate-800">Keluhan Utama:</strong>{' '}
                            {pt.chief_complaint}
                          </p>
                          <p>
                            <strong className="text-amber-700">Red Flags / Alergi:</strong>{' '}
                            {pt.medical_red_flags || 'Tidak ada'}
                          </p>
                          <p>
                            <strong className="text-slate-800">Alamat:</strong> {pt.address}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-200/60">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenSoapFromPatient(pt)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-teal-800 text-xs font-bold cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Catat SOAP</span>
                          </button>

                          {mapsUrl && (
                            <a
                              href={mapsUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold"
                            >
                              <MapPin className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
                              <span>Maps</span>
                            </a>
                          )}

                          {waUrl && (
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-emerald-700 text-xs font-bold"
                            >
                              <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>WA</span>
                            </a>
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleEditPatient(pt)}
                            aria-label={`Edit profil ${pt.full_name}`}
                            className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-white cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" aria-hidden="true" />
                          </button>

                          {confirmDeletePatientId === pt.id ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleDeletePatient(pt.id)}
                                className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                              >
                                Hapus
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeletePatientId(null)}
                                className="px-2 py-1 rounded-lg bg-slate-200 text-slate-700 text-[11px] font-bold cursor-pointer"
                              >
                                Batal
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeletePatientId(pt.id)}
                              aria-label={`Hapus ${pt.full_name}`}
                              className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div role="tabpanel" aria-labelledby="portal-tab-soap" hidden={activeTab !== 'soap'}>
          <div className="bg-white/95 border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-extrabold text-slate-800">
                  Rekam Medis Digital Fisioterapi (SOAP)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Dokumentasi klinis terenkripsi per sesi kunjungan lengkap dengan ekspor cetak
                  ringkasan PDF untuk pasien.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (showSoapForm) {
                    setShowSoapForm(false);
                    resetSoapForm();
                  } else {
                    resetSoapForm();
                    setShowSoapForm(true);
                  }
                }}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-gradient-to-r from-[#5eb5d7] via-[#43c39b] to-[#34b086] hover:opacity-95 text-white text-xs font-bold shadow-sm cursor-pointer shrink-0"
              >
                {showSoapForm ? (
                  <>
                    <X className="w-4 h-4" aria-hidden="true" />
                    <span>Tutup Form SOAP</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>Buat Rekam Medis SOAP</span>
                  </>
                )}
              </button>
            </div>

            {showSoapForm && (
              <form
                onSubmit={handleSaveSoap}
                className="p-5 sm:p-6 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-4"
              >
                <h3 className="text-sm font-extrabold text-slate-800">
                  {editingSoapId
                    ? 'Edit Dokumen Rekam Medis SOAP'
                    : 'Formulir Dokumentasi Klinis SOAP Baru'}
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="space-y-1 sm:col-span-2">
                    <label htmlFor="soap-patient" className="block text-xs font-bold text-slate-700">
                      Nama Pasien *
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="soap-patient"
                        type="text"
                        required
                        maxLength={120}
                        value={soapForm.patientName}
                        onChange={(e) =>
                          setSoapForm((p) => ({ ...p, patientName: e.target.value }))
                        }
                        placeholder="Ketik nama pasien atau pilih dari daftar..."
                        className="flex-1 px-3.5 py-2.5 min-h-[44px] text-sm rounded-xl bg-white border border-slate-300 focus:border-[#34b086]"
                      />
                      {patients.length > 0 && (
                        <select
                          aria-label="Pilih dari pasien pegangan"
                          value={soapForm.patientId}
                          onChange={(e) => {
                            const chosen = patients.find((pt) => pt.id === e.target.value);
                            if (chosen) {
                              const prevCount =
                                soapCountByPatientName[chosen.full_name.trim().toLowerCase()] || 0;
                              setSoapForm((p) => ({
                                ...p,
                                patientId: chosen.id,
                                patientName: chosen.full_name,
                                sessionNumber: p.bookingId ? p.sessionNumber : prevCount + 1,
                              }));
                            } else {
                              setSoapForm((p) => ({ ...p, patientId: '' }));
                            }
                          }}
                          className="w-40 px-2.5 py-2.5 min-h-[44px] text-xs rounded-xl bg-white border border-slate-300"
                        >
                          <option value="">Pilih Pasien...</option>
                          {patients.map((pt) => (
                            <option key={pt.id} value={pt.id}>
                              {pt.full_name}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="soap-date" className="block text-xs font-bold text-slate-700">
                      Tanggal Sesi *
                    </label>
                    <input
                      id="soap-date"
                      type="date"
                      required
                      value={soapForm.sessionDate}
                      onChange={(e) => setSoapForm((p) => ({ ...p, sessionDate: e.target.value }))}
                      className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-xl bg-white border border-slate-300 focus:border-[#34b086]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="soap-num" className="block text-xs font-bold text-slate-700">
                      Sesi Ke- <span className="text-[11px] font-normal text-slate-500">(0 jika Sekali Datang)</span>
                    </label>
                    <input
                      id="soap-num"
                      type="number"
                      min={0}
                      max={500}
                      value={soapForm.sessionNumber}
                      onChange={(e) =>
                        setSoapForm((p) => ({ ...p, sessionNumber: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 min-h-[44px] text-sm font-mono rounded-xl bg-white border border-slate-300 focus:border-[#34b086]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label htmlFor="soap-srv" className="block text-xs font-bold text-slate-700">
                      Kategori Layanan *
                    </label>
                    <select
                      id="soap-srv"
                      value={soapForm.serviceName}
                      onChange={(e) => setSoapForm((p) => ({ ...p, serviceName: e.target.value }))}
                      className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-xl bg-white border border-slate-300 focus:border-[#34b086]"
                    >
                      {SERVICES.map((s) => (
                        <option key={s.id} value={s.name}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="soap-vas" className="block text-xs font-bold text-slate-700">
                      Skala Nyeri VAS / NRS (0–10): <strong>{soapForm.painScale}/10</strong>
                    </label>
                    <input
                      id="soap-vas"
                      type="range"
                      min={0}
                      max={10}
                      value={soapForm.painScale}
                      onChange={(e) =>
                        setSoapForm((p) => ({ ...p, painScale: Number(e.target.value) }))
                      }
                      className="w-full accent-[#34b086] h-10 cursor-pointer"
                    />
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="soap-vital" className="block text-xs font-bold text-slate-700">
                      Tanda Vital (TD / HR / SpO2)
                    </label>
                    <input
                      id="soap-vital"
                      type="text"
                      maxLength={200}
                      value={soapForm.vitalNotes}
                      onChange={(e) => setSoapForm((p) => ({ ...p, vitalNotes: e.target.value }))}
                      placeholder="Contoh: TD 120/80 mmHg, HR 76x/m, SpO2 99%"
                      className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-xl bg-white border border-slate-300 focus:border-[#34b086]"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label htmlFor="soap-supporting" className="block text-xs font-bold text-slate-700">
                    Hasil Pemeriksaan Penunjang (MRI / Rontgen / EMG / CT-Scan / Lab)
                  </label>
                  <input
                    id="soap-supporting"
                    type="text"
                    maxLength={250}
                    value={soapForm.supportingExam}
                    onChange={(e) =>
                      setSoapForm((p) => ({ ...p, supportingExam: e.target.value }))
                    }
                    placeholder="Contoh: MRI Lumbal L4-L5 HNP ringan, Rontgen Genu normal (Opsional)"
                    className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-xl bg-white border border-slate-300 focus:border-[#34b086]"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label htmlFor="soap-s" className="block text-xs font-bold text-slate-700">
                      S — Subjective (Keluhan &amp; Anamnesis) *
                    </label>
                    <textarea
                      id="soap-s"
                      rows={3}
                      required
                      maxLength={1800}
                      value={soapForm.soapSubjective}
                      onChange={(e) =>
                        setSoapForm((p) => ({ ...p, soapSubjective: e.target.value }))
                      }
                      placeholder="Keluhan pasien, lokasi & sifat nyeri, faktor pemberat/peringan..."
                      className="w-full px-3.5 py-2 text-sm rounded-xl bg-white border border-slate-300 focus:border-[#34b086]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="soap-o" className="block text-xs font-bold text-slate-700">
                      O — Objective (Pemeriksaan Fisik, ROM, MMT, Tes Khusus) *
                    </label>
                    <textarea
                      id="soap-o"
                      rows={3}
                      required
                      maxLength={1800}
                      value={soapForm.soapObjective}
                      onChange={(e) =>
                        setSoapForm((p) => ({ ...p, soapObjective: e.target.value }))
                      }
                      placeholder="Inspeksi postur, palpasi spasme, keterbatasan LGS/ROM, nilai MMT, tes spesifik..."
                      className="w-full px-3.5 py-2 text-sm rounded-xl bg-white border border-slate-300 focus:border-[#34b086]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="soap-a" className="block text-xs font-bold text-slate-700">
                      A — Assessment (Diagnosa Fisioterapi / ICF) *
                    </label>
                    <textarea
                      id="soap-a"
                      rows={3}
                      required
                      maxLength={1800}
                      value={soapForm.soapAssessment}
                      onChange={(e) =>
                        setSoapForm((p) => ({ ...p, soapAssessment: e.target.value }))
                      }
                      placeholder="Impairment, functional limitation, dan diagnosa fungsional fisioterapi..."
                      className="w-full px-3.5 py-2 text-sm rounded-xl bg-white border border-slate-300 focus:border-[#34b086]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="soap-p" className="block text-xs font-bold text-slate-700">
                      P — Plan &amp; Intervensi Fisioterapi *
                    </label>
                    <textarea
                      id="soap-p"
                      rows={3}
                      required
                      maxLength={1800}
                      value={soapForm.soapPlan}
                      onChange={(e) => setSoapForm((p) => ({ ...p, soapPlan: e.target.value }))}
                      placeholder="Terapi manual, latihan terapeutik, modalitas, dosis latihan, dan evaluasi pasca-sesi..."
                      className="w-full px-3.5 py-2 text-sm rounded-xl bg-white border border-slate-300 focus:border-[#34b086]"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label htmlFor="soap-hep" className="block text-xs font-bold text-slate-700">
                    Edukasi &amp; Catatan Latihan Mandiri di Rumah (Opsional)
                  </label>
                  <textarea
                    id="soap-hep"
                    rows={2}
                    maxLength={1200}
                    value={soapForm.homeProgram}
                    onChange={(e) => setSoapForm((p) => ({ ...p, homeProgram: e.target.value }))}
                    placeholder="Instruksi ergonomi atau latihan ringan di rumah beserta dosis repetisi..."
                    className="w-full px-3.5 py-2 text-sm rounded-xl bg-white border border-slate-300 focus:border-[#34b086]"
                  />
                </div>

                <div className="flex justify-end gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setShowSoapForm(false);
                      resetSoapForm();
                    }}
                    className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-600 text-xs font-bold cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={savingSoap}
                    className="px-5 py-2.5 rounded-xl bg-[#34b086] hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
                  >
                    {savingSoap ? 'Menyimpan...' : 'Simpan Rekam Medis SOAP'}
                  </button>
                </div>
              </form>
            )}

            <div className="relative max-w-md">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                value={soapSearch}
                onChange={(e) => setSoapSearch(e.target.value)}
                placeholder="Cari nama pasien, layanan, atau diagnosa..."
                aria-label="Cari rekam medis SOAP"
                className="w-full pl-9 pr-3.5 py-2 min-h-[40px] text-xs rounded-xl bg-slate-50 border border-slate-200 focus:border-[#34b086]"
              />
            </div>

            {filteredSoapRecords.length === 0 ? (
              <div className="p-8 rounded-2xl bg-slate-50/80 border border-dashed border-slate-200 text-center space-y-2">
                <FileText className="w-8 h-8 text-slate-400 mx-auto" aria-hidden="true" />
                <p className="text-sm font-bold text-slate-700">Belum ada dokumen rekam medis SOAP</p>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Catat hasil asesmen dan intervensi setiap sesi untuk memantau progres pemulihan
                  pasien secara terukur.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredSoapRecords.map((rec) => {
                  const isPackageRec = isMedicalRecordInPackage(rec, bookings);
                  return (
                  <div
                    key={rec.id}
                    className="p-5 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          {isPackageRec && (
                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-bold text-teal-800">
                              Sesi Ke-{rec.session_number}
                            </span>
                          )}
                          <span className="text-xs font-mono font-bold text-slate-600">
                            {formatDateID(rec.session_date)}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-white border border-slate-200 text-[11px] font-bold text-slate-700">
                            VAS: {rec.pain_scale}/10
                          </span>
                        </div>
                        <h3 className="text-base font-extrabold text-slate-800 pt-1">
                          {rec.patient_name}{' '}
                          <span className="text-xs font-semibold text-pastel-gradient">
                            • {rec.service_name}
                          </span>
                        </h3>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            printSoapRecordWindow(
                              rec,
                              accountForm.fullName || currentTherapist.fullName,
                              accountForm.strNumber || currentTherapist.strNumber || '',
                              isPackageRec
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
                          <span>Cetak</span>
                        </button>

                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              const tName = accountForm.fullName || currentTherapist.fullName;
                              const tStr = accountForm.strNumber || currentTherapist.strNumber || '';
                              const fileName = await downloadCustomerProgressPdf({
                                records: [
                                  {
                                    ...rec,
                                    _isPackage: isPackageRec,
                                    _therapistName: tName,
                                    _strNumber: tStr,
                                  },
                                ],
                                patientName: rec.patient_name || 'Pasien Kinetra',
                                serviceName: rec.service_name || 'Fisioterapi Homecare',
                                therapistName: tName,
                                strNumber: tStr,
                              });
                              if (onNotify) onNotify(`File PDF berhasil diunduh: ${fileName}`);
                            } catch (err) {
                              setActionError(err.message || 'Gagal mengunduh PDF SOAP.');
                            }
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-teal-800 text-xs font-bold cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
                          <span>Download PDF</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleEditSoap(rec)}
                          aria-label={`Edit SOAP ${rec.patient_name}`}
                          className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-white cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" aria-hidden="true" />
                        </button>

                        {confirmDeleteSoapId === rec.id ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleDeleteSoap(rec.id)}
                              className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                            >
                              Hapus
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteSoapId(null)}
                              className="px-2 py-1 rounded-lg bg-slate-200 text-slate-700 text-[11px] font-bold cursor-pointer"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteSoapId(rec.id)}
                            aria-label={`Hapus SOAP ${rec.patient_name}`}
                            className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                      <div className="p-3.5 rounded-xl bg-white border border-slate-200/70 space-y-1">
                        <span className="font-extrabold text-teal-700 uppercase tracking-wider text-[10px] block">
                          Tanda Vital (TD / HR / SpO2)
                        </span>
                        <p className="text-slate-700 leading-relaxed whitespace-pre-line">
                          {rec.vital_notes || '-'}
                        </p>
                      </div>

                      <div className="p-3.5 rounded-xl bg-white border border-slate-200/70 space-y-1">
                        <span className="font-extrabold text-teal-700 uppercase tracking-wider text-[10px] block">
                          Hasil Pemeriksaan Penunjang
                        </span>
                        <p className="text-slate-700 leading-relaxed whitespace-pre-line">
                          {rec.supporting_exam || '-'}
                        </p>
                      </div>

                      <div className="p-3.5 rounded-xl bg-white border border-slate-200/70 space-y-1">
                        <span className="font-extrabold text-teal-700 uppercase tracking-wider text-[10px] block">
                          S — Subjective
                        </span>
                        <p className="text-slate-700 leading-relaxed whitespace-pre-line">
                          {rec.soap_subjective}
                        </p>
                      </div>

                      <div className="p-3.5 rounded-xl bg-white border border-slate-200/70 space-y-1">
                        <span className="font-extrabold text-teal-700 uppercase tracking-wider text-[10px] block">
                          O — Objective
                        </span>
                        <p className="text-slate-700 leading-relaxed whitespace-pre-line">
                          {rec.soap_objective}
                        </p>
                      </div>

                      <div className="p-3.5 rounded-xl bg-white border border-slate-200/70 space-y-1">
                        <span className="font-extrabold text-teal-700 uppercase tracking-wider text-[10px] block">
                          A — Assessment
                        </span>
                        <p className="text-slate-700 leading-relaxed whitespace-pre-line">
                          {rec.soap_assessment}
                        </p>
                      </div>

                      <div className="p-3.5 rounded-xl bg-white border border-slate-200/70 space-y-1">
                        <span className="font-extrabold text-teal-700 uppercase tracking-wider text-[10px] block">
                          P — Plan &amp; Intervensi
                        </span>
                        <p className="text-slate-700 leading-relaxed whitespace-pre-line">
                          {rec.soap_plan}
                        </p>
                      </div>
                    </div>

                    {rec.home_program && (
                      <div className="p-3.5 rounded-xl bg-emerald-50/50 border border-emerald-100 text-xs space-y-1">
                        <span className="font-extrabold text-teal-800 uppercase tracking-wider text-[10px] block">
                          Edukasi &amp; Latihan Mandiri di Rumah
                        </span>
                        <p className="text-slate-700 leading-relaxed whitespace-pre-line">
                          {rec.home_program}
                        </p>
                      </div>
                    )}
                  </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div role="tabpanel" aria-labelledby="portal-tab-cv" hidden={activeTab !== 'cv'}>
          <TherapistCvEditor
            therapistId={currentTherapist.id}
            cvForm={cvForm}
            setCvForm={setCvForm}
            savingCv={savingCv}
            hasSavedCvInDb={hasSavedCvInDb}
            onSubmitCv={handleSaveCv}
            onError={(msg) => setActionError(msg)}
          />
        </div>

        <div
          role="tabpanel"
          aria-labelledby="portal-tab-availability"
          hidden={activeTab !== 'availability'}
        >
          <form
            onSubmit={handleSaveAvailability}
            className="bg-white/95 border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6"
          >
            <div>
              <h2 className="text-xl font-extrabold text-slate-800">
                Pengaturan Jam Praktik &amp; Ketersediaan Homecare
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Atur status penerimaan pasien, hari aktif kunjungan, jam operasional, serta area
                cakupan layanan Anda.
              </p>
            </div>

            <fieldset className="space-y-2.5 border-0 p-0 m-0">
              <legend className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Status Ketersediaan Mitra Saat Ini
              </legend>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                {Object.entries(AVAILABILITY_META).map(([key, meta]) => {
                  const selected = availability.availabilityStatus === key;
                  return (
                    <label
                      key={key}
                      className={`p-4 rounded-2xl border cursor-pointer transition-colors flex items-start gap-3 ${selected
                        ? 'bg-emerald-50/70 border-[#34b086]'
                        : 'bg-slate-50/70 border-slate-200 hover:bg-slate-50'
                        }`}
                    >
                      <input
                        type="radio"
                        name="availability_status"
                        value={key}
                        checked={selected}
                        onChange={() =>
                          setAvailability((p) => ({ ...p, availabilityStatus: key }))
                        }
                        className="mt-1 accent-[#34b086]"
                      />
                      <span className="space-y-1">
                        <strong className="block text-sm font-bold text-slate-800">
                          {meta.label}
                        </strong>
                        <span className="block text-xs text-slate-500 leading-relaxed">
                          {meta.desc}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <fieldset className="space-y-2.5 border-0 p-0 m-0">
              <legend className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Hari Aktif Praktik Homecare
              </legend>
              <div className="flex flex-wrap gap-2">
                {DAYS_OF_WEEK.map((day) => {
                  const active = availability.activeDays.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      aria-pressed={active}
                      onClick={() => togglePracticeDay(day)}
                      className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${active
                        ? 'bg-emerald-50 border-[#34b086] text-teal-800'
                        : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100'
                        }`}
                    >
                      {active && <Check strokeWidth={2.75} className="w-3.5 h-3.5" aria-hidden="true" />}
                      <span>{day}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="av-start" className="block text-xs font-bold text-slate-700">
                  Jam Mulai Praktik (WIB)
                </label>
                <select
                  id="av-start"
                  value={availability.startTime}
                  onChange={(e) => setAvailability((p) => ({ ...p, startTime: e.target.value }))}
                  className="w-full px-3.5 py-2.5 min-h-[46px] text-sm font-mono rounded-xl bg-slate-50 border border-slate-300 focus:border-[#34b086]"
                >
                  {TIME_OPTIONS_24H.map((t) => (
                    <option key={t} value={t}>
                      {t} WIB
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="av-end" className="block text-xs font-bold text-slate-700">
                  Jam Selesai Praktik (WIB)
                </label>
                <select
                  id="av-end"
                  value={availability.endTime}
                  onChange={(e) => setAvailability((p) => ({ ...p, endTime: e.target.value }))}
                  className="w-full px-3.5 py-2.5 min-h-[46px] text-sm font-mono rounded-xl bg-slate-50 border border-slate-300 focus:border-[#34b086]"
                >
                  {TIME_OPTIONS_24H.map((t) => (
                    <option key={t} value={t}>
                      {t} WIB
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="av-max" className="block text-xs font-bold text-slate-700">
                  Maksimal Kunjungan / Hari
                </label>
                <input
                  id="av-max"
                  type="number"
                  min={1}
                  max={20}
                  value={availability.maxDailyVisits}
                  onChange={(e) =>
                    setAvailability((p) => ({ ...p, maxDailyVisits: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 min-h-[46px] text-sm font-mono rounded-xl bg-slate-50 border border-slate-300 focus:border-[#34b086]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="av-area" className="block text-xs font-bold text-slate-700">
                  Area Cakupan Kunjungan Homecare
                </label>
                <input
                  id="av-area"
                  type="text"
                  maxLength={250}
                  value={availability.coverageArea}
                  onChange={(e) =>
                    setAvailability((p) => ({ ...p, coverageArea: e.target.value }))
                  }
                  placeholder="Contoh: Surabaya Timur, Gubeng, Sukolilo, Mulyorejo, Rungkut"
                  className="w-full px-3.5 py-2.5 min-h-[46px] text-sm rounded-xl bg-slate-50 border border-slate-300 focus:border-[#34b086]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="av-notes" className="block text-xs font-bold text-slate-700">
                  Catatan Jadwal / Keterangan Tambahan
                </label>
                <input
                  id="av-notes"
                  type="text"
                  maxLength={400}
                  value={availability.notes}
                  onChange={(e) => setAvailability((p) => ({ ...p, notes: e.target.value }))}
                  placeholder="Contoh: Hari Jumat pukul 11.30–13.00 istirahat ibadah"
                  className="w-full px-3.5 py-2.5 min-h-[46px] text-sm rounded-xl bg-slate-50 border border-slate-300 focus:border-[#34b086]"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={savingAvailability}
                className="px-6 py-3 min-h-[46px] rounded-xl bg-gradient-to-r from-[#5eb5d7] via-[#43c39b] to-[#34b086] hover:opacity-95 disabled:opacity-60 text-white text-xs sm:text-sm font-bold shadow-sm cursor-pointer"
              >
                {savingAvailability ? 'Menyimpan...' : 'Simpan Pengaturan Ketersediaan'}
              </button>
            </div>
          </form>
        </div>

        <div
          role="tabpanel"
          aria-labelledby="portal-tab-account"
          hidden={activeTab !== 'account'}
        >
          <form
            onSubmit={handleSaveAccount}
            className="bg-white/95 border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-xl font-extrabold text-slate-800">
                  Identitas Akun Mitra &amp; Kredensial Lisensi STR
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Kelola kontak aktif dan nomor registrasi STR resmi Anda untuk pencetakan dokumen
                  klinis dan verifikasi mitra.
                </p>
              </div>

              <span
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold border shrink-0 ${currentTherapist.isVerified
                  ? 'bg-emerald-50 border-emerald-200 text-teal-800'
                  : 'bg-amber-50 border-amber-200 text-amber-800'
                  }`}
              >
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>
                  {currentTherapist.isVerified
                    ? 'STR Terverifikasi Admin'
                    : 'Aktif • Menunggu Verifikasi STR'}
                </span>
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label htmlFor="acc-name" className="block text-xs font-bold text-slate-700">
                  Nama Lengkap Beserta Gelar *
                </label>
                <input
                  id="acc-name"
                  type="text"
                  required
                  maxLength={120}
                  value={accountForm.fullName}
                  onChange={(e) => setAccountForm((p) => ({ ...p, fullName: e.target.value }))}
                  className="w-full px-4 py-3 min-h-[48px] text-sm rounded-xl bg-slate-50 border border-slate-300 focus:border-[#34b086]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="acc-email" className="block text-xs font-bold text-slate-700">
                  Alamat Email Login (@gmail.com)
                </label>
                <input
                  id="acc-email"
                  type="email"
                  value={currentTherapist.email}
                  readOnly
                  disabled
                  className="w-full px-4 py-3 min-h-[48px] text-sm rounded-xl bg-slate-100 border border-slate-200 text-slate-500 cursor-not-allowed"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="acc-wa" className="block text-xs font-bold text-slate-700">
                  Nomor WhatsApp Aktif *
                </label>
                <input
                  id="acc-wa"
                  type="tel"
                  required
                  maxLength={20}
                  value={accountForm.whatsapp}
                  onChange={(e) => setAccountForm((p) => ({ ...p, whatsapp: e.target.value }))}
                  className="w-full px-4 py-3 min-h-[48px] text-sm font-mono rounded-xl bg-slate-50 border border-slate-300 focus:border-[#34b086]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="acc-spec" className="block text-xs font-bold text-slate-700">
                  Bidang Spesialisasi Layanan Utama
                </label>
                <input
                  id="acc-spec"
                  type="text"
                  maxLength={140}
                  value={accountForm.specialty}
                  onChange={(e) => setAccountForm((p) => ({ ...p, specialty: e.target.value }))}
                  placeholder="Contoh: Fisioterapi Muskuloskeletal, Stroke & Olahraga"
                  className="w-full px-4 py-3 min-h-[48px] text-sm rounded-xl bg-slate-50 border border-slate-300 focus:border-[#34b086]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="acc-str" className="block text-xs font-bold text-slate-700">
                  Nomor Surat Tanda Registrasi (STR) Resmi
                </label>
                <input
                  id="acc-str"
                  type="text"
                  maxLength={60}
                  value={accountForm.strNumber}
                  onChange={(e) => setAccountForm((p) => ({ ...p, strNumber: e.target.value }))}
                  placeholder="Contoh: STR-3511601422108841"
                  className="w-full px-4 py-3 min-h-[48px] text-sm font-mono rounded-xl bg-slate-50 border border-slate-300 focus:border-[#34b086]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="acc-str-exp" className="block text-xs font-bold text-slate-700">
                  Masa Berlaku STR
                </label>
                <input
                  id="acc-str-exp"
                  type="text"
                  maxLength={60}
                  value={accountForm.strValidUntil}
                  onChange={(e) =>
                    setAccountForm((p) => ({ ...p, strValidUntil: e.target.value }))
                  }
                  placeholder="Contoh: Seumur Hidup"
                  className="w-full px-4 py-3 min-h-[48px] text-sm rounded-xl bg-slate-50 border border-slate-300 focus:border-[#34b086]"
                />
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600 leading-relaxed">
              <strong className="text-slate-800">Kebijakan Keamanan Kata Sandi Mitra:</strong>{' '}
              Penggantian kata sandi akun mitra fisioterapis hanya dapat dilakukan secara terpusat
              oleh <strong>Administrator Kinetra Physio</strong>. Hubungi Admin apabila Anda
              memerlukan pembaruan kata sandi.
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={savingAccount}
                className="px-6 py-3 min-h-[46px] rounded-xl bg-gradient-to-r from-[#5eb5d7] via-[#43c39b] to-[#34b086] hover:opacity-95 disabled:opacity-60 text-white text-xs sm:text-sm font-bold shadow-sm cursor-pointer"
              >
                {savingAccount ? 'Menyimpan...' : 'Simpan Data Akun & STR'}
              </button>
            </div>
          </form>

          <div className="mt-6">
            <AuthenticatorMfaCard accountEmail={currentTherapist.email} onNotify={onNotify} />
          </div>
        </div>
      </div>
    </div>
  );
}
