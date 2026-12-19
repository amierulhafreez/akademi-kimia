import { BookOpenCheck, CheckCircle2, CreditCard, GraduationCap, Layers, Sparkles, Video, X } from 'lucide-react';

interface GuideModalProps {
  open: boolean;
  onClose: () => void;
  onOpenEnroll: () => void;
}

const GUIDE_STEPS = [
  {
    step: 'LANGKAH 1',
    title: 'Semak Siri Pembelajaran yang Tersedia',
    icon: Layers,
    accent: 'bg-slate-900 text-white',
    points: [
      'Di Laman Utama, lihat bahagian "Pilih Siri Pembelajaran & Bayaran Masuk".',
      'Siri yang bertanda lencana hijau "Dibuka" sedia untuk pendaftaran, manakala "Akan Datang" akan dibuka mengikut jadual.',
      'Setiap sesi berdurasi 1 jam 30 minit (8:30 PM – 10:00 PM) pada kadar asas RM15.00/sesi. Penyertaan Pakej Penuh mendapat diskaun automatik 10%.',
    ],
  },
  {
    step: 'LANGKAH 2',
    title: 'Lihat Kandungan & Kerangka Sesi',
    icon: BookOpenCheck,
    accent: 'bg-blue-600 text-white',
    points: [
      'Klik mana-mana kad siri untuk membuka paparan "Kerangka Sesi Berstruktur" bagi siri tersebut.',
      'Anda boleh menyemak tarikh, slot masa, subtopik KSSM, serta pecahan aktiviti setiap sesi (konsep, pengiraan & latih tubi).',
      'Di bahagian bawah kerangka sesi, semua pilihan pelan bayaran untuk siri tersebut dipaparkan dari harga paling rendah hingga pakej penuh.',
    ],
  },
  {
    step: 'LANGKAH 3',
    title: 'Pilih Pakej & Isi Borang Pendaftaran',
    icon: CheckCircle2,
    accent: 'bg-emerald-600 text-white',
    points: [
      'Klik "Daftar & Bayar DuitNow" pada pakej pilihan (Sesi Pilihan RM15/kelas, Pakej Bab, atau Pakej Penuh Diskaun 10%).',
      'Masukkan Nama Penuh Pelajar dan Nama Sekolah (automatik HURUF BESAR bagi tujuan sijil).',
      'PENTING: Masukkan Emel Gmail Pelajar yang aktif dan tepat — emel ini akan digunakan untuk log masuk ke Portal Pelajar.',
      'Masukkan Nama Waris dan No. WhatsApp Waris yang aktif untuk urusan hebahan kelas & jemputan group komuniti.',
    ],
  },
  {
    step: 'LANGKAH 4',
    title: 'Bayaran DuitNow QR & Muat Naik Resit',
    icon: CreditCard,
    accent: 'bg-amber-500 text-white',
    points: [
      'Imbas kod DuitNow QR yang dipaparkan dan buat bayaran mengikut jumlah tepat yang dikira secara automatik.',
      'Muat naik resit pembayaran (format JPG, PNG, WEBP atau PDF) dan tekan "Hantar Pendaftaran & Resit".',
      'Status pendaftaran akan bertukar kepada "Menunggu Pengesahan" sementara Cikgu Hafreez menyemak resit anda.',
    ],
  },
  {
    step: 'LANGKAH 5',
    title: 'Portal Pelajar, Kelas LIVE, Bahan & Sijil',
    icon: Video,
    accent: 'bg-rose-600 text-white',
    points: [
      'Selepas pendaftaran disahkan (Aktif), buka menu "Portal Pelajar" dan log masuk menggunakan Emel Gmail yang didaftarkan.',
      'Tip Telefon Pintar: Jika membuka pautan portal dari WhatsApp/Telegram, pilih "Buka di Chrome / Safari" supaya log masuk Google berjalan lancar.',
      'Di Portal Pelajar, klik "Masuk Kelas Google Meet" (kehadiran direkod automatik), muat turun Bahan Sesi & Skema Jawapan, tonton Rakaman Ulangan, serta akses Nota Kimia & Simulasi Kimia.',
      'Pelajar yang memenuhi syarat kehadiran boleh memuat turun Sijil Penyertaan (PDF) terus daripada Portal Pelajar.',
    ],
  },
];

export function GuideModal({ open, onClose, onOpenEnroll }: GuideModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-md sm:p-5">
      <div className="glass-card relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-white/60 bg-white/95 p-5 shadow-2xl sm:p-7">
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup panduan"
          className="absolute right-4 top-4 rounded-full bg-slate-100 p-2 text-slate-600 transition hover:bg-slate-200 hover:text-slate-900"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="pr-10">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-[11px] font-extrabold tracking-wide text-[#2563EB]">
            <GraduationCap className="h-3.5 w-3.5" />
            PANDUAN PENGGUNAAN PORTAL
          </div>
          <h2 className="mt-2 text-xl font-extrabold text-[#0F172A] sm:text-2xl">
            Cara Mendaftar & Menggunakan Akademi Kimia
          </h2>
          <p className="mt-1 text-xs text-slate-600 sm:text-sm">
            Ikuti 5 langkah mudah di bawah untuk melihat siri yang dibuka, menyemak silibus, membuat pendaftaran, dan menyertai kelas LIVE bersama Cikgu Hafreez.
          </p>
        </div>

        <div className="mt-5 space-y-3.5">
          {GUIDE_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="rounded-2xl border border-slate-200/90 bg-white/90 p-4 shadow-sm"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl shadow-sm ${item.accent}`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-[10px] font-extrabold tracking-wider text-slate-500">
                      {item.step}
                    </p>
                    <h3 className="text-sm font-extrabold text-[#0F172A] sm:text-base">
                      {item.title}
                    </h3>
                  </div>
                </div>
                <ul className="mt-2.5 space-y-1.5 pl-10 text-xs leading-relaxed text-slate-700 sm:text-[13px]">
                  {item.points.map((pt, idx) => (
                    <li key={idx} className="list-disc">
                      {pt}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>

        <div className="mt-5 rounded-2xl border border-blue-200 bg-blue-50/70 p-3.5 text-xs text-slate-700">
          <p className="font-bold text-[#0F172A]">Perlukan Bantuan Lanjut?</p>
          <p className="mt-0.5">
            Gunakan butang hijau <strong>Hubungi Cikgu</strong> (WhatsApp) atau butang{' '}
            <strong>Maklum Balas</strong> di penjuru bawah kanan skrin pada bila-bila masa.
          </p>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            Tutup
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenEnroll();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-blue-700"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Daftar Sekarang
          </button>
        </div>
      </div>
    </div>
  );
}
