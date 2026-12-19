import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api-client';
import type { TugasHeader, StatusTugas } from '@/types';
import {
  getTaskList,
  isLikelyNetworkError,
  OfflineTaskDataUnavailableError,
  saveTaskList,
  type CachedTaskSummary,
} from '@/lib/offline-task-cache';

interface UseTugasListOptions {
  status?: StatusTugas;
  tanggal?: string;
  search?: string;
}

interface TugasListResult {
  items: TugasHeader[];
  source: 'server' | 'cache';
  cachedAt: string | null;
}

function filterTasks(
  tasks: TugasHeader[],
  options: UseTugasListOptions,
): TugasHeader[] {
  const search = options.search?.trim().toLocaleLowerCase('id-ID');
  return tasks.filter((task) => {
    if (options.tanggal && task.tanggal_tugas.slice(0, 10) !== options.tanggal) {
      return false;
    }
    if (options.status && task.status_tugas !== options.status) return false;
    if (search && !task.judul_tugas.toLocaleLowerCase('id-ID').includes(search)) {
      return false;
    }
    return true;
  });
}

function toCachedTask(task: TugasHeader): CachedTaskSummary {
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
  };
}

export function useTugasList(options: UseTugasListOptions = {}) {
  const { taskProfile: profile } = useAuth();
  const isPetugas = profile?.role?.role_code === 'petugas';
  const queryKeyFilters = isPetugas ? { scope: 'petugas' } : options;

  return useQuery({
    queryKey: ['tugas', 'list', queryKeyFilters, profile?.id, profile?.role?.role_code],
    enabled: Boolean(profile),
    networkMode: isPetugas ? 'always' : 'online',
    queryFn: async ({ signal }): Promise<TugasListResult> => {
      try {
        const raw = await api<
          Array<
            TugasHeader & {
              assignments?: Array<{ id_petugas: string; nama_phl: string }>;
            }
          >
        >('/tugas', { signal });

        const tasks: TugasHeader[] = (raw ?? []).map((t) => {
          const primary = t.assignments?.find((a) => a.id_petugas === t.id_petugas);
          return {
            ...t,
            petugas:
              t.petugas ??
              (primary ? { id: primary.id_petugas, nama_phl: primary.nama_phl } : undefined),
          };
        });

        if (isPetugas && profile) {
          try {
            await saveTaskList(profile.id, tasks.map(toCachedTask));
          } catch (error) {
            console.error('Failed to update offline task list cache:', error);
          }
        }

        return {
          items: isPetugas ? tasks : filterTasks(tasks, options),
          source: 'server',
          cachedAt: null,
        };
      } catch (error) {
        if (!isPetugas || !profile || !isLikelyNetworkError(error)) {
          console.error('Failed to fetch task list:', error);
          throw error;
        }

        const cached = await getTaskList(profile.id);
        if (!cached) throw new OfflineTaskDataUnavailableError();
        return {
          items: cached.value,
          source: 'cache',
          cachedAt: cached.updatedAt,
        };
      }
    },
    select: (result) =>
      isPetugas
        ? { ...result, items: filterTasks(result.items, options) }
        : result,
  });
}
