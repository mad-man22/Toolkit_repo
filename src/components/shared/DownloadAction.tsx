import React from 'react';
import { Download } from 'lucide-react';

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  // Delay revocation slightly so mobile Safari/Chrome finishes initiating the download.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export interface DownloadActionProps {
  blob: Blob;
  filename: string;
  label?: string;
  variant?: 'primary' | 'secondary';
  disabled?: boolean;
}

export const DownloadAction: React.FC<DownloadActionProps> = ({
  blob,
  filename,
  label = 'Download',
  variant = 'primary',
  disabled = false,
}) => {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => triggerBlobDownload(blob, filename)}
      className={[
        'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm',
        variant === 'primary'
          ? 'bg-brand-700 text-white hover:bg-brand-800'
          : 'border border-[var(--color-border-hairline)] bg-white text-gray-800 hover:bg-gray-50',
      ].join(' ')}
    >
      <Download className="h-4 w-4" aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
};
