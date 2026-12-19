import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api-client';
import type { MasterPetugas, StatusTugas, TugasHeader, TugasLog } from '@/types';
import {
  getTaskDetail,
  isLikelyNetworkError,
  OfflineTaskDataUnavailableError,
  saveTaskDetail,
  type CachedTaskDetail,
} from '@/lib/offline-task-cache';

type TugasTeamMember = Pick<MasterPetugas, 'id' | 'nama_phl'> & {
  status_tugas: StatusTugas;
};

interface TugasWithLogs extends TugasHeader {
  logs: TugasLog[];
  allPetugas: TugasTeamMember[];
}

interface TugasDetailResult {
  task: TugasWithLogs;
  source: 'server' | 'cache';
  cachedAt: string | null;
}

function normalizePhotos(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.filter((photo): photo is string => typeof photo === 'string');
  }
  if (typeof value !== 'string') return [];
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed)
      ? parsed.filter((photo): photo is string => typeof photo === 'string')
      : [];
  } catch {
    return [];
  }
}

function toCachedDetail(task: TugasWithLogs): CachedTaskDetail {
  return {
    id: task.id,
    id_petugas: task.id_petugas,
    judul_tugas: task.judul_tugas,
    alamat: task.alamat,
    latitude: task.latitude,
    longitude: task.longitude,
    tanggal_tugas: task.tanggal_tugas,
    status_tugas: task.status_tugas,
    kode: task.kode,
    sumber_informasi: task.sumber_informasi,
    kondisi_lapangan_url: task.kondisi_lapangan_url,
    created_at: task.created_at,
    individual_status: task.individual_status,
    petugas: task.petugas
      ? { id: task.petugas.id, nama_phl: task.petugas.nama_phl }
      : undefined,
    logs: task.logs.map((log) => ({
      ...log,
      petugas: log.petugas
        ? { id: log.petugas.id, nama_phl: log.petugas.nama_phl }
        : undefined,
    })),
    allPetugas: task.allPetugas,
  };
}

export function useTugasDetail(tugasId: string) {
  const { taskProfile: profile } = useAuth();
  const isPetugas = profile?.role?.role_code === 'petugas';

  return useQuery({
    queryKey: ['tugas', 'detail', tugasId, profile?.id, profile?.role?.role_code],
    enabled: Boolean(tugasId && profile),
    networkMode: isPetugas ? 'always' : 'online',
    queryFn: async ({ signal }): Promise<TugasDetailResult> => {
      try {
        const raw = await api<
          TugasHeader & {
            assignments?: Array<{
              id_petugas: string;
              nama_phl: string;
              status_tugas: StatusTugas;
            }>;
            logs?: Array<
              TugasLog & {
                nama_petugas?: string | null;
              }
            >;
          }
        >(`/tugas/${encodeURIComponent(tugasId)}`, { signal });

        const allPetugas: TugasTeamMember[] = (raw.assignments ?? []).map((a) => ({
          id: a.id_petugas,
          nama_phl: a.nama_phl,
          status_tugas: a.status_tugas,
        }));

        const myAssignment = allPetugas.find((a) => a.id === profile?.id);

        const logs: TugasLog[] = (raw.logs ?? []).map((l) => {
          const item = l as TugasLog & { nama_petugas?: string | null };
          return {
            ...item,
            url_foto: normalizePhotos(item.url_foto),
            petugas:
              item.petugas ??
              (item.id_petugas && item.nama_petugas
                ? { id: item.id_petugas, nama_phl: item.nama_petugas }
                : undefined),
          };
        });

        const task: TugasWithLogs = {
          ...raw,
          individual_status: myAssignment?.status_tugas ?? raw.status_tugas,
          logs,
          allPetugas,
        };

        if (isPetugas && profile) {
          try {
            await saveTaskDetail(profile.id, tugasId, toCachedDetail(task));
          } catch (error) {
            console.error('Failed to update offline task detail cache:', error);
          }
        }

        return {
          task,
          source: 'server',
          cachedAt: null,
        };
      } catch (error) {
        if (!isPetugas || !profile || !isLikelyNetworkError(error)) {
          throw error;
        }

        const cached = await getTaskDetail(profile.id, tugasId);
        if (!cached) throw new OfflineTaskDataUnavailableError();
        return {
          task: cached.value,
          source: 'cache',
          cachedAt: cached.updatedAt,
        };
      }
    },
  });
}
