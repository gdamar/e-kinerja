import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Eye,
  FileText,
  Plus,
  Settings,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { RoleGate } from '@/components/shared/RoleGate';
import { Skeleton } from '@/components/ui/skeleton';
import {
  useApproveLaporan,
  useLaporanList,
} from '@/hooks/useLaporan';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/hooks/useToast';
import { ROLE_CODES, ROUTES } from '@/lib/constants';
import type { JenisLaporan, StatusLaporan } from '@/types';

export default function LaporanPage() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { toast } = useToast();
  const [jenisFilter, setJenisFilter] = useState<JenisLaporan | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<StatusLaporan | 'all'>('all');

  const { data: laporanList, isLoading } = useLaporanList({
    jenis: jenisFilter,
    status: statusFilter,
  });
  const approveLaporan = useApproveLaporan();

  const handleApprove = async (laporanId: string) => {
    if (!profile?.id) return;
    try {
      await approveLaporan.mutateAsync({
        laporanId,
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Laporan Kinerja</h1>
          <p className="text-sm text-muted-foreground">
            Kelola laporan harian dan 3 bulanan PPSU tingkat kelurahan.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <RoleGate roles={[ROLE_CODES.OPERATOR, ROLE_CODES.KEPALA_SESI]}>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate(`${ROUTES.LAPORAN}/konfigurasi`)}
            >
              <Settings className="mr-2 h-4 w-4" />
              Konfigurasi Template
            </Button>
          </RoleGate>

          <RoleGate roles={[ROLE_CODES.OPERATOR]}>
            <Popover>
              <PopoverTrigger asChild>
                <Button size="sm">
                  <Plus className="mr-2 h-4 w-4" />
                  Buat Laporan
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-48 p-2">
                <div className="grid gap-1">
                  <Button
                    variant="ghost"
                    className="justify-start"
                    onClick={() =>
                      navigate(`${ROUTES.LAPORAN}/baru?jenis=harian`)
                    }
                  >
                    Harian
                  </Button>
                  <Button
                    variant="ghost"
                    className="justify-start"
                    onClick={() =>
                      navigate(`${ROUTES.LAPORAN}/baru?jenis=trimester`)
                    }
                  >
                    3 Bulanan
                  </Button>
                </div>
              </PopoverContent>
            </Popover>
          </RoleGate>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="text-base">Daftar Laporan</CardTitle>
            <div className="flex flex-wrap gap-2">
              <Select
                value={jenisFilter}
                onValueChange={(v) => setJenisFilter(v as JenisLaporan | 'all')}
              >
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="Semua Jenis" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Jenis</SelectItem>
                  <SelectItem value="harian">Harian</SelectItem>
                  <SelectItem value="trimester">3 Bulanan</SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={statusFilter}
                onValueChange={(v) => setStatusFilter(v as StatusLaporan | 'all')}
              >
                <SelectTrigger className="w-[160px]">
                  <SelectValue placeholder="Semua Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Status</SelectItem>
                  <SelectItem value="menunggu">Menunggu</SelectItem>
                  <SelectItem value="disetujui">Disetujui</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          ) : !laporanList || laporanList.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center text-muted-foreground">
              <FileText className="mb-2 h-10 w-10 opacity-40" />
              <p className="text-sm">Belum ada laporan yang sesuai filter.</p>
            </div>
          ) : (
            <TooltipProvider>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th className="py-2.5 pr-4 font-medium">Jenis</th>
                      <th className="py-2.5 pr-4 font-medium">Tanggal / Periode</th>
                      <th className="py-2.5 pr-4 font-medium">Operator</th>
                      <th className="py-2.5 pr-4 text-center font-medium">Item</th>
                      <th className="py-2.5 pr-4 text-center font-medium">Status</th>
                      <th className="py-2.5 text-center font-medium">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {laporanList.map((item) => {
                      const itemCount = item.laporan_item?.[0]?.count ?? 0;
                      return (
                        <tr key={item.id} className="hover:bg-muted/40">
                          <td className="py-3 pr-4 font-medium capitalize">
                            {item.jenis_laporan === 'trimester'
                              ? '3 Bulanan'
                              : 'Harian'}
                          </td>
                          <td className="py-3 pr-4">
                            {item.tanggal_laporan}
                            {item.periode_akhir ? ` s/d ${item.periode_akhir}` : ''}
                          </td>
                          <td className="py-3 pr-4">
                            {item.operator?.nama_phl || '-'}
                          </td>
                          <td className="py-3 pr-4 text-center">{itemCount}</td>
                          <td className="py-3 pr-4 text-center">
                            <Badge
                              variant={
                                item.status === 'disetujui'
                                  ? 'success'
                                  : 'warning'
                              }
                            >
                              {item.status === 'disetujui'
                                ? 'Disetujui'
                                : 'Menunggu'}
                            </Badge>
                          </td>
                          <td className="py-3">
                            <div className="flex items-center justify-center gap-1">
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 p-0"
                                    aria-label="Lihat Detail Laporan"
                                    onClick={() =>
                                      navigate(`${ROUTES.LAPORAN}/${item.id}`)
                                    }
                                  >
                                    <Eye className="h-4 w-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Lihat Detail & PDF</TooltipContent>
                              </Tooltip>

                              {item.status === 'menunggu' && (
                                <RoleGate roles={[ROLE_CODES.KEPALA_SESI]}>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 p-0 text-emerald-600 hover:text-emerald-700"
                                        aria-label="Setujui Laporan"
                                        disabled={approveLaporan.isPending}
                                        onClick={() => handleApprove(item.id)}
                                      >
                                        <CheckCircle2 className="h-4 w-4" />
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>Setujui Laporan</TooltipContent>
                                  </Tooltip>
                                </RoleGate>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </TooltipProvider>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
