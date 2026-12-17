import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Clock } from 'lucide-react';
import type { CategoryDefinition, CategorySlug, ToolDefinition } from '@/types/tools';

export interface ToolDirectoryExplorerProps {
  tools: ToolDefinition[];
  categories: CategoryDefinition[];
}

type FilterKey = 'all-live' | CategorySlug | 'coming-soon';

export const ToolDirectoryExplorer: React.FC<ToolDirectoryExplorerProps> = ({
  tools,
  categories,
}) => {
  const [filter, setFilter] = useState<FilterKey>('all-live');

  const categoryNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of categories) {
      map.set(c.slug, c.name);
    }
    return map;
  }, [categories]);

  const counts = useMemo(() => {
    const live = tools.filter((t) => t.status === 'live');
    return {
      'all-live': live.length,
      formfit: tools.filter((t) => t.category === 'formfit' && t.status === 'live').length,
      creatorkit: tools.filter((t) => t.category === 'creatorkit' && t.status === 'live').length,
      pdfpocket: tools.filter((t) => t.category === 'pdfpocket' && t.status === 'live').length,
      'coming-soon': tools.filter((t) => t.status === 'coming-soon').length,
    };
  }, [tools]);

  const filteredTools = useMemo(() => {
    if (filter === 'all-live') {
      return tools.filter((t) => t.status === 'live');
    }
    if (filter === 'coming-soon') {
      return tools.filter((t) => t.status === 'coming-soon');
    }
    return tools.filter((t) => t.category === filter && t.status === 'live');
  }, [filter, tools]);

  const tabs: Array<{ key: FilterKey; label: string; count: number }> = [
    { key: 'all-live', label: 'All Live Tools', count: counts['all-live'] },
    { key: 'formfit', label: 'FormFit', count: counts.formfit },
    { key: 'creatorkit', label: 'CreatorKit', count: counts.creatorkit },
    { key: 'pdfpocket', label: 'PDFPocket', count: counts.pdfpocket },
    { key: 'coming-soon', label: 'Roadmap', count: counts['coming-soon'] },
  ];

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={[
              'inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold transition-all sm:text-sm',
              filter === tab.key
                ? 'border-brand-700 bg-brand-700 text-white shadow-xs'
                : 'border-[var(--color-border-hairline)] bg-white text-gray-700 hover:border-brand-600/50 hover:text-brand-700',
            ].join(' ')}
          >
            <span>{tab.label}</span>
            <span
              className={[
                'rounded-full px-2 py-0.5 font-mono text-[11px]',
                filter === tab.key ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-600',
              ].join(' ')}
            >
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filteredTools.map((tool) => {
          const catName = categoryNameMap.get(tool.category) ?? tool.category;
          const isLive = tool.status === 'live';

          if (!isLive) {
            return (
              <div
                key={tool.id}
                className="animate-scale-in flex flex-col justify-between rounded-2xl border border-[var(--color-border-hairline)] bg-[var(--color-surface-canvas)]/70 p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-gray-500">
                      {catName}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-gray-200/70 px-2.5 py-0.5 text-[11px] font-semibold text-gray-600">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      Coming soon
                    </span>
                  </div>
                  <h3 className="mt-3 text-base font-bold text-gray-800">{tool.name}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-gray-500">
                    {tool.shortDescription}
                  </p>
                </div>
                <p className="mt-4 text-xs font-medium text-gray-400">Planned in upcoming release</p>
              </div>
            );
          }

          return (
            <a
              key={tool.id}
              href={tool.href}
              className="tool-card-shadow animate-scale-in group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[var(--color-border-hairline)] bg-white p-5 transition-all duration-150 hover:-translate-y-0.5 hover:border-brand-600"
            >
              <span
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-0.5 origin-left scale-x-0 bg-brand-700 transition-transform duration-200 group-hover:scale-x-100"
              />
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-[11px] font-semibold text-gray-600">
                    {catName}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-bold text-brand-700">
                    <span className="h-1.5 w-1.5 rounded-full bg-brand-600" aria-hidden="true" />
                    Live
                  </span>
                </div>

                <h3 className="mt-3 text-base font-bold tracking-tight text-gray-950 group-hover:text-brand-700">
                  {tool.name}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-gray-600">
                  {tool.shortDescription}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3 text-xs font-bold text-brand-700">
                <span>Launch tool</span>
                <ArrowUpRight
                  className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </div>
            </a>
          );
        })}
      </div>
    </div>
  );
};
