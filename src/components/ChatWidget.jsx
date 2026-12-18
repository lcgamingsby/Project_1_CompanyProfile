import React, { useState } from 'react';
import { MessageCircle, X, Send, ShieldCheck } from 'lucide-react';
import { BRAND } from '../data/siteData';
import { detectSqlInjectionAttempt, sanitizeTextInput } from '../lib/securityUtils';

export function ChatWidget({ onOpenBooking }) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([
    {
      from: 'bot',
      text: `Halo! Selamat datang di ${BRAND.shortName}. Ada keluhan nyeri otot, pasca-stroke, atau butuh fisioterapis ke rumah hari ini?`,
    },
  ]);

  const handleSend = (e) => {
    e.preventDefault();
    const cleaned = sanitizeTextInput(input, 400);
    if (!cleaned) return;
    if (detectSqlInjectionAttempt(cleaned)) {
      setMessages((prev) => [
        ...prev,
        {
          from: 'bot',
          text: 'Pesan ditolak oleh sistem keamanan karena mengandung pola karakter tidak aman.',
        },
      ]);
      setInput('');
      return;
    }
    setMessages((prev) => [
      ...prev,
      { from: 'user', text: cleaned },
      {
        from: 'bot',
        text: 'Terima kasih! Tim admin medis kami siap membantu mencarikan fisioterapis ber-STR terdekat di area Anda. Silakan klik tombol "Booking Sesi" di bawah untuk simulasi jadwal.',
      },
    ]);
    setInput('');
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3">
      {open && (
        <div
          role="dialog"
          aria-label={`Asisten Chat ${BRAND.shortName}`}
          className="w-[320px] sm:w-[350px] bg-white border border-slate-200 rounded-3xl shadow-2xl overflow-hidden"
        >
          <div className="bg-gradient-to-r from-sky-600 to-teal-600 p-4 text-white flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center font-extrabold text-sm">
                {BRAND.initials}
              </div>
              <div>
                <div className="font-bold text-sm leading-tight">Care Assistant {BRAND.shortName}</div>
                <div className="text-[10px] text-sky-100 flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                  <span>Online • Konsultasi Cepat (Dummy)</span>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Tutup jendela chat"
              className="p-1.5 rounded-full hover:bg-white/20 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="p-4 h-64 overflow-y-auto bg-slate-50/70 space-y-3 text-xs">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex ${m.from === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 leading-relaxed ${m.from === 'user'
                    ? 'bg-sky-600 text-white rounded-br-sm'
                    : 'bg-white border border-slate-200/80 text-slate-700 rounded-bl-sm shadow-2xs'
                    }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            <div className="pt-1 flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onOpenBooking('Stroke & Saraf');
                }}
                className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-teal-50 text-teal-700 border border-teal-200 hover:bg-teal-100 cursor-pointer"
              >
                Booking Sesi Homecare →
              </button>
            </div>
          </div>

          <form
            onSubmit={handleSend}
            className="p-3 bg-white border-t border-slate-100 flex items-center gap-2"
          >
            <input
              type="text"
              maxLength={400}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Tulis pertanyaan Anda..."
              className="flex-1 text-xs px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:border-sky-600"
            />
            <button
              type="submit"
              aria-label="Kirim pesan"
              className="p-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="relative bg-teal-600 hover:bg-teal-700 text-white p-4 rounded-full shadow-lg transition-transform duration-300 hover:scale-110 cursor-pointer"
        aria-label={`Buka chat ${BRAND.shortName}`}
        aria-expanded={open}
      >
        <MessageCircle className="w-6 h-6" aria-hidden="true" />
      </button>
    </div>
  );
}
