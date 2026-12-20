import { FileText, Lock, ShieldCheck, Scale, X } from 'lucide-react';

export type LegalTab = 'terms' | 'privacy' | 'security' | 'copyright';

interface LegalModalProps {
  open: boolean;
  initialTab: LegalTab;
  onClose: () => void;
  onTabChange: (tab: LegalTab) => void;
}

const TABS: { id: LegalTab; label: string; icon: typeof FileText }[] = [
  { id: 'terms', label: 'Terma Penggunaan', icon: FileText },
  { id: 'privacy', label: 'Dasar Privasi', icon: ShieldCheck },
  { id: 'security', label: 'Keselamatan Data', icon: Lock },
  { id: 'copyright', label: 'Hak Cipta & Penafian', icon: Scale },
];

export function LegalModal({ open, initialTab, onClose, onTabChange }: LegalModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Maklumat Undang-Undang & Privasi"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-md sm:p-5"
    >
      <div className="glass-card relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-white/60 bg-white/95 p-5 shadow-2xl sm:p-7">
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup"
          className="absolute right-4 top-4 rounded-full bg-slate-100 p-2 text-slate-600 transition hover:bg-slate-200 hover:text-slate-900"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="pr-10">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-[11px] font-extrabold tracking-wide text-[#0F172A]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#2563EB]" />
            POLISI &amp; TADBIR URUS PORTAL
          </span>
          <h2 className="mt-2 text-xl font-extrabold text-[#0F172A] sm:text-2xl">
            Akademi Kimia (akademikimia.cikguhafreez.my)
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Kemaskini terakhir: Disember {new Date().getFullYear()} • Dikelolakan oleh Cikgu Hafreez
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="mt-5 flex flex-wrap gap-2 border-b border-slate-200/80 pb-3">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = initialTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                  active
                    ? 'bg-[#0F172A] text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        <div className="mt-5 space-y-4 text-xs leading-relaxed text-slate-700 sm:text-[13px]">
          {initialTab === 'terms' && (
            <>
              <div>
                <h3 className="text-sm font-extrabold text-[#0F172A]">1. Pendaftaran &amp; Akses Akaun</h3>
                <ul className="mt-1.5 list-disc space-y-1 pl-5">
                  <li>
                    Setiap pendaftaran terikat kepada satu (1) <strong>Emel Gmail Pelajar</strong> dan hanya sah untuk kegunaan peribadi pelajar yang didaftarkan.
                  </li>
                  <li>
                    Pelajar boleh menambah sesi lain dalam siri yang sama melalui borang pendaftaran baharu menggunakan emel yang sama.
                  </li>
                  <li>
                    Akses Portal Pelajar, pautan Google Meet, bahan sesi, dan rakaman ulangan hanya diaktifkan selepas resit pembayaran disahkan oleh pentadbir.
                  </li>
                </ul>
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-[#0F172A]">2. Polisi Yuran &amp; Kapasiti Slot</h3>
                <ul className="mt-1.5 list-disc space-y-1 pl-5">
                  <li>
                    Kadar asas ialah <strong>RM15.00 bagi setiap sesi</strong> (1 jam 30 minit). Diskaun automatik <strong>10%</strong> diberikan bagi penyertaan pakej penuh sesebuah siri.
                  </li>
                  <li>
                    Kapasiti setiap sesi dihadkan kepada maksimum <strong>90 slot pelajar</strong> bagi memastikan kualiti kelas Google Meet yang stabil.
                  </li>
                  <li>
                    Yuran yang telah dibayar dan disahkan tidak dikembalikan melainkan terdapat pembatalan kelas secara rasmi daripada pihak penganjur.
                  </li>
                </ul>
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-[#0F172A]">3. Larangan Perkongsian &amp; Etika Kelas</h3>
                <ul className="mt-1.5 list-disc space-y-1 pl-5">
                  <li>
                    Pelajar <strong>dilarang sama sekali</strong> berkongsi pautan Google Meet, rakaman ulangan, modul PDF, atau skema jawapan kepada pihak luar yang tidak berdaftar.
                  </li>
                  <li>
                    Pentadbir berhak menggantung atau membatalkan akses portal serta-merta tanpa pemulangan yuran sekiranya berlaku pelanggaran etika atau perkongsian tidak sah.
                  </li>
                </ul>
              </div>
            </>
          )}

          {initialTab === 'privacy' && (
            <>
              <div>
                <h3 className="text-sm font-extrabold text-[#0F172A]">1. Data Peribadi yang Dikumpul</h3>
                <p className="mt-1">
                  Selaras dengan prinsip perlindungan data peribadi (<strong>PDPA Malaysia</strong>), Akademi Kimia hanya mengumpul maklumat yang diperlukan untuk urusan pendaftaran dan pembelajaran:
                </p>
                <ul className="mt-1.5 list-disc space-y-1 pl-5">
                  <li>Nama Penuh Pelajar, Tingkatan &amp; Nama Sekolah (untuk pengurusan kelas dan Sijil Penyertaan).</li>
                  <li>Emel Gmail Pelajar (untuk log masuk Portal Pelajar dan kawalan akses sesi).</li>
                  <li>Nama &amp; No. WhatsApp Ibu/Bapa/Waris (untuk pengesahan pendaftaran, peringatan kelas, dan komunikasi kecemasan).</li>
                  <li>Bukti / resit bayaran DuitNow (untuk tujuan semakan pengesahan pembayaran).</li>
                </ul>
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-[#0F172A]">2. Tujuan Penggunaan Data</h3>
                <ul className="mt-1.5 list-disc space-y-1 pl-5">
                  <li>Mengesahkan status pembayaran dan membuka akses sesi yang didaftarkan.</li>
                  <li>Merekod kehadiran Live / Rakaman serta menjana Sijil Penyertaan (PDF).</li>
                  <li>Mengesahkan kelayakan akses VIP percuma ke <em>Nota Kimia</em> bagi pelajar yang layak.</li>
                  <li>Data pelajar dan waris <strong>tidak pernah dijual, disewa, atau dikongsi</strong> kepada mana-mana pihak ketiga untuk tujuan pemasaran.</li>
                </ul>
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-[#0F172A]">3. Permintaan Kemas Kini atau Padam Data</h3>
                <p className="mt-1">
                  Ibu bapa atau pelajar boleh menghubungi Cikgu Hafreez melalui WhatsApp pada bila-bila masa untuk meminta pembetulan maklumat (contohnya pertukaran emel atau nombor telefon) atau pemadaman rekod pendaftaran selepas tamat program.
                </p>
              </div>
            </>
          )}

          {initialTab === 'security' && (
            <>
              <div>
                <h3 className="text-sm font-extrabold text-[#0F172A]">1. Pengesahan Log Masuk Selamat</h3>
                <ul className="mt-1.5 list-disc space-y-1 pl-5">
                  <li>
                    Portal menggunakan <strong>Google Sign-In (OAuth)</strong> rasmi — Akademi Kimia <strong>tidak menyimpan kata laluan Google</strong> pelajar atau ibu bapa.
                  </li>
                  <li>
                    Demi keselamatan akaun, Google hanya membenarkan log masuk melalui pelayar utama seperti <strong>Google Chrome</strong> atau <strong>Safari</strong> (bukan WebView dalaman aplikasi media sosial).
                  </li>
                </ul>
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-[#0F172A]">2. Perlindungan Pautan &amp; Bahan Kelas</h3>
                <ul className="mt-1.5 list-disc space-y-1 pl-5">
                  <li>
                    Pautan Google Meet, bahan sesi, dan rakaman ulangan <strong>disembunyikan daripada paparan awam</strong> dan hanya dihantar melalui API yang disahkan kepada pelajar berstatus <em>Aktif</em> bagi sesi yang didaftarkan sahaja.
                  </li>
                  <li>
                    Semua sambungan web dilindungi oleh penyulitan <strong>HTTPS / TLS</strong> melalui Cloudflare dan Vercel.
                  </li>
                </ul>
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-[#0F172A]">3. Storan Rekod &amp; Resit Pembayaran</h3>
                <ul className="mt-1.5 list-disc space-y-1 pl-5">
                  <li>
                    Rekod pendaftaran dan fail resit pembayaran disimpan secara berasingan di Google Sheets &amp; Google Drive terkawal milik pentadbir Akademi Kimia.
                  </li>
                  <li>
                    Akses ke Panel Admin dihadkan secara ketat kepada emel pentadbir yang disahkan sahaja.
                  </li>
                </ul>
              </div>
            </>
          )}

          {initialTab === 'copyright' && (
            <>
              <div>
                <h3 className="text-sm font-extrabold text-[#0F172A]">1. Hak Cipta Bahan Pengajaran</h3>
                <p className="mt-1">
                  Semua modul latihan PDF, nota ringkas, slaid pembentangan, skema jawapan, rakaman video kelas, reka bentuk sijil, dan kod aplikasi web di <strong>akademikimia.cikguhafreez.my</strong> adalah hak milik eksklusif <strong>Cikgu Hafreez / Akademi Kimia</strong>. Sebarang penerbitan semula, pengedaran komersial, atau muat naik semula tanpa kebenaran bertulis adalah dilarang.
                </p>
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-[#0F172A]">2. Penafian Rasmi</h3>
                <p className="mt-1">
                  Akademi Kimia merupakan inisiatif tuisyen dalam talian persendirian yang dibangunkan oleh Cikgu Hafreez berteraskan Dokumen Standard Kurikulum dan Pentaksiran (DSKP) Kimia KSSM SPM. Portal ini <strong>bukan portal rasmi</strong> Kementerian Pendidikan Malaysia (KPM) atau Majlis Amanah Rakyat (MARA).
                </p>
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-[#0F172A]">3. Pautan Pihak Ketiga</h3>
                <p className="mt-1">
                  Pautan rujukan luar seperti buku teks digital (AnyFlip), Google Meet, dan Google Drive disediakan untuk kemudahan pembelajaran. Akademi Kimia tidak bertanggungjawab atas polisi privasi atau ketersediaan teknikal platform pihak ketiga tersebut.
                </p>
              </div>
            </>
          )}
        </div>

        <div className="mt-6 flex justify-end border-t border-slate-200/80 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-[#0F172A] px-5 py-2 text-xs font-bold text-white hover:bg-slate-800"
          >
            Faham &amp; Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
