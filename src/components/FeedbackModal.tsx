import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  MessageSquareQuote,
  Send,
  Star,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface FeedbackModalProps {
  open: boolean;
  onClose: () => void;
}

const FEEDBACK_CATEGORIES = [
  'Cadangan Penambahbaikan',
  'Masalah Pendaftaran / Portal',
  'Kandungan Kelas & Modul',
  'Pujian & Penghargaan',
];

const FEEDBACK_ENDPOINT = 'https://mytutorkimia.cikguhafreez.my/api/feedback';

export function FeedbackModal({ open, onClose }: FeedbackModalProps) {
  const { user } = useAuth();

  const [nama, setNama] = useState('');
  const [role, setRole] = useState<'pelajar' | 'waris' | 'guru'>('pelajar');
  const [tingkatan, setTingkatan] = useState<'3' | '4' | '5'>('4');
  const [sekolah, setSekolah] = useState('');
  const [kategori, setKategori] = useState(FEEDBACK_CATEGORIES[0]);
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [mesej, setMesej] = useState('');
  const [hubungan, setHubungan] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (open && user) {
      setNama((prev) => prev || user.name || '');
      setHubungan((prev) => prev || user.email || '');
    }
  }, [open, user]);

  if (!open) return null;

  const handleReset = () => {
    setMesej('');
    setRating(5);
    setKategori(FEEDBACK_CATEGORIES[0]);
    setErrorMessage(null);
    setSubmitted(false);
  };

  const handleClose = () => {
    handleReset();
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!nama.trim()) {
      setErrorMessage('Sila masukkan nama anda.');
      return;
    }
    if (!sekolah.trim()) {
      setErrorMessage('Sila masukkan nama sekolah atau institusi.');
      return;
    }
    if (!mesej.trim()) {
      setErrorMessage('Sila kongsikan maklum balas atau cadangan anda.');
      return;
    }

    setSubmitting(true);

    const combinedMessage = hubungan.trim()
      ? `${mesej.trim()}\n\nHubungan (Emel/Tel): ${hubungan.trim()}`
      : mesej.trim();

    const formLevelLabel =
      role === 'guru'
        ? 'Guru Kimia'
        : role === 'waris'
          ? `Ibu Bapa / Waris (Tingkatan ${tingkatan})`
          : `Tingkatan ${tingkatan}`;

    try {
      const res = await fetch(FEEDBACK_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          appName: 'Akademi Kimia',
          category: kategori,
          senderName: nama.trim(),
          school: sekolah.trim(),
          formLevel: formLevelLabel,
          rating,
          chapterLabel: 'Portal Akademi Kimia',
          message: combinedMessage,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        success?: boolean;
        error?: string;
      };
      if (!res.ok || data.ok === false || data.success === false) {
        setErrorMessage(
          data.error || 'Gagal menghantar maklum balas ke pelayan. Sila cuba sebentar lagi.',
        );
        setSubmitting(false);
        return;
      }

      setSubmitting(false);
      setSubmitted(true);
    } catch {
      setErrorMessage(
        'Ralat rangkaian semasa menghantar maklum balas. Sila pastikan sambungan internet aktif.',
      );
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-3 backdrop-blur-md sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="glass-card relative max-h-[92vh] w-full max-w-xl overflow-y-auto p-6 shadow-2xl sm:p-7">
        <button
          type="button"
          onClick={handleClose}
          aria-label="Tutup borang maklum balas"
          className="absolute right-4 top-4 rounded-full p-2 text-slate-500 transition hover:bg-slate-100 hover:text-[#0F172A]"
        >
          <X className="h-4 w-4" />
        </button>

        {submitted ? (
          <div className="py-6 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-emerald-100 text-emerald-600">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <h3 className="mt-4 text-xl font-extrabold text-[#0F172A]">
              Terima Kasih atas Maklum Balas Anda!
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
              Maklum balas dan penilaian anda telah berjaya dihantar terus kepada{' '}
              <strong>Cikgu Hafreez (Telegram Maklum Balas)</strong>.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2.5">
              <button
                type="button"
                onClick={handleReset}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                Hantar Maklum Balas Lain
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="rounded-xl bg-[#0F172A] px-5 py-2.5 text-xs font-bold text-white hover:bg-slate-800"
              >
                Tutup
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="pr-8">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-[#2563EB]">
                <MessageSquareQuote className="h-3.5 w-3.5" />
                Maklum Balas Akademi Kimia
              </span>
              <h2 className="mt-2 text-xl font-extrabold text-[#0F172A] sm:text-2xl">
                Borang Maklum Balas &amp; Cadangan
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                Maklum balas anda terus dihantar ke Telegram Cikgu Hafreez untuk tindakan pantas.
              </p>
            </div>

            {errorMessage && (
              <div className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-[#DC2626]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Nama Anda *
                </label>
                <input
                  type="text"
                  required
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  placeholder="Contoh: Ahmad Danial / Puan Norazlina"
                  className="glass-input w-full rounded-xl px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Peranan</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as 'pelajar' | 'waris' | 'guru')}
                  className="glass-input w-full rounded-xl px-3.5 py-2 text-sm"
                >
                  <option value="pelajar">Pelajar</option>
                  <option value="waris">Ibu Bapa / Waris</option>
                  <option value="guru">Guru</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Tingkatan {role === 'guru' ? '(Pilihan)' : '*'}
                </label>
                <select
                  value={tingkatan}
                  onChange={(e) => setTingkatan(e.target.value as '3' | '4' | '5')}
                  disabled={role === 'guru'}
                  className="glass-input w-full rounded-xl px-3.5 py-2 text-sm disabled:opacity-50"
                >
                  <option value="3">Tingkatan 3</option>
                  <option value="4">Tingkatan 4</option>
                  <option value="5">Tingkatan 5</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Sekolah / Institusi *
                </label>
                <input
                  type="text"
                  required
                  value={sekolah}
                  onChange={(e) => setSekolah(e.target.value)}
                  placeholder="Contoh: MRSM Bagan Datuk"
                  className="glass-input w-full rounded-xl px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Kategori</label>
                <select
                  value={kategori}
                  onChange={(e) => setKategori(e.target.value)}
                  className="glass-input w-full rounded-xl px-3.5 py-2 text-sm"
                >
                  {FEEDBACK_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Emel / No. Tel (Pilihan)
                </label>
                <input
                  type="text"
                  value={hubungan}
                  onChange={(e) => setHubungan(e.target.value)}
                  placeholder="Untuk maklum balas semula"
                  className="glass-input w-full rounded-xl px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">
                Penilaian Pengalaman Portal
              </label>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => {
                  const active = (hoverRating || rating) >= star;
                  return (
                    <button
                      key={star}
                      type="button"
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      onClick={() => setRating(star)}
                      className="rounded-lg p-1 transition hover:scale-110"
                    >
                      <Star
                        className={`h-6 w-6 ${
                          active
                            ? 'fill-[#F59E0B] text-[#F59E0B]'
                            : 'text-slate-300'
                        }`}
                      />
                    </button>
                  );
                })}
                <span className="ml-2 font-mono text-xs font-bold text-slate-600">
                  {rating}/5
                </span>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Maklum Balas / Cadangan / Masalah *
              </label>
              <textarea
                required
                rows={4}
                value={mesej}
                onChange={(e) => setMesej(e.target.value)}
                placeholder="Tulis cadangan, pertanyaan atau maklum balas anda di sini..."
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={handleClose}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-blue-700 disabled:opacity-60"
              >
                <Send className="h-3.5 w-3.5" />
                {submitting ? 'Menghantar...' : 'Hantar Maklum Balas'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
