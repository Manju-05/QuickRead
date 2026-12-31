'use client';

import { useEffect, useState } from 'react';

/**
 * Tracks browser online/offline state cleanly for graceful image loading
 * and offline-aware feed refreshes on mobile networks.
 */
export function useNetworkStatus(): boolean {
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    const sync = () => {
      setIsOnline(typeof navigator !== 'undefined' ? navigator.onLine : true);
    };
    queueMicrotask(sync);
    window.addEventListener('online', sync);
    window.addEventListener('offline', sync);
    return () => {
      window.removeEventListener('online', sync);
      window.removeEventListener('offline', sync);
    };
  }, []);

  return isOnline;
}
