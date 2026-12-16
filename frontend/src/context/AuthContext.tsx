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
  clearUserTaskCache,
  getOfflinePetugasProfile,
  isLikelyNetworkError,
  saveOfflinePetugasProfile,
  type OfflinePetugasProfile,
} from '@/lib/offline-task-cache';
import { getSupabaseConfiguration } from '@/lib/supabase-config';
import type { User, MasterPetugas } from '@/types';

async function getSupabaseClient() {
  if (getSupabaseConfiguration().status !== 'ready') return null;
  const { supabase } = await import('@/lib/supabase');
  return supabase;
}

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

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<MasterPetugas | null>(null);
  const [offlinePetugasProfile, setOfflinePetugasProfile] =
    useState<OfflinePetugasProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [profileLoadError, setProfileLoadError] = useState(false);
  const [isOfflineProfile, setIsOfflineProfile] = useState(false);
  const activeProfileIdRef = useRef<string | null>(null);
  const activeAuthUserIdRef = useRef<string | null>(null);

  const applyOfflineProfile = useCallback(async (authUserId: string): Promise<boolean> => {
    try {
      const cached = await getOfflinePetugasProfile(authUserId);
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
      setUser((previous) => previous ? { ...previous, profile: null } : null);
      setProfileLoadError(false);
      setIsOfflineProfile(true);
      return true;
    } catch (cacheError) {
      console.error('Failed to read cached Petugas profile:', cacheError);
      return false;
    }
  }, []);

  const fetchProfile = useCallback(async (email: string, authUserId: string) => {
    try {
      const client = await getSupabaseClient();
      if (!client) {
        setProfile(null);
        setOfflinePetugasProfile(null);
        setIsOfflineProfile(false);
        setProfileLoadError(true);
        return;
      }

      const { data, error } = await client
        .from('master_petugas')
        .select('*, role:roles(*)')
        .eq('email', email)
        .single();

      if (!error && data) {
        const previousProfileId = activeProfileIdRef.current;
        if (previousProfileId && previousProfileId !== data.id) {
          void clearUserTaskCache(previousProfileId).catch((cacheError: unknown) => {
            console.error('Failed to clear previous user task cache:', cacheError);
          });
        }
        activeProfileIdRef.current = data.id;
        setProfile(data as MasterPetugas);
        setOfflinePetugasProfile(null);
        setUser(prev => prev ? { ...prev, profile: data as MasterPetugas } : null);
        setProfileLoadError(false);
        setIsOfflineProfile(false);
        void saveOfflinePetugasProfile(authUserId, data as MasterPetugas).catch(
          (cacheError: unknown) => {
            console.error('Failed to save cached Petugas profile:', cacheError);
          }
        );
      } else if (error) {
        console.error('Error fetching profile:', error);
        if (isLikelyNetworkError(error) && await applyOfflineProfile(authUserId)) {
          return;
        }
        setProfile(null);
        setOfflinePetugasProfile(null);
        setIsOfflineProfile(false);
        setProfileLoadError(error.code !== 'PGRST116');
      }
    } catch (err) {
      console.error('Error fetching profile:', err);
      if (isLikelyNetworkError(err) && await applyOfflineProfile(authUserId)) {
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
    let authSubscription: { unsubscribe: () => void } | null = null;

    const initializeAuth = async () => {
      try {
        const client = await getSupabaseClient();
        if (!client || disposed) return;

        const { data: { subscription } } = client.auth.onAuthStateChange(
          async (event, session) => {
            if (event === 'SIGNED_IN' && session?.user) {
              const previousAuthUserId = activeAuthUserIdRef.current;
              if (previousAuthUserId && previousAuthUserId !== session.user.id) {
                const previousProfileId = activeProfileIdRef.current;
                activeProfileIdRef.current = null;
                if (previousProfileId) {
                  void clearUserTaskCache(previousProfileId).catch((cacheError: unknown) => {
                    console.error('Failed to clear previous account task cache:', cacheError);
                  });
                }
                setProfile(null);
                setOfflinePetugasProfile(null);
                setIsOfflineProfile(false);
              }
              activeAuthUserIdRef.current = session.user.id;
              const userData: User = {
                id: session.user.id,
                email: session.user.email || '',
                profile: null,
              };
              setUser(userData);
              await fetchProfile(session.user.email || '', session.user.id);
            } else if (event === 'SIGNED_OUT') {
              const previousProfileId = activeProfileIdRef.current;
              activeProfileIdRef.current = null;
              activeAuthUserIdRef.current = null;
              if (previousProfileId) {
                void clearUserTaskCache(previousProfileId).catch((cacheError: unknown) => {
                  console.error('Failed to clear signed-out user task cache:', cacheError);
                });
              }
              setUser(null);
              setProfile(null);
              setOfflinePetugasProfile(null);
              setProfileLoadError(false);
              setIsOfflineProfile(false);
            }
          }
        );
        authSubscription = subscription;

        const { data: { session } } = await client.auth.getSession();

        if (session?.user && !disposed) {
          activeAuthUserIdRef.current = session.user.id;
          const userData: User = {
            id: session.user.id,
            email: session.user.email || '',
            profile: null,
          };
          setUser(userData);
          await fetchProfile(session.user.email || '', session.user.id);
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
      authSubscription?.unsubscribe();
    };
  }, [fetchProfile]);

  async function signIn(email: string, password: string) {
    try {
      const client = await getSupabaseClient();
      if (!client) {
        return {
          error: 'Tidak dapat menjangkau server. Coba lagi beberapa saat.',
        };
      }

      const { error } = await client.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        console.error('Sign in error:', error);
        if (
          error.code === 'invalid_credentials' ||
          error.message === 'Invalid login credentials'
        ) {
          return { error: 'Email atau password salah.' };
        }
        if (isLikelyNetworkError(error)) {
          return {
            error: 'Tidak dapat menjangkau server. Coba lagi beberapa saat.',
          };
        }
        return {
          error: 'Login gagal. Periksa kembali kredensial Anda lalu coba lagi.',
        };
      }
      return { error: null };
    } catch (err) {
      console.error('Sign in error:', err);
      return { error: 'Tidak dapat menjangkau server. Coba lagi beberapa saat.' };
    }
  }

  async function signOut() {
    const previousProfileId = activeProfileIdRef.current;
    try {
      const client = await getSupabaseClient();
      await client?.auth.signOut();
    } catch (err) {
      console.error('Sign out error:', err);
    } finally {
      if (previousProfileId) {
        try {
          await clearUserTaskCache(previousProfileId);
        } catch (cacheError) {
          console.error('Failed to clear user task cache during sign out:', cacheError);
        }
      }
      activeProfileIdRef.current = null;
      activeAuthUserIdRef.current = null;
      setUser(null);
      setProfile(null);
      setOfflinePetugasProfile(null);
      setProfileLoadError(false);
      setIsOfflineProfile(false);
    }
  }

  async function refreshProfile() {
    if (user?.email && user.id) {
      await fetchProfile(user.email, user.id);
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        isLoading,
        taskProfile: profile ?? offlinePetugasProfile,
        isAuthenticated: !!user && (!!profile || !!offlinePetugasProfile),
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
