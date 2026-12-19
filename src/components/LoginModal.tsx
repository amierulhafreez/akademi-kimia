import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Copy, ExternalLink, ShieldCheck, Smartphone, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { detectInAppBrowser } from '../lib/browserEnv';
import { useToast } from './Toast';

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (cfg: {
            client_id: string;
            itp_support?: boolean;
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
  const [gsiReady, setGsiReady] = useState(false);
  const inApp = useMemo(() => detectInAppBrowser(), []);

  useEffect(() => {
    if (!open || !isGoogleOAuthEnabled) return;

    let cancelled = false;
    let attempts = 0;

    const tryInitGoogle = () => {
      if (cancelled || !googleBtnRef.current) return false;
      if (!window.google?.accounts?.id) return false;

      window.google.accounts.id.initialize({
        client_id: googleClientId,
        itp_support: true,
        callback: async (response) => {
          try {
            await loginWithGoogleCredential(response.credential);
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

      const targetWidth = Math.min(320, Math.max(220, window.innerWidth - 96));
      googleBtnRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'outline',
        size: 'large',
        width: targetWidth,
        text: 'signin_with',
        shape: 'pill',
      });
      setGsiReady(true);
      return true;
    };

    if (tryInitGoogle()) return;

    const timer = window.setInterval(() => {
      attempts += 1;
      if (tryInitGoogle() || attempts >= 30) {
        window.clearInterval(timer);
      }
    }, 200);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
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
            Portal Pelajar Akademi Kimia
          </span>
          <h2 className="mt-2.5 text-2xl font-extrabold text-[#0F172A]">
            Log Masuk Akademi Kimia
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Gunakan Emel Gmail yang didaftarkan untuk mengakses kelas Google Meet, modul PDF,
            rakaman ulangan dan sijil penyertaan.
          </p>
        </div>

        {inApp.isInApp && (
          <div className="mb-4 rounded-2xl border border-amber-300 bg-amber-50/90 p-3.5 text-xs text-amber-950">
            <div className="flex items-start gap-2">
              <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" />
              <div>
                <p className="font-extrabold">
                  Anda menggunakan pelayar dalam {inApp.appName}
                </p>
                <p className="mt-1 leading-relaxed text-amber-900">
                  Demi keselamatan, Google hanya membenarkan log masuk Gmail melalui{' '}
                  <strong>Google Chrome</strong> atau <strong>Safari</strong>.
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {inApp.chromeIntentUrl && (
                    <a
                      href={inApp.chromeIntentUrl}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#0F172A] px-3 py-1.5 text-[11px] font-bold text-white"
                    >
                      <ExternalLink className="h-3 w-3" />
                      Buka di Chrome
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(window.location.href);
                      showToast('Pautan disalin! Tampal di Chrome atau Safari.', 'success');
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-[11px] font-bold text-amber-950"
                  >
                    <Copy className="h-3 w-3" />
                    Salin Pautan
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {isGoogleOAuthEnabled ? (
          <div className="rounded-2xl border border-slate-200 bg-white/90 p-5 text-center">
            <div ref={googleBtnRef} className="flex min-h-[44px] items-center justify-center" />
            {!gsiReady && (
              <p className="mt-2 text-[11px] text-slate-500">
                Memuatkan butang Log Masuk Google...
              </p>
            )}
            <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
              Tip: Jika tetingkap log masuk Google keluar skrin kosong/putih, sila buka laman ini
              di <strong>Google Chrome</strong> atau <strong>Safari</strong> (bukan dalam WhatsApp/Telegram) dan pastikan <em>Pop-ups</em> dibenarkan.
            </p>
          </div>
        ) : (
          <div className="rounded-2xl border border-red-200 bg-red-50/80 p-4 text-xs text-red-900">
            <p className="font-bold">Log Masuk Belum Tersedia</p>
            <p className="mt-1 text-red-800">
              Sila hubungi pentadbir Akademi Kimia untuk mengaktifkan akses log masuk.
            </p>
          </div>
        )}
      </motion.div>
    </div>
  );
}
