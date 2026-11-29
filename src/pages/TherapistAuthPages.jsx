import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  User,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  LogOut,
  Stethoscope,
} from 'lucide-react';
import {
  isValidGmailAddress,
  isValidWhatsappNumber,
  registerTherapist,
  loginTherapist,
  logoutTherapist,
} from '../lib/therapistAuth';
import { detectSqlInjectionAttempt } from '../lib/securityUtils';
import { WordReveal, ScrollStaggerGroup, MotionCard } from '../components/WordReveal';

export function RegisterTherapistPage({ currentTherapist, onNotify }) {
  const navigate = useNavigate();

  const fullNameRef = useRef(null);
  const emailRef = useRef(null);
  const whatsappRef = useRef(null);
  const passwordRef = useRef(null);
  const confirmRef = useRef(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (currentTherapist) {
      navigate('/portal-terapis', { replace: true });
    }
  }, [currentTherapist, navigate]);

  const clearFieldError = (field, nextValid) => {
    if (errors[field] && nextValid) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[field];
        return copy;
      });
    }
    if (formError) setFormError('');
  };

  const handleEmailBlur = () => {
    if (email.trim().length > 0 && !isValidGmailAddress(email)) {
      setErrors((prev) => ({
        ...prev,
        email: 'Wajib menggunakan alamat email berakhiran @gmail.com (contoh: nama@gmail.com).',
      }));
    }
  };

  const handleWhatsappBlur = () => {
    if (whatsapp.trim().length > 0 && !isValidWhatsappNumber(whatsapp)) {
      setErrors((prev) => ({
        ...prev,
        whatsapp: 'Masukkan nomor WhatsApp aktif yang valid (9–15 digit angka).',
      }));
    }
  };

  const handlePasswordBlur = () => {
    if (password.length > 0 && password.length < 6) {
      setErrors((prev) => ({
        ...prev,
        password: 'Kata sandi wajib memiliki panjang minimal 6 karakter.',
      }));
    }
    if (confirmPassword.length > 0 && confirmPassword !== password) {
      setErrors((prev) => ({
        ...prev,
        confirmPassword: 'Konfirmasi kata sandi belum sama dengan kata sandi di atas.',
      }));
    }
  };

  const handleConfirmBlur = () => {
    if (confirmPassword.length > 0 && confirmPassword !== password) {
      setErrors((prev) => ({
        ...prev,
        confirmPassword: 'Konfirmasi kata sandi belum sama dengan kata sandi di atas.',
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const nextErrors = {};
    if (!fullName.trim()) {
      nextErrors.fullName = 'Nama lengkap beserta gelar wajib diisi.';
    } else if (detectSqlInjectionAttempt(fullName)) {
      nextErrors.fullName = 'Input mengandung pola karakter terlarang (Anti-SQL Injection aktif).';
    }
    if (detectSqlInjectionAttempt(email)) {
      nextErrors.email = 'Input mengandung pola karakter terlarang (Anti-SQL Injection aktif).';
    } else if (!isValidGmailAddress(email)) {
      nextErrors.email =
        'Wajib menggunakan alamat email berakhiran @gmail.com (contoh: nama@gmail.com).';
    }
    if (detectSqlInjectionAttempt(whatsapp)) {
      nextErrors.whatsapp = 'Input mengandung pola karakter terlarang (Anti-SQL Injection aktif).';
    } else if (!isValidWhatsappNumber(whatsapp)) {
      nextErrors.whatsapp = 'Masukkan nomor WhatsApp aktif yang valid (9–15 digit angka).';
    }
    if (password.length < 6) {
      nextErrors.password = 'Kata sandi wajib memiliki panjang minimal 6 karakter.';
    }
    if (confirmPassword !== password) {
      nextErrors.confirmPassword = 'Konfirmasi kata sandi tidak cocok.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      if (nextErrors.fullName) fullNameRef.current?.focus();
      else if (nextErrors.email) emailRef.current?.focus();
      else if (nextErrors.whatsapp) whatsappRef.current?.focus();
      else if (nextErrors.password) passwordRef.current?.focus();
      else if (nextErrors.confirmPassword) confirmRef.current?.focus();
      return;
    }

    setSubmitting(true);
    setFormError('');

    try {
      const cleanRegisteredEmail = email.trim().toLowerCase();
      const result = await registerTherapist({
        fullName,
        email,
        whatsapp,
        password,
      });

      if (onNotify) {
        onNotify(
          result.requiresEmailVerification
            ? 'Pendaftaran berhasil! Cek kotak masuk Gmail Anda bila perlu verifikasi, lalu silakan masuk.'
            : 'Pendaftaran akun terapis berhasil! Silakan masuk.'
        );
      }

      navigate('/login', {
        replace: true,
        state: {
          registeredEmail: cleanRegisteredEmail,
          requiresEmailVerification: result.requiresEmailVerification,
        },
      });
    } catch (err) {
      setFormError(err.message || 'Terjadi kendala saat mendaftarkan akun.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pt-28 pb-20 bg-transparent min-h-screen flex items-center justify-center px-6">
      <ScrollStaggerGroup className="max-w-lg w-full">
        <MotionCard
          tilt={false}
          className="bg-white/95 border border-slate-200/80 rounded-3xl shadow-xl w-full p-6 sm:p-8 md:p-9 space-y-6"
        >
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50/80 border border-emerald-100 text-[11px] font-bold">
              <ShieldCheck className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
              <span className="text-pastel-gradient">Registrasi Mitra Fisioterapis</span>
            </div>
            <WordReveal
              as="h1"
              className="text-2xl sm:text-3xl font-extrabold text-slate-800"
              stagger={0.06}
              text="Daftar Akun Terapis"
            />
            <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
              Daftarkan akun resmi mitra fisioterapis Kinetra Physio menggunakan email Gmail aktif.
            </p>
          </div>

          {formError && (
            <div
              role="alert"
              className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          <form method="post" action="#daftar-terapis" onSubmit={handleSubmit} className="space-y-4">
            {/* 1. Nama Lengkap (serta Gelar) */}
            <div className="space-y-1.5">
              <label
                htmlFor="signup-fullname"
                className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-wider"
              >
                <User className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
                <span>
                  Nama Lengkap &amp; Gelar <span aria-hidden="true" className="text-rose-500">*</span>
                </span>
              </label>
              <input
                ref={fullNameRef}
                id="signup-fullname"
                name="full_name"
                type="text"
                autoComplete="name"
                enterKeyHint="next"
                maxLength={120}
                required
                placeholder="Contoh: Ftr. Arian Yusuf Saputra, S.Ft."
                value={fullName}
                onChange={(e) => {
                  const v = e.target.value;
                  setFullName(v);
                  clearFieldError('fullName', v.trim().length > 0);
                }}
                aria-invalid={errors.fullName ? 'true' : undefined}
                aria-describedby={errors.fullName ? 'err-signup-fullname' : undefined}
                className="w-full px-4 py-3 min-h-[48px] text-base text-slate-800 rounded-xl bg-slate-50 border border-slate-300 focus:border-[#34b086]"
              />
              {errors.fullName && (
                <p id="err-signup-fullname" role="alert" className="text-xs font-semibold text-rose-600">
                  {errors.fullName}
                </p>
              )}
            </div>

            {/* 2. Email (@gmail.com) */}
            <div className="space-y-1.5">
              <label
                htmlFor="signup-email"
                className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-wider"
              >
                <Mail className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
                <span>
                  Email (@gmail.com) <span aria-hidden="true" className="text-rose-500">*</span>
                </span>
              </label>
              <span id="hint-signup-email" className="block text-[11px] text-slate-500">
                Khusus pendaftaran menggunakan akun Google Mail (<strong>@gmail.com</strong>).
              </span>
              <input
                ref={emailRef}
                id="signup-email"
                name="email"
                type="email"
                autoComplete="username"
                spellCheck={false}
                enterKeyHint="next"
                required
                placeholder="namaterapis@gmail.com"
                value={email}
                onChange={(e) => {
                  const v = e.target.value;
                  setEmail(v);
                  clearFieldError('email', isValidGmailAddress(v));
                }}
                onBlur={handleEmailBlur}
                aria-invalid={errors.email ? 'true' : undefined}
                aria-describedby={
                  errors.email ? 'hint-signup-email err-signup-email' : 'hint-signup-email'
                }
                className="w-full px-4 py-3 min-h-[48px] text-base text-slate-800 rounded-xl bg-slate-50 border border-slate-300 focus:border-[#34b086]"
              />
              {errors.email && (
                <p id="err-signup-email" role="alert" className="text-xs font-semibold text-rose-600">
                  {errors.email}
                </p>
              )}
            </div>

            {/* 3. No. WhatsApp */}
            <div className="space-y-1.5">
              <label
                htmlFor="signup-whatsapp"
                className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-wider"
              >
                <Phone className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
                <span>
                  No. WhatsApp <span aria-hidden="true" className="text-rose-500">*</span>
                </span>
              </label>
              <input
                ref={whatsappRef}
                id="signup-whatsapp"
                name="whatsapp"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                enterKeyHint="next"
                maxLength={20}
                required
                placeholder="Contoh: 081234567890"
                value={whatsapp}
                onChange={(e) => {
                  const v = e.target.value;
                  setWhatsapp(v);
                  clearFieldError('whatsapp', isValidWhatsappNumber(v));
                }}
                onBlur={handleWhatsappBlur}
                aria-invalid={errors.whatsapp ? 'true' : undefined}
                aria-describedby={errors.whatsapp ? 'err-signup-whatsapp' : undefined}
                className="w-full px-4 py-3 min-h-[48px] text-base text-slate-800 rounded-xl bg-slate-50 border border-slate-300 focus:border-[#34b086]"
              />
              {errors.whatsapp && (
                <p id="err-signup-whatsapp" role="alert" className="text-xs font-semibold text-rose-600">
                  {errors.whatsapp}
                </p>
              )}
            </div>

            {/* 4. Kata Sandi (Minimal 6 karakter) */}
            <div className="space-y-1.5">
              <label
                htmlFor="new-password"
                className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-wider"
              >
                <Lock className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
                <span>
                  Kata Sandi <span aria-hidden="true" className="text-rose-500">*</span>
                </span>
              </label>
              <span id="hint-signup-password" className="block text-[11px] text-slate-500">
                Minimal panjang <strong>6 karakter</strong>.
              </span>
              <div className="relative">
                <input
                  ref={passwordRef}
                  id="new-password"
                  name="new-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  minLength={6}
                  enterKeyHint="next"
                  required
                  placeholder="Minimal 6 karakter"
                  value={password}
                  onChange={(e) => {
                    const v = e.target.value;
                    setPassword(v);
                    clearFieldError('password', v.length >= 6);
                    if (confirmPassword && v === confirmPassword) {
                      clearFieldError('confirmPassword', true);
                    }
                  }}
                  onBlur={handlePasswordBlur}
                  aria-invalid={errors.password ? 'true' : undefined}
                  aria-describedby={
                    errors.password
                      ? 'hint-signup-password err-signup-password'
                      : 'hint-signup-password'
                  }
                  className="w-full pl-4 pr-12 py-3 min-h-[48px] text-base text-slate-800 rounded-xl bg-slate-50 border border-slate-300 focus:border-[#34b086]"
                />
                <button
                  type="button"
                  aria-pressed={showPassword}
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  aria-describedby="warn-show-password"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200/70 transition-colors cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
                <span id="warn-show-password" className="visually-hidden">
                  Peringatan: tombol ini menampilkan teks kata sandi di layar.
                </span>
              </div>
              {errors.password && (
                <p id="err-signup-password" role="alert" className="text-xs font-semibold text-rose-600">
                  {errors.password}
                </p>
              )}
            </div>

            {/* 5. Konfirmasi Kata Sandi */}
            <div className="space-y-1.5">
              <label
                htmlFor="confirm-password"
                className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-wider"
              >
                <Lock className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
                <span>
                  Konfirmasi Kata Sandi <span aria-hidden="true" className="text-rose-500">*</span>
                </span>
              </label>
              <div className="relative">
                <input
                  ref={confirmRef}
                  id="confirm-password"
                  name="confirm-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  minLength={6}
                  enterKeyHint="done"
                  required
                  placeholder="Ulangi kata sandi Anda"
                  value={confirmPassword}
                  onChange={(e) => {
                    const v = e.target.value;
                    setConfirmPassword(v);
                    clearFieldError('confirmPassword', v.length >= 6 && v === password);
                  }}
                  onBlur={handleConfirmBlur}
                  aria-invalid={errors.confirmPassword ? 'true' : undefined}
                  aria-describedby={errors.confirmPassword ? 'err-signup-confirm' : undefined}
                  className="w-full pl-4 pr-12 py-3 min-h-[48px] text-base text-slate-800 rounded-xl bg-slate-50 border border-slate-300 focus:border-[#34b086]"
                />
                <button
                  type="button"
                  aria-pressed={showConfirmPassword}
                  aria-label={
                    showConfirmPassword
                      ? 'Sembunyikan konfirmasi kata sandi'
                      : 'Tampilkan konfirmasi kata sandi'
                  }
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200/70 transition-colors cursor-pointer"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {errors.confirmPassword && (
                <p id="err-signup-confirm" role="alert" className="text-xs font-semibold text-rose-600">
                  {errors.confirmPassword}
                </p>
              )}
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 min-h-[48px] rounded-xl bg-gradient-to-r from-[#5eb5d7] via-[#43c39b] to-[#34b086] hover:opacity-95 active:scale-[0.98] disabled:opacity-60 text-white text-sm font-bold shadow-md transition-all cursor-pointer"
              >
                {submitting ? 'Memproses Pendaftaran...' : 'Daftar Akun Terapis'}
              </button>
            </div>
          </form>

          <div className="pt-3 border-t border-slate-100 text-center space-y-2 text-xs text-slate-500">
            <p>
              Sudah memiliki akun mitra?{' '}
              <Link to="/login" className="text-pastel-gradient font-bold hover:underline">
                Masuk sebagai Terapis
              </Link>
            </p>
            <p>
              <Link to="/" className="text-slate-400 hover:text-slate-600 font-semibold">
                ← Kembali ke Beranda
              </Link>
            </p>
          </div>
        </MotionCard>
      </ScrollStaggerGroup>
    </div>
  );
}

export function LoginTherapistPage({ currentTherapist, onAuthSuccess, onNotify }) {
  const navigate = useNavigate();
  const location = useLocation();
  const emailRef = useRef(null);
  const passwordRef = useRef(null);

  const [email, setEmail] = useState(() => location.state?.registeredEmail || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isVerifiedRedirect = new URLSearchParams(location.search).get('verified') === '1';

  const registrationSuccessBanner = isVerifiedRedirect
    ? 'Verifikasi email berhasil! Akun terapis Anda sudah aktif, silakan masuk menggunakan email dan kata sandi Anda.'
    : location.state?.registeredEmail
      ? location.state?.requiresEmailVerification
        ? `Pendaftaran berhasil untuk ${location.state.registeredEmail}! Silakan konfirmasi tautan di kotak masuk Gmail Anda terlebih dahulu (bila diminta), lalu masuk di bawah ini.`
        : `Pendaftaran akun berhasil! Silakan masuk menggunakan email ${location.state.registeredEmail} dan kata sandi Anda.`
      : '';

  useEffect(() => {
    if (currentTherapist) {
      navigate('/portal-terapis', { replace: true });
    }
  }, [currentTherapist, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    let hasErr = false;
    if (detectSqlInjectionAttempt(email)) {
      setEmailError('Input ditolak oleh proteksi keamanan Anti-SQL Injection.');
      emailRef.current?.focus();
      hasErr = true;
    } else if (!isValidGmailAddress(email)) {
      setEmailError('Gunakan alamat email @gmail.com yang terdaftar.');
      emailRef.current?.focus();
      hasErr = true;
    }
    if (password.length < 6) {
      setPasswordError('Kata sandi minimal terdiri dari 6 karakter.');
      if (!hasErr) passwordRef.current?.focus();
      hasErr = true;
    }
    if (hasErr) return;

    setSubmitting(true);
    setFormError('');

    try {
      const userProfile = await loginTherapist({ email, password });
      if (onAuthSuccess) onAuthSuccess(userProfile);
      if (onNotify) {
        onNotify(`Selamat datang kembali, ${userProfile.fullName}!`);
      }
      navigate('/portal-terapis');
    } catch (err) {
      setFormError(err.message || 'Gagal masuk ke akun terapis.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pt-28 pb-20 bg-transparent min-h-screen flex items-center justify-center px-6">
      <ScrollStaggerGroup className="max-w-md w-full">
        <MotionCard
          tilt={false}
          className="bg-white/95 border border-slate-200/80 rounded-3xl shadow-xl w-full p-6 sm:p-8 space-y-6"
        >
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50/80 border border-emerald-100 text-[11px] font-bold">
              <ShieldCheck className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
              <span className="text-pastel-gradient">Portal Resmi Mitra Fisioterapis STR</span>
            </div>
            <WordReveal
              as="h1"
              className="text-2xl font-extrabold text-slate-800"
              stagger={0.06}
              text="Masuk sebagai Terapis"
            />
            <p className="text-xs text-slate-500 leading-relaxed">
              Kelola jadwal kunjungan homecare, asesmen pasien, dan dokumentasi rekam medis digital
              Kinetra Physio.
            </p>
          </div>

          {registrationSuccessBanner && !formError && (
            <div
              role="status"
              className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-start gap-2.5"
            >
              <CheckCircle2 className="w-4 h-4 text-[#34b086] shrink-0 mt-0.5" aria-hidden="true" />
              <span>{registrationSuccessBanner}</span>
            </div>
          )}

          {formError && (
            <div
              role="alert"
              className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          <form method="post" action="#login-terapis" onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="signin-email"
                className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-wider"
              >
                <Mail className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
                <span>
                  Email (@gmail.com) <span aria-hidden="true" className="text-rose-500">*</span>
                </span>
              </label>
              <input
                ref={emailRef}
                id="signin-email"
                name="email"
                type="email"
                autoComplete="username"
                spellCheck={false}
                enterKeyHint="next"
                required
                placeholder="namaterapis@gmail.com"
                value={email}
                onChange={(e) => {
                  const v = e.target.value;
                  setEmail(v);
                  if (emailError && isValidGmailAddress(v)) setEmailError('');
                  if (formError) setFormError('');
                }}
                onBlur={() => {
                  if (email.trim().length > 0 && !isValidGmailAddress(email)) {
                    setEmailError('Gunakan alamat email @gmail.com yang terdaftar.');
                  }
                }}
                aria-invalid={emailError ? 'true' : undefined}
                aria-describedby={emailError ? 'err-signin-email' : undefined}
                className="w-full px-4 py-3 min-h-[48px] text-base text-slate-800 rounded-xl bg-slate-50 border border-slate-300 focus:border-[#34b086]"
              />
              {emailError && (
                <p id="err-signin-email" role="alert" className="text-xs font-semibold text-rose-600">
                  {emailError}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="current-password"
                className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-wider"
              >
                <Lock className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
                <span>
                  Kata Sandi <span aria-hidden="true" className="text-rose-500">*</span>
                </span>
              </label>
              <div className="relative">
                <input
                  ref={passwordRef}
                  id="current-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  minLength={6}
                  enterKeyHint="done"
                  required
                  placeholder="Minimal 6 karakter"
                  value={password}
                  onChange={(e) => {
                    const v = e.target.value;
                    setPassword(v);
                    if (passwordError && v.length >= 6) setPasswordError('');
                    if (formError) setFormError('');
                  }}
                  onBlur={() => {
                    if (password.length > 0 && password.length < 6) {
                      setPasswordError('Kata sandi minimal terdiri dari 6 karakter.');
                    }
                  }}
                  aria-invalid={passwordError ? 'true' : undefined}
                  aria-describedby={passwordError ? 'err-signin-password' : undefined}
                  className="w-full pl-4 pr-12 py-3 min-h-[48px] text-base text-slate-800 rounded-xl bg-slate-50 border border-slate-300 focus:border-[#34b086]"
                />
                <button
                  type="button"
                  aria-pressed={showPassword}
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200/70 transition-colors cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {passwordError && (
                <p id="err-signin-password" role="alert" className="text-xs font-semibold text-rose-600">
                  {passwordError}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 min-h-[48px] rounded-xl bg-gradient-to-r from-[#5eb5d7] via-[#43c39b] to-[#34b086] hover:opacity-95 active:scale-[0.98] disabled:opacity-60 text-white text-sm font-bold shadow-md transition-all cursor-pointer"
            >
              {submitting ? 'Memverifikasi Akun...' : 'Masuk Portal Terapis'}
            </button>
          </form>

          <div className="pt-3 border-t border-slate-100 text-center space-y-2 text-xs text-slate-500">
            <p>
              Belum memiliki akun mitra terapis?{' '}
              <Link to="/daftar-terapis" className="text-pastel-gradient font-bold hover:underline">
                Daftar Akun Sekarang
              </Link>
            </p>
            <p>
              <Link to="/" className="text-slate-400 hover:text-slate-600 font-semibold">
                ← Kembali ke Beranda
              </Link>
            </p>
          </div>
        </MotionCard>
      </ScrollStaggerGroup>
    </div>
  );
}

export function TherapistDashboardPage({ currentTherapist, onLogoutSuccess, onNotify }) {
  const navigate = useNavigate();

  useEffect(() => {
    if (!currentTherapist) {
      navigate('/login', { replace: true });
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

  if (!currentTherapist) {
    return null;
  }

  const handleLogout = async () => {
    await logoutTherapist();
    if (onLogoutSuccess) onLogoutSuccess();
    if (onNotify) onNotify('Anda telah keluar dari Portal Terapis.');
    navigate('/login');
  };

  return (
    <div className="pt-28 pb-20 bg-transparent min-h-screen px-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <ScrollStaggerGroup>
          <MotionCard
            tilt={false}
            className="bg-white/95 border border-slate-200/80 rounded-3xl p-6 sm:p-8 md:p-10 shadow-sm space-y-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-6">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50/80 border border-emerald-200/70 text-xs font-bold">
                  <Stethoscope className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
                  <span className="text-pastel-gradient">Dashboard Mitra Fisioterapis</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-800">
                  {currentTherapist.fullName}
                </h1>
                <p className="text-xs text-slate-500">Sesi akun mitra fisioterapis aktif</p>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl border border-rose-200 bg-rose-50/70 hover:bg-rose-100/80 text-rose-700 text-xs sm:text-sm font-bold transition-colors cursor-pointer shrink-0"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>Keluar Akun</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-2xl bg-slate-50/90 border border-slate-200/80 space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                  Email Terdaftar
                </span>
                <p className="text-sm font-bold text-slate-800 break-all">{currentTherapist.email}</p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50/90 border border-slate-200/80 space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                  Nomor WhatsApp
                </span>
                <p className="text-sm font-bold text-slate-800 font-mono">
                  {currentTherapist.whatsapp}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50/90 border border-slate-200/80 space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                  Status Akun Mitra
                </span>
                <p className="text-sm font-bold text-[#34b086]">
                  {currentTherapist.isVerified ? 'STR Terverifikasi' : 'Aktif · Menunggu Verifikasi STR'}
                </p>
              </div>
            </div>
          </MotionCard>
        </ScrollStaggerGroup>
      </div>
    </div>
  );
}
