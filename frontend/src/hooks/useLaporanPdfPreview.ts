import { useCallback, useState } from 'react';
import { generateLaporanPdfBlob } from '@/lib/templates/laporan/TemplateLaporan';
import { useToast } from '@/hooks/useToast';
import type { LaporanHeader, LaporanTemplateConfig } from '@/types';

interface PreviewPdfOptions {
  laporan: LaporanHeader | null | undefined;
  templateConfig?: LaporanTemplateConfig | null;
  fileName?: string;
}

const MOBILE_MEDIA_QUERY = '(max-width: 767px)';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function triggerBlobDownload(blobUrl: string, fileName: string) {
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
}

/**
 * Handles PDF preview/export with platform-specific behavior:
 * - Desktop: opens a new tab containing an iframe preview of the generated PDF.
 * - Mobile: invokes `navigator.share` with the PDF file, falling back to download if unsupported.
 */
export function useLaporanPdfPreview() {
  const [isGenerating, setIsGenerating] = useState(false);
  const { toast } = useToast();

  const previewPdf = useCallback(
    async ({
      laporan,
      templateConfig,
      fileName = 'laporan-ppsu.pdf',
    }: PreviewPdfOptions) => {
      if (!laporan || isGenerating) return;

      const isMobile =
        typeof window !== 'undefined' &&
        window.matchMedia(MOBILE_MEDIA_QUERY).matches;

      // Open the tab synchronously on desktop to avoid popup blockers after async PDF generation.
      const previewTab = !isMobile ? window.open('', '_blank') : null;
      if (previewTab) {
        previewTab.document.open();
        previewTab.document.write(
          `<!DOCTYPE html><html><head><title>${escapeHtml(fileName)}</title></head><body style="margin:0;display:flex;align-items:center;justify-content:center;height:100vh;font-family:sans-serif;color:#555;">Menyiapkan pratinjau PDF...</body></html>`
        );
        previewTab.document.close();
      }

      setIsGenerating(true);
      try {
        const blob = await generateLaporanPdfBlob(laporan, templateConfig);

        if (isMobile) {
          const pdfFile = new File([blob], fileName, {
            type: 'application/pdf',
          });
          const canShareFiles =
            typeof navigator !== 'undefined' &&
            typeof navigator.share === 'function' &&
            (typeof navigator.canShare !== 'function' ||
              navigator.canShare({ files: [pdfFile] }));

          if (canShareFiles) {
            try {
              await navigator.share({
                files: [pdfFile],
                title: fileName,
              });
              return;
            } catch (shareErr) {
              if (shareErr instanceof Error && shareErr.name === 'AbortError') {
                return;
              }
              // Fall through to direct download if sharing fails or is disallowed.
            }
          }

          const blobUrl = URL.createObjectURL(blob);
          triggerBlobDownload(blobUrl, fileName);
          return;
        }

        const blobUrl = URL.createObjectURL(blob);
        if (previewTab && !previewTab.closed) {
          previewTab.document.open();
          previewTab.document.write(
            `<!DOCTYPE html><html><head><title>${escapeHtml(fileName)}</title></head><body style="margin:0;height:100vh;overflow:hidden;"><iframe src="${blobUrl}" title="${escapeHtml(fileName)}" style="width:100%;height:100%;border:0;"></iframe></body></html>`
          );
          previewTab.document.close();
          previewTab.addEventListener('beforeunload', () => {
            URL.revokeObjectURL(blobUrl);
          });
        } else {
          triggerBlobDownload(blobUrl, fileName);
          toast({
            title: 'Tab baru diblokir',
            description:
              'File PDF diunduh secara langsung karena popup tab baru diblokir browser.',
          });
        }
      } catch (err) {
        if (previewTab && !previewTab.closed) {
          previewTab.close();
        }
        console.error('PDF generation failed:', err);
        toast({
          title: 'Gagal membuat PDF',
          description: 'Terjadi kesalahan saat merender dokumen PDF.',
          variant: 'destructive',
        });
      } finally {
        setIsGenerating(false);
      }
    },
    [isGenerating, toast]
  );

  return { isGenerating, previewPdf };
}
