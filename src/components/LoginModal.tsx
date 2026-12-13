import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from './Toast';

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (cfg: {
            client_id: string;
            callback: (res: { credential: string }) => void;
          }) => void;
          renderButton: (el: HTMLElement, options: Record<string, unknown>) => void;
        };
      };
    };
  }
}

interface LoginModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function LoginModal({ open, onClose, onSuccess }: LoginModalProps) {
  const { isGoogleOAuthEnabled, loginWithGoogleCredential } = useAuth();
  const { showToast } = useToast();
  const googleBtnRef = useRef<HTMLDivElement | null>(null);

  const googleClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined) || '';

  useEffect(() => {
    if (!open || !isGoogleOAuthEnabled || !googleBtnRef.current) return;
    if (!window.google?.accounts?.id) return;

    window.google.accounts.id.initialize({
      client_id: googleClientId,
      callback: (response) => {
        try {
          loginWithGoogleCredential(response.credential);
          showToast('Berjaya log masuk menggunakan akaun Google.', 'success');
          onClose();
          onSuccess?.();
        } catch (err) {
          showToast(
            err instanceof Error ? err.message : 'Gagal mengesahkan akaun Google.',
            'error',
          );
        }
      },
    });

    googleBtnRef.current.innerHTML = '';
    window.google.accounts.id.renderButton(googleBtnRef.current, {
      theme: 'outline',
      size: 'large',
      width: 320,
      text: 'signin_with',
      shape: 'pill',
    });
  }, [
    open,
    isGoogleOAuthEnabled,
    googleClientId,
    loginWithGoogleCredential,
    onClose,
    onSuccess,
    showToast,
  ]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Log Masuk Akademi Kimia"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-sm"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="glass-card relative w-full max-w-md p-6 sm:p-7"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
          aria-label="Tutup modal log masuk"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-[#2563EB]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Google OAuth 2.0 Portal Pelajar
          </span>
          <h2 className="mt-2.5 text-2xl font-extrabold text-[#0F172A]">
            Log Masuk Akademi Kimia
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Gunakan Emel Gmail yang didaftarkan untuk mengakses kelas Google Meet, modul PDF,
            rakaman ulangan dan sijil penyertaan.
          </p>
        </div>

        {isGoogleOAuthEnabled ? (
          <div className="rounded-2xl border border-slate-200 bg-white/90 p-5 text-center">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Log Masuk Akaun Google Rasmi
            </p>
            <div ref={googleBtnRef} className="flex justify-center" />
          </div>
        ) : (
          <div className="rounded-2xl border border-red-200 bg-red-50/80 p-4 text-xs text-red-900">
            <p className="font-bold">Google OAuth Belum Dikonfigurasi</p>
            <p className="mt-1 text-red-800">
              Tetapkan `VITE_GOOGLE_CLIENT_ID` di dalam fail persekitaran untuk mengaktifkan
              log masuk Google.
            </p>
          </div>
        )}
      </motion.div>
    </div>
  );
}
