import React from 'react';
import { Check, X } from 'lucide-react';
import { evaluatePasswordStrength } from '../lib/securityUtils';

export function PasswordStrengthChecklist({
  password,
  email = '',
  fullName = '',
  showOldPasswordNote = true,
}) {
  if (!password) return null;
  const { checks, passedCount, totalCount } = evaluatePasswordStrength(password, {
    email,
    fullName,
  });

  const strengthColor =
    passedCount >= totalCount
      ? 'text-emerald-700'
      : passedCount >= 5
        ? 'text-amber-700'
        : 'text-rose-700';

  return (
    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2 text-[11px]">
      <div className="flex items-center justify-between">
        <span className="font-bold text-slate-700">Syarat Keamanan Kata Sandi:</span>
        <span className={`font-extrabold ${strengthColor}`}>
          {passedCount}/{totalCount} terpenuhi
        </span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
        {checks.map((c) => (
          <div
            key={c.key}
            className={`flex items-center gap-1.5 ${
              c.passed ? 'text-emerald-700 font-semibold' : 'text-slate-500'
            }`}
          >
            {c.passed ? (
              <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
            ) : (
              <X className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
            )}
            <span>{c.label}</span>
          </div>
        ))}
      </div>
      {showOldPasswordNote && (
        <p className="text-[10.5px] text-slate-500">
          * Kata sandi baru juga tidak boleh sama dengan kata sandi lama.
        </p>
      )}
    </div>
  );
}
