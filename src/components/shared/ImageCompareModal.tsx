import React from 'react';
import { X } from 'lucide-react';
import { DownloadAction } from '@/components/shared/DownloadAction';

export interface ImageCompareModalProps {
  title: string;
  subtitle: string;
  originalUrl: string;
  originalBadge: string;
  processedUrl: string;
  processedLabel?: string;
  processedBadge: string;
  blob: Blob;
  filename: string;
  downloadLabel?: string;
  onClose: () => void;
}

export const ImageCompareModal: React.FC<ImageCompareModalProps> = ({
  title,
  subtitle,
  originalUrl,
  originalBadge,
  processedUrl,
  processedLabel = 'Processed output',
  processedBadge,
  blob,
  filename,
  downloadLabel = 'Download Output',
  onClose,
}) => {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="compare-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/60 p-4 backdrop-blur-xs"
    >
      <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-3xl border border-[var(--color-border-hairline)] bg-white p-5 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-4 border-b border-gray-100 pb-4">
          <div>
            <h3 id="compare-modal-title" className="text-base font-bold text-gray-950 sm:text-lg">
              {title}
            </h3>
            <p className="mt-0.5 text-xs text-gray-500">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="rounded-xl p-1.5 text-gray-500 hover:bg-gray-100 hover:text-gray-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-[var(--color-border-hairline)] bg-[var(--color-surface-canvas)] p-3">
            <div className="mb-2 flex items-center justify-between text-xs font-semibold text-gray-700">
              <span>Original</span>
              <span>{originalBadge}</span>
            </div>
            <img
              src={originalUrl}
              alt="Original image"
              className="max-h-80 w-full rounded-xl bg-white object-contain"
            />
          </div>

          <div className="rounded-2xl border border-brand-200 bg-brand-50/40 p-3">
            <div className="mb-2 flex items-center justify-between text-xs font-semibold text-brand-800">
              <span>{processedLabel}</span>
              <span>{processedBadge}</span>
            </div>
            <img
              src={processedUrl}
              alt={processedLabel}
              className="max-h-80 w-full rounded-xl bg-white object-contain"
            />
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2.5 border-t border-gray-100 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[var(--color-border-hairline)] bg-white px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 sm:text-sm"
          >
            Close
          </button>
          <DownloadAction blob={blob} filename={filename} label={downloadLabel} />
        </div>
      </div>
    </div>
  );
};
