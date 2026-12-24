import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  ShieldCheck,
  Smartphone,
  Trash2,
} from 'lucide-react';
import {
  confirmEnrollAuthenticatorMfa,
  disableAuthenticatorMfa,
  getAuthenticatorMfaStatus,
  startEnrollAuthenticatorMfa,
} from '../lib/therapistAuth';
import { LoadingSpinner } from './LoadingIndicators';

export function AuthenticatorMfaCard({ accountEmail, onNotify }) {
  const uid = useId();
  const codeInputId = `${uid}-totp-code`;
  const codeHintId = `${uid}-totp-hint`;
  const disableCodeInputId = `${uid}-disable-totp-code`;
  const disableCodeHintId = `${uid}-disable-totp-hint`;

  const [loadingStatus, setLoadingStatus] = useState(true);
  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [activeFactorId, setActiveFactorId] = useState(null);

  const [enrollData, setEnrollData] = useState(null);
  const [startingEnroll, setStartingEnroll] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [confirmUnenroll, setConfirmUnenroll] = useState(false);
  const [disableOtpCode, setDisableOtpCode] = useState('');
  const [disabling, setDisabling] = useState(false);
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const copyTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const loadStatus = useCallback(async () => {
    setLoadingStatus(true);
    try {
      const status = await getAuthenticatorMfaStatus();
      setMfaEnabled(status.enabled);
      setActiveFactorId(status.factorId);
    } finally {
      setLoadingStatus(false);
    }
  }, []);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const handleStartEnroll = async () => {
    setStartingEnroll(true);
    setErrorMsg('');
    try {
      const data = await startEnrollAuthenticatorMfa(accountEmail);
      setEnrollData(data);
      setOtpCode('');
    } catch (err) {
      const msg = err.message || 'Gagal menyiapkan kode QR Authenticator.';
      setErrorMsg(msg);
      if (onNotify) onNotify({ type: 'error', title: 'Persiapan 2FA Gagal', message: msg });
    } finally {
      setStartingEnroll(false);
    }
  };

  const handleVerifyEnrollment = async (e) => {
    e.preventDefault();
    if (!enrollData?.factorId || verifying) return;
    setVerifying(true);
    setErrorMsg('');
    try {
      await confirmEnrollAuthenticatorMfa({
        factorId: enrollData.factorId,
        code: otpCode,
      });
      setEnrollData(null);
      setOtpCode('');
      await loadStatus();
      if (onNotify) {
        onNotify('Verifikasi Dua Langkah (Aplikasi Authenticator) berhasil diaktifkan!');
      }
    } catch (err) {
      const msg = err.message || 'Kode 6 digit tidak sesuai.';
      setErrorMsg(msg);
      if (onNotify) onNotify({ type: 'error', title: 'Kode 2FA Tidak Sesuai', message: msg });
    } finally {
      setVerifying(false);
    }
  };

  const handleDisableMfa = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    if (!activeFactorId || disabling) return;
    setDisabling(true);
    setErrorMsg('');
    try {
      await disableAuthenticatorMfa({
        factorId: activeFactorId,
        code: disableOtpCode,
      });
      setConfirmUnenroll(false);
      setDisableOtpCode('');
      await loadStatus();
      if (onNotify) {
        onNotify('Verifikasi Dua Langkah telah dinonaktifkan pada akun ini.');
      }
    } catch (err) {
      const msg = err.message || 'Gagal menonaktifkan 2FA.';
      setErrorMsg(msg);
      if (onNotify) onNotify({ type: 'error', title: 'Gagal Menonaktifkan 2FA', message: msg });
    } finally {
      setDisabling(false);
    }
  };

  const handleCopySecret = async () => {
    if (!enrollData?.secret) return;
    try {
      await navigator.clipboard.writeText(enrollData.secret);
      setCopiedSecret(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => {
        setCopiedSecret(false);
        copyTimerRef.current = null;
      }, 2000);
    } catch {

    }
  };

  return (
    <div className="bg-white/95 border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-sm space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-bold text-teal-800">
              <Smartphone className="w-3.5 h-3.5 text-[#34b086]" aria-hidden="true" />
              <span>Keamanan Verifikasi Dua Langkah (2FA)</span>
            </span>
            {!loadingStatus && (
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                  mfaEnabled
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-slate-100 text-slate-600 border-slate-200'
                }`}
              >
                {mfaEnabled ? '2FA Authenticator Aktif' : '2FA Belum Diaktifkan'}
              </span>
            )}
          </div>
          <h3 className="text-lg font-extrabold text-slate-800 pt-1">
            Autentikasi Aplikasi Authenticator (TOTP)
          </h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Lindungi akun Anda menggunakan kode 6 digit yang berganti setiap 30 detik dari{' '}
            <strong>Google Authenticator</strong>, <strong>Microsoft Authenticator</strong>, atau{' '}
            <strong>Authy</strong> saat login.
          </p>
        </div>

        {loadingStatus && (
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 shrink-0">
            <LoadingSpinner label="Memeriksa status 2FA..." size={22} thickness={2.5} />
            <span>Memeriksa status...</span>
          </div>
        )}

        {!loadingStatus && !mfaEnabled && !enrollData && (
          <button
            type="button"
            disabled={startingEnroll}
            onClick={handleStartEnroll}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-gradient-to-r from-[#5eb5d7] via-[#43c39b] to-[#34b086] hover:opacity-95 disabled:opacity-60 text-white text-xs font-bold shadow-sm cursor-pointer shrink-0"
          >
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>{startingEnroll ? 'Menyiapkan QR...' : 'Aktifkan 2FA Authenticator'}</span>
          </button>
        )}

        {!loadingStatus && mfaEnabled && !confirmUnenroll && (
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => {
                setErrorMsg('');
                setDisableOtpCode('');
                setConfirmUnenroll(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-xl border border-rose-200 bg-rose-50/70 hover:bg-rose-100/80 text-rose-700 text-xs font-bold cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Nonaktifkan 2FA</span>
            </button>
          </div>
        )}
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {!loadingStatus && mfaEnabled && confirmUnenroll && (
        <form
          method="post"
          action="#nonaktifkan-2fa"
          onSubmit={handleDisableMfa}
          className="p-5 sm:p-6 rounded-2xl bg-rose-50/60 border border-rose-200/90 space-y-4"
        >
          <div className="space-y-1.5">
            <label
              htmlFor={disableCodeInputId}
              className="block text-xs font-extrabold uppercase tracking-wider text-rose-800"
            >
              Konfirmasi Kode Authenticator untuk Nonaktifkan 2FA *
            </label>
            <p id={disableCodeHintId} className="text-xs text-slate-600 leading-relaxed">
              Demi keamanan akun, masukkan kembali kode 6 digit terbaru dari aplikasi{' '}
              <strong>Authenticator</strong> Anda sebelum Verifikasi Dua Langkah dinonaktifkan.
            </p>
            <input
              type="text"
              id={disableCodeInputId}
              name="disable_otp"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="\d{6}"
              maxLength={6}
              required
              aria-describedby={disableCodeHintId}
              value={disableOtpCode}
              onChange={(e) => setDisableOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="000000"
              className="w-full max-w-xs px-4 py-3 min-h-[50px] font-mono text-xl font-extrabold tracking-[0.35em] text-center text-slate-800 bg-white rounded-xl border border-rose-300 focus:border-rose-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="submit"
              disabled={disabling || disableOtpCode.length !== 6}
              className="px-5 py-3 min-h-[46px] rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-xs sm:text-sm font-bold cursor-pointer"
            >
              {disabling ? 'Memverifikasi...' : 'Verifikasi & Nonaktifkan 2FA'}
            </button>
            <button
              type="button"
              disabled={disabling}
              onClick={() => {
                setConfirmUnenroll(false);
                setDisableOtpCode('');
                setErrorMsg('');
              }}
              className="px-4 py-3 min-h-[46px] rounded-xl bg-white border border-slate-300 text-slate-600 text-xs font-bold cursor-pointer"
            >
              Batal
            </button>
          </div>
        </form>
      )}

      {enrollData && (
        <div className="p-5 sm:p-6 rounded-2xl bg-slate-50 border border-slate-200/90 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-5 flex flex-col items-center text-center space-y-3 bg-white p-4 rounded-2xl border border-slate-200">
            <img
              src={enrollData.qrCodeUrl}
              alt="QR Code Pendaftaran Aplikasi Authenticator"
              width="180"
              height="180"
              className="w-44 h-44 object-contain"
            />
            <div className="w-full space-y-1">
              <span className="text-[11px] font-bold text-slate-500 block">
                Atau masukkan kunci rahasia manual:
              </span>
              <div className="flex items-center justify-center gap-1.5">
                <code className="px-2.5 py-1 rounded-lg bg-slate-100 text-[11px] font-mono font-bold text-slate-800 break-all">
                  {enrollData.secret}
                </code>
                <button
                  type="button"
                  onClick={handleCopySecret}
                  aria-label="Salin kunci rahasia Authenticator"
                  className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer shrink-0"
                >
                  {copiedSecret ? (
                    <Check className="w-3.5 h-3.5 text-[#34b086]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>
          </div>

          <form
            method="post"
            action="#aktifasi-2fa"
            onSubmit={handleVerifyEnrollment}
            className="md:col-span-7 space-y-4"
          >
            <div className="space-y-1.5">
              <label
                htmlFor={codeInputId}
                className="block text-xs font-extrabold uppercase tracking-wider text-slate-700"
              >
                Langkah Konfirmasi Kode 6 Digit *
              </label>

              <p id={codeHintId} className="text-xs text-slate-500 leading-relaxed">
                1. Buka aplikasi <strong>Google / Microsoft Authenticator</strong> di HP Anda, ketuk{' '}
                <strong>+ Scan QR Code</strong>.<br />
                2. Ketik 6 digit angka yang muncul pada aplikasi ke kolom di bawah ini:
              </p>
              <input
                type="text"
                id={codeInputId}
                name="otp"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="\d{6}"
                maxLength={6}
                required
                aria-describedby={codeHintId}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                className="w-full max-w-xs px-4 py-3 min-h-[50px] font-mono text-xl font-extrabold tracking-[0.35em] text-center text-slate-800 bg-white rounded-xl border border-slate-300 focus:border-[#34b086]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="submit"
                disabled={verifying || otpCode.length !== 6}
                className="px-5 py-3 min-h-[46px] rounded-xl bg-[#34b086] hover:bg-emerald-700 disabled:opacity-60 text-white text-xs sm:text-sm font-bold cursor-pointer"
              >
                {verifying ? 'Memverifikasi...' : 'Verifikasi & Aktifkan 2FA'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEnrollData(null);
                  setOtpCode('');
                  setErrorMsg('');
                }}
                className="px-4 py-3 min-h-[46px] rounded-xl bg-white border border-slate-300 text-slate-600 text-xs font-bold cursor-pointer"
              >
                Batal
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
