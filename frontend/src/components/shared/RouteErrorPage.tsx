import { isRouteErrorResponse, useNavigate, useRouteError } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, RotateCw, WifiOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { useToast } from '@/hooks/useToast';
import { cn } from '@/lib/utils';

interface RouteErrorPageProps {
  fullScreen?: boolean;
}

function isNetworkOrChunkError(error: unknown): boolean {
  if (!error) return false;
  const message =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : '';

  const normalized = message.toLowerCase();
  return (
    normalized.includes('failed to fetch dynamically imported module') ||
    normalized.includes('importing a module script failed') ||
    normalized.includes('loading chunk') ||
    normalized.includes('chunkloaderror') ||
    normalized.includes('failed to fetch') ||
    normalized.includes('networkerror')
  );
}

/**
 * User-friendly route error fallback inspired by offline/connection-lost pages,
 * providing Go Back and Retry actions instead of React Router's raw error screen.
 */
export function RouteErrorPage({ fullScreen = false }: RouteErrorPageProps) {
  const error = useRouteError();
  const navigate = useNavigate();
  const isOnline = useOnlineStatus();
  const { toast } = useToast();

  const handleRetry = () => {
    if (!navigator.onLine) {
      toast({
        title: 'Masih Offline',
        description: 'Periksa koneksi internet Anda terlebih dahulu sebelum memuat ulang.',
        variant: 'destructive',
      });
      return;
    }
    window.location.reload();
  };

  const isConnectionIssue = !isOnline || isNetworkOrChunkError(error);
  const statusCode = isRouteErrorResponse(error) ? error.status : null;

  const title = isConnectionIssue
    ? 'Sepertinya Koneksi Anda Terputus'
    : statusCode === 404
      ? 'Halaman Tidak Ditemukan'
      : 'Halaman Gagal Dimuat';

  const description = isConnectionIssue
    ? 'Halaman ini belum tersimpan untuk akses offline atau koneksi sedang bermasalah. Periksa koneksi internet Anda, lalu coba lagi.'
    : 'Terjadi kendala saat membuka halaman ini. Anda dapat kembali ke halaman sebelumnya atau mencoba memuat ulang.';

  return (
    <div
      className={cn(
        'flex items-center justify-center px-4 py-12 text-center',
        fullScreen ? 'min-h-dvh bg-background' : 'min-h-[60vh]'
      )}
    >
      <div className="max-w-md space-y-6">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-muted">
          {isConnectionIssue ? (
            <WifiOff className="h-8 w-8 text-amber-600" />
          ) : (
            <AlertTriangle className="h-8 w-8 text-destructive" />
          )}
        </div>

        <div className="space-y-2">
          <h1 className="text-lg font-semibold text-foreground">{title}</h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            {description}
          </p>
        </div>

        <div className="flex items-center justify-center gap-3">
          <Button variant="outline" onClick={() => navigate(-1)}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Kembali
          </Button>
          <Button onClick={handleRetry}>
            <RotateCw className="mr-2 h-4 w-4" />
            Coba Lagi
          </Button>
        </div>
      </div>
    </div>
  );
}
