import { useEffect, useState } from 'react';
import {
  getTaskPhoto,
  saveTaskPhoto,
} from '@/lib/offline-task-cache';

interface OfflineTaskPhotoProps {
  userId: string;
  url: string;
  alt: string;
  className: string;
}

export function OfflineTaskPhoto({
  userId,
  url,
  alt,
  className,
}: OfflineTaskPhotoProps) {
  const [imageSource, setImageSource] = useState<string | null>(null);
  const [isUnavailable, setIsUnavailable] = useState(false);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;
    queueMicrotask(() => {
      if (!active) return;
      setImageSource(null);
      setIsUnavailable(false);
    });

    const showBlob = (blob: Blob) => {
      objectUrl = URL.createObjectURL(blob);
      if (active) setImageSource(objectUrl);
    };

    const loadImage = async () => {
      if (navigator.onLine) {
        try {
          const response = await fetch(url);
          if (!response.ok) {
            throw new Error(`Loading task photo failed (${response.status}).`);
          }
          const blob = await response.blob();
          try {
            await saveTaskPhoto(userId, url, blob);
          } catch (error) {
            console.error('Failed to cache task photo:', error);
          }
          if (active) showBlob(blob);
          return;
        } catch (error) {
          console.warn('Could not fetch task photo for offline cache:', error);
        }
      }

      try {
        const cachedPhoto = await getTaskPhoto(userId, url);
        if (cachedPhoto) {
          if (active) showBlob(cachedPhoto);
          return;
        }
      } catch (error) {
        console.error('Failed to read cached task photo:', error);
      }

      if (active) {
        if (navigator.onLine) setImageSource(url);
        else setIsUnavailable(true);
      }
    };

    void loadImage().catch((error: unknown) => {
      console.error('Failed to load task photo:', error);
      if (active) setIsUnavailable(true);
    });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [url, userId]);

  if (isUnavailable) {
    return (
      <div
        className={`${className} flex items-center justify-center bg-muted text-center text-xs text-foreground`}
        role="img"
        aria-label={`${alt} tidak tersedia offline`}
      >
        Foto belum tersedia offline
      </div>
    );
  }

  if (!imageSource) {
    return <div className={`${className} animate-pulse bg-muted`} aria-label="Memuat foto" />;
  }

  return (
    <img
      src={imageSource}
      alt={alt}
      className={className}
      onError={() => {
        if (!navigator.onLine) setIsUnavailable(true);
      }}
    />
  );
}
