import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, FileText, Image as ImageIcon, Layers, Sparkles } from 'lucide-react';

type SuiteTab = 'formfit' | 'creatorkit' | 'pdfpocket';

const TABS: Array<{ id: SuiteTab; label: string }> = [
  { id: 'formfit', label: 'FormFit' },
  { id: 'creatorkit', label: 'CreatorKit' },
  { id: 'pdfpocket', label: 'PDFPocket' },
];

export const HeroWorkbenchPreview: React.FC = () => {
  const [activeTab, setActiveTab] = useState<SuiteTab>('formfit');
  const [paused, setPaused] = useState(false);
  const [creatorRatio, setCreatorRatio] = useState<'16:9' | '4:5' | '9:16'>('16:9');
  const [formfitPreset, setFormfitPreset] = useState<'quality' | 'target'>('quality');

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setActiveTab((prev) =>
        prev === 'formfit' ? 'creatorkit' : prev === 'creatorkit' ? 'pdfpocket' : 'formfit'
      );
    }, 5200);
    return () => window.clearInterval(timer);
  }, [paused]);

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="bg-emerald-studio workbench-shadow relative overflow-hidden rounded-3xl border border-brand-700/60 text-left text-white"
    >
      {/* Subtle animated scan line across top border */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-0.5 overflow-hidden">
        <div className="animate-scan-beam h-full w-1/3 bg-gradient-to-r from-transparent via-emerald-300 to-transparent" />
      </div>

      {/* Console Chrome */}
      <div className="flex items-center justify-between border-b border-white/10 bg-black/20 px-4 py-3 backdrop-blur-md">
        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span className="h-2.5 w-2.5 rounded-full bg-white/25" />
          <span className="h-2.5 w-2.5 rounded-full bg-white/25" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
        </div>

        <div className="flex items-center gap-1 rounded-full border border-white/15 bg-white/10 p-0.5 backdrop-blur-md">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setPaused(true);
                setActiveTab(tab.id);
              }}
              className={[
                'rounded-full px-3 py-1 text-[11px] font-bold transition-all',
                activeTab === tab.id
                  ? 'bg-white text-brand-900 shadow-sm'
                  : 'text-brand-100/80 hover:text-white',
              ].join(' ')}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <span className="hidden items-center gap-1.5 font-mono text-[10px] font-bold tracking-wider text-emerald-300 uppercase sm:inline-flex">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
          Local
        </span>
      </div>

      {/* Interactive Preview Body */}
      <div className="p-5 sm:p-6">
        {activeTab === 'formfit' && (
          <div className="animate-scale-in space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-emerald-300">
                  <ImageIcon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-bold text-white">Photo Compressor</p>
                  <p className="text-[11px] text-brand-200/80">Canvas API · EXIF Stripped</p>
                </div>
              </div>
              <div className="flex gap-1 rounded-lg border border-white/15 bg-black/20 p-0.5">
                <button
                  type="button"
                  onClick={() => setFormfitPreset('quality')}
                  className={[
                    'rounded-md px-2 py-1 text-[10px] font-bold transition-colors',
                    formfitPreset === 'quality' ? 'bg-emerald-400 text-brand-900' : 'text-brand-100/75 hover:text-white',
                  ].join(' ')}
                >
                  80% Quality
                </button>
                <button
                  type="button"
                  onClick={() => setFormfitPreset('target')}
                  className={[
                    'rounded-md px-2 py-1 text-[10px] font-bold transition-colors',
                    formfitPreset === 'target' ? 'bg-emerald-400 text-brand-900' : 'text-brand-100/75 hover:text-white',
                  ].join(' ')}
                >
                  150 KB Cap
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono font-medium text-brand-100">portrait-raw.jpg</span>
                <span className="rounded-full bg-emerald-400 px-2.5 py-0.5 font-mono text-[11px] font-bold text-brand-900">
                  {formfitPreset === 'quality' ? '-84% saved' : '-93% saved'}
                </span>
              </div>

              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-black/30">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-300 to-emerald-400 transition-all duration-300"
                  style={{ width: formfitPreset === 'quality' ? '84%' : '93%' }}
                />
              </div>

              <div className="mt-3 flex items-center justify-between font-mono text-xs">
                <span className="text-brand-200/70 line-through">2.40 MB</span>
                <span className="font-bold text-emerald-300">
                  {formfitPreset === 'quality' ? '384 KB · 1920×1280' : '148 KB · 1280×853'}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-100/90">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                Batch ZIP up to 20 photos
              </span>
              <a
                href="/formfit/photo-compressor"
                className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-brand-900 transition-transform hover:scale-[1.03]"
              >
                <span>Launch</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        )}

        {activeTab === 'creatorkit' && (
          <div className="animate-scale-in space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-emerald-300">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-bold text-white">CreatorKit Framing</p>
                  <p className="text-[11px] text-brand-200/80">Live safe-zone guides</p>
                </div>
              </div>
              <div className="flex gap-1 rounded-lg border border-white/15 bg-black/20 p-0.5">
                {(['16:9', '4:5', '9:16'] as const).map((ratio) => (
                  <button
                    key={ratio}
                    type="button"
                    onClick={() => setCreatorRatio(ratio)}
                    className={[
                      'rounded-md px-2 py-1 font-mono text-[10px] font-bold transition-colors',
                      creatorRatio === ratio ? 'bg-emerald-400 text-brand-900' : 'text-brand-100/75 hover:text-white',
                    ].join(' ')}
                  >
                    {ratio}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex h-36 items-center justify-center rounded-2xl border border-white/15 bg-black/30 p-3">
              <div
                className="relative flex items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-emerald-300/90 bg-gradient-to-br from-emerald-500/30 to-brand-900/90 shadow-inner transition-all duration-300"
                style={{
                  width: creatorRatio === '16:9' ? '190px' : creatorRatio === '4:5' ? '92px' : '64px',
                  height: creatorRatio === '16:9' ? '106px' : '112px',
                }}
              >
                <span className="font-mono text-[10px] font-bold text-white">
                  {creatorRatio === '16:9'
                    ? '1280×720'
                    : creatorRatio === '4:5'
                      ? '1080×1350'
                      : '1080×1920'}
                </span>
                {creatorRatio === '16:9' && (
                  <span className="absolute right-1.5 bottom-1.5 rounded bg-black/85 px-1 py-0.5 font-mono text-[8px] font-bold text-amber-300">
                    12:34
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-100/90">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                Zero watermarks · Blur fill
              </span>
              <a
                href={
                  creatorRatio === '16:9'
                    ? '/creatorkit/youtube-thumbnail-maker'
                    : '/creatorkit/instagram-resizer'
                }
                className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-brand-900 transition-transform hover:scale-[1.03]"
              >
                <span>Open</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        )}

        {activeTab === 'pdfpocket' && (
          <div className="animate-scale-in space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-emerald-300">
                  <Layers className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-bold text-white">PDFPocket Engine</p>
                  <p className="text-[11px] text-brand-200/80">All 7 PDF tools live</p>
                </div>
              </div>
              <span className="rounded-full border border-emerald-300/30 bg-emerald-400/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                pdf-lib + PDF.js
              </span>
            </div>

            <div className="space-y-2 rounded-2xl border border-white/15 bg-black/25 p-3.5">
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/10 px-3 py-2 text-xs">
                <span className="flex items-center gap-2 font-semibold text-white">
                  <FileText className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                  01 · agreement-signed.pdf
                </span>
                <span className="font-mono text-[11px] text-brand-200">4 pages</span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/10 px-3 py-2 text-xs">
                <span className="flex items-center gap-2 font-semibold text-white">
                  <FileText className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                  02 · id-scan-front.pdf
                </span>
                <span className="font-mono text-[11px] text-brand-200">2 pages</span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-emerald-400/40 bg-emerald-400/20 px-3 py-2 text-xs font-bold text-emerald-200">
                <span>Merged output ready</span>
                <span className="font-mono">6 pages · Local</span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-100/90">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                Merge, Split, Compress &amp; Extract
              </span>
              <a
                href="/pdfpocket/merge-pdfs"
                className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-brand-900 transition-transform hover:scale-[1.03]"
              >
                <span>Open</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
