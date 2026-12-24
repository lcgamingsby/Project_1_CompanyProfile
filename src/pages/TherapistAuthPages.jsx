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
  Smartphone,
} from 'lucide-react';
import {
  completeEmailVerificationFromUrl,
  getPortalPathForRole,
  isValidGmailAddress,
  isValidWhatsappNumber,
  registerCustomer,
  registerTherapist,
  loginTherapist,
  logoutTherapist,
  resendAccountVerificationEmail,
  verifyLoginTotpCode,
} from '../lib/therapistAuth';
import {
  detectSqlInjectionAttempt,
  evaluatePasswordStrength,
  validateNewPasswordSecurity,
} from '../lib/securityUtils';
import { PasswordStrengthChecklist } from '../components/PasswordStrengthChecklist';
import { WordReveal, ScrollStaggerGroup, MotionCard } from '../components/WordReveal';

export function RegisterTherapistPage({ currentTherapist, onNotify }) {
  const navigate = useNavigate();
  const mountedAtRef = useRef(Date.now());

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

  const [mfaChallenge, setMfaChallenge] = useState(null);
  const [totpCode, setTotpCode] = useState('');
  const [verifyingTotp, setVerifyingTotp] = useState(false);

  useEffect(() => {
    if (currentTherapist) {
      navigate(getPortalPathForRole(currentTherapist.accountRole), { replace: true });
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
    if (password.length > 0) {
      try {
        validateNewPasswordSecurity(password, { email, fullName });
      } catch (err) {
        setErrors((prev) => ({
          ...prev,
          password: err.message,
        }));
      }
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
    if (Date.now() - mountedAtRef.current < 300) {
      setFormError('Permintaan otomatis terdeteksi terlalu cepat. Silakan ulangi sebentar lagi.');
      return;
    }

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
    try {
      validateNewPasswordSecurity(password, { email, fullName });
    } catch (secErr) {
      nextErrors.password = secErr.message;
    }
    if (confirmPassword !== password) {
      nextErrors.confirmPassword = 'Konfirmasi kata sandi tidak cocok.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      const firstErr =
        nextErrors.fullName ||
        nextErrors.email ||
        nextErrors.whatsapp ||
        nextErrors.password ||
        nextErrors.confirmPassword;
      if (nextErrors.fullName) fullNameRef.current?.focus();
      else if (nextErrors.email) emailRef.current?.focus();
      else if (nextErrors.whatsapp) whatsappRef.current?.focus();
      else if (nextErrors.password) passwordRef.current?.focus();
      else if (nextErrors.confirmPassword) confirmRef.current?.focus();
      if (onNotify && firstErr) {
        onNotify({
          type: 'error',
          title: 'Periksa Isian Form Pendaftaran',
          message: firstErr,
          delayAnnouncementMs: 220,
        });
      }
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
      const msg = err.message || 'Terjadi kendala saat mendaftarkan akun.';
      setFormError(msg);
      if (onNotify) {
        onNotify({ type: 'error', title: 'Pendaftaran Gagal', message: msg });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="route-fade-enter pt-28 pb-20 bg-transparent min-h-screen flex items-center justify-center px-6">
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

            <div className="space-y-1.5">
              <label
                htmlFor="signup-email"
                className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-wider"
              >
                <Mail className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
                <span>
                  Email <span aria-hidden="true" className="text-rose-500">*</span>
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
                placeholder="namaanda@gmail.com"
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

            <div className="space-y-1.5">
              <label
                htmlFor="signup-whatsapp"
                className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-wider"
              >
                <Phone className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
                <span>
                  Nomor WhatsApp <span aria-hidden="true" className="text-rose-500">*</span>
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
                Minimal <strong>8 karakter</strong> (huruf besar, huruf kecil, angka, dan simbol).
              </span>
              <div className="relative">
                <input
                  ref={passwordRef}
                  id="new-password"
                  name="new-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  minLength={8}
                  enterKeyHint="next"
                  required
                  placeholder="Min. 8 karakter, huruf besar/kecil, angka, simbol"
                  value={password}
                  onChange={(e) => {
                    const v = e.target.value;
                    setPassword(v);
                    const { allPassed } = evaluatePasswordStrength(v, { email, fullName });
                    clearFieldError('password', allPassed);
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
              <PasswordStrengthChecklist
                password={password}
                email={email}
                fullName={fullName}
                showOldPasswordNote={false}
              />
            </div>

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
                  minLength={8}
                  enterKeyHint="done"
                  required
                  placeholder="Ulangi kata sandi Anda"
                  value={confirmPassword}
                  onChange={(e) => {
                    const v = e.target.value;
                    setConfirmPassword(v);
                    clearFieldError('confirmPassword', v.length >= 8 && v === password);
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
  const mountedAtRef = useRef(Date.now());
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
  const [verifiedSuccessByCallback, setVerifiedSuccessByCallback] = useState(false);
  const [showResendVerification, setShowResendVerification] = useState(() =>
    Boolean(location.state?.requiresEmailVerification)
  );
  const [resendingVerification, setResendingVerification] = useState(false);

  const [mfaChallenge, setMfaChallenge] = useState(null);
  const [totpCode, setTotpCode] = useState('');
  const [verifyingTotp, setVerifyingTotp] = useState(false);

  const searchParams = new URLSearchParams(location.search);
  const isVerifiedRedirect = searchParams.get('verified') === '1' || verifiedSuccessByCallback;
  const verifiedRole = searchParams.get('role');

  useEffect(() => {
    const hasCallbackParams =
      location.search.includes('code=') ||
      location.search.includes('token_hash=') ||
      location.search.includes('error=') ||
      location.hash.includes('access_token=');
    if (!hasCallbackParams) return;

    completeEmailVerificationFromUrl(location.search, location.hash)
      .then((res) => {
        if (res?.verified) {
          setVerifiedSuccessByCallback(true);
          setShowResendVerification(false);
          if (onNotify) {
            onNotify('Verifikasi email berhasil! Akun Anda sudah aktif, silakan masuk.');
          }
        }
        window.history.replaceState({}, document.title, '/login?verified=1');
      })
      .catch((err) => {
        setFormError(err.message || 'Verifikasi email gagal.');
        setShowResendVerification(true);
        window.history.replaceState({}, document.title, '/login');
      });
  }, [location.search, location.hash, onNotify]);

  const handleResendVerification = async () => {
    if (resendingVerification) return;
    if (!isValidGmailAddress(email)) {
      const msg = 'Masukkan alamat email @gmail.com Anda di kolom Email terlebih dahulu untuk mengirim ulang verifikasi.';
      setEmailError(msg);
      setFormError(msg);
      emailRef.current?.focus();
      if (onNotify) {
        onNotify({ type: 'warning', title: 'Email Diperlukan', message: msg });
      }
      return;
    }
    setResendingVerification(true);
    setFormError('');
    try {
      await resendAccountVerificationEmail(email);
      if (onNotify) {
        onNotify(
          `Permintaan kirim ulang verifikasi ke ${email.trim().toLowerCase()} telah diproses. Cek kotak masuk/Spam Gmail Anda (jika akun sudah terverifikasi, Anda dapat langsung masuk).`
        );
      }
    } catch (err) {
      const msg = err.message || 'Gagal mengirim ulang email verifikasi.';
      setFormError(msg);
      if (onNotify) {
        onNotify({ type: 'error', title: 'Gagal Kirim Ulang', message: msg });
      }
    } finally {
      setResendingVerification(false);
    }
  };

  const registrationSuccessBanner = isVerifiedRedirect
    ? verifiedRole === 'customer'
      ? 'Verifikasi email berhasil! Akun pelanggan Anda sudah aktif, silakan masuk menggunakan email dan kata sandi Anda.'
      : 'Verifikasi email berhasil! Akun Anda sudah aktif, silakan masuk menggunakan email dan kata sandi Anda.'
    : location.state?.registeredEmail
      ? location.state?.requiresEmailVerification
        ? `Pendaftaran berhasil untuk ${location.state.registeredEmail}! Silakan konfirmasi tautan di kotak masuk Gmail Anda terlebih dahulu (bila diminta), lalu masuk di bawah ini.`
        : `Pendaftaran akun berhasil! Silakan masuk menggunakan email ${location.state.registeredEmail} dan kata sandi Anda.`
      : location.state?.fromBooking
        ? 'Silakan masuk terlebih dahulu untuk memesan jadwal fisioterapi melalui Dashboard Pelanggan (atau klik Daftar Akun Pelanggan di bawah bila belum memiliki akun).'
        : '';

  const buildPostLoginNavigation = (userProfile) => {
    const targetPath = getPortalPathForRole(userProfile.accountRole);
    if (
      userProfile.accountRole === 'customer' &&
      (location.state?.fromBooking || location.state?.preselectedBooking)
    ) {
      return {
        path: targetPath,
        options: {
          state: {
            openBookingForm: true,
            preselectedBooking: location.state?.preselectedBooking || null,
          },
        },
      };
    }
    return { path: targetPath, options: undefined };
  };

  useEffect(() => {
    if (currentTherapist) {
      navigate(getPortalPathForRole(currentTherapist.accountRole), { replace: true });
    }
  }, [currentTherapist, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    if (Date.now() - mountedAtRef.current < 300) {
      setFormError('Permintaan otomatis terdeteksi terlalu cepat. Silakan ulangi sebentar lagi.');
      return;
    }

    let hasErr = false;
    let firstErrMsg = '';
    if (detectSqlInjectionAttempt(email)) {
      firstErrMsg = 'Input ditolak oleh proteksi keamanan Anti-SQL Injection.';
      setEmailError(firstErrMsg);
      emailRef.current?.focus();
      hasErr = true;
    } else if (!isValidGmailAddress(email)) {
      firstErrMsg = 'Gunakan alamat email @gmail.com yang terdaftar.';
      setEmailError(firstErrMsg);
      emailRef.current?.focus();
      hasErr = true;
    }
    if (password.length < 6) {
      const pwMsg = 'Kata sandi minimal terdiri dari 6 karakter.';
      setPasswordError(pwMsg);
      if (!hasErr) {
        firstErrMsg = pwMsg;
        passwordRef.current?.focus();
      }
      hasErr = true;
    }
    if (hasErr) {
      if (onNotify && firstErrMsg) {
        onNotify({
          type: 'error',
          title: 'Periksa Pengisian Login',
          message: firstErrMsg,
          delayAnnouncementMs: 220,
        });
      }
      return;
    }

    setSubmitting(true);
    setFormError('');
    setShowResendVerification(false);

    try {
      const loginResult = await loginTherapist({ email, password });
      if (loginResult.requiresMfa) {
        setMfaChallenge({
          factorId: loginResult.factorId,
          email: loginResult.email,
        });
        setTotpCode('');
        return;
      }

      const userProfile = loginResult.profile;
      if (onAuthSuccess) onAuthSuccess(userProfile);
      if (onNotify) {
        onNotify(
          userProfile.accountRole === 'admin'
            ? `Selamat datang di Panel Admin, ${userProfile.fullName}!`
            : userProfile.accountRole === 'customer'
              ? `Selamat datang di Dashboard Pelanggan, ${userProfile.fullName}!`
              : `Selamat datang kembali, ${userProfile.fullName}!`
        );
      }
      const navTarget = buildPostLoginNavigation(userProfile);
      navigate(navTarget.path, navTarget.options);
    } catch (err) {
      const msg = err.message || 'Gagal masuk ke portal Kinetra.';
      setFormError(msg);
      if (/belum dikonfirmasi/i.test(msg)) {
        setShowResendVerification(true);
      }
      if (onNotify) {
        onNotify({ type: 'error', title: 'Gagal Masuk Akun', message: msg });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyTotpSubmit = async (e) => {
    e.preventDefault();
    if (!mfaChallenge?.factorId || verifyingTotp) return;
    setVerifyingTotp(true);
    setFormError('');
    try {
      const userProfile = await verifyLoginTotpCode({
        factorId: mfaChallenge.factorId,
        code: totpCode,
      });
      if (onAuthSuccess) onAuthSuccess(userProfile);
      if (onNotify) {
        onNotify(
          userProfile.accountRole === 'admin'
            ? `Verifikasi 2FA berhasil! Selamat datang, ${userProfile.fullName}.`
            : `Verifikasi 2FA berhasil! Selamat datang kembali, ${userProfile.fullName}.`
        );
      }
      const navTarget = buildPostLoginNavigation(userProfile);
      navigate(navTarget.path, navTarget.options);
    } catch (err) {
      const msg = err.message || 'Kode 6 digit Authenticator tidak valid.';
      setFormError(msg);
      if (onNotify) {
        onNotify({ type: 'error', title: 'Verifikasi 2FA Gagal', message: msg });
      }
    } finally {
      setVerifyingTotp(false);
    }
  };

  const handleCancelMfaStep = async () => {
    await logoutTherapist();
    setMfaChallenge(null);
    setTotpCode('');
    setPassword('');
    setFormError('');
  };

  return (
    <div className="route-fade-enter pt-28 pb-20 bg-transparent min-h-screen flex items-center justify-center px-6">
      <ScrollStaggerGroup className="max-w-md w-full">
        <MotionCard
          tilt={false}
          className="bg-white/95 border border-slate-200/80 rounded-3xl shadow-xl w-full p-6 sm:p-8 space-y-6"
        >
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50/80 border border-emerald-100 text-[11px] font-bold">
              <ShieldCheck className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
              <span className="text-pastel-gradient dark-text-white">Portal Akun Resmi Kinetra Physio</span>
            </div>
            <WordReveal
              as="h1"
              className="text-2xl font-extrabold text-slate-800"
              stagger={0.06}
              text="Masuk ke Akun Kinetra"
            />
            <p className="text-xs text-slate-500 leading-relaxed">
              Satu pintu masuk terpadu ke portal Kinetra Physiotherapy.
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

          {showResendVerification && !mfaChallenge && (
            <div className="p-3.5 rounded-2xl bg-sky-50/80 border border-sky-200 text-xs text-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <span>Belum menerima tautan verifikasi di Gmail Anda?</span>
              <button
                type="button"
                disabled={resendingVerification}
                onClick={handleResendVerification}
                className="px-3.5 py-2 rounded-xl bg-white hover:bg-sky-100 border border-sky-300 text-sky-700 font-bold text-xs cursor-pointer disabled:opacity-50 shrink-0"
              >
                {resendingVerification ? 'Mengirim...' : 'Kirim Ulang Verifikasi'}
              </button>
            </div>
          )}

          {mfaChallenge ? (
            <form
              method="post"
              action="#verifikasi-2fa"
              onSubmit={handleVerifyTotpSubmit}
              className="space-y-4"
            >
              <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 flex items-start gap-3">
                <Smartphone className="w-5 h-5 text-[#34b086] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="text-xs text-slate-700 leading-relaxed">
                  <strong className="font-bold text-teal-900 block">
                    Verifikasi Dua Langkah Aktif
                  </strong>
                  Akun <span className="font-semibold">{mfaChallenge.email}</span> dilindungi
                  Aplikasi Authenticator.
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="login-totp-input"
                  className="block text-xs font-bold text-slate-700 uppercase tracking-wider"
                >
                  Kode 6 Digit Authenticator <span aria-hidden="true" className="text-rose-500">*</span>
                </label>

                <p id="login-totp-hint" className="text-xs text-slate-500 leading-relaxed">
                  Buka aplikasi Google Authenticator / Microsoft Authenticator / Authy Anda dan
                  masukkan 6 digit kode yang tampil saat ini.
                </p>
                <input
                  type="text"
                  id="login-totp-input"
                  name="otp"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="\d{6}"
                  maxLength={6}
                  autoFocus
                  required
                  aria-describedby="login-totp-hint"
                  value={totpCode}
                  onChange={(e) => {
                    setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6));
                    if (formError) setFormError('');
                  }}
                  placeholder="000000"
                  className="w-full px-4 py-3.5 min-h-[52px] font-mono text-2xl font-extrabold tracking-[0.35em] text-center text-slate-800 rounded-xl bg-slate-50 border border-slate-300 focus:border-[#34b086]"
                />
              </div>

              <button
                type="submit"
                disabled={verifyingTotp || totpCode.length !== 6}
                className="w-full py-3.5 min-h-[48px] rounded-xl bg-gradient-to-r from-[#5eb5d7] via-[#43c39b] to-[#34b086] hover:opacity-95 active:scale-[0.98] disabled:opacity-60 text-white text-sm font-bold shadow-md transition-all cursor-pointer flex items-center justify-center"
              >
                {verifyingTotp ? (
                  <span
                    role="status"
                    aria-label="Memverifikasi kode 2FA"
                    className="btn-loading-bar"
                  />
                ) : (
                  'Verifikasi & Masuk'
                )}
              </button>

              <button
                type="button"
                onClick={handleCancelMfaStep}
                className="w-full py-2.5 text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                ← Batalkan &amp; Gunakan Akun Lain
              </button>
            </form>
          ) : (
            <form method="post" action="#login-terapis" onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="signin-email"
                  className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-wider"
                >
                  <Mail className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
                  <span>
                    Email <span aria-hidden="true" className="text-rose-500">*</span>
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
                  placeholder="namaanda@gmail.com"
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
                className="w-full py-3.5 min-h-[48px] rounded-xl bg-gradient-to-r from-[#5eb5d7] via-[#43c39b] to-[#34b086] hover:opacity-95 active:scale-[0.98] disabled:opacity-60 text-white text-sm font-bold shadow-md transition-all cursor-pointer flex items-center justify-center"
              >
                {submitting ? (
                  <span
                    role="status"
                    aria-label="Memverifikasi akun"
                    className="btn-loading-bar"
                  />
                ) : (
                  'Masuk Portal'
                )}
              </button>
            </form>
          )}

          <div className="pt-3 border-t border-slate-100 text-center space-y-2 text-xs text-slate-500">
            <p>
              Pelanggan / Pasien baru?{' '}
              <Link
                to="/daftar-pelanggan"
                state={{
                  fromBooking: location.state?.fromBooking || false,
                  preselectedBooking: location.state?.preselectedBooking || null,
                }}
                className="text-pastel-gradient font-bold hover:underline"
              >
                Daftar Akun Pelanggan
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

export function RegisterCustomerPage({ currentTherapist, onNotify }) {
  const navigate = useNavigate();
  const mountedAtRef = useRef(Date.now());
  const location = useLocation();

  const fullNameRef = useRef(null);
  const emailRef = useRef(null);
  const whatsappRef = useRef(null);
  const passwordRef = useRef(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (currentTherapist) {
      navigate(getPortalPathForRole(currentTherapist.accountRole), { replace: true });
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    if (Date.now() - mountedAtRef.current < 300) {
      setFormError('Permintaan otomatis terdeteksi terlalu cepat. Silakan ulangi sebentar lagi.');
      return;
    }

    const nextErrors = {};
    if (!fullName.trim() || fullName.trim().length < 2) {
      nextErrors.fullName = 'Nama lengkap pelanggan wajib diisi minimal 2 karakter.';
    } else if (detectSqlInjectionAttempt(fullName)) {
      nextErrors.fullName = 'Input mengandung pola karakter terlarang.';
    }

    if (detectSqlInjectionAttempt(email)) {
      nextErrors.email = 'Input mengandung pola karakter terlarang.';
    } else if (!isValidGmailAddress(email)) {
      nextErrors.email = 'Gunakan alamat email aktif berakhiran @gmail.com.';
    }

    if (detectSqlInjectionAttempt(whatsapp)) {
      nextErrors.whatsapp = 'Input mengandung pola karakter terlarang.';
    } else if (!isValidWhatsappNumber(whatsapp)) {
      nextErrors.whatsapp = 'Masukkan nomor WhatsApp aktif yang valid (9–15 digit angka).';
    }

    try {
      validateNewPasswordSecurity(password, { email, fullName });
    } catch (secErr) {
      nextErrors.password = secErr.message;
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      const firstErr =
        nextErrors.fullName || nextErrors.email || nextErrors.whatsapp || nextErrors.password;
      if (nextErrors.fullName) fullNameRef.current?.focus();
      else if (nextErrors.email) emailRef.current?.focus();
      else if (nextErrors.whatsapp) whatsappRef.current?.focus();
      else if (nextErrors.password) passwordRef.current?.focus();
      if (onNotify && firstErr) {
        onNotify({
          type: 'error',
          title: 'Periksa Isian Form Pelanggan',
          message: firstErr,
          delayAnnouncementMs: 220,
        });
      }
      return;
    }

    setSubmitting(true);
    setFormError('');

    try {
      const cleanRegisteredEmail = email.trim().toLowerCase();
      const result = await registerCustomer({
        fullName,
        email,
        whatsapp,
        password,
      });

      if (onNotify) {
        onNotify(
          result.requiresEmailVerification
            ? 'Pendaftaran pelanggan berhasil! Periksa kotak masuk Gmail Anda bila perlu verifikasi, lalu silakan masuk.'
            : 'Akun pelanggan berhasil dibuat! Silakan masuk ke Dashboard Pelanggan.'
        );
      }

      navigate('/login', {
        replace: true,
        state: {
          registeredEmail: cleanRegisteredEmail,
          requiresEmailVerification: result.requiresEmailVerification,
          registeredRole: 'customer',
          fromBooking: location.state?.fromBooking || false,
          preselectedBooking: location.state?.preselectedBooking || null,
        },
      });
    } catch (err) {
      const msg = err.message || 'Gagal mendaftarkan akun pelanggan.';
      setFormError(msg);
      if (onNotify) {
        onNotify({ type: 'error', title: 'Pendaftaran Pelanggan Gagal', message: msg });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="route-fade-enter pt-28 pb-20 bg-transparent min-h-screen flex items-center justify-center px-6">
      <ScrollStaggerGroup className="max-w-lg w-full">
        <MotionCard
          tilt={false}
          className="bg-white/95 border border-slate-200/80 rounded-3xl shadow-xl w-full p-6 sm:p-8 md:p-9 space-y-6"
        >
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50/80 border border-emerald-100 text-[11px] font-bold">
              <User className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
              <span className="text-pastel-gradient">Registrasi Akun Pelanggan &amp; Pasien</span>
            </div>
            <WordReveal
              as="h1"
              className="text-2xl sm:text-3xl font-extrabold text-slate-800"
              stagger={0.06}
              text="Daftar Akun Pelanggan"
            />
            <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
              Buat akun pelanggan untuk memesan kunjungan fisioterapi homecare lebih cepat,
              memantau progres terapi, dan melihat program latihan mandiri Anda.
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

          <form
            method="post"
            action="#daftar-pelanggan"
            onSubmit={handleSubmit}
            className="space-y-4"
          >

            <div className="space-y-1.5">
              <label
                htmlFor="customer-signup-fullname"
                className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-wider"
              >
                <User className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
                <span>
                  Nama Lengkap <span aria-hidden="true" className="text-rose-500">*</span>
                </span>
              </label>
              <input
                ref={fullNameRef}
                id="customer-signup-fullname"
                name="full-name"
                type="text"
                autoComplete="name"
                enterKeyHint="next"
                maxLength={120}
                required
                placeholder="Masukkan nama lengkap Anda"
                value={fullName}
                onChange={(e) => {
                  const v = e.target.value;
                  setFullName(v);
                  clearFieldError('fullName', v.trim().length >= 2);
                }}
                onBlur={() => {
                  if (fullName.trim().length > 0 && fullName.trim().length < 2) {
                    setErrors((p) => ({
                      ...p,
                      fullName: 'Nama lengkap wajib diisi minimal 2 karakter.',
                    }));
                  }
                }}
                aria-invalid={errors.fullName ? 'true' : undefined}
                aria-describedby={errors.fullName ? 'err-cust-fullname' : undefined}
                className="w-full px-4 py-3 min-h-[48px] text-base text-slate-800 rounded-xl bg-slate-50 border border-slate-300 focus:border-[#34b086]"
              />
              {errors.fullName && (
                <p id="err-cust-fullname" role="alert" className="text-xs font-semibold text-rose-600">
                  {errors.fullName}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="customer-signup-email"
                className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-wider"
              >
                <Mail className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
                <span>
                  Email <span aria-hidden="true" className="text-rose-500">*</span>
                </span>
              </label>
              <span id="hint-cust-email" className="block text-[11px] text-slate-500">
                Gunakan alamat Google Mail (<strong>@gmail.com</strong>) aktif Anda.
              </span>
              <input
                ref={emailRef}
                id="customer-signup-email"
                name="email"
                type="email"
                autoComplete="username"
                spellCheck={false}
                enterKeyHint="next"
                required
                placeholder="namaanda@gmail.com"
                value={email}
                onChange={(e) => {
                  const v = e.target.value;
                  setEmail(v);
                  clearFieldError('email', isValidGmailAddress(v));
                }}
                onBlur={() => {
                  if (email.trim().length > 0 && !isValidGmailAddress(email)) {
                    setErrors((p) => ({
                      ...p,
                      email: 'Wajib menggunakan alamat email berakhiran @gmail.com.',
                    }));
                  }
                }}
                aria-invalid={errors.email ? 'true' : undefined}
                aria-describedby={
                  errors.email ? 'hint-cust-email err-cust-email' : 'hint-cust-email'
                }
                className="w-full px-4 py-3 min-h-[48px] text-base text-slate-800 rounded-xl bg-slate-50 border border-slate-300 focus:border-[#34b086]"
              />
              {errors.email && (
                <p id="err-cust-email" role="alert" className="text-xs font-semibold text-rose-600">
                  {errors.email}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="customer-signup-whatsapp"
                className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-wider"
              >
                <Phone className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
                <span>
                  Nomor WhatsApp Aktif <span aria-hidden="true" className="text-rose-500">*</span>
                </span>
              </label>
              <span id="hint-cust-wa" className="block text-[11px] text-slate-500">
                Digunakan untuk sinkronisasi jadwal kunjungan rumah.
              </span>
              <input
                ref={whatsappRef}
                id="customer-signup-whatsapp"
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
                onBlur={() => {
                  if (whatsapp.trim().length > 0 && !isValidWhatsappNumber(whatsapp)) {
                    setErrors((p) => ({
                      ...p,
                      whatsapp: 'Masukkan nomor WhatsApp aktif yang valid (9–15 digit angka).',
                    }));
                  }
                }}
                aria-invalid={errors.whatsapp ? 'true' : undefined}
                aria-describedby={errors.whatsapp ? 'hint-cust-wa err-cust-wa' : 'hint-cust-wa'}
                className="w-full px-4 py-3 min-h-[48px] text-base text-slate-800 rounded-xl bg-slate-50 border border-slate-300 focus:border-[#34b086]"
              />
              {errors.whatsapp && (
                <p id="err-cust-wa" role="alert" className="text-xs font-semibold text-rose-600">
                  {errors.whatsapp}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="customer-new-password"
                className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-wider"
              >
                <Lock className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
                <span>
                  Kata Sandi <span aria-hidden="true" className="text-rose-500">*</span>
                </span>
              </label>
              <span id="hint-cust-password" className="block text-[11px] text-slate-500">
                Minimal <strong>8 karakter</strong> (huruf besar, huruf kecil, angka, dan simbol).
                Gunakan tombol mata untuk memeriksa ketikan Anda.
              </span>
              <div className="relative">
                <input
                  ref={passwordRef}
                  id="customer-new-password"
                  name="new-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  minLength={8}
                  enterKeyHint="done"
                  required
                  placeholder="Min. 8 karakter, huruf besar/kecil, angka, simbol"
                  value={password}
                  onChange={(e) => {
                    const v = e.target.value;
                    setPassword(v);
                    const { allPassed } = evaluatePasswordStrength(v, { email, fullName });
                    clearFieldError('password', allPassed);
                  }}
                  onBlur={() => {
                    if (password.length > 0) {
                      try {
                        validateNewPasswordSecurity(password, { email, fullName });
                      } catch (err) {
                        setErrors((p) => ({
                          ...p,
                          password: err.message,
                        }));
                      }
                    }
                  }}
                  aria-invalid={errors.password ? 'true' : undefined}
                  aria-describedby={
                    errors.password
                      ? 'hint-cust-password err-cust-password'
                      : 'hint-cust-password'
                  }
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
              {errors.password && (
                <p
                  id="err-cust-password"
                  role="alert"
                  className="text-xs font-semibold text-rose-600"
                >
                  {errors.password}
                </p>
              )}
              <PasswordStrengthChecklist
                password={password}
                email={email}
                fullName={fullName}
                showOldPasswordNote={false}
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 min-h-[48px] rounded-xl bg-gradient-to-r from-[#5eb5d7] via-[#43c39b] to-[#34b086] hover:opacity-95 active:scale-[0.98] disabled:opacity-60 text-white text-sm font-bold shadow-md transition-all cursor-pointer"
              >
                {submitting ? 'Membuat Akun Pelanggan...' : 'Daftar Akun Pelanggan'}
              </button>
            </div>
          </form>

          <div className="pt-3 border-t border-slate-100 text-center space-y-2 text-xs text-slate-500">
            <p>
              Sudah punya akun pelanggan?{' '}
              <Link to="/login" className="text-pastel-gradient font-bold hover:underline">
                Masuk ke Akun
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

export { TherapistDashboardPage } from './TherapistDashboardPage';
export { AdminDashboardPage } from './AdminDashboardPage';
export { CustomerDashboardPage } from './CustomerDashboardPage';
