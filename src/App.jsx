import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { BookingModal } from './components/BookingModal';
import { HomePage } from './pages/HomePage';
import {
  ServicesPage,
  BlogPage,
  ContactPage,
  TherapistDetailPage,
} from './pages/SubPages';
import {
  LoginTherapistPage,
  RegisterTherapistPage,
  TherapistDashboardPage,
} from './pages/TherapistAuthPages';
import {
  getActiveTherapistSession,
  subscribeTherapistSession,
} from './lib/therapistAuth';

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

export default function App() {
  const [bookingOpen, setBookingOpen] = useState(false);
  const [selectedService, setSelectedService] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);
  const [currentTherapist, setCurrentTherapist] = useState(null);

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

  const handleOpenBooking = (serviceName = null) => {
    setSelectedService(serviceName);
    setBookingOpen(true);
  };

  const showToast = (msg) => {
    setToastMessage(msg);
  };

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 3500);
    return () => clearTimeout(t);
  }, [toastMessage]);

  return (
    <BrowserRouter>
      <ScrollManager />
      <div className="flex flex-col min-h-screen bg-pastel-page">
        <Navbar onOpenBooking={handleOpenBooking} currentTherapist={currentTherapist} />

        <main className="flex-1">
          <Routes>
            <Route
              path="/"
              element={<HomePage onOpenBooking={handleOpenBooking} onNotify={showToast} />}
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
              element={<TherapistDetailPage onOpenBooking={handleOpenBooking} />}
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
                  onLogoutSuccess={() => setCurrentTherapist(null)}
                  onNotify={showToast}
                />
              }
            />
            <Route
              path="*"
              element={<HomePage onOpenBooking={handleOpenBooking} onNotify={showToast} />}
            />
          </Routes>
        </main>

        <Footer />

        <BookingModal
          isOpen={bookingOpen}
          onClose={() => setBookingOpen(false)}
          initialSelection={selectedService}
          onNotify={showToast}
        />

        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="fixed top-20 right-6 z-50 max-w-sm bg-slate-900 text-white text-xs font-semibold px-4 py-3 rounded-2xl shadow-xl border border-slate-700"
          >
            {toastMessage}
          </div>
        )}
      </div>
    </BrowserRouter>
  );
}
