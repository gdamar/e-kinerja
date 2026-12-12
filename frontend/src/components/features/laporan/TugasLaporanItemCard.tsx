import { useState } from 'react';
import { Check, ChevronRight, ImageOff } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import type { TugasKandidatItem } from '@/hooks/useLaporan';

export interface SelectedTugasLaporanState {
  selected: boolean;
  selectedFotos: string[];
  keterangan: string;
  idTugasLog?: string | null;
}

interface TugasLaporanItemCardProps {
  tugas: TugasKandidatItem;
  isHarian: boolean;
  state: SelectedTugasLaporanState;
  onToggleSelect: (checked: boolean) => void;
  onChangeState: (next: Partial<SelectedTugasLaporanState>) => void;
}

export function TugasLaporanItemCard({
  tugas,
  isHarian,
  state,
  onToggleSelect,
  onChangeState,
}: TugasLaporanItemCardProps) {
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

  const finishedLogs = (tugas.tugas_log ?? []).filter(
    (log) => log.tahapan === 'Setelah pengerjaan'
  );

  const petugasNames = (tugas.tugas_petugas ?? [])
    .map((tp) => tp.petugas?.nama_phl)
    .filter(Boolean)
    .join(', ');

  const allFinishedFotos = finishedLogs.flatMap((log) =>
    (log.url_foto ?? []).map((url) => ({
      url,
      logId: log.id,
      petugasName: log.petugas?.nama_phl || 'Petugas',
      createdAt: new Date(log.created_at).toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    }))
  );

  const toggleFoto = (url: string, logId: string) => {
    const exists = state.selectedFotos.includes(url);
    if (exists) {
      onChangeState({
        selectedFotos: state.selectedFotos.filter((f) => f !== url),
      });
    } else if (state.selectedFotos.length < 2) {
      onChangeState({
        selectedFotos: [...state.selectedFotos, url],
        idTugasLog: logId,
      });
    }
  };

  const removeDescriptionSegment = (current: string, target: string): string => {
    const escaped = target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return current
      .replace(new RegExp(`(?:\\.\\s*)?${escaped}(?:\\s*\\.)?`, 'g'), (match) =>
        match.startsWith('.') && match.endsWith('.') ? '.' : ''
      )
      .replace(/^\s*\.\s*|\s*\.\s*$/g, '')
      .replace(/\.\s*\./g, '.')
      .replace(/\s{2,}/g, ' ')
      .trim();
  };

  const handleToggleDescription = (rawText: string) => {
    const text = rawText.trim();
    if (!text) return;
    const current = state.keterangan.trim();
    if (current.includes(text)) {
      onChangeState({ keterangan: removeDescriptionSegment(current, text) });
    } else if (!current) {
      onChangeState({ keterangan: text });
    } else {
      const normalized = current.replace(/\.+$/, '').trim();
      onChangeState({ keterangan: `${normalized}. ${text}` });
    }
  };

  const handleCombineAllDescriptions = () => {
    const combined = finishedLogs
      .map((l) => l.deskripsi?.trim())
      .filter(Boolean)
      .join('. ');
    if (combined) {
      onChangeState({ keterangan: combined });
    }
  };

  const renderDetailEditor = () => (
    <div className="space-y-4">
      {isHarian && (
        <div className="rounded-md border bg-muted/40 p-3 text-xs text-foreground space-y-1">
          <div>
            <span className="font-medium text-foreground">Sumber Info:</span>{' '}
            {tugas.sumber_informasi || '-'}
          </div>
          <div className="flex items-center gap-2">
            <span className="font-medium text-foreground">Kondisi Lapangan:</span>
            {tugas.kondisi_lapangan_url ? (
              <img
                src={tugas.kondisi_lapangan_url}
                alt="Kondisi lapangan"
                className="h-10 w-14 rounded border object-cover"
              />
            ) : (
              <span>-</span>
            )}
          </div>
        </div>
      )}

      <div className="space-y-2">
        <div className="text-xs font-medium text-foreground">
          Foto Proses Pekerjaan (hanya log Finished, maks. 2):
        </div>
        {allFinishedFotos.length === 0 ? (
          <div className="flex items-center gap-2 rounded-md border border-dashed p-3 text-xs text-amber-700 bg-amber-50">
            <ImageOff className="h-4 w-4 shrink-0" />
            <span>Belum ada log Finished dengan foto untuk tugas ini.</span>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {allFinishedFotos.map((foto, idx) => {
              const isSelected = state.selectedFotos.includes(foto.url);
              return (
                <button
                  key={`${foto.logId}-${idx}`}
                  type="button"
                  onClick={() => toggleFoto(foto.url, foto.logId)}
                  className={cn(
                    'group relative overflow-hidden rounded-lg border-2 text-left transition',
                    isSelected
                      ? 'border-emerald-600 ring-2 ring-emerald-500/20'
                      : 'border-border hover:border-primary/50'
                  )}
                >
                  <img
                    src={foto.url}
                    alt={`Finished ${idx + 1}`}
                    className="h-24 w-full object-cover"
                  />
                  <div className="flex items-center justify-between bg-background/95 px-2 py-1 text-[11px]">
                    <span className="truncate text-foreground">
                      {foto.petugasName} · {foto.createdAt}
                    </span>
                    {isSelected && (
                      <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded bg-emerald-600 text-white">
                        <Check className="h-3 w-3" />
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="space-y-2">
        <div className="text-xs font-medium text-foreground">
          Keterangan (klik chip untuk tambah tanpa ketik ulang):
        </div>
        {finishedLogs.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {finishedLogs.map((log) => {
              const desc = log.deskripsi?.trim() ?? '';
              const isSelected = Boolean(desc && state.keterangan.includes(desc));
              return (
                <Button
                  key={log.id}
                  type="button"
                  variant={isSelected ? 'default' : 'outline'}
                  size="sm"
                  disabled={!desc}
                  aria-pressed={isSelected}
                  className={cn(
                    'h-auto min-h-7 py-1 px-2.5 text-xs transition-colors',
                    isSelected
                      ? 'border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700'
                      : 'border-border hover:border-primary/50'
                  )}
                  onClick={() => handleToggleDescription(desc)}
                >
                  {isSelected ? (
                    <Check className="mr-1.5 h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <span className="mr-1">+</span>
                  )}
                  {log.petugas?.nama_phl || 'Petugas'}: &quot;
                  {desc.length > 24 ? `${desc.slice(0, 24)}...` : desc}
                  &quot;
                </Button>
              );
            })}
            {finishedLogs.length > 1 && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="h-7 text-xs"
                onClick={handleCombineAllDescriptions}
              >
                Gabungkan Semua
              </Button>
            )}
          </div>
        )}
        <Textarea
          rows={3}
          value={state.keterangan}
          onChange={(e) => onChangeState({ keterangan: e.target.value })}
          placeholder="Keterangan hasil pekerjaan..."
        />
      </div>
    </div>
  );

  return (
    <>
      <Card
        className={cn(
          'transition-colors',
          state.selected ? 'border-emerald-600 bg-emerald-50/30' : 'border-border'
        )}
      >
        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                checked={state.selected}
                onChange={(e) => onToggleSelect(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                aria-label={`Pilih tugas ${tugas.judul_tugas}`}
              />
              <div className="space-y-1">
                <div className="font-medium text-foreground">{tugas.judul_tugas}</div>
                <div className="text-xs text-foreground">
                  {tugas.alamat}
                  {petugasNames ? ` · Petugas: ${petugasNames}` : ''}
                </div>

                {/* Mobile-only compact status & trigger for Bottom Sheet (Alternatif 3) */}
                {state.selected && (
                  <div className="pt-1.5 md:hidden">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-7 gap-1 text-xs"
                      onClick={() => setMobileSheetOpen(true)}
                    >
                      <span>
                        {state.selectedFotos.length} foto Finished · Atur Detail
                      </span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                )}
              </div>
            </div>

            <Badge
              variant={
                allFinishedFotos.length > 0 ? 'success' : 'warning'
              }
              className="shrink-0"
            >
              {state.selected
                ? `${state.selectedFotos.length} foto dipilih`
                : allFinishedFotos.length > 0
                  ? `${allFinishedFotos.length} foto Finished`
                  : 'Belum Finished'}
            </Badge>
          </div>

          {/* Desktop-only Inline Accordion (Alternatif 1) */}
          {state.selected && (
            <div className="mt-4 hidden border-t pt-4 md:block">
              {renderDetailEditor()}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Mobile Bottom Sheet (Alternatif 3) */}
      <Dialog open={mobileSheetOpen} onOpenChange={setMobileSheetOpen}>
        <DialogContent className="top-auto bottom-0 max-h-[85dvh] translate-y-0 overflow-y-auto rounded-t-2xl rounded-b-none p-4 sm:max-w-lg">
          <DialogHeader className="text-left">
            <DialogTitle className="text-base">{tugas.judul_tugas}</DialogTitle>
          </DialogHeader>
          <div className="pt-2">{renderDetailEditor()}</div>
          <Button
            type="button"
            className="mt-4 w-full"
            onClick={() => setMobileSheetOpen(false)}
          >
            Selesai Atur
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}
