import { AlertTriangle, Box, CheckCircle2, FlipHorizontal2, Gauge, RotateCw, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getComponentDef } from '../../library/registry';
import { resolveValveControls } from '../../model/valveControls';
import { TimingDiagram } from '../../viz/TimingDiagram';
import { useEditorStore } from '../store';

const WIRE_COLORS = [
  { label: 'L1 / +24V', value: '#dc2626' },
  { label: 'L2', value: '#1e293b' },
  { label: 'L3', value: '#64748b' },
  { label: 'N / 0V', value: '#2563eb' },
  { label: 'Control', value: '#d97706' },
  { label: 'PE', value: '#059669' },
  { label: 'Air', value: '#0284c7' },
];

interface InspectorPanelProps {
  onOpenCutaway3D?: (componentType: string) => void;
  isDark?: boolean;
  onClose?: () => void;
}

export function InspectorPanel({ onOpenCutaway3D, isDark = false, onClose }: InspectorPanelProps) {
  const { t } = useTranslation();
  const [tab, setTab] = useState<'properties' | 'diagnostics' | 'diagram'>('properties');

  const project = useEditorStore((s) => s.project);
  const selectedIds = useEditorStore((s) => s.selectedComponentIds);
  const selectedWireId = useEditorStore((s) => s.selectedWireId);
  const snapshot = useEditorStore((s) => s.snapshot);
  const tool = useEditorStore((s) => s.tool);
  const probePortA = useEditorStore((s) => s.probePortA);
  const probePortB = useEditorStore((s) => s.probePortB);
  const clearProbe = useEditorStore((s) => s.clearProbe);

  const updateLabel = useEditorStore((s) => s.updateComponentLabel);
  const updateParam = useEditorStore((s) => s.updateComponentParam);
  const rotateSelected = useEditorStore((s) => s.rotateSelected);
  const mirrorSelected = useEditorStore((s) => s.mirrorSelected);
  const deleteSelection = useEditorStore((s) => s.deleteSelection);
  const resetProtection = useEditorStore((s) => s.resetProtection);
  const tripTestProtection = useEditorStore((s) => s.tripTestProtection);
  const updateWireStyle = useEditorStore((s) => s.updateWireStyle);
  const updateWireWaypoints = useEditorStore((s) => s.updateWireWaypoints);
  const deleteWire = useEditorStore((s) => s.deleteWire);
  const highlightDiagnostic = useEditorStore((s) => s.highlightDiagnostic);

  const selectedComp =
    selectedIds.length === 1
      ? project.components.find((c) => c.id === selectedIds[0])
      : undefined;
  const selectedDef = selectedComp ? getComponentDef(selectedComp.type) : undefined;
  const selectedWire = selectedWireId
    ? project.wires.find((w) => w.id === selectedWireId)
    : undefined;

  const portAReading = probePortA ? snapshot.ports[probePortA] : undefined;
  const portBReading = probePortB ? snapshot.ports[probePortB] : undefined;
  const deltaV =
    portAReading && portBReading
      ? Math.abs(
          Math.max(portAReading.voltageDc, portAReading.voltageAcRms) -
            Math.max(portBReading.voltageDc, portBReading.voltageAcRms),
        )
      : null;

  const diagCount = snapshot.diagnostics.length;

  return (
    <aside className="flex h-full w-[min(92vw,22rem)] shrink-0 flex-col border-l border-slate-200 bg-white lg:w-72 xl:w-80 dark:border-slate-800 dark:bg-slate-900">
      {onClose && (
        <div className="flex items-center justify-between border-b border-slate-200 px-3 py-2.5 dark:border-slate-800">
          <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
            {t('tabs.properties')}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('app.close')}
            className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
      {tool === 'probe' && (
        <div className="border-b border-slate-200 bg-sky-50/70 p-3 dark:border-slate-800 dark:bg-sky-950/40">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-sky-900 dark:text-sky-200">
              <Gauge className="h-3.5 w-3.5 text-sky-700 dark:text-sky-400" />
              {t('app.probeTool')}
            </span>
            {(probePortA || probePortB) && (
              <button
                type="button"
                onClick={clearProbe}
                className="text-xs font-medium text-sky-700 hover:underline dark:text-sky-300"
              >
                {t('app.reset')}
              </button>
            )}
          </div>
          <p className="mt-1 text-[11px] leading-snug text-slate-600 dark:text-slate-300">
            {t('editor.probeInstruction')}
          </p>
          <div className="mt-2 space-y-1 font-mono text-xs tabular-nums">
            <div className="flex justify-between">
              <span className="text-slate-600 dark:text-slate-400">{t('editor.probePointA')}:</span>
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {portAReading
                  ? portAReading.pressureBar > 0 || probePortA?.includes(':')
                    ? portAReading.pressureBar > 0
                      ? `${portAReading.pressureBar.toFixed(2)} bar`
                      : `${portAReading.voltageAcRms > 1 ? `${portAReading.voltageAcRms.toFixed(1)} VAC` : `${portAReading.voltageDc.toFixed(1)} VDC`}`
                    : '0'
                  : t('editor.probeNoReading')}
              </span>
            </div>
            {portBReading && (
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">{t('editor.probePointB')}:</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {portBReading.pressureBar > 0
                    ? `${portBReading.pressureBar.toFixed(2)} bar`
                    : `${portBReading.voltageAcRms > 1 ? `${portBReading.voltageAcRms.toFixed(1)} VAC` : `${portBReading.voltageDc.toFixed(1)} VDC`}`}
                </span>
              </div>
            )}
            {deltaV !== null && (
              <div className="flex justify-between border-t border-sky-200 pt-1 dark:border-sky-800/70">
                <span className="text-slate-700 dark:text-slate-300">{t('editor.probeDeltaV')}:</span>
                <span className="font-bold text-sky-800 dark:text-sky-300">{deltaV.toFixed(1)} V</span>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="flex border-b border-slate-200 px-2 pt-2 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setTab('properties')}
          className={`flex-1 border-b-2 px-2 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
            tab === 'properties'
              ? 'border-sky-600 text-sky-700 dark:border-sky-400 dark:text-sky-300'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          {t('tabs.properties')}
        </button>
        <button
          type="button"
          onClick={() => setTab('diagnostics')}
          className={`flex-1 border-b-2 px-2 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
            tab === 'diagnostics'
              ? 'border-sky-600 text-sky-700 dark:border-sky-400 dark:text-sky-300'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          {t('tabs.diagnostics')}
          {diagCount > 0 ? ` (${diagCount})` : ''}
        </button>
        <button
          type="button"
          onClick={() => setTab('diagram')}
          className={`flex-1 border-b-2 px-2 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
            tab === 'diagram'
              ? 'border-sky-600 text-sky-700 dark:border-sky-400 dark:text-sky-300'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          {t('tabs.diagram')}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {tab === 'properties' && (
          <>
            {!selectedComp && !selectedWire && (
              <div className="rounded-md border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-600 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300">
                {t('editor.noSelection')}
              </div>
            )}

            {selectedComp && selectedDef && (
              <div className="space-y-4">
                <div className="flex items-start justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {t(selectedDef.nameKey)}
                    </h3>
                    <div className="mt-0.5 flex items-center gap-1.5 font-mono text-xs text-slate-500 dark:text-slate-400">
                      <span>{selectedComp.label}</span>
                      <span aria-hidden="true">·</span>
                      <span>{selectedComp.rotation}°</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={rotateSelected}
                      title={t('app.rotate')}
                      className="rounded border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                    >
                      <RotateCw className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={mirrorSelected}
                      title={t('app.mirror')}
                      className="rounded border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                    >
                      <FlipHorizontal2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={deleteSelection}
                      title={t('app.delete')}
                      className="rounded border border-slate-200 p-1.5 text-red-600 hover:bg-red-50 dark:border-slate-700 dark:text-red-400 dark:hover:bg-red-950/50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {onOpenCutaway3D && (
                  <button
                    type="button"
                    onClick={() => onOpenCutaway3D(selectedComp.type)}
                    className="flex w-full items-center justify-center gap-1.5 rounded-md border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-800 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-300 dark:hover:bg-sky-900/60"
                  >
                    <Box className="h-3.5 w-3.5" />
                    <span>{t('editor.inspect3d')}</span>
                  </button>
                )}

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    {t('param.label')}
                  </label>
                  <input
                    type="text"
                    value={selectedComp.label}
                    onChange={(e) => updateLabel(selectedComp.id, e.target.value)}
                    className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-sky-400"
                  />
                </div>

                {(() => {
                  const valveControls =
                    selectedDef.behavior.kind === 'directional_valve'
                      ? resolveValveControls(selectedComp, selectedDef)
                      : null;

                  return (
                    <>
                      {selectedDef.params
                        .filter((param) => {
                          if (!valveControls) return true;
                          if (param.key === 'solenoid14') return valveControls.left === 'solenoid';
                          if (param.key === 'solenoid12') return valveControls.right === 'solenoid';
                          return true;
                        })
                        .map((param) => {
                          const val = selectedComp.params[param.key] ?? param.defaultValue;
                          return (
                            <div key={param.key}>
                              <label className="mb-1 flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                                <span>{t(param.labelKey)}</span>
                                {param.unit && (
                                  <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500">
                                    {param.unit}
                                  </span>
                                )}
                              </label>
                              {param.type === 'number' && (
                                <input
                                  type="number"
                                  value={Number(val)}
                                  min={param.min}
                                  max={param.max}
                                  step={param.step ?? 1}
                                  onChange={(e) =>
                                    updateParam(
                                      selectedComp.id,
                                      param.key,
                                      Number(e.target.value),
                                    )
                                  }
                                  className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-sky-400"
                                />
                              )}
                              {param.type === 'string' && (
                                <input
                                  type="text"
                                  value={String(val)}
                                  onChange={(e) =>
                                    updateParam(selectedComp.id, param.key, e.target.value)
                                  }
                                  className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-sky-400"
                                />
                              )}
                              {param.type === 'boolean' && (
                                <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                                  <input
                                    type="checkbox"
                                    checked={Boolean(val)}
                                    onChange={(e) =>
                                      updateParam(selectedComp.id, param.key, e.target.checked)
                                    }
                                    className="h-4 w-4 rounded border-slate-300 text-sky-600 dark:border-slate-600 dark:bg-slate-800"
                                  />
                                  <span>{Boolean(val) ? 'ON' : 'OFF'}</span>
                                </label>
                              )}
                              {param.type === 'select' && param.options && (
                                <select
                                  value={String(val)}
                                  onChange={(e) =>
                                    updateParam(selectedComp.id, param.key, e.target.value)
                                  }
                                  className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-sky-400"
                                >
                                  {param.options.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                      {t(opt.labelKey)}
                                    </option>
                                  ))}
                                </select>
                              )}
                            </div>
                          );
                        })}
                      {valveControls &&
                        valveControls.left === 'none' &&
                        valveControls.right === 'none' && (
                          <p className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-2 text-[11px] leading-snug text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200">
                            {t('editor.kkaPlainHint')}
                          </p>
                        )}
                      {valveControls &&
                        (valveControls.left === 'pneumatic_pilot' ||
                          valveControls.right === 'pneumatic_pilot') && (
                          <p className="rounded-md border border-sky-200 bg-sky-50 px-2.5 py-2 text-[11px] leading-snug text-sky-900 dark:border-sky-800/70 dark:bg-sky-950/40 dark:text-sky-200">
                            {t('editor.kkaPilotHint')}
                          </p>
                        )}
                    </>
                  );
                })()}

                {selectedDef.behavior.kind === 'protection' && (
                  <div className="flex gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => resetProtection(selectedComp.id)}
                      className="flex-1 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      {t('editor.resetTrip')}
                    </button>
                    <button
                      type="button"
                      onClick={() => tripTestProtection(selectedComp.id)}
                      className="flex-1 rounded-md border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-900 hover:bg-amber-100 dark:border-amber-700/80 dark:bg-amber-950/50 dark:text-amber-200 dark:hover:bg-amber-900/50"
                    >
                      {t('editor.tripTest')}
                    </button>
                  </div>
                )}

                {snapshot.components[selectedComp.id] && (
                  <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
                    <h4 className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {t('editor.liveValues')}
                    </h4>
                    <div className="space-y-1 rounded-md border border-slate-200 bg-slate-50 p-2.5 font-mono text-xs tabular-nums dark:border-slate-700 dark:bg-slate-800/70">
                      {selectedDef.domain !== 'pneumatic' && (
                        <>
                          <div className="flex justify-between">
                            <span className="text-slate-500 dark:text-slate-400">Voltage:</span>
                            <span className="font-semibold text-slate-900 dark:text-slate-100">
                              {snapshot.components[selectedComp.id].voltageDropV.toFixed(1)} V
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-500 dark:text-slate-400">Current:</span>
                            <span className="font-semibold text-slate-900 dark:text-slate-100">
                              {snapshot.components[selectedComp.id].currentA.toFixed(2)} A
                            </span>
                          </div>
                        </>
                      )}
                      {selectedDef.behavior.kind === 'motor' && (
                        <div className="flex justify-between">
                          <span className="text-slate-500 dark:text-slate-400">Speed:</span>
                          <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                            {snapshot.components[selectedComp.id].motorRpm} RPM
                          </span>
                        </div>
                      )}
                      {selectedDef.behavior.kind === 'cylinder' && (
                        <>
                          <div className="flex justify-between">
                            <span className="text-slate-500 dark:text-slate-400">Stroke:</span>
                            <span className="font-semibold text-sky-700 dark:text-sky-400">
                              {snapshot.components[selectedComp.id].pistonMm.toFixed(1)} mm
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-500 dark:text-slate-400">Chamber A / B:</span>
                            <span className="font-semibold text-slate-900 dark:text-slate-100">
                              {snapshot.components[selectedComp.id].chamberAPressureBar.toFixed(1)} /{' '}
                              {snapshot.components[selectedComp.id].chamberBPressureBar.toFixed(1)} bar
                            </span>
                          </div>
                        </>
                      )}
                      {selectedDef.domain === 'pneumatic' &&
                        selectedDef.behavior.kind !== 'cylinder' && (
                          <div className="flex justify-between">
                            <span className="text-slate-500 dark:text-slate-400">Pressure:</span>
                            <span className="font-semibold text-sky-700 dark:text-sky-400">
                              {snapshot.components[selectedComp.id].pressureBar.toFixed(2)} bar
                            </span>
                          </div>
                        )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {selectedWire && (
              <div className="space-y-4">
                <div className="border-b border-slate-200 pb-3 dark:border-slate-800">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {t('editor.wireProperties')}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {selectedWire.domain === 'electric'
                      ? t('editor.domainElectric')
                      : t('editor.domainPneumatic')}
                  </p>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    {t('editor.wireColor')}
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {WIRE_COLORS.map((c) => (
                      <button
                        key={c.value}
                        type="button"
                        onClick={() => updateWireStyle(selectedWire.id, { color: c.value })}
                        className={`flex items-center gap-2 rounded border px-2 py-1.5 text-xs ${
                          selectedWire.style?.color === c.value
                            ? 'border-sky-600 bg-sky-50 font-semibold text-slate-900 dark:border-sky-400 dark:bg-sky-950/60 dark:text-sky-200'
                            : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                        }`}
                      >
                        <span
                          className="h-3 w-3 shrink-0 rounded-xs ring-1 ring-slate-900/10 dark:ring-white/20"
                          style={{ backgroundColor: c.value }}
                        />
                        <span className="truncate">{c.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => updateWireWaypoints(selectedWire.id, [])}
                    className="flex-1 rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    {t('editor.clearWaypoints')}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteWire(selectedWire.id)}
                    className="flex-1 rounded-md border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100 dark:border-red-800/70 dark:bg-red-950/50 dark:text-red-300 dark:hover:bg-red-900/50"
                  >
                    {t('editor.deleteWire')}
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {tab === 'diagnostics' && (
          <div className="space-y-2.5">
            {diagCount === 0 ? (
              <div className="flex items-start gap-2.5 rounded-md border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-200">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                <span>{t('editor.diagnosticsEmpty')}</span>
              </div>
            ) : (
              snapshot.diagnostics.map((diag) => {
                const isError = diag.severity === 'error';
                return (
                  <button
                    key={diag.id}
                    type="button"
                    onClick={() => highlightDiagnostic(diag)}
                    className={`w-full rounded-md border p-3 text-left transition-colors ${
                      isError
                        ? 'border-red-200 bg-red-50/70 hover:bg-red-100/70 dark:border-red-800/70 dark:bg-red-950/40 dark:hover:bg-red-900/40'
                        : 'border-amber-200 bg-amber-50/70 hover:bg-amber-100/70 dark:border-amber-800/70 dark:bg-amber-950/40 dark:hover:bg-amber-900/40'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <AlertTriangle
                        className={`h-3.5 w-3.5 shrink-0 ${
                          isError ? 'text-red-600 dark:text-red-400' : 'text-amber-600 dark:text-amber-400'
                        }`}
                      />
                      <span className="font-mono text-xs font-bold text-slate-900 dark:text-slate-100">
                        {diag.code}
                      </span>
                      <span aria-hidden="true" className="text-slate-400 dark:text-slate-500">
                        ·
                      </span>
                      <span className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {t(diag.titleKey)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                      {t(diag.messageKey, diag.messageParams ?? {})}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        )}

        {tab === 'diagram' && <TimingDiagram isDark={isDark} />}
      </div>
    </aside>
  );
}
