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
  const [forceShowGoogleInApp, setForceShowGoogleInApp] = useState(false);
  const inApp = useMemo(() => detectInAppBrowser(), []);

  useEffect(() => {
    if (open) {
      setForceShowGoogleInApp(false);
    }
  }, [open]);

  const showInAppGate = inApp.isInApp && !forceShowGoogleInApp;

  useEffect(() => {
    if (!open || !isGoogleOAuthEnabled || showInAppGate) return;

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
    showInAppGate,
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

        {showInAppGate ? (
          <div className="rounded-2xl border border-amber-300 bg-amber-50/95 p-5 text-amber-950 shadow-sm">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-500 text-white shadow-sm">
                <Smartphone className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-base font-extrabold text-[#0F172A]">
                  Buka di Pelayar Utama untuk Log Masuk
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-amber-900">
                  Anda sedang menggunakan pelayar dalaman <strong>{inApp.appName}</strong>.
                  Google menyekat log masuk Gmail di dalam aplikasi ini demi keselamatan akaun
                  anda.
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-2.5">
              {inApp.chromeIntentUrl && (
                <a
                  href={inApp.chromeIntentUrl}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-4 py-3 text-sm font-extrabold text-white shadow-md shadow-blue-600/20 hover:bg-blue-700"
                >
                  <ExternalLink className="h-4 w-4" />
                  Buka Terus di Google Chrome
                </a>
              )}
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(window.location.href);
                    showToast('Pautan portal disalin! Buka Chrome atau Safari dan tampal.', 'success');
                  } catch {
                    showToast('Sila salin pautan dari bar alamat dan buka di Chrome/Safari.', 'info');
                  }
                }}
                className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition ${
                  inApp.chromeIntentUrl
                    ? 'border border-amber-300 bg-white text-amber-950 hover:bg-amber-100/50'
                    : 'bg-[#0F172A] text-white shadow-md hover:bg-slate-800'
                }`}
              >
                <Copy className="h-4 w-4" />
                Salin Pautan &amp; Buka di {inApp.isIOS ? 'Safari / Chrome' : 'Chrome'}
              </button>
            </div>

            <div className="mt-3.5 rounded-xl bg-white/80 p-3 text-[11px] leading-relaxed text-slate-700">
              <p className="font-bold text-[#0F172A]">Cara Pantas:</p>
              <p className="mt-0.5">
                Tekan ikon menu <strong>⋮</strong> / <strong>•••</strong> atau ikon kompas di
                penjuru skrin {inApp.appName}, kemudian pilih{' '}
                <strong>Open in Browser / Open in Safari / Open in Chrome</strong>.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setForceShowGoogleInApp(true)}
              className="mt-3 block w-full text-center text-[11px] font-semibold text-slate-500 underline hover:text-slate-800"
            >
              Saya ingin cuba teruskan di pelayar ini juga →
            </button>
          </div>
        ) : isGoogleOAuthEnabled ? (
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
