import { StrictMode } from 'react';
import ReactDOM from 'react-dom/client';
import '@/index.css';

function StartupError({
  title,
  message,
  showRetry = false,
}: {
  title: string;
  message: string;
  showRetry?: boolean;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4">
      <section
        className="w-full max-w-lg rounded-lg border bg-card p-6 text-center shadow-sm"
        role="alert"
      >
        <h1 className="mb-2 text-xl font-semibold">{title}</h1>
        <p className="text-sm text-muted-foreground">{message}</p>
        {showRetry && (
          <button
            type="button"
            className="mt-5 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
            onClick={() => window.location.reload()}
          >
            Muat ulang aplikasi
          </button>
        )}
      </section>
    </main>
  );
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Root element was not found.');
}

const root = ReactDOM.createRoot(rootElement);
void import('@/app-bootstrap')
  .then(({ mountApplication }) => mountApplication(root))
  .catch((error: unknown) => {
    console.error('Application startup failed:', error);
    root.render(
      <StrictMode>
        <StartupError
          title="Aplikasi gagal dimulai"
          message="Aplikasi tidak dapat dimuat. Muat ulang halaman untuk mencoba kembali."
          showRetry
        />
      </StrictMode>
    );
  });
