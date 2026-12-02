import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BrowserRouter, Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ToastViewport, inferToastPayload } from './components/ToastViewport';
import { initNotificationSoundUnlock, playNotificationChime } from './lib/notificationSound';
import {
  startGlobalUserRealtimeHub,
  subscribeRealtimeRowEvent,
} from './lib/globalRealtimeHub';
import { HomePage } from './pages/HomePage';
import {
  ServicesPage,
  BlogPage,
  ContactPage,
  TherapistDetailPage,
} from './pages/SubPages';
import {
  LoginTherapistPage,
  RegisterCustomerPage,
  RegisterTherapistPage,
  TherapistDashboardPage,
  AdminDashboardPage,
  CustomerDashboardPage,
} from './pages/TherapistAuthPages';
import { THERAPISTS } from './data/siteData';
import {
  getActiveTherapistSession,
  logoutTherapist,
  subscribeTherapistSession,
} from './lib/therapistAuth';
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
    const timer = setTimeout(() => {
      ScrollTrigger.refresh();
    }, 120);
    return () => clearTimeout(timer);
  }, [pathname, state]);

  return null;
}

function AppContent() {
  const navigate = useNavigate();
  const [toasts, setToasts] = useState([]);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const [currentTherapist, setCurrentTherapist] = useState(null);
  const [publicTherapists, setPublicTherapists] = useState(THERAPISTS);
  const toastCounterRef = useRef(0);
  const recentMsgRef = useRef({ text: '', at: 0 });
  const pendingModalQueueRef = useRef([]);

  const refreshPublicTherapists = useCallback(async () => {
    const list = await fetchPublicTherapistsDirectory();
    if (Array.isArray(list) && list.length > 0) {
      setPublicTherapists(list);
    }
  }, []);

  useEffect(() => {
    initNotificationSoundUnlock();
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
    getActiveTherapistSession().then((sessionUser) => {
      if (active) setCurrentTherapist(sessionUser);
    });
    const unsubscribe = subscribeTherapistSession((sessionUser) => {
      if (active) setCurrentTherapist(sessionUser);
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
      setTimeout(runAnnounce, delayMs);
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
      if (!normalized.silent) {
        playNotificationChime(normalized.type);
      }
      announceToastForScreenReader(
        normalized.title,
        normalized.message,
        normalized.delayAnnouncementMs
      );
    },
    [announceToastForScreenReader]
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

      // Tahan notifikasi jika sedang ada <dialog> modal terbuka (mis. drawer mobile) agar tidak terlewat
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

  // Aktifkan pusat sinkronisasi & notifikasi real-time lintas sisi tanpa ter-reset oleh render objek profil
  const activeUserId = currentTherapist?.id || null;
  const activeUserRole = currentTherapist?.accountRole || null;
  const activeUserVerified = Boolean(currentTherapist?.isVerified);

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

  // Pengaman Otomatis Sesi Idle (Auto-Logout 30 Menit Tanpa Aktivitas) & Verifikasi Sesi Saat Kembali ke Tab
  useEffect(() => {
    if (!activeUserId) return undefined;

    const IDLE_TIMEOUT_MS = 30 * 60 * 1000;
    let idleTimer = null;
    let lastActivityAt = Date.now();

    const triggerIdleLogout = async () => {
      await logoutTherapist();
      setCurrentTherapist(null);
      showToast({
        type: 'warning',
        title: 'Sesi Diakhiri Otomatis',
        message:
          'Demi keamanan akun dan kerahasiaan data klinis, sesi Anda ditutup otomatis setelah 30 menit tanpa aktivitas.',
      });
      navigate('/login', { replace: true });
    };

    const resetIdleTimer = () => {
      const now = Date.now();
      if (idleTimer && now - lastActivityAt < 3000) return;
      lastActivityAt = now;
      clearTimeout(idleTimer);
      idleTimer = setTimeout(triggerIdleLogout, IDLE_TIMEOUT_MS);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        if (Date.now() - lastActivityAt >= IDLE_TIMEOUT_MS) {
          triggerIdleLogout();
          return;
        }
        resetIdleTimer();
        getActiveTherapistSession().then((validSession) => {
          if (!validSession) {
            setCurrentTherapist(null);
          }
        });
      }
    };

    resetIdleTimer();
    const activityEvents = ['pointerdown', 'keydown', 'scroll', 'touchstart'];
    activityEvents.forEach((evt) =>
      window.addEventListener(evt, resetIdleTimer, { passive: true })
    );
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearTimeout(idleTimer);
      activityEvents.forEach((evt) => window.removeEventListener(evt, resetIdleTimer));
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [activeUserId, navigate, showToast]);

  const handleOpenBooking = useCallback(
    (selection = null) => {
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
    [currentTherapist, navigate, showToast]
  );

  return (
    <div className="flex flex-col min-h-screen bg-pastel-page">
      <Navbar onOpenBooking={handleOpenBooking} currentTherapist={currentTherapist} />

      <main className="flex-1">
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
              <CustomerDashboardPage
                currentTherapist={currentTherapist}
                initialTab="bookings"
                publicTherapists={publicTherapists}
                onAuthUpdate={setCurrentTherapist}
                onLogoutSuccess={() => setCurrentTherapist(null)}
                onNotify={showToast}
              />
            }
          />
          <Route
            path="/portal-pelanggan/lupa-password"
            element={
              <CustomerDashboardPage
                currentTherapist={currentTherapist}
                initialTab="security"
                publicTherapists={publicTherapists}
                onAuthUpdate={setCurrentTherapist}
                onLogoutSuccess={() => setCurrentTherapist(null)}
                onNotify={showToast}
              />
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
              <TherapistDashboardPage
                currentTherapist={currentTherapist}
                initialTab="bookings"
                onAuthUpdate={setCurrentTherapist}
                onLogoutSuccess={() => setCurrentTherapist(null)}
                onNotify={showToast}
                onPublicTherapistsChanged={refreshPublicTherapists}
              />
            }
          />
          <Route
            path="/portal-terapis/cv"
            element={
              <TherapistDashboardPage
                currentTherapist={currentTherapist}
                initialTab="cv"
                onAuthUpdate={setCurrentTherapist}
                onLogoutSuccess={() => setCurrentTherapist(null)}
                onNotify={showToast}
                onPublicTherapistsChanged={refreshPublicTherapists}
              />
            }
          />
          <Route
            path="/portal-admin"
            element={
              <AdminDashboardPage
                currentTherapist={currentTherapist}
                onLogoutSuccess={() => setCurrentTherapist(null)}
                onNotify={showToast}
                onPublicTherapistsChanged={refreshPublicTherapists}
              />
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
      </main>

      <Footer />

      <ToastViewport
        toasts={toasts}
        onDismiss={dismissToast}
        liveAnnouncement={liveAnnouncement}
      />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollManager />
      <AppContent />
    </BrowserRouter>
  );
}
