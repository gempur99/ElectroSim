import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CIRCUIT_TEMPLATES } from '../../library/templates';
import { useEditorStore } from '../store';

interface TemplateModalProps {
  open: boolean;
  onClose: () => void;
}

export function TemplateModal({ open, onClose }: TemplateModalProps) {
  const { t, i18n } = useTranslation();
  const loadProject = useEditorStore((s) => s.loadProject);
  const resetSimulation = useEditorStore((s) => s.resetSimulation);

  if (!open) return null;

  const isId = i18n.language === 'id';
  const elecTemplates = CIRCUIT_TEMPLATES.filter((tpl) => tpl.group === 'electric');
  const pneuTemplates = CIRCUIT_TEMPLATES.filter((tpl) => tpl.group === 'pneumatic');

  const handleSelect = (tpl: (typeof CIRCUIT_TEMPLATES)[number]) => {
    loadProject(tpl.project);
    resetSimulation();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-2 sm:p-4 dark:bg-slate-950/70">
      <div className="flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl sm:max-h-[85vh] dark:border-slate-700 dark:bg-slate-900">
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:px-6 sm:py-4 dark:border-slate-800">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-slate-900 sm:text-base dark:text-slate-100">
              {t('templates.title')}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {t('templates.subtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('app.close')}
            className="shrink-0 rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-5 sm:p-6 sm:space-y-6">
          <section>
            <h3 className="mb-3 text-xs font-semibold text-amber-800 dark:text-amber-400">
              {t('templates.groupElectric')}
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {elecTemplates.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => handleSelect(tpl)}
                  className="flex flex-col rounded-md border border-slate-200 bg-slate-50/70 p-3.5 text-left transition-colors hover:border-sky-400 hover:bg-sky-50/50 dark:border-slate-700 dark:bg-slate-800/70 dark:hover:border-sky-500 dark:hover:bg-sky-950/40"
                >
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-mono font-bold text-amber-700 dark:text-amber-400">
                      {tpl.code}
                    </span>
                    <span aria-hidden="true" className="text-slate-400 dark:text-slate-500">
                      ·
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {isId ? tpl.titleId : tpl.titleEn}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {isId ? tpl.descId : tpl.descEn}
                  </p>
                </button>
              ))}
            </div>
          </section>

          <section>
            <h3 className="mb-3 text-xs font-semibold text-sky-800 dark:text-sky-400">
              {t('templates.groupPneumatic')}
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {pneuTemplates.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => handleSelect(tpl)}
                  className="flex flex-col rounded-md border border-slate-200 bg-slate-50/70 p-3.5 text-left transition-colors hover:border-sky-400 hover:bg-sky-50/50 dark:border-slate-700 dark:bg-slate-800/70 dark:hover:border-sky-500 dark:hover:bg-sky-950/40"
                >
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-mono font-bold text-sky-700 dark:text-sky-400">
                      {tpl.code}
                    </span>
                    <span aria-hidden="true" className="text-slate-400 dark:text-slate-500">
                      ·
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {isId ? tpl.titleId : tpl.titleEn}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {isId ? tpl.descId : tpl.descEn}
                  </p>
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
