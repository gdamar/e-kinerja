import { WifiOff } from 'lucide-react';

export function OfflineStatusNotice() {
  return (
    <div
      className="flex items-center gap-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200"
      role="status"
    >
      <WifiOff className="h-4 w-4 shrink-0" />
      <span>
        Offline — menampilkan data yang tersimpan di perangkat. Data mungkin
        belum terbaru.
      </span>
    </div>
  );
}
