import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';

const VIEWS = [
  { id: 'front', label: 'FRONT' },
  { id: 'left', label: 'LEFT' },
  { id: 'right', label: 'RIGHT' },
  { id: 'back', label: 'BACK' },
];

function BodySilhouetteSvg({ view }) {
  if (view === 'left' || view === 'right') {
    const flip = view === 'right' ? 'scale(-1, 1) translate(-100, 0)' : '';
    return (
      <g transform={flip} fill="#f8fafc" stroke="#334155" strokeWidth="1.6" strokeLinejoin="round">
        <ellipse cx="50" cy="20" rx="9" ry="11" />
        <path d="M46 31 L46 38 L39 43 L38 82 L41 104 L42 146 L40 176 L34 182 L49 182 L51 174 L53 144 L56 104 L59 80 L58 43 L53 38 L53 31 Z" />
        <path d="M48 45 L44 74 L43 102 L48 102 L51 74 L53 48" fill="none" />
      </g>
    );
  }

  return (
    <g fill="#f8fafc" stroke="#334155" strokeWidth="1.5" strokeLinejoin="round">
      <ellipse cx="50" cy="19" rx="9" ry="11" />
      <path d="M45 30 L45 36 L30 41 L24 72 L21 98 L27 99 L32 74 L35 52 L37 86 L34 102 L38 140 L39 175 L34 182 L44 182 L47 142 L50 108 L53 142 L56 182 L66 182 L61 175 L62 140 L66 102 L63 86 L65 52 L68 74 L73 99 L79 98 L76 72 L70 41 L55 36 L55 30 Z" />
      {view === 'back' ? (
        <>
          <line x1="50" y1="36" x2="50" y2="96" strokeDasharray="2 2" stroke="#94a3b8" />
          <path d="M38 45 Q44 56 47 58 M62 45 Q56 56 53 58" fill="none" stroke="#94a3b8" />
        </>
      ) : (
        <>
          <path d="M40 42 Q50 47 60 42" fill="none" stroke="#94a3b8" />
          <line x1="50" y1="45" x2="50" y2="92" stroke="#cbd5e1" />
        </>
      )}
    </g>
  );
}

export function BodyChartDiagram({
  value = { markers: [], catatan: '' },
  onChange,
  editable = false,
}) {
  const [markerLabel, setMarkerLabel] = useState('');
  const markers = Array.isArray(value?.markers) ? value.markers : [];
  const catatan = value?.catatan || '';

  const handleSvgClick = (e, view) => {
    if (!editable || !onChange) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const xPct = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const yPct = Math.round(((e.clientY - rect.top) / rect.height) * 100);
    const nextMarker = {
      id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      view,
      xPct: Math.max(5, Math.min(95, xPct)),
      yPct: Math.max(5, Math.min(95, yPct)),
      label: String(markerLabel || '').trim() || `Titik ${markers.length + 1}`,
    };
    onChange({
      ...value,
      markers: [...markers, nextMarker],
    });
    setMarkerLabel('');
  };

  const handleRemoveMarker = (markerId) => {
    if (!editable || !onChange) return;
    onChange({
      ...value,
      markers: markers.filter((m) => m.id !== markerId),
    });
  };

  return (
    <div className="space-y-2.5">
      {editable && (
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            maxLength={80}
            value={markerLabel}
            onChange={(e) => setMarkerLabel(e.target.value)}
            placeholder="Label titik (opsional) lalu klik gambar tubuh..."
            className="flex-1 min-w-[180px] px-3 py-1.5 text-xs rounded-lg bg-white border border-slate-300"
          />
          {markers.length > 0 && (
            <button
              type="button"
              onClick={() => onChange && onChange({ ...value, markers: [] })}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 text-[11px] font-bold cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Titik</span>
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-4 gap-2 p-2.5 rounded-xl bg-white border border-slate-200">
        {VIEWS.map((v) => {
          const viewMarkers = markers
            .map((m, idx) => ({ ...m, num: idx + 1 }))
            .filter((m) => m.view === v.id);
          return (
            <div key={v.id} className="flex flex-col items-center space-y-1">
              <div
                onClick={(e) => handleSvgClick(e, v.id)}
                title={editable ? `Klik untuk menandai area (${v.label})` : v.label}
                className={`relative w-full max-w-[92px] aspect-[100/190] rounded-lg border border-slate-100 bg-slate-50/60 overflow-hidden ${
                  editable ? 'cursor-crosshair hover:border-teal-400' : ''
                }`}
              >
                <svg viewBox="0 0 100 190" className="w-full h-full">
                  <BodySilhouetteSvg view={v.id} />
                </svg>
                {viewMarkers.map((mk) => (
                  <button
                    key={mk.id}
                    type="button"
                    disabled={!editable}
                    onClick={(ev) => {
                      ev.stopPropagation();
                      handleRemoveMarker(mk.id);
                    }}
                    title={editable ? `${mk.label} (klik untuk hapus)` : mk.label}
                    style={{ left: `${mk.xPct}%`, top: `${mk.yPct}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-rose-600 text-white text-[9px] font-extrabold flex items-center justify-center shadow ring-1 ring-white ${
                      editable ? 'cursor-pointer hover:bg-rose-700' : 'cursor-default'
                    }`}
                  >
                    {mk.num}
                  </button>
                ))}
              </div>
              <span className="text-[10px] font-extrabold tracking-wider text-slate-600">
                {v.label}
              </span>
            </div>
          );
        })}
      </div>

      {markers.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {markers.map((mk, idx) => (
            <span
              key={mk.id}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-50 border border-rose-200 text-[10px] font-semibold text-rose-800"
            >
              <span>
                #{idx + 1} ({String(mk.view || '').toUpperCase()}): {mk.label}
              </span>
              {editable && (
                <button
                  type="button"
                  onClick={() => handleRemoveMarker(mk.id)}
                  className="text-rose-600 hover:text-rose-900 font-bold cursor-pointer ml-0.5"
                >
                  ×
                </button>
              )}
            </span>
          ))}
        </div>
      )}

      {editable ? (
        <input
          type="text"
          maxLength={250}
          value={catatan}
          onChange={(e) => onChange && onChange({ ...value, catatan: e.target.value })}
          placeholder="Catatan lokasi keluhan pada Body Chart (opsional)..."
          className="w-full px-3 py-1.5 text-xs rounded-lg bg-white border border-slate-300"
        />
      ) : (
        catatan && (
          <p className="text-[11px] text-slate-600">
            <strong>Catatan Body Chart:</strong> {catatan}
          </p>
        )
      )}
    </div>
  );
}
