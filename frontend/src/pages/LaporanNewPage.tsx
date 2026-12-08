import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Eye, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { MonthRangePicker, type MonthRange } from '@/components/shared/MonthRangePicker';
import {
  TugasLaporanItemCard,
  type SelectedTugasLaporanState,
} from '@/components/features/laporan/TugasLaporanItemCard';
import { LaporanPdfPreviewModal } from '@/components/features/laporan/LaporanPdfPreviewModal';
import {
  useCreateLaporan,
  useLaporanTemplateConfig,
  useTugasKandidatLaporan,
  type TugasKandidatItem,
} from '@/hooks/useLaporan';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/hooks/useToast';
import { getLocalDateString } from '@/lib/utils';
import {
  DEFAULT_KELURAHAN,
  KODE_PEKERJAAN_OPTIONS,
  ROUTES,
} from '@/lib/constants';
import type { JenisLaporan, KodePekerjaan, LaporanHeader } from '@/types';

export default function LaporanNewPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { toast } = useToast();

  const initialJenis =
    searchParams.get('jenis') === 'trimester' ? 'trimester' : 'harian';

  const [jenis, setJenis] = useState<JenisLaporan>(initialJenis);
  const [kode, setKode] = useState<KodePekerjaan | ''>('1');
  const [tanggal, setTanggal] = useState<string>(
    new Date().toISOString().split('T')[0]
  );

  const currentYear = new Date().getFullYear();
  const [monthRange, setMonthRange] = useState<MonthRange>(() => ({
    from: new Date(currentYear, 0, 1),
    to: new Date(currentYear, 2, 31),
  }));

  const [selectedMap, setSelectedMap] = useState<
    Record<string, SelectedTugasLaporanState>
  >({});
  const [previewOpen, setPreviewOpen] = useState(false);

  const periodeAwal = getLocalDateString(monthRange.from);
  const periodeAkhir = monthRange.to
    ? getLocalDateString(monthRange.to)
    : '';

  const { data: kandidatList, isLoading } = useTugasKandidatLaporan({
    jenis,
    kode,
    tanggal,
    periodeAwal,
    periodeAkhir,
  });

  const { data: templateConfig } = useLaporanTemplateConfig();
  const createLaporan = useCreateLaporan();

  const handleJenisChange = (next: JenisLaporan) => {
    setJenis(next);
    setSearchParams({ jenis: next });
    setSelectedMap({});
  };

  const getTugasState = (tugas: TugasKandidatItem): SelectedTugasLaporanState => {
    return (
      selectedMap[tugas.id] ?? {
        selected: false,
        selectedFotos: [],
        keterangan: '',
        idTugasLog: null,
      }
    );
  };

  const handleToggleSelect = (tugas: TugasKandidatItem, checked: boolean) => {
    if (!checked) {
      setSelectedMap((prev) => ({
        ...prev,
        [tugas.id]: {
          ...getTugasState(tugas),
          selected: false,
        },
      }));
      return;
    }

    const finishedLogs = (tugas.tugas_log ?? []).filter(
      (l) => l.tahapan === 'Setelah pengerjaan'
    );
    const defaultFotos = finishedLogs
      .flatMap((l) => l.url_foto ?? [])
      .slice(0, 2);
    const defaultKeterangan = finishedLogs[0]?.deskripsi ?? '';
    const defaultLogId = finishedLogs[0]?.id ?? null;

    setSelectedMap((prev) => ({
      ...prev,
      [tugas.id]: {
        selected: true,
        selectedFotos: defaultFotos,
        keterangan: defaultKeterangan,
        idTugasLog: defaultLogId,
      },
    }));
  };

  const handleUpdateState = (
    tugasId: string,
    next: Partial<SelectedTugasLaporanState>
  ) => {
    setSelectedMap((prev) => ({
      ...prev,
      [tugasId]: {
        ...(prev[tugasId] ?? {
          selected: true,
          selectedFotos: [],
          keterangan: '',
          idTugasLog: null,
        }),
        ...next,
      },
    }));
  };

  const selectedItems = useMemo(() => {
    if (!kandidatList) return [];
    return kandidatList
      .filter((t) => selectedMap[t.id]?.selected)
      .map((t, idx) => ({
        tugas: t,
        state: selectedMap[t.id],
        nomorUrut: idx + 1,
      }));
  }, [kandidatList, selectedMap]);

  const previewLaporan: LaporanHeader | null = useMemo(() => {
    if (selectedItems.length === 0) return null;
    return {
      id: 'preview',
      jenis_laporan: jenis,
      kelurahan: DEFAULT_KELURAHAN,
      tanggal_laporan: jenis === 'harian' ? tanggal : periodeAwal,
      periode_akhir: jenis === 'trimester' ? periodeAkhir : null,
      status: 'menunggu',
      id_operator: profile?.id ?? '',
      created_at: new Date().toISOString(),
      operator: {
        id: profile?.id ?? '',
        nama_phl: user?.email ?? 'Operator',
        ttd_url: null,
      },
      items: selectedItems.map(({ tugas, state, nomorUrut }) => ({
        id: `preview-${tugas.id}`,
        id_laporan: 'preview',
        id_tugas: tugas.id,
        id_tugas_log: state.idTugasLog ?? null,
        nomor_urut: nomorUrut,
        foto_proses_url: state.selectedFotos,
        keterangan: state.keterangan,
        created_at: new Date().toISOString(),
        tugas,
      })),
    };
  }, [selectedItems, jenis, tanggal, periodeAwal, periodeAkhir, profile, user]);

  const handleSave = async () => {
    if (!profile?.id) return;
    if (selectedItems.length === 0) {
      toast({
        title: 'Belum ada tugas dipilih',
        description: 'Pilih minimal 1 tugas untuk disimpan ke dalam laporan.',
        variant: 'destructive',
      });
      return;
    }

    try {
      const created = await createLaporan.mutateAsync({
        jenis_laporan: jenis,
        kelurahan: DEFAULT_KELURAHAN,
        tanggal_laporan: jenis === 'harian' ? tanggal : periodeAwal,
        periode_akhir: jenis === 'trimester' ? periodeAkhir : null,
        id_operator: profile.id,
        items: selectedItems.map(({ tugas, state, nomorUrut }) => ({
          id_tugas: tugas.id,
          id_tugas_log: state.idTugasLog ?? null,
          nomor_urut: nomorUrut,
          foto_proses_url: state.selectedFotos,
          keterangan: state.keterangan,
        })),
      });

      toast({
        title: 'Laporan tersimpan',
        description:
          'Laporan berhasil dibuat dengan status Menunggu Persetujuan.',
      });
      navigate(`${ROUTES.LAPORAN}/${created.id}`);
    } catch (err) {
      console.error('Failed to create laporan:', err);
      toast({
        title: 'Gagal menyimpan laporan',
        description: 'Terjadi kesalahan saat menyimpan laporan.',
        variant: 'destructive',
      });
    }
  };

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
          <h1 className="text-xl font-semibold">Laporan Baru</h1>
        </div>

        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={selectedItems.length === 0}
            onClick={() => setPreviewOpen(true)}
          >
            <Eye className="mr-2 h-4 w-4" />
            Preview PDF
          </Button>
          <Button
            type="button"
            disabled={
              !profile?.id ||
              selectedItems.length === 0 ||
              createLaporan.isPending
            }
            isLoading={createLaporan.isPending}
            onClick={handleSave}
          >
            <Save className="mr-2 h-4 w-4" />
            Simpan Laporan
          </Button>
        </div>
      </div>

      {/* Header Filter (Alternatif 1: Kode, Tipe, Tanggal/Periode) */}
      <Card>
        <CardContent className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label>Kode Pekerjaan</Label>
            <Select
              value={kode}
              onValueChange={(v) => {
                setKode(v as KodePekerjaan);
                setSelectedMap({});
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Pilih Kode (1–6)" />
              </SelectTrigger>
              <SelectContent>
                {KODE_PEKERJAAN_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Tipe Laporan</Label>
            <Select
              value={jenis}
              onValueChange={(v) => handleJenisChange(v as JenisLaporan)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="harian">Harian</SelectItem>
                <SelectItem value="trimester">3 Bulanan (Trimester)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {jenis === 'harian' ? (
            <div className="space-y-1.5">
              <Label htmlFor="tanggal-laporan">Tanggal</Label>
              <Input
                id="tanggal-laporan"
                type="date"
                value={tanggal}
                onChange={(e) => {
                  setTanggal(e.target.value);
                  setSelectedMap({});
                }}
              />
            </div>
          ) : (
            <div className="space-y-1.5">
              <Label>Rentang Tanggal</Label>
              <MonthRangePicker
                value={monthRange}
                onChange={(range) => {
                  setMonthRange(range);
                  setSelectedMap({});
                }}
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Daftar Tugas Kandidat */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">
            Daftar Tugas ({selectedItems.length} dipilih)
          </h2>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : !kandidatList || kandidatList.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center text-sm text-muted-foreground">
              Tidak ada tugas untuk kode dan tanggal/periode yang dipilih.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {kandidatList.map((tugas) => (
              <TugasLaporanItemCard
                key={tugas.id}
                tugas={tugas}
                isHarian={jenis === 'harian'}
                state={getTugasState(tugas)}
                onToggleSelect={(checked) => handleToggleSelect(tugas, checked)}
                onChangeState={(next) => handleUpdateState(tugas.id, next)}
              />
            ))}
          </div>
        )}
      </div>

      <LaporanPdfPreviewModal
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        laporan={previewLaporan}
        templateConfig={templateConfig}
        fileName={`laporan-${jenis}-${jenis === 'harian' ? tanggal : `${periodeAwal}_${periodeAkhir}`}.pdf`}
      />
    </div>
  );
}
