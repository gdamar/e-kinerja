import { useEffect, useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { generateLaporanPdfBlob } from '@/lib/templates/laporan/TemplateLaporan';
import { useToast } from '@/hooks/useToast';
import type { LaporanHeader, LaporanTemplateConfig } from '@/types';

interface LaporanPdfPreviewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  laporan: LaporanHeader | null;
  templateConfig?: LaporanTemplateConfig | null;
  fileName?: string;
}

export function LaporanPdfPreviewModal({
  open,
  onOpenChange,
  laporan,
  templateConfig,
  fileName = 'laporan-ppsu.pdf',
}: LaporanPdfPreviewModalProps) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;

    if (open && laporan) {
      queueMicrotask(() => {
        if (active) setIsGenerating(true);
      });
      generateLaporanPdfBlob(laporan, templateConfig)
        .then((blob) => {
          if (!active) return;
          objectUrl = URL.createObjectURL(blob);
          setBlobUrl(objectUrl);
        })
        .catch((err) => {
          if (!active) return;
          console.error('PDF generation failed:', err);
          toast({
            title: 'Gagal membuat PDF',
            description: 'Terjadi kesalahan saat merender dokumen PDF.',
            variant: 'destructive',
          });
        })
        .finally(() => {
          if (active) setIsGenerating(false);
        });
    } else {
      queueMicrotask(() => {
        if (active) setBlobUrl(null);
      });
    }

    return () => {
      active = false;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [open, laporan, templateConfig, toast]);

  const handleDownload = () => {
    if (!blobUrl) return;
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[88dvh] max-w-5xl flex-col p-4 sm:p-6">
        <DialogHeader className="flex flex-col gap-3 space-y-0 pb-2 text-left">
          <div className="pr-8">
            <DialogTitle>Preview Dokumen PDF</DialogTitle>
          </div>
          <div className="flex justify-end">
            <Button
              type="button"
              size="sm"
              onClick={handleDownload}
              disabled={!blobUrl || isGenerating}
            >
              <Download className="mr-2 h-4 w-4" />
              Unduh PDF
            </Button>
          </div>
        </DialogHeader>

        <div className="relative flex-1 overflow-hidden rounded-md border bg-muted/30">
          {isGenerating ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-sm text-foreground">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
              <span>Menyiapkan pratinjau PDF...</span>
            </div>
          ) : blobUrl ? (
            <iframe
              src={blobUrl}
              title="Preview PDF Laporan"
              className="h-full w-full border-0"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-foreground">
              Tidak ada data laporan untuk ditampilkan.
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
