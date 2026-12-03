import React, { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

const STORAGE_KEY = 'kinetra-color-scheme';

function getSystemIsDark() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function readStoredScheme() {
  if (typeof window === 'undefined') return null;
  try {
    const val = window.localStorage.getItem(STORAGE_KEY);
    return val === 'dark' || val === 'light' ? val : null;
  } catch {
    return null;
  }
}

function applySchemeToDocument(storedScheme) {
  if (typeof document === 'undefined') return 'light';
  const schemeValue = storedScheme === 'dark' || storedScheme === 'light' ? storedScheme : 'light dark';
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute('content', schemeValue);
  }
  const resolved =
    schemeValue === 'dark' || (schemeValue === 'light dark' && getSystemIsDark()) ? 'dark' : 'light';
  document.documentElement.dataset.theme = resolved;
  return resolved;
}

export function ThemeToggle({ className = '', showLabel = false }) {
  const [resolvedTheme, setResolvedTheme] = useState(() =>
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'dark'
      ? 'dark'
      : 'light'
  );

  useEffect(() => {
    setResolvedTheme(applySchemeToDocument(readStoredScheme()));

    const mql = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
    const handleSystemChange = () => {
      setResolvedTheme(applySchemeToDocument(readStoredScheme()));
    };
    const handleStorage = (e) => {
      if (e.key === STORAGE_KEY) {
        setResolvedTheme(applySchemeToDocument(readStoredScheme()));
      }
    };

    mql?.addEventListener?.('change', handleSystemChange);
    window.addEventListener('storage', handleStorage);
    return () => {
      mql?.removeEventListener?.('change', handleSystemChange);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const handleToggle = () => {
    const nextTarget = resolvedTheme === 'dark' ? 'light' : 'dark';
    const systemPref = getSystemIsDark() ? 'dark' : 'light';
    const nextStored = nextTarget === systemPref ? null : nextTarget;

    try {
      if (nextStored) {
        window.localStorage.setItem(STORAGE_KEY, nextStored);
      } else {
        window.localStorage.removeItem(STORAGE_KEY);
      }
    } catch {

    }

    setResolvedTheme(applySchemeToDocument(nextStored));
  };

  const isDark = resolvedTheme === 'dark';
  const label = isDark ? 'Aktifkan Mode Terang' : 'Aktifkan Mode Gelap';

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={label}
      title={label}
      aria-pressed={isDark}
      className={`inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200/90 bg-white/95 hover:bg-slate-100 text-slate-700 transition-colors cursor-pointer ${
        showLabel ? 'px-3.5 py-2.5 min-h-[42px] w-full text-xs font-bold' : 'w-10 h-10 shrink-0'
      } ${className}`}
    >
      {isDark ? (
        <Sun className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
      ) : (
        <Moon className="w-4 h-4 text-slate-600 shrink-0" aria-hidden="true" />
      )}
      {showLabel && <span>{isDark ? 'Mode Terang (Light)' : 'Mode Gelap (Dark)'}</span>}
    </button>
  );
}
