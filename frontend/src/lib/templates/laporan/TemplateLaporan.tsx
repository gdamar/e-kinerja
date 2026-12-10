import {
  Document,
  Page,
  Text,
  View,
  Image,
  StyleSheet,
  pdf,
} from '@react-pdf/renderer';
import { KODE_PEKERJAAN_OPTIONS } from '@/lib/constants';
import type { KodePekerjaan, LaporanHeader, LaporanTemplateConfig } from '@/types';

/**
 * Mengambil gambar dari URL dan mengonversinya ke Base64 Data URL.
 * Mengembalikan null jika gagal agar tidak pernah mencetak raw URL string di PDF.
 */
export async function fetchImageAsDataUrl(
  url: string | null | undefined
): Promise<string | null> {
  if (!url) return null;
  try {
    const res = await fetch(url, { mode: 'cors' });
    if (!res.ok) return null;
    const blob = await res.blob();
    if (!blob.type.startsWith('image/')) return null;
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () =>
        resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export function normalizeFotoUrls(
  fotoProsesUrl: string[] | string | null | undefined
): string[] {
  if (!fotoProsesUrl) return [];
  if (Array.isArray(fotoProsesUrl)) return fotoProsesUrl.filter(Boolean);
  if (typeof fotoProsesUrl === 'string') {
    try {
      const parsed = JSON.parse(fotoProsesUrl);
      if (Array.isArray(parsed)) return parsed.filter(Boolean);
    } catch {
      return [fotoProsesUrl];
    }
    return [fotoProsesUrl];
  }
  return [];
}

interface PreloadedItem {
  id: string;
  nomorUrut: number;
  hari: string;
  tanggal: string;
  sumberInformasi: string;
  kondisiLapanganDataUrl: string | null;
  penanganan: string;
  lokasi: string;
  prosesDataUrls: string[];
  keterangan: string;
}

interface PreloadedLaporanData {
  laporan: LaporanHeader;
  kode?: KodePekerjaan | null;
  templateConfig?: LaporanTemplateConfig | null;
  items: PreloadedItem[];
  ttdOperatorDataUrl: string | null;
  ttdKepalaSeksiDataUrl: string | null;
}

const styles = StyleSheet.create({
  page: {
    padding: 28,
    fontSize: 8.5,
    fontFamily: 'Helvetica',
    color: '#111827',
  },
  formatLabel: {
    textAlign: 'right',
    fontSize: 9,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  title: {
    textAlign: 'center',
    fontSize: 10,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  subtitle: {
    textAlign: 'center',
    fontSize: 8,
    marginBottom: 10,
  },
  metaBlock: {
    marginBottom: 8,
  },
  metaRow: {
    flexDirection: 'row',
    marginBottom: 2,
  },
  metaLabel: {
    width: 75,
    fontSize: 8.5,
  },
  metaColon: {
    width: 10,
    fontSize: 8.5,
  },
  metaValue: {
    flex: 1,
    fontSize: 8.5,
  },
  table: {
    width: '100%',
    borderStyle: 'solid',
    borderWidth: 1,
    borderColor: '#000000',
    borderRightWidth: 0,
    borderBottomWidth: 0,
    marginBottom: 14,
  },
  tableRow: {
    flexDirection: 'row',
  },
  tableHeader: {
    fontWeight: 'bold',
  },
  cell: {
    borderStyle: 'solid',
    borderWidth: 1,
    borderColor: '#000000',
    borderLeftWidth: 0,
    borderTopWidth: 0,
    padding: 4,
    justifyContent: 'center',
  },
  cellTextCenter: {
    textAlign: 'center',
  },
  colNo: { width: '5%' },
  colSumberOrHari: { width: '12%' },
  colKondisiOrTanggal: { width: '14%' },
  colPenanganan: { width: '21%' },
  colLokasi: { width: '14%' },
  colProses: { width: '18%' },
  colKeterangan: { width: '16%' },
  cellImage: {
    width: '100%',
    height: 54,
    objectFit: 'cover',
  },
  cellImagePair: {
    flexDirection: 'row',
    gap: 2,
  },
  cellImageHalf: {
    width: '49%',
    height: 54,
    objectFit: 'cover',
  },
  signatureSection: {
    marginTop: 8,
    marginBottom: 12,
  },
  signatureTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  signatureBox: {
    width: '40%',
    alignItems: 'center',
  },
  signatureCenterBox: {
    width: '46%',
    alignSelf: 'center',
    alignItems: 'center',
  },
  signatureImage: {
    width: 90,
    height: 44,
    objectFit: 'contain',
    marginVertical: 4,
  },
  signatureSpacer: {
    height: 52,
  },
  signatureName: {
    fontWeight: 'bold',
    textDecoration: 'underline',
  },
  notesSection: {
    marginTop: 6,
    fontSize: 7.5,
  },
  notesTitle: {
    fontWeight: 'bold',
    marginBottom: 2,
  },
});

function formatHariIndo(dateStr: string): string {
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleDateString('id-ID', { weekday: 'long' });
}

function formatTanggalIndo(dateStr: string): string {
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

function LaporanPdfDocument({ data }: { data: PreloadedLaporanData }) {
  const { laporan, kode, templateConfig, items, ttdOperatorDataUrl, ttdKepalaSeksiDataUrl } = data;
  const isHarian = laporan.jenis_laporan === 'harian';
  const namaKelurahan = templateConfig?.kelurahan?.trim() || laporan.kelurahan;

  const kodeSummary =
    KODE_PEKERJAAN_OPTIONS.find((option) => option.value === kode)?.label.replace(
      ' : ',
      ' . '
    ) ?? '-';

  return (
    <Document>
      <Page size="A4" orientation="landscape" style={styles.page}>
        {/* <Text style={styles.formatLabel}>{isHarian ? 'FORMAT 1' : 'FORMAT 2'}</Text> */}

        <Text style={styles.title}>
          {isHarian
            ? 'LAPORAN HARIAN PELAKSANAAN PENANGANAN PRASARANA DAN SARANA UMUM TINGKAT KELURAHAN SECARA DIGITAL DAN/ATAU MANUAL'
            : 'LAPORAN 3 (TIGA) BULANAN PELAKSANAAN PENANGANAN PRASARANA DAN SARANA UMUM TINGKAT KELURAHAN'}
        </Text>
        <Text style={styles.subtitle}>Kode : ({kodeSummary})</Text>

        <View style={styles.metaBlock}>
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>Kelurahan</Text>
            <Text style={styles.metaColon}>:</Text>
            <Text style={styles.metaValue}>{namaKelurahan}</Text>
          </View>
          {isHarian ? (
            <>
              <View style={styles.metaRow}>
                <Text style={styles.metaLabel}>Hari</Text>
                <Text style={styles.metaColon}>:</Text>
                <Text style={styles.metaValue}>{formatHariIndo(laporan.tanggal_laporan)}</Text>
              </View>
              <View style={styles.metaRow}>
                <Text style={styles.metaLabel}>Tanggal</Text>
                <Text style={styles.metaColon}>:</Text>
                <Text style={styles.metaValue}>{formatTanggalIndo(laporan.tanggal_laporan)}</Text>
              </View>
            </>
          ) : (
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Bulan / Periode</Text>
              <Text style={styles.metaColon}>:</Text>
              <Text style={styles.metaValue}>
                {formatTanggalIndo(laporan.tanggal_laporan)} s/d{' '}
                {laporan.periode_akhir ? formatTanggalIndo(laporan.periode_akhir) : '-'}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.table}>
          <View style={[styles.tableRow, styles.tableHeader]}>
            <View style={[styles.cell, styles.colNo]}>
              <Text style={styles.cellTextCenter}>NO</Text>
            </View>
            <View style={[styles.cell, styles.colSumberOrHari]}>
              <Text style={styles.cellTextCenter}>
                {isHarian ? 'SUMBER INFORMASI' : 'HARI'}
              </Text>
            </View>
            <View style={[styles.cell, styles.colKondisiOrTanggal]}>
              <Text style={styles.cellTextCenter}>
                {isHarian ? 'KONDISI LAPANGAN' : 'TANGGAL'}
              </Text>
            </View>
            <View style={[styles.cell, styles.colPenanganan]}>
              <Text style={styles.cellTextCenter}>
                PENANGANAN (PEKERJAAN PPSU TINGKAT KELURAHAN)
              </Text>
            </View>
            <View style={[styles.cell, styles.colLokasi]}>
              <Text style={styles.cellTextCenter}>LOKASI</Text>
            </View>
            <View style={[styles.cell, styles.colProses]}>
              <Text style={styles.cellTextCenter}>PROSES PEKERJAAN</Text>
            </View>
            <View style={[styles.cell, styles.colKeterangan]}>
              <Text style={styles.cellTextCenter}>KETERANGAN</Text>
            </View>
          </View>

          {items.map((item) => (
            <View key={item.id} style={styles.tableRow} wrap={false}>
              <View style={[styles.cell, styles.colNo]}>
                <Text style={styles.cellTextCenter}>{item.nomorUrut}</Text>
              </View>

              <View style={[styles.cell, styles.colSumberOrHari]}>
                <Text>{isHarian ? item.sumberInformasi : item.hari}</Text>
              </View>

              <View style={[styles.cell, styles.colKondisiOrTanggal]}>
                {isHarian ? (
                  item.kondisiLapanganDataUrl ? (
                    <Image src={item.kondisiLapanganDataUrl} style={styles.cellImage} />
                  ) : (
                    <Text style={styles.cellTextCenter}>-</Text>
                  )
                ) : (
                  <Text style={styles.cellTextCenter}>{item.tanggal}</Text>
                )}
              </View>

              <View style={[styles.cell, styles.colPenanganan]}>
                <Text>{item.penanganan}</Text>
              </View>

              <View style={[styles.cell, styles.colLokasi]}>
                <Text>{item.lokasi}</Text>
              </View>

              <View style={[styles.cell, styles.colProses]}>
                {item.prosesDataUrls.length === 0 ? (
                  <Text style={styles.cellTextCenter}>-</Text>
                ) : item.prosesDataUrls.length === 1 ? (
                  <Image src={item.prosesDataUrls[0]} style={styles.cellImage} />
                ) : (
                  <View style={styles.cellImagePair}>
                    {item.prosesDataUrls.slice(0, 2).map((src, idx) => (
                      <Image key={idx} src={src} style={styles.cellImageHalf} />
                    ))}
                  </View>
                )}
              </View>

              <View style={[styles.cell, styles.colKeterangan]}>
                <Text>{item.keterangan || '-'}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.signatureSection} wrap={false}>
          <View style={styles.signatureTopRow}>
            <View style={styles.signatureBox}>
              <Text>Koordinator Lapangan,</Text>
              {laporan.status === 'disetujui' && ttdKepalaSeksiDataUrl ? (
                <Image src={ttdKepalaSeksiDataUrl} style={styles.signatureImage} />
              ) : (
                <View style={styles.signatureSpacer} />
              )}
              <Text style={styles.signatureName}>
                {laporan.status === 'disetujui' && laporan.kepala_seksi?.nama_phl
                  ? laporan.kepala_seksi.nama_phl
                  : '(.....Nama Jelas.....)'}
              </Text>
              <Text>
                NIP.{' '}
                {laporan.status === 'disetujui' && laporan.kepala_seksi?.nik
                  ? laporan.kepala_seksi.nik
                  : '....................'}
              </Text>
            </View>

            <View style={styles.signatureBox}>
              <Text>Ketua Kelompok,</Text>
              {ttdOperatorDataUrl ? (
                <Image src={ttdOperatorDataUrl} style={styles.signatureImage} />
              ) : (
                <View style={styles.signatureSpacer} />
              )}
              <Text style={styles.signatureName}>
                {laporan.operator?.nama_phl || '(.....Nama Jelas.....)'}
              </Text>
            </View>
          </View>

          <View style={styles.signatureCenterBox}>
            <Text>Mengetahui</Text>
            <Text>Lurah {namaKelurahan},</Text>
            <View style={styles.signatureSpacer} />
            <Text style={styles.signatureName}>
              {templateConfig?.nama_lurah || '(.....Nama Jelas.....)'}
            </Text>
            <Text>NIP. {templateConfig?.nip_lurah || '....................'}</Text>
          </View>
        </View>

        {/* <View style={styles.notesSection}> */}
        {/*   <Text style={styles.notesTitle}>Keterangan:</Text> */}
        {/*   <Text>1. Nomor urut.</Text> */}
        {/*   <Text> */}
        {/*     2. {isHarian ? 'Sumber informasi (Survei, Laporan masyarakat, JAKI/CRM, Koordinasi PD, Disposisi pimpinan).' : 'Hari.'} */}
        {/*   </Text> */}
        {/*   <Text> */}
        {/*     3. {isHarian ? 'Kondisi Lapangan: Gambaran kondisi yang dilaporkan.' : 'Tanggal.'} */}
        {/*   </Text> */}
        {/*   <Text> */}
        {/*     4. Penanganan (Pekerjaan PPSU Tingkat Kelurahan): Pekerjaan/Aktivitas PPSU terhadap Kondisi Lapangan. */}
        {/*   </Text> */}
        {/*   <Text>5. Lokasi: Objek dari jalan, gang, Kelurahan, Kecamatan, Kota/Kabupaten Administrasi.</Text> */}
        {/*   <Text>6. Progres pekerjaan: Progres pekerjaan secara harian.</Text> */}
        {/* </View> */}
      </Page>
    </Document>
  );
}

export async function generateLaporanPdfBlob(
  laporan: LaporanHeader,
  templateConfig?: LaporanTemplateConfig | null
): Promise<Blob> {
  const rawItems = laporan.items ?? [];

  const [ttdOperatorDataUrl, ttdKepalaSeksiDataUrl, preloadedItems] = await Promise.all([
    fetchImageAsDataUrl(laporan.operator?.ttd_url),
    laporan.status === 'disetujui'
      ? fetchImageAsDataUrl(laporan.kepala_seksi?.ttd_url)
      : Promise.resolve(null),
    Promise.all(
      rawItems.map(async (item) => {
        const tugas = item.tugas;
        const petugasNames = (tugas?.tugas_petugas ?? [])
          .map((tp) => tp.petugas?.nama_phl)
          .filter(Boolean)
          .join(', ');

        const penangananText = petugasNames
          ? `${tugas?.judul_tugas ?? '-'} (${petugasNames})`
          : tugas?.judul_tugas ?? '-';

        const rawFotoUrls = normalizeFotoUrls(item.foto_proses_url).slice(0, 2);
        const [kondisiLapanganDataUrl, ...prosesResults] = await Promise.all([
          laporan.jenis_laporan === 'harian'
            ? fetchImageAsDataUrl(tugas?.kondisi_lapangan_url)
            : Promise.resolve(null),
          ...rawFotoUrls.map((url) => fetchImageAsDataUrl(url)),
        ]);

        return {
          id: item.id,
          nomorUrut: item.nomor_urut,
          hari: tugas?.tanggal_tugas ? formatHariIndo(tugas.tanggal_tugas) : '-',
          tanggal: tugas?.tanggal_tugas ? formatTanggalIndo(tugas.tanggal_tugas) : '-',
          sumberInformasi: tugas?.sumber_informasi || '-',
          kondisiLapanganDataUrl,
          penanganan: penangananText,
          lokasi: tugas?.alamat || '-',
          prosesDataUrls: prosesResults.filter((u): u is string => Boolean(u)),
          keterangan: item.keterangan || '-',
        };
      })
    ),
  ]);

  const firstKode = rawItems[0]?.tugas?.kode ?? null;

  const instance = pdf(
    <LaporanPdfDocument
      data={{
        laporan,
        kode: firstKode,
        templateConfig,
        items: preloadedItems,
        ttdOperatorDataUrl,
        ttdKepalaSeksiDataUrl,
      }}
    />
  );

  return await instance.toBlob();
}
