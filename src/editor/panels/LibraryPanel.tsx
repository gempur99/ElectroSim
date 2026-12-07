import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ALL_COMPONENTS } from '../../library/registry';
import type { ComponentCategory, ComponentDef } from '../../model/types';
import { useEditorStore } from '../store';

const CATEGORY_ORDER: ComponentCategory[] = [
  'elec_sources',
  'elec_protection',
  'elec_switches',
  'elec_control',
  'elec_loads',
  'pneu_supply',
  'pneu_valves',
  'pneu_flow',
  'pneu_actuators',
];

export function LibraryPanel() {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [domainTab, setDomainTab] = useState<'all' | 'electric' | 'pneumatic'>('all');
  const addComponent = useEditorStore((s) => s.addComponent);

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    const map = new Map<ComponentCategory, ComponentDef[]>();
    for (const cat of CATEGORY_ORDER) {
      map.set(cat, []);
    }
    for (const def of ALL_COMPONENTS) {
      if (def.hiddenInLibrary) continue;
      if (domainTab === 'electric' && def.domain === 'pneumatic') continue;
      if (domainTab === 'pneumatic' && def.domain === 'electric') continue;
      const label = t(def.nameKey).toLowerCase();
      if (q && !label.includes(q) && !def.type.toLowerCase().includes(q) && !def.labelPrefix.toLowerCase().includes(q)) {
        continue;
      }
      map.get(def.category)?.push(def);
    }
    return map;
  }, [query, domainTab, t]);

  const handleDragStart = (e: React.DragEvent<HTMLButtonElement>, type: string) => {
    e.dataTransfer.setData('application/elektrosim-component', type);
    e.dataTransfer.effectAllowed = 'copy';
  };

  return (
    <aside className="flex h-full w-64 shrink-0 flex-col border-r border-slate-200 bg-white">
      <div className="border-b border-slate-200 p-3">
        <div className="relative">
          <Search className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('editor.searchComponents')}
            className="w-full rounded-md border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:bg-white focus:outline-none"
          />
        </div>

        <div className="mt-2.5 flex items-center gap-1 rounded-md bg-slate-100 p-0.5">
          {(['all', 'electric', 'pneumatic'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setDomainTab(tab)}
              className={`flex-1 rounded px-2 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                domainTab === tab
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab === 'all'
                ? t('app.layerAll').split(' ')[0]
                : tab === 'electric'
                  ? t('app.layerElectric')
                  : t('app.layerPneumatic')}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {CATEGORY_ORDER.map((cat) => {
          const items = grouped.get(cat) ?? [];
          if (items.length === 0) return null;
          return (
            <section key={cat}>
              <h3 className="mb-1.5 text-xs font-semibold text-slate-500">
                {t(`categories.${cat}`)}
              </h3>
              <div className="grid grid-cols-1 gap-1">
                {items.map((def) => {
                  const isPneumatic = def.domain === 'pneumatic';
                  return (
                    <button
                      key={def.type}
                      type="button"
                      draggable
                      onDragStart={(e) => handleDragStart(e, def.type)}
                      onClick={() => addComponent(def.type, 260, 220)}
                      className="group flex items-center justify-between rounded-md border border-slate-200 bg-slate-50/70 px-2.5 py-2 text-left text-xs text-slate-800 transition-colors hover:border-sky-300 hover:bg-sky-50/60 active:bg-sky-100/60"
                    >
                      <span className="truncate font-medium">{t(def.nameKey)}</span>
                      <span
                        className={`ml-2 shrink-0 font-mono text-[11px] font-semibold ${
                          isPneumatic ? 'text-sky-700' : 'text-amber-700'
                        }`}
                      >
                        {def.labelPrefix}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </aside>
  );
}
