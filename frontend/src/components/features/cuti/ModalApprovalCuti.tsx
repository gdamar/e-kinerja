import { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useApproveCuti } from '@/hooks/useCutiMutation';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/hooks/useToast';
import { formatDate } from '@/lib/utils';
import type { Cuti } from '@/types';

export type CutiApprovalAction = 'Disetujui' | 'Tidak Disetujui';

interface ModalApprovalCutiProps {
  cuti: Cuti | null;
  action: CutiApprovalAction | null;
  isOpen: boolean;
  onClose: () => void;
}

interface FormData {
  catatan_operator: string;
}

/**
 * Confirmation modal for approving or rejecting a leave request with operator notes.
 */
export function ModalApprovalCuti({
  cuti,
  action,
  isOpen,
  onClose,
}: ModalApprovalCutiProps) {
  const { profile } = useAuth();
  const { toast } = useToast();
  const approveMutation = useApproveCuti();

  const isReject = action === 'Tidak Disetujui';

  const schema = useMemo(
    () =>
      z.object({
        catatan_operator: isReject
          ? z.string().trim().min(1, 'Catatan operator wajib diisi saat menolak pengajuan cuti')
          : z.string(),
      }),
    [isReject]
  );

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      catatan_operator: '',
    },
  });

  useEffect(() => {
    if (isOpen) {
      reset({ catatan_operator: '' });
    }
  }, [isOpen, cuti?.id, action, reset]);

  const onSubmit = async (data: FormData) => {
    if (!cuti || !action || !profile?.id) return;

    try {
      await approveMutation.mutateAsync({
        cutiId: cuti.id,
        operatorId: profile.id,
        status: action,
        catatanOperator: data.catatan_operator,
      });

      toast({
        title: isReject ? 'Pengajuan Cuti Ditolak' : 'Pengajuan Cuti Disetujui',
        description: `Keputusan dan catatan operator untuk ${cuti.petugas?.nama_phl ?? 'petugas'} berhasil disimpan.`,
      });
      onClose();
    } catch (err: unknown) {
      toast({
        title: 'Gagal Memproses Pengajuan',
        description: (err as Error)?.message || 'Terjadi kesalahan sistem',
        variant: 'destructive',
      });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg">
            {isReject ? 'Tolak Pengajuan Cuti' : 'Setujui Pengajuan Cuti'}
          </DialogTitle>
        </DialogHeader>

        {cuti && (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="bg-muted/40 p-3 rounded-lg border space-y-1.5 text-sm">
              {cuti.petugas?.nama_phl && (
                <p className="font-medium">{cuti.petugas.nama_phl}</p>
              )}
              <p className="text-xs text-foreground">
                {cuti.jenis_cuti} &bull; {formatDate(cuti.tgl_mulai)} - {formatDate(cuti.tgl_selesai)}
              </p>
              {cuti.alasan && (
                <p className="text-xs text-foreground line-clamp-2">
                  Alasan: {cuti.alasan}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="catatan_operator">
                Catatan Operator{' '}
                {isReject ? (
                  <span className="text-destructive">*</span>
                ) : (
                  <span className="text-foreground font-normal">(Opsional)</span>
                )}
              </Label>
              <Textarea
                id="catatan_operator"
                rows={4}
                placeholder={
                  isReject
                    ? 'Jelaskan alasan penolakan pengajuan cuti...'
                    : 'Tambahkan catatan persetujuan jika diperlukan...'
                }
                {...register('catatan_operator')}
              />
              {errors.catatan_operator && (
                <p className="text-xs text-destructive">
                  {errors.catatan_operator.message}
                </p>
              )}
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                disabled={isSubmitting || approveMutation.isPending}
              >
                Batal
              </Button>
              <Button
                type="submit"
                variant={isReject ? 'destructive' : 'default'}
                disabled={isSubmitting || approveMutation.isPending}
              >
                {isSubmitting || approveMutation.isPending
                  ? 'Menyimpan...'
                  : isReject
                    ? 'Tolak Pengajuan'
                    : 'Setujui Pengajuan'}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
