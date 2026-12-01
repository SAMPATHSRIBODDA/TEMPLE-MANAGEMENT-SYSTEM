import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface User {
  id: string;
  name: string;
  email?: string;
  role: 'Admin' | 'Accountant' | 'Counter';
  backendRole?: string;
  templeId?: string | null;
}

interface AuthState {
  isAuthenticated: boolean;
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  shift: string | null;
  counterNumber: string | null;
  login: (
    user: User,
    shift?: string,
    counterNumber?: string,
    tokens?: { accessToken: string; refreshToken: string }
  ) => void;
  setTokens: (accessToken: string, refreshToken: string) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      isAuthenticated: false,
      user: null,
      accessToken: null,
      refreshToken: null,
      shift: null,
      counterNumber: null,

      login: (user, shift, counterNumber, tokens) =>
        set({
          isAuthenticated: true,
          user,
          shift: shift || null,
          counterNumber: counterNumber || null,
          accessToken: tokens?.accessToken || null,
          refreshToken: tokens?.refreshToken || null,
        }),

      setTokens: (accessToken, refreshToken) => set({ accessToken, refreshToken }),

      logout: () =>
        set({
          isAuthenticated: false,
          user: null,
          accessToken: null,
          refreshToken: null,
          shift: null,
          counterNumber: null,
        }),
    }),
    {
      name: 'auth-storage',
    }
  )
);
