import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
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

const TUGAS_SELECT = `
  id,
  id_petugas,
  judul_tugas,
  alamat,
  latitude,
  longitude,
  tanggal_tugas,
  status_tugas,
  kode,
  sumber_informasi,
  kondisi_lapangan_url,
  created_at,
  petugas:master_petugas(id, nama_phl)
`;

function filterTasks(
  tasks: TugasHeader[],
  options: UseTugasListOptions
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

function getPetugasSummary(
  value: unknown
): TugasHeader['petugas'] | undefined {
  const candidate = Array.isArray(value) ? value[0] : value;
  if (!candidate || typeof candidate !== 'object') return undefined;
  const petugas = candidate as Record<string, unknown>;
  if (typeof petugas.id !== 'string' || typeof petugas.nama_phl !== 'string') {
    return undefined;
  }
  return { id: petugas.id, nama_phl: petugas.nama_phl };
}

export function useTugasList(options: UseTugasListOptions = {}) {
  const { taskProfile: profile } = useAuth();
  const roleName = profile?.role?.nama_role?.toLowerCase();
  const isPetugas = profile?.role_id === 1 || roleName === 'petugas';

  return useQuery({
    queryKey: ['tugas', 'list', isPetugas ? null : options, profile?.id, isPetugas],
    enabled: !!profile,
    networkMode: isPetugas ? 'always' : 'online',
    retry: isPetugas ? false : 1,
    staleTime: isPetugas ? 0 : undefined,
    refetchOnWindowFocus: isPetugas,
    refetchOnReconnect: isPetugas,
    queryFn: async (): Promise<TugasListResult> => {
      if (isPetugas && profile && !navigator.onLine) {
        const cached = await getTaskList(profile.id);
        if (!cached) throw new OfflineTaskDataUnavailableError();
        return {
          items: cached.value,
          source: 'cache',
          cachedAt: cached.updatedAt,
        };
      }

      try {
        let tasks: TugasHeader[];

        if (isPetugas && profile) {
          const { data: junctionData, error: junctionError } = await supabase
            .from('tugas_petugas')
            .select('id_tugas, status_tugas')
            .eq('id_petugas', profile.id);

          if (junctionError) throw junctionError;

          const junctionMap = new Map<string, StatusTugas>();
          junctionData?.forEach((junction) => {
            junctionMap.set(
              junction.id_tugas,
              (junction.status_tugas as StatusTugas) || 'Menunggu'
            );
          });

          const junctionTaskIds = junctionData?.map((item) => item.id_tugas) ?? [];
          const primaryQuery = supabase
            .from('tugas_header')
            .select(TUGAS_SELECT)
            .eq('id_petugas', profile.id)
            .is('deleted_at', null);
          const assignedQuery = junctionTaskIds.length
            ? supabase
                .from('tugas_header')
                .select(TUGAS_SELECT)
                .in('id', junctionTaskIds)
                .is('deleted_at', null)
            : null;

          const [primaryResult, assignedResult] = await Promise.all([
            primaryQuery,
            assignedQuery || Promise.resolve({ data: [], error: null }),
          ]);

          if (primaryResult.error) throw primaryResult.error;
          if (assignedResult.error) throw assignedResult.error;

          const tasksById = new Map<string, TugasHeader>();
          for (const task of [
            ...(primaryResult.data || []),
            ...(assignedResult.data || []),
          ]) {
            const item: TugasHeader = {
              ...task,
              petugas: getPetugasSummary(task.petugas),
            };
            const individualStatus = junctionMap.get(item.id) ?? item.status_tugas;
            item.individual_status = individualStatus;
            item.status_tugas = individualStatus;
            tasksById.set(item.id, item);
          }

          tasks = [...tasksById.values()].sort((a, b) => {
            const dateOrder = b.tanggal_tugas.localeCompare(a.tanggal_tugas);
            return dateOrder || b.created_at.localeCompare(a.created_at);
          });

          try {
            await saveTaskList(profile.id, tasks.map(toCachedTask));
          } catch (error) {
            console.error('Failed to update offline task list cache:', error);
          }
        } else {
          if (!profile || ![2, 3].includes(profile.role_id)) {
            return { items: [], source: 'server', cachedAt: null };
          }

          let query = supabase
            .from('tugas_header')
            .select(TUGAS_SELECT)
            .is('deleted_at', null)
            .order('tanggal_tugas', { ascending: false })
            .order('created_at', { ascending: false });

          if (options.status) query = query.eq('status_tugas', options.status);
          if (options.tanggal) {
            query = query.eq('tanggal_tugas', options.tanggal);
          }
          if (options.search) {
            query = query.ilike('judul_tugas', `%${options.search}%`);
          }

          const { data, error } = await query;
          if (error) throw error;
          tasks = (data ?? []).map((task) => ({
            ...task,
            petugas: getPetugasSummary(task.petugas),
          }));
        }

        return {
          items: tasks,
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
