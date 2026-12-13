import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Mail, ShieldCheck, Sparkles, User, X } from 'lucide-react';
import { DEMO_PERSONAS, useAuth } from '../context/AuthContext';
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
  const { isGoogleOAuthEnabled, loginWithDemoPersona, loginWithGoogleCredential, user } =
    useAuth();
  const { showToast } = useToast();
  const googleBtnRef = useRef<HTMLDivElement | null>(null);
  const [customGmail, setCustomGmail] = useState('');
  const [customName, setCustomName] = useState('');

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
      width: 340,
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

  const handleSelectPersona = (personaUser: { email: string; name: string }) => {
    loginWithDemoPersona({ ...personaUser, isDemo: true });
    showToast(`Log masuk sebagai ${personaUser.name}`, 'success');
    onClose();
    onSuccess?.();
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const email = customGmail.trim().toLowerCase();
    if (!email || !email.includes('@')) {
      showToast('Sila masukkan alamat Emel Gmail yang sah.', 'error');
      return;
    }
    handleSelectPersona({
      email,
      name: customName.trim() || email.split('@')[0],
    });
  };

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
        className="glass-card relative max-h-[90vh] w-full max-w-lg overflow-y-auto p-6 sm:p-7"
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
          <div className="mb-6 rounded-2xl border border-slate-200 bg-white/80 p-4 text-center">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Log Masuk Akaun Google Rasmi
            </p>
            <div ref={googleBtnRef} className="flex justify-center" />
          </div>
        ) : (
          <div className="mb-5 rounded-2xl border border-amber-200 bg-amber-50/80 p-3.5 text-xs text-amber-900">
            <p className="font-bold">Mod Pratonton Demo Aktif</p>
            <p className="mt-0.5 text-amber-800">
              `VITE_GOOGLE_CLIENT_ID` belum ditetapkan. Pilih profil demo di bawah atau masukkan
              Emel Gmail pelajar yang baru anda daftarkan untuk menguji aliran portal.
            </p>
          </div>
        )}

        <div className="space-y-2.5">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Pilih Akaun Demo Pantas
          </p>
          {DEMO_PERSONAS.map((persona) => {
            const selected = user?.email === persona.user.email;
            return (
              <button
                key={persona.id}
                type="button"
                onClick={() => handleSelectPersona(persona.user)}
                className={`flex w-full items-start justify-between gap-3 rounded-2xl border p-3.5 text-left transition ${
                  selected
                    ? 'border-[#2563EB] bg-blue-50/70'
                    : 'border-slate-200/90 bg-white/80 hover:border-slate-300 hover:bg-white'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0F172A] text-white">
                    {persona.id.startsWith('admin') ? (
                      <Sparkles className="h-4 w-4 text-[#F59E0B]" />
                    ) : (
                      <User className="h-4 w-4" />
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#0F172A]">{persona.label}</p>
                    <p className="text-xs text-slate-500">{persona.user.email}</p>
                    <p className="mt-1 text-xs text-slate-600">{persona.description}</p>
                  </div>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      persona.id.startsWith('active')
                        ? 'bg-emerald-100 text-emerald-700'
                        : persona.id.startsWith('pending')
                          ? 'bg-amber-100 text-amber-800'
                          : persona.id.startsWith('admin')
                            ? 'bg-slate-900 text-[#F59E0B]'
                            : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {persona.badge}
                  </span>
                  {selected && <CheckCircle2 className="h-4 w-4 text-[#2563EB]" />}
                </div>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleCustomSubmit} className="mt-5 border-t border-slate-200/80 pt-4">
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
            Atau Uji Dengan Emel Gmail Sendiri
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            <input
              type="text"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder="Nama Pelajar (pilihan)"
              className="glass-input rounded-xl px-3 py-2 text-sm"
            />
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="email"
                value={customGmail}
                onChange={(e) => setCustomGmail(e.target.value)}
                placeholder="pelajar@gmail.com"
                className="glass-input w-full rounded-xl py-2 pl-9 pr-3 text-sm"
              />
            </div>
          </div>
          <button
            type="submit"
            className="mt-2.5 w-full rounded-xl bg-[#0F172A] py-2.5 text-sm font-bold text-white transition hover:bg-slate-800"
          >
            Teruskan Dengan Emel Ini
          </button>
        </form>
      </motion.div>
    </div>
  );
}
