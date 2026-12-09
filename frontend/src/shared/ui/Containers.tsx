import React, { useRef, useState } from 'react';
import { Spinner } from './Feedback';

/* ── Avatar ──────────────────────────────────────────────────────────────── */

interface AvatarProps {
  src?: string;
  name?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

const avatarSizes: Record<string, string> = {
  sm: 'h-7 w-7 text-[10px]',
  md: 'h-8 w-8 text-[11px]',
  lg: 'h-10 w-10 text-[13px]',
  xl: 'h-12 w-12 text-[15px]',
};

const initials = (name?: string) => {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  const first = parts[0] || '';
  const last  = parts[parts.length - 1] || '';
  return parts.length === 1
    ? (first[0] || '?').toUpperCase()
    : ((first[0] || '?') + (last[0] || '')).toUpperCase();
};

export const Avatar: React.FC<AvatarProps> = ({ src, name, size = 'md' }) => (
  <div
    className={`relative inline-flex shrink-0 ${avatarSizes[size]} rounded-full overflow-hidden bg-secondary font-medium text-muted-foreground border border-border items-center justify-center`}
  >
    {src ? (
      <img src={src} alt={name ?? 'avatar'} className="h-full w-full object-cover" />
    ) : (
      <span className="select-none">{initials(name)}</span>
    )}
  </div>
);

/* ── FileUploadZone ──────────────────────────────────────────────────────── */

interface FileUploadProps {
  label?: string;
  accept?: string;
  maxSizeMB?: number;
  onFile?: (file: File) => void | Promise<void>;
  loading?: boolean;
  hint?: string;
}

export const FileUploadZone: React.FC<FileUploadProps> = ({
  label = 'Upload File',
  accept,
  maxSizeMB = 10,
  onFile,
  loading = false,
  hint,
}) => {
  const [drag, setDrag]         = useState(false);
  const [error, setError]       = useState('');
  const [fileName, setFileName] = useState('');
  const inputRef                = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    setError('');
    if (file.size > maxSizeMB * 1024 * 1024) {
      setError(`File too large. Max ${maxSizeMB} MB.`);
      return;
    }
    try {
      await onFile?.(file);
      setFileName(file.name);
    } catch {
      setFileName('');
      setError('Upload failed. Please try again.');
    }
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDrag(false);
    const file = e.dataTransfer.files[0];
    if (file) void handleFile(file);
  };

  return (
    <div>
      {label && (
        <span className="block text-xs font-semibold text-foreground mb-1.5 select-none">
          {label}
        </span>
      )}
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={e => {
          const f = e.target.files?.[0];
          // Clear so picking the same file again still fires onChange.
          e.target.value = '';
          if (f) void handleFile(f);
        }}
      />
      <button
        type="button"
        onDragOver={e => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        className={`flex w-full flex-col items-center justify-center gap-2.5 rounded-xl p-8 cursor-pointer text-center border-2 border-dashed transition-colors ${
          drag
            ? 'border-primary bg-primary/4'
            : 'border-border hover:border-muted-foreground/30 bg-surface/50'
        }`}
      >
        {loading ? (
          <Spinner size="md" />
        ) : (
          <>
            <svg
              className="h-6 w-6 text-muted-foreground"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.5"
                d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
              />
            </svg>
            {fileName ? (
              <p className="text-[13px] font-medium text-primary m-0">{fileName}</p>
            ) : (
              <>
                <div>
                  <p className="text-[13px] font-medium text-foreground m-0">
                    Drop file or <span className="text-primary">click to upload</span>
                  </p>
                  {hint && (
                    <p className="text-[12px] text-muted-foreground m-0 mt-0.5">{hint}</p>
                  )}
                </div>
                <p className="text-[11px] text-muted-foreground m-0">Max {maxSizeMB} MB</p>
              </>
            )}
          </>
        )}
      </button>
      {error && (
        <p className="text-[11px] text-destructive mt-1.5 m-0">{error}</p>
      )}
    </div>
  );
};

export default Avatar;
