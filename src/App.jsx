import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { BrowserRouter, Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { FullPageLoading } from './components/LoadingIndicators';
import { ToastViewport, inferToastPayload } from './components/ToastViewport';
import { initNotificationSoundUnlock, playNotificationChime } from './lib/notificationSound';
import { DashboardDrawerProvider } from './lib/dashboardDrawerContext';
import {
  NotificationHistoryProvider,
  useNotificationHistory,
} from './lib/notificationHistoryContext';
import {
  startGlobalUserRealtimeHub,
  subscribeRealtimeRowEvent,
} from './lib/globalRealtimeHub';
import { HomePage } from './pages/HomePage';

const loadSubPages = () => import('./pages/SubPages');

const ServicesPage = lazy(() =>
  loadSubPages().then((m) => ({ default: m.ServicesPage }))
);
const BlogPage = lazy(() =>
  loadSubPages().then((m) => ({ default: m.BlogPage }))
);
const ContactPage = lazy(() =>
  loadSubPages().then((m) => ({ default: m.ContactPage }))
);
const TherapistDetailPage = lazy(() =>
  loadSubPages().then((m) => ({ default: m.TherapistDetailPage }))
);
const loadAuthPages = () => import('./pages/TherapistAuthPages');

const LoginTherapistPage = lazy(() =>
  loadAuthPages().then((m) => ({ default: m.LoginTherapistPage }))
);
const RegisterCustomerPage = lazy(() =>
  loadAuthPages().then((m) => ({ default: m.RegisterCustomerPage }))
);
const RegisterTherapistPage = lazy(() =>
  loadAuthPages().then((m) => ({ default: m.RegisterTherapistPage }))
);
const TherapistDashboardPage = lazy(() =>
  import('./pages/TherapistDashboardPage').then((m) => ({ default: m.TherapistDashboardPage }))
);
const AdminDashboardPage = lazy(() =>
  import('./pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const CustomerDashboardPage = lazy(() =>
  import('./pages/CustomerDashboardPage').then((m) => ({ default: m.CustomerDashboardPage }))
);
import {
  getActiveTherapistSession,
  logoutTherapist,
  subscribeTherapistSession,
} from './lib/therapistAuth';
import {
  SESSION_MAX_IDLE_MS,
  isUserIdleExpired,
  recordUserActivityTimestamp,
} from './lib/securityUtils';
import {
  fetchPublicTherapistsDirectory,
  subscribePublicTherapistsRealtime,
} from './lib/therapistPortalApi';

gsap.registerPlugin(ScrollTrigger);

function ScrollManager() {
  const { pathname, state } = useLocation();

  useEffect(() => {
    if (!state?.scrollTo) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
    const rafId = requestAnimationFrame(() => {
      if (ScrollTrigger.getAll().length > 0) {
        ScrollTrigger.refresh();
      }
    });
    return () => cancelAnimationFrame(rafId);
  }, [pathname, state]);

  return null;
}

function AppContent() {
  const navigate = useNavigate();
  const [toasts, setToasts] = useState([]);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const [currentTherapist, setCurrentTherapist] = useState(null);
  const [authInitializing, setAuthInitializing] = useState(true);
  const [publicTherapists, setPublicTherapists] = useState([]);
  const { addNotification, setActiveUserId } = useNotificationHistory();
  const toastCounterRef = useRef(0);
  const recentMsgRef = useRef({ text: '', at: 0 });
  const pendingModalQueueRef = useRef([]);
  const announceTimersRef = useRef(new Set());

  useEffect(() => {
    const timers = announceTimersRef.current;
    return () => {
      timers.forEach((id) => clearTimeout(id));
      timers.clear();
    };
  }, []);

  const refreshPublicTherapists = useCallback(async () => {
    const list = await fetchPublicTherapistsDirectory();
    if (Array.isArray(list)) {
      setPublicTherapists(list);
    }
  }, []);

  useEffect(() => {
    initNotificationSoundUnlock();
    if (typeof window === 'undefined') return undefined;
    if (typeof window.requestIdleCallback === 'function') {
      const idleId = window.requestIdleCallback(() => {
        loadAuthPages().catch(() => { });
        loadSubPages().catch(() => {});
      }, { timeout: 1200 });
      return () => window.cancelIdleCallback?.(idleId);
    }
    return () => clearTimeout(setTimeout(() => {
        loadAuthPages().catch(() => { });
        loadSubPages().catch(() => { });
      }, 600));
  }, []);

  useEffect(() => {
    refreshPublicTherapists();
    const unsubPublic = subscribePublicTherapistsRealtime(() => {
      refreshPublicTherapists();
    });
    const unsubRowEvents = subscribeRealtimeRowEvent(({ table }) => {
      if (table === 'therapist_cvs' || table === 'therapist_availability') {
        refreshPublicTherapists();
      }
    });

    return () => {
      unsubPublic();
      unsubRowEvents();
    };
  }, [refreshPublicTherapists]);

  useEffect(() => {
    let active = true;
    getActiveTherapistSession()
      .then((sessionUser) => {
        if (active) setCurrentTherapist(sessionUser);
      })
      .finally(() => {
        if (active) setAuthInitializing(false);
      });
    const unsubscribe = subscribeTherapistSession((sessionUser) => {
      if (active) {
        setCurrentTherapist(sessionUser);
        setAuthInitializing(false);
      }
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const announceToastForScreenReader = useCallback((title, message, delayMs = 0) => {
    const announcementText = `${title}. ${message}`;
    const runAnnounce = () => {
      if (typeof document !== 'undefined' && typeof document.ariaNotify === 'function') {
        document.ariaNotify(announcementText);
      } else {
        setLiveAnnouncement(announcementText);
      }
    };
    if (delayMs > 0) {
      const timerId = setTimeout(() => {
        announceTimersRef.current.delete(timerId);
        runAnnounce();
      }, delayMs);
      announceTimersRef.current.add(timerId);
    } else {
      runAnnounce();
    }
  }, []);

  const commitToastItem = useCallback(
    (normalized) => {
      toastCounterRef.current += 1;
      const newToast = {
        id: `${Date.now()}-${toastCounterRef.current}`,
        ...normalized,
      };
      setToasts((prev) => [...prev.slice(-3), newToast]);
      addNotification(newToast);
      if (!normalized.silent) {
        playNotificationChime(normalized.type);
      }
      announceToastForScreenReader(
        normalized.title,
        normalized.message,
        normalized.delayAnnouncementMs
      );
    },
    [addNotification, announceToastForScreenReader]
  );

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (input, extraOptions) => {
      const normalized = inferToastPayload(input, extraOptions);
      if (!normalized || !normalized.message) return;

      const dedupeKey = `${normalized.type}:${normalized.message}`;
      const now = Date.now();
      if (recentMsgRef.current.text === dedupeKey && now - recentMsgRef.current.at < 1200) {
        return;
      }
      recentMsgRef.current = { text: dedupeKey, at: now };

      if (typeof document !== 'undefined' && document.querySelector('dialog:modal')) {
        pendingModalQueueRef.current.push(normalized);
        return;
      }

      commitToastItem(normalized);
    },
    [commitToastItem]
  );

  useEffect(() => {
    const flushPendingAfterDialogClose = () => {
      if (!document.querySelector('dialog:modal') && pendingModalQueueRef.current.length > 0) {
        const queued = pendingModalQueueRef.current.splice(0);
        queued.forEach((item) => commitToastItem(item));
      }
    };
    document.addEventListener('close', flushPendingAfterDialogClose, true);
    return () => document.removeEventListener('close', flushPendingAfterDialogClose, true);
  }, [commitToastItem]);

  const activeUserId = currentTherapist?.id || null;
  const activeUserRole = currentTherapist?.accountRole || null;
  const activeUserVerified = Boolean(currentTherapist?.isVerified);

  useEffect(() => {
    setActiveUserId(activeUserId);
  }, [activeUserId, setActiveUserId]);

  useEffect(() => {
    if (!activeUserId || !activeUserRole) return undefined;
    const stopHub = startGlobalUserRealtimeHub(
      activeUserId,
      activeUserRole,
      activeUserVerified,
      showToast
    );
    return () => stopHub();
  }, [activeUserId, activeUserRole, showToast]);

  useEffect(() => {
    if (!activeUserId) return undefined;

    let stopped = false;
    let idleTimer = null;

    const triggerForcedLogout = async (title, message) => {
      if (stopped) return;
      stopped = true;
      await logoutTherapist();
      setCurrentTherapist(null);
      showToast({
        type: 'warning',
        title,
        message,
      });
      navigate('/login', { replace: true });
    };

    const checkSessionAndIdle = async () => {
      if (stopped) return;
      if (isUserIdleExpired(activeUserId)) {
        await triggerForcedLogout(
          'Sesi Berakhir Otomatis (1 Hari)',
          'Sesi akun Anda ditutup otomatis karena tidak ada aktivitas selama lebih dari 1 hari (24 jam).'
        );
        return;
      }
      const validSession = await getActiveTherapistSession();
      if (!validSession && !stopped) {
        await triggerForcedLogout(
          'Sesi Akun Dihentikan',
          'Akun atau sesi autentikasi Anda sudah tidak tersedia di server. Silakan masuk kembali.'
        );
      }
    };

    const scheduleIdleCheck = (forceWrite = false) => {
      recordUserActivityTimestamp(activeUserId, forceWrite);
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        checkSessionAndIdle();
      }, SESSION_MAX_IDLE_MS + 1000);
    };

    const handleUserActivity = () => {
      if (isUserIdleExpired(activeUserId)) {
        triggerForcedLogout(
          'Sesi Berakhir Otomatis (1 Hari)',
          'Sesi akun Anda ditutup otomatis karena tidak ada aktivitas selama lebih dari 1 hari (24 jam).'
        );
        return;
      }
      scheduleIdleCheck(false);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        checkSessionAndIdle();
      }
    };

    const handleAccountDeleted = () => {
      triggerForcedLogout(
        'Akun Telah Dihapus',
        'Akun Anda telah dihapus dari sistem. Sesi aktif dihentikan otomatis.'
      );
    };

    if (isUserIdleExpired(activeUserId)) {
      triggerForcedLogout(
        'Sesi Berakhir Otomatis (1 Hari)',
        'Sesi akun Anda ditutup otomatis karena tidak ada aktivitas selama lebih dari 1 hari (24 jam).'
      );
      return undefined;
    }

    scheduleIdleCheck(true);

    const heartbeatInterval = setInterval(checkSessionAndIdle, 60 * 1000);
    const activityEvents = ['pointerdown', 'keydown', 'scroll', 'touchstart'];
    activityEvents.forEach((evt) =>
      window.addEventListener(evt, handleUserActivity, { passive: true })
    );
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('kinetra:account-deleted', handleAccountDeleted);

    return () => {
      stopped = true;
      clearTimeout(idleTimer);
      clearInterval(heartbeatInterval);
      activityEvents.forEach((evt) => window.removeEventListener(evt, handleUserActivity));
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('kinetra:account-deleted', handleAccountDeleted);
    };
  }, [activeUserId, navigate, showToast]);

  const handleOpenBooking = useCallback(
    (selection = null) => {
      if (selection && typeof selection === 'string') {
        const matchedTherapist = publicTherapists.find(
          (t) => String(t.name || '').trim().toLowerCase() === selection.trim().toLowerCase()
        );
        if (matchedTherapist?.availabilityStatus === 'leave') {
          showToast({
            type: 'warning',
            title: 'Fisioterapis Sedang Cuti / Libur',
            message: `${matchedTherapist.name} sedang mengambil cuti/libur dan tidak dapat dipesan saat ini.`,
          });
          return;
        }
      }

      if (!currentTherapist) {
        showToast({
          type: 'info',
          title: 'Login Diperlukan untuk Pemesanan',
          message:
            'Silakan masuk ke akun pelanggan (atau daftar akun terlebih dahulu) untuk memesan jadwal fisioterapi.',
        });
        navigate('/login', {
          state: {
            fromBooking: true,
            preselectedBooking: selection,
          },
        });
        return;
      }

      navigate('/portal-pelanggan', {
        state: {
          openBookingForm: true,
          preselectedBooking: selection,
        },
      });
    },
    [currentTherapist, navigate, publicTherapists, showToast]
  );

  return (
    <DashboardDrawerProvider>
      <div className="flex flex-col min-h-screen bg-pastel-page">
        <Navbar onOpenBooking={handleOpenBooking} currentTherapist={currentTherapist} />

        <main className="flex-1">
          <Suspense fallback={<FullPageLoading label="Memuat halaman..." />}>
            <Routes>
              <Route
                path="/"
                element={
                  <HomePage
                    therapists={publicTherapists}
                    onOpenBooking={handleOpenBooking}
                    onNotify={showToast}
                  />
                }
              />
              <Route
                path="/layanan"
                element={<ServicesPage onOpenBooking={handleOpenBooking} />}
              />
              <Route
                path="/layanan/:slug"
                element={<ServicesPage onOpenBooking={handleOpenBooking} />}
              />
              <Route
                path="/terapis/:slug"
                element={
                  <TherapistDetailPage
                    therapists={publicTherapists}
                    onOpenBooking={handleOpenBooking}
                  />
                }
              />
              <Route path="/blog" element={<BlogPage onOpenBooking={handleOpenBooking} />} />
              <Route path="/blog/:slug" element={<BlogPage onOpenBooking={handleOpenBooking} />} />
              <Route path="/contact" element={<ContactPage onNotify={showToast} />} />
              <Route
                path="/login"
                element={
                  <LoginTherapistPage
                    currentTherapist={currentTherapist}
                    onAuthSuccess={setCurrentTherapist}
                    onNotify={showToast}
                  />
                }
              />
              <Route
                path="/login-pelanggan"
                element={
                  <LoginTherapistPage
                    currentTherapist={currentTherapist}
                    onAuthSuccess={setCurrentTherapist}
                    onNotify={showToast}
                  />
                }
              />
              <Route
                path="/daftar-pelanggan"
                element={
                  <RegisterCustomerPage
                    currentTherapist={currentTherapist}
                    onNotify={showToast}
                  />
                }
              />
              <Route
                path="/portal-pelanggan"
                element={
                  authInitializing ? (
                    <FullPageLoading label="Memeriksa sesi akun..." />
                  ) : (
                    <CustomerDashboardPage
                      currentTherapist={currentTherapist}
                      initialTab="bookings"
                      publicTherapists={publicTherapists}
                      onAuthUpdate={setCurrentTherapist}
                      onLogoutSuccess={() => setCurrentTherapist(null)}
                      onNotify={showToast}
                    />
                  )
                }
              />
              <Route
                path="/portal-pelanggan/lupa-password"
                element={
                  authInitializing ? (
                    <FullPageLoading label="Memeriksa sesi akun..." />
                  ) : (
                    <CustomerDashboardPage
                      currentTherapist={currentTherapist}
                      initialTab="security"
                      publicTherapists={publicTherapists}
                      onAuthUpdate={setCurrentTherapist}
                      onLogoutSuccess={() => setCurrentTherapist(null)}
                      onNotify={showToast}
                    />
                  )
                }
              />
              <Route
                path="/daftar-terapis"
                element={
                  <RegisterTherapistPage
                    currentTherapist={currentTherapist}
                    onAuthSuccess={setCurrentTherapist}
                    onNotify={showToast}
                  />
                }
              />
              <Route
                path="/register"
                element={
                  <RegisterTherapistPage
                    currentTherapist={currentTherapist}
                    onAuthSuccess={setCurrentTherapist}
                    onNotify={showToast}
                  />
                }
              />
              <Route
                path="/portal-terapis"
                element={
                  authInitializing ? (
                    <FullPageLoading label="Memeriksa sesi akun..." />
                  ) : (
                    <TherapistDashboardPage
                      currentTherapist={currentTherapist}
                      initialTab="bookings"
                      onAuthUpdate={setCurrentTherapist}
                      onLogoutSuccess={() => setCurrentTherapist(null)}
                      onNotify={showToast}
                      onPublicTherapistsChanged={refreshPublicTherapists}
                    />
                  )
                }
              />
              <Route
                path="/portal-terapis/cv"
                element={
                  authInitializing ? (
                    <FullPageLoading label="Memeriksa sesi akun..." />
                  ) : (
                    <TherapistDashboardPage
                      currentTherapist={currentTherapist}
                      initialTab="cv"
                      onAuthUpdate={setCurrentTherapist}
                      onLogoutSuccess={() => setCurrentTherapist(null)}
                      onNotify={showToast}
                      onPublicTherapistsChanged={refreshPublicTherapists}
                    />
                  )
                }
              />
              <Route
                path="/portal-admin"
                element={
                  authInitializing ? (
                    <FullPageLoading label="Memeriksa sesi akun..." />
                  ) : (
                    <AdminDashboardPage
                      currentTherapist={currentTherapist}
                      onLogoutSuccess={() => setCurrentTherapist(null)}
                      onNotify={showToast}
                      onPublicTherapistsChanged={refreshPublicTherapists}
                    />
                  )
                }
              />
              <Route
                path="*"
                element={
                  <HomePage
                    therapists={publicTherapists}
                    onOpenBooking={handleOpenBooking}
                    onNotify={showToast}
                  />
                }
              />
            </Routes>
          </Suspense>
        </main>

        <Footer />

        <ToastViewport
          toasts={toasts}
          onDismiss={dismissToast}
          liveAnnouncement={liveAnnouncement}
        />
      </div>
    </DashboardDrawerProvider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <NotificationHistoryProvider>
        <ScrollManager />
        <AppContent />
      </NotificationHistoryProvider>
    </BrowserRouter>
  );
}
