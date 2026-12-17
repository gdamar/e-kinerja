import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, CheckCircle2, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Toaster, useToast } from '@/hooks/useToast';
import { supabase } from '@/lib/supabase';
import { ROUTES } from '@/lib/constants';

const forgotPasswordSchema = z.object({
  email: z.string().email('Email tidak valid'),
});

type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>;

export default function ForgotPasswordPage() {
  const location = useLocation();
  const { toast } = useToast();
  const [isSubmitted, setIsSubmitted] = useState(false);

  const prefilledEmail =
    typeof (location.state as { email?: unknown } | null)?.email === 'string'
      ? (location.state as { email: string }).email
      : '';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: prefilledEmail,
    },
  });

  const onSubmit = async (data: ForgotPasswordFormData) => {
    try {
      const redirectTo = `${window.location.origin}${ROUTES.RESET_PASSWORD}`;
      const { error } = await supabase.auth.resetPasswordForEmail(data.email.trim(), {
        redirectTo,
      });

      if (error) {
        toast({
          title: 'Gagal mengirim permintaan',
          description: 'Tidak dapat memproses permintaan saat ini. Silakan coba lagi.',
          variant: 'destructive',
        });
        return;
      }

      setIsSubmitted(true);
      toast({
        title: 'Permintaan terkirim',
        description: 'Jika email terdaftar, link pemulihan akan dikirim.',
      });
    } catch {
      toast({
        title: 'Gagal mengirim permintaan',
        description: 'Terjadi kesalahan jaringan atau server. Silakan coba lagi.',
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/10 via-background to-accent/10 p-4">
      <Card className="w-full max-w-md shadow-xl">
        <CardHeader className="text-center space-y-2">
          <CardTitle className="text-2xl font-bold">Lupa Password</CardTitle>
          <CardDescription>
            Masukkan email akun Anda untuk menerima link pemulihan password.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {isSubmitted ? (
            <div className="space-y-4 text-center py-2">
              <div className="mx-auto w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <p className="text-sm text-foreground">
                Jika email terdaftar, link pemulihan akan dikirim. Silakan periksa kotak masuk atau folder spam Anda.
              </p>
              <Button asChild className="w-full" size="lg">
                <Link to={ROUTES.LOGIN}>Kembali ke Login</Link>
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-2">
                <label htmlFor="email" className="text-sm font-medium">
                  Email
                </label>
                <Input
                  id="email"
                  type="email"
                  placeholder="nama@email.com"
                  icon={<Mail className="h-4 w-4" />}
                  error={errors.email?.message}
                  {...register('email')}
                />
              </div>

              <Button type="submit" className="w-full" size="lg" isLoading={isSubmitting}>
                Kirim Link Pemulihan
              </Button>

              <div className="text-center">
                <Link
                  to={ROUTES.LOGIN}
                  className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary transition-colors"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Kembali ke Login
                </Link>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
      <Toaster />
    </div>
  );
}
