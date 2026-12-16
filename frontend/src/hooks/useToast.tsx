import { useMemo } from 'react';
import { toast as sonnerToast } from 'sonner';
import { Toaster as SonnerToaster } from '@/components/ui/sonner';

export interface Toast {
  id: string;
  title: string;
  description?: string;
  variant?: 'default' | 'destructive';
}

type ToastInput = Omit<Toast, 'id'>;

export function toast({ title, description, variant = 'default' }: ToastInput) {
  const options = {
    description,
    duration: 3500,
  };

  const id =
    variant === 'destructive'
      ? sonnerToast.error(title, options)
      : sonnerToast.success(title, options);

  return { id: String(id) };
}

export function useToast() {
  return useMemo(() => ({ toast }), []);
}

export function Toaster() {
  return <SonnerToaster />;
}
