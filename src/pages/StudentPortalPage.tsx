import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  FileText,
  FlaskConical,
  GraduationCap,
  Hourglass,
  Loader2,
  Lock,
  LogIn,
  MessageCircle,
  PlayCircle,
  RefreshCw,
  Smartphone,
  Sparkles,
  Video,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { detectInAppBrowser } from '../lib/browserEnv';
import {
  fetchStudentDashboard,
  joinLiveSession,
  watchSessionRecording,
} from '../lib/api';
import { generateCertificatePdf } from '../lib/certificate';
import {
  getDisplaySessionNo,
  getSeriesById,
  isEligibleForNotaKimiaVip,
  parseSessionMaterials,
  resolveStudentSeriesId,
} from '../data/curriculum';
import type { PackageId, StudentDashboardResponse } from '../types';

interface StudentPortalPageProps {
  onOpenLogin: () => void;
  onOpenEnroll: (packageId?: PackageId, sessionNo?: number | null, seriesId?: string) => void;
}

export function StudentPortalPage({
  onOpenLogin,
  onOpenEnroll,
}: StudentPortalPageProps) {
  const { user, token } = useAuth();
  const { showToast } = useToast();

  const [data, setData] = useState<StudentDashboardResponse | null>(null);
  const [, setSelectedSeriesId] = useState<string>('');
  const selectedSeriesRef = useRef<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [joiningSessionNo, setJoiningSessionNo] = useState<number | null>(null);
  const [watchingSessionNo, setWatchingSessionNo] = useState<number | null>(null);
  const [readyMeetUrl, setReadyMeetUrl] = useState<{ sessionNo: number; url: string } | null>(null);
  const [readyRecordingUrl, setReadyRecordingUrl] = useState<{ sessionNo: number; url: string } | null>(null);
  const inApp = useMemo(() => detectInAppBrowser(), []);

  const loadDashboard = useCallback(
    async (overrideSeriesId?: string) => {
      if (!token) {
        setData(null);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const targetSeries = overrideSeriesId ?? (selectedSeriesRef.current || undefined);
        const res = await fetchStudentDashboard(token, targetSeries);
        setData(res);
        if (res.activeSeriesId && res.activeSeriesId !== selectedSeriesRef.current) {
          selectedSeriesRef.current = res.activeSeriesId;
          setSelectedSeriesId(res.activeSeriesId);
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Gagal memuatkan data Portal Pelajar.',
        );
      } finally {
        setLoading(false);
      }
    },
    [token],
  );

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const uniqueAttendedSessions = useMemo(() => {
    if (!data?.attendance) return new Set<number>();
    return new Set(data.attendance.map((a) => Number(a.Session_No)));
  }, [data]);

  const totalSessions = data?.sessions.length || 6;
  const minCertSessions = Math.max(1, Math.ceil(totalSessions * 0.7));
  const attendedCount = uniqueAttendedSessions.size;
  const isCertificateUnlocked = attendedCount >= minCertSessions;

  const nextLiveSession = useMemo(() => {
    if (!data?.sessions) return null;
    const unlocked = data.sessions.filter((s) => s.isUnlocked);
    return (
      unlocked.find((s) => s.Is_Live_Open) ||
      unlocked.find((s) => !s.hasRecording) ||
      unlocked[0] ||
      null
    );
  }, [data]);

  const handleJoinMeet = async (sessionNo: number) => {
    if (!token) return;
    // Open tab synchronously inside the click gesture so Safari/mobile pop-up blockers do not block it
    const popup = window.open('', '_blank');
    if (popup) {
      popup.opener = null;
      try {
        popup.document.write(
          '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Membuka Google Meet...</title></head><body style="font-family:system-ui,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;background:#0F172A;color:#fff;text-align:center;padding:24px;"><div><h2 style="margin:0 0 8px;">Kehadiran sedang direkodkan...</h2><p style="margin:0;opacity:.75;">Sila tunggu sebentar, Google Meet akan dibuka secara automatik.</p></div></body></html>',
        );
      } catch {
        // Ignore cross-origin write restrictions
      }
    }
    setJoiningSessionNo(sessionNo);
    try {
      const res = await joinLiveSession(token, sessionNo);
      setReadyMeetUrl({ sessionNo, url: res.meetUrl });
      if (popup && !popup.closed) {
        popup.location.href = res.meetUrl;
        showToast(
          `Kehadiran Live Sesi ${sessionNo} direkodkan! Membuka Google Meet...`,
          'success',
        );
      } else {
        showToast(
          `Kehadiran direkodkan! Jika Google Meet tidak terbuka automatik, tekan butang "Buka Google Meet Sekarang".`,
          'info',
        );
      }
      loadDashboard().catch(() => {});
    } catch (err) {
      if (popup && !popup.closed) popup.close();
      showToast(
        err instanceof Error ? err.message : 'Tidak dapat menyertai Google Meet.',
        'error',
      );
    } finally {
      setJoiningSessionNo(null);
    }
  };

  const handleWatchRecording = async (sessionNo: number) => {
    if (!token) return;
    const popup = window.open('', '_blank');
    if (popup) {
      popup.opener = null;
    }
    setWatchingSessionNo(sessionNo);
    try {
      const res = await watchSessionRecording(token, sessionNo);
      setReadyRecordingUrl({ sessionNo, url: res.recordingUrl });
      if (popup && !popup.closed) {
        popup.location.href = res.recordingUrl;
        showToast(
          `Kehadiran Rakaman Sesi ${sessionNo} direkodkan! Membuka video...`,
          'success',
        );
      } else {
        showToast(
          `Kehadiran direkodkan! Tekan pautan "Buka Rakaman Sekarang" jika video tidak terbuka automatik.`,
          'info',
        );
      }
      loadDashboard().catch(() => {});
    } catch (err) {
      if (popup && !popup.closed) popup.close();
      showToast(
        err instanceof Error ? err.message : 'Tidak dapat membuka rakaman ulangan.',
        'error',
      );
    } finally {
      setWatchingSessionNo(null);
    }
  };

  const handleDownloadCertificate = async () => {
    if (!data?.student) return;
    const serial = await generateCertificatePdf(
      data.student,
      attendedCount,
      totalSessions,
      data.seriesCatalog,
    );
    showToast(`Sijil Penyertaan (${serial}) berjaya dimuat turun!`, 'success');
  };

  // State 1: Not Logged In
  if (!user || !token) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16">
        <div className="glass-card p-8 text-center sm:p-12">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-[#0F172A] text-white">
            <GraduationCap className="h-8 w-8 text-[#F59E0B]" />
          </div>
          <h1 className="mt-5 text-2xl font-extrabold text-[#0F172A] sm:text-3xl">
            Portal Pelajar Akademi Kimia
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
            Sila log masuk menggunakan akaun Google / Gmail yang didaftarkan untuk membuka
            kelas Google Meet, muat turun modul PDF, rakaman dan sijil penyertaan.
          </p>
          {inApp.isInApp && (
            <div className="mx-auto mt-5 max-w-md rounded-2xl border border-amber-300 bg-amber-50/90 p-4 text-left text-xs text-amber-950">
              <div className="flex items-start gap-2.5">
                <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" />
                <div>
                  <p className="font-extrabold">
                    Pelayar {inApp.appName} dikesan — Buka di Chrome / Safari untuk Log Masuk
                  </p>
                  <p className="mt-1 leading-relaxed text-amber-900">
                    Untuk keselamatan akaun Google, sila buka pautan ini menggunakan{' '}
                    <strong>Google Chrome</strong> atau <strong>Safari</strong> (tekan menu{' '}
                    <code>⋮</code> / <code>•••</code> di penjuru dan pilih{' '}
                    <em>Open in Browser</em>).
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {inApp.chromeIntentUrl && (
                      <a
                        href={inApp.chromeIntentUrl}
                        className="inline-flex items-center gap-1 rounded-xl bg-[#0F172A] px-3 py-1.5 font-bold text-white"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Buka Terus di Chrome
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        await navigator.clipboard.writeText(window.location.href);
                        showToast('Pautan Portal disalin! Buka di Chrome atau Safari.', 'success');
                      }}
                      className="inline-flex items-center gap-1 rounded-xl border border-amber-300 bg-white px-3 py-1.5 font-bold text-amber-950"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Salin Pautan Portal
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={onOpenLogin}
            className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-[#2563EB] px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-700"
          >
            <LogIn className="h-4 w-4" />
            Log Masuk Dengan Google
          </button>
        </div>
      </main>
    );
  }

  if (loading && !data) {
    return (
      <main className="mx-auto flex max-w-5xl flex-col items-center justify-center px-4 py-24">
        <Loader2 className="h-9 w-9 animate-spin text-[#2563EB]" />
        <p className="mt-3 text-sm font-semibold text-slate-600">
          Menyemak rekod pendaftaran anda di Google Sheets...
        </p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16">
        <div className="glass-card p-8 text-center">
          <AlertTriangle className="mx-auto h-10 w-10 text-[#DC2626]" />
          <h2 className="mt-3 text-xl font-extrabold text-[#0F172A]">
            Ralat Memuatkan Portal
          </h2>
          <p className="mt-1 text-sm text-slate-600">{error}</p>
          <button
            type="button"
            onClick={() => loadDashboard()}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#0F172A] px-5 py-2.5 text-sm font-bold text-white"
          >
            <RefreshCw className="h-4 w-4" />
            Cuba Lagi
          </button>
        </div>
      </main>
    );
  }

  const student = data?.student ?? null;

  // State 2: Not Registered in Students Sheet
  if (!student) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-14">
        <div className="glass-card p-8 text-center sm:p-10">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-slate-100 text-slate-600">
            <Lock className="h-8 w-8" />
          </div>
          <span className="mt-4 inline-block rounded-full bg-slate-100 px-3 py-1 font-mono text-xs font-bold text-slate-700">
            {user.email}
          </span>
          <h1 className="mt-3 text-2xl font-extrabold text-[#0F172A]">
            Akaun Belum Berdaftar di Akademi Kimia
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
            Emel Gmail ini belum ditemui dalam senarai pelajar berdaftar. Lengkapkan borang
            pendaftaran dan muat naik resit DuitNow untuk mengaktifkan akses portal anda.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => onOpenEnroll('full')}
              className="inline-flex items-center gap-2 rounded-2xl bg-[#2563EB] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/25 hover:bg-blue-700"
            >
              <Sparkles className="h-4 w-4" />
              Lengkapkan Pendaftaran &amp; Bayaran
            </button>
            <button
              type="button"
              onClick={onOpenLogin}
              className="rounded-2xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
            >
              Tukar Akaun Gmail
            </button>
          </div>
        </div>
      </main>
    );
  }

  const catalog = data?.seriesCatalog;
  const enrollments = data?.enrollments || (data?.student ? [data.student] : []);
  const activeSeries = data?.student
    ? getSeriesById(resolveStudentSeriesId(data.student, catalog), catalog)
    : null;
  const hasNotaKimiaVip = isEligibleForNotaKimiaVip(data?.student, catalog);

  const seriesSwitcherBar =
    enrollments.length > 1 ? (
      <div className="mb-5 flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200/80 bg-white/80 p-2.5 shadow-xs">
        <span className="px-2 text-xs font-bold uppercase tracking-wider text-slate-500">
          Siri Berdaftar:
        </span>
        {enrollments.map((enr) => {
          const enrSeries = getSeriesById(resolveStudentSeriesId(enr, catalog), catalog);
          const isCurrent =
            data?.student?.Student_ID === enr.Student_ID ||
            resolveStudentSeriesId(data?.student, catalog) === enrSeries.id;
          return (
            <button
              key={`${enr.Student_ID}-${enrSeries.id}`}
              type="button"
              onClick={() => {
                selectedSeriesRef.current = enrSeries.id;
                setSelectedSeriesId(enrSeries.id);
                loadDashboard(enrSeries.id);
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                isCurrent
                  ? 'bg-[#0F172A] text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <span>{enrSeries.code}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                  enr.Payment_Status === 'Active'
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : enr.Payment_Status === 'Pending'
                      ? 'bg-amber-400/25 text-amber-700'
                      : 'bg-red-400/25 text-red-700'
                }`}
              >
                {enr.Payment_Status === 'Active'
                  ? 'Aktif'
                  : enr.Payment_Status === 'Pending'
                    ? 'Menunggu'
                    : 'Ditolak'}
              </span>
            </button>
          );
        })}
      </div>
    ) : null;

  // State 3: Pending Payment Verification
  if (student.Payment_Status === 'Pending') {
    return (
      <main className="mx-auto max-w-3xl px-4 py-14">
        {seriesSwitcherBar}
        <div className="glass-card border-amber-200/80 p-8 text-center sm:p-10">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-amber-100 text-[#F59E0B]">
            <Hourglass className="h-8 w-8" />
          </div>
          <span className="mt-4 inline-block rounded-full bg-amber-100 px-3.5 py-1 text-xs font-extrabold text-amber-800">
            STATUS: MENUNGGU PENGESAHAN
          </span>
          <h1 className="mt-3 text-2xl font-extrabold text-[#0F172A]">
            Pendaftaran Diterima! Pembayaran anda sedang disahkan oleh Cikgu Hafreez.
          </h1>
          <p className="mx-auto mt-2 max-w-lg text-sm text-slate-600">
            Terima kasih, <strong>{student.Full_Name}</strong>. Sebaik sahaja resit bayaran
            anda disahkan oleh admin, semua pautan Google Meet, Modul PDF dan Rakaman akan
            dibuka secara automatik di halaman ini.
          </p>

          <div className="mx-auto mt-6 max-w-md rounded-2xl border border-slate-200/80 bg-white/80 p-4 text-left text-sm">
            <div className="flex justify-between py-1">
              <span className="text-slate-500">ID Pelajar:</span>
              <span className="font-mono font-bold text-[#0F172A]">{student.Student_ID}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-500">Pakej Dipilih:</span>
              <span className="font-semibold text-[#0F172A]">
                {student.Selected_Package}
              </span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-500">Sesi Terangkum:</span>
              <span className="font-mono text-xs font-bold text-[#2563EB]">
                Sesi {student.Unlocked_Sessions}
              </span>
            </div>
          </div>

          <div className="mt-6 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => loadDashboard()}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0F172A] px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800"
            >
              <RefreshCw className="h-4 w-4" />
              Semak Status Terkini
            </button>
          </div>
        </div>
      </main>
    );
  }

  // State 4: Rejected
  if (student.Payment_Status === 'Rejected') {
    return (
      <main className="mx-auto max-w-3xl px-4 py-14">
        {seriesSwitcherBar}
        <div className="glass-card border-red-200 p-8 text-center sm:p-10">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-red-100 text-[#DC2626]">
            <AlertTriangle className="h-8 w-8" />
          </div>
          <span className="mt-4 inline-block rounded-full bg-red-100 px-3.5 py-1 text-xs font-extrabold text-[#DC2626]">
            STATUS: PENGESAHAN DITOLAK
          </span>
          <h1 className="mt-3 text-2xl font-extrabold text-[#0F172A]">
            Pengesahan Pembayaran Tidak Berjaya
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
            Resit bayaran bagi <strong>{student.Student_Gmail}</strong> tidak dapat disahkan.
            Sila muat naik semula resit yang jelas atau hubungi Cikgu Hafreez.
          </p>
          <button
            type="button"
            onClick={() => onOpenEnroll('full', null, activeSeries?.id)}
            className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-[#DC2626] px-6 py-3 text-sm font-bold text-white hover:bg-red-700"
          >
            Hantar Semula Pendaftaran &amp; Resit
          </button>
        </div>
      </main>
    );
  }

  // State 5: ACTIVE STUDENT DASHBOARD
  return (
    <main className="mx-auto max-w-7xl space-y-8 px-3 pb-20 pt-6 sm:px-6">
      {seriesSwitcherBar}
      {/* Top Student Greeting Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-800">
              <CheckCircle2 className="h-3.5 w-3.5" />
              PELAJAR AKTIF • {student.Student_ID}
            </span>
            {activeSeries && (
              <span className="rounded-full bg-[#0F172A] px-3 py-1 text-xs font-extrabold text-[#F59E0B]">
                {activeSeries.code} • {activeSeries.shortTitle}
              </span>
            )}
            {hasNotaKimiaVip && (
              <a
                href="https://notakimia.cikguhafreez.my"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-extrabold text-amber-900 transition hover:bg-amber-100"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#F59E0B]" />
                VIP Percuma Nota Kimia Aktif →
              </a>
            )}
            {data?.settings?.WhatsApp_Group_URL && (
              <a
                href={data.settings.WhatsApp_Group_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-sky-300 bg-sky-50 px-3 py-1 text-xs font-extrabold text-sky-800 transition hover:bg-sky-100"
              >
                <MessageCircle className="h-3.5 w-3.5 text-sky-600" />
                {data.settings.WhatsApp_Group_URL.includes('t.me')
                  ? 'Sertai Group Telegram Komuniti →'
                  : 'Sertai Group WhatsApp Kelas →'}
              </a>
            )}
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
              {student.Form_Level === 'F3' ? 'Tingkatan 3' : 'Tingkatan 4'} •{' '}
              {student.School_Name}
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-extrabold text-[#0F172A] sm:text-3xl">
            Selamat Datang, {student.Full_Name}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => loadDashboard()}
          className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white/90 px-4 py-2 text-xs font-bold text-slate-700 shadow-sm hover:bg-slate-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Segar Semula
        </button>
      </div>

      {/* Bento Top Row: Next Live Class Hero + Attendance & Auto-Certificate */}
      <section className="grid gap-5 lg:grid-cols-12">
        {/* Next Live Class Hero Card */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-dark relative overflow-hidden p-6 sm:p-8 lg:col-span-7"
        >
          <div className="pointer-events-none absolute -right-12 -top-12 h-52 w-52 rounded-full bg-[#2563EB]/30 blur-3xl" />

          {nextLiveSession ? (
            <div className="relative z-10 flex h-full flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  {nextLiveSession.Is_Live_Open ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DC2626] px-3 py-1 text-xs font-extrabold text-white">
                      <span className="live-dot h-2 w-2 rounded-full bg-white" />
                      KELAS LIVE SEDANG DIBUKA
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-blue-200">
                      <Calendar className="h-3.5 w-3.5" />
                      KELAS SETERUSNYA
                    </span>
                  )}
                  <span className="rounded-full bg-white/10 px-3 py-1 font-mono text-xs font-bold text-[#F59E0B]">
                    {nextLiveSession.Session_No === 99
                      ? 'SESI KHAS'
                      : `SESI ${String(getDisplaySessionNo(activeSeries, nextLiveSession.Session_No)).padStart(2, '0')}`}{' '}
                    • {nextLiveSession.Chapter}
                  </span>
                </div>

                <h2 className="mt-4 text-2xl font-extrabold text-white sm:text-3xl">
                  {nextLiveSession.Topic_Title}
                </h2>

                <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-slate-300">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="h-4 w-4 text-blue-300" />
                    {nextLiveSession.Date}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-amber-300" />
                    {nextLiveSession.Time_Slot}
                  </span>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={
                    !nextLiveSession.Is_Live_Open ||
                    joiningSessionNo === nextLiveSession.Session_No
                  }
                  onClick={() => handleJoinMeet(nextLiveSession.Session_No)}
                  className={`inline-flex items-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-extrabold transition ${
                    nextLiveSession.Is_Live_Open
                      ? 'bg-[#DC2626] text-white shadow-lg shadow-red-600/35 hover:bg-red-500'
                      : 'cursor-not-allowed bg-white/10 text-slate-400'
                  }`}
                >
                  {joiningSessionNo === nextLiveSession.Session_No ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Video className="h-4 w-4" />
                  )}
                  {nextLiveSession.Is_Live_Open
                    ? 'Masuk Kelas Google Meet'
                    : 'Bilik Meet Belum Dibuka'}
                </button>

                <span className="text-xs text-slate-400">
                  Kehadiran anda direkod automatik apabila butang diklik.
                </span>
              </div>

              {readyMeetUrl && readyMeetUrl.sessionNo === nextLiveSession.Session_No && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-3 text-xs text-emerald-100">
                  <span className="font-semibold">
                    Kehadiran direkodkan! Jika Google Meet tidak terbuka secara automatik:
                  </span>
                  <a
                    href={readyMeetUrl.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-emerald-400"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Buka Google Meet Sekarang
                  </a>
                </div>
              )}
              {readyRecordingUrl && readyRecordingUrl.sessionNo === nextLiveSession.Session_No && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-blue-400/40 bg-blue-500/15 px-4 py-2.5 text-xs text-blue-100">
                  <span className="font-semibold">
                    Pautan rakaman sedia dibuka:
                  </span>
                  <a
                    href={readyRecordingUrl.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-500 px-3 py-1.5 text-xs font-extrabold text-white hover:bg-blue-400"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Buka Rakaman Sekarang
                  </a>
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-slate-300">Tiada sesi dijumpai untuk pakej anda.</p>
          )}
        </motion.div>

        {/* Attendance Progress & Auto-Certificate Card */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.06 }}
          className="glass-card flex flex-col justify-between p-6 lg:col-span-5"
        >
          <div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                <Award className="h-4 w-4 text-[#F59E0B]" />
                Rekod Kehadiran &amp; Sijil
              </span>
              <span className="font-mono text-sm font-extrabold text-[#2563EB]">
                {attendedCount}/{totalSessions} Sesi Hadir
              </span>
            </div>

            <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-slate-200/80">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#F59E0B] transition-all duration-500"
                style={{ width: `${Math.min(100, Math.round((attendedCount / totalSessions) * 100))}%` }}
              />
            </div>

            <div className="mt-4 grid grid-cols-6 gap-1.5">
              {Array.from({ length: totalSessions }, (_, idx) => {
                const n = idx + 1;
                const done = uniqueAttendedSessions.has(n);
                return (
                  <div
                    key={n}
                    title={`Sesi ${n}: ${done ? 'Hadir' : 'Belum Hadir'}`}
                    className={`flex h-8 items-center justify-center rounded-lg font-mono text-xs font-bold ${
                      done
                        ? 'bg-[#2563EB] text-white shadow-sm'
                        : 'border border-slate-200 bg-white/80 text-slate-400'
                    }`}
                  >
                    {n}
                  </div>
                );
              })}
            </div>

            <p className="mt-3 text-xs text-slate-600">
              {isCertificateUnlocked
                ? `Tahniah! Anda telah mencapai sekurang-kurangnya ${minCertSessions} sesi kehadiran dan layak memuat turun Sijil Penyertaan rasmi.`
                : `Hadiri ${minCertSessions - attendedCount} lagi sesi (Live atau Rakaman) untuk membuka muat turun Sijil Penyertaan PDF.`}
            </p>
          </div>

          <button
            type="button"
            disabled={!isCertificateUnlocked}
            onClick={handleDownloadCertificate}
            className={`mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-extrabold transition ${
              isCertificateUnlocked
                ? 'bg-[#0F172A] text-[#F59E0B] shadow-md hover:bg-slate-800'
                : 'cursor-not-allowed border border-slate-200 bg-slate-100 text-slate-400'
            }`}
          >
            {isCertificateUnlocked ? (
              <Award className="h-4 w-4" />
            ) : (
              <Lock className="h-4 w-4" />
            )}
            Muat Turun Sijil Penyertaan (PDF)
          </button>
        </motion.div>
      </section>

      {/* 10-Session Learning Bento Cards */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-extrabold text-[#0F172A] sm:text-2xl">
              Modul Pembelajaran &amp; Bahan Sesi (1–{totalSessions})
            </h2>
            <p className="text-xs text-slate-600 sm:text-sm">
              Pakej Aktif: <strong>{student.Selected_Package}</strong>
            </p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {data?.sessions.map((session) => {
            const attended = uniqueAttendedSessions.has(session.Session_No);
            return (
              <div
                key={session.Session_No}
                className={`glass-card flex flex-col justify-between p-5 transition ${
                  !session.isUnlocked ? 'opacity-75' : ''
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded-lg bg-[#0F172A] px-2.5 py-1 font-mono text-xs font-bold text-white">
                        {session.Session_No === 99
                          ? 'SESI KHAS'
                          : `SESI ${String(getDisplaySessionNo(activeSeries, session.Session_No)).padStart(2, '0')}`}
                      </span>
                      <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-[#2563EB]">
                        {session.Chapter}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {attended && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                          <CheckCircle2 className="h-3 w-3" />
                          Hadir
                        </span>
                      )}
                      {session.Is_Live_Open && session.isUnlocked && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#DC2626] px-2.5 py-0.5 text-[11px] font-bold text-white">
                          <span className="live-dot h-1.5 w-1.5 rounded-full bg-white" />
                          LIVE
                        </span>
                      )}
                      {!session.isUnlocked && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
                          <Lock className="h-3 w-3" />
                          Terkunci
                        </span>
                      )}
                    </div>
                  </div>

                  <h3 className="mt-3 text-base font-extrabold text-[#0F172A]">
                    {session.Topic_Title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    {session.Date} • {session.Time_Slot}
                  </p>
                </div>

                {session.isUnlocked ? (
                  <div className="mt-4 space-y-2.5 border-t border-slate-200/75 pt-4">
                    <div className="flex flex-wrap gap-2">
                      {session.Is_Live_Open && (
                        <button
                          type="button"
                          disabled={joiningSessionNo === session.Session_No}
                          onClick={() => handleJoinMeet(session.Session_No)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#DC2626] px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-red-700"
                        >
                          <Video className="h-3.5 w-3.5" />
                          Masuk Kelas Google Meet
                        </button>
                      )}

                      {parseSessionMaterials(session.Worksheet_PDF_URL).map((mat, idx) => (
                        <a
                          key={`${mat.url}-${idx}`}
                          href={mat.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F172A] px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800"
                        >
                          <FileText className="h-3.5 w-3.5 shrink-0 text-[#F59E0B]" />
                          <span className="max-w-[180px] truncate">
                            {parseSessionMaterials(session.Worksheet_PDF_URL).length > 1
                              ? mat.name
                              : 'Muat Turun Modul / Bahan'}
                          </span>
                        </a>
                      ))}

                      {parseSessionMaterials(session.Answer_PDF_URL).map((mat, idx) => (
                        <a
                          key={`${mat.url}-${idx}`}
                          href={mat.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                        >
                          <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                          <span className="max-w-[180px] truncate">
                            {parseSessionMaterials(session.Answer_PDF_URL).length > 1
                              ? `Skema: ${mat.name}`
                              : 'Skema Jawapan'}
                          </span>
                        </a>
                      ))}

                      {session.hasRecording && (
                        <button
                          type="button"
                          disabled={watchingSessionNo === session.Session_No}
                          onClick={() => handleWatchRecording(session.Session_No)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-700"
                        >
                          {watchingSessionNo === session.Session_No ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <PlayCircle className="h-3.5 w-3.5" />
                          )}
                          Tonton Rakaman Ulangan
                        </button>
                      )}
                    </div>

                    {/* Ecosystem Pills */}
                    <div className="flex flex-wrap gap-2 pt-1">
                      <a
                        href={session.NotaKimia_URL || 'https://notakimia.cikguhafreez.my'}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50/90 px-3 py-1 text-[11px] font-bold text-amber-800 hover:bg-amber-100"
                      >
                        <BookOpen className="h-3 w-3" />
                        Buka Nota Kimia
                      </a>
                      <a
                        href={
                          session.SimulasiKimia_URL ||
                          'https://simulasikimia.cikguhafreez.my'
                        }
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50/90 px-3 py-1 text-[11px] font-bold text-[#2563EB] hover:bg-blue-100"
                      >
                        <FlaskConical className="h-3 w-3" />
                        Buka Simulasi Kimia
                      </a>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 flex items-center justify-between border-t border-slate-200/75 pt-3 text-xs text-slate-500">
                    <span>Sesi ini tidak termasuk dalam pakej semasa anda.</span>
                    <button
                      type="button"
                      onClick={() => onOpenEnroll('custom')}
                      className="font-bold text-[#2563EB] hover:underline"
                    >
                      Tambah Sesi
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}
