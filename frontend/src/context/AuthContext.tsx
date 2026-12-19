import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  ApiError,
  api,
  clearAccessToken,
  refreshAccessToken,
  setAccessToken,
} from '@/lib/api-client';
import {
  clearUserTaskCache,
  getOfflinePetugasProfile,
  isLikelyNetworkError,
  saveOfflinePetugasProfile,
  type OfflinePetugasProfile,
} from '@/lib/offline-task-cache';
import type { User, MasterPetugas } from '@/types';

interface AuthContextType {
  user: User | null;
  profile: MasterPetugas | null;
  taskProfile: MasterPetugas | OfflinePetugasProfile | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  profileLoadError: boolean;
  isOfflineProfile: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function normalizeRoleCode(code?: string, namaRole?: string): 'petugas' | 'operator' | 'kepala_sesi' {
  const raw = (code || namaRole || 'petugas').toLowerCase();
  if (raw === 'operator') return 'operator';
  if (raw === 'kepala_sesi' || raw === 'kepala sesi') return 'kepala_sesi';
  return 'petugas';
}

function mapMeResponseToProfile(data: any): MasterPetugas {
  const roleCode = normalizeRoleCode(data.role_code, data.nama_role);
  return {
    id: data.id,
    id_phl: data.id_phl,
    nama_phl: data.nama_phl,
    jenis_kelamin: data.jenis_kelamin,
    nik: data.nik,
    alamat: data.alamat ?? '',
    no_telp: data.no_telp ?? '',
    email: data.email ?? '',
    role_id: data.role_id,
    status_aktif: data.status_aktif ?? true,
    ttd_url: data.ttd_url ?? null,
    role: {
      id: data.role_id,
      nama_role: data.nama_role ?? roleCode,
      role_code: roleCode,
    },
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<MasterPetugas | null>(null);
  const [offlinePetugasProfile, setOfflinePetugasProfile] =
    useState<OfflinePetugasProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [profileLoadError, setProfileLoadError] = useState(false);
  const [isOfflineProfile, setIsOfflineProfile] = useState(false);
  const activeProfileIdRef = useRef<string | null>(null);

  const applyOfflineProfile = useCallback(async (petugasId: string): Promise<boolean> => {
    try {
      const cached = await getOfflinePetugasProfile(petugasId);
      if (!cached || cached.role?.role_code !== 'petugas') return false;

      const previousProfileId = activeProfileIdRef.current;
      if (previousProfileId && previousProfileId !== cached.id) {
        void clearUserTaskCache(previousProfileId).catch((cacheError: unknown) => {
          console.error('Failed to clear previous user task cache:', cacheError);
        });
      }
      activeProfileIdRef.current = cached.id;
      setProfile(null);
      setOfflinePetugasProfile(cached);
      setUser((previous) => (previous ? { ...previous, profile: null } : null));
      setProfileLoadError(false);
      setIsOfflineProfile(true);
      return true;
    } catch (cacheError) {
      console.error('Failed to read cached Petugas profile:', cacheError);
      return false;
    }
  }, []);

  const fetchProfile = useCallback(async () => {
    try {
      const me = await api<any>('/auth/me');
      const mapped = mapMeResponseToProfile(me);

      const previousProfileId = activeProfileIdRef.current;
      if (previousProfileId && previousProfileId !== mapped.id) {
        void clearUserTaskCache(previousProfileId).catch((cacheError: unknown) => {
          console.error('Failed to clear previous user task cache:', cacheError);
        });
      }
      activeProfileIdRef.current = mapped.id;
      setProfile(mapped);
      setOfflinePetugasProfile(null);
      setUser({
        id: mapped.id,
        email: mapped.email,
        profile: mapped,
      });
      setProfileLoadError(false);
      setIsOfflineProfile(false);

      void saveOfflinePetugasProfile(mapped.id, mapped).catch((cacheError: unknown) => {
        console.error('Failed to save cached Petugas profile:', cacheError);
      });
    } catch (err) {
      console.error('Error fetching profile:', err);
      const fallbackId = activeProfileIdRef.current;
      if (fallbackId && isLikelyNetworkError(err) && (await applyOfflineProfile(fallbackId))) {
        return;
      }
      setProfile(null);
      setOfflinePetugasProfile(null);
      setIsOfflineProfile(false);
      setProfileLoadError(true);
    }
  }, [applyOfflineProfile]);

  useEffect(() => {
    let disposed = false;

    const initializeAuth = async () => {
      try {
        const token = await refreshAccessToken();
        if (token && !disposed) {
          await fetchProfile();
        }
      } catch (err) {
        console.error('Error initializing auth:', err);
      } finally {
        if (!disposed) setIsLoading(false);
      }
    };

    void initializeAuth();

    return () => {
      disposed = true;
    };
  }, [fetchProfile]);

  async function signIn(email: string, password: string) {
    try {
      const res = await api<{
        access_token: string;
        user: { id: string; email: string };
      }>('/auth/sign-in', {
        method: 'POST',
        body: { email, password },
        skipAuth: true,
        skipRefresh: true,
      });

      setAccessToken(res.access_token);
      await fetchProfile();
      return { error: null };
    } catch (err) {
      console.error('Sign in error:', err);
      if (err instanceof ApiError && err.status === 401) {
        return { error: 'Email atau password salah.' };
      }
      if (isLikelyNetworkError(err)) {
        return {
          error: 'Tidak dapat menjangkau server. Coba lagi beberapa saat.',
        };
      }
      return {
        error:
          err instanceof ApiError
            ? err.message
            : 'Login gagal. Periksa kembali kredensial Anda lalu coba lagi.',
      };
    }
  }

  async function signOut() {
    const previousProfileId = activeProfileIdRef.current;
    try {
      await api('/auth/sign-out', { method: 'POST', skipRefresh: true });
    } catch (err) {
      console.error('Sign out error:', err);
    } finally {
      clearAccessToken();
      if (previousProfileId) {
        try {
          await clearUserTaskCache(previousProfileId);
        } catch (cacheError) {
          console.error('Failed to clear task cache on sign out:', cacheError);
        }
      }
      activeProfileIdRef.current = null;
      setUser(null);
      setProfile(null);
      setOfflinePetugasProfile(null);
      setProfileLoadError(false);
      setIsOfflineProfile(false);
    }
  }

  async function refreshProfile() {
    await fetchProfile();
  }

  const taskProfile = profile ?? offlinePetugasProfile;
  const isAuthenticated = Boolean(user && (profile || offlinePetugasProfile));

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        taskProfile,
        isLoading,
        isAuthenticated,
        profileLoadError,
        isOfflineProfile,
        signIn,
        signOut,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
