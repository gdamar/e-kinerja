import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SingleImagePicker } from '@/components/shared/SingleImagePicker';
import {
  useLaporanTemplateConfig,
  useUpdateMySignature,
  useUpsertLaporanTemplateConfig,
} from '@/hooks/useLaporan';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/hooks/useToast';
import { ROLE_CODES, ROUTES } from '@/lib/constants';

export default function LaporanConfigPage() {
  const navigate = useNavigate();
  const { user, profile, refreshProfile } = useAuth();
  const { toast } = useToast();
  const isKepalaSesi =
    profile?.role?.nama_role?.toLowerCase() === ROLE_CODES.KEPALA_SESI;

  const { data: templateConfig } = useLaporanTemplateConfig();
  const upsertConfig = useUpsertLaporanTemplateConfig();
  const updateSignature = useUpdateMySignature();

  const [ttdFile, setTtdFile] = useState<File | null>(null);
  const [savedSignatureOverride, setSavedSignatureOverride] = useState<string | null | undefined>(undefined);
  const [kelurahanOverride, setKelurahanOverride] = useState<string | undefined>(undefined);
  const [namaLurahOverride, setNamaLurahOverride] = useState<string | undefined>(undefined);
  const [nipLurahOverride, setNipLurahOverride] = useState<string | undefined>(undefined);

  const savedSignatureUrl =
    savedSignatureOverride !== undefined ? savedSignatureOverride : (profile?.ttd_url ?? null);
  const kelurahan = kelurahanOverride ?? (templateConfig?.kelurahan ?? '');
  const namaLurah = namaLurahOverride ?? (templateConfig?.nama_lurah ?? '');
  const nipLurah = nipLurahOverride ?? (templateConfig?.nip_lurah ?? '');

  const handleSaveSignature = async () => {
    if (!user?.id || !profile?.id || !ttdFile) return;
    try {
      const signature = await updateSignature.mutateAsync({
        petugasId: profile.id,
        file: ttdFile,
      });
      setSavedSignatureOverride(signature.ttd_url);
      await refreshProfile();
      setTtdFile(null);
      toast({
        title: 'Tanda tangan tersimpan',
        description:
          'Tanda tangan Anda akan otomatis digunakan saat membuat atau menyetujui laporan.',
      });
    } catch (err) {
      console.error('Failed to upload signature:', err);
      toast({
        title: 'Gagal menyimpan tanda tangan',
        description: 'Silakan coba lagi.',
        variant: 'destructive',
      });
    }
  };

  const handleSaveLurah = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile?.id) return;
    if (!kelurahan.trim() || !namaLurah.trim() || !nipLurah.trim()) {
      toast({
        title: 'Data belum lengkap',
        description: 'Nama kelurahan, nama, dan NIP Lurah wajib diisi.',
        variant: 'destructive',
      });
      return;
    }

    try {
      await upsertConfig.mutateAsync({
        id: templateConfig?.id,
        kelurahan: kelurahan.trim(),
        nama_lurah: namaLurah.trim(),
        nip_lurah: nipLurah.trim(),
        updated_by: profile.id,
      });
      toast({
        title: 'Konfigurasi template tersimpan',
        description: 'Data kelurahan, nama, dan NIP Lurah berhasil diperbarui.',
      });
    } catch (err) {
      console.error('Failed to save lurah config:', err);
      toast({
        title: 'Gagal menyimpan konfigurasi',
        description: 'Terjadi kesalahan saat menyimpan data Lurah.',
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate(ROUTES.LAPORAN)}
        >
          <ArrowLeft className="mr-1 h-4 w-4" />
          Kembali
        </Button>
        <h1 className="text-xl font-semibold">Konfigurasi Template Laporan</h1>
      </div>

      <div className={`grid grid-cols-1 gap-6 ${isKepalaSesi ? 'lg:grid-cols-2' : ''}`}>
        {/* Section 1: Tanda Tangan Saya */}
        <Card className={isKepalaSesi ? undefined : 'lg:col-span-2'}>
          <CardHeader>
            <CardTitle className="text-base">
              Tanda Tangan Saya ({user?.email || 'Pengguna'})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-xs text-foreground">
              Digunakan otomatis sebagai tanda tangan <strong>Ketua Kelompok</strong>{' '}
              (Operator pembuat laporan) atau <strong>Koordinator Lapangan</strong>{' '}
              (Kepala Seksi yang menyetujui laporan).
            </p>

            <SingleImagePicker
              label="Gambar Tanda Tangan (PNG/JPG, maks. 1 MB)"
              valueUrl={savedSignatureUrl}
              previewClassName="h-28 w-full bg-white p-2 object-contain"
              file={ttdFile}
              onChangeFile={setTtdFile}
              maxSizeMb={1}
            />

            <Button
              type="button"
              disabled={!ttdFile || updateSignature.isPending}
              isLoading={updateSignature.isPending}
              onClick={handleSaveSignature}
            >
              <Save className="mr-2 h-4 w-4" />
              Simpan Tanda Tangan
            </Button>
          </CardContent>
        </Card>

        {isKepalaSesi && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Data Kelurahan dan Lurah
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveLurah} className="space-y-4">
                <p className="text-xs text-foreground">
                  Nama kelurahan akan ditampilkan di header PDF. Nama dan NIP Lurah
                  dicetak pada bagian <strong>Mengetahui / Lurah</strong> tanpa gambar
                  tanda tangan digital.
                </p>

                <div className="space-y-2">
                  <Label htmlFor="nama-kelurahan">Nama Kelurahan</Label>
                  <Input
                    id="nama-kelurahan"
                    placeholder="Contoh: Kelurahan Kalisari"
                    value={kelurahan}
                    onChange={(e) => setKelurahanOverride(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="nama-lurah">Nama Lurah</Label>
                  <Input
                    id="nama-lurah"
                    placeholder="Contoh: Drs. Ahmad Fauzi, M.Si"
                    value={namaLurah}
                    onChange={(e) => setNamaLurahOverride(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="nip-lurah">NIP Lurah</Label>
                  <Input
                    id="nip-lurah"
                    placeholder="Contoh: 197501012000031001"
                    value={nipLurah}
                    onChange={(e) => setNipLurahOverride(e.target.value)}
                  />
                </div>

                <Button
                  type="submit"
                  disabled={upsertConfig.isPending}
                  isLoading={upsertConfig.isPending}
                >
                  <Save className="mr-2 h-4 w-4" />
                  Simpan Data Lurah
                </Button>
              </form>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
