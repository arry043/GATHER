'use client';

import * as React from 'react';
import type { AuthUser, LoginInput, RegisterInput } from '@gather/shared';
import { ApiError, apiFetch } from '@/lib/api-client';

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  sessionExpired: boolean;
  refreshUser: () => Promise<AuthUser | null>;
  login: (input: LoginInput) => Promise<AuthUser>;
  register: (input: RegisterInput) => Promise<AuthUser>;
  logout: () => Promise<void>;
  switchOrganization: (organizationId: string) => Promise<AuthUser>;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [sessionExpired, setSessionExpired] = React.useState(false);

  const refreshUser = React.useCallback(async (): Promise<AuthUser | null> => {
    try {
      const res = await apiFetch<{ user: AuthUser }>('/auth/me');
      setUser(res.user);
      setSessionExpired(false);
      return res.user;
    } catch (error) {
      if (error instanceof ApiError && error.statusCode === 401) {
        setUser((prev) => {
          if (prev !== null) setSessionExpired(true);
          return null;
        });
        return null;
      }
      setUser(null);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = React.useCallback(async (input: LoginInput): Promise<AuthUser> => {
    const res = await apiFetch<{ user: AuthUser }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    setUser(res.user);
    setSessionExpired(false);
    return res.user;
  }, []);

  const register = React.useCallback(async (input: RegisterInput): Promise<AuthUser> => {
    const res = await apiFetch<{ user: AuthUser }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    setUser(res.user);
    setSessionExpired(false);
    return res.user;
  }, []);

  const logout = React.useCallback(async (): Promise<void> => {
    try {
      await apiFetch<{ loggedOut: boolean }>('/auth/logout', { method: 'POST' });
    } finally {
      setUser(null);
      setSessionExpired(false);
    }
  }, []);

  const switchOrganization = React.useCallback(
    async (organizationId: string): Promise<AuthUser> => {
      const res = await apiFetch<{ user: AuthUser }>('/auth/switch-organization', {
        method: 'POST',
        body: JSON.stringify({ organizationId }),
      });
      setUser(res.user);
      return res.user;
    },
    [],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        sessionExpired,
        refreshUser,
        login,
        register,
        logout,
        switchOrganization,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
