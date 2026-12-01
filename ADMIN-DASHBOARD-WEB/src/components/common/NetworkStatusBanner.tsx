import React, { useState, useEffect } from 'react';
import { WifiOff, Wifi, RefreshCw } from 'lucide-react';

export const NetworkStatusBanner: React.FC = () => {
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [wasOffline, setWasOffline] = useState<boolean>(false);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setWasOffline(true);
      const timer = setTimeout(() => setWasOffline(false), 3500);
      return () => clearTimeout(timer);
    };

    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (!isOnline) {
    return (
      <div className="bg-[#652D27] text-[#FAF7EF] px-4 py-2 text-xs font-semibold flex items-center justify-between shadow-md border-b border-[#C69A45]/40 animate-in slide-in-from-top duration-200 sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <WifiOff className="w-4 h-4 text-[#C69A45] animate-pulse" />
          <span>You are currently offline. Operations may be delayed until connection is restored.</span>
        </div>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#FAF7EF] text-[#652D27] font-bold text-[11px] hover:bg-white transition-colors"
        >
          <RefreshCw className="w-3 h-3" />
          Retry
        </button>
      </div>
    );
  }

  if (wasOffline) {
    return (
      <div className="bg-emerald-700 text-white px-4 py-2 text-xs font-semibold flex items-center gap-2 shadow-md animate-in slide-in-from-top duration-200 sticky top-0 z-50">
        <Wifi className="w-4 h-4 text-emerald-200" />
        <span>Connection restored. Back online.</span>
      </div>
    );
  }

  return null;
};
