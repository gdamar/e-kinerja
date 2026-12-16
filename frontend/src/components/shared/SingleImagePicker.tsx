import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/useToast';

interface SingleImagePickerProps {
  label?: string;
  valueUrl?: string | null;
  previewClassName?: string;
  file: File | null;
  onChangeFile: (file: File | null) => void;
  onRemoveExisting?: () => void;
  maxSizeMb?: number;
  disabled?: boolean;
}

export function SingleImagePicker({
  label = 'Foto Kondisi Lapangan',
  valueUrl,
  previewClassName,
  file,
  onChangeFile,
  onRemoveExisting,
  maxSizeMb = 2,
  disabled = false,
}: SingleImagePickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const [objectUrl, setObjectUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!file) return;
    const nextUrl = URL.createObjectURL(file);
    const frameId = requestAnimationFrame(() => {
      setObjectUrl(nextUrl);
    });
    return () => {
      cancelAnimationFrame(frameId);
      URL.revokeObjectURL(nextUrl);
    };
  }, [file]);

  const previewUrl = file ? objectUrl : valueUrl ?? null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;

    if (!selected.type.startsWith('image/')) {
      toast({
        title: 'Format tidak didukung',
        description: 'Silakan pilih file gambar (JPG, PNG, atau WEBP).',
        variant: 'destructive',
      });
      return;
    }

    if (selected.size > maxSizeMb * 1024 * 1024) {
      toast({
        title: 'Ukuran file terlalu besar',
        description: `Ukuran gambar maksimal ${maxSizeMb} MB.`,
        variant: 'destructive',
      });
      return;
    }

    onChangeFile(selected);
  };

  const handleRemove = () => {
    onChangeFile(null);
    if (inputRef.current) {
      inputRef.current.value = '';
    }
    if (!file && valueUrl && onRemoveExisting) {
      onRemoveExisting();
    }
  };

  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={handleFileChange}
        disabled={disabled}
      />

      {previewUrl ? (
        <div className="relative w-full max-w-xs overflow-hidden rounded-lg border border-border bg-muted">
          <img
            src={previewUrl}
            alt={label}
            className={previewClassName ?? 'h-44 w-full object-cover'}
          />
          <div className="flex items-center justify-between gap-2 border-t bg-background/95 p-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => inputRef.current?.click()}
              disabled={disabled}
            >
              Ganti Foto
            </Button>
            {(file || onRemoveExisting) && (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={handleRemove}
                disabled={disabled}
              >
                <Trash2 className="mr-1 h-3.5 w-3.5" />
                Hapus
              </Button>
            )}
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={disabled}
          className="flex h-36 w-full max-w-xs flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-muted-foreground/30 bg-muted/30 p-4 text-sm text-foreground transition hover:border-primary/50 hover:bg-muted/50"
        >
          <ImagePlus className="h-7 w-7" />
          <span>Pilih 1 foto (maks. {maxSizeMb} MB)</span>
        </button>
      )}
    </div>
  );
}
