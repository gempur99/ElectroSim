import { useTranslation } from 'react-i18next';
import { useEditorStore } from '../editor/store';

const SERIES_COLORS = ['#0284c7', '#059669', '#d97706', '#dc2626', '#7c3aed'];

export function TimingDiagram() {
  const { t } = useTranslation();
  const timingHistory = useEditorStore((s) => s.timingHistory);

  if (timingHistory.length < 2) {
    return (
      <div className="rounded-md border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
        {t('editor.diagramEmpty')}
      </div>
    );
  }

  const cylinderNames = Array.from(
    new Set(timingHistory.flatMap((s) => Object.keys(s.cylinders))),
  );
  const signalNames = Array.from(
    new Set(timingHistory.flatMap((s) => Object.keys(s.signals))),
  ).slice(0, 6);

  const width = 280;
  const tMin = timingHistory[0].timeMs;
  const tMax = Math.max(tMin + 100, timingHistory[timingHistory.length - 1].timeMs);

  const xOf = (timeMs: number) => 24 + ((timeMs - tMin) / (tMax - tMin)) * (width - 36);

  return (
    <div className="space-y-4">
      {cylinderNames.length > 0 && (
        <div>
          <h4 className="mb-2 text-xs font-semibold text-slate-700">
            Displacement–Step (%)
          </h4>
          <svg
            viewBox={`0 0 ${width} ${Math.max(90, cylinderNames.length * 54 + 24)}`}
            className="w-full rounded-md border border-slate-200 bg-white"
          >
            {cylinderNames.map((name, idx) => {
              const yTop = 16 + idx * 54;
              const yBot = yTop + 36;
              const points = timingHistory
                .map((s) => {
                  const pct = s.cylinders[name] ?? 0;
                  const y = yBot - (pct / 100) * 32;
                  return `${xOf(s.timeMs).toFixed(1)},${y.toFixed(1)}`;
                })
                .join(' ');
              const color = SERIES_COLORS[idx % SERIES_COLORS.length];
              return (
                <g key={name}>
                  <line x1={24} y1={yBot} x2={width - 12} y2={yBot} stroke="#e2e8f0" strokeWidth={1} />
                  <line x1={24} y1={yTop + 4} x2={width - 12} y2={yTop + 4} stroke="#f1f5f9" strokeDasharray="3 3" strokeWidth={1} />
                  <text x={4} y={yTop + 24} fontSize={9} fontWeight={600} fill="#334155" fontFamily="var(--font-mono)">
                    {name}
                  </text>
                  <polyline fill="none" stroke={color} strokeWidth={1.8} points={points} />
                </g>
              );
            })}
            <text
              x={width - 12}
              y={Math.max(86, cylinderNames.length * 54 + 18)}
              textAnchor="end"
              fontSize={8}
              fill="#64748b"
              fontFamily="var(--font-mono)"
            >
              {(tMax / 1000).toFixed(1)}s
            </text>
          </svg>
        </div>
      )}

      {signalNames.length > 0 && (
        <div>
          <h4 className="mb-2 text-xs font-semibold text-slate-700">
            Signals (0 / 1)
          </h4>
          <svg
            viewBox={`0 0 ${width} ${Math.max(70, signalNames.length * 32 + 20)}`}
            className="w-full rounded-md border border-slate-200 bg-white"
          >
            {signalNames.map((name, idx) => {
              const yBase = 26 + idx * 32;
              const points = timingHistory
                .map((s) => {
                  const high = s.signals[name] ? 1 : 0;
                  const y = yBase - high * 16;
                  return `${xOf(s.timeMs).toFixed(1)},${y.toFixed(1)}`;
                })
                .join(' ');
              const color = SERIES_COLORS[(idx + 1) % SERIES_COLORS.length];
              return (
                <g key={name}>
                  <line x1={24} y1={yBase} x2={width - 12} y2={yBase} stroke="#f1f5f9" strokeWidth={1} />
                  <text x={4} y={yBase - 3} fontSize={9} fontWeight={600} fill="#334155" fontFamily="var(--font-mono)">
                    {name}
                  </text>
                  <polyline fill="none" stroke={color} strokeWidth={1.6} points={points} />
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </div>
  );
}
