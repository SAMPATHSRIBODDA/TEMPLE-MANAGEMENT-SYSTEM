import { useEffect } from 'react';
import { useAuthStore } from '../store/authStore';

// Role-based timeout limits:
// Temple Admin & Accountant: 1 day (24 hours)
// Counter Staff: 2 hours
const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const TWO_HOURS_MS = 2 * 60 * 60 * 1000;

export const useSessionTimeout = () => {
  const { isAuthenticated, user, logout } = useAuthStore();

  useEffect(() => {
    if (!isAuthenticated || !user) return;

    // Determine session duration based on role
    const isCounter = user.role === 'Counter' || user.backendRole === 'Counter Staff';
    const timeoutDuration = isCounter ? TWO_HOURS_MS : ONE_DAY_MS;

    let timeoutId: NodeJS.Timeout;

    const resetTimer = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        console.warn(
          `[Session Timeout] Session expired for ${user.role} after ${isCounter ? '2 hours' : '24 hours'} of inactivity.`
        );
        logout();
      }, timeoutDuration);
    };

    // Listen to user activity events
    const events = ['mousemove', 'keydown', 'mousedown', 'touchstart', 'scroll'];
    events.forEach((event) => window.addEventListener(event, resetTimer, { passive: true }));

    // Initialize timer
    resetTimer();

    return () => {
      clearTimeout(timeoutId);
      events.forEach((event) => window.removeEventListener(event, resetTimer));
    };
  }, [isAuthenticated, user, logout]);
};

