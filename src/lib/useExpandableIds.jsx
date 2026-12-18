import React, { useCallback, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

export function useExpandableIds() {
  const [expandedIds, setExpandedIds] = useState([]);

  const isExpanded = useCallback((id) => expandedIds.includes(id), [expandedIds]);

  const toggleOne = useCallback((id) => {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const expandOne = useCallback((id) => {
    setExpandedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }, []);

  const areAllExpanded = useCallback(
    (visibleIds) =>
      Array.isArray(visibleIds) &&
      visibleIds.length > 0 &&
      visibleIds.every((id) => expandedIds.includes(id)),
    [expandedIds]
  );

  const toggleAll = useCallback((visibleIds) => {
    if (!Array.isArray(visibleIds) || visibleIds.length === 0) return;
    setExpandedIds((prev) => {
      const allOpen = visibleIds.every((id) => prev.includes(id));
      if (allOpen) {
        return prev.filter((id) => !visibleIds.includes(id));
      }
      return Array.from(new Set([...prev, ...visibleIds]));
    });
  }, []);

  return { isExpanded, toggleOne, expandOne, areAllExpanded, toggleAll };
}

export function ExpandToggleButton({
  expanded,
  onClick,
  openLabel = 'Buka Detail',
  closeLabel = 'Tutup Detail',
  className = '',
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={expanded}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
        expanded
          ? 'bg-emerald-50 border-[#34b086] text-teal-900'
          : 'bg-white hover:bg-slate-100 border-slate-200 text-slate-700'
      } ${className}`}
    >
      {expanded ? (
        <ChevronUp className="w-3.5 h-3.5 text-[#34b086] shrink-0" aria-hidden="true" />
      ) : (
        <ChevronDown className="w-3.5 h-3.5 text-[#34b086] shrink-0" aria-hidden="true" />
      )}
      <span>{expanded ? closeLabel : openLabel}</span>
    </button>
  );
}
