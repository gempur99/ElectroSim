import {
  Box,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eraser,
  Gauge,
  Grid,
  MousePointer,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  Redo2,
  RotateCcw,
  RotateCw,
  StepForward,
  Trash2,
  Undo2,
} from 'lucide-react';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Analytics } from '@vercel/analytics/react';
import { CircuitCanvas } from './editor/canvas/CircuitCanvas';
import { InspectorPanel } from './editor/panels/InspectorPanel';
import { LibraryPanel } from './editor/panels/LibraryPanel';
import { TemplateModal } from './editor/panels/TemplateModal';
import { useEditorStore } from './editor/store';
import { ProjectSchema, type LayerFilter } from './model/types';

const CutawayModal = lazy(() =>
  import('./viz3d/CutawayModal').then((m) => ({ default: m.CutawayModal })),
);

export default function App() {
  const { t, i18n } = useTranslation();
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [cutawayOpen, setCutawayOpen] = useState(false);
  const [cutawayInitialType, setCutawayInitialType] = useState<string | undefined>(undefined);
  const [leftPanelOpen, setLeftPanelOpen] = useState(true);
  const [rightPanelOpen, setRightPanelOpen] = useState(true);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const project = useEditorStore((s) => s.project);
  const historyPast = useEditorStore((s) => s.historyPast);
  const historyFuture = useEditorStore((s) => s.historyFuture);
  const selectedIds = useEditorStore((s) => s.selectedComponentIds);
  const selectedWireId = useEditorStore((s) => s.selectedWireId);
  const tool = useEditorStore((s) => s.tool);
  const snapshot = useEditorStore((s) => s.snapshot);
  const toastMessageKey = useEditorStore((s) => s.toastMessageKey);

  const initSimulation = useEditorStore((s) => s.initSimulation);
  const startSimulation = useEditorStore((s) => s.startSimulation);
  const pauseSimulation = useEditorStore((s) => s.pauseSimulation);
  const stepSimulation = useEditorStore((s) => s.stepSimulation);
  const resetSimulation = useEditorStore((s) => s.resetSimulation);
  const setSimSpeed = useEditorStore((s) => s.setSimSpeed);

  const setTool = useEditorStore((s) => s.setTool);
  const undo = useEditorStore((s) => s.undo);
  const redo = useEditorStore((s) => s.redo);
  const rotateSelected = useEditorStore((s) => s.rotateSelected);
  const mirrorSelected = useEditorStore((s) => s.mirrorSelected);
  const duplicateSelected = useEditorStore((s) => s.duplicateSelected);
  const deleteSelection = useEditorStore((s) => s.deleteSelection);
  const setGridSnap = useEditorStore((s) => s.setGridSnap);
  const setLayerFilter = useEditorStore((s) => s.setLayerFilter);
  const loadProject = useEditorStore((s) => s.loadProject);
  const clearCanvas = useEditorStore((s) => s.clearCanvas);
  const showToast = useEditorStore((s) => s.showToast);
  const clearToast = useEditorStore((s) => s.clearToast);

  useEffect(() => {
    initSimulation();
  }, [initSimulation]);

  useEffect(() => {
    if (!toastMessageKey) return;
    const id = setTimeout(() => clearToast(), 3500);
    return () => clearTimeout(id);
  }, [toastMessageKey, clearToast]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        deleteSelection();
      } else if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        rotateSelected();
      } else if (e.key.toLowerCase() === 'm') {
        e.preventDefault();
        mirrorSelected();
      } else if (e.key === ' ') {
        e.preventDefault();
        if (snapshot.running) pauseSimulation();
        else startSimulation();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undo, redo, deleteSelection, rotateSelected, mirrorSelected, snapshot.running, pauseSimulation, startSimulation]);

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.name.replace(/\s+/g, '_').toLowerCase()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = ProjectSchema.safeParse(JSON.parse(String(reader.result)));
        if (parsed.success) {
          loadProject(parsed.data);
          resetSimulation();
        } else {
          showToast('editor.invalidProjectFile');
        }
      } catch {
        showToast('editor.invalidProjectFile');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleExportSvg = () => {
    const svgEl = svgRef.current;
    if (!svgEl) return;
    const serializer = new XMLSerializer();
    const raw = serializer.serializeToString(svgEl);
    const blob = new Blob([raw], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.name.replace(/\s+/g, '_').toLowerCase()}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const toggleLanguage = () => {
    const next = i18n.language === 'id' ? 'en' : 'id';
    void i18n.changeLanguage(next);
  };

  const hasSelection = selectedIds.length > 0 || selectedWireId !== null;

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-slate-50 text-slate-900">
      {/* TOP BAR (3-Zone Contract) */}
      <header className="flex h-12 shrink-0 items-center justify-between gap-8 border-b border-slate-200 bg-white px-5">
        <span className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
          {t('app.title')}
        </span>

        <nav className="flex items-center gap-6 text-xs font-medium text-slate-600">
          <button
            type="button"
            onClick={() => setTemplatesOpen(true)}
            className="whitespace-nowrap shrink-0 hover:text-slate-900 hover:underline underline-offset-4"
          >
            {t('app.templates')}
          </button>
          <button
            type="button"
            onClick={() => {
              setCutawayInitialType(undefined);
              setCutawayOpen(true);
            }}
            className="flex items-center gap-1 whitespace-nowrap shrink-0 font-semibold text-sky-700 hover:text-sky-900 hover:underline underline-offset-4"
          >
            <Box className="h-3.5 w-3.5" />
            <span>{t('app.cutaway3d')}</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="whitespace-nowrap shrink-0 hover:text-slate-900 hover:underline underline-offset-4"
          >
            {t('app.importJson')}
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="whitespace-nowrap shrink-0 hover:text-slate-900 hover:underline underline-offset-4"
          >
            {t('app.exportJson')}
          </button>
          <button
            type="button"
            onClick={handleExportSvg}
            className="whitespace-nowrap shrink-0 hover:text-slate-900 hover:underline underline-offset-4"
          >
            {t('app.exportSvg')}
          </button>
          <button
            type="button"
            onClick={toggleLanguage}
            className="whitespace-nowrap shrink-0 font-mono hover:text-slate-900 hover:underline underline-offset-4"
          >
            {i18n.language.toUpperCase()}
          </button>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={snapshot.running ? pauseSimulation : startSimulation}
            className={`flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors ${
              snapshot.running
                ? 'bg-amber-600 hover:bg-amber-700'
                : 'bg-sky-700 hover:bg-sky-800'
            }`}
          >
            {snapshot.running ? (
              <>
                <Pause className="h-3.5 w-3.5" />
                {t('app.pause')}
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" />
                {t('app.run')}
              </>
            )}
          </button>
        </div>
      </header>

      {/* WORKSPACE TOOLBAR */}
      <div className="flex h-10 shrink-0 items-center justify-between gap-2 overflow-x-auto border-b border-slate-200 bg-slate-50 px-3 text-xs">
        <div className="flex items-center gap-1.5">
          {/* Toggle Left Panel */}
          <button
            type="button"
            onClick={() => setLeftPanelOpen((v) => !v)}
            aria-pressed={leftPanelOpen}
            aria-label={leftPanelOpen ? t('app.hideLeftPanel') : t('app.showLeftPanel')}
            title={leftPanelOpen ? t('app.hideLeftPanel') : t('app.showLeftPanel')}
            className={`flex items-center gap-1 rounded border px-2 py-1 font-medium whitespace-nowrap transition-colors ${
              leftPanelOpen
                ? 'border-sky-600 bg-sky-50 text-sky-800'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            {leftPanelOpen ? (
              <PanelLeftClose className="h-3.5 w-3.5" />
            ) : (
              <PanelLeftOpen className="h-3.5 w-3.5" />
            )}
            <span className="hidden md:inline">{t('tabs.library')}</span>
          </button>

          <div className="mx-1 h-4 w-px bg-slate-200" />

          {/* Simulation Transport */}
          <button
            type="button"
            onClick={stepSimulation}
            className="flex items-center gap-1 rounded border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap"
            title={t('app.step')}
          >
            <StepForward className="h-3.5 w-3.5" />
            <span>{t('app.step')}</span>
          </button>
          <button
            type="button"
            onClick={resetSimulation}
            className="flex items-center gap-1 rounded border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap"
            title={t('app.reset')}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{t('app.reset')}</span>
          </button>
          <select
            value={snapshot.speedMultiplier}
            onChange={(e) => setSimSpeed(Number(e.target.value))}
            aria-label={t('app.speed')}
            className="rounded border border-slate-200 bg-white px-2 py-1 font-mono text-xs text-slate-700 focus:outline-none"
          >
            <option value={0.5}>0.5×</option>
            <option value={1}>1×</option>
            <option value={2}>2×</option>
            <option value={5}>5×</option>
          </select>
          <span className="ml-1 font-mono text-xs tabular-nums text-slate-500 whitespace-nowrap">
            {(snapshot.simTimeMs / 1000).toFixed(2)}s
          </span>

          <div className="mx-2 h-4 w-px bg-slate-200" />

          {/* Tool Selector */}
          <button
            type="button"
            onClick={() => setTool('select')}
            className={`flex items-center gap-1 rounded border px-2.5 py-1 font-medium whitespace-nowrap ${
              tool === 'select'
                ? 'border-sky-600 bg-sky-50 text-sky-800'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            <MousePointer className="h-3.5 w-3.5" />
            <span>{t('app.selectTool')}</span>
          </button>
          <button
            type="button"
            onClick={() => setTool('probe')}
            className={`flex items-center gap-1 rounded border px-2.5 py-1 font-medium whitespace-nowrap ${
              tool === 'probe'
                ? 'border-sky-600 bg-sky-50 text-sky-800'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Gauge className="h-3.5 w-3.5" />
            <span>{t('app.probeTool')}</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Edit Commands */}
          <button
            type="button"
            onClick={undo}
            disabled={historyPast.length === 0}
            className="rounded border border-slate-200 bg-white p-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-40"
            title={t('app.undo')}
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={historyFuture.length === 0}
            className="rounded border border-slate-200 bg-white p-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-40"
            title={t('app.redo')}
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={rotateSelected}
            disabled={selectedIds.length === 0}
            className="rounded border border-slate-200 bg-white p-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-40"
            title={t('app.rotate')}
          >
            <RotateCw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={duplicateSelected}
            disabled={selectedIds.length === 0}
            className="rounded border border-slate-200 bg-white p-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-40"
            title={t('app.duplicate')}
          >
            <Copy className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={deleteSelection}
            disabled={!hasSelection}
            className="rounded border border-slate-200 bg-white p-1.5 text-red-600 hover:bg-red-50 disabled:opacity-40"
            title={t('app.delete')}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>

          <div className="mx-1 h-4 w-px bg-slate-200" />

          <button
            type="button"
            onClick={() => setGridSnap(!project.settings.gridSnap)}
            className={`flex items-center gap-1 rounded border px-2 py-1 font-medium whitespace-nowrap ${
              project.settings.gridSnap
                ? 'border-sky-600 bg-sky-50 text-sky-800'
                : 'border-slate-200 bg-white text-slate-600'
            }`}
            title={t('app.gridSnap')}
          >
            <Grid className="h-3.5 w-3.5" />
            <span>Snap</span>
          </button>

          <select
            value={project.settings.layerFilter}
            onChange={(e) => setLayerFilter(e.target.value as LayerFilter)}
            className="rounded border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 focus:outline-none"
          >
            <option value="all">{t('app.layerAll')}</option>
            <option value="electric">{t('app.layerElectric')}</option>
            <option value="pneumatic">{t('app.layerPneumatic')}</option>
          </select>

          <button
            type="button"
            onClick={clearCanvas}
            className="rounded border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100"
            title={t('app.clearCanvas')}
          >
            <Eraser className="h-3.5 w-3.5" />
          </button>

          <div className="mx-1 h-4 w-px bg-slate-200" />

          {/* Toggle Right Panel */}
          <button
            type="button"
            onClick={() => setRightPanelOpen((v) => !v)}
            aria-pressed={rightPanelOpen}
            aria-label={rightPanelOpen ? t('app.hideRightPanel') : t('app.showRightPanel')}
            title={rightPanelOpen ? t('app.hideRightPanel') : t('app.showRightPanel')}
            className={`flex items-center gap-1 rounded border px-2 py-1 font-medium whitespace-nowrap transition-colors ${
              rightPanelOpen
                ? 'border-sky-600 bg-sky-50 text-sky-800'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            {rightPanelOpen ? (
              <PanelRightClose className="h-3.5 w-3.5" />
            ) : (
              <PanelRightOpen className="h-3.5 w-3.5" />
            )}
            <span className="hidden md:inline">{t('tabs.properties')}</span>
          </button>
        </div>
      </div>

      {/* MAIN 3-PANE WORKSPACE */}
      <main className="relative flex flex-1 overflow-hidden">
        <div className={leftPanelOpen ? 'flex h-full shrink-0' : 'hidden'}>
          <LibraryPanel />
        </div>
        <div className="relative flex flex-1 overflow-hidden">
          <CircuitCanvas svgRef={svgRef} />
          <button
            type="button"
            onClick={() => setLeftPanelOpen((v) => !v)}
            aria-label={leftPanelOpen ? t('app.hideLeftPanel') : t('app.showLeftPanel')}
            title={leftPanelOpen ? t('app.hideLeftPanel') : t('app.showLeftPanel')}
            className="absolute top-1/2 left-0 z-20 flex h-12 w-5 -translate-y-1/2 items-center justify-center rounded-r-md border border-l-0 border-slate-200 bg-white/95 text-slate-600 shadow-xs transition-colors hover:bg-sky-50 hover:text-sky-700"
          >
            {leftPanelOpen ? (
              <ChevronLeft className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setRightPanelOpen((v) => !v)}
            aria-label={rightPanelOpen ? t('app.hideRightPanel') : t('app.showRightPanel')}
            title={rightPanelOpen ? t('app.hideRightPanel') : t('app.showRightPanel')}
            className="absolute top-1/2 right-0 z-20 flex h-12 w-5 -translate-y-1/2 items-center justify-center rounded-l-md border border-r-0 border-slate-200 bg-white/95 text-slate-600 shadow-xs transition-colors hover:bg-sky-50 hover:text-sky-700"
          >
            {rightPanelOpen ? (
              <ChevronRight className="h-3.5 w-3.5" />
            ) : (
              <ChevronLeft className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
        <div className={rightPanelOpen ? 'flex h-full shrink-0' : 'hidden'}>
          <InspectorPanel
            onOpenCutaway3D={(type) => {
              setCutawayInitialType(type);
              setCutawayOpen(true);
            }}
          />
        </div>

        {toastMessageKey && (
          <div className="pointer-events-none absolute top-4 left-1/2 z-40 -translate-x-1/2 rounded-md border border-red-300 bg-red-50 px-4 py-2 text-xs font-medium text-red-900 shadow-sm">
            {t(toastMessageKey)}
          </div>
        )}
      </main>

      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        onChange={handleImportJson}
        className="hidden"
      />

      <TemplateModal open={templatesOpen} onClose={() => setTemplatesOpen(false)} />
      {cutawayOpen && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55">
              <div className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-4 py-3 text-xs font-medium text-slate-700 shadow-lg">
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-sky-600 border-t-transparent" />
                <span>{t('app.cutaway3d')}...</span>
              </div>
            </div>
          }
        >
          <CutawayModal
            open={cutawayOpen}
            initialType={cutawayInitialType}
            onClose={() => setCutawayOpen(false)}
          />
        </Suspense>
      )}
      <Analytics />
    </div>
  );
}
