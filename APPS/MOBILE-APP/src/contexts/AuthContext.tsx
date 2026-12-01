import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL } from '../config/api';

interface AuthUser {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  templeId?: string;
  role?: any;
  profileImage?: string;
}

interface AuthContextType {
  isAuthenticated: boolean;
  isInitializing: boolean;
  user: AuthUser | null;
  accessToken: string | null;
  login: (email: string, password: string) => Promise<{ ok: boolean; message?: string }>;
  loginWithGoogle: (googleUser: {
    email: string;
    firstName?: string;
    lastName?: string;
    phone?: string;
    photoUrl?: string;
    googleId?: string;
    clientId?: string;
  }) => Promise<{ ok: boolean; message?: string }>;
  register: (payload: { firstName: string; lastName: string; email: string; phone: string; password: string }) => Promise<{ ok: boolean; message?: string }>;
  logout: () => Promise<void>;
}

const STORAGE_KEYS = {
  USER: 'tirtha_user_session',
  ACCESS_TOKEN: 'tirtha_access_token',
  REFRESH_TOKEN: 'tirtha_refresh_token',
};

const AuthContext = createContext<AuthContextType>({
  isAuthenticated: false,
  isInitializing: true,
  user: null,
  accessToken: null,
  login: async () => ({ ok: false }),
  loginWithGoogle: async () => ({ ok: false }),
  register: async () => ({ ok: false }),
  logout: async () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);

  // Restore authenticated session on app boot
  useEffect(() => {
    const restoreSession = async () => {
      try {
        const stored = await AsyncStorage.multiGet([
          STORAGE_KEYS.USER,
          STORAGE_KEYS.ACCESS_TOKEN,
        ]);
        const userStr = stored[0][1];
        const token = stored[1][1];

        if (userStr && token) {
          const parsedUser = JSON.parse(userStr);
          setUser(parsedUser);
          setAccessToken(token);
          setIsAuthenticated(true);
        }
      } catch (e) {
        console.warn('Session restore error:', e);
      } finally {
        setIsInitializing(false);
      }
    };

    restoreSession();
  }, []);

  const persistSession = async (userData: AuthUser, token: string, refreshToken?: string) => {
    try {
      const items: [string, string][] = [
        [STORAGE_KEYS.USER, JSON.stringify(userData)],
        [STORAGE_KEYS.ACCESS_TOKEN, token],
      ];
      if (refreshToken) {
        items.push([STORAGE_KEYS.REFRESH_TOKEN, refreshToken]);
      }
      await AsyncStorage.multiSet(items);
    } catch (e) {
      console.warn('Failed to persist session to storage:', e);
    }
  };

  const login = async (email: string, password: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json();
      if (data?.success && data?.data?.accessToken) {
        setUser(data.data.user);
        setAccessToken(data.data.accessToken);
        setIsAuthenticated(true);
        await persistSession(data.data.user, data.data.accessToken, data.data.refreshToken);
        return { ok: true };
      }
      return { ok: false, message: data?.message || 'Invalid credentials' };
    } catch {
      return { ok: false, message: 'Unable to reach server' };
    }
  };

  const loginWithGoogle = async (googleUser: {
    email: string;
    firstName?: string;
    lastName?: string;
    phone?: string;
    photoUrl?: string;
    googleId?: string;
    clientId?: string;
  }) => {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(googleUser),
      });
      const data = await res.json();
      if (data?.success && data?.data?.accessToken) {
        setUser(data.data.user);
        setAccessToken(data.data.accessToken);
        setIsAuthenticated(true);
        await persistSession(data.data.user, data.data.accessToken, data.data.refreshToken);
        return { ok: true };
      }
      return { ok: false, message: data?.message || 'Google sign in failed' };
    } catch {
      return { ok: false, message: 'Unable to reach authentication server' };
    }
  };

  const register = async (payload: { firstName: string; lastName: string; email: string; phone: string; password: string }) => {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data?.success && data?.data?.accessToken) {
        setUser(data.data.user);
        setAccessToken(data.data.accessToken);
        setIsAuthenticated(true);
        await persistSession(data.data.user, data.data.accessToken, data.data.refreshToken);
        return { ok: true };
      }
      return { ok: false, message: data?.message || 'Registration failed' };
    } catch {
      return { ok: false, message: 'Unable to reach server' };
    }
  };

  const logout = async () => {
    try {
      await AsyncStorage.multiRemove([
        STORAGE_KEYS.USER,
        STORAGE_KEYS.ACCESS_TOKEN,
        STORAGE_KEYS.REFRESH_TOKEN,
      ]);
    } catch (e) {
      console.warn('Logout storage error:', e);
    } finally {
      setIsAuthenticated(false);
      setUser(null);
      setAccessToken(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        isInitializing,
        user,
        accessToken,
        login,
        loginWithGoogle,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
