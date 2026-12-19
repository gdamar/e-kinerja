export enum RoleCode {
  PETUGAS = 'PETUGAS',
  OPERATOR = 'OPERATOR',
  KEPALA_SESI = 'KEPALA_SESI',
}

export function mapRoleNameToCode(namaRole: string): RoleCode {
  const normalized = namaRole.trim().toLowerCase();
  if (normalized === 'operator') return RoleCode.OPERATOR;
  if (normalized === 'kepala sesi' || normalized === 'kepala_sesi') return RoleCode.KEPALA_SESI;
  return RoleCode.PETUGAS;
}
