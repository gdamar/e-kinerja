import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { KeyRound, Loader2, LogOut } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { PageHeader } from '@/components/shared/PageHeader';
import { Separator } from '@/components/ui/separator';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/hooks/useToast';
import { supabase } from '@/lib/supabase';
import { getInitials } from '@/lib/utils';

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Password saat ini wajib diisi'),
    newPassword: z.string().min(6, 'Password baru minimal 6 karakter'),
    confirmPassword: z.string().min(1, 'Konfirmasi password baru wajib diisi'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Konfirmasi password baru tidak cocok',
    path: ['confirmPassword'],
  });

type ChangePasswordFormData = z.infer<typeof changePasswordSchema>;

export default function ProfilePage() {
  const { user, profile, signOut } = useAuth();
  const { toast } = useToast();
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordFormData>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  const onSubmitPassword = async (data: ChangePasswordFormData) => {
    const email = user?.email || profile?.email;
    if (!email) {
      toast({
        title: 'Gagal',
        description: 'Email akun tidak ditemukan. Silakan login ulang.',
        variant: 'destructive',
      });
      return;
    }

    setIsUpdatingPassword(true);
    try {
      const { error: verifyError } = await supabase.auth.signInWithPassword({
        email,
        password: data.currentPassword,
      });

      if (verifyError) {
        toast({
          title: 'Verifikasi gagal',
          description: 'Password saat ini tidak sesuai.',
          variant: 'destructive',
        });
        return;
      }

      const { error: updateError } = await supabase.auth.updateUser({
        password: data.newPassword,
      });

      if (updateError) {
        toast({
          title: 'Gagal mengganti password',
          description: updateError.message || 'Terjadi kesalahan saat memperbarui password.',
          variant: 'destructive',
        });
        return;
      }

      reset();
      toast({
        title: 'Password diperbarui',
        description: 'Password akun Anda berhasil diubah.',
      });
    } catch {
      toast({
        title: 'Gagal mengganti password',
        description: 'Terjadi kesalahan jaringan atau server. Silakan coba lagi.',
        variant: 'destructive',
      });
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profil"
        description="Informasi akun Anda"
      />

      <Card>
        <CardHeader className="text-center pb-2">
          <div className="flex justify-center mb-4">
            <Avatar size="xl">
              <AvatarFallback className="text-xl">
                {getInitials(profile?.nama_phl || 'U')}
              </AvatarFallback>
            </Avatar>
          </div>
          <CardTitle>{profile?.nama_phl || 'User'}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Separator />

          <div className="space-y-3">
            <div>
              <p className="text-sm text-foreground">Email</p>
              <p className="font-medium">{profile?.email}</p>
            </div>

            <div>
              <p className="text-sm text-foreground">Role</p>
              <p className="font-medium">{profile?.role?.nama_role || '-'}</p>
            </div>

            <div>
              <p className="text-sm text-foreground">NIK</p>
              <p className="font-medium">{profile?.nik || '-'}</p>
            </div>

            <div>
              <p className="text-sm text-foreground">No. Telepon</p>
              <p className="font-medium">{profile?.no_telp || '-'}</p>
            </div>

            <div>
              <p className="text-sm text-foreground">Alamat</p>
              <p className="font-medium">{profile?.alamat || '-'}</p>
            </div>
          </div>

          <Separator />

          <Button
            variant="destructive"
            className="w-full"
            onClick={signOut}
          >
            <LogOut className="h-4 w-4 mr-2" />
            Keluar
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <KeyRound className="h-5 w-5" />
            Ganti Password
          </CardTitle>
          <CardDescription>
            Perbarui password akun Anda secara berkala untuk menjaga keamanan.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmitPassword)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="currentPassword">Password Saat Ini</Label>
              <Input
                id="currentPassword"
                type="password"
                autoComplete="current-password"
                placeholder="Masukkan password saat ini"
                disabled={isUpdatingPassword}
                {...register('currentPassword')}
              />
              {errors.currentPassword && (
                <p className="text-sm text-destructive">{errors.currentPassword.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="newPassword">Password Baru</Label>
              <Input
                id="newPassword"
                type="password"
                autoComplete="new-password"
                placeholder="Minimal 6 karakter"
                disabled={isUpdatingPassword}
                {...register('newPassword')}
              />
              {errors.newPassword && (
                <p className="text-sm text-destructive">{errors.newPassword.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Konfirmasi Password Baru</Label>
              <Input
                id="confirmPassword"
                type="password"
                autoComplete="new-password"
                placeholder="Ulangi password baru"
                disabled={isUpdatingPassword}
                {...register('confirmPassword')}
              />
              {errors.confirmPassword && (
                <p className="text-sm text-destructive">{errors.confirmPassword.message}</p>
              )}
            </div>

            <Button type="submit" className="w-full sm:w-auto" disabled={isUpdatingPassword}>
              {isUpdatingPassword && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Simpan Password
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
