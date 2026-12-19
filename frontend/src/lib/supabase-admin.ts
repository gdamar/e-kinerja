import { api } from './api-client';

export interface AkunUser {
  id: string;
  email: string;
  last_sign_in_at: string | null;
  banned: boolean;
  created_at: string;
  user_metadata?: {
    id_petugas?: string;
    role_id?: string;
  };
  profile?: {
    id: string;
    nik: string;
    nama_phl: string;
    email: string;
    role?: {
      id: string;
      nama_role: string;
    };
  };
}

export async function listUsers(): Promise<AkunUser[]> {
  const data = await api<
    Array<{
      id: string;
      petugas_id: string;
      email: string;
      is_active: boolean;
      created_at: string;
      petugas?: {
        id: string;
        id_phl: string;
        nama_phl: string;
        role_id: number;
        nama_role: string;
      };
    }>
  >('/akun');

  return (data ?? []).map((item) => ({
    id: item.id,
    email: item.email,
    last_sign_in_at: null,
    banned: !item.is_active,
    created_at: item.created_at,
    user_metadata: {
      id_petugas: item.petugas_id,
      role_id: item.petugas ? String(item.petugas.role_id) : undefined,
    },
    profile: item.petugas
      ? {
          id: item.petugas.id,
          nik: item.petugas.id_phl,
          nama_phl: item.petugas.nama_phl,
          email: item.email,
          role: {
            id: String(item.petugas.role_id),
            nama_role: item.petugas.nama_role,
          },
        }
      : undefined,
  }));
}

export async function createUser(data: {
  email: string;
  password: string;
  id_petugas: string;
  role_id?: string;
}): Promise<{ user: { id: string; email: string } }> {
  const res = await api<{ id: string; email: string }>('/akun', {
    method: 'POST',
    body: {
      petugas_id: data.id_petugas,
      email: data.email,
      password: data.password,
      is_active: true,
    },
  });
  return { user: { id: res.id, email: res.email } };
}

export async function updateUser(data: {
  id: string;
  email?: string;
  banned?: boolean;
}): Promise<{ user: { id: string; email: string; banned: boolean } }> {
  const res = await api<{ id: string; email: string; is_active: boolean }>(
    `/akun/${encodeURIComponent(data.id)}`,
    {
      method: 'PATCH',
      body: {
        ...(data.email !== undefined ? { email: data.email } : {}),
        ...(data.banned !== undefined ? { is_active: !data.banned } : {}),
      },
    },
  );
  return {
    user: {
      id: res.id,
      email: res.email,
      banned: !res.is_active,
    },
  };
}

export async function resetPassword(data: {
  id: string;
  new_password: string;
}): Promise<{ success: boolean }> {
  await api(`/akun/${encodeURIComponent(data.id)}/password-reset`, {
    method: 'POST',
    body: { new_password: data.new_password },
    responseType: 'void',
  });
  return { success: true };
}

export async function deleteUser(
  input: string | { id?: string; email?: string },
): Promise<{ success: boolean }> {
  const id = typeof input === 'string' ? input : input.id ?? '';
  await api(`/akun/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    responseType: 'void',
  });
  return { success: true };
}
