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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <div className="flex max-h-[85vh] w-full max-w-4xl flex-col rounded-lg border border-slate-200 bg-white shadow-xl">
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              {t('templates.title')}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {t('templates.subtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <section>
            <h3 className="mb-3 text-xs font-semibold text-amber-800">
              {t('templates.groupElectric')}
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {elecTemplates.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => handleSelect(tpl)}
                  className="flex flex-col rounded-md border border-slate-200 bg-slate-50/70 p-3.5 text-left transition-colors hover:border-sky-400 hover:bg-sky-50/50"
                >
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-mono font-bold text-amber-700">{tpl.code}</span>
                    <span aria-hidden="true" className="text-slate-400">·</span>
                    <span className="font-semibold text-slate-900">
                      {isId ? tpl.titleId : tpl.titleEn}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {isId ? tpl.descId : tpl.descEn}
                  </p>
                </button>
              ))}
            </div>
          </section>

          <section>
            <h3 className="mb-3 text-xs font-semibold text-sky-800">
              {t('templates.groupPneumatic')}
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {pneuTemplates.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => handleSelect(tpl)}
                  className="flex flex-col rounded-md border border-slate-200 bg-slate-50/70 p-3.5 text-left transition-colors hover:border-sky-400 hover:bg-sky-50/50"
                >
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-mono font-bold text-sky-700">{tpl.code}</span>
                    <span aria-hidden="true" className="text-slate-400">·</span>
                    <span className="font-semibold text-slate-900">
                      {isId ? tpl.titleId : tpl.titleEn}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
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
