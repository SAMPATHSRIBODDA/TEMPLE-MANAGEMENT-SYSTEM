import { useEffect, useRef } from 'react';
import { socket, connectSocket } from '../services/socket';

export const GLOBAL_REFRESH_EVENT = 'tirtha:global-refresh';

/**
 * Dispatch a global manual refresh across the currently mounted screen & dashboard store.
 */
export function triggerGlobalRefresh() {
  window.dispatchEvent(new CustomEvent(GLOBAL_REFRESH_EVENT, { detail: { timestamp: Date.now() } }));
}

/**
 * Subscribe a screen/component to:
 * 1) Real-time Socket.IO events ('DASHBOARD_UPDATE' and 'DATA_UPDATED')
 * 2) Header Refresh button clicks ('tirtha:global-refresh')
 */
export function useRealtimeSync(onRefresh: () => void, modules?: string[]) {
  const callbackRef = useRef(onRefresh);
  callbackRef.current = onRefresh;

  const modulesKey = modules ? modules.join(',') : '';

  useEffect(() => {
    connectSocket();

    const handleSocketUpdate = (payload?: { module?: string }) => {
      if (modules && modules.length > 0 && payload?.module && !modules.includes(payload.module)) {
        return;
      }
      callbackRef.current();
    };

    const handleManualRefresh = () => {
      callbackRef.current();
    };

    socket.on('DASHBOARD_UPDATE', handleSocketUpdate);
    socket.on('DATA_UPDATED', handleSocketUpdate);
    window.addEventListener(GLOBAL_REFRESH_EVENT, handleManualRefresh);

    return () => {
      socket.off('DASHBOARD_UPDATE', handleSocketUpdate);
      socket.off('DATA_UPDATED', handleSocketUpdate);
      window.removeEventListener(GLOBAL_REFRESH_EVENT, handleManualRefresh);
    };
  }, [modulesKey]);
}
