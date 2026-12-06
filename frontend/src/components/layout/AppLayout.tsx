import { useEffect, useState } from 'react';
import { useNavigate, Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { BottomNav } from './BottomNav';
import { LoadingSpinner } from '@/components/shared/LoadingSpinner';
import { useAuth } from '@/context/AuthContext';
import { ROUTES } from '@/lib/constants';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AlertTriangle, WifiOff } from 'lucide-react';
import { Toaster } from '@/hooks/useToast';
import {
  isOfflineSupportedRoute,
  useOfflineNavigationGuard,
} from '@/hooks/useOfflineNavigationGuard';

export function AppLayout() {
  const {
    isAuthenticated,
    isLoading,
    user,
    isOfflineProfile,
    profileLoadError,
    refreshProfile,
    signOut,
  } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isRetryingProfile, setIsRetryingProfile] = useState(false);
  const { isRestrictedOfflineMode } = useOfflineNavigationGuard();

  useEffect(() => {
    if (!isLoading && !isAuthenticated && !profileLoadError) {
      navigate(ROUTES.LOGIN, { replace: true });
    }
  }, [isAuthenticated, isLoading, navigate, profileLoadError]);

  useEffect(() => {
    if (!isOfflineProfile) return;
    const handleOnline = () => {
      void refreshProfile();
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [isOfflineProfile, refreshProfile]);

  // Show loading while checking auth
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  const isOfflineTaskRoute = isOfflineSupportedRoute(location.pathname);
  const showColdBootOfflineFallback =
    isOfflineProfile && !isOfflineTaskRoute;

  // User is logged in but profile not found - show error
  if (user && !isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="max-w-md text-center">
          <CardContent className="pt-6">
            <AlertTriangle className="h-12 w-12 mx-auto text-status-warning mb-4" />
            {profileLoadError ? (
              <>
                <h2 className="text-lg font-semibold mb-2">
                  Layanan backend tidak tersedia
                </h2>
                <p className="text-sm text-muted-foreground mb-4">
                  Profil belum dapat dimuat dari Supabase. Periksa koneksi dan
                  konfigurasi project, lalu coba lagi.
                </p>
                <Button
                  isLoading={isRetryingProfile}
                  onClick={async () => {
                    setIsRetryingProfile(true);
                    try {
                      await refreshProfile();
                    } finally {
                      setIsRetryingProfile(false);
                    }
                  }}
                >
                  Coba Lagi
                </Button>
              </>
            ) : (
              <>
                <h2 className="text-lg font-semibold mb-2">Profil Tidak Ditemukan</h2>
                <p className="text-sm text-muted-foreground mb-4">
                  Akun Anda tidak ditemukan di sistem.<br />
                  Hubungi administrator untuk bantuan.
                </p>
                <Button onClick={() => navigate(ROUTES.LOGIN, { replace: true })}>
                  Kembali ke Login
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  // Not authenticated - don't render anything (redirect in progress)
  if (!isAuthenticated) {
    return null;
  }

  const mainContent = showColdBootOfflineFallback ? (
    <div className="flex min-h-[60vh] items-center justify-center">
      <Card className="max-w-md text-center">
        <CardContent className="pt-6 space-y-4">
          <WifiOff className="h-10 w-10 mx-auto text-amber-600" />
          <div className="space-y-1">
            <h2 className="text-lg font-semibold">Halaman Tidak Tersedia Offline</h2>
            <p className="text-sm text-muted-foreground">
              Halaman ini memerlukan koneksi internet. Anda tetap dapat melihat
              daftar tugas yang sudah tersimpan.
            </p>
          </div>
          <Button onClick={() => navigate(ROUTES.TUGAS)}>
            Buka Daftar Tugas
          </Button>
        </CardContent>
      </Card>
    </div>
  ) : (
    <Outlet />
  );

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-background">
      {isRestrictedOfflineMode && (
        <div
          className="flex items-center justify-between gap-3 border-b bg-amber-50 px-4 py-2.5 text-sm text-amber-900 dark:bg-amber-950/30 dark:text-amber-200 shrink-0"
          role="status"
        >
          <span>
            Mode offline: hanya daftar dan detail tugas yang tersimpan tersedia.
          </span>
          {isOfflineProfile && (
            <Button size="sm" variant="outline" onClick={() => void signOut()}>
              Keluar
            </Button>
          )}
        </div>
      )}

      {/* Desktop: Sidebar + Main */}
      <div className="hidden md:flex flex-1 min-h-0 w-full">
        <Sidebar />
        <main className="flex-1 h-full overflow-y-auto p-4 md:p-6 space-y-6">
          {mainContent}
        </main>
      </div>

      {/* Mobile: Main + BottomNav */}
      <div className="md:hidden flex flex-col flex-1 min-h-0 w-full">
        <main className="flex-1 overflow-y-auto p-4 pb-20 space-y-6">
          {mainContent}
        </main>
        <BottomNav />
      </div>

      {/* Global Toast Notifications */}
      <Toaster />
    </div>
  );
}
