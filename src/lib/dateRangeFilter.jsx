import React, { useEffect, useRef, useState } from 'react';
import { Calendar, ChevronDown, X } from 'lucide-react';

export const EMPTY_DATE_FILTER = {
  isRange: false,
  start: { year: '', month: '', day: '' },
  end: { year: '', month: '', day: '' },
};

const MONTH_OPTIONS = [
  { value: '1', label: 'Januari' },
  { value: '2', label: 'Februari' },
  { value: '3', label: 'Maret' },
  { value: '4', label: 'April' },
  { value: '5', label: 'Mei' },
  { value: '6', label: 'Juni' },
  { value: '7', label: 'Juli' },
  { value: '8', label: 'Agustus' },
  { value: '9', label: 'September' },
  { value: '10', label: 'Oktober' },
  { value: '11', label: 'November' },
  { value: '12', label: 'Desember' },
];

function getYearOptions() {
  const nowYear = new Date().getFullYear();
  const years = [];
  for (let y = nowYear + 2; y >= Math.min(2023, nowYear - 3); y -= 1) {
    years.push(String(y));
  }
  return years;
}

function getDaysInMonth(year, month) {
  if (!year || !month) return 31;
  return new Date(Number(year), Number(month), 0).getDate();
}

function parseDateSafe(raw) {
  if (!raw) return null;
  const s = String(raw).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const [y, m, d] = s.split('-').map(Number);
    return new Date(y, m - 1, d, 12, 0, 0, 0);
  }
  const dt = new Date(s);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

function resolveStartDate(part) {
  if (!part?.year) return null;
  const y = Number(part.year);
  const m = part.month ? Number(part.month) - 1 : 0;
  const d = part.day ? Number(part.day) : 1;
  return new Date(y, m, d, 0, 0, 0, 0);
}

function resolveMaxEndDate(startPart) {
  const startDt = resolveStartDate(startPart);
  if (!startDt) return null;
  const maxDt = new Date(startDt.getTime());
  maxDt.setFullYear(maxDt.getFullYear() + 1);
  maxDt.setHours(23, 59, 59, 999);
  return maxDt;
}

function resolveEndDate(part, maxEndDt) {
  if (!part?.year) return maxEndDt;
  const y = Number(part.year);
  const m = part.month ? Number(part.month) - 1 : 11;
  const d = part.day ? Number(part.day) : getDaysInMonth(y, m + 1);
  const rawEnd = new Date(y, m, d, 23, 59, 59, 999);
  if (maxEndDt && rawEnd.getTime() > maxEndDt.getTime()) {
    return maxEndDt;
  }
  return rawEnd;
}

function formatPartLabel(part) {
  if (!part?.year) return '';
  if (!part.month) return part.year;
  const mm = String(part.month).padStart(2, '0');
  if (!part.day) return `${mm}/${part.year}`;
  const dd = String(part.day).padStart(2, '0');
  return `${dd}/${mm}/${part.year}`;
}

function clampEndPart(startPart, endPart) {
  if (!startPart?.year || !endPart?.year) return endPart;
  const startDt = resolveStartDate(startPart);
  const maxEndDt = resolveMaxEndDate(startPart);
  const endDt = resolveStartDate(endPart);
  if (!startDt || !maxEndDt || !endDt) return endPart;

  if (endDt.getTime() < startDt.getTime()) {
    return {
      year: startPart.year,
      month: startPart.month || '',
      day: startPart.day || '',
    };
  }
  if (endDt.getTime() > maxEndDt.getTime()) {
    return {
      year: String(maxEndDt.getFullYear()),
      month: startPart.month ? String(maxEndDt.getMonth() + 1) : '',
      day: startPart.day ? String(maxEndDt.getDate()) : '',
    };
  }
  return endPart;
}

export function matchesTimeRange(rawDate, filterObj) {
  if (!filterObj || typeof filterObj !== 'object') return true;
  const start = filterObj.start || {};
  if (!start.year) return true;

  const target = parseDateSafe(rawDate);
  if (!target) return false;

  if (!filterObj.isRange) {
    if (target.getFullYear() !== Number(start.year)) return false;
    if (start.month && target.getMonth() + 1 !== Number(start.month)) return false;
    if (start.day && target.getDate() !== Number(start.day)) return false;
    return true;
  }

  const startBound = resolveStartDate(start);
  const maxEnd = resolveMaxEndDate(start);
  const endBound = resolveEndDate(filterObj.end, maxEnd);
  const targetMs = target.getTime();
  return targetMs >= startBound.getTime() && targetMs <= endBound.getTime();
}

function SequentialDatePicker({
  label,
  part,
  onChange,
  minDate = null,
  maxDate = null,
  ariaPrefix = 'Filter',
}) {
  const allYears = getYearOptions();
  const minYear = minDate ? minDate.getFullYear() : null;
  const maxYear = maxDate ? maxDate.getFullYear() : null;

  const yearOptions = allYears.filter((yStr) => {
    const y = Number(yStr);
    if (minYear !== null && y < minYear) return false;
    if (maxYear !== null && y > maxYear) return false;
    return true;
  });

  const selectedYear = part.year ? Number(part.year) : null;
  const monthOptions = MONTH_OPTIONS.filter((m) => {
    if (!selectedYear) return false;
    const mNum = Number(m.value);
    if (minDate && selectedYear === minDate.getFullYear() && mNum < minDate.getMonth() + 1) {
      return false;
    }
    if (maxDate && selectedYear === maxDate.getFullYear() && mNum > maxDate.getMonth() + 1) {
      return false;
    }
    return true;
  });

  const selectedMonth = part.month ? Number(part.month) : null;
  const maxDays = getDaysInMonth(selectedYear, selectedMonth);
  const dayOptions = Array.from({ length: maxDays }, (_, i) => i + 1).filter((d) => {
    if (!selectedYear || !selectedMonth) return false;
    if (
      minDate &&
      selectedYear === minDate.getFullYear() &&
      selectedMonth === minDate.getMonth() + 1 &&
      d < minDate.getDate()
    ) {
      return false;
    }
    if (
      maxDate &&
      selectedYear === maxDate.getFullYear() &&
      selectedMonth === maxDate.getMonth() + 1 &&
      d > maxDate.getDate()
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-1.5">
      {label && <span className="block text-[11px] font-bold text-slate-600">{label}</span>}
      <div className="grid grid-cols-3 gap-1.5">
        <select
          value={part.year || ''}
          onChange={(e) => {
            const nextYear = e.target.value;
            onChange({
              year: nextYear,
              month: nextYear ? part.month : '',
              day: nextYear && part.month ? part.day : '',
            });
          }}
          aria-label={`${ariaPrefix} - Tahun`}
          className="px-2 py-2 min-h-[38px] text-xs font-bold rounded-xl bg-slate-50 border border-slate-200 text-slate-700 focus:border-[#34b086] cursor-pointer"
        >
          <option value="">Tahun</option>
          {yearOptions.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>

        <select
          value={part.month || ''}
          disabled={!part.year}
          onChange={(e) => {
            const nextMonth = e.target.value;
            onChange({
              year: part.year,
              month: nextMonth,
              day: nextMonth ? part.day : '',
            });
          }}
          aria-label={`${ariaPrefix} - Bulan`}
          className="px-2 py-2 min-h-[38px] text-xs font-bold rounded-xl bg-slate-50 border border-slate-200 text-slate-700 focus:border-[#34b086] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <option value="">Bulan (Opsional)</option>
          {monthOptions.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </select>

        <select
          value={part.day || ''}
          disabled={!part.year || !part.month}
          onChange={(e) => {
            onChange({
              year: part.year,
              month: part.month,
              day: e.target.value,
            });
          }}
          aria-label={`${ariaPrefix} - Tanggal`}
          className="px-2 py-2 min-h-[38px] text-xs font-bold rounded-xl bg-slate-50 border border-slate-200 text-slate-700 focus:border-[#34b086] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <option value="">Tgl (Opsional)</option>
          {dayOptions.map((d) => (
            <option key={d} value={String(d)}>
              {String(d).padStart(2, '0')}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

export function TimeRangeFilterSelect({
  value = EMPTY_DATE_FILTER,
  onChange,
  ariaLabel = 'Filter tanggal, bulan, tahun',
  className = '',
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  const current =
    value && typeof value === 'object' && value.start
      ? value
      : EMPTY_DATE_FILTER;

  useEffect(() => {
    if (!open) return undefined;
    const handlePointerDown = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const hasActiveFilter = Boolean(current.start?.year);
  const startMin = resolveStartDate(current.start);
  const maxEnd = resolveMaxEndDate(current.start);

  const startText = formatPartLabel(current.start);
  const endText = current.end?.year ? formatPartLabel(current.end) : '';
  const summaryLabel = !hasActiveFilter
    ? 'Filter Tanggal'
    : current.isRange
      ? `${startText} – ${endText || (maxEnd ? `${String(maxEnd.getDate()).padStart(2, '0')}/${String(maxEnd.getMonth() + 1).padStart(2, '0')}/${maxEnd.getFullYear()}` : '...')}`
      : startText;

  const maxEndDisplay = maxEnd
    ? `${String(maxEnd.getDate()).padStart(2, '0')}/${String(maxEnd.getMonth() + 1).padStart(2, '0')}/${maxEnd.getFullYear()}`
    : '';

  return (
    <div ref={containerRef} className={`relative inline-flex items-center gap-1.5 ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        aria-expanded={open}
        aria-label={ariaLabel}
        className={`inline-flex items-center gap-2 px-3 py-2 min-h-[40px] text-xs font-bold rounded-xl border transition-colors cursor-pointer ${
          hasActiveFilter
            ? 'bg-emerald-50 border-[#34b086] text-teal-900'
            : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
        }`}
      >
        <Calendar className="w-3.5 h-3.5 text-[#34b086] shrink-0" aria-hidden="true" />
        <span>{summaryLabel}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {hasActiveFilter && (
        <button
          type="button"
          onClick={() => onChange(EMPTY_DATE_FILTER)}
          aria-label="Reset filter tanggal"
          title="Reset filter tanggal"
          className="p-2 min-h-[40px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      )}

      {open && (
        <div
          role="dialog"
          aria-label={ariaLabel}
          className="absolute left-0 top-full mt-2 z-40 w-[min(92vw,360px)] p-4 rounded-2xl bg-white border border-slate-200 shadow-xl space-y-3.5"
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
            <span className="text-xs font-extrabold text-slate-800">
              Filter Tahun / Bulan / Tanggal
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Tutup filter tanggal"
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <SequentialDatePicker
            label={current.isRange ? 'Dari (Tahun → Bulan → Tanggal)' : 'Pilih Tahun → Bulan → Tanggal (Opsional)'}
            part={current.start}
            ariaPrefix={current.isRange ? 'Dari' : 'Filter'}
            onChange={(nextStart) => {
              const nextEnd = current.isRange
                ? clampEndPart(nextStart, current.end)
                : EMPTY_DATE_FILTER.end;
              onChange({
                isRange: current.isRange,
                start: nextStart,
                end: nextEnd,
              });
            }}
          />

          <label className="flex items-center gap-2 pt-1 text-xs font-bold text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={Boolean(current.isRange)}
              disabled={!current.start?.year}
              onChange={(e) => {
                const checked = e.target.checked;
                onChange({
                  isRange: checked,
                  start: current.start,
                  end: checked ? clampEndPart(current.start, current.end) : EMPTY_DATE_FILTER.end,
                });
              }}
              className="w-4 h-4 rounded accent-[#34b086] cursor-pointer disabled:opacity-50"
            />
            <span>Gunakan rentang waktu (maksimal 1 tahun)</span>
          </label>

          {current.isRange && current.start?.year && (
            <div className="pt-1 space-y-2 border-t border-slate-100">
              <SequentialDatePicker
                label="Sampai (Tahun → Bulan → Tanggal)"
                part={current.end}
                minDate={startMin}
                maxDate={maxEnd}
                ariaPrefix="Sampai"
                onChange={(nextEnd) => {
                  onChange({
                    isRange: true,
                    start: current.start,
                    end: clampEndPart(current.start, nextEnd),
                  });
                }}
              />
              {maxEndDisplay && (
                <p className="text-[11px] text-slate-500">
                  Maksimal rentang 1 tahun: sampai <strong>{maxEndDisplay}</strong>
                </p>
              )}
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => onChange(EMPTY_DATE_FILTER)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-600 cursor-pointer"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-[#5eb5d7] via-[#43c39b] to-[#34b086] text-white text-xs font-bold cursor-pointer"
            >
              Terapkan
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
