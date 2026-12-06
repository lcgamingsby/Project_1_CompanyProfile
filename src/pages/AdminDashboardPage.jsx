import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  CalendarCheck,
  Check,
  ClipboardList,
  Clock,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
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
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { SERVICES } from '../data/siteData';
import { MotionCard, ScrollStaggerGroup } from '../components/WordReveal';
import { AuthenticatorMfaCard } from '../components/AuthenticatorMfaCard';
import { NotificationSoundToggle } from '../components/ToastViewport';
import { TherapistCvEditor } from '../components/TherapistCvEditor';
import { subscribeRealtimeRowEvent } from '../lib/globalRealtimeHub';
import { isMedicalRecordInPackage, openSafeSoapPrintWindow } from '../lib/securityUtils';
import { downloadCustomerProgressPdf } from '../lib/progressPdfGenerator';
import {
  changeCurrentAccountPassword,
  getPortalPathForRole,
  logoutTherapist,
} from '../lib/therapistAuth';
import {
  DEFAULT_AVAILABILITY,
  buildInitialCvFormState,
  createManualBooking,
  deleteBookingRecord,
  deletePatientRecord,
  formatPracticeScheduleSummary,
  saveMedicalRecordSoap,
  savePatientRecord,
  saveTherapistAvailability,
  saveTherapistCv,
} from '../lib/therapistPortalApi';
import {
  adminAddPackageNextSession,
  adminChangeTherapistPassword,
  adminDeleteSoapById,
  adminRescheduleBooking,
  adminResetTherapistMfa,
  adminToggleTherapistVerification,
  adminUpdateBookingAssignmentOrStatus,
  adminUpdatePatientAssignmentOrStatus,
  adminUpdateTherapistAccount,
  fetchAdminGlobalBundle,
} from '../lib/adminPortalApi';

const ADMIN_TABS = [
  { id: 'therapists', label: 'Daftar Mitra Terapis', icon: Stethoscope },
  { id: 'cv_schedule', label: 'CV & Jam Praktik Terapis', icon: FileText },
  { id: 'bookings', label: 'Semua Jadwal Booking', icon: CalendarCheck },
  { id: 'patients', label: 'Semua Direktori Pasien', icon: Users },
  { id: 'soap', label: 'Semua Rekam Medis SOAP', icon: ClipboardList },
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
  '22:00',
];

const BOOKING_STATUS_META = {
  pending: { label: 'Menunggu Konfirmasi', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  confirmed: { label: 'Dikonfirmasi', cls: 'bg-sky-50 text-sky-800 border-sky-200' },
  completed: { label: 'Selesai', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  rescheduled: { label: 'Reschedule', cls: 'bg-violet-50 text-violet-800 border-violet-200' },
  cancelled: { label: 'Dibatalkan', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
};

const PATIENT_STATUS_META = {
  waiting_first_visit: {
    label: 'Menunggu Sesi Perdana',
    cls: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  active: {
    label: 'Aktif Menjalani Program',
    cls: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  home_program: {
    label: 'Evaluasi & Latihan Mandiri',
    cls: 'bg-sky-50 text-sky-800 border-sky-200',
  },
  completed: {
    label: 'Selesai / Pulih Optimal',
    cls: 'bg-teal-50 text-teal-800 border-teal-200',
  },
  inactive: {
    label: 'Nonaktif / Ditunda',
    cls: 'bg-slate-100 text-slate-600 border-slate-300',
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

function buildMapsUrl(address) {
  if (!address || address === '-') return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
}

function buildWhatsappUrl(rawPhone) {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits) return null;
  const normalized = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
  return `https://wa.me/${normalized}`;
}

function printAdminSoapWindow(record, therapistName, strNumber, showSessionNumber = false) {
  openSafeSoapPrintWindow({
    record,
    formattedDate: formatDateID(record.session_date),
    therapistName,
    strNumber,
    showSessionNumber,
  });
}

export function AdminDashboardPage({
  currentTherapist,
  onLogoutSuccess,
  onNotify,
  onPublicTherapistsChanged,
}) {
  const navigate = useNavigate();
  const tabRefs = useRef({});

  const [activeTab, setActiveTab] = useState('therapists');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [schemaNeedsMigration, setSchemaNeedsMigration] = useState(false);
  const [actionError, setActionErrorState] = useState('');

  const setActionError = useCallback(
    (msg) => {
      setActionErrorState(msg);
      if (msg && onNotify) {
        onNotify({
          type: 'error',
          title: 'Periksa Pengisian / Proses Admin',
          message: msg,
        });
      }
    },
    [onNotify]
  );

  const [therapists, setTherapists] = useState([]);
  const [cvs, setCvs] = useState([]);
  const [availabilities, setAvailabilities] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [patients, setPatients] = useState([]);
  const [medicalRecords, setMedicalRecords] = useState([]);
  const [mfaByUserId, setMfaByUserId] = useState({});

  const [scopeTherapistId, setScopeTherapistId] = useState('all');

  const [showPasswordPanel, setShowPasswordPanel] = useState(false);
  const [showAdminMfaPanel, setShowAdminMfaPanel] = useState(false);
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [savingAdminPassword, setSavingAdminPassword] = useState(false);

  const [editingTherapistId, setEditingTherapistId] = useState(null);
  const [savingTherapistAccount, setSavingTherapistAccount] = useState(false);
  const [passwordResetTherapistId, setPasswordResetTherapistId] = useState(null);
  const [therapistNewPassword, setTherapistNewPassword] = useState('');
  const [therapistConfirmPassword, setTherapistConfirmPassword] = useState('');
  const [showTherapistNewPassword, setShowTherapistNewPassword] = useState(false);
  const [savingTherapistPassword, setSavingTherapistPassword] = useState(false);
  const [confirmResetMfaTherapistId, setConfirmResetMfaTherapistId] = useState(null);
  const [resettingTherapistMfa, setResettingTherapistMfa] = useState(false);
  const [therapistEditForm, setTherapistEditForm] = useState({
    fullName: '',
    whatsapp: '',
    strNumber: '',
    strValidUntil: 'Seumur Hidup',
    specialty: '',
    isVerified: false,
  });

  const [managedTherapistId, setManagedTherapistId] = useState('');
  const [managedCvForm, setManagedCvForm] = useState(() => buildInitialCvFormState(null, null));
  const [managedAvailForm, setManagedAvailForm] = useState({
    availabilityStatus: DEFAULT_AVAILABILITY.availability_status,
    activeDays: DEFAULT_AVAILABILITY.active_days,
    startTime: '08:00',
    endTime: '20:00',
    maxDailyVisits: 5,
    coverageArea: 'Surabaya (Homecare)',
    notes: '',
  });
  const [savingManagedCv, setSavingManagedCv] = useState(false);
  const [savingManagedAvail, setSavingManagedAvail] = useState(false);

  const [bookingStatusFilter, setBookingStatusFilter] = useState('all');
  const [bookingSearch, setBookingSearch] = useState('');
  const [showBookingForm, setShowBookingForm] = useState(false);
  const [savingBooking, setSavingBooking] = useState(false);
  const [confirmDeleteBookingId, setConfirmDeleteBookingId] = useState(null);
  const [reschedulingBookingId, setReschedulingBookingId] = useState(null);
  const [savingReschedule, setSavingReschedule] = useState(false);
  const [rescheduleForm, setRescheduleForm] = useState({
    bookingDate: getTodayISO(),
    bookingTime: '09:00',
    therapistNotes: '',
  });
  const [addingPackageForBookingId, setAddingPackageForBookingId] = useState(null);
  const [savingPackageSession, setSavingPackageSession] = useState(false);
  const [packageSessionForm, setPackageSessionForm] = useState({
    sessionNumber: 2,
    bookingDate: getTodayISO(),
    bookingTime: '09:00',
    therapistNotes: '',
  });
  const [bookingForm, setBookingForm] = useState({
    assignedTherapistId: '',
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
    assignedTherapistId: '',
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
  const [selectedSoapIds, setSelectedSoapIds] = useState([]);
  const [showSoapForm, setShowSoapForm] = useState(false);
  const [editingSoapId, setEditingSoapId] = useState(null);
  const [savingSoap, setSavingSoap] = useState(false);
  const [confirmDeleteSoapId, setConfirmDeleteSoapId] = useState(null);
  const [soapForm, setSoapForm] = useState({
    therapistId: '',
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

  const populatedManagedIdRef = useRef('');

  const loadGlobalData = useCallback(
    async (silent = false, backgroundAuto = false) => {
      if (silent && !backgroundAuto) setRefreshing(true);
      else if (!silent) setLoading(true);
      try {
        const bundle = await fetchAdminGlobalBundle();
        setSchemaNeedsMigration(bundle.schemaNeedsMigration);
        setTherapists(bundle.therapists);
        setCvs(bundle.cvs);
        setAvailabilities(bundle.availabilities);
        setBookings(bundle.bookings);
        setPatients(bundle.patients);
        setMedicalRecords(bundle.medicalRecords);
        setMfaByUserId(bundle.mfaByUserId || {});
      } catch (err) {
        if (!backgroundAuto) {
          setActionError(err.message || 'Gagal memuat data global admin dari Supabase.');
        }
      } finally {
        if (!silent) setLoading(false);
        if (!backgroundAuto) setRefreshing(false);
      }
    },
    [setActionError]
  );

  useEffect(() => {
    if (!currentTherapist) {
      navigate('/login', { replace: true });
      return undefined;
    }
    if (currentTherapist.accountRole !== 'admin') {
      navigate(getPortalPathForRole(currentTherapist.accountRole), { replace: true });
      return undefined;
    }

    if (currentTherapist.jwtExpiresAt) {
      const ms = currentTherapist.jwtExpiresAt - Date.now();
      if (ms <= 0) {
        logoutTherapist().then(() => {
          if (onLogoutSuccess) onLogoutSuccess();
          navigate('/login', { replace: true });
        });
        return undefined;
      }
      const timer = setTimeout(async () => {
        await logoutTherapist();
        if (onLogoutSuccess) onLogoutSuccess();
        if (onNotify) onNotify('Sesi JWT Admin telah berakhir otomatis demi keamanan.');
        navigate('/login', { replace: true });
      }, ms);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [currentTherapist, navigate, onLogoutSuccess, onNotify]);

  useEffect(() => {
    if (!currentTherapist || currentTherapist.accountRole !== 'admin') return undefined;
    loadGlobalData(false, false);

    const sortBookingsAsc = (list) =>
      [...list].sort((a, b) => {
        const dCmp = String(a.booking_date || '').localeCompare(String(b.booking_date || ''));
        if (dCmp !== 0) return dCmp;
        return String(a.booking_time || '').localeCompare(String(b.booking_time || ''));
      });

    const unsub = subscribeRealtimeRowEvent(({ table, eventType, new: row, old: oldRow }) => {
      if (table === 'bookings') {
        if ((eventType === 'INSERT' || eventType === 'UPDATE') && row?.id) {
          setBookings((prev) => {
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
          setPatients((prev) => {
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
          setMedicalRecords((prev) => {
            const exists = prev.some((r) => r.id === row.id);
            return exists
              ? prev.map((r) => (r.id === row.id ? { ...r, ...row } : r))
              : [row, ...prev];
          });
        } else if (eventType === 'DELETE' && oldRow?.id) {
          setMedicalRecords((prev) => prev.filter((r) => r.id !== oldRow.id));
        }
      } else if (table === 'therapist_profiles') {
        if ((eventType === 'INSERT' || eventType === 'UPDATE') && row?.id) {
          if (row.account_role === 'therapist') {
            setTherapists((prev) => {
              const exists = prev.some((t) => t.id === row.id);
              return exists
                ? prev.map((t) => (t.id === row.id ? { ...t, ...row } : t))
                : [...prev, row];
            });
          }
        } else if (eventType === 'DELETE' && oldRow?.id) {
          setTherapists((prev) => prev.filter((t) => t.id !== oldRow.id));
        }
      } else if (table === 'therapist_cvs') {
        if ((eventType === 'INSERT' || eventType === 'UPDATE') && row?.therapist_id) {
          setCvs((prev) => {
            const exists = prev.some((c) => c.therapist_id === row.therapist_id);
            return exists
              ? prev.map((c) => (c.therapist_id === row.therapist_id ? { ...c, ...row } : c))
              : [...prev, row];
          });
        } else if (eventType === 'DELETE' && oldRow?.therapist_id) {
          setCvs((prev) => prev.filter((c) => c.therapist_id !== oldRow.therapist_id));
        }
      } else if (table === 'therapist_availability') {
        if ((eventType === 'INSERT' || eventType === 'UPDATE') && row?.therapist_id) {
          setAvailabilities((prev) => {
            const exists = prev.some((a) => a.therapist_id === row.therapist_id);
            return exists
              ? prev.map((a) => (a.therapist_id === row.therapist_id ? { ...a, ...row } : a))
              : [...prev, row];
          });
        } else if (eventType === 'DELETE' && oldRow?.therapist_id) {
          setAvailabilities((prev) => prev.filter((a) => a.therapist_id !== oldRow.therapist_id));
        }
      }
    });

    return () => unsub();
  }, [currentTherapist?.id, currentTherapist?.accountRole, loadGlobalData]);

  useEffect(() => {
    if (therapists.length === 0) return;
    if (!managedTherapistId || !therapists.some((t) => t.id === managedTherapistId)) {
      setManagedTherapistId(therapists[0].id);
    }
  }, [therapists, managedTherapistId]);

  useEffect(() => {
    if (!managedTherapistId) return;
    if (populatedManagedIdRef.current === managedTherapistId) return;
    const prof = therapists.find((t) => t.id === managedTherapistId) || null;
    if (!prof) return;
    populatedManagedIdRef.current = managedTherapistId;

    const existingCv = cvs.find((c) => c.therapist_id === managedTherapistId) || null;
    const existingAvail = availabilities.find((a) => a.therapist_id === managedTherapistId) || null;

    setManagedCvForm(buildInitialCvFormState(prof, existingCv));
    setManagedAvailForm({
      availabilityStatus: existingAvail?.availability_status || 'available',
      activeDays: Array.isArray(existingAvail?.active_days)
        ? existingAvail.active_days
        : DEFAULT_AVAILABILITY.active_days,
      startTime: existingAvail?.start_time || '08:00',
      endTime: existingAvail?.end_time || '20:00',
      maxDailyVisits: existingAvail?.max_daily_visits ?? 5,
      coverageArea: existingAvail?.coverage_area || 'Surabaya (Homecare)',
      notes: existingAvail?.notes || '',
    });
  }, [managedTherapistId, therapists, cvs, availabilities]);

  const therapistMap = useMemo(() => {
    const map = new Map();
    therapists.forEach((t) => map.set(t.id, t));
    return map;
  }, [therapists]);

  const cvMap = useMemo(() => {
    const map = new Map();
    cvs.forEach((c) => map.set(c.therapist_id, c));
    return map;
  }, [cvs]);

  const availMap = useMemo(() => {
    const map = new Map();
    availabilities.forEach((a) => map.set(a.therapist_id, a));
    return map;
  }, [availabilities]);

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
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % ADMIN_TABS.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + ADMIN_TABS.length) % ADMIN_TABS.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = ADMIN_TABS.length - 1;
    if (nextIdx !== null) {
      e.preventDefault();
      selectTab(ADMIN_TABS[nextIdx].id, true);
    }
  };

  const packageGroupStats = useMemo(() => {
    const map = new Map();
    bookings.forEach((b) => {
      if (b.booking_type !== 'package_6') return;
      const gid = b.package_group_id || b.id;
      if (!map.has(gid)) {
        map.set(gid, { sessions: new Set(), maxSession: 0 });
      }
      const entry = map.get(gid);
      const num = Number(b.session_number || 1);
      entry.sessions.add(num);
      if (num > entry.maxSession) entry.maxSession = num;
    });
    return map;
  }, [bookings]);

  const scopedBookings = useMemo(() => {
    const q = bookingSearch.trim().toLowerCase();
    return bookings.filter((b) => {
      if (scopeTherapistId !== 'all') {
        if (scopeTherapistId === 'unassigned') {
          if (b.therapist_id) return false;
        } else if (b.therapist_id !== scopeTherapistId) {
          return false;
        }
      }
      if (bookingStatusFilter !== 'all' && b.status !== bookingStatusFilter) return false;
      if (!q) return true;
      return (
        String(b.patient_name || '').toLowerCase().includes(q) ||
        String(b.service_name || '').toLowerCase().includes(q) ||
        String(b.practitioner_name || '').toLowerCase().includes(q) ||
        String(b.patient_address || '').toLowerCase().includes(q)
      );
    });
  }, [bookings, scopeTherapistId, bookingStatusFilter, bookingSearch]);

  const scopedPatients = useMemo(() => {
    const q = patientSearch.trim().toLowerCase();
    return patients.filter((p) => {
      if (scopeTherapistId !== 'all') {
        if (scopeTherapistId === 'unassigned') {
          if (p.therapist_id) return false;
        } else if (p.therapist_id !== scopeTherapistId) {
          return false;
        }
      }
      if (patientStatusFilter !== 'all' && p.status !== patientStatusFilter) return false;
      if (!q) return true;
      return (
        String(p.full_name || '').toLowerCase().includes(q) ||
        String(p.chief_complaint || '').toLowerCase().includes(q) ||
        String(p.address || '').toLowerCase().includes(q)
      );
    });
  }, [patients, scopeTherapistId, patientStatusFilter, patientSearch]);

  const scopedSoapRecords = useMemo(() => {
    const q = soapSearch.trim().toLowerCase();
    return medicalRecords.filter((r) => {
      if (scopeTherapistId !== 'all' && scopeTherapistId !== 'unassigned') {
        if (r.therapist_id !== scopeTherapistId) return false;
      }
      if (!q) return true;
      return (
        String(r.patient_name || '').toLowerCase().includes(q) ||
        String(r.service_name || '').toLowerCase().includes(q) ||
        String(r.soap_assessment || '').toLowerCase().includes(q)
      );
    });
  }, [medicalRecords, scopeTherapistId, soapSearch]);

  if (!currentTherapist || currentTherapist.accountRole !== 'admin') {
    return null;
  }

  const handleLogout = async () => {
    await logoutTherapist();
    if (onLogoutSuccess) onLogoutSuccess();
    if (onNotify) onNotify('Anda telah keluar dari Panel Administrator.');
    navigate('/login');
  };

  const handleAdminPasswordChange = async (e) => {
    e.preventDefault();
    if (savingAdminPassword) return;
    setSavingAdminPassword(true);
    setActionError('');
    try {
      await changeCurrentAccountPassword(currentTherapist.email, newAdminPassword);
      setNewAdminPassword('');
      setShowPasswordPanel(false);
      if (onNotify) onNotify('Kata sandi akun Administrator berhasil diperbarui!');
    } catch (err) {
      setActionError(err.message);
    } finally {
      setSavingAdminPassword(false);
    }
  };

  const handleToggleVerify = async (therapist) => {
    setActionError('');
    try {
      const updated = await adminToggleTherapistVerification(therapist.id, !therapist.is_verified);
      setTherapists((prev) => prev.map((t) => (t.id === therapist.id ? updated : t)));
      if (onNotify) {
        onNotify(
          updated.is_verified
            ? `STR ${updated.full_name} telah diverifikasi!`
            : `Status verifikasi STR ${updated.full_name} dinonaktifkan.`
        );
      }
    } catch (err) {
      setActionError(err.message);
    }
  };

  const startEditTherapistAccount = (therapist) => {
    setEditingTherapistId(therapist.id);
    setTherapistEditForm({
      fullName: therapist.full_name || '',
      whatsapp: therapist.whatsapp || '',
      strNumber: therapist.str_number || '',
      strValidUntil: therapist.str_valid_until || 'Seumur Hidup',
      specialty: therapist.specialty || '',
      isVerified: Boolean(therapist.is_verified),
    });
  };

  const handleSaveTherapistAccount = async (e) => {
    e.preventDefault();
    if (!editingTherapistId || savingTherapistAccount) return;
    setSavingTherapistAccount(true);
    setActionError('');
    try {
      const updated = await adminUpdateTherapistAccount(editingTherapistId, therapistEditForm);
      setTherapists((prev) => prev.map((t) => (t.id === editingTherapistId ? updated : t)));
      setEditingTherapistId(null);
      if (onPublicTherapistsChanged) onPublicTherapistsChanged();
      if (onNotify) onNotify(`Profil akun ${updated.full_name} berhasil diperbarui.`);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setSavingTherapistAccount(false);
    }
  };

  const toggleTherapistPasswordResetPanel = (therapist) => {
    setActionError('');
    if (passwordResetTherapistId === therapist.id) {
      setPasswordResetTherapistId(null);
      setTherapistNewPassword('');
      setTherapistConfirmPassword('');
      setShowTherapistNewPassword(false);
      return;
    }
    setPasswordResetTherapistId(therapist.id);
    setTherapistNewPassword('');
    setTherapistConfirmPassword('');
    setShowTherapistNewPassword(false);
  };

  const handleAdminResetTherapistPassword = async (e, therapist) => {
    e.preventDefault();
    if (savingTherapistPassword) return;
    if (therapistNewPassword.length < 6) {
      setActionError('Kata sandi baru terapis minimal 6 karakter.');
      return;
    }
    if (therapistNewPassword !== therapistConfirmPassword) {
      setActionError('Konfirmasi kata sandi baru tidak cocok.');
      return;
    }

    setSavingTherapistPassword(true);
    setActionError('');
    try {
      await adminChangeTherapistPassword(therapist.id, therapist.email, therapistNewPassword);
      setPasswordResetTherapistId(null);
      setTherapistNewPassword('');
      setTherapistConfirmPassword('');
      setShowTherapistNewPassword(false);
      if (onNotify) {
        onNotify(`Kata sandi akun ${therapist.full_name} berhasil diperbarui oleh Admin!`);
      }
    } catch (err) {
      setActionError(err.message);
    } finally {
      setSavingTherapistPassword(false);
    }
  };

  const handleAdminResetTherapistMfa = async (therapist) => {
    if (resettingTherapistMfa) return;
    setResettingTherapistMfa(true);
    setActionError('');
    try {
      await adminResetTherapistMfa(therapist.id);
      setMfaByUserId((prev) => ({ ...prev, [therapist.id]: false }));
      setConfirmResetMfaTherapistId(null);
      if (onNotify) {
        onNotify(
          `Verifikasi Dua Langkah (2FA) untuk ${therapist.full_name} telah direset oleh Admin.`
        );
      }
    } catch (err) {
      setActionError(err.message);
    } finally {
      setResettingTherapistMfa(false);
    }
  };

  const handleSaveManagedAvail = async (e) => {
    e.preventDefault();
    if (!managedTherapistId || savingManagedAvail) return;
    setSavingManagedAvail(true);
    setActionError('');
    try {
      const targetProf = therapistMap.get(managedTherapistId);
      const saved = await saveTherapistAvailability(
        managedTherapistId,
        managedAvailForm,
        targetProf?.full_name || ''
      );
      setAvailabilities((prev) => {
        const exists = prev.some((a) => a.therapist_id === managedTherapistId);
        return exists
          ? prev.map((a) => (a.therapist_id === managedTherapistId ? saved : a))
          : [...prev, saved];
      });
      if (onPublicTherapistsChanged) onPublicTherapistsChanged();
      if (onNotify) onNotify(`Jam praktik ${targetProf?.full_name || 'terapis'} berhasil disimpan!`);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setSavingManagedAvail(false);
    }
  };

  const handleSaveManagedCv = async (e) => {
    e.preventDefault();
    if (!managedTherapistId || savingManagedCv) return;
    setSavingManagedCv(true);
    setActionError('');
    try {
      const savedCv = await saveTherapistCv(managedTherapistId, managedCvForm);
      setCvs((prev) => {
        const exists = prev.some((c) => c.therapist_id === managedTherapistId);
        return exists
          ? prev.map((c) => (c.therapist_id === managedTherapistId ? savedCv : c))
          : [...prev, savedCv];
      });
      loadGlobalData(true);
      if (onPublicTherapistsChanged) onPublicTherapistsChanged();
      if (onNotify) onNotify(`CV Publik ${savedCv.display_name} berhasil disimpan oleh Admin!`);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setSavingManagedCv(false);
    }
  };

  const handleAdminCreateBooking = async (e) => {
    e.preventDefault();
    if (savingBooking) return;
    const chosenId = bookingForm.assignedTherapistId || therapists[0]?.id;
    if (!chosenId) {
      setActionError('Belum ada akun mitra terapis terdaftar untuk ditugaskan.');
      return;
    }
    const chosenTherapist = therapistMap.get(chosenId);
    setSavingBooking(true);
    setActionError('');
    try {
      const created = await createManualBooking(
        chosenId,
        chosenTherapist?.full_name || 'Fisioterapis Kinetra',
        bookingForm
      );
      setBookings((prev) => [...prev, created]);
      setShowBookingForm(false);
      loadGlobalData(true);
      if (onNotify) onNotify('Jadwal kunjungan baru berhasil ditambahkan oleh Admin.');
    } catch (err) {
      setActionError(err.message);
    } finally {
      setSavingBooking(false);
    }
  };

  const openAdminReschedulePanel = (booking) => {
    setActionError('');
    setReschedulingBookingId(booking.id);
    setRescheduleForm({
      bookingDate: booking.booking_date || getTodayISO(),
      bookingTime: booking.booking_time || '09:00',
      therapistNotes: booking.therapist_notes || '',
    });
  };

  const handleAdminSaveReschedule = async (e, bookingId) => {
    e.preventDefault();
    if (savingReschedule) return;
    setSavingReschedule(true);
    setActionError('');
    try {
      const updated = await adminRescheduleBooking(bookingId, rescheduleForm);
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

  const openAdminPackageSessionPanel = (booking, nextSession) => {
    setActionError('');
    setReschedulingBookingId(null);
    setAddingPackageForBookingId(booking.id);
    setPackageSessionForm({
      sessionNumber: nextSession,
      bookingDate: booking.booking_date || getTodayISO(),
      bookingTime: booking.booking_time || '09:00',
      therapistNotes: '',
    });
  };

  const handleAdminSavePackageSession = async (e, parentBooking) => {
    e.preventDefault();
    if (savingPackageSession) return;
    setSavingPackageSession(true);
    setActionError('');
    try {
      const created = await adminAddPackageNextSession(parentBooking, packageSessionForm);
      setBookings((prev) => [...prev, created]);
      setAddingPackageForBookingId(null);
      if (onNotify) {
        onNotify(
          `Jadwal Paket Sesi ke-${created.session_number}/6 berhasil ditambahkan (${formatDateID(
            created.booking_date
          )} • ${created.booking_time} WIB)!`
        );
      }
    } catch (err) {
      setActionError(err.message);
    } finally {
      setSavingPackageSession(false);
    }
  };

  const handleAdminBookingUpdate = async (bookingId, updates) => {
    setActionError('');
    try {
      const updated = await adminUpdateBookingAssignmentOrStatus(bookingId, updates);
      setBookings((prev) => prev.map((b) => (b.id === bookingId ? updated : b)));
      if (reschedulingBookingId === bookingId && updates.status && updates.status !== 'rescheduled') {
        setReschedulingBookingId(null);
      }
      if (onNotify) onNotify('Data jadwal kunjungan berhasil diperbarui.');
    } catch (err) {
      setActionError(err.message);
    }
  };

  const handleAdminDeleteBooking = async (bookingId) => {
    setActionError('');
    try {
      await deleteBookingRecord(bookingId);
      setBookings((prev) => prev.filter((b) => b.id !== bookingId));
      setConfirmDeleteBookingId(null);
      if (onNotify) onNotify('Jadwal kunjungan telah dihapus.');
    } catch (err) {
      setActionError(err.message);
    }
  };

  const handleAdminPatientQuickUpdate = async (patientId, updates) => {
    setActionError('');
    try {
      const updated = await adminUpdatePatientAssignmentOrStatus(patientId, updates);
      setPatients((prev) => prev.map((p) => (p.id === patientId ? updated : p)));
      if (onNotify) onNotify('Status / penugasan pasien berhasil diperbarui.');
    } catch (err) {
      setActionError(err.message);
    }
  };

  const handleAdminSavePatient = async (e) => {
    e.preventDefault();
    if (savingPatient) return;
    const targetId = patientForm.assignedTherapistId || therapists[0]?.id || null;
    if (!targetId) {
      setActionError('Pilih terapis penanggung jawab terlebih dahulu.');
      return;
    }
    setSavingPatient(true);
    setActionError('');
    try {
      const saved = await savePatientRecord(targetId, patientForm, editingPatientId);
      setPatients((prev) =>
        editingPatientId ? prev.map((p) => (p.id === editingPatientId ? saved : p)) : [saved, ...prev]
      );
      setShowPatientForm(false);
      setEditingPatientId(null);
      if (onNotify) onNotify('Data pasien berhasil disimpan oleh Admin.');
    } catch (err) {
      setActionError(err.message);
    } finally {
      setSavingPatient(false);
    }
  };

  const handleAdminDeletePatient = async (patientId) => {
    setActionError('');
    try {
      await deletePatientRecord(null, patientId);
      setPatients((prev) => prev.filter((p) => p.id !== patientId));
      setConfirmDeletePatientId(null);
      if (onNotify) onNotify('Data pasien telah dihapus.');
    } catch (err) {
      setActionError(err.message);
    }
  };

  const handleAdminSaveSoap = async (e) => {
    e.preventDefault();
    if (savingSoap) return;
    const targetTherapistId = soapForm.therapistId || therapists[0]?.id;
    if (!targetTherapistId) {
      setActionError('Pilih terapis penulis rekam medis terlebih dahulu.');
      return;
    }
    setSavingSoap(true);
    setActionError('');
    try {
      const saved = await saveMedicalRecordSoap(targetTherapistId, soapForm, editingSoapId);
      setMedicalRecords((prev) =>
        editingSoapId ? prev.map((r) => (r.id === editingSoapId ? saved : r)) : [saved, ...prev]
      );
      setShowSoapForm(false);
      setEditingSoapId(null);
      if (onNotify) onNotify('Dokumen rekam medis SOAP berhasil disimpan oleh Admin.');
    } catch (err) {
      setActionError(err.message);
    } finally {
      setSavingSoap(false);
    }
  };

  const handleAdminDeleteSoap = async (recordId) => {
    setActionError('');
    try {
      await adminDeleteSoapById(recordId);
      setMedicalRecords((prev) => prev.filter((r) => r.id !== recordId));
      setSelectedSoapIds((prev) => prev.filter((id) => id !== recordId));
      setConfirmDeleteSoapId(null);
      if (onNotify) onNotify('Dokumen SOAP telah dihapus.');
    } catch (err) {
      setActionError(err.message);
    }
  };

  const handleToggleSelectSoap = (recordId) => {
    setSelectedSoapIds((prev) =>
      prev.includes(recordId) ? prev.filter((id) => id !== recordId) : [...prev, recordId]
    );
  };

  const handleToggleSelectAllSoap = () => {
    const visibleIds = scopedSoapRecords.map((r) => r.id);
    const allVisibleSelected =
      visibleIds.length > 0 && visibleIds.every((id) => selectedSoapIds.includes(id));
    if (allVisibleSelected) {
      setSelectedSoapIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedSoapIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const handleDownloadAdminSoapPdf = async (targetRecords) => {
    setActionError('');
    try {
      const enriched = (targetRecords || []).map((rec) => {
        const author = therapistMap.get(rec.therapist_id);
        return {
          ...rec,
          _isPackage: isMedicalRecordInPackage(rec, bookings),
          _therapistName: author?.full_name || 'Mitra Fisioterapis',
          _strNumber: author?.str_number || '',
        };
      });
      const first = enriched[0];
      const uniquePatientNames = new Set(
        enriched.map((r) => String(r.patient_name || '').trim()).filter(Boolean)
      );
      const batchPatientLabel =
        uniquePatientNames.size === 1
          ? Array.from(uniquePatientNames)[0]
          : `Arsip-${enriched.length}-Pasien`;
      const fileName = await downloadCustomerProgressPdf({
        records: enriched,
        patientName: first && enriched.length === 1 ? first.patient_name || 'Pasien Kinetra' : batchPatientLabel,
        serviceName: first?.service_name || 'Fisioterapi Homecare',
        therapistName: first?._therapistName || 'Tim Fisioterapis Kinetra',
        strNumber: first?._strNumber || '',
      });
      if (onNotify) onNotify(`File PDF berhasil diunduh: ${fileName}`);
    } catch (err) {
      setActionError(err.message || 'Gagal mengunduh PDF SOAP.');
    }
  };

  const publishedCvCount = cvs.filter((c) => c.is_published).length;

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
                    <ShieldCheck className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
                    <span>Panel Kontrol Administrator Utama</span>
                  </span>
                </div>

                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-800 leading-tight">
                  {currentTherapist.fullName}
                </h1>
                <p className="text-xs text-slate-500">
                  Akses penuh pengelolaan seluruh mitra fisioterapis, CV publik, jam praktik,
                  jadwal kunjungan, pasien, dan rekam medis SOAP ({currentTherapist.email}).
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setShowAdminMfaPanel((p) => !p);
                    setShowPasswordPanel(false);
                  }}
                  className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border text-xs font-bold cursor-pointer ${
                    showAdminMfaPanel
                      ? 'border-emerald-300 bg-emerald-50 text-teal-900'
                      : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <Smartphone className="w-4 h-4 text-[#34b086]" aria-hidden="true" />
                  <span>2FA Authenticator Admin</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowPasswordPanel((p) => !p);
                    setShowAdminMfaPanel(false);
                  }}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  <KeyRound className="w-4 h-4 text-[#34b086]" aria-hidden="true" />
                  <span>Ubah Sandi Admin</span>
                </button>

                <NotificationSoundToggle onNotify={onNotify} />

                <button
                  type="button"
                  onClick={() => loadGlobalData(true)}
                  disabled={refreshing || loading}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  <RefreshCw
                    className={`w-4 h-4 text-[#34b086] ${refreshing ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>Sinkronkan</span>
                </button>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl border border-rose-200 bg-rose-50/70 hover:bg-rose-100/80 text-rose-700 text-xs font-bold cursor-pointer"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  <span>Keluar</span>
                </button>
              </div>
            </div>

            {showAdminMfaPanel && (
              <div className="pt-1">
                <AuthenticatorMfaCard
                  accountEmail={currentTherapist.email}
                  onNotify={onNotify}
                />
              </div>
            )}

            {showPasswordPanel && (
              <form
                onSubmit={handleAdminPasswordChange}
                className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-end gap-3"
              >
                <div className="flex-1 space-y-1">
                  <label htmlFor="admin-new-pw" className="block text-xs font-bold text-slate-700">
                    Kata Sandi Baru untuk {currentTherapist.fullName} (Minimal 6 Karakter)
                  </label>
                  <input
                    id="admin-new-pw"
                    type="password"
                    minLength={6}
                    required
                    value={newAdminPassword}
                    onChange={(e) => setNewAdminPassword(e.target.value)}
                    placeholder="Masukkan kata sandi baru..."
                    className="w-full px-3.5 py-2.5 min-h-[42px] text-sm rounded-xl bg-white border border-slate-300"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={savingAdminPassword}
                    className="px-4 py-2.5 min-h-[42px] rounded-xl bg-[#34b086] text-white text-xs font-bold cursor-pointer"
                  >
                    {savingAdminPassword ? 'Menyimpan...' : 'Simpan Sandi'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPasswordPanel(false)}
                    className="px-3.5 py-2.5 min-h-[42px] rounded-xl bg-white border border-slate-300 text-slate-600 text-xs font-bold cursor-pointer"
                  >
                    Batal
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              <div className="p-4 rounded-2xl bg-slate-50/90 border border-slate-200/70 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Mitra Terapis
                </span>
                <p className="text-2xl font-extrabold text-slate-800">{therapists.length}</p>
                <span className="text-[11px] text-slate-500 block">Akun terdaftar</span>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50/90 border border-slate-200/70 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  CV Publik Aktif
                </span>
                <p className="text-2xl font-extrabold text-[#34b086]">{publishedCvCount}</p>
                <span className="text-[11px] text-slate-500 block">Tampil di Beranda</span>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50/90 border border-slate-200/70 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Total Booking
                </span>
                <p className="text-2xl font-extrabold text-slate-800">{bookings.length}</p>
                <span className="text-[11px] text-slate-500 block">Seluruh jadwal</span>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50/90 border border-slate-200/70 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Total Pasien
                </span>
                <p className="text-2xl font-extrabold text-slate-800">{patients.length}</p>
                <span className="text-[11px] text-slate-500 block">Direktori klinik</span>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50/90 border border-slate-200/70 space-y-1 col-span-2 sm:col-span-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Total SOAP
                </span>
                <p className="text-2xl font-extrabold text-slate-800">{medicalRecords.length}</p>
                <span className="text-[11px] text-slate-500 block">Rekam medis</span>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-emerald-50/50 border border-emerald-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs text-slate-700">
                <strong className="font-extrabold text-teal-900">Filter Isi Per Terapis:</strong>{' '}
                Pilih nama terapis untuk memfilter jadwal booking, pasien, dan SOAP khusus milik
                terapis tersebut.
              </div>
              <select
                aria-label="Filter tampilan berdasarkan mitra terapis"
                value={scopeTherapistId}
                onChange={(e) => setScopeTherapistId(e.target.value)}
                className="px-3.5 py-2 min-h-[40px] rounded-xl bg-white border border-emerald-300 text-xs font-bold text-slate-800 cursor-pointer shrink-0"
              >
                <option value="all">Semua Terapis (Tampilan Global)</option>
                <option value="unassigned">Belum Ditugaskan ke Terapis</option>
                {therapists.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.full_name} ({t.email})
                  </option>
                ))}
              </select>
            </div>

            {schemaNeedsMigration && (
              <div
                role="status"
                className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs leading-relaxed flex items-start gap-3"
              >
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <strong className="font-bold block mb-0.5">
                    Jalankan Pembaruan Skema SQL di Supabase
                  </strong>
                  Salin isi terbaru <code>supabase/schema.sql</code> lalu klik <strong>Run</strong>{' '}
                  di <strong>Supabase Dashboard → SQL Editor</strong> agar hak akses penuh Admin dan
                  seluruh tabel langsung aktif.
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
              aria-label="Modul Manajemen Administrator"
              className="portal-tablist gap-1 pt-1"
            >
              {ADMIN_TABS.map((tab, idx) => {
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
                    id={`admin-tab-${tab.id}`}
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
          aria-labelledby="admin-tab-therapists"
          hidden={activeTab !== 'therapists'}
        >
          <div className="bg-white/95 border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
            <div>
              <h2 className="text-xl font-extrabold text-slate-800">
                Daftar Akun Mitra Fisioterapis &amp; Ringkasan Isi Data
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Pantau seluruh terapis terdaftar, verifikasi lisensi STR, perbarui data akun, atau
                inspeksi CV, jam praktik, pasien, dan SOAP masing-masing terapis.
              </p>
            </div>

            {editingTherapistId && (
              <form
                onSubmit={handleSaveTherapistAccount}
                className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4"
              >
                <h3 className="text-sm font-extrabold text-slate-800">
                  Edit Data Akun &amp; Lisensi STR Mitra Terapis
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-slate-700">
                      Nama Lengkap &amp; Gelar *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={120}
                      value={therapistEditForm.fullName}
                      onChange={(e) =>
                        setTherapistEditForm((p) => ({ ...p, fullName: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-white border border-slate-300"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-slate-700">
                      Nomor WhatsApp *
                    </label>
                    <input
                      type="tel"
                      required
                      maxLength={20}
                      value={therapistEditForm.whatsapp}
                      onChange={(e) =>
                        setTherapistEditForm((p) => ({ ...p, whatsapp: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 text-sm font-mono rounded-xl bg-white border border-slate-300"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-slate-700">Nomor STR</label>
                    <input
                      type="text"
                      maxLength={60}
                      value={therapistEditForm.strNumber}
                      onChange={(e) =>
                        setTherapistEditForm((p) => ({ ...p, strNumber: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 text-sm font-mono rounded-xl bg-white border border-slate-300"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-slate-700">
                      Masa Berlaku STR
                    </label>
                    <input
                      type="text"
                      maxLength={60}
                      value={therapistEditForm.strValidUntil}
                      onChange={(e) =>
                        setTherapistEditForm((p) => ({ ...p, strValidUntil: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-white border border-slate-300"
                    />
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700">
                      Spesialisasi Utama
                    </label>
                    <input
                      type="text"
                      maxLength={140}
                      value={therapistEditForm.specialty}
                      onChange={(e) =>
                        setTherapistEditForm((p) => ({ ...p, specialty: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-white border border-slate-300"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <label className="brand-check-label inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={therapistEditForm.isVerified}
                      onChange={(e) =>
                        setTherapistEditForm((p) => ({ ...p, isVerified: e.target.checked }))
                      }
                      className="brand-check-fallback w-4 h-4 cursor-pointer"
                    />
                    <span>Tandai Lisensi STR Resmi Terverifikasi</span>
                  </label>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingTherapistId(null)}
                      className="px-4 py-2 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-600 cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      disabled={savingTherapistAccount}
                      className="px-5 py-2 rounded-xl bg-[#34b086] text-white text-xs font-bold cursor-pointer"
                    >
                      {savingTherapistAccount ? 'Menyimpan...' : 'Simpan Perubahan'}
                    </button>
                  </div>
                </div>
              </form>
            )}

            {loading ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                Memuat daftar seluruh mitra fisioterapis...
              </p>
            ) : therapists.length === 0 ? (
              <div className="p-8 rounded-2xl bg-slate-50/80 border border-dashed border-slate-200 text-center space-y-2">
                <Stethoscope className="w-8 h-8 text-slate-400 mx-auto" aria-hidden="true" />
                <p className="text-sm font-bold text-slate-700">
                  Belum ada akun mitra fisioterapis terdaftar di database
                </p>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Saat fisioterapis mendaftar melalui halaman <code>/daftar-terapis</code>, akun
                  mereka akan langsung muncul di sini untuk Anda kelola.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {therapists.map((t) => {
                  const tCv = cvMap.get(t.id);
                  const tAvail = availMap.get(t.id);
                  const sched = formatPracticeScheduleSummary(tAvail);
                  const tBookingsCount = bookings.filter((b) => b.therapist_id === t.id).length;
                  const tPatientsCount = patients.filter((p) => p.therapist_id === t.id).length;
                  const tSoapCount = medicalRecords.filter((r) => r.therapist_id === t.id).length;
                  const hasTotp2fa = Boolean(mfaByUserId[t.id]);
                  const isResettingPwForThis = passwordResetTherapistId === t.id;
                  const isConfirmingMfaReset = confirmResetMfaTherapistId === t.id;

                  return (
                    <div
                      key={t.id}
                      className="p-5 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-4"
                    >
                      <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                                t.is_verified
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                  : 'bg-amber-50 text-amber-800 border-amber-200'
                              }`}
                            >
                              {t.is_verified ? 'STR Terverifikasi' : 'Menunggu Verifikasi STR'}
                            </span>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                                tCv?.is_published
                                  ? 'bg-sky-50 text-sky-800 border-sky-200'
                                  : 'bg-slate-100 text-slate-600 border-slate-200'
                              }`}
                            >
                              {tCv?.is_published ? 'CV Publik Tampil' : 'CV Belum Dipublikasikan'}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                                hasTotp2fa
                                  ? 'bg-teal-50 text-teal-800 border-teal-200'
                                  : 'bg-slate-100 text-slate-500 border-slate-200'
                              }`}
                            >
                              <Smartphone className="w-3 h-3" aria-hidden="true" />
                              <span>{hasTotp2fa ? '2FA Authenticator Aktif' : '2FA Belum Aktif'}</span>
                            </span>
                          </div>

                          <h3 className="text-base sm:text-lg font-extrabold text-slate-800 pt-0.5">
                            {t.full_name}
                          </h3>
                          <p className="text-xs text-slate-500">
                            {t.email} • WA: <span className="font-mono">{t.whatsapp}</span> • STR:{' '}
                            <span className="font-mono">{t.str_number || 'Belum diisi'}</span>
                          </p>
                          <p className="text-xs font-semibold text-teal-800">
                            Jam Praktik: {sched.scheduleSummary} ({sched.coverageArea})
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleToggleVerify(t)}
                            className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                              t.is_verified
                                ? 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                                : 'bg-emerald-600 border-emerald-600 text-white hover:bg-emerald-700'
                            }`}
                          >
                            {t.is_verified ? 'Batalkan Verifikasi' : 'Verifikasi STR'}
                          </button>

                          <button
                            type="button"
                            onClick={() => toggleTherapistPasswordResetPanel(t)}
                            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                              isResettingPwForThis
                                ? 'bg-teal-700 border-teal-700 text-white'
                                : 'bg-emerald-50 hover:bg-emerald-100 border-emerald-200 text-teal-900'
                            }`}
                          >
                            <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Ganti Password</span>
                          </button>

                          {hasTotp2fa && !isConfirmingMfaReset && (
                            <button
                              type="button"
                              onClick={() => setConfirmResetMfaTherapistId(t.id)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-bold cursor-pointer"
                            >
                              <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Reset 2FA</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => startEditTherapistAccount(t)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Edit Akun</span>
                          </button>
                        </div>
                      </div>

                      {isConfirmingMfaReset && (
                        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="text-xs text-amber-900 leading-relaxed">
                            <strong className="font-extrabold block">
                              Reset 2FA Authenticator untuk {t.full_name}?
                            </strong>
                            Gunakan ini hanya jika terapis kehilangan atau mengganti perangkat HP.
                            Setelah direset, terapis dapat memindai ulang QR Code baru dari portalnya.
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              disabled={resettingTherapistMfa}
                              onClick={() => handleAdminResetTherapistMfa(t)}
                              className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer"
                            >
                              {resettingTherapistMfa ? 'Mereset...' : 'Ya, Reset 2FA'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmResetMfaTherapistId(null)}
                              className="px-3.5 py-2 rounded-xl bg-white border border-amber-300 text-amber-900 text-xs font-bold cursor-pointer"
                            >
                              Batal
                            </button>
                          </div>
                        </div>
                      )}

                      {isResettingPwForThis && (
                        <form
                          onSubmit={(e) => handleAdminResetTherapistPassword(e, t)}
                          className="p-4 sm:p-5 rounded-2xl bg-white border border-emerald-200 shadow-xs space-y-3.5"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 text-teal-900">
                              <KeyRound className="w-4 h-4 text-[#34b086]" aria-hidden="true" />
                              <h4 className="text-xs sm:text-sm font-extrabold">
                                Ganti Kata Sandi Akun Terapis — {t.full_name}
                              </h4>
                            </div>
                            <p className="text-[11px] text-slate-500">
                              Wewenang khusus Administrator ({t.email}). Kata sandi baru akan
                              dienkripsi berlapis sebelum disimpan ke sistem autentikasi.
                            </p>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <label
                                htmlFor={`reset-pw-${t.id}`}
                                className="block text-xs font-bold text-slate-700"
                              >
                                Kata Sandi Baru (Min. 6 Karakter) *
                              </label>
                              <div className="relative">
                                <input
                                  id={`reset-pw-${t.id}`}
                                  type={showTherapistNewPassword ? 'text' : 'password'}
                                  minLength={6}
                                  required
                                  autoComplete="new-password"
                                  value={therapistNewPassword}
                                  onChange={(e) => setTherapistNewPassword(e.target.value)}
                                  placeholder="Masukkan password baru..."
                                  className="w-full pl-3.5 pr-10 py-2.5 min-h-[42px] text-sm rounded-xl bg-slate-50 border border-slate-300"
                                />
                                <button
                                  type="button"
                                  onClick={() => setShowTherapistNewPassword((v) => !v)}
                                  aria-label={
                                    showTherapistNewPassword
                                      ? 'Sembunyikan kata sandi'
                                      : 'Tampilkan kata sandi'
                                  }
                                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                                >
                                  {showTherapistNewPassword ? (
                                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                                  ) : (
                                    <Eye className="w-4 h-4" aria-hidden="true" />
                                  )}
                                </button>
                              </div>
                            </div>

                            <div className="space-y-1">
                              <label
                                htmlFor={`confirm-pw-${t.id}`}
                                className="block text-xs font-bold text-slate-700"
                              >
                                Konfirmasi Kata Sandi Baru *
                              </label>
                              <input
                                id={`confirm-pw-${t.id}`}
                                type={showTherapistNewPassword ? 'text' : 'password'}
                                minLength={6}
                                required
                                autoComplete="new-password"
                                value={therapistConfirmPassword}
                                onChange={(e) => setTherapistConfirmPassword(e.target.value)}
                                placeholder="Ulangi password baru..."
                                className="w-full px-3.5 py-2.5 min-h-[42px] text-sm rounded-xl bg-slate-50 border border-slate-300"
                              />
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => toggleTherapistPasswordResetPanel(t)}
                              className="px-3.5 py-2 min-h-[40px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                            >
                              Batal
                            </button>
                            <button
                              type="submit"
                              disabled={savingTherapistPassword}
                              className="px-4 py-2 min-h-[40px] rounded-xl bg-[#34b086] hover:bg-[#2a9670] text-white text-xs font-bold cursor-pointer"
                            >
                              {savingTherapistPassword
                                ? 'Menyimpan Password...'
                                : 'Simpan Password Baru'}
                            </button>
                          </div>
                        </form>
                      )}

                      <div className="grid grid-cols-3 gap-3 bg-white p-3.5 rounded-xl border border-slate-200/70 text-center">
                        <div>
                          <span className="text-lg font-extrabold text-slate-800 block">
                            {tBookingsCount}
                          </span>
                          <span className="text-[11px] text-slate-500">Jadwal Booking</span>
                        </div>
                        <div>
                          <span className="text-lg font-extrabold text-slate-800 block">
                            {tPatientsCount}
                          </span>
                          <span className="text-[11px] text-slate-500">Pasien Pegangan</span>
                        </div>
                        <div>
                          <span className="text-lg font-extrabold text-slate-800 block">
                            {tSoapCount}
                          </span>
                          <span className="text-[11px] text-slate-500">Dokumen SOAP</span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setManagedTherapistId(t.id);
                            selectTab('cv_schedule');
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-teal-800 text-xs font-bold cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Kelola CV &amp; Jam Praktik</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setScopeTherapistId(t.id);
                            selectTab('bookings');
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                        >
                          <CalendarCheck className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
                          <span>Lihat Booking ({tBookingsCount})</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setScopeTherapistId(t.id);
                            selectTab('patients');
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                        >
                          <Users className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
                          <span>Lihat Pasien ({tPatientsCount})</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setScopeTherapistId(t.id);
                            selectTab('soap');
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                        >
                          <ClipboardList className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
                          <span>Lihat SOAP ({tSoapCount})</span>
                        </button>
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
          aria-labelledby="admin-tab-cv_schedule"
          hidden={activeTab !== 'cv_schedule'}
        >
          <div className="space-y-6">
            <div className="bg-white/95 border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-sm space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-800">
                    Pengaturan Jam Praktik &amp; CV Publik per Terapis
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Pilih mitra fisioterapis di kanan untuk mengedit jam praktik maupun isi CV
                    publik miliknya.
                  </p>
                </div>

                {therapists.length > 0 && (
                  <select
                    aria-label="Pilih terapis yang ingin dikelola CV dan jam praktiknya"
                    value={managedTherapistId}
                    onChange={(e) => setManagedTherapistId(e.target.value)}
                    className="px-4 py-2.5 min-h-[44px] rounded-xl bg-slate-50 border border-slate-300 text-xs sm:text-sm font-bold text-slate-800 cursor-pointer"
                  >
                    {therapists.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.full_name} ({t.email})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {!managedTherapistId ? (
                <p className="text-xs text-slate-500">
                  Belum ada akun mitra fisioterapis terdaftar untuk dikelola.
                </p>
              ) : (
                <form
                  onSubmit={handleSaveManagedAvail}
                  className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4"
                >
                  <h3 className="text-sm font-extrabold text-slate-800">
                    Jam Praktik &amp; Status Ketersediaan —{' '}
                    {therapistMap.get(managedTherapistId)?.full_name}
                  </h3>

                  <div className="flex flex-wrap gap-2">
                    {DAYS_OF_WEEK.map((day) => {
                      const active = managedAvailForm.activeDays.includes(day);
                      return (
                        <button
                          key={day}
                          type="button"
                          aria-pressed={active}
                          onClick={() =>
                            setManagedAvailForm((prev) => ({
                              ...prev,
                              activeDays: active
                                ? prev.activeDays.filter((d) => d !== day)
                                : DAYS_OF_WEEK.filter(
                                    (d) => d === day || prev.activeDays.includes(d)
                                  ),
                            }))
                          }
                          className={`inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                            active
                              ? 'bg-emerald-50 border-[#34b086] text-teal-800'
                              : 'bg-white border-slate-200 text-slate-500'
                          }`}
                        >
                          {active && <Check strokeWidth={2.75} className="w-3.5 h-3.5" />}
                          <span>{day}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-700">
                        Status Ketersediaan
                      </label>
                      <select
                        value={managedAvailForm.availabilityStatus}
                        onChange={(e) =>
                          setManagedAvailForm((p) => ({ ...p, availabilityStatus: e.target.value }))
                        }
                        className="w-full px-3 py-2.5 text-xs font-bold rounded-xl bg-white border border-slate-300"
                      >
                        <option value="available">Aktif Menerima Pasien</option>
                        <option value="busy">Jadwal Penuh Sementara</option>
                        <option value="leave">Sedang Cuti / Libur</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-700">Jam Mulai</label>
                      <select
                        value={managedAvailForm.startTime}
                        onChange={(e) =>
                          setManagedAvailForm((p) => ({ ...p, startTime: e.target.value }))
                        }
                        className="w-full px-3 py-2.5 text-xs font-mono rounded-xl bg-white border border-slate-300"
                      >
                        {TIME_OPTIONS_24H.map((t) => (
                          <option key={t} value={t}>
                            {t} WIB
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-700">Jam Selesai</label>
                      <select
                        value={managedAvailForm.endTime}
                        onChange={(e) =>
                          setManagedAvailForm((p) => ({ ...p, endTime: e.target.value }))
                        }
                        className="w-full px-3 py-2.5 text-xs font-mono rounded-xl bg-white border border-slate-300"
                      >
                        {TIME_OPTIONS_24H.map((t) => (
                          <option key={t} value={t}>
                            {t} WIB
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-700">Area Cakupan</label>
                      <input
                        type="text"
                        maxLength={250}
                        value={managedAvailForm.coverageArea}
                        onChange={(e) =>
                          setManagedAvailForm((p) => ({ ...p, coverageArea: e.target.value }))
                        }
                        className="w-full px-3 py-2.5 text-xs rounded-xl bg-white border border-slate-300"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={savingManagedAvail}
                      className="px-5 py-2.5 rounded-xl bg-[#34b086] text-white text-xs font-bold cursor-pointer"
                    >
                      {savingManagedAvail ? 'Menyimpan...' : 'Simpan Jam Praktik Terapis Ini'}
                    </button>
                  </div>
                </form>
              )}
            </div>

            {managedTherapistId && (
              <TherapistCvEditor
                therapistId={managedTherapistId}
                cvForm={managedCvForm}
                setCvForm={setManagedCvForm}
                savingCv={savingManagedCv}
                hasSavedCvInDb={cvMap.has(managedTherapistId)}
                onSubmitCv={handleSaveManagedCv}
                onError={(msg) => setActionError(msg)}
              />
            )}
          </div>
        </div>

        <div
          role="tabpanel"
          aria-labelledby="admin-tab-bookings"
          hidden={activeTab !== 'bookings'}
        >
          <div className="bg-white/95 border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-extrabold text-slate-800">
                  Manajemen Seluruh Antrean &amp; Jadwal Booking
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Atur status kunjungan, tugaskan/pindahkan jadwal ke terapis tertentu, atau catat
                  booking baru.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowBookingForm((p) => !p)}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-gradient-to-r from-[#5eb5d7] via-[#43c39b] to-[#34b086] text-white text-xs font-bold shadow-sm cursor-pointer shrink-0"
              >
                {showBookingForm ? (
                  <>
                    <X className="w-4 h-4" />
                    <span>Tutup Form</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4" />
                    <span>Tambah Jadwal Booking</span>
                  </>
                )}
              </button>
            </div>

            {showBookingForm && (
              <form
                onSubmit={handleAdminCreateBooking}
                className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-slate-700">
                      Tugaskan ke Terapis *
                    </label>
                    <select
                      required
                      value={bookingForm.assignedTherapistId || therapists[0]?.id || ''}
                      onChange={(e) =>
                        setBookingForm((p) => ({ ...p, assignedTherapistId: e.target.value }))
                      }
                      className="w-full px-3 py-2.5 text-sm rounded-xl bg-white border border-slate-300"
                    >
                      {therapists.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.full_name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-slate-700">Nama Pasien *</label>
                    <input
                      type="text"
                      required
                      value={bookingForm.patientName}
                      onChange={(e) =>
                        setBookingForm((p) => ({ ...p, patientName: e.target.value }))
                      }
                      className="w-full px-3 py-2.5 text-sm rounded-xl bg-white border border-slate-300"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-slate-700">No. WhatsApp</label>
                    <input
                      type="tel"
                      value={bookingForm.patientWhatsapp}
                      onChange={(e) =>
                        setBookingForm((p) => ({ ...p, patientWhatsapp: e.target.value }))
                      }
                      className="w-full px-3 py-2.5 text-sm font-mono rounded-xl bg-white border border-slate-300"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-slate-700">Layanan *</label>
                    <select
                      value={bookingForm.serviceName}
                      onChange={(e) =>
                        setBookingForm((p) => ({ ...p, serviceName: e.target.value }))
                      }
                      className="w-full px-3 py-2.5 text-sm rounded-xl bg-white border border-slate-300"
                    >
                      {SERVICES.map((s) => (
                        <option key={s.id} value={s.name}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-slate-700">Tanggal *</label>
                    <input
                      type="date"
                      required
                      value={bookingForm.bookingDate}
                      onChange={(e) =>
                        setBookingForm((p) => ({ ...p, bookingDate: e.target.value }))
                      }
                      className="w-full px-3 py-2.5 text-sm rounded-xl bg-white border border-slate-300"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-slate-700">Jam WIB *</label>
                    <select
                      value={bookingForm.bookingTime}
                      onChange={(e) =>
                        setBookingForm((p) => ({ ...p, bookingTime: e.target.value }))
                      }
                      className="w-full px-3 py-2.5 text-sm font-mono rounded-xl bg-white border border-slate-300"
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
                    <label className="block text-xs font-bold text-slate-700">Alamat Rumah *</label>
                    <input
                      type="text"
                      required
                      value={bookingForm.patientAddress}
                      onChange={(e) =>
                        setBookingForm((p) => ({ ...p, patientAddress: e.target.value }))
                      }
                      className="w-full px-3 py-2.5 text-sm rounded-xl bg-white border border-slate-300"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-slate-700">Keluhan Utama</label>
                    <input
                      type="text"
                      value={bookingForm.chiefComplaint}
                      onChange={(e) =>
                        setBookingForm((p) => ({ ...p, chiefComplaint: e.target.value }))
                      }
                      className="w-full px-3 py-2.5 text-sm rounded-xl bg-white border border-slate-300"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowBookingForm(false)}
                    className="px-4 py-2 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-600 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={savingBooking}
                    className="px-5 py-2 rounded-xl bg-[#34b086] text-white text-xs font-bold cursor-pointer"
                  >
                    {savingBooking ? 'Menyimpan...' : 'Simpan Booking'}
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
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                      bookingStatusFilter === f.key
                        ? 'bg-emerald-50 border-[#34b086] text-teal-800'
                        : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full lg:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={bookingSearch}
                  onChange={(e) => setBookingSearch(e.target.value)}
                  placeholder="Cari nama pasien, layanan, terapis..."
                  className="w-full pl-9 pr-3.5 py-2 min-h-[40px] text-xs rounded-xl bg-slate-50 border border-slate-200"
                />
              </div>
            </div>

            {scopedBookings.length === 0 ? (
              <p className="text-xs text-slate-500 py-8 text-center">
                Tidak ada jadwal booking pada filter saat ini.
              </p>
            ) : (
              <div className="space-y-4">
                {scopedBookings.map((b) => {
                  const sMeta = BOOKING_STATUS_META[b.status] || BOOKING_STATUS_META.pending;
                  const mapsLink = buildMapsUrl(b.patient_address);
                  const waLink = buildWhatsappUrl(b.patient_whatsapp);
                  const isPackage6 = b.booking_type === 'package_6';
                  const groupId = isPackage6 ? b.package_group_id || b.id : null;
                  const groupInfo = groupId ? packageGroupStats.get(groupId) : null;
                  const missingSessions = groupInfo
                    ? [2, 3, 4, 5, 6].filter((n) => !groupInfo.sessions.has(n))
                    : [];
                  const nextPackageSession = missingSessions[0] || null;
                  const isLatestInPackage =
                    isPackage6 && groupInfo && Number(b.session_number || 1) === groupInfo.maxSession;

                  return (
                    <div
                      key={b.id}
                      className="p-5 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-3.5"
                    >
                      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${sMeta.cls}`}
                            >
                              {sMeta.label}
                            </span>
                            {isPackage6 ? (
                              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-violet-50 text-violet-800 border border-violet-200">
                                Paket 6 Sesi • Sesi {b.session_number || 1}/6
                              </span>
                            ) : (
                              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                                Sekali Datang
                              </span>
                            )}
                            <span className="px-2.5 py-0.5 rounded-lg bg-white border border-slate-200 text-[11px] font-mono font-bold text-slate-700">
                              {formatDateID(b.booking_date)} • {b.booking_time} WIB
                            </span>
                          </div>
                          <h3 className="text-base font-extrabold text-slate-800 pt-0.5">
                            {b.patient_name}{' '}
                            <span className="text-xs font-semibold text-slate-500">
                              ({b.patient_age} • {b.patient_gender})
                            </span>
                          </h3>
                          <p className="text-xs font-bold text-pastel-gradient">
                            {b.service_name} — Pilihan Awal: {b.practitioner_name}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {isLatestInPackage && nextPackageSession && (
                            <button
                              type="button"
                              onClick={() =>
                                addingPackageForBookingId === b.id
                                  ? setAddingPackageForBookingId(null)
                                  : openAdminPackageSessionPanel(b, nextPackageSession)
                              }
                              className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-xl border text-xs font-bold cursor-pointer ${
                                addingPackageForBookingId === b.id
                                  ? 'bg-emerald-700 border-emerald-700 text-white'
                                  : 'bg-emerald-50 hover:bg-emerald-100 border-emerald-200 text-emerald-800'
                              }`}
                            >
                              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Tambah Sesi ke-{nextPackageSession}/6</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              setAddingPackageForBookingId(null);
                              if (reschedulingBookingId === b.id) {
                                setReschedulingBookingId(null);
                              } else {
                                openAdminReschedulePanel(b);
                              }
                            }}
                            className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-xl border text-xs font-bold cursor-pointer ${
                              reschedulingBookingId === b.id
                                ? 'bg-violet-700 border-violet-700 text-white'
                                : 'bg-violet-50 hover:bg-violet-100 border-violet-200 text-violet-800'
                            }`}
                          >
                            <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Jadwalkan Ulang</span>
                          </button>

                          <select
                            aria-label="Tugaskan terapis untuk jadwal ini"
                            value={b.therapist_id || ''}
                            onChange={(e) => {
                              const nextTid = e.target.value || null;
                              const nextPrac = nextTid ? therapistMap.get(nextTid)?.full_name : b.practitioner_name;
                              handleAdminBookingUpdate(b.id, {
                                therapistId: nextTid,
                                practitionerName: nextPrac,
                              });
                            }}
                            className="px-3 py-2 min-h-[38px] rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
                          >
                            <option value="">-- Belum Ditugaskan --</option>
                            {therapists.map((t) => (
                              <option key={t.id} value={t.id}>
                                Terapis: {t.full_name}
                              </option>
                            ))}
                          </select>

                          <select
                            aria-label="Ubah status kunjungan"
                            value={b.status}
                            onChange={(e) => {
                              const nextStatus = e.target.value;
                              if (nextStatus === 'rescheduled') {
                                openAdminReschedulePanel(b);
                                return;
                              }
                              handleAdminBookingUpdate(b.id, { status: nextStatus });
                            }}
                            className="px-3 py-2 min-h-[38px] rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
                          >
                            <option value="pending">Menunggu Konfirmasi</option>
                            <option value="confirmed">Dikonfirmasi</option>
                            <option value="completed">Selesai</option>
                            <option value="rescheduled">Jadwalkan Ulang (Pilih Tanggal/Jam)</option>
                            <option value="cancelled">Dibatalkan</option>
                          </select>
                        </div>
                      </div>

                      {b.therapist_notes && reschedulingBookingId !== b.id && (
                        <div className="p-3 rounded-xl bg-violet-50/80 border border-violet-200 text-xs text-violet-900">
                          <strong>Catatan Penjadwalan Ulang:</strong> {b.therapist_notes}
                        </div>
                      )}

                      {reschedulingBookingId === b.id && (
                        <form
                          onSubmit={(e) => handleAdminSaveReschedule(e, b.id)}
                          className="p-4 sm:p-5 rounded-2xl bg-violet-50/60 border border-violet-200 space-y-3.5"
                        >
                          <div className="space-y-0.5">
                            <h4 className="text-xs sm:text-sm font-extrabold text-violet-950">
                              Penjadwalan Ulang Kunjungan (Admin) — {b.patient_name}
                            </h4>
                            <p className="text-[11px] text-violet-800/80">
                              Pilih tanggal dan jam kunjungan pengganti. Perubahan ini otomatis
                              tersinkron ke Dashboard Pelanggan dan Fisioterapis.
                            </p>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div className="space-y-1">
                              <label
                                htmlFor={`admin-resched-date-${b.id}`}
                                className="block text-xs font-bold text-slate-700"
                              >
                                Tanggal Kunjungan Baru *
                              </label>
                              <input
                                id={`admin-resched-date-${b.id}`}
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
                                htmlFor={`admin-resched-time-${b.id}`}
                                className="block text-xs font-bold text-slate-700"
                              >
                                Jam Terapi Baru (WIB) *
                              </label>
                              <select
                                id={`admin-resched-time-${b.id}`}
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
                                htmlFor={`admin-resched-notes-${b.id}`}
                                className="block text-xs font-bold text-slate-700"
                              >
                                Catatan untuk Pasien/Terapis (Opsional)
                              </label>
                              <input
                                id={`admin-resched-notes-${b.id}`}
                                type="text"
                                maxLength={400}
                                placeholder="Mis. Digeser sesuai konfirmasi Admin..."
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

                      {addingPackageForBookingId === b.id && missingSessions.length > 0 && (
                        <form
                          onSubmit={(e) => handleAdminSavePackageSession(e, b)}
                          className="p-4 sm:p-5 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-3.5"
                        >
                          <div className="space-y-0.5">
                            <h4 className="text-xs sm:text-sm font-extrabold text-emerald-950">
                              Tambah Jadwal Paket Lanjutan (Khusus Admin) — {b.patient_name}
                            </h4>
                            <p className="text-[11px] text-emerald-800/80">
                              Jadwalkan sesi ke-2 sampai ke-6 untuk paket 6 sesi ini. Jadwal baru
                              langsung muncul di Dashboard Pelanggan &amp; Fisioterapis.
                            </p>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                            <div className="space-y-1">
                              <label
                                htmlFor={`pkg-ses-${b.id}`}
                                className="block text-xs font-bold text-slate-700"
                              >
                                Sesi Paket *
                              </label>
                              <select
                                id={`pkg-ses-${b.id}`}
                                value={packageSessionForm.sessionNumber}
                                onChange={(e) =>
                                  setPackageSessionForm((p) => ({
                                    ...p,
                                    sessionNumber: Number(e.target.value),
                                  }))
                                }
                                className="w-full px-3 py-2 min-h-[40px] text-xs sm:text-sm font-bold rounded-xl bg-white border border-emerald-300"
                              >
                                {missingSessions.map((num) => (
                                  <option key={num} value={num}>
                                    Sesi ke-{num} dari 6
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div className="space-y-1">
                              <label
                                htmlFor={`pkg-date-${b.id}`}
                                className="block text-xs font-bold text-slate-700"
                              >
                                Tanggal Kunjungan *
                              </label>
                              <input
                                id={`pkg-date-${b.id}`}
                                type="date"
                                required
                                value={packageSessionForm.bookingDate}
                                onChange={(e) =>
                                  setPackageSessionForm((p) => ({
                                    ...p,
                                    bookingDate: e.target.value,
                                  }))
                                }
                                className="w-full px-3 py-2 min-h-[40px] text-xs sm:text-sm rounded-xl bg-white border border-emerald-300"
                              />
                            </div>

                            <div className="space-y-1">
                              <label
                                htmlFor={`pkg-time-${b.id}`}
                                className="block text-xs font-bold text-slate-700"
                              >
                                Jam Terapi (WIB) *
                              </label>
                              <select
                                id={`pkg-time-${b.id}`}
                                value={packageSessionForm.bookingTime}
                                onChange={(e) =>
                                  setPackageSessionForm((p) => ({
                                    ...p,
                                    bookingTime: e.target.value,
                                  }))
                                }
                                className="w-full px-3 py-2 min-h-[40px] text-xs sm:text-sm font-mono rounded-xl bg-white border border-emerald-300"
                              >
                                {TIME_OPTIONS_24H.map((slot) => (
                                  <option key={slot} value={slot}>
                                    {slot} WIB
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div className="space-y-1">
                              <label
                                htmlFor={`pkg-notes-${b.id}`}
                                className="block text-xs font-bold text-slate-700"
                              >
                                Catatan Jadwal (Opsional)
                              </label>
                              <input
                                id={`pkg-notes-${b.id}`}
                                type="text"
                                maxLength={400}
                                placeholder="Mis. Jadwal lanjutan minggu ke-2..."
                                value={packageSessionForm.therapistNotes}
                                onChange={(e) =>
                                  setPackageSessionForm((p) => ({
                                    ...p,
                                    therapistNotes: e.target.value,
                                  }))
                                }
                                className="w-full px-3 py-2 min-h-[40px] text-xs sm:text-sm rounded-xl bg-white border border-emerald-300"
                              />
                            </div>
                          </div>

                          <div className="flex flex-wrap justify-end gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => setAddingPackageForBookingId(null)}
                              className="px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 text-xs font-bold cursor-pointer"
                            >
                              Batal
                            </button>
                            <button
                              type="submit"
                              disabled={savingPackageSession}
                              className="px-4 py-2 rounded-xl bg-[#34b086] hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                            >
                              {savingPackageSession
                                ? 'Menyimpan...'
                                : `Simpan Jadwal Sesi ke-${packageSessionForm.sessionNumber}`}
                            </button>
                          </div>
                        </form>
                      )}

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-slate-600 bg-white p-3.5 rounded-xl border border-slate-200/70">
                        <p>
                          <strong className="text-slate-800">Alamat:</strong> {b.patient_address}
                        </p>
                        <p>
                          <strong className="text-slate-800">Keluhan:</strong> {b.chief_complaint} |{' '}
                          <strong className="text-amber-700">Red Flags:</strong>{' '}
                          {b.medical_history || 'Tidak ada'}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <div className="flex flex-wrap gap-2">
                          {mapsLink && (
                            <a
                              href={mapsLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700"
                            >
                              <MapPin className="w-3.5 h-3.5 text-[#34b086]" />
                              <span>Maps</span>
                              <ExternalLink className="w-3 h-3 text-slate-400" />
                            </a>
                          )}
                          {waLink && (
                            <a
                              href={waLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-emerald-700"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              <span>WA</span>
                            </a>
                          )}
                        </div>

                        {confirmDeleteBookingId === b.id ? (
                          <div className="inline-flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleAdminDeleteBooking(b.id)}
                              className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer"
                            >
                              Hapus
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
                            onClick={() => setConfirmDeleteBookingId(b.id)}
                            aria-label="Hapus jadwal"
                            className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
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
          aria-labelledby="admin-tab-patients"
          hidden={activeTab !== 'patients'}
        >
          <div className="bg-white/95 border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-extrabold text-slate-800">
                  Manajemen Seluruh Direktori Pasien Klinik
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Kelola status program pasien, pindah/tugaskan terapis penanggung jawab, atau
                  perbarui profil pasien.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setEditingPatientId(null);
                  setShowPatientForm((p) => !p);
                }}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-gradient-to-r from-[#5eb5d7] via-[#43c39b] to-[#34b086] text-white text-xs font-bold shadow-sm cursor-pointer shrink-0"
              >
                {showPatientForm ? (
                  <>
                    <X className="w-4 h-4" />
                    <span>Tutup Form</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4" />
                    <span>Tambah Pasien</span>
                  </>
                )}
              </button>
            </div>

            {showPatientForm && (
              <form
                onSubmit={handleAdminSavePatient}
                className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-slate-700">
                      Terapis Penanggung Jawab *
                    </label>
                    <select
                      value={patientForm.assignedTherapistId || therapists[0]?.id || ''}
                      onChange={(e) =>
                        setPatientForm((p) => ({ ...p, assignedTherapistId: e.target.value }))
                      }
                      className="w-full px-3 py-2.5 text-sm rounded-xl bg-white border border-slate-300"
                    >
                      {therapists.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.full_name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-slate-700">Nama Pasien *</label>
                    <input
                      type="text"
                      required
                      value={patientForm.fullName}
                      onChange={(e) => setPatientForm((p) => ({ ...p, fullName: e.target.value }))}
                      className="w-full px-3 py-2.5 text-sm rounded-xl bg-white border border-slate-300"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-slate-700">Umur &amp; Gender</label>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        placeholder="45 Tahun"
                        value={patientForm.age}
                        onChange={(e) => setPatientForm((p) => ({ ...p, age: e.target.value }))}
                        className="w-full px-3 py-2.5 text-sm rounded-xl bg-white border border-slate-300"
                      />
                      <select
                        value={patientForm.gender}
                        onChange={(e) => setPatientForm((p) => ({ ...p, gender: e.target.value }))}
                        className="w-full px-3 py-2.5 text-sm rounded-xl bg-white border border-slate-300"
                      >
                        <option value="Laki-laki">Laki-laki</option>
                        <option value="Perempuan">Perempuan</option>
                      </select>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-slate-700">No. WhatsApp</label>
                    <input
                      type="tel"
                      value={patientForm.whatsapp}
                      onChange={(e) => setPatientForm((p) => ({ ...p, whatsapp: e.target.value }))}
                      className="w-full px-3 py-2.5 text-sm font-mono rounded-xl bg-white border border-slate-300"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-slate-700">Alamat Rumah *</label>
                    <input
                      type="text"
                      required
                      value={patientForm.address}
                      onChange={(e) => setPatientForm((p) => ({ ...p, address: e.target.value }))}
                      className="w-full px-3 py-2.5 text-sm rounded-xl bg-white border border-slate-300"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-slate-700">Status Program</label>
                    <select
                      value={patientForm.status}
                      onChange={(e) => setPatientForm((p) => ({ ...p, status: e.target.value }))}
                      className="w-full px-3 py-2.5 text-sm rounded-xl bg-white border border-slate-300"
                    >
                      <option value="waiting_first_visit">Menunggu Sesi Perdana</option>
                      <option value="active">Aktif Menjalani Program</option>
                      <option value="home_program">Evaluasi &amp; Latihan Mandiri</option>
                      <option value="completed">Selesai / Pulih Optimal</option>
                      <option value="inactive">Nonaktif / Ditunda</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-slate-700">Keluhan Utama *</label>
                    <textarea
                      rows={2}
                      required
                      value={patientForm.chiefComplaint}
                      onChange={(e) =>
                        setPatientForm((p) => ({ ...p, chiefComplaint: e.target.value }))
                      }
                      className="w-full px-3 py-2 text-sm rounded-xl bg-white border border-slate-300"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-slate-700">
                      Riwayat Medis / Red Flags
                    </label>
                    <textarea
                      rows={2}
                      value={patientForm.medicalRedFlags}
                      onChange={(e) =>
                        setPatientForm((p) => ({ ...p, medicalRedFlags: e.target.value }))
                      }
                      className="w-full px-3 py-2 text-sm rounded-xl bg-white border border-slate-300"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowPatientForm(false)}
                    className="px-4 py-2 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-600 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={savingPatient}
                    className="px-5 py-2 rounded-xl bg-[#34b086] text-white text-xs font-bold cursor-pointer"
                  >
                    {savingPatient ? 'Menyimpan...' : 'Simpan Pasien'}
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
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                      patientStatusFilter === f.key
                        ? 'bg-emerald-50 border-[#34b086] text-teal-800'
                        : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full lg:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={patientSearch}
                  onChange={(e) => setPatientSearch(e.target.value)}
                  placeholder="Cari nama pasien, keluhan, alamat..."
                  className="w-full pl-9 pr-3.5 py-2 min-h-[40px] text-xs rounded-xl bg-slate-50 border border-slate-200"
                />
              </div>
            </div>

            {scopedPatients.length === 0 ? (
              <p className="text-xs text-slate-500 py-8 text-center">
                Belum ada data pasien pada filter saat ini.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {scopedPatients.map((pt) => {
                  const pMeta = PATIENT_STATUS_META[pt.status] || PATIENT_STATUS_META.active;
                  const ownerName = pt.therapist_id
                    ? therapistMap.get(pt.therapist_id)?.full_name || pt.practitioner_name
                    : pt.practitioner_name || 'Belum ditugaskan';
                  return (
                    <div
                      key={pt.id}
                      className="p-5 rounded-2xl bg-slate-50/80 border border-slate-200/80 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                          <div className="space-y-1">
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${pMeta.cls}`}
                            >
                              {pMeta.label}
                            </span>
                            <h3 className="text-base font-extrabold text-slate-800 pt-0.5">
                              {pt.full_name}
                            </h3>
                            <p className="text-xs text-slate-500">
                              {pt.age} • {pt.gender} • Terapis: <strong>{ownerName}</strong>
                            </p>
                          </div>

                          <select
                            aria-label="Ubah status program pasien"
                            value={pt.status}
                            onChange={(e) =>
                              handleAdminPatientQuickUpdate(pt.id, { status: e.target.value })
                            }
                            className="px-3 py-2 min-h-[38px] rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
                          >
                            <option value="waiting_first_visit">Menunggu Sesi Perdana</option>
                            <option value="active">Aktif Menjalani Program</option>
                            <option value="home_program">Evaluasi &amp; Latihan Mandiri</option>
                            <option value="completed">Selesai / Pulih Optimal</option>
                            <option value="inactive">Nonaktif / Ditunda</option>
                          </select>
                        </div>

                        <div className="text-xs text-slate-600 space-y-1 bg-white p-3.5 rounded-xl border border-slate-200/70">
                          <p>
                            <strong className="text-slate-800">Keluhan:</strong>{' '}
                            {pt.chief_complaint}
                          </p>
                          <p>
                            <strong className="text-amber-700">Red Flags:</strong>{' '}
                            {pt.medical_red_flags || 'Tidak ada'}
                          </p>
                          <p>
                            <strong className="text-slate-800">Alamat:</strong> {pt.address}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/60">
                        <select
                          aria-label="Pindah terapis pegangan pasien"
                          value={pt.therapist_id || ''}
                          onChange={(e) => {
                            const nextTid = e.target.value || null;
                            const nextName = nextTid
                              ? therapistMap.get(nextTid)?.full_name || ''
                              : '';
                            handleAdminPatientQuickUpdate(pt.id, {
                              therapistId: nextTid,
                              practitionerName: nextName,
                            });
                          }}
                          className="px-2.5 py-1.5 rounded-xl bg-white border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
                        >
                          <option value="">-- Pilih Terapis Pegangan --</option>
                          {therapists.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.full_name}
                            </option>
                          ))}
                        </select>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingPatientId(pt.id);
                              setPatientForm({
                                assignedTherapistId: pt.therapist_id || therapists[0]?.id || '',
                                fullName: pt.full_name || '',
                                age: pt.age || '',
                                gender: pt.gender || 'Laki-laki',
                                whatsapp: pt.whatsapp || '',
                                occupation: pt.occupation || '',
                                address: pt.address || '',
                                serviceName: pt.service_name || SERVICES[0].name,
                                chiefComplaint: pt.chief_complaint || '',
                                medicalRedFlags: pt.medical_red_flags || '',
                                status: pt.status || 'active',
                              });
                              setShowPatientForm(true);
                            }}
                            aria-label="Edit pasien"
                            className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-white cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>

                          {confirmDeletePatientId === pt.id ? (
                            <div className="inline-flex gap-1">
                              <button
                                type="button"
                                onClick={() => handleAdminDeletePatient(pt.id)}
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
                              aria-label="Hapus pasien"
                              className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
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

        <div role="tabpanel" aria-labelledby="admin-tab-soap" hidden={activeTab !== 'soap'}>
          <div className="bg-white/95 border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-extrabold text-slate-800">
                  Arsip &amp; Kontrol Rekam Medis SOAP Seluruh Terapis
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tinjau, cetak PDF, edit, atau tambahkan rekam medis SOAP lintas seluruh mitra
                  fisioterapis.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setEditingSoapId(null);
                  setSoapForm((p) => ({
                    ...p,
                    therapistId: therapists[0]?.id || '',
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
                  }));
                  setShowSoapForm((p) => !p);
                }}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-gradient-to-r from-[#5eb5d7] via-[#43c39b] to-[#34b086] text-white text-xs font-bold shadow-sm cursor-pointer shrink-0"
              >
                {showSoapForm ? (
                  <>
                    <X className="w-4 h-4" />
                    <span>Tutup Form SOAP</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4" />
                    <span>Tambah Dokumen SOAP</span>
                  </>
                )}
              </button>
            </div>

            {showSoapForm && (
              <form
                onSubmit={handleAdminSaveSoap}
                className="p-5 sm:p-6 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-4"
              >
                <h3 className="text-sm font-extrabold text-slate-800">
                  {editingSoapId
                    ? 'Edit Dokumen Rekam Medis SOAP'
                    : 'Formulir Dokumentasi Klinis SOAP Baru'}
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="space-y-1">
                    <label htmlFor="admin-soap-therapist" className="block text-xs font-bold text-slate-700">
                      Terapis Pemeriksa *
                    </label>
                    <select
                      id="admin-soap-therapist"
                      required
                      value={soapForm.therapistId || therapists[0]?.id || ''}
                      onChange={(e) => setSoapForm((p) => ({ ...p, therapistId: e.target.value }))}
                      className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-xl bg-white border border-slate-300 focus:border-[#34b086]"
                    >
                      {therapists.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.full_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1 sm:col-span-2">
                    <label htmlFor="admin-soap-patient" className="block text-xs font-bold text-slate-700">
                      Nama Pasien *
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="admin-soap-patient"
                        type="text"
                        required
                        maxLength={120}
                        value={soapForm.patientName}
                        onChange={(e) => setSoapForm((p) => ({ ...p, patientName: e.target.value }))}
                        placeholder="Ketik nama pasien atau pilih dari daftar..."
                        className="flex-1 px-3.5 py-2.5 min-h-[44px] text-sm rounded-xl bg-white border border-slate-300 focus:border-[#34b086]"
                      />
                      {patients.length > 0 && (
                        <select
                          aria-label="Pilih dari daftar pasien"
                          value={soapForm.patientId}
                          onChange={(e) => {
                            const chosen = patients.find((pt) => pt.id === e.target.value);
                            if (chosen) {
                              const prevCount = medicalRecords.filter(
                                (r) =>
                                  String(r.patient_name || '').trim().toLowerCase() ===
                                  String(chosen.full_name || '').trim().toLowerCase()
                              ).length;
                              setSoapForm((p) => ({
                                ...p,
                                patientId: chosen.id,
                                patientName: chosen.full_name,
                                therapistId: chosen.therapist_id || p.therapistId,
                                serviceName: chosen.service_name || p.serviceName,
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
                    <label htmlFor="admin-soap-date" className="block text-xs font-bold text-slate-700">
                      Tanggal Sesi *
                    </label>
                    <input
                      id="admin-soap-date"
                      type="date"
                      required
                      value={soapForm.sessionDate}
                      onChange={(e) => setSoapForm((p) => ({ ...p, sessionDate: e.target.value }))}
                      className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-xl bg-white border border-slate-300 focus:border-[#34b086]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="space-y-1">
                    <label htmlFor="admin-soap-num" className="block text-xs font-bold text-slate-700">
                      Sesi Ke- <span className="text-[11px] font-normal text-slate-500">(0 jika Sekali Datang)</span>
                    </label>
                    <input
                      id="admin-soap-num"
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

                  <div className="space-y-1">
                    <label htmlFor="admin-soap-srv" className="block text-xs font-bold text-slate-700">
                      Kategori Layanan *
                    </label>
                    <select
                      id="admin-soap-srv"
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
                    <label htmlFor="admin-soap-vas" className="block text-xs font-bold text-slate-700">
                      Skala Nyeri VAS / NRS (0–10): <strong>{soapForm.painScale}/10</strong>
                    </label>
                    <input
                      id="admin-soap-vas"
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
                    <label htmlFor="admin-soap-vital" className="block text-xs font-bold text-slate-700">
                      Tanda Vital (TD / HR / SpO2)
                    </label>
                    <input
                      id="admin-soap-vital"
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
                  <label htmlFor="admin-soap-supporting" className="block text-xs font-bold text-slate-700">
                    Hasil Pemeriksaan Penunjang (MRI / Rontgen / EMG / CT-Scan / Lab)
                  </label>
                  <input
                    id="admin-soap-supporting"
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
                    <label htmlFor="admin-soap-s" className="block text-xs font-bold text-slate-700">
                      S — Subjective (Keluhan &amp; Anamnesis) *
                    </label>
                    <textarea
                      id="admin-soap-s"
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
                    <label htmlFor="admin-soap-o" className="block text-xs font-bold text-slate-700">
                      O — Objective (Pemeriksaan Fisik, ROM, MMT, Tes Khusus) *
                    </label>
                    <textarea
                      id="admin-soap-o"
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
                    <label htmlFor="admin-soap-a" className="block text-xs font-bold text-slate-700">
                      A — Assessment (Diagnosa Fisioterapi / ICF) *
                    </label>
                    <textarea
                      id="admin-soap-a"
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
                    <label htmlFor="admin-soap-p" className="block text-xs font-bold text-slate-700">
                      P — Plan &amp; Intervensi Fisioterapi *
                    </label>
                    <textarea
                      id="admin-soap-p"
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
                  <label htmlFor="admin-soap-hep" className="block text-xs font-bold text-slate-700">
                    Edukasi &amp; Catatan Latihan Mandiri di Rumah (Opsional)
                  </label>
                  <textarea
                    id="admin-soap-hep"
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
                      setEditingSoapId(null);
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

            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={soapSearch}
                  onChange={(e) => setSoapSearch(e.target.value)}
                  placeholder="Cari pasien, layanan, atau diagnosa SOAP..."
                  className="w-full pl-9 pr-3.5 py-2 min-h-[40px] text-xs rounded-xl bg-slate-50 border border-slate-200"
                />
              </div>

              {scopedSoapRecords.length > 0 && (() => {
                const selectedVisibleRecords = scopedSoapRecords.filter((r) =>
                  selectedSoapIds.includes(r.id)
                );
                const allVisibleSelected =
                  scopedSoapRecords.length > 0 &&
                  selectedVisibleRecords.length === scopedSoapRecords.length;
                return (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleToggleSelectAllSoap}
                      className="px-3 py-2 min-h-[38px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                    >
                      {allVisibleSelected ? 'Batal Pilih Semua' : 'Pilih Semua Sesi'}
                    </button>

                    {selectedVisibleRecords.length > 0 && (
                      <button
                        type="button"
                        onClick={() => handleDownloadAdminSoapPdf(selectedVisibleRecords)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold shadow-xs cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Download Terpilih ({selectedVisibleRecords.length} Sesi)</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleDownloadAdminSoapPdf(scopedSoapRecords)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl bg-gradient-to-r from-[#5eb5d7] via-[#43c39b] to-[#34b086] hover:opacity-95 text-white text-xs font-bold shadow-xs cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Download Semua (PDF Batch)</span>
                    </button>
                  </div>
                );
              })()}
            </div>

            {scopedSoapRecords.length === 0 ? (
              <p className="text-xs text-slate-500 py-8 text-center">
                Belum ada dokumen rekam medis SOAP pada filter saat ini.
              </p>
            ) : (
              <div className="space-y-4">
                {scopedSoapRecords.map((rec) => {
                  const author = therapistMap.get(rec.therapist_id);
                  const isPackageRec = isMedicalRecordInPackage(rec, bookings);
                  const isChecked = selectedSoapIds.includes(rec.id);
                  return (
                    <div
                      key={rec.id}
                      className={`p-5 rounded-2xl border space-y-3.5 transition-colors ${
                        isChecked
                          ? 'bg-emerald-50/40 border-emerald-300'
                          : 'bg-slate-50/80 border-slate-200/80'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => handleToggleSelectSoap(rec.id)}
                                aria-label={
                                  isPackageRec
                                    ? `Pilih Sesi Ke-${rec.session_number} ${rec.patient_name} untuk batch PDF`
                                    : `Pilih catatan ${rec.patient_name} ${formatDateID(rec.session_date)} untuk batch PDF`
                                }
                                className="w-4 h-4 accent-[#34b086] rounded cursor-pointer"
                              />
                              <span className="sr-only">Pilih untuk batch</span>
                            </label>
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
                          <p className="text-xs text-slate-500">
                            Terapis Pemeriksa:{' '}
                            <strong>{author?.full_name || 'Mitra Fisioterapis'}</strong>
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              printAdminSoapWindow(
                                rec,
                                author?.full_name || 'Mitra Fisioterapis',
                                author?.str_number || '',
                                isPackageRec
                              )
                            }
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5 text-[#34b086]" />
                            <span>Cetak</span>
                          </button>

                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                const tName = author?.full_name || 'Mitra Fisioterapis';
                                const tStr = author?.str_number || '';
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
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-xs font-bold text-teal-800 cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5 text-[#34b086]" />
                            <span>Download PDF</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setEditingSoapId(rec.id);
                              setSoapForm({
                                therapistId: rec.therapist_id,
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
                            }}
                            aria-label="Edit SOAP"
                            className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-white cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>

                          {confirmDeleteSoapId === rec.id ? (
                            <div className="inline-flex gap-1">
                              <button
                                type="button"
                                onClick={() => handleAdminDeleteSoap(rec.id)}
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
                              aria-label="Hapus SOAP"
                              className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                        <div className="p-3.5 rounded-xl bg-white border border-slate-200/70 space-y-1">
                          <strong className="text-teal-700 block text-[10px] uppercase tracking-wider">
                            Tanda Vital (TD / HR / SpO2)
                          </strong>
                          <p className="text-slate-700 leading-relaxed whitespace-pre-line">
                            {rec.vital_notes || '-'}
                          </p>
                        </div>
                        <div className="p-3.5 rounded-xl bg-white border border-slate-200/70 space-y-1">
                          <strong className="text-teal-700 block text-[10px] uppercase tracking-wider">
                            Hasil Pemeriksaan Penunjang
                          </strong>
                          <p className="text-slate-700 leading-relaxed whitespace-pre-line">
                            {rec.supporting_exam || '-'}
                          </p>
                        </div>
                        <div className="p-3 rounded-xl bg-white border border-slate-200/70">
                          <strong className="text-teal-700 block text-[10px] uppercase">
                            S — Subjective
                          </strong>
                          <p className="text-slate-700 whitespace-pre-line mt-0.5">
                            {rec.soap_subjective}
                          </p>
                        </div>
                        <div className="p-3 rounded-xl bg-white border border-slate-200/70">
                          <strong className="text-teal-700 block text-[10px] uppercase">
                            O — Objective
                          </strong>
                          <p className="text-slate-700 whitespace-pre-line mt-0.5">
                            {rec.soap_objective}
                          </p>
                        </div>
                        <div className="p-3 rounded-xl bg-white border border-slate-200/70">
                          <strong className="text-teal-700 block text-[10px] uppercase">
                            A — Assessment
                          </strong>
                          <p className="text-slate-700 whitespace-pre-line mt-0.5">
                            {rec.soap_assessment}
                          </p>
                        </div>
                        <div className="p-3 rounded-xl bg-white border border-slate-200/70">
                          <strong className="text-teal-700 block text-[10px] uppercase">
                            P — Plan
                          </strong>
                          <p className="text-slate-700 whitespace-pre-line mt-0.5">
                            {rec.soap_plan}
                          </p>
                        </div>
                      </div>

                      {rec.home_program && (
                        <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200/80 text-xs space-y-1">
                          <strong className="text-teal-800 block text-[10px] uppercase">
                            Edukasi &amp; Latihan Mandiri di Rumah
                          </strong>
                          <p className="text-slate-700 whitespace-pre-line">{rec.home_program}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
