type SupabaseConfiguration =
  | {
      status: 'ready';
      url: string;
      publishableKey: string;
    }
  | {
      status: 'missing-url' | 'missing-key' | 'invalid-url';
    };

export function getSupabaseConfiguration(): SupabaseConfiguration {
  const url = import.meta.env.VITE_SUPABASE_URL?.trim() ?? '';
  const publishableKey =
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ?? '';

  if (!url) return { status: 'missing-url' };
  if (!publishableKey) return { status: 'missing-key' };

  try {
    const parsedUrl = new URL(url);
    if (
      !['http:', 'https:'].includes(parsedUrl.protocol) ||
      !parsedUrl.hostname
    ) {
      return { status: 'invalid-url' };
    }
  } catch {
    return { status: 'invalid-url' };
  }

  return { status: 'ready', url, publishableKey };
}
