import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { AuthUser } from '../types';

export interface DemoPersona {
  id: string;
  label: string;
  badge: string;
  description: string;
  user: AuthUser;
}

export const DEMO_PERSONAS: DemoPersona[] = [
  {
    id: 'active-aiman',
    label: 'Aiman Hakim bin Roslan',
    badge: 'Aktif • 5/6 Sesi Hadir',
    description: 'Pakej Penuh Siri 01 Aktif, Kelas Live Terbuka & Sijil Layak Dimuat Turun',
    user: {
      email: 'aiman.hakim@gmail.com',
      name: 'Aiman Hakim bin Roslan',
      isDemo: true,
    },
  },
  {
    id: 'pending-nurul',
    label: 'Nurul Izzah binti Azman',
    badge: 'Menunggu Pengesahan',
    description: 'Baru mendaftar & menunggu pengesahan resit oleh Cikgu Hafreez',
    user: {
      email: 'nurul.izzah@gmail.com',
      name: 'Nurul Izzah binti Azman',
      isDemo: true,
    },
  },
  {
    id: 'unregistered-danial',
    label: 'Danial Fikri (Belum Berdaftar)',
    badge: 'Belum Mendaftar',
    description: 'Akaun Google baharu untuk uji paparan terkunci & pendaftaran',
    user: {
      email: 'danial.fikri@gmail.com',
      name: 'Danial Fikri',
      isDemo: true,
    },
  },
  {
    id: 'admin-cikguhafreez',
    label: 'Cikgu Hafreez (Admin)',
    badge: 'Pusat Kawalan Admin',
    description: 'Sahkan bayaran, urus pautan Meet/PDF/Rakaman & semak kehadiran',
    user: {
      email: 'cikguhafreez@gmail.com',
      name: 'Cikgu Hafreez',
      isDemo: true,
    },
  },
];

interface StoredAuth {
  token: string;
  user: AuthUser;
}

const STORAGE_KEY = 'akademi_kimia_auth_v1';

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isGoogleOAuthEnabled: boolean;
  isAdminEmailHint: boolean;
  loginWithDemoPersona: (user: AuthUser) => void;
  loginWithGoogleCredential: (credential: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function decodeJwtPayload(jwt: string): Record<string, unknown> | null {
  try {
    const parts = jwt.split('.');
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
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

export function AuthProvider({ children }: { children: ReactNode }) {
  const googleClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined) || '';
  const isGoogleOAuthEnabled = Boolean(googleClientId.trim());

  const [auth, setAuth] = useState<StoredAuth | null>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as StoredAuth;
      if (parsed?.token && parsed?.user?.email) {
        return parsed;
      }
      return null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (auth) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(auth));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, [auth]);

  const loginWithDemoPersona = useCallback((user: AuthUser) => {
    const cleanEmail = user.email.trim().toLowerCase();
    const cleanName = user.name.trim() || cleanEmail.split('@')[0];
    const token = `demo:${cleanEmail}|${cleanName}`;
    setAuth({
      token,
      user: {
        email: cleanEmail,
        name: cleanName,
        isDemo: true,
      },
    });
  }, []);

  const loginWithGoogleCredential = useCallback((credential: string) => {
    const payload = decodeJwtPayload(credential);
    if (!payload || typeof payload.email !== 'string') {
      throw new Error('Token log masuk Google tidak sah.');
    }
    setAuth({
      token: credential,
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
      loginWithDemoPersona,
      loginWithGoogleCredential,
      logout,
    }),
    [
      auth,
      isGoogleOAuthEnabled,
      isAdminEmailHint,
      loginWithDemoPersona,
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
