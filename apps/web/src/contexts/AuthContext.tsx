import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../lib/api';

export interface AuthUser {
  id: string;
  email: string;
  mobile?: string | null;
  primaryRole: 'CITIZEN' | 'AUTHORITY' | 'DISTRICT_ADMIN' | 'SUPER_ADMIN';
  preferredLanguage: 'en' | 'hi';
  fullName: string;
  address?: string | null;
  district?: { id: string; code: string; nameEn: string; nameHi: string; slug: string } | null;
  department?: { id: string; code: string; nameEn: string; nameHi: string } | null;
  sessionId?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  refreshUser: () => Promise<void>;
  setUser: React.Dispatch<React.SetStateAction<AuthUser | null>>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  refreshUser: async () => {},
  setUser: () => {},
  logout: async () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const { i18n } = useTranslation();

  const refreshUser = useCallback(async () => {
    try {
      const resp = await api.get('/auth/me');
      const u = resp.data?.data as AuthUser;
      setUser(u);
      if (u?.preferredLanguage && (u.preferredLanguage === 'en' || u.preferredLanguage === 'hi')) {
        const hasSavedLang =
          typeof window !== 'undefined' && typeof window.localStorage?.getItem === 'function'
            ? window.localStorage.getItem('ns_lang')
            : null;
        if (!hasSavedLang) {
          i18n.changeLanguage(u.preferredLanguage);
        }
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [i18n]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, refreshUser, setUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
