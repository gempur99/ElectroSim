import { Box, Eye, Layers, Play, RotateCcw, Search, Square, X, Zap } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ALL_COMPONENTS } from '../library/registry';
import type { ComponentCategory } from '../model/types';
import { CutawayViewport } from './CutawayViewport';
import { getCutawaySpec, getGroupedCutawayComponents } from './cutawaySpecs';

interface CutawayModalProps {
  open: boolean;
  initialType?: string;
  onClose: () => void;
}

const CATEGORY_ORDER: ComponentCategory[] = [
  'pneu_actuators',
  'pneu_valves',
  'pneu_flow',
  'pneu_supply',
  'elec_control',
  'elec_protection',
  'elec_switches',
  'elec_loads',
  'elec_sources',
];

export function CutawayModal({ open, initialType, onClose }: CutawayModalProps) {
  const { t, i18n } = useTranslation();
  const isId = i18n.language === 'id';

  const [selectedType, setSelectedType] = useState<string>(initialType || 'valve_52_single');
  const [search, setSearch] = useState('');
  const [primaryActive, setPrimaryActive] = useState(false);
  const [secondaryActive, setSecondaryActive] = useState(false);
  const [cutawayOpen, setCutawayOpen] = useState(1);
  const [autoDemo, setAutoDemo] = useState(true);
  const [resetTick, setResetTick] = useState(0);

  useEffect(() => {
    if (open && initialType) {
      setSelectedType(initialType);
    }
  }, [open, initialType]);

  // Reset component action states cleanly when switching components
  useEffect(() => {
    setPrimaryActive(false);
    setSecondaryActive(false);
    setAutoDemo(true);
    setCutawayOpen(1);
  }, [selectedType]);

  const spec = useMemo(() => getCutawaySpec(selectedType), [selectedType]);
  const grouped = useMemo(() => getGroupedCutawayComponents(), []);

  // Auto-demo cycles through idle -> active (-> secondary if available)
  useEffect(() => {
    if (!open || !autoDemo) return;
    const hasSecondary = Boolean(spec.secondaryLabelId);
    let phase = 0;

    const applyPhase = (p: number) => {
      if (p === 0) {
        setPrimaryActive(false);
        setSecondaryActive(false);
      } else if (p === 1) {
        setPrimaryActive(true);
        setSecondaryActive(false);
      } else {
        setPrimaryActive(false);
        setSecondaryActive(true);
      }
    };

    applyPhase(1);
    phase = 1;
    const id = window.setInterval(() => {
      const steps = hasSecondary ? 3 : 2;
      phase = (phase + 1) % steps;
      applyPhase(phase);
    }, 2200);

    return () => window.clearInterval(id);
  }, [open, autoDemo, spec.secondaryLabelId, selectedType]);

  if (!open) return null;

  const query = search.trim().toLowerCase();
  const filteredFlat = ALL_COMPONENTS.filter((c) => {
    if (!query) return true;
    return t(c.nameKey).toLowerCase().includes(query) || c.type.toLowerCase().includes(query);
  });

  const activeDef = ALL_COMPONENTS.find((c) => c.type === selectedType) ?? ALL_COMPONENTS[0];

  const currentStatusText = secondaryActive
    ? isId
      ? spec.secondaryStateId ?? spec.activeStateId
      : spec.secondaryStateEn ?? spec.activeStateEn
    : primaryActive
      ? isId
        ? spec.activeStateId
        : spec.activeStateEn
      : isId
        ? spec.idleStateId
        : spec.idleStateEn;

  const handleManualPrimary = () => {
    setAutoDemo(false);
    setPrimaryActive((prev) => {
      const next = !prev;
      if (next) setSecondaryActive(false);
      return next;
    });
  };

  const handleManualSecondary = () => {
    setAutoDemo(false);
    setSecondaryActive((prev) => {
      const next = !prev;
      if (next) setPrimaryActive(false);
      return next;
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-1.5 sm:p-3 md:p-4 dark:bg-slate-950/80">
      <div className="flex h-[94dvh] w-full max-w-7xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl sm:h-[92dvh] dark:border-slate-700 dark:bg-slate-900">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:px-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-sky-50 text-sky-700 border border-sky-200 dark:border-sky-800 dark:bg-sky-950/70 dark:text-sky-400">
              <Box className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-semibold text-slate-900 sm:text-base dark:text-slate-100">
                {t('cutaway.modalTitle')}
              </h2>
              <p className="hidden truncate text-xs text-slate-500 sm:block dark:text-slate-400">
                {t('cutaway.modalSubtitle')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t('cutaway.close')}
            className="rounded-md border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mobile component picker */}
        <div className="flex shrink-0 items-center gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2 md:hidden dark:border-slate-800 dark:bg-slate-900">
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            aria-label={t('tabs.library')}
            className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            {CATEGORY_ORDER.map((cat) => {
              const items = grouped[cat];
              if (!items || items.length === 0) return null;
              return (
                <optgroup key={cat} label={t(`categories.${cat}`)}>
                  {items.map((item) => (
                    <option key={item.type} value={item.type}>
                      {t(item.nameKey)}
                    </option>
                  ))}
                </optgroup>
              );
            })}
          </select>
        </div>

        {/* Main Studio Split */}
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto md:flex-row md:overflow-hidden">
          {/* Left Component Directory (Desktop) */}
          <aside className="hidden w-52 shrink-0 flex-col border-r border-slate-200 bg-slate-50/70 md:flex lg:w-64 dark:border-slate-800 dark:bg-slate-900/90">
            <div className="border-b border-slate-200 p-2.5 dark:border-slate-800">
              <div className="relative">
                <Search className="pointer-events-none absolute top-2 left-2.5 h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t('editor.searchComponents')}
                  className="w-full rounded-md border border-slate-200 bg-white py-1.5 pr-2.5 pl-8 text-xs text-slate-800 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-3">
              {query ? (
                <div className="space-y-1">
                  {filteredFlat.map((def) => (
                    <button
                      key={def.type}
                      type="button"
                      onClick={() => setSelectedType(def.type)}
                      className={`w-full rounded-md px-2.5 py-1.5 text-left text-xs transition-colors ${
                        selectedType === def.type
                          ? 'bg-sky-700 font-semibold text-white'
                          : 'text-slate-700 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      {t(def.nameKey)}
                    </button>
                  ))}
                </div>
              ) : (
                CATEGORY_ORDER.map((cat) => {
                  const items = grouped[cat];
                  if (!items || items.length === 0) return null;
                  return (
                    <div key={cat}>
                      <div className="px-2 pb-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        {t(`categories.${cat}`)}
                      </div>
                      <div className="space-y-0.5">
                        {items.map((def) => (
                          <button
                            key={def.type}
                            type="button"
                            onClick={() => setSelectedType(def.type)}
                            className={`w-full rounded-md px-2.5 py-1.5 text-left text-xs transition-colors ${
                              selectedType === def.type
                                ? 'bg-sky-700 font-semibold text-white'
                                : 'text-slate-700 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800'
                            }`}
                          >
                            {t(def.nameKey)}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </aside>

          {/* Center 3D Viewport + Clean Non-Blurred Control Dock */}
          <div className="relative flex min-h-0 min-w-0 shrink-0 flex-col bg-[#eef2f6] md:flex-1 md:shrink">
            <div className="relative h-[44dvh] min-h-[250px] md:h-auto md:min-h-0 md:flex-1">
              <CutawayViewport
                componentType={selectedType}
                controlState={{
                  primaryActive,
                  secondaryActive,
                  cutawayOpen,
                  autoDemo,
                }}
                resetCameraTick={resetTick}
              />

              {/* Compact Top-Left Orbit Hint */}
              <div className="pointer-events-none absolute top-3 left-3 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 shadow-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                {t('cutaway.orbitHint')}
              </div>

              {/* Top-Right Reset Camera Button */}
              <button
                type="button"
                onClick={() => setResetTick((n) => n + 1)}
                className="absolute top-3 right-3 flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 shadow-xs hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{t('cutaway.resetCamera')}</span>
              </button>
            </div>

            {/* Bottom Interactive Action Bar (Solid crisp surface, zero backdrop-blur) */}
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-white px-3 py-2 sm:gap-3 sm:px-4 sm:py-2.5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={handleManualPrimary}
                  className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-semibold transition-colors sm:px-3 ${
                    primaryActive
                      ? 'border-sky-700 bg-sky-700 text-white'
                      : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  <Zap className="h-3.5 w-3.5" />
                  <span>{isId ? spec.primaryLabelId : spec.primaryLabelEn}</span>
                </button>

                {spec.secondaryLabelId && (
                  <button
                    type="button"
                    onClick={handleManualSecondary}
                    className={`flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      secondaryActive
                        ? 'border-amber-600 bg-amber-600 text-white'
                        : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    <Layers className="h-3.5 w-3.5" />
                    <span>{isId ? spec.secondaryLabelId : spec.secondaryLabelEn}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setAutoDemo((v) => !v)}
                  className={`flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                    autoDemo
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  {autoDemo ? <Square className="h-3 w-3" /> : <Play className="h-3.5 w-3.5" />}
                  <span>{autoDemo ? t('cutaway.autoOn') : t('cutaway.autoOff')}</span>
                </button>
              </div>

              {/* Cutaway Cross-Section Slider */}
              <div className="flex w-full items-center gap-2 sm:w-auto sm:gap-2.5">
                <span className="flex shrink-0 items-center gap-1 text-xs font-medium text-slate-700 dark:text-slate-200">
                  <Eye className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                  {t('cutaway.sectionLabel')}
                </span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={cutawayOpen}
                  onChange={(e) => setCutawayOpen(Number(e.target.value))}
                  aria-label={t('cutaway.sectionLabel')}
                  className="h-1.5 min-w-[80px] flex-1 cursor-pointer accent-sky-700 sm:w-28 sm:flex-none"
                />
                <span className="w-9 shrink-0 text-right font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                  {Math.round(cutawayOpen * 100)}%
                </span>
              </div>
            </div>
          </div>

          {/* Right Mechanism Explanation & Internal Parts Card */}
          <aside className="flex w-full shrink-0 flex-col gap-3 border-t border-slate-200 bg-white p-4 md:w-64 md:overflow-y-auto md:border-t-0 md:border-l lg:w-80 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <div className="text-[11px] font-semibold text-sky-700 dark:text-sky-400">
                {t(`categories.${activeDef.category}`)}
              </div>
              <h3 className="mt-0.5 text-base font-bold text-slate-900 dark:text-slate-100">
                {t(activeDef.nameKey)}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {isId ? spec.summaryId : spec.summaryEn}
              </p>
            </div>

            <div
              className={`rounded-lg border p-3 ${
                secondaryActive
                  ? 'border-amber-300 bg-amber-50 dark:border-amber-700/70 dark:bg-amber-950/40'
                  : primaryActive
                    ? 'border-sky-300 bg-sky-50 dark:border-sky-700/70 dark:bg-sky-950/40'
                    : 'border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/70'
              }`}
            >
              <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                {t('cutaway.currentBehavior')}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-800 dark:text-slate-100">
                {currentStatusText}
              </p>
            </div>

            {spec.callouts.length > 0 && (
              <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
                <div className="mb-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
                  {t('cutaway.internalParts')}
                </div>
                <ul className="space-y-1.5">
                  {spec.callouts.map((part) => (
                    <li
                      key={part.labelEn}
                      className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300"
                    >
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-xs border border-black/15 dark:border-white/20"
                        style={{ backgroundColor: part.color }}
                      />
                      <span>{isId ? part.labelId : part.labelEn}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
