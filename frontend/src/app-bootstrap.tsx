import { StrictMode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { Root } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import { AuthProvider } from '@/context/AuthContext';
import { ErrorBoundary } from '@/components/shared/ErrorBoundary';
import { createRouter } from '@/routes';

function ApplicationError() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4">
      <section
        className="w-full max-w-lg rounded-lg border bg-card p-6 text-center shadow-sm"
        role="alert"
      >
        <h1 className="mb-2 text-xl font-semibold">Aplikasi gagal ditampilkan</h1>
        <p className="text-sm text-muted-foreground">
          Terjadi kesalahan saat memuat aplikasi. Periksa koneksi backend lalu
          muat ulang halaman.
        </p>
        <button
          type="button"
          className="mt-5 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
          onClick={() => window.location.reload()}
        >
          Muat ulang aplikasi
        </button>
      </section>
    </main>
  );
}

export function mountApplication(root: Root) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 1000 * 60 * 5,
        gcTime: 1000 * 60 * 30,
        retry: 1,
        refetchOnWindowFocus: false,
      },
    },
  });
  const router = createRouter();

  root.render(
    <StrictMode>
      <ErrorBoundary fallback={<ApplicationError />}>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <RouterProvider router={router} />
          </AuthProvider>
        </QueryClientProvider>
      </ErrorBoundary>
    </StrictMode>
  );
}
