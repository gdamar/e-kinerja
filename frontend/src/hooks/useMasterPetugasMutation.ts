import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { deleteUser } from '@/lib/supabase-admin';
import type { MasterPetugas } from '@/types';

interface PetugasPayload {
  nik: string;
  nama_phl: string;
  jenis_kelamin: 'L' | 'P';
  alamat?: string;
  no_telp?: string;
  email: string;
  role_id: number;
  status_aktif: boolean;
}

export function useCreatePetugas() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: PetugasPayload) => {
      const { data: result, error } = await supabase
        .from('master_petugas')
        .insert(data)
        .select('*, role:roles(*)')
        .single();

      if (error) throw error;
      return result as MasterPetugas;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['master_petugas'] });
    },
  });
}

export function useUpdatePetugas() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string;
      data: Partial<PetugasPayload>;
    }) => {
      const { data: result, error } = await supabase
        .from('master_petugas')
        .update(data)
        .eq('id', id)
        .select('*, role:roles(*)')
        .single();

      if (error) throw error;
      return result as MasterPetugas;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['master_petugas'] });
    },
  });
}

export function useDeletePetugas() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      // 1. Fetch existing petugas data (for bound email and rollback state)
      const { data: petugas, error: fetchError } = await supabase
        .from('master_petugas')
        .select('email, status_aktif, deleted_at')
        .eq('id', id)
        .single();

      if (fetchError) throw fetchError;

      // 2. Soft delete master_petugas
      const { error: updateError } = await supabase
        .from('master_petugas')
        .update({
          deleted_at: new Date().toISOString(),
          status_aktif: false,
        })
        .eq('id', id);

      if (updateError) throw updateError;

      // 3. Delete bound auth user; rollback master_petugas if auth deletion fails
      if (petugas?.email) {
        try {
          await deleteUser({ email: petugas.email });
        } catch (authError) {
          await supabase
            .from('master_petugas')
            .update({
              deleted_at: petugas.deleted_at ?? null,
              status_aktif: petugas.status_aktif,
            })
            .eq('id', id);
          throw authError;
        }
      }

      return { success: true };
    },
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: ['master_petugas'] });
      queryClient.invalidateQueries({ queryKey: ['master_petugas', 'detail', id] });
      queryClient.invalidateQueries({ queryKey: ['petugas', 'list'] });
      queryClient.invalidateQueries({ queryKey: ['akun'] });
    },
  });
}
