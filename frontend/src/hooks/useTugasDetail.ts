import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import type { MasterPetugas, StatusTugas, TugasHeader, TugasLog } from '@/types';
import {
  getTaskList,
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

const TUGAS_DETAIL_SELECT = `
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

const TUGAS_LOG_SELECT = `
  id,
  id_tugas,
  id_petugas,
  tahapan,
  latitude,
  longitude,
  deskripsi,
  url_foto,
  created_at,
  petugas:master_petugas(id, nama_phl)
`;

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

function getPetugasSummary(
  value: unknown
): Pick<MasterPetugas, 'id' | 'nama_phl'> | undefined {
  const candidate = Array.isArray(value) ? value[0] : value;
  if (!candidate || typeof candidate !== 'object') return undefined;
  const petugas = candidate as Record<string, unknown>;
  if (typeof petugas.id !== 'string' || typeof petugas.nama_phl !== 'string') {
    return undefined;
  }
  return { id: petugas.id, nama_phl: petugas.nama_phl };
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
      id: log.id,
      id_tugas: log.id_tugas,
      id_petugas: log.id_petugas,
      tahapan: log.tahapan,
      latitude: log.latitude,
      longitude: log.longitude,
      deskripsi: log.deskripsi,
      url_foto: normalizePhotos(log.url_foto),
      created_at: log.created_at,
      petugas: log.petugas
        ? { id: log.petugas.id, nama_phl: log.petugas.nama_phl }
        : undefined,
    })),
    allPetugas: task.allPetugas.map((petugas) => ({
      id: petugas.id,
      nama_phl: petugas.nama_phl,
      status_tugas: petugas.status_tugas,
    })),
  };
}

async function getCachedAssignedDetail(userId: string, taskId: string) {
  const [taskList, detail] = await Promise.all([
    getTaskList(userId),
    getTaskDetail(userId, taskId),
  ]);
  if (
    !detail ||
    (taskList && !taskList.value.some((task) => task.id === taskId))
  ) {
    return null;
  }
  return detail;
}

export function useTugasDetail(tugasId: string) {
  const { taskProfile: profile } = useAuth();
  const roleName = profile?.role?.nama_role?.toLowerCase();
  const isPetugas = profile?.role_id === 1 || roleName === 'petugas';

  return useQuery({
    queryKey: ['tugas', 'detail', tugasId, profile?.id],
    enabled: Boolean(tugasId && profile),
    networkMode: isPetugas ? 'always' : 'online',
    retry: isPetugas ? false : 1,
    staleTime: isPetugas ? 0 : undefined,
    refetchOnWindowFocus: isPetugas,
    refetchOnReconnect: isPetugas,
    queryFn: async (): Promise<TugasDetailResult> => {
      if (isPetugas && profile && !navigator.onLine) {
        const cached = await getCachedAssignedDetail(profile.id, tugasId);
        if (!cached) throw new OfflineTaskDataUnavailableError();
        return {
          task: cached.value,
          source: 'cache',
          cachedAt: cached.updatedAt,
        };
      }

      try {
        const { data: header, error: headerError } = await supabase
          .from('tugas_header')
          .select(TUGAS_DETAIL_SELECT)
          .eq('id', tugasId)
          .is('deleted_at', null)
          .single();

        if (headerError) throw headerError;

        const { data: junctionData, error: junctionError } = await supabase
          .from('tugas_petugas')
          .select('id_petugas, status_tugas, petugas:master_petugas(id, nama_phl)')
          .eq('id_tugas', tugasId);
        if (junctionError) throw junctionError;

        const allPetugas: TugasTeamMember[] = [];
        const addedPetugasIds = new Set<string>();

        junctionData?.forEach((assignment) => {
          const petugas = getPetugasSummary(assignment.petugas);
          if (!petugas) return;
          allPetugas.push({
            ...petugas,
            status_tugas:
              (assignment.status_tugas as StatusTugas) || 'Menunggu',
          });
          addedPetugasIds.add(petugas.id);
        });

        const primaryPetugas = getPetugasSummary(header.petugas);
        if (primaryPetugas && !addedPetugasIds.has(primaryPetugas.id)) {
          allPetugas.push({
            ...primaryPetugas,
            status_tugas: header.status_tugas as StatusTugas,
          });
        }

        const { data: logs, error: logsError } = await supabase
          .from('tugas_log')
          .select(TUGAS_LOG_SELECT)
          .eq('id_tugas', tugasId)
          .order('created_at', { ascending: false });
        if (logsError) throw logsError;

        const taskHeader: TugasHeader = {
          ...header,
          petugas: getPetugasSummary(header.petugas),
        };
        const taskLogs: TugasLog[] = (logs ?? []).map((log) => ({
          ...log,
          petugas: getPetugasSummary(log.petugas),
          url_foto: normalizePhotos(log.url_foto),
        }));
        const task: TugasWithLogs = {
          ...taskHeader,
          logs: taskLogs,
          allPetugas,
        };

        const isAssignedPetugas =
          isPetugas &&
          profile &&
          (task.id_petugas === profile.id ||
            junctionData?.some(
              (assignment) => assignment.id_petugas === profile.id
            ));

        if (isAssignedPetugas && profile) {
          try {
            await saveTaskDetail(
              profile.id,
              tugasId,
              toCachedDetail(task)
            );
          } catch (error) {
            console.error('Failed to update offline task detail cache:', error);
          }
        }

        return { task, source: 'server', cachedAt: null };
      } catch (error) {
        if (!isPetugas || !profile || !isLikelyNetworkError(error)) {
          console.error('Failed to fetch task detail:', error);
          throw error;
        }

        const cached = await getCachedAssignedDetail(profile.id, tugasId);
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
