import React, { useCallback, useState } from 'react';
import { FileDown, FileText, SlidersHorizontal, Trash2 } from 'lucide-react';
import { FileDropzone } from '@/components/shared/FileDropzone';
import { ProcessingProgress } from '@/components/shared/ProcessingProgress';
import { ToolStatusAlert } from '@/components/shared/ToolStatusAlert';
import { DownloadAction } from '@/components/shared/DownloadAction';
import { inspectPdfPageCount } from '@/lib/pdf/pdfCore';
import {
  compressPdfFile,
  type CompressedPdfResult,
  type CompressPdfOptions,
  type PdfCompressMode,
} from '@/lib/pdf/pdfOperations';
import { formatBytes } from '@/lib/validation/fileValidation';
import { DEFAULT_MAX_PDF_BYTES, validatePdfFile } from '@/lib/validation/pdfValidation';

const PRESET_PROFILES = [
  { id: 'compact', label: 'Small file (~83 DPI)', dpiScale: 1.15, jpegQuality: 0.6 },
  { id: 'balanced', label: 'Balanced (~108 DPI)', dpiScale: 1.5, jpegQuality: 0.72 },
  { id: 'high', label: 'High clarity (~144 DPI)', dpiScale: 2.0, jpegQuality: 0.84 },
];

export const CompressPdfTool: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [options, setOptions] = useState<CompressPdfOptions>({
    mode: 'rasterize',
    dpiScale: 1.5,
    jpegQuality: 0.72,
  });
  const [isCompressing, setIsCompressing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CompressedPdfResult | null>(null);

  const handleFilesSelected = useCallback(async (files: File[]) => {
    const selected = files[0];
    if (!selected) return;

    const validation = validatePdfFile(selected, { maxBytes: DEFAULT_MAX_PDF_BYTES });
    if (!validation.valid) {
      setError(`${selected.name}: ${validation.reason}`);
      return;
    }

    setError(null);
    setResult(null);

    try {
      const count = await inspectPdfPageCount(selected);
      setFile(selected);
      setPageCount(count);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to read PDF file.');
    }
  }, []);

  const handleCompress = async () => {
    if (!file || isCompressing) return;
    setIsCompressing(true);
    setProgress(5);
    setError(null);

    try {
      const compressed = await compressPdfFile(file, options, (pct) => setProgress(pct));
      setResult(compressed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to compress PDF.');
    } finally {
      setIsCompressing(false);
    }
  };

  const handleClear = () => {
    setFile(null);
    setPageCount(0);
    setResult(null);
    setError(null);
    setProgress(0);
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-[var(--color-border-hairline)] bg-[var(--color-surface-canvas)] p-5 lg:col-span-5">
          <div className="flex items-center gap-2 text-sm font-bold text-gray-950">
            <SlidersHorizontal className="h-4 w-4 text-brand-700" aria-hidden="true" />
            <span>Compression method</span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2">
            {(
              [
                {
                  id: 'rasterize',
                  title: 'Optimize Scanned / Image Pages',
                  desc: 'Best for scanned PDFs & large embedded photos. Re-encodes pages at chosen DPI.',
                },
                {
                  id: 'structure',
                  title: 'Lossless Structure & Metadata Cleanup',
                  desc: 'Keeps selectable vector text intact while stripping metadata and packing streams.',
                },
              ] as Array<{ id: PdfCompressMode; title: string; desc: string }>
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => {
                  setOptions((prev) => ({ ...prev, mode: mode.id }));
                  setResult(null);
                }}
                className={[
                  'rounded-xl border p-3 text-left transition-colors',
                  options.mode === mode.id
                    ? 'border-brand-700 bg-brand-50 text-brand-950'
                    : 'border-[var(--color-border-hairline)] bg-white text-gray-800 hover:border-brand-600/50',
                ].join(' ')}
              >
                <p className="text-xs font-bold">{mode.title}</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-gray-600">{mode.desc}</p>
              </button>
            ))}
          </div>

          {options.mode === 'rasterize' && (
            <div className="mt-4 space-y-3 border-t border-gray-200 pt-4">
              <div>
                <span className="block text-xs font-semibold text-gray-700">Resolution preset</span>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {PRESET_PROFILES.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setOptions((prev) => ({
                          ...prev,
                          dpiScale: preset.dpiScale,
                          jpegQuality: preset.jpegQuality,
                        }));
                        setResult(null);
                      }}
                      className={[
                        'rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors',
                        options.dpiScale === preset.dpiScale
                          ? 'border-brand-700 bg-brand-700 text-white'
                          : 'border-[var(--color-border-hairline)] bg-white text-gray-700 hover:bg-gray-50',
                      ].join(' ')}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs font-semibold">
                  <label htmlFor="pdf-jpeg-quality" className="text-gray-700">
                    Page JPEG quality
                  </label>
                  <span className="rounded-md bg-brand-100 px-2 py-0.5 text-brand-700">
                    {Math.round(options.jpegQuality * 100)}%
                  </span>
                </div>
                <input
                  id="pdf-jpeg-quality"
                  type="range"
                  min={40}
                  max={90}
                  step={5}
                  value={Math.round(options.jpegQuality * 100)}
                  onChange={(e) => {
                    setOptions((prev) => ({
                      ...prev,
                      jpegQuality: Number(e.target.value) / 100,
                    }));
                    setResult(null);
                  }}
                  className="mt-1.5 h-2 w-full cursor-pointer accent-brand-700"
                />
              </div>
            </div>
          )}

          {file && (
            <button
              type="button"
              disabled={isCompressing}
              onClick={handleCompress}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-800 disabled:opacity-60"
            >
              <FileDown className="h-4 w-4" aria-hidden="true" />
              <span>{isCompressing ? 'Compressing...' : 'Compress PDF'}</span>
            </button>
          )}
        </div>

        <div className="space-y-4 lg:col-span-7">
          <FileDropzone
            accept="application/pdf,.pdf"
            multiple={false}
            disabled={isCompressing}
            title="Drop a PDF here to compress"
            subtitle="Shrink heavy scanned or image-rich PDFs directly inside your browser without uploading private files."
            helperText={`Max ${formatBytes(DEFAULT_MAX_PDF_BYTES)} PDF`}
            onFilesSelected={handleFilesSelected}
          />

          {file && (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--color-border-hairline)] bg-white p-4">
              <div className="flex min-w-0 items-center gap-3">
                <FileText className="h-5 w-5 shrink-0 text-brand-700" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-gray-950">{file.name}</p>
                  <p className="text-xs text-gray-500">
                    {pageCount} {pageCount === 1 ? 'page' : 'pages'} · {formatBytes(file.size)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={isCompressing}
                onClick={handleClear}
                aria-label="Clear PDF"
                className="rounded-xl border border-[var(--color-border-hairline)] p-2 text-gray-500 hover:bg-gray-50"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          )}

          {error && (
            <ToolStatusAlert
              variant="error"
              title="Compression failed"
              messages={[error]}
              onDismiss={() => setError(null)}
            />
          )}

          {isCompressing && (
            <ProcessingProgress label="Compressing PDF locally..." progress={progress} />
          )}

          {result && (
            <div className="rounded-2xl border border-[var(--color-border-hairline)] bg-white p-5">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-sm font-bold text-gray-950">{result.filename}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-gray-600">
                      {formatBytes(result.originalSize)} →{' '}
                      <strong className="text-gray-950">
                        {formatBytes(result.compressedSize)}
                      </strong>
                    </span>
                    {result.wasReduced ? (
                      <span className="rounded-full bg-brand-100 px-2.5 py-0.5 font-semibold text-brand-700">
                        -{result.savingsPercent}% smaller
                      </span>
                    ) : (
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-semibold text-amber-800">
                        Not smaller ({result.savingsPercent}%)
                      </span>
                    )}
                  </div>
                </div>
                <DownloadAction
                  blob={result.blob}
                  filename={result.filename}
                  label="Download Compressed PDF"
                />
              </div>

              {result.notice && (
                <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  {result.notice}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
