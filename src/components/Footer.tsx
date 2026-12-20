import {
  ArrowUpRight,
  BookOpen,
  Compass,
  Eye,
  FileText,
  Lock,
  MessageCircle,
  MessageSquareQuote,
  Scale,
  Send,
  ShieldCheck,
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
    <footer className="mt-8 border-t border-slate-200/80 bg-white/75 px-4 pb-20 pt-7 backdrop-blur-xl sm:px-6 sm:pb-16">
      <div className="mx-auto max-w-7xl space-y-5">
        {/* Compact 3-Column Mini Grid */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-12">
          {/* Column 1: Brand & Quick Contact */}
          <div className="space-y-2.5 lg:col-span-5">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-extrabold text-[#0F172A]">
                Akademi Kimia
              </p>
              <span className="text-slate-300">•</span>
              <span className="font-mono text-[11px] font-medium text-slate-500">
                akademikimia.cikguhafreez.my
              </span>
              {visitorCount !== null && (
                <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 font-mono text-[10px] font-bold text-slate-600">
                  <Eye className="h-2.5 w-2.5 text-[#2563EB]" />
                  {visitorCount.toLocaleString('ms-MY')} pelawat
                </span>
              )}
            </div>
            <p className="text-[11.5px] leading-relaxed text-slate-500">
              Dikuasakan oleh <strong className="text-slate-700">Cikgu Hafreez</strong> — Guru
              Kimia MRSM Bagan Datuk. Portal tuisyen &amp; bimbingan Kimia KSSM Tingkatan 4 &amp; 5.
            </p>
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              <button
                type="button"
                onClick={onOpenGuide}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-[#2563EB]"
              >
                <Compass className="h-3 w-3 text-[#2563EB]" />
                Panduan
              </button>
              <a
                href={cikguWhatsappHref}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 transition hover:bg-emerald-100"
              >
                <MessageCircle className="h-3 w-3 text-[#25D366]" />
                WhatsApp
              </a>
              <a
                href="https://t.me/amierulhafreez"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-800 transition hover:bg-sky-100"
              >
                <Send className="h-3 w-3 text-[#0088cc]" />
                Telegram
              </a>
              <button
                type="button"
                onClick={onOpenFeedback}
                className="inline-flex items-center gap-1 rounded-lg bg-[#0F172A] px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-slate-800"
              >
                <MessageSquareQuote className="h-3 w-3 text-[#F59E0B]" />
                Maklum Balas
              </button>
            </div>
          </div>

          {/* Column 2: Rujukan Rasmi SPM */}
          <div className="space-y-2 lg:col-span-3">
            <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-slate-400">
              Rujukan Rasmi KSSM
            </p>
            <div className="flex flex-col gap-1.5 text-[11.5px] font-medium text-slate-600">
              <a
                href="https://anyflip.com/dsfoh/vsrg"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 hover:text-[#2563EB]"
              >
                <BookOpen className="h-3 w-3 shrink-0 text-[#2563EB]" />
                Buku Teks Kimia T4
                <ArrowUpRight className="h-3 w-3 text-slate-300" />
              </a>
              <a
                href="https://anyflip.com/wsjst/issq/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 hover:text-[#2563EB]"
              >
                <BookOpen className="h-3 w-3 shrink-0 text-emerald-600" />
                Buku Teks Kimia T5
                <ArrowUpRight className="h-3 w-3 text-slate-300" />
              </a>
              <a
                href="https://anyflip.com/wufp/vujh"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 hover:text-[#2563EB]"
              >
                <FileText className="h-3 w-3 shrink-0 text-purple-600" />
                DSKP Kimia KSSM (T4 &amp; T5)
                <ArrowUpRight className="h-3 w-3 text-slate-300" />
              </a>
            </div>
          </div>

          {/* Column 3: Ekosistem & Polisi */}
          <div className="space-y-2 lg:col-span-4">
            <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-slate-400">
              Ekosistem cikguhafreez.my
            </p>
            <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11.5px] font-medium text-slate-600">
              {ECOSYSTEM_LINKS.map((item) => (
                <a
                  key={item.domain}
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[#2563EB]"
                >
                  {item.domain === 'cikguhafreez.my' ? item.domain : item.name}
                </a>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              <button
                type="button"
                onClick={() => onOpenLegal('terms')}
                className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[10.5px] font-semibold text-slate-600 transition hover:bg-slate-200 hover:text-[#0F172A]"
              >
                <FileText className="h-2.5 w-2.5 text-[#2563EB]" />
                Terma
              </button>
              <button
                type="button"
                onClick={() => onOpenLegal('privacy')}
                className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[10.5px] font-semibold text-slate-600 transition hover:bg-slate-200 hover:text-[#0F172A]"
              >
                <ShieldCheck className="h-2.5 w-2.5 text-emerald-600" />
                Privasi
              </button>
              <button
                type="button"
                onClick={() => onOpenLegal('security')}
                className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[10.5px] font-semibold text-slate-600 transition hover:bg-slate-200 hover:text-[#0F172A]"
              >
                <Lock className="h-2.5 w-2.5 text-amber-600" />
                Keselamatan
              </button>
              <button
                type="button"
                onClick={() => onOpenLegal('copyright')}
                className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[10.5px] font-semibold text-slate-600 transition hover:bg-slate-200 hover:text-[#0F172A]"
              >
                <Scale className="h-2.5 w-2.5 text-purple-600" />
                Penafian
              </button>
            </div>
          </div>
        </div>

        {/* Mini Bottom Copyright Strip */}
        <div className="flex flex-col items-center justify-between gap-2 border-t border-slate-200/70 pt-3.5 text-center text-[11px] text-slate-500 sm:flex-row sm:text-left">
          <p>
            © {new Date().getFullYear()} Akademi Kimia •{' '}
            <strong className="text-slate-700">Cikgu Hafreez</strong> (MRSM Bagan Datuk). Hak
            Cipta Terpelihara.
          </p>
          <p className="text-[10.5px] text-slate-400">
            Terma Penggunaan • Dasar Privasi • Keselamatan Data • PDPA Malaysia
          </p>
        </div>
      </div>
    </footer>
  );
}
