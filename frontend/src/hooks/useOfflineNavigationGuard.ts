import type { MouseEvent } from 'react';
import { matchPath } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { useToast } from '@/hooks/useToast';
import { ROLE_CODES, ROUTES } from '@/lib/constants';

/**
 * Returns true if the given pathname is supported in offline mode.
 */
export function isOfflineSupportedRoute(pathname: string): boolean {
  if (pathname === ROUTES.TUGAS) return true;
  if (pathname === ROUTES.TUGAS_NEW) return false;
  return Boolean(matchPath({ path: ROUTES.TUGAS_DETAIL, end: true }, pathname));
}

/**
 * Provides offline restriction state and a navigation guard that keeps Petugas
 * on their active page when offline and warns when navigating to online-only pages.
 */
export function useOfflineNavigationGuard() {
  const { taskProfile, isOfflineProfile } = useAuth();
  const isOnline = useOnlineStatus();
  const { toast } = useToast();

  const isPetugas =
    taskProfile?.role_id === 1 ||
    taskProfile?.role?.role_code === ROLE_CODES.PETUGAS ||
    taskProfile?.role?.nama_role?.toLowerCase() === ROLE_CODES.PETUGAS;

  const isRestrictedOfflineMode = isOfflineProfile || (!isOnline && isPetugas);

  const canNavigateOffline = (targetPath: string): boolean => {
    if (!isRestrictedOfflineMode) return true;
    return isOfflineSupportedRoute(targetPath);
  };

  const showOfflineNavigationWarning = () => {
    toast({
      title: 'Mode Offline',
      description:
        'Halaman ini memerlukan koneksi internet. Hanya daftar tugas tersimpan yang dapat diakses saat offline.',
      variant: 'destructive',
    });
  };

  const handleOfflineLinkClick = (
    event: MouseEvent,
    targetPath: string
  ): boolean => {
    if (canNavigateOffline(targetPath)) return true;
    event.preventDefault();
    showOfflineNavigationWarning();
    return false;
  };

  return {
    isOnline,
    isPetugas,
    isRestrictedOfflineMode,
    canNavigateOffline,
    showOfflineNavigationWarning,
    handleOfflineLinkClick,
  };
}
