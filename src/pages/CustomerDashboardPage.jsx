import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  MapPin,
  MessageCircle,
  Plus,
  Printer,
  RefreshCw,
  Search,
  ShieldCheck,
  Smartphone,
  Stethoscope,
  User,
  X,
} from 'lucide-react';
import { BRAND, SERVICES } from '../data/siteData';
import { MotionCard, ScrollStaggerGroup } from '../components/WordReveal';
import { AuthenticatorMfaCard } from '../components/AuthenticatorMfaCard';
import { NotificationSoundToggle } from '../components/ToastViewport';
import { SoapClinicalDisplay } from '../components/SoapClinicalDisplay';
import { PasswordStrengthChecklist } from '../components/PasswordStrengthChecklist';
import { subscribeRealtimeRowEvent } from '../lib/globalRealtimeHub';
import { useDashboardDrawer } from '../lib/dashboardDrawerContext';
import {
  isMedicalRecordInPackage,
  openSafeSoapPrintWindow,
  validateNewPasswordSecurity,
} from '../lib/securityUtils';
import {
  getAuthenticatorMfaStatus,
  getPortalPathForRole,
  logoutTherapist,
} from '../lib/therapistAuth';
import {
  cancelCustomerPendingBooking,
  createCustomerPortalBooking,
  fetchCustomerPortalBundle,
  resetCustomerForgottenPasswordLoggedIn,
  saveCustomerProfile,
} from '../lib/customerPortalApi';
import { downloadCustomerProgressPdf } from '../lib/progressPdfGenerator';
import { useDebouncedValue } from '../lib/useDebouncedValue';
import {
  EMPTY_DATE_FILTER,
  TimeRangeFilterSelect,
  matchesTimeRange,
} from '../lib/dateRangeFilter';
import { ExpandToggleButton, useExpandableIds } from '../lib/useExpandableIds';

const CUSTOMER_TABS = [
  { id: 'bookings', label: 'Jadwal & Booking Saya', icon: CalendarCheck },
  { id: 'progress', label: 'Progres & Latihan Mandiri', icon: Activity },
  { id: 'profile', label: 'Profil & Data Diri', icon: User },
  { id: 'security', label: 'Lupa Password & 2FA', icon: ShieldCheck },
];

const TIME_SLOTS_24H = [
  '08:00',
  '08:30',
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '13:00',
  '14:00',
  '15:00',
  '16:00',
  '17:00',
  '18:00',
  '19:00',
  '20:00',
  '21:00',
];

const BOOKING_STATUS_META = {
  pending: { label: 'Menunggu Konfirmasi', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  confirmed: { label: 'Jadwal Terkonfirmasi', cls: 'bg-sky-50 text-sky-800 border-sky-200' },
  completed: { label: 'Sesi Selesai', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  rescheduled: { label: 'Dijadwalkan Ulang', cls: 'bg-violet-50 text-violet-800 border-violet-200' },
  cancelled: { label: 'Dibatalkan', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
};

const PATIENT_STATUS_META = {
  waiting_first_visit: {
    label: 'Menunggu Sesi Perdana',
    desc: 'Data keluhan Anda sudah diterima dan menunggu kunjungan fisioterapi pertama.',
    cls: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  active: {
    label: 'Aktif Menjalani Program',
    desc: 'Anda sedang dalam rangkaian terapi pemulihan terarah bersama fisioterapis.',
    cls: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  home_program: {
    label: 'Evaluasi & Latihan Mandiri',
    desc: 'Lanjutkan latihan mandiri di rumah sesuai panduan fisioterapis Anda.',
    cls: 'bg-sky-50 text-sky-800 border-sky-200',
  },
  completed: {
    label: 'Program Selesai / Pulih Optimal',
    desc: 'Target fungsional program fisioterapi Anda telah tercapai dengan baik.',
    cls: 'bg-teal-50 text-teal-800 border-teal-200',
  },
  inactive: {
    label: 'Program Ditunda Sementara',
    desc: 'Hubungi admin atau buat jadwal baru kapan saja untuk melanjutkan sesi.',
    cls: 'bg-slate-100 text-slate-600 border-slate-300',
  },
};

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function resolvePractitionerUuid(prac) {
  if (!prac) return '';
  if (UUID_REGEX.test(String(prac.therapistId || ''))) return String(prac.therapistId);
  if (UUID_REGEX.test(String(prac.id || ''))) return String(prac.id);
  return '';
}

function getTomorrowISO() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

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
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(dateObj);
}

function buildBookingConfirmWaUrl(booking) {
  const waPhone = BRAND.bookingWhatsappNumber || '6281803435906';
  const msg = [
    `Halo Admin ${BRAND.shortName} Physiotherapy,`,
    '',
    `Saya ${booking.patient_name} telah membuat pesanan jadwal kunjungan melalui Dashboard Pelanggan dengan rincian:`,
    `• Layanan: ${booking.service_name}`,
    `• Pilihan Terapis: ${booking.practitioner_name}`,
    `• Tanggal & Jam: ${formatDateID(booking.booking_date)} pukul ${booking.booking_time} WIB`,
    `• Alamat Kunjungan: ${booking.patient_address}`,
    `• Keluhan Utama: ${booking.chief_complaint}`,
    '',
    'Mohon konfirmasi ketersediaan jadwal kunjungan tersebut. Terima kasih.',
  ].join('\n');
  return `https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}`;
}

export function CustomerDashboardPage({
  currentTherapist,
  initialTab = 'bookings',
  publicTherapists = [],
  onAuthUpdate,
  onLogoutSuccess,
  onNotify,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const tabRefs = useRef({});
  const forgotNewPwInputRef = useRef(null);

  const [activeTab, setActiveTab] = useState(initialTab);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [schemaNeedsMigration, setSchemaNeedsMigration] = useState(false);
  const [actionError, setActionErrorState] = useState('');
  const [mfaEnabled, setMfaEnabled] = useState(false);

  const setActionError = useCallback(
    (msg) => {
      setActionErrorState(msg);
      if (msg && onNotify) {
        onNotify({
          type: 'error',
          title: 'Periksa Pengisian Form',
          message: msg,
        });
      }
    },
    [onNotify]
  );

  const [customerProfile, setCustomerProfile] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [patientRecords, setPatientRecords] = useState([]);
  const [medicalRecords, setMedicalRecords] = useState([]);
  const [bookingSearch, setBookingSearch] = useState('');
  const [bookingTimeRange, setBookingTimeRange] = useState(EMPTY_DATE_FILTER);
  const [recordSearch, setRecordSearch] = useState('');
  const [recordTimeRange, setRecordTimeRange] = useState(EMPTY_DATE_FILTER);
  const bookingExpand = useExpandableIds();
  const recordExpand = useExpandableIds();

  const availablePractitioners = useMemo(
    () => (Array.isArray(publicTherapists) ? publicTherapists : []),
    [publicTherapists]
  );

  const bookablePractitioners = useMemo(
    () => availablePractitioners.filter((p) => p.availabilityStatus !== 'leave'),
    [availablePractitioners]
  );

  const [showBookingForm, setShowBookingForm] = useState(false);
  const [savingBooking, setSavingBooking] = useState(false);
  const [confirmCancelId, setConfirmCancelId] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);
  const [bookingForm, setBookingForm] = useState({
    patientName: '',
    patientWhatsapp: '',
    patientAge: '',
    patientGender: 'Laki-laki',
    patientOccupation: '',
    patientAddress: '',
    patientLandmark: '',
    serviceName: SERVICES[0].name,
    bookingType: 'single',
    therapistId: resolvePractitionerUuid(bookablePractitioners[0]),
    practitionerName: bookablePractitioners[0]?.name || '',
    bookingDate: getTomorrowISO(),
    bookingTime: '09:00',
    chiefComplaint: '',
    medicalHistory: '',
  });

  const [selectedProgressIds, setSelectedProgressIds] = useState([]);

  const [savingProfile, setSavingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    fullName: '',
    whatsapp: '',
    birthDate: '',
    age: '',
    gender: 'Laki-laki',
    occupation: '',
    address: '',
    landmark: '',
    medicalNotes: '',
  });

  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [resettingPassword, setResettingPassword] = useState(false);
  const [passwordResetSuccess, setPasswordResetSuccess] = useState('');

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (!location.state?.openBookingForm && !location.state?.preselectedBooking) return;
    setActiveTab('bookings');
    setShowBookingForm(true);

    const sel = String(location.state?.preselectedBooking || '').trim();
    if (sel) {
      const matchedService = SERVICES.find((s) => s.name.toLowerCase() === sel.toLowerCase());
      const matchedPrac = availablePractitioners.find((p) =>
        p.name.toLowerCase().includes(sel.split(',')[0].toLowerCase())
      );

      if (matchedPrac?.availabilityStatus === 'leave') {
        setActionError(
          `${matchedPrac.name} sedang mengambil cuti/libur dan tidak dapat dipilih atau dipesan saat ini.`
        );
      }

      const validMatchedPrac =
        matchedPrac && matchedPrac.availabilityStatus !== 'leave' ? matchedPrac : null;

      setBookingForm((prev) => ({
        ...prev,
        ...(matchedService ? { serviceName: matchedService.name } : {}),
        ...(validMatchedPrac
          ? {
            practitionerName: validMatchedPrac.name,
            therapistId: resolvePractitionerUuid(validMatchedPrac),
          }
          : {}),
      }));
    }
  }, [location.state, availablePractitioners, setActionError]);

  useEffect(() => {
    setBookingForm((prev) => {
      if (!prev.practitionerName) {
        if (!bookablePractitioners[0]) return prev;
        return {
          ...prev,
          practitionerName: bookablePractitioners[0].name,
          therapistId: resolvePractitionerUuid(bookablePractitioners[0]),
        };
      }
      const stillBookable = bookablePractitioners.some((p) => p.name === prev.practitionerName);
      if (stillBookable) return prev;
      return {
        ...prev,
        practitionerName: bookablePractitioners[0]?.name || '',
        therapistId: resolvePractitionerUuid(bookablePractitioners[0]),
      };
    });
  }, [bookablePractitioners]);

  const refreshMfaStatus = useCallback(async () => {
    const status = await getAuthenticatorMfaStatus();
    setMfaEnabled(Boolean(status.enabled));
  }, []);

  const syncFormsFromProfile = useCallback(
    (prof, fallbackAuth, forceOverwrite = false) => {
      const nameVal = prof?.full_name || fallbackAuth?.fullName || '';
      const waVal = prof?.whatsapp || fallbackAuth?.whatsapp || '';
      const birthDateVal = prof?.birth_date || fallbackAuth?.birthDate || '';
      const ageVal = prof?.age && prof.age !== '-' ? prof.age : fallbackAuth?.age && fallbackAuth.age !== '-' ? fallbackAuth.age : '';
      const genderVal = prof?.gender || fallbackAuth?.gender || 'Laki-laki';
      const occVal = prof?.occupation && prof.occupation !== '-' ? prof.occupation : '';
      const addrVal = prof?.address || fallbackAuth?.address || '';
      const landmarkVal = prof?.landmark || fallbackAuth?.landmark || '';
      const notesVal = prof?.medical_notes || fallbackAuth?.medicalNotes || '';

      setProfileForm({
        fullName: nameVal,
        whatsapp: waVal,
        birthDate: birthDateVal,
        age: ageVal,
        gender: genderVal,
        occupation: occVal,
        address: addrVal,
        landmark: landmarkVal,
        medicalNotes: notesVal,
      });

      setBookingForm((prev) => ({
        ...prev,
        patientName: forceOverwrite ? nameVal : prev.patientName || nameVal,
        patientWhatsapp: forceOverwrite ? waVal : prev.patientWhatsapp || waVal,
        patientBirthDate: forceOverwrite ? birthDateVal : prev.patientBirthDate || birthDateVal,
        patientAge: forceOverwrite ? ageVal : prev.patientAge || ageVal,
        patientGender: genderVal,
        patientOccupation: forceOverwrite ? occVal : prev.patientOccupation || occVal,
        patientAddress: forceOverwrite ? addrVal : prev.patientAddress || addrVal,
        patientLandmark: forceOverwrite ? landmarkVal : prev.patientLandmark || landmarkVal,
        medicalHistory: forceOverwrite ? notesVal : prev.medicalHistory || notesVal,
        practitionerName: prev.practitionerName || bookablePractitioners[0]?.name || '',
        therapistId:
          prev.practitionerName
            ? prev.therapistId
            : resolvePractitionerUuid(bookablePractitioners[0]),
      }));
    },
    [bookablePractitioners]
  );

  const currentTherapistRef = useRef(currentTherapist);
  const syncFormsFromProfileRef = useRef(syncFormsFromProfile);
  const initializedProfileUserIdRef = useRef('');

  useEffect(() => {
    currentTherapistRef.current = currentTherapist;
  }, [currentTherapist]);

  useEffect(() => {
    syncFormsFromProfileRef.current = syncFormsFromProfile;
  }, [syncFormsFromProfile]);

  const loadCustomerData = useCallback(
    async (silent = false, backgroundAuto = false) => {
      const custUser = currentTherapistRef.current;
      if (!custUser?.id) return;
      if (silent && !backgroundAuto) setRefreshing(true);
      else if (!silent) setLoading(true);
      try {
        const [bundle] = await Promise.all([
          fetchCustomerPortalBundle(custUser.id),
          refreshMfaStatus(),
        ]);
        setSchemaNeedsMigration(bundle.schemaNeedsMigration);
        setCustomerProfile(bundle.profile);
        setBookings(bundle.bookings);
        setPatientRecords(bundle.patientRecords);
        setMedicalRecords(bundle.medicalRecords);
        if (!backgroundAuto && initializedProfileUserIdRef.current !== custUser.id) {
          initializedProfileUserIdRef.current = custUser.id;
          syncFormsFromProfileRef.current(bundle.profile, custUser);
        }
      } catch (err) {
        if (!backgroundAuto) {
          setActionError(err.message || 'Gagal memuat data akun pelanggan.');
        }
      } finally {
        if (!silent) setLoading(false);
        if (!backgroundAuto) setRefreshing(false);
      }
    },
    [currentTherapist?.id, refreshMfaStatus, setActionError]
  );

  useEffect(() => {
    if (!currentTherapist) {
      navigate('/login', { replace: true });
      return undefined;
    }
    if (currentTherapist.accountRole !== 'customer') {
      navigate(getPortalPathForRole(currentTherapist.accountRole), { replace: true });
      return undefined;
    }
    return undefined;
  }, [currentTherapist, navigate]);

  const bookingsRef = useRef(bookings);
  const patientRecordsRef = useRef(patientRecords);

  useEffect(() => {
    bookingsRef.current = bookings;
  }, [bookings]);

  useEffect(() => {
    patientRecordsRef.current = patientRecords;
  }, [patientRecords]);

  useEffect(() => {
    if (!currentTherapist || currentTherapist.accountRole !== 'customer') return undefined;
    loadCustomerData(false, false);

    const customerId = currentTherapist.id;
    const unsub = subscribeRealtimeRowEvent(({ table, eventType, new: row, old: oldRow }) => {
      if (table === 'bookings') {
        if (eventType === 'INSERT' && row?.id && row.customer_id === customerId) {
          setBookings((prev) => (prev.some((b) => b.id === row.id) ? prev : [row, ...prev]));
        } else if (eventType === 'UPDATE' && row?.id) {
          if (row.customer_id === customerId) {
            setBookings((prev) => {
              const exists = prev.some((b) => b.id === row.id);
              return exists ? prev.map((b) => (b.id === row.id ? { ...b, ...row } : b)) : [row, ...prev];
            });
          } else {
            setBookings((prev) => prev.filter((b) => b.id !== row.id));
          }
        } else if (eventType === 'DELETE' && oldRow?.id) {
          setBookings((prev) => prev.filter((b) => b.id !== oldRow.id));
        }
      } else if (table === 'patients') {
        if ((eventType === 'INSERT' || eventType === 'UPDATE') && row?.id) {
          if (row.customer_id === customerId) {
            setPatientRecords((prev) => {
              const exists = prev.some((p) => p.id === row.id);
              return exists ? prev.map((p) => (p.id === row.id ? { ...p, ...row } : p)) : [row, ...prev];
            });
          } else {
            setPatientRecords((prev) => prev.filter((p) => p.id !== row.id));
          }
        } else if (eventType === 'DELETE' && oldRow?.id) {
          setPatientRecords((prev) => prev.filter((p) => p.id !== oldRow.id));
          setMedicalRecords((prev) => prev.filter((r) => r.patient_id !== oldRow.id));
        }
      } else if (table === 'medical_records') {
        if ((eventType === 'INSERT' || eventType === 'UPDATE') && row?.id) {
          setMedicalRecords((prev) => {
            const exists = prev.some((r) => r.id === row.id);
            if (exists) {
              return prev.map((r) => (r.id === row.id ? { ...r, ...row } : r));
            }
            const belongsByBooking =
              row.booking_id && bookingsRef.current.some((b) => b.id === row.booking_id);
            const belongsByPatient =
              row.patient_id && patientRecordsRef.current.some((p) => p.id === row.patient_id);
            const belongsByName =
              row.patient_name &&
              patientRecordsRef.current.some(
                (p) =>
                  String(p.full_name || '').trim().toLowerCase() ===
                  String(row.patient_name || '').trim().toLowerCase()
              );
            if (belongsByBooking || belongsByPatient || belongsByName) {
              return [row, ...prev];
            }
            return prev;
          });
        } else if (eventType === 'DELETE' && oldRow?.id) {
          setMedicalRecords((prev) => prev.filter((r) => r.id !== oldRow.id));
        }
      }
    });

    return () => unsub();
  }, [currentTherapist?.id, currentTherapist?.accountRole, loadCustomerData]);

  const { setDrawerConfig } = useDashboardDrawer();
  const drawerHandlersRef = useRef({});

  useEffect(() => {
    if (!currentTherapist?.id) return undefined;
    setDrawerConfig({
      roleLabel: 'Dashboard Pelanggan',
      userName: customerProfile?.full_name || currentTherapist.fullName || '',
      userEmail: currentTherapist.email || '',
      showNotificationSound: true,
      onNotify,
      actions: [
        {
          id: 'forgot-password',
          label: 'Lupa Password',
          icon: KeyRound,
          variant: 'emerald',
          onClick: () => drawerHandlersRef.current.openForgotPassword?.(),
        },
        {
          id: 'sync-data',
          label: 'Sinkronkan Data',
          icon: RefreshCw,
          disabled: refreshing || loading,
          spinning: refreshing,
          onClick: () => drawerHandlersRef.current.syncData?.(),
        },
        {
          id: 'logout',
          label: 'Keluar Akun',
          icon: LogOut,
          variant: 'danger',
          onClick: () => drawerHandlersRef.current.logout?.(),
        },
      ],
    });
    return () => setDrawerConfig(null);
  }, [
    currentTherapist?.id,
    currentTherapist?.fullName,
    currentTherapist?.email,
    customerProfile?.full_name,
    refreshing,
    loading,
    onNotify,
    setDrawerConfig,
  ]);

  const debouncedBookingSearch = useDebouncedValue(bookingSearch, 250);
  const debouncedRecordSearch = useDebouncedValue(recordSearch, 250);

  const filteredBookings = useMemo(() => {
    const q = debouncedBookingSearch.trim().toLowerCase();
    return bookings.filter((b) => {
      if (!matchesTimeRange(b.booking_date || b.created_at, bookingTimeRange)) {
        return false;
      }
      if (!q) return true;
      return (
        String(b.service_name || '').toLowerCase().includes(q) ||
        String(b.practitioner_name || '').toLowerCase().includes(q) ||
        String(b.patient_name || '').toLowerCase().includes(q) ||
        String(b.chief_complaint || '').toLowerCase().includes(q)
      );
    });
  }, [bookings, bookingTimeRange, debouncedBookingSearch]);

  const filteredMedicalRecords = useMemo(() => {
    const q = debouncedRecordSearch.trim().toLowerCase();
    return medicalRecords.filter((r) => {
      if (!matchesTimeRange(r.session_date || r.created_at, recordTimeRange)) return false;
      if (!q) return true;
      return (
        String(r.service_name || '').toLowerCase().includes(q) ||
        String(r.patient_name || '').toLowerCase().includes(q) ||
        String(r.soap_assessment || '').toLowerCase().includes(q)
      );
    });
  }, [medicalRecords, recordTimeRange, debouncedRecordSearch]);

  if (!currentTherapist || currentTherapist.accountRole !== 'customer') {
    return null;
  }

  const selectTab = (tabId, shouldFocus = false) => {
    setActiveTab(tabId);
    setActionError('');
    setPasswordResetSuccess('');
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
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % CUSTOMER_TABS.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + CUSTOMER_TABS.length) % CUSTOMER_TABS.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = CUSTOMER_TABS.length - 1;
    if (nextIdx !== null) {
      e.preventDefault();
      selectTab(CUSTOMER_TABS[nextIdx].id, true);
    }
  };

  const handleLogout = async () => {
    await logoutTherapist();
    if (onLogoutSuccess) onLogoutSuccess();
    if (onNotify) onNotify('Anda telah keluar dari Dashboard Pelanggan.');
    navigate('/login');
  };

  drawerHandlersRef.current = {
    openForgotPassword: () => {
      selectTab('security');
      setTimeout(() => forgotNewPwInputRef.current?.focus(), 80);
    },
    syncData: () => loadCustomerData(true),
    logout: handleLogout,
  };

  const handleCreateBooking = async (e) => {
    e.preventDefault();
    if (savingBooking) return;
    setSavingBooking(true);
    setActionError('');
    try {
      const chosenName = bookingForm.practitionerName || bookablePractitioners[0]?.name || '';
      const matchedPrac = availablePractitioners.find((p) => p.name === chosenName) || null;
      if (!chosenName || !matchedPrac) {
        throw new Error('Saat ini belum ada fisioterapis yang tersedia untuk dipesan.');
      }
      if (matchedPrac.availabilityStatus === 'leave') {
        throw new Error(
          `${matchedPrac.name} sedang mengambil cuti/libur dan tidak dapat dipilih atau dipesan saat ini.`
        );
      }
      const resolvedTherapistId = bookingForm.therapistId || resolvePractitionerUuid(matchedPrac);

      const created = await createCustomerPortalBooking(currentTherapist.id, {
        ...bookingForm,
        therapistId: resolvedTherapistId,
        practitionerName: chosenName,
      });
      setBookings((prev) => [created, ...prev]);
      setShowBookingForm(false);
      setBookingForm((prev) => ({
        ...prev,
        bookingType: 'single',
        chiefComplaint: '',
      }));
      loadCustomerData(true);
      if (onNotify) {
        onNotify('Jadwal kunjungan berhasil dipesan dan langsung masuk ke antrean fisioterapis!');
      }
    } catch (err) {
      setActionError(err.message);
    } finally {
      setSavingBooking(false);
    }
  };

  const handleToggleSelectProgress = (recordId) => {
    setSelectedProgressIds((prev) =>
      prev.includes(recordId) ? prev.filter((id) => id !== recordId) : [...prev, recordId]
    );
  };

  const handleToggleSelectAllProgress = () => {
    if (selectedProgressIds.length === medicalRecords.length) {
      setSelectedProgressIds([]);
    } else {
      setSelectedProgressIds(medicalRecords.map((r) => r.id));
    }
  };

  const resolveSoapTherapistInfo = (rec) => {
    const matchedBooking = rec?.booking_id
      ? bookings.find((b) => b.id === rec.booking_id)
      : null;
    const matchedPatient = rec?.patient_id
      ? patientRecords.find((p) => p.id === rec.patient_id)
      : null;
    const targetTherapistId =
      rec?.therapist_id || matchedBooking?.therapist_id || matchedPatient?.therapist_id || '';
    const fallbackName =
      matchedBooking?.practitioner_name ||
      matchedPatient?.practitioner_name ||
      primaryPatientRecord?.practitioner_name ||
      '';
    const pubTherapist =
      publicTherapists.find((t) => targetTherapistId && (t.therapistId || t.id) === targetTherapistId) ||
      publicTherapists.find(
        (t) =>
          fallbackName &&
          String(t.name || '').trim().toLowerCase() === String(fallbackName).trim().toLowerCase()
      ) ||
      null;
    return {
      therapistName: pubTherapist?.name || fallbackName || 'Mitra Fisioterapis',
      strNumber: pubTherapist?.strNumber || '',
    };
  };

  const handleDownloadProgressPdf = async (targetRecords) => {
    setActionError('');
    try {
      const enrichedRecords = (targetRecords || []).map((rec) => {
        const therapistInfo = resolveSoapTherapistInfo(rec);
        return {
          ...rec,
          _isPackage: isMedicalRecordInPackage(rec, bookings),
          _therapistName: therapistInfo.therapistName,
          _strNumber: therapistInfo.strNumber,
        };
      });
      const firstInfo = enrichedRecords[0]
        ? resolveSoapTherapistInfo(enrichedRecords[0])
        : { therapistName: primaryPatientRecord?.practitioner_name || 'Mitra Fisioterapis', strNumber: '' };
      const fileName = await downloadCustomerProgressPdf({
        records: enrichedRecords,
        patientName:
          customerProfile?.full_name ||
          currentTherapist?.fullName ||
          primaryPatientRecord?.full_name ||
          'Pasien Kinetra',
        serviceName:
          enrichedRecords[0]?.service_name ||
          primaryPatientRecord?.service_name ||
          'Fisioterapi Homecare',
        therapistName: firstInfo.therapistName,
        strNumber: firstInfo.strNumber,
        programStatusLabel: currentProgramMeta?.label || '',
      });
      if (onNotify) {
        onNotify(`File PDF berhasil diunduh: ${fileName}`);
      }
    } catch (err) {
      setActionError(err.message || 'Gagal membuat file PDF.');
    }
  };

  const handleCancelBooking = async (bookingId) => {
    if (cancellingId) return;
    setCancellingId(bookingId);
    setActionError('');
    try {
      const updated = await cancelCustomerPendingBooking(currentTherapist.id, bookingId);
      setBookings((prev) => prev.map((b) => (b.id === bookingId ? updated : b)));
      setConfirmCancelId(null);
      if (onNotify) onNotify('Pesanan jadwal kunjungan berhasil dibatalkan.');
    } catch (err) {
      setActionError(err.message);
    } finally {
      setCancellingId(null);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (savingProfile) return;
    setSavingProfile(true);
    setActionError('');
    try {
      const saved = await saveCustomerProfile(
        currentTherapist.id,
        currentTherapist.email,
        profileForm
      );
      setCustomerProfile(saved);
      syncFormsFromProfile(saved, currentTherapist, true);
      if (onAuthUpdate) {
        onAuthUpdate({
          ...currentTherapist,
          fullName: saved.full_name,
          whatsapp: saved.whatsapp,
          birthDate: saved.birth_date || '',
          age: saved.age,
          gender: saved.gender,
          occupation: saved.occupation,
          address: saved.address,
          landmark: saved.landmark || '',
          medicalNotes: saved.medical_notes,
        });
      }
      loadCustomerData(true);
      if (onNotify) onNotify('Profil & data diri pelanggan berhasil disimpan!');
    } catch (err) {
      setActionError(err.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleLoggedInForgotPasswordSubmit = async (e) => {
    e.preventDefault();
    if (resettingPassword) return;
    setActionError('');
    setPasswordResetSuccess('');

    try {
      validateNewPasswordSecurity(newPassword, {
        email: currentTherapist.email,
        fullName: customerProfile?.full_name || currentTherapist.fullName,
      });
    } catch (secErr) {
      setActionError(secErr.message);
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setActionError('Konfirmasi kata sandi baru belum cocok.');
      return;
    }

    setResettingPassword(true);
    try {
      await resetCustomerForgottenPasswordLoggedIn({
        email: currentTherapist.email,
        newRawPassword: newPassword,
        fullName: customerProfile?.full_name || currentTherapist.fullName,
      });

      setNewPassword('');
      setConfirmNewPassword('');
      setShowNewPassword(false);
      setPasswordResetSuccess(
        'Kata sandi baru berhasil disimpan! Anda dapat menggunakannya pada sesi login berikutnya.'
      );
      if (onNotify) onNotify('Kata sandi akun pelanggan berhasil diperbarui!');
    } catch (err) {
      setActionError(err.message || 'Gagal memperbarui kata sandi akun pelanggan.');
    } finally {
      setResettingPassword(false);
    }
  };

  const activeBookingsCount = bookings.filter((b) =>
    ['pending', 'confirmed', 'rescheduled'].includes(b.status)
  ).length;
  const primaryPatientRecord = patientRecords[0] || null;
  const currentProgramMeta = primaryPatientRecord
    ? PATIENT_STATUS_META[primaryPatientRecord.status] || PATIENT_STATUS_META.waiting_first_visit
    : null;
  const displayWhatsapp = customerProfile?.whatsapp || currentTherapist.whatsapp || '-';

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
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-bold text-teal-800">
                    <User className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
                    <span>Dashboard Akun Pelanggan</span>
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border ${mfaEnabled
                      ? 'bg-teal-50 text-teal-800 border-teal-200'
                      : 'bg-slate-100 text-slate-600 border-slate-200'
                      }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{mfaEnabled ? '2FA Authenticator Aktif' : '2FA Belum Aktif'}</span>
                  </span>
                </div>

                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-800 leading-tight">
                  {customerProfile?.full_name || currentTherapist.fullName}
                </h1>
                <p className="text-xs text-slate-500">
                  {currentTherapist.email} • WhatsApp:{' '}
                  <span className="font-mono font-semibold text-slate-700">{displayWhatsapp}</span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    selectTab('bookings');
                    setShowBookingForm(true);
                  }}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-gradient-to-r from-[#5eb5d7] via-[#43c39b] to-[#34b086] hover:opacity-95 text-white text-xs font-bold shadow-xs cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Pesan Jadwal Baru</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="p-4 rounded-2xl bg-slate-50/90 border border-slate-200/70 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Jadwal Aktif
                </span>
                <p className="text-2xl font-extrabold text-slate-800">{activeBookingsCount}</p>
                <span className="text-[11px] text-slate-500 block">
                  Dari total {bookings.length} riwayat pesanan
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50/90 border border-slate-200/70 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Status Program Terapi
                </span>
                <p className="text-sm sm:text-base font-extrabold text-[#34b086] leading-snug pt-0.5">
                  {currentProgramMeta ? currentProgramMeta.label : 'Belum Ada Sesi'}
                </p>
                <span className="text-[11px] text-slate-500 block truncate">
                  {primaryPatientRecord?.practitioner_name || 'Siap dijadwalkan'}
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50/90 border border-slate-200/70 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Evaluasi &amp; Latihan
                </span>
                <p className="text-2xl font-extrabold text-slate-800">{medicalRecords.length}</p>
                <span className="text-[11px] text-slate-500 block">Catatan sesi fisioterapis</span>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50/90 border border-slate-200/70 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Proteksi Akun 2FA
                </span>
                <p
                  className={`text-sm sm:text-base font-extrabold pt-0.5 ${mfaEnabled ? 'text-teal-700' : 'text-slate-700'
                    }`}
                >
                  {mfaEnabled ? 'Authenticator Aktif' : 'Standar Password'}
                </p>
                <span className="text-[11px] text-slate-500 block">
                  {mfaEnabled ? 'Dilindungi kode 6 digit' : 'Dapat diaktifkan di tab 2FA'}
                </span>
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
                    Pembaruan Tabel Pelanggan di Supabase Diperlukan
                  </strong>
                  Salin isi terbaru <code>supabase/schema.sql</code> lalu klik <strong>Run</strong>{' '}
                  di <strong>Supabase Dashboard → SQL Editor</strong> agar tabel{' '}
                  <code>customer_profiles</code> dan fitur pelanggan aktif sepenuhnya.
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
              aria-label="Menu Dashboard Pelanggan"
              className="portal-tablist gap-1 pt-1"
            >
              {CUSTOMER_TABS.map((tab, idx) => {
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
                    id={`customer-tab-${tab.id}`}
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
          aria-labelledby="customer-tab-bookings"
          hidden={activeTab !== 'bookings'}
        >
          <div className="bg-white/95 border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-extrabold text-slate-800">
                  Jadwal Kunjungan Fisioterapi Homecare Saya
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pesan jadwal kunjungan baru tanpa mengetik ulang profil Anda dan pantau status
                  konfirmasi terapis secara langsung. Penjadwalan ulang dilakukan melalui
                  fisioterapis Anda.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowBookingForm((v) => !v)}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-[#34b086] hover:bg-[#2a9670] text-white text-xs font-bold cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>{showBookingForm ? 'Tutup Formulir' : 'Buat Pesanan Kunjungan'}</span>
              </button>
            </div>

            {showBookingForm && (
              <form
                onSubmit={handleCreateBooking}
                className="p-5 sm:p-6 rounded-2xl bg-slate-50 border border-slate-200 space-y-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm sm:text-base font-extrabold text-slate-800">
                    Formulir Pemesanan Kunjungan Rumah Baru
                  </h3>
                  <span className="text-[11px] font-semibold text-teal-700">
                    Otomatis terhubung ke Portal Terapis
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label
                      htmlFor="cust-book-name"
                      className="block text-xs font-bold text-slate-700"
                    >
                      Nama Lengkap Pasien *
                    </label>
                    <input
                      id="cust-book-name"
                      type="text"
                      autoComplete="name"
                      required
                      maxLength={120}
                      value={bookingForm.patientName}
                      onChange={(e) =>
                        setBookingForm((p) => ({ ...p, patientName: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 min-h-[42px] text-sm rounded-xl bg-white border border-slate-300"
                    />
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="cust-book-wa" className="block text-xs font-bold text-slate-700">
                      Nomor WhatsApp *
                    </label>
                    <input
                      id="cust-book-wa"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      required
                      maxLength={20}
                      value={bookingForm.patientWhatsapp}
                      onChange={(e) =>
                        setBookingForm((p) => ({ ...p, patientWhatsapp: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 min-h-[42px] text-sm font-mono rounded-xl bg-white border border-slate-300"
                    />
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="cust-book-age"
                      className="block text-xs font-bold text-slate-700"
                    >
                      Umur &amp; Jenis Kelamin
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        id="cust-book-age"
                        type="text"
                        placeholder="Mis. 34 Tahun"
                        maxLength={30}
                        value={bookingForm.patientAge}
                        onChange={(e) =>
                          setBookingForm((p) => ({ ...p, patientAge: e.target.value }))
                        }
                        className="w-full px-3 py-2.5 min-h-[42px] text-sm rounded-xl bg-white border border-slate-300"
                      />
                      <select
                        aria-label="Jenis kelamin pasien"
                        value={bookingForm.patientGender}
                        onChange={(e) =>
                          setBookingForm((p) => ({ ...p, patientGender: e.target.value }))
                        }
                        className="w-full px-2.5 py-2.5 min-h-[42px] text-sm rounded-xl bg-white border border-slate-300"
                      >
                        <option value="Laki-laki">Laki-laki</option>
                        <option value="Perempuan">Perempuan</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="cust-book-service"
                      className="block text-xs font-bold text-slate-700"
                    >
                      Kategori Layanan Fisioterapi *
                    </label>
                    <select
                      id="cust-book-service"
                      value={bookingForm.serviceName}
                      onChange={(e) =>
                        setBookingForm((p) => ({ ...p, serviceName: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 min-h-[42px] text-sm rounded-xl bg-white border border-slate-300"
                    >
                      {SERVICES.map((s) => (
                        <option key={s.id} value={s.name}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="cust-book-prac"
                      className="block text-xs font-bold text-slate-700"
                    >
                      Pilihan Fisioterapis *
                    </label>
                    <select
                      id="cust-book-prac"
                      required
                      value={bookingForm.practitionerName}
                      onChange={(e) => {
                        const nextName = e.target.value;
                        const matched = bookablePractitioners.find((p) => p.name === nextName);
                        if (!matched) return;
                        setBookingForm((p) => ({
                          ...p,
                          practitionerName: nextName,
                          therapistId: resolvePractitionerUuid(matched),
                        }));
                      }}
                      className="w-full px-3.5 py-2.5 min-h-[42px] text-sm rounded-xl bg-white border border-slate-300"
                    >
                      {bookablePractitioners.length === 0 && (
                        <option value="">Semua fisioterapis sedang cuti / libur</option>
                      )}
                      {availablePractitioners.map((prac) => {
                        const isLeave = prac.availabilityStatus === 'leave';
                        return (
                          <option
                            key={prac.id || prac.name}
                            value={isLeave ? `__leave_${prac.id || prac.name}` : prac.name}
                            disabled={isLeave}
                          >
                            {isLeave ? `${prac.name} (Sedang Cuti / Libur)` : prac.name}
                          </option>
                        );
                      })}
                    </select>
                    {bookablePractitioners.length === 0 && (
                      <p className="text-[11px] font-semibold text-amber-700 pt-0.5">
                        Seluruh mitra fisioterapis sedang cuti/libur saat ini.
                      </p>
                    )}
                  </div>

                  <div className="space-y-1 sm:col-span-2 lg:col-span-3">
                    <span className="block text-xs font-bold text-slate-700">
                      Pilihan Paket Kunjungan *
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setBookingForm((p) => ({ ...p, bookingType: 'single' }))}
                        aria-pressed={bookingForm.bookingType === 'single'}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${bookingForm.bookingType === 'single'
                          ? 'bg-emerald-50/90 border-[#34b086] ring-2 ring-emerald-200/70'
                          : 'bg-white border-slate-300 hover:border-slate-400'
                          }`}
                      >
                        <div className="text-xs sm:text-sm font-extrabold text-slate-800">
                          Sekali Datang (1 Sesi)
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Pemesanan kunjungan tunggal sesuai tanggal &amp; jam pilihan Anda.
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setBookingForm((p) => ({ ...p, bookingType: 'package_6' }))}
                        aria-pressed={bookingForm.bookingType === 'package_6'}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${bookingForm.bookingType === 'package_6'
                          ? 'bg-violet-50/90 border-violet-500 ring-2 ring-violet-200/70'
                          : 'bg-white border-slate-300 hover:border-slate-400'
                          }`}
                      >
                        <div className="text-xs sm:text-sm font-extrabold text-violet-950">
                          Paket 6 Sesi (Program Terjadwal)
                        </div>
                        <div className="text-[11px] text-slate-600 mt-0.5">
                          Sesi 1 dipesan sekarang; jadwal Sesi 2 s.d. 6 ditambahkan khusus oleh
                          Admin Kinetra.
                        </div>
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="cust-book-date"
                      className="block text-xs font-bold text-slate-700"
                    >
                      Tanggal &amp; Jam Rencana *
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        id="cust-book-date"
                        type="date"
                        min={getTodayISO()}
                        required
                        value={bookingForm.bookingDate}
                        onChange={(e) =>
                          setBookingForm((p) => ({ ...p, bookingDate: e.target.value }))
                        }
                        className="w-full px-2.5 py-2.5 min-h-[42px] text-xs sm:text-sm rounded-xl bg-white border border-slate-300"
                      />
                      <select
                        aria-label="Jam kunjungan"
                        value={bookingForm.bookingTime}
                        onChange={(e) =>
                          setBookingForm((p) => ({ ...p, bookingTime: e.target.value }))
                        }
                        className="w-full px-2.5 py-2.5 min-h-[42px] text-xs sm:text-sm rounded-xl bg-white border border-slate-300"
                      >
                        {TIME_SLOTS_24H.map((slot) => (
                          <option key={slot} value={slot}>
                            {slot} WIB
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1 sm:col-span-2 lg:col-span-3">
                    <label
                      htmlFor="cust-book-address"
                      className="block text-xs font-bold text-slate-700"
                    >
                      Alamat Lengkap Kunjungan Rumah *
                    </label>
                    <input
                      id="cust-book-address"
                      type="text"
                      autoComplete="street-address"
                      required
                      maxLength={350}
                      placeholder="Jalan, nomor rumah, RT/RW, kelurahan, kecamatan, kota..."
                      value={bookingForm.patientAddress}
                      onChange={(e) =>
                        setBookingForm((p) => ({ ...p, patientAddress: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 min-h-[42px] text-sm rounded-xl bg-white border border-slate-300"
                    />
                  </div>

                  <div className="space-y-1 sm:col-span-2 lg:col-span-3">
                    <label
                      htmlFor="cust-book-landmark"
                      className="block text-xs font-bold text-slate-700"
                    >
                      Patokan Lokasi (Opsional)
                    </label>
                    <input
                      id="cust-book-landmark"
                      type="text"
                      maxLength={250}
                      placeholder="Contoh: Sebelah Masjid Al-Falah / pagar hitam..."
                      value={bookingForm.patientLandmark}
                      onChange={(e) =>
                        setBookingForm((p) => ({ ...p, patientLandmark: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 min-h-[42px] text-sm rounded-xl bg-white border border-slate-300"
                    />
                  </div>

                  <div className="space-y-1 sm:col-span-2">
                    <label
                      htmlFor="cust-book-complaint"
                      className="block text-xs font-bold text-slate-700"
                    >
                      Keluhan Utama yang Dirasakan *
                    </label>
                    <textarea
                      id="cust-book-complaint"
                      rows={2}
                      required
                      maxLength={500}
                      placeholder="Jelaskan lokasi nyeri, keterbatasan gerak, atau sejak kapan keluhan muncul..."
                      value={bookingForm.chiefComplaint}
                      onChange={(e) =>
                        setBookingForm((p) => ({ ...p, chiefComplaint: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-white border border-slate-300"
                    />
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="cust-book-history"
                      className="block text-xs font-bold text-slate-700"
                    >
                      Riwayat Medis / Alergi
                    </label>
                    <textarea
                      id="cust-book-history"
                      rows={2}
                      maxLength={500}
                      placeholder="Opsional (mis. hipertensi, pascaoperasi, alergi)"
                      value={bookingForm.medicalHistory}
                      onChange={(e) =>
                        setBookingForm((p) => ({ ...p, medicalHistory: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-white border border-slate-300"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowBookingForm(false)}
                    className="px-4 py-2.5 min-h-[42px] rounded-xl bg-white border border-slate-300 text-slate-600 text-xs font-bold cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={savingBooking || bookablePractitioners.length === 0 || !bookingForm.practitionerName}
                    className="px-5 py-2.5 min-h-[42px] rounded-xl bg-[#34b086] hover:bg-[#2a9670] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold cursor-pointer"
                  >
                    {savingBooking ? 'Mengirim Pesanan...' : 'Kirim Pesanan Jadwal'}
                  </button>
                </div>
              </form>
            )}

            {bookings.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 flex-1">
                  <TimeRangeFilterSelect
                    value={bookingTimeRange}
                    onChange={setBookingTimeRange}
                    ariaLabel="Filter rentang waktu jadwal"
                  />
                  <div className="relative flex-1 min-w-[200px] max-w-md">
                    <Search
                      className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={bookingSearch}
                      onChange={(e) => setBookingSearch(e.target.value)}
                      placeholder="Cari layanan, terapis, atau keluhan..."
                      aria-label="Cari jadwal kunjungan"
                      className="w-full pl-9 pr-3.5 py-2 min-h-[40px] text-xs rounded-xl bg-slate-50 border border-slate-200 focus:border-[#34b086]"
                    />
                  </div>
                </div>
                {filteredBookings.length > 0 && (
                  <ExpandToggleButton
                    expanded={bookingExpand.areAllExpanded(filteredBookings.map((b) => b.id))}
                    onClick={() => bookingExpand.toggleAll(filteredBookings.map((b) => b.id))}
                    openLabel="Buka Semua Detail"
                    closeLabel="Tutup Semua Detail"
                  />
                )}
              </div>
            )}

            {loading ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                Memuat daftar jadwal kunjungan Anda...
              </p>
            ) : filteredBookings.length === 0 ? (
              <div className="p-8 rounded-2xl bg-slate-50/80 border border-dashed border-slate-200 text-center space-y-3">
                <CalendarCheck className="w-8 h-8 text-slate-400 mx-auto" aria-hidden="true" />
                <p className="text-sm font-bold text-slate-700">
                  {bookings.length === 0
                    ? 'Belum ada jadwal kunjungan fisioterapi pada akun ini'
                    : 'Tidak ada jadwal yang sesuai filter pencarian'}
                </p>
                {bookings.length === 0 && (
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    Klik tombol <strong>Buat Pesanan Kunjungan</strong> di atas untuk menjadwalkan
                    sesi homecare dengan fisioterapis pilihan Anda.
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {filteredBookings.map((b) => {
                  const meta = BOOKING_STATUS_META[b.status] || BOOKING_STATUS_META.pending;
                  const isPending = b.status === 'pending';
                  const isConfirmingCancel = confirmCancelId === b.id;
                  const isBookingExpanded = bookingExpand.isExpanded(b.id) || isConfirmingCancel;

                  return (
                    <div
                      key={b.id}
                      className="p-5 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${meta.cls}`}
                            >
                              {meta.label}
                            </span>
                            {b.booking_type === 'package_6' ? (
                              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-violet-50 text-violet-800 border border-violet-200">
                                Paket 6 Sesi • Sesi {b.session_number || 1}/6
                              </span>
                            ) : (
                              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                                Sekali Datang
                              </span>
                            )}
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-teal-800">
                              <Clock className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
                              <span>
                                {formatDateID(b.booking_date)} • {b.booking_time} WIB
                              </span>
                            </span>
                          </div>

                          <h3 className="text-base font-extrabold text-slate-800 pt-0.5">
                            {b.service_name}
                          </h3>
                          <p className="text-xs text-slate-600 flex items-center gap-1.5">
                            <Stethoscope className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
                            <span>
                              Fisioterapis: <strong>{b.practitioner_name}</strong>
                            </span>
                          </p>
                          <p className="text-xs text-slate-500 flex items-start gap-1.5">
                            <MapPin
                              className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                            <span>{b.patient_address}</span>
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <ExpandToggleButton
                            expanded={isBookingExpanded}
                            onClick={() => bookingExpand.toggleOne(b.id)}
                          />

                          <a
                            href={buildBookingConfirmWaUrl(b)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-teal-900 text-xs font-bold"
                          >
                            <MessageCircle className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
                            <span>Chat Konfirmasi WhatsApp</span>
                          </a>

                          {isPending && !isConfirmingCancel && (
                            <button
                              type="button"
                              onClick={() => {
                                bookingExpand.expandOne(b.id);
                                setConfirmCancelId(b.id);
                              }}
                              className="px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold cursor-pointer"
                            >
                              Batalkan
                            </button>
                          )}
                        </div>
                      </div>

                      {isBookingExpanded && (
                        <>
                          <div className="p-3 rounded-xl bg-white border border-slate-200/70 text-xs text-slate-600">
                            <strong className="text-slate-800">Keluhan Utama:</strong> {b.chief_complaint}
                          </div>

                          {b.therapist_notes && (
                            <div className="p-3 rounded-xl bg-violet-50/80 border border-violet-200 text-xs text-violet-900">
                              <strong>Catatan Penjadwalan Ulang dari Fisioterapis:</strong>{' '}
                              {b.therapist_notes}
                            </div>
                          )}

                          {isConfirmingCancel && (
                            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <span className="text-xs font-bold text-rose-800">
                                Batalkan jadwal kunjungan tanggal {formatDateID(b.booking_date)} ini?
                              </span>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  disabled={cancellingId === b.id}
                                  onClick={() => handleCancelBooking(b.id)}
                                  className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                                >
                                  {cancellingId === b.id ? 'Membatalkan...' : 'Ya, Batalkan'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmCancelId(null)}
                                  className="px-3.5 py-1.5 rounded-lg bg-white border border-rose-200 text-rose-700 text-xs font-bold cursor-pointer"
                                >
                                  Tidak
                                </button>
                              </div>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div
          role="tabpanel"
          aria-labelledby="customer-tab-progress"
          hidden={activeTab !== 'progress'}
        >
          <div className="space-y-6">
            <div className="bg-white/95 border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-sm space-y-5">
              <div>
                <h2 className="text-xl font-extrabold text-slate-800">
                  Status Program Pemulihan &amp; Panduan Latihan Mandiri
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pantau tahapan pemulihan terkini serta instruksi latihan rumah yang dicatat oleh
                  fisioterapis pegangan Anda.
                </p>
              </div>

              {primaryPatientRecord && currentProgramMeta ? (
                <div className="p-5 rounded-2xl bg-emerald-50/50 border border-emerald-200/80 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-bold border ${currentProgramMeta.cls}`}
                    >
                      {currentProgramMeta.label}
                    </span>
                    <span className="text-xs font-semibold text-teal-800">
                      Layanan: {primaryPatientRecord.service_name}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-slate-800 pt-1">
                    Fisioterapis Penanggung Jawab:{' '}
                    {primaryPatientRecord.practitioner_name || 'Tim Fisioterapis Kinetra'}
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {currentProgramMeta.desc}
                  </p>
                </div>
              ) : (
                <div className="p-6 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center space-y-1.5">
                  <p className="text-sm font-bold text-slate-700">
                    Belum ada program terapi aktif yang tercatat
                  </p>
                  <p className="text-xs text-slate-500">
                    Setelah Anda memesan kunjungan dan sesi dimulai, status program akan otomatis
                    diperbarui oleh fisioterapis Anda di sini.
                  </p>
                </div>
              )}

              <div className="space-y-3 pt-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h3 className="text-sm font-extrabold text-slate-800 flex items-center gap-2">
                    <ClipboardList className="w-4 h-4 text-[#34b086]" aria-hidden="true" />
                    <span>Riwayat Evaluasi Sesi &amp; Program Latihan di Rumah</span>
                  </h3>

                  {medicalRecords.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleToggleSelectAllProgress}
                        className="px-3 py-2 min-h-[38px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                      >
                        {selectedProgressIds.length === medicalRecords.length
                          ? 'Batal Pilih Semua'
                          : 'Pilih Semua Sesi'}
                      </button>

                      {selectedProgressIds.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            handleDownloadProgressPdf(
                              medicalRecords.filter((r) => selectedProgressIds.includes(r.id))
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold shadow-xs cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Download Terpilih ({selectedProgressIds.length} Sesi)</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleDownloadProgressPdf(medicalRecords)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl bg-gradient-to-r from-[#5eb5d7] via-[#43c39b] to-[#34b086] hover:opacity-95 text-white text-xs font-bold shadow-xs cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Download Semua (PDF Batch)</span>
                      </button>
                    </div>
                  )}
                </div>

                {medicalRecords.length > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 flex-1">
                      <TimeRangeFilterSelect
                        value={recordTimeRange}
                        onChange={setRecordTimeRange}
                        ariaLabel="Filter rentang waktu rekam medis"
                      />
                      <div className="relative flex-1 min-w-[200px] max-w-md">
                        <Search
                          className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                          aria-hidden="true"
                        />
                        <input
                          type="search"
                          value={recordSearch}
                          onChange={(e) => setRecordSearch(e.target.value)}
                          placeholder="Cari layanan atau diagnosa rekam medis..."
                          aria-label="Cari rekam medis"
                          className="w-full pl-9 pr-3.5 py-2 min-h-[40px] text-xs rounded-xl bg-slate-50 border border-slate-200 focus:border-[#34b086]"
                        />
                      </div>
                    </div>
                    {filteredMedicalRecords.length > 0 && (
                      <ExpandToggleButton
                        expanded={recordExpand.areAllExpanded(filteredMedicalRecords.map((r) => r.id))}
                        onClick={() => recordExpand.toggleAll(filteredMedicalRecords.map((r) => r.id))}
                        openLabel="Buka Semua Detail"
                        closeLabel="Tutup Semua Detail"
                      />
                    )}
                  </div>
                )}

                {filteredMedicalRecords.length === 0 ? (
                  <p className="text-xs text-slate-500 p-5 rounded-2xl bg-slate-50 border border-slate-200/70">
                    {medicalRecords.length === 0
                      ? 'Catatan evaluasi sesi dan latihan mandiri rumah dari fisioterapis akan muncul di sini setelah sesi kunjungan selesai dilakukan.'
                      : 'Tidak ada dokumen rekam medis yang sesuai filter pencarian.'}
                  </p>
                ) : (
                  <div className="space-y-4">
                    {filteredMedicalRecords.map((rec) => {
                      const isChecked = selectedProgressIds.includes(rec.id);
                      const isPackageRec = isMedicalRecordInPackage(rec, bookings);
                      const therapistInfo = resolveSoapTherapistInfo(rec);
                      const isRecExpanded = recordExpand.isExpanded(rec.id);
                      return (
                        <div
                          key={rec.id}
                          className={`p-5 rounded-2xl border space-y-3.5 transition-colors ${isChecked
                            ? 'bg-emerald-50/40 border-emerald-300'
                            : 'bg-slate-50/80 border-slate-200/80'
                            }`}
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    onChange={() => handleToggleSelectProgress(rec.id)}
                                    aria-label={
                                      isPackageRec
                                        ? `Pilih Sesi Ke-${rec.session_number} untuk batch PDF`
                                        : `Pilih catatan ${formatDateID(rec.session_date)} untuk batch PDF`
                                    }
                                    className="w-4 h-4 accent-[#34b086] rounded cursor-pointer"
                                  />
                                  <span className="sr-only">Pilih untuk batch</span>
                                </label>
                                {isPackageRec && (
                                  <span className="px-2.5 py-0.5 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-[11px] font-extrabold">
                                    Sesi Ke-{rec.session_number}
                                  </span>
                                )}
                                <span className="text-xs font-mono font-bold text-slate-600">
                                  {formatDateID(rec.session_date)}
                                </span>
                              </div>
                              <h4 className="text-sm sm:text-base font-extrabold text-slate-800">
                                {rec.patient_name || customerProfile?.full_name || currentTherapist.fullName}{' '}
                                {rec.service_name && (
                                  <span className="text-xs font-semibold text-pastel-gradient">
                                    • {rec.service_name}
                                  </span>
                                )}
                              </h4>
                              <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-[11px] text-slate-500">
                                <span>
                                  Terapis Pemeriksa: <strong>{therapistInfo.therapistName}</strong>
                                </span>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              <ExpandToggleButton
                                expanded={isRecExpanded}
                                onClick={() => recordExpand.toggleOne(rec.id)}
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  openSafeSoapPrintWindow({
                                    record: rec,
                                    formattedDate: formatDateID(rec.session_date),
                                    therapistName: therapistInfo.therapistName,
                                    strNumber: therapistInfo.strNumber,
                                    showSessionNumber: isPackageRec,
                                  })
                                }
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-xs font-bold cursor-pointer"
                              >
                                <Printer className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
                                <span>Cetak</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDownloadProgressPdf([rec])}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] rounded-xl bg-white hover:bg-emerald-50 border border-slate-300 hover:border-emerald-300 text-teal-800 text-xs font-bold cursor-pointer"
                              >
                                <Download className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
                                <span>
                                  {isPackageRec ? 'Download PDF Sesi Ini' : 'Download PDF'}
                                </span>
                              </button>
                            </div>
                          </div>

                          {isRecExpanded && <SoapClinicalDisplay record={rec} />}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div
          role="tabpanel"
          aria-labelledby="customer-tab-profile"
          hidden={activeTab !== 'profile'}
        >
          <div className="bg-white/95 border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
            <div>
              <h2 className="text-xl font-extrabold text-slate-800">
                Profil &amp; Data Standar Kunjungan Rumah
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Simpan alamat lengkap dan data dasar Anda agar setiap pemesanan jadwal homecare
                otomatis terisi.
              </p>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label htmlFor="prof-fullname" className="block text-xs font-bold text-slate-700">
                    Nama Lengkap *
                  </label>
                  <input
                    id="prof-fullname"
                    type="text"
                    autoComplete="name"
                    required
                    maxLength={120}
                    value={profileForm.fullName}
                    onChange={(e) => setProfileForm((p) => ({ ...p, fullName: e.target.value }))}
                    className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-xl bg-slate-50 border border-slate-300"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="prof-email" className="block text-xs font-bold text-slate-700">
                    Email Akun Terdaftar (Permanen)
                  </label>
                  <input
                    id="prof-email"
                    type="email"
                    disabled
                    value={currentTherapist.email}
                    className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-xl bg-slate-100 border border-slate-200 text-slate-500 cursor-not-allowed"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="prof-whatsapp" className="block text-xs font-bold text-slate-700">
                    Nomor WhatsApp Aktif *
                  </label>
                  <input
                    id="prof-whatsapp"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    required
                    maxLength={20}
                    value={profileForm.whatsapp}
                    onChange={(e) => setProfileForm((p) => ({ ...p, whatsapp: e.target.value }))}
                    className="w-full px-3.5 py-2.5 min-h-[44px] text-sm font-mono rounded-xl bg-slate-50 border border-slate-300"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="prof-birthdate" className="block text-xs font-bold text-slate-700">
                    Tanggal Lahir
                  </label>
                  <input
                    id="prof-birthdate"
                    type="date"
                    value={profileForm.birthDate}
                    onChange={(e) => setProfileForm((p) => ({ ...p, birthDate: e.target.value }))}
                    className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-xl bg-slate-50 border border-slate-300"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label htmlFor="prof-age" className="block text-xs font-bold text-slate-700">
                      Umur
                    </label>
                    <input
                      id="prof-age"
                      type="text"
                      maxLength={30}
                      placeholder="Mis. 35 Tahun"
                      value={profileForm.age}
                      onChange={(e) => setProfileForm((p) => ({ ...p, age: e.target.value }))}
                      className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-xl bg-slate-50 border border-slate-300"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="prof-gender" className="block text-xs font-bold text-slate-700">
                      Jenis Kelamin
                    </label>
                    <select
                      id="prof-gender"
                      value={profileForm.gender}
                      onChange={(e) => setProfileForm((p) => ({ ...p, gender: e.target.value }))}
                      className="w-full px-3 py-2.5 min-h-[44px] text-sm rounded-xl bg-slate-50 border border-slate-300"
                    >
                      <option value="Laki-laki">Laki-laki</option>
                      <option value="Perempuan">Perempuan</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="prof-occupation"
                    className="block text-xs font-bold text-slate-700"
                  >
                    Pekerjaan / Aktivitas Utama
                  </label>
                  <input
                    id="prof-occupation"
                    type="text"
                    maxLength={100}
                    placeholder="Contoh: Karyawan Swasta / Ibu Rumah Tangga / Atlet"
                    value={profileForm.occupation}
                    onChange={(e) => setProfileForm((p) => ({ ...p, occupation: e.target.value }))}
                    className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-xl bg-slate-50 border border-slate-300"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="prof-address" className="block text-xs font-bold text-slate-700">
                    Alamat Rumah Standar (Homecare)
                  </label>
                  <input
                    id="prof-address"
                    type="text"
                    autoComplete="street-address"
                    maxLength={350}
                    placeholder="Alamat lengkap kunjungan rumah Anda..."
                    value={profileForm.address}
                    onChange={(e) => setProfileForm((p) => ({ ...p, address: e.target.value }))}
                    className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-xl bg-slate-50 border border-slate-300"
                  />
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <label htmlFor="prof-landmark" className="block text-xs font-bold text-slate-700">
                    Patokan Lokasi (Opsional)
                  </label>
                  <input
                    id="prof-landmark"
                    type="text"
                    maxLength={250}
                    placeholder="Contoh: Depan Indomaret / dekat gerbang komplek..."
                    value={profileForm.landmark}
                    onChange={(e) => setProfileForm((p) => ({ ...p, landmark: e.target.value }))}
                    className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-xl bg-slate-50 border border-slate-300"
                  />
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <label htmlFor="prof-notes" className="block text-xs font-bold text-slate-700">
                    Catatan Riwayat Medis / Alergi (Opsional)
                  </label>
                  <textarea
                    id="prof-notes"
                    rows={2}
                    maxLength={500}
                    placeholder="Riwayat operasi, diabetes, hipertensi, atau alergi obat/plester bila ada..."
                    value={profileForm.medicalNotes}
                    onChange={(e) =>
                      setProfileForm((p) => ({ ...p, medicalNotes: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-slate-50 border border-slate-300"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-6 py-3 min-h-[46px] rounded-xl bg-[#34b086] hover:bg-[#2a9670] text-white text-xs sm:text-sm font-bold shadow-xs cursor-pointer"
                >
                  {savingProfile ? 'Menyimpan Profil...' : 'Simpan Profil Pelanggan'}
                </button>
              </div>
            </form>
          </div>
        </div>

        <div
          role="tabpanel"
          aria-labelledby="customer-tab-security"
          hidden={activeTab !== 'security'}
        >
          <div className="space-y-6">

            <div className="bg-white/95 border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-sm space-y-5">
              <div className="space-y-1 border-b border-slate-100 pb-4">
                <h2 className="text-xl font-extrabold text-slate-800">
                  Lupa Password / Atur Ulang Kata Sandi Akun
                </h2>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Masukkan kata sandi baru untuk akun Anda tanpa perlu memasukkan kata sandi lama.
                </p>
              </div>

              {passwordResetSuccess && (
                <div
                  role="status"
                  className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-start gap-2.5"
                >
                  <CheckCircle2
                    className="w-4 h-4 text-[#34b086] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{passwordResetSuccess}</span>
                </div>
              )}

              <form onSubmit={handleLoggedInForgotPasswordSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label
                      htmlFor="forgot-new-password"
                      className="block text-xs font-bold text-slate-700"
                    >
                      Kata Sandi Baru (Min. 8 Karakter) *
                    </label>
                    <div className="relative">
                      <input
                        ref={forgotNewPwInputRef}
                        id="forgot-new-password"
                        name="new-password"
                        type={showNewPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        minLength={8}
                        required
                        placeholder="Min. 8 karakter, huruf besar/kecil, angka, simbol"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="w-full pl-3.5 pr-10 py-2.5 min-h-[44px] text-sm rounded-xl bg-slate-50 border border-slate-300"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword((v) => !v)}
                        aria-label={
                          showNewPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'
                        }
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                      >
                        {showNewPassword ? (
                          <EyeOff className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <Eye className="w-4 h-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="forgot-confirm-password"
                      className="block text-xs font-bold text-slate-700"
                    >
                      Ulangi Kata Sandi Baru *
                    </label>
                    <input
                      id="forgot-confirm-password"
                      type={showNewPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      minLength={8}
                      required
                      placeholder="Konfirmasi sandi baru..."
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-xl bg-slate-50 border border-slate-300"
                    />
                  </div>
                </div>

                <PasswordStrengthChecklist
                  password={newPassword}
                  email={currentTherapist.email}
                  fullName={customerProfile?.full_name || currentTherapist.fullName}
                />

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={resettingPassword}
                    className="px-6 py-2.5 min-h-[44px] rounded-xl bg-[#34b086] hover:bg-[#2a9670] text-white text-xs sm:text-sm font-bold cursor-pointer"
                  >
                    {resettingPassword ? 'Menyimpan Kata Sandi Baru...' : 'Simpan Password Baru'}
                  </button>
                </div>
              </form>
            </div>

            <AuthenticatorMfaCard
              accountEmail={currentTherapist.email}
              onNotify={(msg) => {
                refreshMfaStatus();
                if (onNotify) onNotify(msg);
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
