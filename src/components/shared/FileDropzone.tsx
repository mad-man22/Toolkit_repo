import React, { useId, useMemo, useRef, useState } from 'react';
import { Sparkles, UploadCloud } from 'lucide-react';

export interface FileDropzoneProps {
  accept: string;
  multiple?: boolean;
  disabled?: boolean;
  title: string;
  subtitle: string;
  helperText?: string;
  onFilesSelected: (files: File[]) => void;
}

function extractFormatBadges(accept: string): string[] {
  const badges = new Set<string>();
  const lower = accept.toLowerCase();
  if (lower.includes('jpeg') || lower.includes('.jpg')) badges.add('JPG');
  if (lower.includes('png')) badges.add('PNG');
  if (lower.includes('webp')) badges.add('WebP');
  if (lower.includes('pdf')) badges.add('PDF');
  if (lower.includes('svg')) badges.add('SVG');
  if (lower.includes('gif')) badges.add('GIF');
  if (lower.includes('avif')) badges.add('AVIF');
  return Array.from(badges).slice(0, 6);
}

export const FileDropzone: React.FC<FileDropzoneProps> = ({
  accept,
  multiple = true,
  disabled = false,
  title,
  subtitle,
  helperText,
  onFilesSelected,
}) => {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const formatBadges = useMemo(() => extractFormatBadges(accept), [accept]);

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0 || disabled) {
      return;
    }
    onFilesSelected(Array.from(fileList));
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  return (
    <div
      role="region"
      aria-label={title}
      onDragEnter={(e) => {
        e.preventDefault();
        if (!disabled) setIsDragging(true);
      }}
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled) setIsDragging(true);
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        setIsDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        handleFiles(e.dataTransfer.files);
      }}
      className={[
        'group relative flex h-full min-h-64 flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-all duration-200 sm:py-12',
        disabled
          ? 'cursor-not-allowed border-gray-200 bg-gray-50 opacity-70'
          : isDragging
            ? 'scale-[1.01] border-brand-700 bg-brand-50/90 ring-4 ring-brand-700/15'
            : 'border-[var(--color-border-hairline)] bg-gradient-to-b from-[var(--color-surface-canvas)] to-white hover:border-brand-600/70 hover:bg-brand-50/30',
      ].join(' ')}
    >
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        onChange={(e) => handleFiles(e.target.files)}
        className="sr-only"
      />

      {formatBadges.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center justify-center gap-1.5">
          {formatBadges.map((badge) => (
            <span
              key={badge}
              className="rounded-md border border-[var(--color-border-hairline)] bg-white px-2 py-0.5 font-mono text-[10px] font-bold text-gray-500 shadow-2xs"
            >
              {badge}
            </span>
          ))}
        </div>
      )}

      <div className="relative flex h-14 w-14 items-center justify-center">
        {isDragging && (
          <span
            className="animate-pulse-ring absolute inset-0 rounded-2xl bg-brand-600/30"
            aria-hidden="true"
          />
        )}
        <div
          className={[
            'relative flex h-14 w-14 items-center justify-center rounded-2xl transition-transform duration-200',
            isDragging
              ? '-translate-y-1 bg-brand-700 text-white shadow-md'
              : 'bg-brand-100 text-brand-700 group-hover:-translate-y-0.5 group-hover:bg-brand-700 group-hover:text-white',
          ].join(' ')}
        >
          <UploadCloud className="h-6 w-6" aria-hidden="true" />
        </div>
      </div>

      <p className="mt-4 text-base font-bold text-gray-950">
        {isDragging ? 'Release to process locally' : title}
      </p>
      <p className="mt-1 max-w-md text-sm text-gray-600">{subtitle}</p>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
        <label
          htmlFor={inputId}
          className={[
            'inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-brand-800 hover:shadow-md active:scale-[0.98]',
            disabled ? 'pointer-events-none opacity-60' : '',
          ].join(' ')}
        >
          <Sparkles className="h-4 w-4 text-brand-200" aria-hidden="true" />
          <span>{multiple ? 'Choose files' : 'Choose file'}</span>
        </label>
      </div>

      {helperText && <p className="mt-3 text-xs text-gray-500">{helperText}</p>}
    </div>
  );
};
