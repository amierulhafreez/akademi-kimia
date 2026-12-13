import { QrCode } from 'lucide-react';

interface DuitNowQrCardProps {
  qrImageUrl?: string;
  amountRM: number;
}

export function DuitNowQrCard({ qrImageUrl, amountRM }: DuitNowQrCardProps) {
  return (
    <div className="rounded-2xl border border-pink-200/90 bg-gradient-to-br from-pink-50 via-white to-rose-50/60 p-4 shadow-sm">
      <div className="flex flex-col items-center gap-4 sm:flex-row">
        <div className="flex h-36 w-36 shrink-0 flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-[#ED2E67] bg-white p-2 shadow-sm">
          {qrImageUrl ? (
            <img
              src={qrImageUrl}
              alt="Kod QR DuitNow Akademi Kimia"
              className="h-full w-full object-contain"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-between py-1">
              <span className="rounded-full bg-[#ED2E67] px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide text-white">
                DuitNow QR
              </span>
              <QrCode className="h-16 w-16 text-[#0F172A]" strokeWidth={1.6} />
              <span className="font-mono text-[10px] font-bold text-slate-600">
                AKADEMI KIMIA
              </span>
            </div>
          )}
        </div>

        <div className="flex-1 text-center sm:text-left">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#ED2E67]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#ED2E67]">
            PEMBAYARAN DUITNOW QR
          </div>
          <p className="mt-1.5 text-sm font-bold text-[#0F172A]">
            Penerima: Cikgu Hafreez (Akademi Kimia)
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Imbas kod QR menggunakan mana-mana aplikasi perbankan atau e-Dompet (MAE, CIMB,
            TnG eWallet, Bank Islam) dan muat naik resit di bawah.
          </p>
          <div className="mt-3 inline-flex items-baseline gap-2 rounded-xl bg-[#0F172A] px-3.5 py-1.5 text-white">
            <span className="text-xs font-medium text-slate-300">Jumlah Perlu Dibayar:</span>
            <span className="font-mono text-lg font-extrabold text-[#F59E0B]">
              RM{amountRM.toFixed(2)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
