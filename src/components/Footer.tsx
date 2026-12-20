import {
  ArrowUpRight,
  BookOpen,
  ChevronRight,
  Compass,
  Eye,
  FileText,
  Heart,
  Lock,
  MessageCircle,
  MessageSquareQuote,
  Scale,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { ECOSYSTEM_LINKS } from '../data/curriculum';
import type { LegalTab } from './LegalModal';

interface FooterProps {
  cikguWhatsappHref: string;
  visitorCount: number | null;
  onOpenFeedback: () => void;
  onOpenGuide: () => void;
  onOpenLegal: (tab: LegalTab) => void;
}

export function Footer({
  cikguWhatsappHref,
  visitorCount,
  onOpenFeedback,
  onOpenGuide,
  onOpenLegal,
}: FooterProps) {
  return (
    <footer className="mt-12 border-t border-slate-200/80 bg-white/70 px-4 pb-20 pt-14 backdrop-blur-xl sm:px-6 sm:pb-12">
      <div className="mx-auto max-w-7xl space-y-10">
        {/* Top 3 Minimal Bento Cards (Matches cikguhafreez.my Ecosystem) */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {/* Card 1: Profil Pendidik & Hubungan */}
          <div className="glass-card flex flex-col justify-between space-y-5 p-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Profil Pendidik</span>
              </div>
              <h3 className="text-xl font-extrabold text-[#0F172A]">Cikgu Hafreez</h3>
              <p className="text-xs font-semibold text-slate-500">
                Guru Kimia • MRSM Bagan Datuk
              </p>
              <p className="pt-1 text-xs leading-relaxed text-slate-600">
                Dikuasakan oleh Akademi Kimia (<code>akademikimia.cikguhafreez.my</code>) bagi membantu pelajar menguasai Kimia KSSM Tingkatan 4 &amp; 5 secara terancang.
              </p>
              {visitorCount !== null && (
                <p className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white/90 px-2.5 py-0.5 font-mono text-[11px] font-bold text-slate-700">
                  <Eye className="h-3 w-3 text-[#2563EB]" />
                  {visitorCount.toLocaleString('ms-MY')} pelawat portal
                </p>
              )}
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={onOpenGuide}
                className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white/90 px-3.5 py-2 text-xs font-semibold text-[#0F172A] transition hover:border-blue-200 hover:bg-blue-50/70 hover:text-[#2563EB]"
              >
                <span className="inline-flex items-center gap-2">
                  <Compass className="h-3.5 w-3.5 text-[#2563EB]" />
                  Panduan Penggunaan Portal
                </span>
                <ChevronRight className="h-3.5 w-3.5 opacity-60" />
              </button>

              <a
                href={cikguWhatsappHref}
                target="_blank"
                rel="noreferrer"
                className="flex w-full items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-2 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100"
              >
                <span className="inline-flex items-center gap-2">
                  <MessageCircle className="h-3.5 w-3.5 text-[#25D366]" />
                  WhatsApp Cikgu Hafreez
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 opacity-70" />
              </a>

              <a
                href="https://t.me/amierulhafreez"
                target="_blank"
                rel="noreferrer"
                className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white/90 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-sky-200 hover:bg-sky-50/70 hover:text-sky-700"
              >
                <span className="inline-flex items-center gap-2">
                  <Send className="h-3.5 w-3.5 text-[#0088cc]" />
                  Telegram: @AmierulHafreez
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
              </a>
            </div>
          </div>

          {/* Card 2: Maklum Balas & Polisi Portal */}
          <div className="glass-card flex flex-col justify-between space-y-5 p-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-rose-600">
                <MessageSquareQuote className="h-3.5 w-3.5" />
                <span>Maklum Balas &amp; Sokongan</span>
              </div>
              <h3 className="text-xl font-extrabold text-[#0F172A]">
                Bantu Kami Tambah Baik
              </h3>
              <p className="text-xs leading-relaxed text-slate-600">
                Kongsikan pandangan, cadangan topik, atau laporkan sebarang isu teknikal supaya kami dapat memberikan pengalaman pembelajaran terbaik untuk anda.
              </p>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={onOpenFeedback}
                className="flex w-full items-center justify-between rounded-xl bg-[#0F172A] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-slate-800"
              >
                <span className="inline-flex items-center gap-2">
                  <MessageSquareQuote className="h-3.5 w-3.5 text-[#F59E0B]" />
                  Isi Borang Maklum Balas
                </span>
                <ChevronRight className="h-3.5 w-3.5 opacity-70" />
              </button>

              <div className="grid grid-cols-2 gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => onOpenLegal('terms')}
                  className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white/80 px-2.5 py-2 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-100"
                >
                  <FileText className="h-3 w-3 text-[#2563EB]" />
                  Terma
                </button>
                <button
                  type="button"
                  onClick={() => onOpenLegal('privacy')}
                  className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white/80 px-2.5 py-2 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-100"
                >
                  <ShieldCheck className="h-3 w-3 text-emerald-600" />
                  Privasi
                </button>
                <button
                  type="button"
                  onClick={() => onOpenLegal('security')}
                  className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white/80 px-2.5 py-2 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-100"
                >
                  <Lock className="h-3 w-3 text-amber-600" />
                  Keselamatan
                </button>
                <button
                  type="button"
                  onClick={() => onOpenLegal('copyright')}
                  className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white/80 px-2.5 py-2 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-100"
                >
                  <Scale className="h-3 w-3 text-purple-600" />
                  Hak Cipta
                </button>
              </div>
            </div>
          </div>

          {/* Card 3: Rujukan Rasmi SPM */}
          <div className="glass-card flex flex-col justify-between space-y-5 p-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-600">
                <BookOpen className="h-3.5 w-3.5" />
                <span>Silibus KSSM SPM</span>
              </div>
              <h3 className="text-xl font-extrabold text-[#0F172A]">
                Pautan Rujukan Rasmi
              </h3>
              <p className="text-xs leading-relaxed text-slate-600">
                Akses pantas buku teks digital dan dokumen standard kurikulum KPM untuk rujukan ulang kaji sepanjang sesi.
              </p>
            </div>

            <div className="space-y-1.5">
              <a
                href="https://anyflip.com/dsfoh/vsrg"
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/80 px-3.5 py-2 text-xs font-semibold text-slate-800 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-800"
              >
                <span className="inline-flex items-center gap-2">
                  <BookOpen className="h-3.5 w-3.5 text-[#2563EB]" />
                  Buku Teks Kimia Tingkatan 4
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
              </a>
              <a
                href="https://anyflip.com/wsjst/issq/"
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/80 px-3.5 py-2 text-xs font-semibold text-slate-800 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-800"
              >
                <span className="inline-flex items-center gap-2">
                  <BookOpen className="h-3.5 w-3.5 text-emerald-600" />
                  Buku Teks Kimia Tingkatan 5
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
              </a>
              <a
                href="https://anyflip.com/wufp/vujh"
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/80 px-3.5 py-2 text-xs font-semibold text-slate-800 transition hover:border-purple-200 hover:bg-purple-50 hover:text-purple-800"
              >
                <span className="inline-flex items-center gap-2">
                  <FileText className="h-3.5 w-3.5 text-purple-600" />
                  DSKP Kimia KSSM (T4 &amp; T5)
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
              </a>
            </div>
          </div>
        </div>

        {/* Ecosystem Links Strip */}
        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-slate-200/70 pt-6 text-xs font-semibold text-slate-600">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Ekosistem:
          </span>
          {ECOSYSTEM_LINKS.map((item) => (
            <a
              key={item.domain}
              href={item.url}
              target="_blank"
              rel="noreferrer"
              className="transition hover:text-[#2563EB]"
            >
              {item.domain === 'cikguhafreez.my' ? item.domain : item.name}
            </a>
          ))}
        </div>

        {/* Bottom Copyright & Legal Links Strip */}
        <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200/70 pt-6 text-center text-[11.5px] font-medium text-slate-500 sm:flex-row sm:text-left">
          <p>
            © {new Date().getFullYear()} Akademi Kimia •{' '}
            <span className="font-semibold text-slate-700">Cikgu Hafreez</span> (MRSM Bagan
            Datuk). Hak Cipta Terpelihara.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
            <button
              type="button"
              onClick={() => onOpenLegal('terms')}
              className="hover:text-[#2563EB] hover:underline"
            >
              Terma Penggunaan
            </button>
            <span>•</span>
            <button
              type="button"
              onClick={() => onOpenLegal('privacy')}
              className="hover:text-[#2563EB] hover:underline"
            >
              Dasar Privasi
            </button>
            <span>•</span>
            <button
              type="button"
              onClick={() => onOpenLegal('security')}
              className="hover:text-[#2563EB] hover:underline"
            >
              Keselamatan
            </button>
            <span>•</span>
            <button
              type="button"
              onClick={() => onOpenLegal('copyright')}
              className="hover:text-[#2563EB] hover:underline"
            >
              Penafian
            </button>
            <span className="hidden md:inline">•</span>
            <span className="hidden items-center gap-1 md:inline-flex">
              Untuk kecemerlangan Kimia SPM{' '}
              <Heart className="h-3 w-3 fill-current text-rose-500" />
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
