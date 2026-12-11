import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Eye, Pencil } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { RoleGate } from '@/components/shared/RoleGate';
import { useLaporanPdfPreview } from '@/hooks/useLaporanPdfPreview';
import {
  useApproveLaporan,
  useLaporanDetail,
  useLaporanTemplateConfig,
} from '@/hooks/useLaporan';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/hooks/useToast';
import { normalizeFotoUrls } from '@/lib/templates/laporan/TemplateLaporan';
import { ROLE_CODES, ROUTES } from '@/lib/constants';
import { formatDate } from '@/lib/utils';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

export default function LaporanDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { toast } = useToast();
  const { isGenerating: isPreviewGenerating, previewPdf } = useLaporanPdfPreview();

  const { data: laporan, isLoading } = useLaporanDetail(id ?? '');
  const { data: templateConfig } = useLaporanTemplateConfig();
  const approveLaporan = useApproveLaporan();

  const handleApprove = async () => {
    if (!id || !profile?.id) return;
    try {
      await approveLaporan.mutateAsync({
        laporanId: id,
        kepalaSeksiId: profile.id,
      });
      toast({
        title: 'Laporan disetujui',
        description:
          'Nama, NIP, dan tanda tangan Anda otomatis ditambahkan sebagai Koordinator Lapangan.',
      });
    } catch (err) {
      console.error('Failed to approve laporan:', err);
      toast({
        title: 'Gagal menyetujui',
        description: 'Terjadi kesalahan saat menyetujui laporan.',
        variant: 'destructive',
      });
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-32" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (!laporan) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" onClick={() => navigate(ROUTES.LAPORAN)}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Kembali
        </Button>
        <Card>
          <CardContent className="p-6 text-center text-muted-foreground">
            Laporan tidak ditemukan.
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate(ROUTES.LAPORAN)}
          >
            <ArrowLeft className="mr-1 h-4 w-4" />
            Kembali
          </Button>
          <h1 className="text-xl font-semibold capitalize">
            Detail Laporan{' '}
            {laporan.jenis_laporan === 'trimester' ? '3 Bulanan' : 'Harian'}
          </h1>
          <Badge
            variant={laporan.status === 'disetujui' ? 'success' : 'warning'}
          >
            {laporan.status === 'disetujui' ? 'Disetujui' : 'Menunggu'}
          </Badge>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            isLoading={isPreviewGenerating}
            onClick={() =>
              previewPdf({
                laporan,
                templateConfig,
                fileName: `laporan-${laporan.jenis_laporan}-${laporan.tanggal_laporan}.pdf`,
              })
            }
          >
            <Eye className="mr-2 h-4 w-4" />
            Preview & Ekspor PDF
          </Button>

          {laporan.status === 'menunggu' && (
            <RoleGate roles={[ROLE_CODES.OPERATOR]}>
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  navigate(`${ROUTES.LAPORAN}/edit/${laporan.id}`)
                }
              >
                <Pencil className="mr-2 h-4 w-4" />
                Edit Laporan
              </Button>
            </RoleGate>
          )}

          {laporan.status === 'menunggu' && (
            <RoleGate roles={[ROLE_CODES.KEPALA_SESI]}>
              <Button
                type="button"
                onClick={handleApprove}
                isLoading={approveLaporan.isPending}
              >
                <CheckCircle2 className="mr-2 h-4 w-4" />
                Setujui Laporan
              </Button>
            </RoleGate>
          )}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Informasi Laporan</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-3">
          <div>
            <span className="text-foreground">Kelurahan:</span>
            <p className="font-medium">{laporan.kelurahan}</p>
          </div>
          <div>
            <span className="text-foreground">Tanggal / Periode:</span>
            <p className="font-medium">
              {formatDate(laporan.tanggal_laporan)}
              {laporan.periode_akhir
                ? ` s/d ${formatDate(laporan.periode_akhir)}`
                : ''}
            </p>
          </div>
          <div>
            <span className="text-foreground">Ketua Kelompok (Operator):</span>
            <p className="font-medium">{laporan.operator?.nama_phl || '-'}</p>
          </div>
          {laporan.status === 'disetujui' && (
            <div>
              <span className="text-foreground">
                Koordinator Lapangan (Kepala Seksi):
              </span>
              <p className="font-medium">
                {laporan.kepala_seksi?.nama_phl || '-'}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Daftar Item Pekerjaan ({laporan.items?.length ?? 0})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table className="w-full text-sm">
              <TableHeader>
                <TableRow className="border-b text-left text-muted-foreground">
                  <TableHead className="py-2 pr-3 font-medium">No</TableHead>
                  <TableHead className="py-2 pr-3 font-medium">Penanganan</TableHead>
                  <TableHead className="py-2 pr-3 font-medium">Lokasi</TableHead>
                  <TableHead className="py-2 pr-3 font-medium">Proses Pekerjaan</TableHead>
                  <TableHead className="py-2 font-medium">Keterangan</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y">
                {(laporan.items ?? []).map((item) => {
                  const fotos = normalizeFotoUrls(item.foto_proses_url);
                  return (
                    <TableRow key={item.id}>
                      <TableCell className="py-3 pr-3 align-top">{item.nomor_urut}</TableCell>
                      <TableCell className="py-3 pr-3 align-top font-medium">
                        {item.tugas?.judul_tugas || '-'}
                      </TableCell>
                      <TableCell className="py-3 pr-3 align-top text-muted-foreground">
                        {item.tugas?.alamat || '-'}
                      </TableCell>
                      <TableCell className="py-3 pr-3 align-top">
                        {fotos.length === 0 ? (
                          <span className="text-foreground">-</span>
                        ) : (
                          <div className="flex gap-1.5">
                            {fotos.slice(0, 2).map((url, idx) => (
                              <img
                                key={idx}
                                src={url}
                                alt={`Proses ${idx + 1}`}
                                className="h-14 w-20 rounded border object-cover"
                              />
                            ))}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="py-3 align-top">
                        {item.keterangan || '-'}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

    </div>
  );
}
