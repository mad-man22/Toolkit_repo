import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import type { CategoryDefinition, ToolDefinition } from '@/types/tools';

export interface HeroSearchProps {
  tools: ToolDefinition[];
  categories: CategoryDefinition[];
  align?: 'center' | 'left';
}

export const HeroSearch: React.FC<HeroSearchProps> = ({
  tools,
  categories,
  align = 'center',
}) => {
  const [query, setQuery] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const categoryNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const category of categories) {
      map.set(category.slug, category.name);
    }
    return map;
  }, [categories]);

  const trimmed = query.trim().toLowerCase();

  const matches = useMemo(() => {
    if (!trimmed) {
      return [];
    }
    return tools
      .filter((tool) => {
        const catName = categoryNameMap.get(tool.category)?.toLowerCase() ?? '';
        return (
          tool.name.toLowerCase().includes(trimmed) ||
          tool.shortDescription.toLowerCase().includes(trimmed) ||
          catName.includes(trimmed) ||
          tool.keywords.some((kw) => kw.toLowerCase().includes(trimmed))
        );
      })
      .slice(0, 8);
  }, [trimmed, tools, categoryNameMap]);

  const showDropdown = isFocused && trimmed.length > 0;

  return (
    <div
      className={[
        'relative w-full max-w-2xl',
        align === 'center' ? 'mx-auto' : '',
      ].join(' ')}
    >
      <form
        role="search"
        aria-label="Search ToolNest tools"
        onSubmit={(e) => {
          e.preventDefault();
          if (matches.length > 0) {
            window.location.href = matches[0].href;
          }
        }}
        className="relative"
      >
        <Search
          className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-gray-400"
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setIsFocused(true)}
          onBlur={() => {
            window.setTimeout(() => setIsFocused(false), 160);
          }}
          placeholder="Search 18 tools (e.g. compress photo, merge PDF, YouTube banner)..."
          aria-label="Search tools"
          className="w-full rounded-2xl border border-[var(--color-border-hairline)] bg-white py-3.5 pr-16 pl-12 text-sm text-gray-900 shadow-sm transition-all placeholder:text-gray-400 focus:border-brand-700 focus:ring-4 focus:ring-brand-700/10 sm:py-4 sm:text-base"
        />
        {query ? (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Clear search"
            className="absolute top-1/2 right-3.5 -translate-y-1/2 rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          <kbd
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-4 hidden -translate-y-1/2 rounded-md border border-gray-200 bg-gray-50 px-2 py-0.5 font-mono text-[11px] font-medium text-gray-400 sm:inline-block"
          >
            /
          </kbd>
        )}
      </form>

      {showDropdown && (
        <div
          role="region"
          aria-label="Search results"
          className="absolute right-0 left-0 z-30 mt-2 overflow-hidden rounded-2xl border border-[var(--color-border-hairline)] bg-white shadow-2xl"
        >
          {matches.length === 0 ? (
            <div className="px-5 py-6 text-center text-sm text-gray-500">
              No tools matched <span className="font-semibold text-gray-800">"{query}"</span>. Try{' '}
              <button
                type="button"
                onMouseDown={() => setQuery('photo')}
                className="font-semibold text-brand-700 underline"
              >
                photo
              </button>
              ,{' '}
              <button
                type="button"
                onMouseDown={() => setQuery('pdf')}
                className="font-semibold text-brand-700 underline"
              >
                pdf
              </button>
              , or{' '}
              <button
                type="button"
                onMouseDown={() => setQuery('youtube')}
                className="font-semibold text-brand-700 underline"
              >
                youtube
              </button>
              .
            </div>
          ) : (
            <ul className="divide-y divide-gray-100 text-left">
              {matches.map((tool) => {
                const catName = categoryNameMap.get(tool.category) ?? tool.category;
                const isLive = tool.status === 'live';
                return (
                  <li key={tool.id}>
                    <a
                      href={tool.href}
                      className="flex items-center justify-between gap-4 px-4 py-3 transition-colors hover:bg-brand-50/60"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-gray-950">{tool.name}</span>
                          <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-600">
                            {catName}
                          </span>
                          {isLive ? (
                            <span className="rounded-full bg-brand-100 px-2 py-0.5 text-[11px] font-semibold text-brand-700">
                              Live
                            </span>
                          ) : (
                            <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-500">
                              Coming soon
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-xs text-gray-500">
                          {tool.shortDescription}
                        </p>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
                    </a>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      <div
        className={[
          'mt-4 flex flex-wrap items-center gap-2 text-xs text-gray-500',
          align === 'center' ? 'justify-center' : 'justify-center lg:justify-start',
        ].join(' ')}
      >
        <span className="font-medium text-gray-400">Quick launch:</span>
        <a
          href="/formfit/photo-compressor"
          className="rounded-full border border-brand-200 bg-brand-50 px-3 py-1 font-semibold text-brand-700 transition-colors hover:bg-brand-100"
        >
          Photo Compressor
        </a>
        <a
          href="/formfit/signature-resizer"
          className="rounded-full border border-[var(--color-border-hairline)] bg-white px-3 py-1 font-medium text-gray-700 transition-colors hover:border-brand-600 hover:text-brand-700"
        >
          Signature Resizer
        </a>
        <a
          href="/pdfpocket/merge-pdfs"
          className="rounded-full border border-[var(--color-border-hairline)] bg-white px-3 py-1 font-medium text-gray-700 transition-colors hover:border-brand-600 hover:text-brand-700"
        >
          Merge PDFs
        </a>
        <a
          href="/pdfpocket/compress-pdfs"
          className="rounded-full border border-[var(--color-border-hairline)] bg-white px-3 py-1 font-medium text-gray-700 transition-colors hover:border-brand-600 hover:text-brand-700"
        >
          Compress PDFs
        </a>
        <a
          href="/creatorkit/youtube-thumbnail-maker"
          className="rounded-full border border-[var(--color-border-hairline)] bg-white px-3 py-1 font-medium text-gray-700 transition-colors hover:border-brand-600 hover:text-brand-700"
        >
          YouTube Thumbnail
        </a>
      </div>
    </div>
  );
};
