import {
  Box,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Eraser,
  FileCode2,
  FolderOpen,
  Gauge,
  Globe,
  Grid,
  Menu,
  Moon,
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
  Sun,
  Trash2,
  Undo2,
  Upload,
  X,
} from 'lucide-react';
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Analytics } from '@vercel/analytics/react';
import { CircuitCanvas } from './editor/canvas/CircuitCanvas';
import { InspectorPanel } from './editor/panels/InspectorPanel';
import { LibraryPanel } from './editor/panels/LibraryPanel';
import { TemplateModal } from './editor/panels/TemplateModal';
import { useEditorStore } from './editor/store';
import { ProjectSchema, type LayerFilter, type Point2D } from './model/types';

const CutawayModal = lazy(() =>
  import('./viz3d/CutawayModal').then((m) => ({ default: m.CutawayModal })),
);

const DESKTOP_MEDIA_QUERY = '(min-width: 1024px)';

export default function App() {
  const { t, i18n } = useTranslation();
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [cutawayOpen, setCutawayOpen] = useState(false);
  const [cutawayInitialType, setCutawayInitialType] = useState<string | undefined>(undefined);
  const [menuOpen, setMenuOpen] = useState(false);
  const [isDesktop, setIsDesktop] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return window.matchMedia(DESKTOP_MEDIA_QUERY).matches;
  });
  const [leftPanelOpen, setLeftPanelOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return window.matchMedia(DESKTOP_MEDIA_QUERY).matches;
  });
  const [rightPanelOpen, setRightPanelOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return window.matchMedia(DESKTOP_MEDIA_QUERY).matches;
  });
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem('elektrosim-theme') === 'dark';
    } catch {
      return false;
    }
  });
  const svgRef = useRef<SVGSVGElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);
  const viewportCenterRef = useRef<(() => Point2D) | null>(null);
  const addStaggerRef = useRef(0);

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
  const addComponent = useEditorStore((s) => s.addComponent);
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

  // Adapt layout cleanly whenever user resizes browser window across desktop/mobile threshold
  useEffect(() => {
    const mq = window.matchMedia(DESKTOP_MEDIA_QUERY);
    const onChange = (e: MediaQueryListEvent) => {
      setIsDesktop(e.matches);
      if (e.matches) {
        setMenuOpen(false);
        setLeftPanelOpen(true);
        setRightPanelOpen(true);
      } else {
        setLeftPanelOpen(false);
        setRightPanelOpen(false);
      }
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Close compact header menu when clicking outside or pressing Escape
  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      window.localStorage.setItem('elektrosim-theme', isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [isDark]);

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

  const toggleLeftPanel = useCallback(() => {
    setLeftPanelOpen((prev) => {
      const next = !prev;
      if (!isDesktop && next) {
        setRightPanelOpen(false);
      }
      return next;
    });
  }, [isDesktop]);

  const toggleRightPanel = useCallback(() => {
    setRightPanelOpen((prev) => {
      const next = !prev;
      if (!isDesktop && next) {
        setLeftPanelOpen(false);
      }
      return next;
    });
  }, [isDesktop]);

  const handleAddFromLibrary = useCallback(
    (type: string) => {
      const base = viewportCenterRef.current?.() ?? { x: 260, y: 220 };
      const step = addStaggerRef.current % 4;
      addStaggerRef.current += 1;
      addComponent(type, base.x - 30 + step * 20, base.y - 30 + step * 20);
      if (!isDesktop) {
        setLeftPanelOpen(false);
      }
    },
    [addComponent, isDesktop],
  );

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

  const openCutaway = (type?: string) => {
    setCutawayInitialType(type);
    setCutawayOpen(true);
    setMenuOpen(false);
  };

  const hasSelection = selectedIds.length > 0 || selectedWireId !== null;
  const hasOverlayOpen = !isDesktop && (leftPanelOpen || rightPanelOpen);

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      {/* TOP BAR (Fluid across mobile, tablet, resized desktop, and widescreen) */}
      <header className="relative z-40 flex h-12 shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 transition-colors sm:gap-4 sm:px-4 xl:gap-6 xl:px-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate text-sm font-bold tracking-tight text-slate-900 whitespace-nowrap sm:text-base dark:text-slate-100">
            {t('app.title')}
          </span>
        </div>

        {/* Full inline desktop navigation (>= 1280px) */}
        <nav className="hidden items-center gap-5 text-xs font-medium text-slate-600 xl:flex dark:text-slate-300">
          <button
            type="button"
            onClick={() => setTemplatesOpen(true)}
            className="whitespace-nowrap shrink-0 hover:text-slate-900 hover:underline underline-offset-4 dark:hover:text-white"
          >
            {t('app.templates')}
          </button>
          <button
            type="button"
            onClick={() => openCutaway(undefined)}
            className="flex items-center gap-1 whitespace-nowrap shrink-0 font-semibold text-sky-700 hover:text-sky-900 hover:underline underline-offset-4 dark:text-sky-400 dark:hover:text-sky-300"
          >
            <Box className="h-3.5 w-3.5" />
            <span>{t('app.cutaway3d')}</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="whitespace-nowrap shrink-0 hover:text-slate-900 hover:underline underline-offset-4 dark:hover:text-white"
          >
            {t('app.importJson')}
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="whitespace-nowrap shrink-0 hover:text-slate-900 hover:underline underline-offset-4 dark:hover:text-white"
          >
            {t('app.exportJson')}
          </button>
          <button
            type="button"
            onClick={handleExportSvg}
            className="whitespace-nowrap shrink-0 hover:text-slate-900 hover:underline underline-offset-4 dark:hover:text-white"
          >
            {t('app.exportSvg')}
          </button>
          <button
            type="button"
            onClick={toggleLanguage}
            className="whitespace-nowrap shrink-0 font-mono hover:text-slate-900 hover:underline underline-offset-4 dark:hover:text-white"
          >
            {i18n.language.toUpperCase()}
          </button>
        </nav>

        {/* Compact inline shortcuts for mid-sized screens (md–lg, hidden on xl and tiny phones) */}
        <div className="hidden items-center gap-3 text-xs font-medium text-slate-600 md:flex xl:hidden dark:text-slate-300">
          <button
            type="button"
            onClick={() => setTemplatesOpen(true)}
            className="whitespace-nowrap shrink-0 hover:text-slate-900 hover:underline underline-offset-4 dark:hover:text-white"
          >
            {t('app.templates')}
          </button>
          <button
            type="button"
            onClick={() => openCutaway(undefined)}
            className="flex items-center gap-1 whitespace-nowrap shrink-0 font-semibold text-sky-700 hover:text-sky-900 hover:underline underline-offset-4 dark:text-sky-400 dark:hover:text-sky-300"
          >
            <Box className="h-3.5 w-3.5" />
            <span>{t('app.cutaway3d')}</span>
          </button>
        </div>

        {/* Right controls: Menu (< xl), Theme toggle, Run/Pause */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <div ref={menuContainerRef} className="relative xl:hidden">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-expanded={menuOpen}
              aria-label={t('app.menu')}
              title={t('app.menu')}
              className="flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 transition-colors hover:bg-slate-100 sm:px-2.5 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {menuOpen ? <X className="h-3.5 w-3.5" /> : <Menu className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{t('app.menu')}</span>
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-1.5 w-56 overflow-hidden rounded-lg border border-slate-200 bg-white py-1 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => {
                    setTemplatesOpen(true);
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 md:hidden dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <FolderOpen className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                  <span>{t('app.templates')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => openCutaway(undefined)}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-xs font-semibold text-sky-700 hover:bg-sky-50 md:hidden dark:text-sky-400 dark:hover:bg-sky-950/60"
                >
                  <Box className="h-3.5 w-3.5" />
                  <span>{t('app.cutaway3d')}</span>
                </button>
                <div className="my-1 border-t border-slate-100 md:hidden dark:border-slate-800" />
                <button
                  type="button"
                  onClick={() => {
                    fileInputRef.current?.click();
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Upload className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                  <span>{t('app.importJson')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleExportJson();
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Download className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                  <span>{t('app.exportJson')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleExportSvg();
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <FileCode2 className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                  <span>{t('app.exportSvg')}</span>
                </button>
                <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                <button
                  type="button"
                  onClick={() => {
                    toggleLanguage();
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <span className="flex items-center gap-2.5">
                    <Globe className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                    <span>{t('app.language')}</span>
                  </span>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    {i18n.language.toUpperCase()}
                  </span>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setIsDark((v) => !v)}
            aria-pressed={isDark}
            aria-label={isDark ? t('app.lightMode') : t('app.darkMode')}
            title={isDark ? t('app.lightMode') : t('app.darkMode')}
            className="flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 transition-colors hover:bg-slate-100 sm:px-2.5 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300 dark:hover:bg-slate-700"
          >
            {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            <span className="hidden lg:inline">
              {isDark ? t('app.lightMode') : t('app.darkMode')}
            </span>
          </button>

          <button
            type="button"
            onClick={snapshot.running ? pauseSimulation : startSimulation}
            className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors sm:px-3.5 ${
              snapshot.running
                ? 'bg-amber-600 hover:bg-amber-700'
                : 'bg-sky-700 hover:bg-sky-800'
            }`}
          >
            {snapshot.running ? (
              <>
                <Pause className="h-3.5 w-3.5" />
                <span>{t('app.pause')}</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" />
                <span>{t('app.run')}</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* WORKSPACE TOOLBAR (Single crisp scrollable row on narrow viewports, full bar on desktop) */}
      <div className="no-scrollbar flex min-h-10 shrink-0 items-center justify-between gap-2 overflow-x-auto border-b border-slate-200 bg-slate-50 px-2 py-1 text-xs transition-colors sm:px-3 dark:border-slate-800 dark:bg-slate-900/80">
        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          {/* Toggle Left Panel */}
          <button
            type="button"
            onClick={toggleLeftPanel}
            aria-pressed={leftPanelOpen}
            aria-label={leftPanelOpen ? t('app.hideLeftPanel') : t('app.showLeftPanel')}
            title={leftPanelOpen ? t('app.hideLeftPanel') : t('app.showLeftPanel')}
            className={`flex shrink-0 items-center gap-1 rounded border px-2 py-1 font-medium whitespace-nowrap transition-colors ${
              leftPanelOpen
                ? 'border-sky-600 bg-sky-50 text-sky-800 dark:border-sky-500 dark:bg-sky-950/70 dark:text-sky-300'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            {leftPanelOpen ? (
              <PanelLeftClose className="h-3.5 w-3.5" />
            ) : (
              <PanelLeftOpen className="h-3.5 w-3.5" />
            )}
            <span className="hidden md:inline">{t('tabs.library')}</span>
          </button>

          <div className="mx-0.5 h-4 w-px shrink-0 bg-slate-200 sm:mx-1 dark:bg-slate-700" />

          {/* Simulation Transport */}
          <button
            type="button"
            onClick={stepSimulation}
            className="flex shrink-0 items-center gap-1 rounded border border-slate-200 bg-white px-2 py-1 font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap sm:px-2.5 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            title={t('app.step')}
            aria-label={t('app.step')}
          >
            <StepForward className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">{t('app.step')}</span>
          </button>
          <button
            type="button"
            onClick={resetSimulation}
            className="flex shrink-0 items-center gap-1 rounded border border-slate-200 bg-white px-2 py-1 font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap sm:px-2.5 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            title={t('app.reset')}
            aria-label={t('app.reset')}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">{t('app.reset')}</span>
          </button>
          <select
            value={snapshot.speedMultiplier}
            onChange={(e) => setSimSpeed(Number(e.target.value))}
            aria-label={t('app.speed')}
            className="shrink-0 rounded border border-slate-200 bg-white px-1.5 py-1 font-mono text-xs text-slate-700 focus:outline-none sm:px-2 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value={0.5}>0.5×</option>
            <option value={1}>1×</option>
            <option value={2}>2×</option>
            <option value={5}>5×</option>
          </select>
          <span className="ml-0.5 shrink-0 font-mono text-[11px] tabular-nums text-slate-500 whitespace-nowrap sm:ml-1 sm:text-xs dark:text-slate-400">
            {(snapshot.simTimeMs / 1000).toFixed(2)}s
          </span>

          <div className="mx-0.5 h-4 w-px shrink-0 bg-slate-200 sm:mx-1.5 dark:bg-slate-700" />

          {/* Tool Selector */}
          <button
            type="button"
            onClick={() => setTool('select')}
            title={t('app.selectTool')}
            aria-label={t('app.selectTool')}
            className={`flex shrink-0 items-center gap-1 rounded border px-2 py-1 font-medium whitespace-nowrap sm:px-2.5 ${
              tool === 'select'
                ? 'border-sky-600 bg-sky-50 text-sky-800 dark:border-sky-500 dark:bg-sky-950/70 dark:text-sky-300'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <MousePointer className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">{t('app.selectTool')}</span>
          </button>
          <button
            type="button"
            onClick={() => setTool('probe')}
            title={t('app.probeTool')}
            aria-label={t('app.probeTool')}
            className={`flex shrink-0 items-center gap-1 rounded border px-2 py-1 font-medium whitespace-nowrap sm:px-2.5 ${
              tool === 'probe'
                ? 'border-sky-600 bg-sky-50 text-sky-800 dark:border-sky-500 dark:bg-sky-950/70 dark:text-sky-300'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <Gauge className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">{t('app.probeTool')}</span>
          </button>
        </div>

        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          {/* Edit Commands */}
          <button
            type="button"
            onClick={undo}
            disabled={historyPast.length === 0}
            className="shrink-0 rounded border border-slate-200 bg-white p-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            title={t('app.undo')}
            aria-label={t('app.undo')}
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={historyFuture.length === 0}
            className="shrink-0 rounded border border-slate-200 bg-white p-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            title={t('app.redo')}
            aria-label={t('app.redo')}
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={rotateSelected}
            disabled={selectedIds.length === 0}
            className="shrink-0 rounded border border-slate-200 bg-white p-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            title={t('app.rotate')}
            aria-label={t('app.rotate')}
          >
            <RotateCw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={duplicateSelected}
            disabled={selectedIds.length === 0}
            className="shrink-0 rounded border border-slate-200 bg-white p-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            title={t('app.duplicate')}
            aria-label={t('app.duplicate')}
          >
            <Copy className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={deleteSelection}
            disabled={!hasSelection}
            className="shrink-0 rounded border border-slate-200 bg-white p-1.5 text-red-600 hover:bg-red-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-red-400 dark:hover:bg-red-950/60"
            title={t('app.delete')}
            aria-label={t('app.delete')}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>

          <div className="mx-0.5 h-4 w-px shrink-0 bg-slate-200 sm:mx-1 dark:bg-slate-700" />

          <button
            type="button"
            onClick={() => setGridSnap(!project.settings.gridSnap)}
            className={`flex shrink-0 items-center gap-1 rounded border px-2 py-1 font-medium whitespace-nowrap ${
              project.settings.gridSnap
                ? 'border-sky-600 bg-sky-50 text-sky-800 dark:border-sky-500 dark:bg-sky-950/70 dark:text-sky-300'
                : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
            title={t('app.gridSnap')}
            aria-label={t('app.gridSnap')}
          >
            <Grid className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">Snap</span>
          </button>

          <select
            value={project.settings.layerFilter}
            onChange={(e) => setLayerFilter(e.target.value as LayerFilter)}
            aria-label={t('app.layerAll')}
            className="shrink-0 rounded border border-slate-200 bg-white px-1.5 py-1 text-xs text-slate-700 focus:outline-none sm:px-2 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="all">{t('app.layerAll')}</option>
            <option value="electric">{t('app.layerElectric')}</option>
            <option value="pneumatic">{t('app.layerPneumatic')}</option>
          </select>

          <button
            type="button"
            onClick={clearCanvas}
            className="shrink-0 rounded border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            title={t('app.clearCanvas')}
            aria-label={t('app.clearCanvas')}
          >
            <Eraser className="h-3.5 w-3.5" />
          </button>

          <div className="mx-0.5 h-4 w-px shrink-0 bg-slate-200 sm:mx-1 dark:bg-slate-700" />

          {/* Toggle Right Panel */}
          <button
            type="button"
            onClick={toggleRightPanel}
            aria-pressed={rightPanelOpen}
            aria-label={rightPanelOpen ? t('app.hideRightPanel') : t('app.showRightPanel')}
            title={rightPanelOpen ? t('app.hideRightPanel') : t('app.showRightPanel')}
            className={`flex shrink-0 items-center gap-1 rounded border px-2 py-1 font-medium whitespace-nowrap transition-colors ${
              rightPanelOpen
                ? 'border-sky-600 bg-sky-50 text-sky-800 dark:border-sky-500 dark:bg-sky-950/70 dark:text-sky-300'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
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

      {/* MAIN WORKSPACE: Docked 3-pane on desktop (>=1024px), full-width canvas + slide-over drawers below 1024px */}
      <main className="relative flex min-h-0 flex-1 overflow-hidden">
        {/* Overlay backdrop when a drawer is open on tablet/mobile/narrow desktop */}
        {hasOverlayOpen && (
          <div
            onClick={() => {
              setLeftPanelOpen(false);
              setRightPanelOpen(false);
            }}
            className="absolute inset-0 z-20 bg-slate-900/35 transition-opacity dark:bg-slate-950/60"
            aria-hidden="true"
          />
        )}

        {/* Left Panel: Docked on lg+, Slide-over Drawer below lg */}
        <div
          className={
            isDesktop
              ? leftPanelOpen
                ? 'flex h-full shrink-0'
                : 'hidden'
              : `absolute inset-y-0 left-0 z-30 flex h-full shadow-2xl transition-transform duration-200 ease-out ${
                  leftPanelOpen ? 'translate-x-0' : '-translate-x-full pointer-events-none'
                }`
          }
        >
          <LibraryPanel
            onClose={!isDesktop ? () => setLeftPanelOpen(false) : undefined}
            onAddComponent={handleAddFromLibrary}
          />
        </div>

        {/* Center Canvas */}
        <div className="relative flex min-h-0 min-w-0 flex-1 overflow-hidden">
          <CircuitCanvas
            svgRef={svgRef}
            isDark={isDark}
            getViewportCenterRef={viewportCenterRef}
          />
          {!hasOverlayOpen && (
            <>
              <button
                type="button"
                onClick={toggleLeftPanel}
                aria-label={leftPanelOpen ? t('app.hideLeftPanel') : t('app.showLeftPanel')}
                title={leftPanelOpen ? t('app.hideLeftPanel') : t('app.showLeftPanel')}
                className="absolute top-1/2 left-0 z-10 flex h-12 w-5 -translate-y-1/2 items-center justify-center rounded-r-md border border-l-0 border-slate-200 bg-white/95 text-slate-600 shadow-xs transition-colors hover:bg-sky-50 hover:text-sky-700 dark:border-slate-700 dark:bg-slate-800/95 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-sky-300"
              >
                {leftPanelOpen ? (
                  <ChevronLeft className="h-3.5 w-3.5" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={toggleRightPanel}
                aria-label={rightPanelOpen ? t('app.hideRightPanel') : t('app.showRightPanel')}
                title={rightPanelOpen ? t('app.hideRightPanel') : t('app.showRightPanel')}
                className="absolute top-1/2 right-0 z-10 flex h-12 w-5 -translate-y-1/2 items-center justify-center rounded-l-md border border-r-0 border-slate-200 bg-white/95 text-slate-600 shadow-xs transition-colors hover:bg-sky-50 hover:text-sky-700 dark:border-slate-700 dark:bg-slate-800/95 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-sky-300"
              >
                {rightPanelOpen ? (
                  <ChevronRight className="h-3.5 w-3.5" />
                ) : (
                  <ChevronLeft className="h-3.5 w-3.5" />
                )}
              </button>
            </>
          )}
        </div>

        {/* Right Panel: Docked on lg+, Slide-over Drawer below lg */}
        <div
          className={
            isDesktop
              ? rightPanelOpen
                ? 'flex h-full shrink-0'
                : 'hidden'
              : `absolute inset-y-0 right-0 z-30 flex h-full shadow-2xl transition-transform duration-200 ease-out ${
                  rightPanelOpen ? 'translate-x-0' : 'translate-x-full pointer-events-none'
                }`
          }
        >
          <InspectorPanel
            isDark={isDark}
            onClose={!isDesktop ? () => setRightPanelOpen(false) : undefined}
            onOpenCutaway3D={(type) => {
              if (!isDesktop) setRightPanelOpen(false);
              openCutaway(type);
            }}
          />
        </div>

        {toastMessageKey && (
          <div className="pointer-events-none absolute top-4 left-1/2 z-40 max-w-[calc(100%-2rem)] -translate-x-1/2 rounded-md border border-red-300 bg-red-50 px-4 py-2 text-center text-xs font-medium text-red-900 shadow-sm dark:border-red-800 dark:bg-red-950 dark:text-red-200">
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
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 dark:bg-slate-950/75">
              <div className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-4 py-3 text-xs font-medium text-slate-700 shadow-lg dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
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
