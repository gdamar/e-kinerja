import { lazy, Suspense, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, MapPin, Camera, FileText, CalendarClock, Pencil, Trash2, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { TahapanProgress } from '@/components/features/tugas/TahapanProgress';
import { useTugasDetail } from '@/hooks/useTugasDetail';
import { useDeleteTugas } from '@/hooks/useTugasMutation';
import { RoleGate } from '@/components/shared/RoleGate';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { OfflineTaskPhoto } from '@/components/features/tugas/OfflineTaskPhoto';
import { ROUTES, ROLE_CODES, MAX_RADIUS_TUGAS_METER } from '@/lib/constants';
import { formatDate, formatDateTime, statusToVariant, isTaskForToday, calculateDistance } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { useToast } from '@/hooks/useToast';
import { OfflineStatusNotice } from '@/components/shared/OfflineStatusNotice';
import { OfflineTaskDataUnavailableError } from '@/lib/offline-task-cache';
import type { TahapanTugas } from '@/types';

const TugasLogForm = lazy(() =>
  import('@/components/features/tugas/TugasLogForm').then((module) => ({
    default: module.TugasLogForm,
  }))
);

export default function TugasDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const { taskProfile: profile } = useAuth();
  const isOnline = useOnlineStatus();
  const { toast } = useToast();
  const deleteTugas = useDeleteTugas();

  const {
    data: tugasResult,
    isLoading,
    error,
  } = useTugasDetail(id!);
  const tugas = tugasResult?.task;
  const isOffline = !isOnline || tugasResult?.source === 'cache';

  // Only petugas can submit Laporan Tahapan
  const isPetugas =
    profile?.role?.role_code === ROLE_CODES.PETUGAS ||
    profile?.role?.nama_role?.toLowerCase() === ROLE_CODES.PETUGAS;

  if (isLoading) {
    return (
      <div className="p-4 md:p-6 space-y-4">
        <Skeleton className="h-10 w-20" />
        <Skeleton className="h-48 rounded-lg" />
        <Skeleton className="h-32 rounded-lg" />
      </div>
    );
  }

  if (error || !tugas) {
    return (
      <div className="p-4 md:p-6">
        <Button variant="ghost" onClick={() => navigate(ROUTES.TUGAS)}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Kembali
        </Button>
        <Card className="mt-4">
          <CardContent className="p-6 text-center">
            <p className="text-foreground">
              {error instanceof OfflineTaskDataUnavailableError
                ? 'Detail tugas ini belum tersimpan untuk akses offline. Buka detailnya saat online terlebih dahulu.'
                : 'Gagal memuat detail tugas. Periksa koneksi atau layanan backend, lalu coba lagi.'}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Find assignment and logs for the currently logged-in user if petugas
  const myAssignment = isPetugas ? tugas.allPetugas?.find(p => p.id === profile?.id) : null;
  const myStatus = myAssignment?.status_tugas || tugas.status_tugas;

  // Filter logs relevant for progress:
  // For petugas: their own logs
  // For staff: all logs
  const relevantLogs = isPetugas && profile
    ? (tugas.logs?.filter((l) => !l.id_petugas || l.id_petugas === profile.id) || [])
    : (tugas.logs || []);

  // Determine next stage and if can report
  const completedStages = relevantLogs.map((l) => l.tahapan);
  const nextStage: TahapanTugas | null =
    !completedStages.includes('Sebelum pengerjaan')
      ? 'Sebelum pengerjaan'
      : !completedStages.includes('Dalam pengerjaan')
      ? 'Dalam pengerjaan'
      : !completedStages.includes('Setelah pengerjaan')
      ? 'Setelah pengerjaan'
      : null;

  const isToday = isTaskForToday(tugas.tanggal_tugas);
  const canReport = nextStage && myStatus !== 'Selesai' && isToday && isOnline;

  return (
    <div className="space-y-6">
      {/* Back & Action Buttons */}
      <div className="flex items-center justify-between gap-2">
        <Button variant="ghost" onClick={() => navigate(ROUTES.TUGAS)}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Kembali
        </Button>

        <RoleGate roles={[ROLE_CODES.KEPALA_SESI]}>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={isOffline}
              onClick={() => navigate(ROUTES.TUGAS_EDIT.replace(':id', tugas.id))}
            >
              <Pencil className="h-4 w-4 mr-2" />
              Edit
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="text-status-error border-status-error/30 hover:bg-status-error/10 hover:text-status-error"
              disabled={isOffline}
              onClick={() => setDeleteDialogOpen(true)}
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Hapus Tugas
            </Button>
          </div>
        </RoleGate>
      </div>

      {isOffline && <OfflineStatusNotice />}

      {/* Task Info */}
      <Card>
        <CardContent className="p-4 space-y-4">
          <div>
            <h1 className="text-xl font-semibold">{tugas.judul_tugas}</h1>
            <div className="flex items-center gap-2 mt-2 text-sm text-foreground">
              <MapPin className="h-4 w-4" />
              <span>{tugas.alamat}</span>
            </div>
          </div>

          <Separator />

          <div className="space-y-3 text-sm">
            <div className="flex flex-wrap items-center gap-4">
              <div>
                <span className="text-foreground">Tanggal: </span>
                <span className="font-medium">{formatDate(tugas.tanggal_tugas)}</span>
              </div>
              <div>
                <span className="text-foreground">Status Keseluruhan: </span>
                <Badge variant={statusToVariant(tugas.status_tugas)}>{tugas.status_tugas}</Badge>
              </div>
            </div>

            {/* Tim Petugas & Individual Status */}
            <div>
              <p className="text-foreground mb-1">Anggota Tim Petugas:</p>
              <div className="flex flex-wrap gap-2">
                {tugas.allPetugas && tugas.allPetugas.length > 0 ? (
                  tugas.allPetugas.map((petugas) => (
                    <div
                      key={petugas.id}
                      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-md border text-xs ${
                        profile?.id === petugas.id ? 'bg-primary/5 border-primary/30 font-semibold' : 'bg-muted/30'
                      }`}
                    >
                      <span>
                        {petugas.nama_phl} {profile?.id === petugas.id ? '(Anda)' : ''}
                      </span>
                    </div>
                  ))
                ) : (
                  <span className="text-foreground">-</span>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Progress */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">
              {isPetugas ? 'Progres Tahapan Anda' : 'Progres Tahapan'}
            </CardTitle>
            {isPetugas && (
              <Badge variant={statusToVariant(myStatus)}>{myStatus}</Badge>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <TahapanProgress completedTahapan={completedStages} />
        </CardContent>
      </Card>

      {/* Report Button - Only for Petugas on Today's Task */}
      {isPetugas && myStatus !== 'Selesai' && (
        <>
          {canReport ? (
            <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
              <DialogTrigger asChild>
                <Button className="w-full" size="lg">
                  <Camera className="h-4 w-4 mr-2" />
                  Laporkan {nextStage}
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Submit progress {nextStage.toLowerCase()}</DialogTitle>
                </DialogHeader>
                <Suspense
                  fallback={
                    <div className="p-4 text-sm text-muted-foreground">
                      Memuat formulir laporan...
                    </div>
                  }
                >
                  <TugasLogForm
                    tugasId={tugas.id}
                    petugasId={profile?.id}
                    tahap={nextStage!}
                    tanggalTugas={tugas.tanggal_tugas}
                    targetLocation={
                      tugas.latitude && tugas.longitude
                        ? { latitude: tugas.latitude, longitude: tugas.longitude }
                        : null
                    }
                    onSuccess={() => setIsFormOpen(false)}
                  />
                </Suspense>
              </DialogContent>
            </Dialog>
          ) : !isToday ? (
            <Card className="border-amber-200 bg-amber-50 dark:border-amber-900/50 dark:bg-amber-950/20">
              <CardContent className="p-4 flex items-center gap-3 text-amber-800 dark:text-amber-200">
                <CalendarClock className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
                <div className="text-xs sm:text-sm">
                  <p className="font-semibold">Laporan Belum / Tidak Tersedia</p>
                  <p className="mt-0.5 opacity-90">
                    Pembuatan laporan hanya dapat dilakukan pada tanggal pelaksanaan tugas (
                    {formatDate(tugas.tanggal_tugas)}).
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : !isOnline ? (
            <Card className="border-amber-200 bg-amber-50 dark:border-amber-900/50 dark:bg-amber-950/20">
              <CardContent className="p-4 text-sm text-amber-900 dark:text-amber-200">
                Koneksi internet diperlukan untuk mengirim laporan tahapan.
              </CardContent>
            </Card>
          ) : null}
        </>
      )}

      {/* Log Entries */}
      <div>
        <h2 className="text-lg font-semibold mb-3">Riwayat Progres Pengerjaan</h2>

        {!tugas.logs?.length ? (
          <Card>
            <CardContent className="p-6 text-center text-muted-foreground">
              <FileText className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p>Belum ada laporan</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {tugas.logs.map((log) => (
              <Card key={log.id}>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-base">{log.tahapan}</CardTitle>
                      {log.petugas && (
                        <p className="text-xs text-foreground mt-0.5">
                          Oleh: {log.petugas.nama_phl} {profile?.id === log.petugas.id ? '(Anda)' : ''}
                        </p>
                      )}
                    </div>
                    <Badge variant="success">{log.tahapan}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {log.deskripsi && (
                    <div className="flex gap-2">
                      <FileText className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                      <p className="text-sm">{log.deskripsi}</p>
                    </div>
                  )}

                  {/* Photos */}
                  {log.url_foto && (log.url_foto as unknown as string[]).length > 0 && (
                    <div className="flex gap-2 overflow-x-auto pb-1">
                      {(log.url_foto as unknown as string[]).map((url: string, idx: number) => (
                        isPetugas && profile ? (
                          <OfflineTaskPhoto
                            key={url}
                            userId={profile.id}
                            url={url}
                            alt={`Foto ${idx + 1}`}
                            className="h-20 w-20 object-cover rounded-md shrink-0"
                          />
                        ) : (
                          <img
                            key={url}
                            src={url}
                            alt={`Foto ${idx + 1}`}
                            className="h-20 w-20 object-cover rounded-md shrink-0"
                            loading="lazy"
                            decoding="async"
                          />
                        )
                      ))}
                    </div>
                  )}

                  {/* Location */}
                  <div className="flex flex-wrap items-center gap-4 text-xs text-foreground">
                    <span className="flex items-center gap-1 flex-wrap">
                      <MapPin className="h-3 w-3 shrink-0" />
                      {tugas.latitude != null && tugas.longitude != null ? (
                        (() => {
                          const distanceMeter = calculateDistance(
                            tugas.latitude,
                            tugas.longitude,
                            log.latitude,
                            log.longitude
                          );
                          const distanceLabel =
                            distanceMeter >= 1000
                              ? `${(distanceMeter / 1000).toFixed(1)}km`
                              : `${Math.round(distanceMeter)}m`;
                          const isOutOfRadius = distanceMeter > MAX_RADIUS_TUGAS_METER;

                          return (
                            <>
                              <span>{distanceLabel}</span>
                              {isOutOfRadius && (
                                <span className="inline-flex items-center gap-1 text-status-warning">
                                  (<AlertTriangle className="h-3 w-3 shrink-0" /> Lokasi berada diluar radius pengerjaan tugas)
                                </span>
                              )}
                            </>
                          );
                        })()
                      ) : (
                        <span>
                          {log.latitude.toFixed(6)}, {log.longitude.toFixed(6)}
                        </span>
                      )}
                    </span>
                    <span>{formatDateTime(log.created_at)}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Hapus Tugas</DialogTitle>
            <DialogDescription>
              Apakah Anda yakin ingin menghapus tugas &quot;{tugas.judul_tugas}&quot;?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              Batal
            </Button>
            <Button
              variant="destructive"
              isLoading={deleteTugas.isPending}
              onClick={() => {
                deleteTugas.mutate(tugas.id, {
                  onSuccess: () => {
                    toast({
                      title: 'Berhasil',
                      description: 'Tugas berhasil dihapus.',
                    });
                    setDeleteDialogOpen(false);
                    navigate(ROUTES.TUGAS);
                  },
                  onError: () => {
                    toast({
                      title: 'Gagal',
                      description: 'Gagal menghapus tugas.',
                      variant: 'destructive',
                    });
                  },
                });
              }}
            >
              Hapus
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
