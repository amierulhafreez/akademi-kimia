import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Check,
  CheckCircle2,
  FileUp,
  Loader2,
  Sparkles,
  UploadCloud,
  X,
} from 'lucide-react';
import type { FormLevel, PackageId, PublicSession, SeriesDefinition, StudentRecord } from '../types';
import {
  BASE_CLASS_PRICE_RM,
  PACKAGE_OPTIONS,
  SERIES_CATALOG,
  calculatePriceRM,
  formatRM,
  getDisplaySessionNo,
  getFullSeriesPricing,
} from '../data/curriculum';
import { registerStudent, uploadReceiptFile } from '../lib/api';
import { DuitNowQrCard } from './DuitNowQrCard';
import { useToast } from './Toast';

interface EnrollmentModalProps {
  open: boolean;
  onClose: () => void;
  sessions: PublicSession[];
  seriesCatalog?: SeriesDefinition[];
  qrImageUrl?: string;
  initialPackageId?: PackageId;
  initialSessionNo?: number | null;
  seriesId?: string;
  prefillEmail?: string;
  prefillName?: string;
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Gagal membaca fail resit.'));
    reader.readAsDataURL(file);
  });
}

export function EnrollmentModal({
  open,
  onClose,
  sessions,
  seriesCatalog = SERIES_CATALOG,
  qrImageUrl,
  initialPackageId = 'full',
  initialSessionNo = null,
  seriesId = 'siri-persediaan-f4-f5',
  prefillEmail = '',
  prefillName = '',
}: EnrollmentModalProps) {
  const { showToast } = useToast();

  const currentSeries = useMemo(
    () => seriesCatalog.find((s) => s.id === seriesId) || seriesCatalog[0] || SERIES_CATALOG[0],
    [seriesCatalog, seriesId],
  );
  const isSingleSessionSeries = currentSeries.sessionCount === 1;

  const seriesSessions = useMemo(
    () => sessions.filter((s) => currentSeries.sessionNos.includes(s.Session_No)),
    [sessions, currentSeries],
  );
  const singleSession = seriesSessions[0];

  const [packageId, setPackageId] = useState<PackageId>(initialPackageId);
  const [customSessions, setCustomSessions] = useState<number[]>(
    currentSeries.sessionNos.slice(0, 2),
  );
  const [fullName, setFullName] = useState(prefillName.toUpperCase());
  const [formLevel, setFormLevel] = useState<FormLevel>('F4');
  const [schoolName, setSchoolName] = useState('');
  const [studentGmail, setStudentGmail] = useState(prefillEmail);
  const [parentName, setParentName] = useState('');
  const [parentWhatsapp, setParentWhatsapp] = useState('');
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedStudent, setSubmittedStudent] = useState<StudentRecord | null>(null);

  useEffect(() => {
    if (!open) return;
    setSubmittedStudent(null);
    setPackageId(initialPackageId);
    if (initialPackageId === 'custom' && initialSessionNo && currentSeries.sessionNos.includes(initialSessionNo)) {
      setCustomSessions([initialSessionNo]);
    } else {
      setCustomSessions(
        currentSeries.sessionNos.length > 1
          ? [currentSeries.sessionNos[0]]
          : currentSeries.sessionNos,
      );
    }
    setStudentGmail(prefillEmail || '');
    setFullName(prefillName || '');
  }, [open, initialPackageId, initialSessionNo, prefillEmail, prefillName, currentSeries]);

  const seriesSessionCount = seriesSessions.length || currentSeries.sessionCount;
  const fullPricing = getFullSeriesPricing(seriesSessionCount);

  const seriesPackageOptions = useMemo(() => {
    if (currentSeries.id === 'siri-persediaan-f4-f5') {
      return PACKAGE_OPTIONS;
    }
    return [
      {
        id: 'custom' as PackageId,
        name: 'Sesi Pilihan (RM15.00/kelas)',
        shortName: 'Sesi Pilihan',
        subtitle: `RM15.00 / kelas (Auto diskaun 10% jika pilih semua ${seriesSessionCount})`,
        priceRM: null,
        originalPriceRM: undefined,
        defaultSessions: currentSeries.sessionNos.slice(0, 1),
        badge: 'Fleksibel',
        features: [],
      },
      {
        id: 'full' as PackageId,
        name: `Pakej Penuh ${currentSeries.code} (${seriesSessionCount} Sesi)`,
        shortName: 'Semua Sesi + Diskaun 10%',
        subtitle: `Akses kesemua ${seriesSessionCount} sesi dalam ${currentSeries.code}`,
        priceRM: fullPricing.discountedRM,
        originalPriceRM: fullPricing.normalRM,
        defaultSessions: currentSeries.sessionNos,
        badge: 'Diskaun 10%',
        features: [],
      },
    ];
  }, [currentSeries, seriesSessionCount, fullPricing]);

  const activePackage = useMemo(
    () => seriesPackageOptions.find((p) => p.id === packageId) || seriesPackageOptions[0],
    [seriesPackageOptions, packageId],
  );

  const selectedSessions = useMemo(() => {
    if (isSingleSessionSeries) return currentSeries.sessionNos;
    if (packageId === 'custom') {
      return customSessions.filter((n) => currentSeries.sessionNos.includes(n));
    }
    return activePackage.defaultSessions;
  }, [isSingleSessionSeries, packageId, customSessions, activePackage, currentSeries]);

  const totalPriceRM = useMemo(() => {
    if (isSingleSessionSeries) return BASE_CLASS_PRICE_RM;
    return calculatePriceRM(packageId, selectedSessions, seriesSessionCount);
  }, [isSingleSessionSeries, packageId, selectedSessions, seriesSessionCount]);

  const isFullCustomSelected =
    packageId === 'custom' &&
    seriesSessionCount > 1 &&
    selectedSessions.length >= seriesSessionCount;

  if (!open) return null;

  const toggleCustomSession = (sessionNo: number) => {
    setCustomSessions((prev) =>
      prev.includes(sessionNo)
        ? prev.filter((s) => s !== sessionNo)
        : [...prev, sessionNo].sort((a, b) => a - b),
    );
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validTypes = [
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/webp',
      'application/pdf',
    ];
    if (!validTypes.includes(file.type.toLowerCase())) {
      showToast('Format resit mestilah JPG, PNG, WEBP atau PDF.', 'error');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast('Saiz fail resit mestilah di bawah 5MB.', 'error');
      return;
    }
    setReceiptFile(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (selectedSessions.length === 0) {
      showToast('Sila pilih sekurang-kurangnya satu sesi bengkel.', 'error');
      return;
    }
    if (!receiptFile) {
      showToast('Sila muat naik resit pembayaran DuitNow terlebih dahulu.', 'error');
      return;
    }

    const cleanEmail = studentGmail.trim().toLowerCase();
    const typoDomainMatch = cleanEmail.match(/@(gmail\.con|gmail\.comm|gmial\.com|gmal\.com|gnail\.com|gamil\.com)$/);
    if (typoDomainMatch) {
      showToast(
        `Ejaan emel kelihatan tersilap ("@${typoDomainMatch[1]}"). Sila semak semula supaya berakhir dengan "@gmail.com".`,
        'error',
      );
      return;
    }

    setSubmitting(true);
    try {
      const inferMime = (file: File) => {
        if (file.type && file.type.trim()) return file.type;
        const lower = file.name.toLowerCase();
        if (lower.endsWith('.pdf')) return 'application/pdf';
        if (lower.endsWith('.png')) return 'image/png';
        if (lower.endsWith('.webp')) return 'image/webp';
        if (lower.endsWith('.heic')) return 'image/heic';
        if (lower.endsWith('.heif')) return 'image/heif';
        return 'image/jpeg';
      };

      const base64 = await fileToBase64(receiptFile);
      const uploadRes = await uploadReceiptFile({
        fileName: receiptFile.name,
        mimeType: inferMime(receiptFile),
        fileBase64: base64,
        studentGmail: studentGmail.trim().toLowerCase(),
      });

      const packageLabel = isSingleSessionSeries
        ? `${currentSeries.code} (1 Sesi Khas)`
        : packageId === 'custom'
          ? `Sesi Pilihan ${currentSeries.code} (${selectedSessions.length} Sesi)`
          : activePackage.name;

      const regRes = await registerStudent({
        Full_Name: fullName.trim().toUpperCase(),
        Form_Level: formLevel,
        School_Name: schoolName.trim().toUpperCase(),
        Student_Gmail: studentGmail.trim().toLowerCase(),
        Parent_Name: parentName.trim(),
        Parent_WhatsApp: parentWhatsapp.trim(),
        Selected_Package: packageLabel,
        Unlocked_Sessions: selectedSessions,
        Receipt_Drive_URL: uploadRes.receiptUrl,
        Series_ID: currentSeries.id,
      });

      setSubmittedStudent(regRes.student);
      showToast('Pendaftaran berjaya dihantar! Menunggu pengesahan Cikgu Hafreez.', 'success');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Gagal menghantar pendaftaran.',
        'error',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Borang Pendaftaran Akademi Kimia"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-sm sm:p-5"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="glass-card relative max-h-[92vh] w-full max-w-3xl overflow-y-auto p-5 sm:p-8"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
          aria-label="Tutup borang pendaftaran"
        >
          <X className="h-5 w-5" />
        </button>

        {submittedStudent ? (
          <div className="py-6 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-emerald-100 text-emerald-600">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <span className="mt-4 inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
              STATUS: MENUNGGU PENGESAHAN
            </span>
            <h3 className="mt-3 text-2xl font-extrabold text-[#0F172A]">
              Pendaftaran Diterima!
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
              Pembayaran anda sedang disahkan oleh Cikgu Hafreez. Akses Portal Pelajar akan
              dibuka sebaik sahaja status bertukar kepada <strong>Aktif</strong>.
            </p>

            <div className="mx-auto mt-6 max-w-md rounded-2xl border border-slate-200 bg-white/80 p-4 text-left text-sm">
              <div className="flex justify-between py-1">
                <span className="text-slate-500">ID Pelajar:</span>
                <span className="font-mono font-bold text-[#0F172A]">
                  {submittedStudent.Student_ID}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-500">Nama Pelajar:</span>
                <span className="font-semibold text-[#0F172A]">
                  {submittedStudent.Full_Name}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-500">Emel Login Portal:</span>
                <span className="font-medium text-[#2563EB]">
                  {submittedStudent.Student_Gmail}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-500">Pakej:</span>
                <span className="font-semibold text-[#0F172A]">
                  {submittedStudent.Selected_Package}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-500">Sesi Terbuka:</span>
                <span className="font-mono text-xs font-bold text-[#0F172A]">
                  {submittedStudent.Unlocked_Sessions}
                </span>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                to="/portal"
                onClick={onClose}
                className="rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-bold text-white shadow-md hover:bg-blue-700"
              >
                Semak Status di Portal Pelajar
              </Link>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                Tutup
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-[#2563EB]">
                <Sparkles className="h-3.5 w-3.5" />
                {currentSeries.code} • {currentSeries.title}
              </span>
              <h2 className="mt-2 text-2xl font-extrabold text-[#0F172A]">
                Daftar &amp; Muat Naik Resit DuitNow
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                {isSingleSessionSeries
                  ? `Pendaftaran untuk 1 sesi dalam ${currentSeries.code} (RM15.00). Lengkapkan maklumat pelajar dan lampirkan resit bayaran.`
                  : 'Kadar asas ialah RM15.00 / kelas. Pilih pakej siri, lengkapkan maklumat pelajar dan lampirkan resit bayaran.'}
              </p>
            </div>

            {/* 1. Package Selector (Series-aware) */}
            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
                {isSingleSessionSeries
                  ? `1. Sesi Dipilih (${currentSeries.code} • 1 Sesi)`
                  : '1. Pilih Pakej Bengkel'}
              </label>

              {isSingleSessionSeries ? (
                <div className="flex items-start justify-between gap-3 rounded-2xl border border-[#2563EB] bg-blue-50/75 p-4 ring-2 ring-[#2563EB]/20">
                  <div>
                    <span className="inline-block rounded-md bg-[#0F172A] px-2 py-0.5 font-mono text-[10px] font-bold text-[#F59E0B]">
                      {currentSeries.code} • 1 JAM 30 MINIT
                    </span>
                    <p className="mt-1.5 text-sm font-extrabold text-[#0F172A]">
                      {singleSession?.Topic_Title || currentSeries.title}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600">
                      {singleSession?.Date || 'Jadual Terkini'} •{' '}
                      {singleSession?.Time_Slot || currentSeries.timeSlot}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-lg bg-[#0F172A] px-3 py-1.5 font-mono text-sm font-extrabold text-[#F59E0B]">
                    RM{BASE_CLASS_PRICE_RM.toFixed(2)}
                  </span>
                </div>
              ) : (
                <>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {seriesPackageOptions.map((pkg) => {
                      const active = packageId === pkg.id;
                      const priceLabel =
                        pkg.priceRM !== null ? formatRM(pkg.priceRM) : 'RM15 / kelas';
                      const pkgSessions =
                        pkg.id === 'custom'
                          ? seriesSessions
                          : seriesSessions.filter((s) =>
                              pkg.defaultSessions.includes(s.Session_No),
                            );
                      const isPkgFull =
                        pkg.id === 'custom'
                          ? seriesSessions.length > 0 &&
                            seriesSessions.every((s) => Boolean(s.isFull))
                          : pkgSessions.some((s) => Boolean(s.isFull));
                      return (
                        <button
                          key={pkg.id}
                          type="button"
                          disabled={isPkgFull}
                          onClick={() => setPackageId(pkg.id)}
                          className={`flex items-start justify-between gap-2 rounded-2xl border p-3.5 text-left transition ${
                            isPkgFull
                              ? 'cursor-not-allowed border-slate-200 bg-slate-100/80 opacity-60'
                              : active
                                ? 'border-[#2563EB] bg-blue-50/75 ring-2 ring-[#2563EB]/20'
                                : 'border-slate-200 bg-white/80 hover:border-slate-300'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-[#0F172A]">{pkg.name}</p>
                            <p className="mt-0.5 text-xs text-slate-500">
                              {isPkgFull ? 'Slot sesi dalam pakej ini telah penuh.' : pkg.subtitle}
                            </p>
                          </div>
                          <div className="flex shrink-0 flex-col items-end gap-0.5">
                            {pkg.originalPriceRM && !isPkgFull && (
                              <span className="font-mono text-[10px] text-slate-400 line-through">
                                RM{pkg.originalPriceRM}
                              </span>
                            )}
                            <span
                              className={`rounded-lg px-2.5 py-1 font-mono text-xs font-bold ${
                                isPkgFull
                                  ? 'bg-red-100 text-[#DC2626]'
                                  : 'bg-[#0F172A] text-[#F59E0B]'
                              }`}
                            >
                              {isPkgFull ? 'PENUH' : priceLabel}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {packageId === 'custom' && (
                    <div className="mt-3 rounded-2xl border border-blue-200 bg-blue-50/50 p-3.5">
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-[#0F172A]">
                          Tandakan Sesi Pilihan Anda (RM15 setiap sesi):
                        </p>
                        <span className="font-mono text-xs font-bold text-[#2563EB]">
                          {isFullCustomSelected
                            ? `${customSessions.length} sesi (Diskaun 10%!) = ${formatRM(fullPricing.discountedRM)}`
                            : `${customSessions.length} sesi = RM${customSessions.length * 15}`}
                        </span>
                      </div>
                      <div className="grid gap-1.5 sm:grid-cols-2">
                        {seriesSessions.map((s) => {
                          const isFull = Boolean(s.isFull);
                          const checked = !isFull && customSessions.includes(s.Session_No);
                          return (
                            <button
                              key={s.Session_No}
                              type="button"
                              disabled={isFull}
                              onClick={() => toggleCustomSession(s.Session_No)}
                              className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-left text-xs transition ${
                                isFull
                                  ? 'cursor-not-allowed border-slate-200 bg-slate-100/80 text-slate-400'
                                  : checked
                                    ? 'border-[#2563EB] bg-white font-semibold text-[#0F172A]'
                                    : 'border-slate-200/70 bg-white/50 text-slate-600'
                              }`}
                            >
                              <div className="flex min-w-0 items-center gap-2">
                                <span
                                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                                    isFull
                                      ? 'border-slate-300 bg-slate-200'
                                      : checked
                                        ? 'border-[#2563EB] bg-[#2563EB] text-white'
                                        : 'border-slate-300 bg-white'
                                  }`}
                                >
                                  {checked && <Check className="h-3 w-3" />}
                                </span>
                                <span className="truncate">
                                  <strong>
                                    Sesi {String(getDisplaySessionNo(currentSeries, s.Session_No)).padStart(2, '0')}:
                                  </strong>{' '}
                                  {s.Topic_Title}
                                </span>
                              </div>
                              {isFull && (
                                <span className="shrink-0 rounded-md bg-red-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#DC2626]">
                                  PENUH
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* 2. Student Details */}
            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
                2. Maklumat Pelajar &amp; Ibu Bapa
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Nama Penuh Pelajar *
                  </label>
                  <input
                    required
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value.toUpperCase())}
                    placeholder="CONTOH: AHMAD DANIAL BIN HAKIM"
                    className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm uppercase"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Tingkatan *
                  </label>
                  <select
                    value={formLevel}
                    onChange={(e) => setFormLevel(e.target.value as FormLevel)}
                    className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm font-medium"
                  >
                    <option value="F3">Tingkatan 3 (Naik Tingkatan 4)</option>
                    <option value="F4">Tingkatan 4 (Ulang Kaji)</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Nama Sekolah *
                  </label>
                  <input
                    required
                    type="text"
                    value={schoolName}
                    onChange={(e) => setSchoolName(e.target.value.toUpperCase())}
                    placeholder="CONTOH: MRSM BAGAN DATUK"
                    className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm uppercase"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Emel Gmail Pelajar (Untuk Log Masuk Portal) *
                  </label>
                  <input
                    required
                    type="email"
                    value={studentGmail}
                    onChange={(e) => setStudentGmail(e.target.value)}
                    placeholder="Contoh: pelajar.kimia@gmail.com"
                    className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Nama Ibu / Bapa / Waris *
                  </label>
                  <input
                    required
                    type="text"
                    value={parentName}
                    onChange={(e) => setParentName(e.target.value)}
                    placeholder="Contoh: Puan Norazlina binti Ahmad"
                    className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    No. WhatsApp Ibu / Bapa / Penjaga *
                  </label>
                  <input
                    required
                    type="tel"
                    value={parentWhatsapp}
                    onChange={(e) => setParentWhatsapp(e.target.value)}
                    placeholder="Contoh: 019-1234567"
                    className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>
            </div>

            {/* 3. DuitNow QR & Receipt Upload */}
            <div className="space-y-3">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                3. Pembayaran DuitNow QR &amp; Muat Naik Resit
              </label>

              <DuitNowQrCard qrImageUrl={qrImageUrl} amountRM={totalPriceRM} />

              <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-white/70 p-5 text-center transition hover:border-[#2563EB] hover:bg-blue-50/40">
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,.pdf"
                  onChange={handleFileChange}
                  className="hidden"
                />
                {receiptFile ? (
                  <div className="flex items-center gap-2.5 text-emerald-700">
                    <FileUp className="h-6 w-6" />
                    <div className="text-left">
                      <p className="text-sm font-bold">{receiptFile.name}</p>
                      <p className="text-xs text-slate-500">
                        {(receiptFile.size / 1024).toFixed(0)} KB • Klik untuk tukar fail
                      </p>
                    </div>
                  </div>
                ) : (
                  <>
                    <UploadCloud className="h-8 w-8 text-[#2563EB]" />
                    <p className="mt-2 text-sm font-bold text-[#0F172A]">
                      Klik untuk muat naik resit bayaran
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Format disokong: JPG, PNG, WEBP atau PDF (Maksimum 5MB)
                    </p>
                  </>
                )}
              </label>
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-slate-200/80 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-slate-500">
                Jumlah Yuran:{' '}
                <strong className="font-mono text-base text-[#0F172A]">
                  RM{totalPriceRM.toFixed(2)}
                </strong>{' '}
                ({selectedSessions.length} sesi)
              </p>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-700 disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Sedang Memuat Naik &amp; Mendaftar...
                  </>
                ) : (
                  'Hantar Pendaftaran & Resit'
                )}
              </button>
            </div>
          </form>
        )}
      </motion.div>
    </div>
  );
}
