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
