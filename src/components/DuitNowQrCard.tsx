import { Download } from 'lucide-react';

interface DuitNowQrCardProps {
  qrImageUrl?: string;
  amountRM: number;
}

export function DuitNowQrCard({ qrImageUrl, amountRM }: DuitNowQrCardProps) {
  const resolvedQrUrl = qrImageUrl?.trim() || '/duitnow-qr.jpg';

  return (
    <div className="rounded-2xl border border-pink-200/90 bg-gradient-to-br from-pink-50 via-white to-rose-50/60 p-4 shadow-sm">
      <div className="flex flex-col items-center gap-4 sm:flex-row">
        <div className="flex w-44 shrink-0 flex-col items-center overflow-hidden rounded-2xl border-2 border-[#ED2E67] bg-white p-1.5 shadow-sm">
          <img
            src={resolvedQrUrl}
            alt="Kod QR DuitNow Touch 'n Go eWallet — Amierul Hafreez bin Noor Hasnan"
            className="h-auto w-full rounded-xl object-contain"
          />
        </div>

        <div className="flex-1 text-center sm:text-left">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#ED2E67]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#ED2E67]">
            PEMBAYARAN DUITNOW QR / TNG EWALLET
          </div>
          <p className="mt-1.5 text-sm font-bold text-[#0F172A]">
            Penerima: Amierul Hafreez bin Noor Hasnan
          </p>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Imbas kod QR menggunakan mana-mana aplikasi perbankan atau e-Dompet (MAE, CIMB,
            TnG eWallet, Bank Islam) dan muat naik resit di bawah.
          </p>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-2.5 sm:justify-start">
            <div className="inline-flex items-baseline gap-2 rounded-xl bg-[#0F172A] px-3.5 py-1.5 text-white">
              <span className="text-xs font-medium text-slate-300">Jumlah Perlu Dibayar:</span>
              <span className="font-mono text-lg font-extrabold text-[#F59E0B]">
                RM{amountRM.toFixed(2)}
              </span>
            </div>

            <a
              href={resolvedQrUrl}
              download="QR_DuitNow_Akademi_Kimia.jpg"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-[#0F172A] transition hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5 text-[#2563EB]" />
              Simpan QR
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
