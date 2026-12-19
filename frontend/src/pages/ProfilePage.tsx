import { LogOut } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { PageHeader } from '@/components/shared/PageHeader';
import { Separator } from '@/components/ui/separator';
import { useAuth } from '@/context/AuthContext';
import { getInitials } from '@/lib/utils';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

export default function ProfilePage() {
  const { profile, signOut } = useAuth();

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

          <Dialog>
            <DialogTrigger asChild>
              <Button variant="destructive" className="w-full">
                <LogOut className="h-4 w-4 mr-2" />
                Keluar
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Keluar dari akun?</DialogTitle>
                <DialogDescription>
                  Anda perlu masuk kembali untuk menggunakan aplikasi.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="outline" type="button">Batal</Button>
                </DialogClose>
                <Button variant="destructive" type="button" onClick={signOut}>
                  Keluar
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </CardContent>
      </Card>
    </div>
  );
}
