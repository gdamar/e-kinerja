import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertTriangle, CheckCircle2, Eye, EyeOff, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/shared/LoadingSpinner';
import { Toaster, useToast } from '@/hooks/useToast';
import { supabase } from '@/lib/supabase';
import { ROUTES } from '@/lib/constants';

const resetPasswordSchema = z
  .object({
    newPassword: z.string().min(6, 'Password baru minimal 6 karakter'),
    confirmPassword: z.string().min(1, 'Konfirmasi password baru wajib diisi'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Konfirmasi password baru tidak cocok',
    path: ['confirmPassword'],
  });

type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>;

type RecoveryState = 'checking' | 'ready' | 'invalid' | 'success';

function hasRecoveryUrlError(): boolean {
  const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  const searchParams = new URLSearchParams(window.location.search);
  return Boolean(
    hashParams.get('error') ||
      hashParams.get('error_code') ||
      searchParams.get('error') ||
      searchParams.get('error_code')
  );
}

export default function ResetPasswordPage() {
  const { toast } = useToast();
  const [recoveryState, setRecoveryState] = useState<RecoveryState>(() =>
    hasRecoveryUrlError() ? 'invalid' : 'checking'
  );
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormData>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      newPassword: '',
      confirmPassword: '',
    },
  });

  useEffect(() => {
    if (recoveryState === 'invalid') return;
    let isMounted = true;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!isMounted) return;
      if (event === 'PASSWORD_RECOVERY' || (event === 'SIGNED_IN' && session)) {
        setRecoveryState('ready');
      }
    });

    supabase.auth
      .getSession()
      .then(({ data: { session }, error }) => {
        if (!isMounted) return;
        if (error) {
          setRecoveryState('invalid');
          return;
        }
        if (session) {
          setRecoveryState('ready');
        } else {
          setRecoveryState('invalid');
        }
      })
      .catch(() => {
        if (isMounted) setRecoveryState('invalid');
      });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [recoveryState]);

  const onSubmit = async (data: ResetPasswordFormData) => {
    try {
      const { error } = await supabase.auth.updateUser({
        password: data.newPassword,
      });

      if (error) {
        toast({
          title: 'Gagal memperbarui password',
          description: error.message || 'Terjadi kesalahan saat menetapkan password baru.',
          variant: 'destructive',
        });
        return;
      }

      setRecoveryState('success');
      toast({
        title: 'Password berhasil diubah',
        description: 'Silakan login menggunakan password baru Anda.',
      });
    } catch {
      toast({
        title: 'Gagal memperbarui password',
        description: 'Terjadi kesalahan jaringan atau server. Silakan coba lagi.',
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/10 via-background to-accent/10 p-4">
      <Card className="w-full max-w-md shadow-xl">
        <CardHeader className="text-center space-y-2">
          <CardTitle className="text-2xl font-bold">Atur Password Baru</CardTitle>
          <CardDescription>
            {recoveryState === 'ready'
              ? 'Masukkan password baru untuk akun Anda.'
              : 'Pemulihan akun E-Kinerja'}
          </CardDescription>
        </CardHeader>

        <CardContent>
          {recoveryState === 'checking' && (
            <div className="flex flex-col items-center justify-center py-8 space-y-3">
              <LoadingSpinner size="lg" />
              <p className="text-sm text-muted-foreground">Memvalidasi link pemulihan...</p>
            </div>
          )}

          {recoveryState === 'invalid' && (
            <div className="space-y-4 text-center py-2">
              <div className="mx-auto w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center text-destructive">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <p className="font-medium text-foreground">Link pemulihan tidak valid atau kedaluwarsa</p>
                <p className="text-sm text-muted-foreground">
                  Silakan minta link pemulihan password baru melalui halaman Lupa Password.
                </p>
              </div>
              <div className="space-y-2">
                <Button asChild className="w-full" size="lg">
                  <Link to={ROUTES.FORGOT_PASSWORD}>Minta Link Baru</Link>
                </Button>
                <Button asChild variant="outline" className="w-full">
                  <Link to={ROUTES.LOGIN}>Kembali ke Login</Link>
                </Button>
              </div>
            </div>
          )}

          {recoveryState === 'success' && (
            <div className="space-y-4 text-center py-2">
              <div className="mx-auto w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <p className="font-medium text-foreground">Password berhasil diperbarui</p>
                <p className="text-sm text-muted-foreground">
                  Anda sekarang dapat masuk menggunakan password baru Anda.
                </p>
              </div>
              <Button asChild className="w-full" size="lg">
                <Link to={ROUTES.LOGIN}>Ke Halaman Login</Link>
              </Button>
            </div>
          )}

          {recoveryState === 'ready' && (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-2">
                <label htmlFor="newPassword" className="text-sm font-medium">
                  Password Baru
                </label>
                <div className="relative">
                  <Input
                    id="newPassword"
                    type={showNewPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Minimal 6 karakter"
                    icon={<Lock className="h-4 w-4" />}
                    error={errors.newPassword?.message}
                    {...register('newPassword')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-foreground hover:text-foreground"
                    aria-label={showNewPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                  >
                    {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <label htmlFor="confirmPassword" className="text-sm font-medium">
                  Konfirmasi Password Baru
                </label>
                <div className="relative">
                  <Input
                    id="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Ulangi password baru"
                    icon={<Lock className="h-4 w-4" />}
                    error={errors.confirmPassword?.message}
                    {...register('confirmPassword')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-foreground hover:text-foreground"
                    aria-label={showConfirmPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                  >
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <Button type="submit" className="w-full" size="lg" isLoading={isSubmitting}>
                Simpan Password Baru
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
      <Toaster />
    </div>
  );
}
