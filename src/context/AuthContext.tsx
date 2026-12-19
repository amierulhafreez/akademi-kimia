import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { createAppSession } from '../lib/api';
import type { AuthUser } from '../types';

interface StoredAuth {
  token: string;
  user: AuthUser;
  expiresAt?: number;
}

const STORAGE_KEY = 'akademi_kimia_auth_v1';

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isGoogleOAuthEnabled: boolean;
  isAdminEmailHint: boolean;
  loginWithGoogleCredential: (credential: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function decodeBase64UrlJson(segment: string): Record<string, unknown> | null {
  try {
    const base64 = segment.replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => `%${`00${c.charCodeAt(0).toString(16)}`.slice(-2)}`)
        .join(''),
    );
    return JSON.parse(json) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function decodeJwtPayload(jwt: string): Record<string, unknown> | null {
  const parts = jwt.split('.');
  if (parts.length < 2) return null;
  return decodeBase64UrlJson(parts[1]);
}

function isStoredAuthExpired(stored: StoredAuth): boolean {
  const nowSec = Math.floor(Date.now() / 1000);
  if (stored.expiresAt && stored.expiresAt <= Date.now()) {
    return true;
  }
  const payload = decodeJwtPayload(stored.token);
  if (payload && typeof payload.exp === 'number' && payload.exp <= nowSec) {
    return true;
  }
  return false;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const googleClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined) || '';
  const isGoogleOAuthEnabled = Boolean(googleClientId.trim());

  const [auth, setAuth] = useState<StoredAuth | null>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as StoredAuth;
      if (
        parsed?.token &&
        !parsed.token.startsWith('demo:') &&
        parsed?.user?.email &&
        !isStoredAuthExpired(parsed)
      ) {
        return parsed;
      }
      localStorage.removeItem(STORAGE_KEY);
      return null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    try {
      if (auth) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(auth));
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota/security errors in restricted WebViews
    }
  }, [auth]);

  useEffect(() => {
    const handleExpired = () => {
      setAuth(null);
    };
    window.addEventListener('akademi:session-expired', handleExpired);
    return () => window.removeEventListener('akademi:session-expired', handleExpired);
  }, []);

  const loginWithGoogleCredential = useCallback(async (credential: string) => {
    const payload = decodeJwtPayload(credential);
    if (!payload || typeof payload.email !== 'string') {
      throw new Error('Token log masuk Google tidak sah.');
    }

    try {
      const session = await createAppSession(credential);
      setAuth({
        token: session.token,
        expiresAt: session.expiresAt,
        user: session.user,
      });
    } catch {
      // Fallback to raw credential if session exchange endpoint is temporarily unreachable
      const expMs = typeof payload.exp === 'number' ? payload.exp * 1000 : undefined;
      setAuth({
        token: credential,
        expiresAt: expMs,
        user: {
          email: payload.email.toLowerCase(),
          name:
            typeof payload.name === 'string'
              ? payload.name
              : payload.email.split('@')[0],
          picture: typeof payload.picture === 'string' ? payload.picture : undefined,
          isDemo: false,
        },
      });
    }
  }, []);

  const logout = useCallback(() => {
    setAuth(null);
  }, []);

  const isAdminEmailHint = useMemo(() => {
    const email = auth?.user?.email?.toLowerCase() || '';
    return (
      email === 'amierulhafreez@gmail.com' ||
      email === 'cikguhafreez@gmail.com' ||
      email === 'admin@cikguhafreez.my'
    );
  }, [auth]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: auth?.user ?? null,
      token: auth?.token ?? null,
      isGoogleOAuthEnabled,
      isAdminEmailHint,
      loginWithGoogleCredential,
      logout,
    }),
    [
      auth,
      isGoogleOAuthEnabled,
      isAdminEmailHint,
      loginWithGoogleCredential,
      logout,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth mesti digunakan di dalam AuthProvider.');
  }
  return ctx;
}
