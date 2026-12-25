import { createContext, useCallback, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import {
  getLocalStorageItem,
  removeLocalStorageItem,
  setLocalStorageItem,
  STORAGE_KEYS,
} from '../helper/storage.helper';
import { authService } from '../services/auth.service';
import type { LoginRequest, RegisterRequest, UserProfile } from '../types/auth.types';

export interface AuthContextValue {
  user: UserProfile | null;
  token: string | null;
  loading: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isLeaderOrAdmin: boolean;
  login: (payload: LoginRequest) => Promise<UserProfile>;
  loginWithGoogle: (credential: string, role?: string) => Promise<UserProfile>;
  register: (payload: RegisterRequest) => Promise<UserProfile>;
  refreshUser: () => Promise<void>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => getLocalStorageItem(STORAGE_KEYS.TOKEN));
  const [user, setUser] = useState<UserProfile | null>(() => {
    const raw = getLocalStorageItem(STORAGE_KEYS.USER);
    if (!raw) {
      return null;
    }
    try {
      return JSON.parse(raw) as UserProfile;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState<boolean>(Boolean(getLocalStorageItem(STORAGE_KEYS.TOKEN)));

  const persistSession = useCallback((nextToken: string, nextUser: UserProfile) => {
    setToken(nextToken);
    setUser(nextUser);
    setLocalStorageItem(STORAGE_KEYS.TOKEN, nextToken);
    setLocalStorageItem(STORAGE_KEYS.USER, JSON.stringify(nextUser));
  }, []);

  const clearLocalSession = useCallback(() => {
    setToken(null);
    setUser(null);
    removeLocalStorageItem(STORAGE_KEYS.TOKEN);
    removeLocalStorageItem(STORAGE_KEYS.USER);
  }, []);

  const logout = useCallback(() => {
    void authService.logout().catch(() => undefined);
    clearLocalSession();
  }, [clearLocalSession]);

  const refreshUser = useCallback(async () => {
    const currentToken = getLocalStorageItem(STORAGE_KEYS.TOKEN);
    try {
      const profile = await authService.getMe();
      setUser(profile);
      setLocalStorageItem(STORAGE_KEYS.USER, JSON.stringify(profile));
    } catch {
      if (currentToken) {
        clearLocalSession();
      }
    } finally {
      setLoading(false);
    }
  }, [clearLocalSession]);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = useCallback(
    async (payload: LoginRequest): Promise<UserProfile> => {
      const result = await authService.login(payload);
      persistSession(result.token, result.user);
      return result.user;
    },
    [persistSession],
  );

  const loginWithGoogle = useCallback(
    async (credential: string, role?: string): Promise<UserProfile> => {
      const result = await authService.googleLogin(credential, role);
      persistSession(result.token, result.user);
      return result.user;
    },
    [persistSession],
  );

  const register = useCallback(
    async (payload: RegisterRequest): Promise<UserProfile> => {
      const result = await authService.register(payload);
      persistSession(result.token, result.user);
      return result.user;
    },
    [persistSession],
  );

  const role = user?.role;
  const isAdmin = role === 'admin';
  const isLeaderOrAdmin = role === 'admin' || role === 'scouter_leader';

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user),
        isAdmin,
        isLeaderOrAdmin,
        login,
        loginWithGoogle,
        register,
        refreshUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
