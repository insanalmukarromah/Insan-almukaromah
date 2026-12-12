import React, { useId, useRef, useState } from 'react';
import { Upload, Link as LinkIcon, Image as ImageIcon, AlertCircle, CheckCircle2 } from 'lucide-react';

interface AdminImageUploaderProps {
  label?: string;
  value: string;
  onChange: (nextUrl: string) => void;
  adminToken: string | null;
  maxWidth?: number;
  maxHeight?: number;
  compact?: boolean;
  placeholder?: string;
}

const ACCEPTED_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png']);
const ACCEPTED_EXT_REGEX = /\.(jpe?g|png)$/i;

async function shrinkImageToFitDataUrl(
  file: File,
  maxWidth: number,
  maxHeight: number
): Promise<{ dataUrl: string; width: number; height: number; extLabel: 'JPG' | 'PNG' }> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('File gambar tidak dapat dibaca.'));
      image.src = objectUrl;
    });

    const scale = Math.min(1, maxWidth / img.width, maxHeight / img.height);
    const targetWidth = Math.max(1, Math.round(img.width * scale));
    const targetHeight = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Browser tidak mendukung pemrosesan gambar kanvas.');
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    const isPng = file.type === 'image/png' || /\.png$/i.test(file.name);
    const outputMime = isPng ? 'image/png' : 'image/jpeg';
    const dataUrl = canvas.toDataURL(outputMime, isPng ? undefined : 0.88);

    return {
      dataUrl,
      width: targetWidth,
      height: targetHeight,
      extLabel: isPng ? 'PNG' : 'JPG',
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export const AdminImageUploader: React.FC<AdminImageUploaderProps> = ({
  label,
  value,
  onChange,
  adminToken,
  maxWidth = 1400,
  maxHeight = 960,
  compact = false,
  placeholder = 'https://... atau upload JPG / PNG dari komputer',
}) => {
  const inputId = useId();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMsg(null);
    setStatusNote(null);

    const validType = ACCEPTED_TYPES.has(file.type.toLowerCase()) || ACCEPTED_EXT_REGEX.test(file.name);
    if (!validType) {
      setErrorMsg('Format file harus JPG (.jpg/.jpeg) atau PNG (.png).');
      return;
    }

    setUploading(true);
    try {
      const processed = await shrinkImageToFitDataUrl(file, maxWidth, maxHeight);

      if (adminToken) {
        const res = await fetch('/api/admin/upload', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({
            filename: file.name,
            dataUrl: processed.dataUrl,
          }),
        });
        const data = (await res.json()) as { url?: string; error?: string };
        if (!res.ok || !data.url) {
          throw new Error(data.error || 'Gagal mengunggah gambar ke server.');
        }
        onChange(data.url);
      } else {
        onChange(processed.dataUrl);
      }

      setStatusNote(
        `Terunggah (${processed.width}×${processed.height} px · ${processed.extLabel} · Shrink-to-Fit)`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memproses gambar.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2 text-xs">
      {label && (
        <label
          htmlFor={inputId}
          className="block font-semibold text-slate-600 dark:text-slate-300"
        >
          {label}
        </label>
      )}

      <div className={`flex flex-col ${compact ? 'gap-2' : 'sm:flex-row gap-3 items-start'}`}>
        {/* Shrink-to-Fit Live Preview Box */}
        <div
          className={`${
            compact ? 'w-full h-24' : 'w-full sm:w-36 h-24 shrink-0'
          } bg-slate-100 dark:bg-[#0F172A] border border-slate-200 dark:border-[#2D3B55] rounded-lg flex items-center justify-center overflow-hidden p-1`}
        >
          {value ? (
            <img
              src={value}
              alt={label || 'Pratinjau gambar'}
              className="max-w-full max-h-full w-auto h-auto object-contain"
            />
          ) : (
            <div className="flex flex-col items-center gap-1 text-slate-400">
              <ImageIcon className="w-5 h-5" />
              <span className="text-[10px]">Kosong</span>
            </div>
          )}
        </div>

        <div className="flex-1 w-full space-y-2 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".jpg,.jpeg,.png,image/jpeg,image/png"
              onChange={(e) => void handleFileSelected(e)}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 min-h-[36px] text-xs font-semibold bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A] rounded-lg hover:bg-[#0F172A] dark:hover:bg-white transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5 shrink-0" />
              <span>{uploading ? 'Memproses...' : 'Upload JPG / PNG'}</span>
            </button>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Otomatis shrink-to-fit (maks {maxWidth}×{maxHeight} px)
            </span>
          </div>

          <div className="relative">
            <LinkIcon className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id={inputId}
              type="text"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder={placeholder}
              className="w-full min-h-[36px] pl-8 pr-3 py-1.5 border border-slate-300 dark:border-[#2D3B55] bg-[#F8FAFC] dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg font-mono text-[11px]"
            />
          </div>

          {statusNote && (
            <p className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>{statusNote}</span>
            </p>
          )}
          {errorMsg && (
            <p className="inline-flex items-center gap-1 text-[11px] font-medium text-red-600 dark:text-red-400">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{errorMsg}</span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
