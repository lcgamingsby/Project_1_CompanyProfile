import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { BookingModal } from './components/BookingModal';
import { ChatWidget } from './components/ChatWidget';
import { HomePage } from './pages/HomePage';
import {
  ServicesPage,
  BlogPage,
  ContactPage,
  LoginPage,
  TherapistDetailPage,
} from './pages/SubPages';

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
        <Navbar onOpenBooking={handleOpenBooking} />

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
            <Route path="/login" element={<LoginPage onNotify={showToast} />} />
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

        <ChatWidget onOpenBooking={handleOpenBooking} />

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
