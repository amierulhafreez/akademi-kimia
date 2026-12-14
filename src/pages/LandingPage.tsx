import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  Check,
  Clock,
  ExternalLink,
  Eye,
  FlaskConical,
  GraduationCap,
  Layers,
  Lock,
  Radio,
  Sparkles,
  Tag,
  Users,
  Video,
  X,
} from 'lucide-react';
import type { PackageId, PublicSession, SeriesDefinition } from '../types';
import {
  BASE_CLASS_PRICE_RM,
  ECOSYSTEM_WEB_APPS,
  MAX_SESSION_SEATS,
  PACKAGE_OPTIONS,
  PORTAL_UTAMA_LINK,
  SERIES_CATALOG,
  SIRI_1_LESSON_BLUEPRINTS,
  formatRM,
  getFullSeriesPricing,
} from '../data/curriculum';

interface LandingPageProps {
  sessions: PublicSession[];
  seriesCatalog?: SeriesDefinition[];
  visitorCount: number | null;
  onOpenEnroll: (
    packageId?: PackageId,
    sessionNo?: number | null,
    seriesId?: string,
  ) => void;
  onOpenLogin: () => void;
}

export function LandingPage({
  sessions,
  seriesCatalog = SERIES_CATALOG,
  visitorCount,
  onOpenEnroll,
  onOpenLogin,
}: LandingPageProps) {
  const [selectedSeriesId, setSelectedSeriesId] = useState<string>(seriesCatalog[0]?.id || SERIES_CATALOG[0].id);
  const [seriesModalOpen, setSeriesModalOpen] = useState(false);
  const [chapterFilter, setChapterFilter] = useState<'all' | 'bab2' | 'bab3'>('all');

  const activeSeries = useMemo(
    () => seriesCatalog.find((s) => s.id === selectedSeriesId) || seriesCatalog[0] || SERIES_CATALOG[0],
    [seriesCatalog, selectedSeriesId],
  );

  const openSeries = useMemo(
    () =>
      seriesCatalog.find((s) => s.id === 'siri-persediaan-f4-f5') ||
      seriesCatalog.find((s) => s.status === 'open') ||
      seriesCatalog[0] ||
      SERIES_CATALOG[0],
    [seriesCatalog],
  );
  const siri1Sessions = useMemo(
    () => sessions.filter((s) => openSeries.sessionNos.includes(s.Session_No)),
    [sessions, openSeries],
  );
  const activeSeriesSessions = useMemo(
    () => sessions.filter((s) => activeSeries.sessionNos.includes(s.Session_No)),
    [sessions, activeSeries],
  );
  const singleActiveSession = activeSeriesSessions[0];

  const openSeriesCount = siri1Sessions.length || openSeries.sessionCount;
  const activeSeriesCount = activeSeriesSessions.length || activeSeries.sessionCount;
  const openSeriesPricing = useMemo(
    () => getFullSeriesPricing(openSeriesCount),
    [openSeriesCount],
  );
  const activeSeriesPricing = useMemo(
    () => getFullSeriesPricing(activeSeriesCount),
    [activeSeriesCount],
  );

  const featuredSession = useMemo(() => {
    if (!siri1Sessions.length) return null;
    return siri1Sessions.find((s) => s.Is_Live_Open) || siri1Sessions[0];
  }, [siri1Sessions]);

  const upcomingAfterFeatured = useMemo(() => {
    if (!siri1Sessions.length || !featuredSession) return [];
    return siri1Sessions
      .filter((s) => s.Session_No > featuredSession.Session_No)
      .slice(0, 2);
  }, [siri1Sessions, featuredSession]);

  const filteredSessions = useMemo(() => {
    const base = activeSeriesSessions;
    if (activeSeries.id !== 'siri-persediaan-f4-f5') return base;
    if (chapterFilter === 'bab2') {
      return base.filter((s) => s.Chapter.startsWith('Bab 2'));
    }
    if (chapterFilter === 'bab3') {
      return base.filter((s) => s.Chapter.startsWith('Bab 3'));
    }
    return base;
  }, [activeSeries.id, activeSeriesSessions, chapterFilter]);

  const isFeaturedLive = Boolean(featuredSession?.Is_Live_Open);

  return (
    <main className="mx-auto max-w-7xl space-y-12 px-3 pb-20 pt-6 sm:px-6">
      {/* =================================================================== */}
      {/* 1. HERO BENTO GRID: HIGHLIGHT KELAS SEMASA / AKAN DATANG            */}
      {/* =================================================================== */}
      <section className="grid gap-5 lg:grid-cols-12">
        {/* Dark Hero Card: Highlight Kelas Semasa / Akan Datang */}
        <motion.div
          initial={{ opacity: 1, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="glass-dark relative flex flex-col justify-between overflow-hidden p-7 sm:p-9 lg:col-span-8"
        >
          <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[#2563EB]/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 left-10 h-56 w-56 rounded-full bg-[#F59E0B]/20 blur-3xl" />

          <div className="relative z-10">
            {/* Top Instructor & Status Badges */}
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F59E0B]/35 bg-[#F59E0B]/15 px-3.5 py-1 text-xs font-bold text-[#F59E0B]">
                <GraduationCap className="h-3.5 w-3.5" />
                Cikgu Hafreez — Guru Kimia MRSM Bagan Datuk
              </span>

              {isFeaturedLive ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DC2626] px-3 py-1 text-xs font-extrabold text-white shadow-lg shadow-red-600/30">
                  <span className="live-dot h-2 w-2 rounded-full bg-white" />
                  KELAS SEMASA • SEDANG LIVE
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-400/40 bg-[#2563EB]/25 px-3 py-1 text-xs font-extrabold text-blue-200">
                  <Radio className="h-3.5 w-3.5 text-[#F59E0B]" />
                  KELAS AKAN DATANG
                </span>
              )}
            </div>

            {/* Series & Session Context */}
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-white/10 px-2.5 py-1 font-mono text-xs font-bold text-[#F59E0B]">
                {openSeries.code}
              </span>
              <span className="text-xs font-semibold text-blue-200 sm:text-sm">
                {openSeries.title}
              </span>
              {featuredSession && (
                <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 font-mono text-xs font-bold text-slate-200">
                  SESI {String(featuredSession.Session_No).padStart(2, '0')} •{' '}
                  {featuredSession.Chapter}
                </span>
              )}
            </div>

            {/* Highlighted Class Title */}
            <h1 className="mt-3 text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl">
              {featuredSession
                ? featuredSession.Topic_Title
                : 'Siri Persediaan Tingkatan 4 & Ulangkaji Tingkatan 5'}
            </h1>

            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300">
              Sesi bimbingan berfokus selama <strong>1 jam 30 minit</strong> bersama Cikgu
              Hafreez — lengkap dengan penerangan konsep, latih tubi terpandu, modul PDF,
              skema jawapan, dan rakaman ulangan.
            </p>

            {/* 3 Balanced Metadata Bento Tiles */}
            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-md">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-blue-300">
                  <Calendar className="h-3.5 w-3.5" />
                  Tarikh &amp; Masa
                </div>
                <div className="mt-2">
                  <p className="text-sm font-bold text-white">
                    {featuredSession ? featuredSession.Date : 'Akan Diumumkan'}
                  </p>
                  <p className="text-xs text-slate-300">
                    {featuredSession ? featuredSession.Time_Slot : openSeries.timeSlot}
                  </p>
                </div>
              </div>

              <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-md">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                  <Users className="h-3.5 w-3.5" />
                  Tempoh &amp; Sasaran
                </div>
                <div className="mt-2">
                  <p className="text-sm font-bold text-white">1 Jam 30 Minit / Sesi</p>
                  <p className="text-xs text-slate-300">
                    Tingkatan 3 Naik T4 &amp; Ulang Kaji T4/T5
                  </p>
                </div>
              </div>

              <div className="flex flex-col justify-between rounded-2xl border border-[#F59E0B]/35 bg-[#F59E0B]/10 p-3.5 backdrop-blur-md">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#F59E0B]">
                  <Tag className="h-3.5 w-3.5" />
                  Yuran &amp; Diskaun Siri
                </div>
                <div className="mt-2">
                  <p className="font-mono text-lg font-extrabold text-white">
                    RM{BASE_CLASS_PRICE_RM.toFixed(2)}{' '}
                    <span className="font-sans text-xs font-medium text-slate-300">
                      / kelas
                    </span>
                  </p>
                  <p className="text-[11px] font-semibold text-amber-200">
                    Siri Penuh ({openSeriesCount} sesi): {formatRM(openSeriesPricing.discountedRM)}{' '}
                    <span className="text-emerald-300">(Jimat 10%)</span>
                  </p>
                </div>
              </div>
            </div>

            {/* Primary CTAs */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              {isFeaturedLive ? (
                <Link
                  to="/portal"
                  className="inline-flex items-center gap-2 rounded-2xl bg-[#DC2626] px-6 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-red-600/35 transition hover:bg-red-500"
                >
                  <Video className="h-4 w-4" />
                  Masuk Portal Pelajar (LIVE)
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    onOpenEnroll(
                      'custom',
                      featuredSession ? featuredSession.Session_No : 1,
                    )
                  }
                  className="inline-flex items-center gap-2 rounded-2xl bg-[#2563EB] px-6 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-blue-600/35 transition hover:bg-blue-500"
                >
                  <Sparkles className="h-4 w-4" />
                  Daftar Kelas Ini (RM{BASE_CLASS_PRICE_RM})
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}

              <a
                href="#siri"
                className="inline-flex items-center gap-2 rounded-2xl border border-white/25 bg-white/10 px-5 py-3.5 text-sm font-bold text-white backdrop-blur-md transition hover:bg-white/20"
              >
                Lihat Pelan Siri ↓
              </a>

              <Link
                to="/portal"
                className="inline-flex items-center gap-1.5 rounded-2xl px-3 py-3 text-sm font-semibold text-slate-300 transition hover:text-white"
              >
                <GraduationCap className="h-4 w-4 text-[#F59E0B]" />
                Portal Pelajar
              </Link>

              <button
                type="button"
                onClick={onOpenLogin}
                className="rounded-2xl px-2 py-3 text-xs font-semibold text-slate-200 transition hover:text-white"
              >
                Log Masuk Gmail →
              </button>
            </div>
          </div>

          {/* Upcoming Next 2 Classes Strip */}
          {upcomingAfterFeatured.length > 0 && (
            <div className="relative z-10 mt-6 border-t border-white/10 pt-4">
              <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Kelas Seterusnya Dalam {openSeries.code}
              </p>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {upcomingAfterFeatured.map((nextItem) => (
                  <div
                    key={nextItem.Session_No}
                    className="flex items-start justify-between gap-3 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="font-mono text-[11px] font-bold text-[#F59E0B]">
                        SESI {String(nextItem.Session_No).padStart(2, '0')} • {nextItem.Chapter}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-xs font-semibold leading-snug text-white">
                        {nextItem.Topic_Title}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-[11px] font-semibold text-slate-300">
                      {nextItem.Date}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </motion.div>

        {/* Right Side Bento Stack */}
        <div className="grid gap-5 lg:col-span-4">
          {/* Card 1: Kadar Asas, Diskaun 10% & Visitor Counter */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.05 }}
            className="glass-card flex flex-col justify-between p-5 sm:p-6"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
                  <Award className="h-3.5 w-3.5" />
                  Sijil Digital Automatik
                </span>
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-mono text-xs font-extrabold text-emerald-800">
                  DISKAUN 10% SIRI PENUH
                </span>
              </div>

              <h2 className="mt-3 text-lg font-extrabold text-[#0F172A]">
                Fleksibel &amp; Jimat 10% Satu Siri
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
                Kadar asas hanya <strong>RM15.00</strong> untuk setiap sesi (1 jam 30 minit).
                Sertai semua {openSeriesCount} sesi dalam {openSeries.code} pada harga{' '}
                <strong className="text-[#2563EB]">
                  {formatRM(openSeriesPricing.discountedRM)}
                </strong>{' '}
                sahaja (asal RM{openSeriesPricing.normalRM}).
              </p>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-3 text-xs font-semibold text-slate-600">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 font-mono text-[11px] font-bold text-[#2563EB]">
                <Eye className="h-3.5 w-3.5" />
                {visitorCount !== null
                  ? `${visitorCount.toLocaleString('ms-MY')} pelawat`
                  : 'Memuatkan...'}
              </span>
              <a href="#siri" className="font-bold text-[#2563EB] hover:underline">
                Teroka Pelan Siri ↓
              </a>
            </div>
          </motion.div>

          {/* Card 2: 5 Aplikasi Ekosistem cikguhafreez.my */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.1 }}
            className="glass-card p-5 sm:p-6"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                <Layers className="h-3.5 w-3.5 text-[#2563EB]" />
                5 Aplikasi Ekosistem
              </span>
              <a
                href={PORTAL_UTAMA_LINK.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-bold text-[#2563EB] hover:underline"
              >
                {PORTAL_UTAMA_LINK.domain}
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2">
              {ECOSYSTEM_WEB_APPS.map((eco) => (
                <a
                  key={eco.domain}
                  href={eco.url}
                  target="_blank"
                  rel="noreferrer"
                  className="group flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white/80 px-3.5 py-2.5 transition hover:border-[#2563EB]/40 hover:bg-blue-50/40"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#0F172A] group-hover:text-[#2563EB]">
                      {eco.name}
                    </p>
                    <p className="truncate font-mono text-[11px] text-slate-500">
                      {eco.domain}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600">
                      {eco.badge}
                    </span>
                    <ExternalLink className="h-3.5 w-3.5 text-slate-400 transition group-hover:text-[#2563EB]" />
                  </div>
                </a>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 2. PELAN SIRI PEMBELAJARAN & BAYARAN MASUK                         */}
      {/* =================================================================== */}
      <section id="siri" className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-[#2563EB]">
              <FlaskConical className="h-3.5 w-3.5" />
              Pelan Siri Akademi Kimia
            </span>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl">
              Pilih Siri Pembelajaran &amp; Bayaran Masuk
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Setiap sesi berdurasi <strong className="text-[#0F172A]">1 jam 30 minit</strong>{' '}
              pada kadar asas <strong className="text-[#0F172A]">RM15.00</strong>. Sertai semua
              sesi dalam satu siri untuk menikmati{' '}
              <strong className="text-emerald-700">diskaun automatik 10%</strong>.
            </p>
          </div>
        </div>

        {/* Series Selector Navigation Cards */}
        <div
          className={`grid gap-3 sm:grid-cols-2 ${
            seriesCatalog.length <= 2
              ? 'lg:grid-cols-2'
              : seriesCatalog.length === 3
                ? 'lg:grid-cols-3'
                : 'lg:grid-cols-4'
          }`}
        >
          {seriesCatalog.map((series) => {
            const selected = series.id === activeSeries.id;
            const isOpen = series.status === 'open';
            const count =
              series.id === openSeries.id ? openSeriesCount : series.sessionCount;
            const pricing = getFullSeriesPricing(count);

            return (
              <button
                key={series.id}
                type="button"
                onClick={() => {
                  setSelectedSeriesId(series.id);
                  setChapterFilter('all');
                  setSeriesModalOpen(true);
                }}
                className={`flex h-full flex-col justify-between rounded-3xl border p-4 text-left transition ${
                  selected
                    ? 'border-[#0F172A] bg-[#0F172A] text-white shadow-xl'
                    : 'glass-card-subtle hover:border-[#2563EB]/40 hover:bg-white'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-mono text-xs font-extrabold ${
                        selected ? 'text-[#F59E0B]' : 'text-[#2563EB]'
                      }`}
                    >
                      {series.code}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                        isOpen
                          ? selected
                            ? 'bg-emerald-500 text-white'
                            : 'bg-emerald-100 text-emerald-800'
                          : selected
                            ? 'bg-white/15 text-amber-200'
                            : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {isOpen ? 'Dibuka' : 'Akan Datang'}
                    </span>
                  </div>
                  <p
                    className={`mt-2 text-sm font-extrabold leading-snug ${
                      selected ? 'text-white' : 'text-[#0F172A]'
                    }`}
                  >
                    {series.title}
                  </p>
                </div>

                <div
                  className={`mt-3 flex items-center justify-between border-t pt-2.5 text-[11px] font-semibold ${
                    selected
                      ? 'border-white/15 text-slate-300'
                      : 'border-slate-200/80 text-slate-500'
                  }`}
                >
                  <span>{count} Sesi • 90m/sesi</span>
                  {count > 1 ? (
                    <span className="font-mono font-bold">
                      {formatRM(pricing.discountedRM)}{' '}
                      <span className={selected ? 'text-emerald-300' : 'text-emerald-700'}>
                        (-10%)
                      </span>
                    </span>
                  ) : (
                    <span className="font-mono font-bold">
                      RM{series.basePricePerClassRM}
                    </span>
                  )}
                </div>
                <p
                  className={`mt-2 text-[11px] font-bold ${
                    selected ? 'text-blue-300' : 'text-[#2563EB]'
                  }`}
                >
                  Klik untuk lihat kerangka sesi &amp; pelan pembayaran →
                </p>
              </button>
            );
          })}
        </div>

        {/* Pop-up Modal: Kerangka Sesi Berstruktur & Pilihan Pelan Bayaran */}
        {seriesModalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/55 p-3 py-6 backdrop-blur-md sm:p-6"
            onClick={(e) => {
              if (e.target === e.currentTarget) setSeriesModalOpen(false);
            }}
          >
            <div className="glass-card relative my-auto w-full max-w-6xl space-y-6 p-5 shadow-2xl sm:p-8">
              <button
                type="button"
                onClick={() => setSeriesModalOpen(false)}
                aria-label="Tutup paparan siri"
                className="absolute right-4 top-4 z-10 rounded-full border border-slate-200 bg-white/90 p-2 text-slate-600 shadow-xs transition hover:bg-slate-100 hover:text-[#0F172A]"
              >
                <X className="h-4 w-4" />
              </button>

              {/* Series Header */}
              <div className="flex flex-col gap-4 border-b border-slate-200/80 pb-5 pr-10 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-[#0F172A] px-2.5 py-1 font-mono text-xs font-bold text-[#F59E0B]">
                  {activeSeries.code}
                </span>
                {activeSeries.status === 'open' ? (
                  <span className="rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-extrabold text-emerald-800">
                    PENDAFTARAN DIBUKA
                  </span>
                ) : (
                  <span className="rounded-full bg-amber-100 px-3 py-0.5 text-xs font-extrabold text-amber-800">
                    AKAN DATANG
                  </span>
                )}
                <span className="rounded-full bg-blue-50 px-3 py-0.5 text-xs font-bold text-[#2563EB]">
                  {activeSeriesPricing.sessionCount} Sesi • 1 Jam 30 Minit/Sesi •{' '}
                  {activeSeries.timeSlot}
                </span>
              </div>
              <h3 className="mt-2.5 text-xl font-extrabold text-[#0F172A] sm:text-2xl">
                {activeSeries.title}
              </h3>
              <p className="mt-1 text-sm text-slate-600">{activeSeries.subtitle}</p>
              <p className="mt-1 text-xs font-semibold text-slate-500">
                Sasaran: {activeSeries.targetAudience}
              </p>
            </div>

            {activeSeries.sessionCount === 1 ? (
              <div className="shrink-0 rounded-2xl border border-blue-200/80 bg-blue-50/70 px-4 py-3 text-left lg:text-right">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
                  Yuran {activeSeries.code}
                </p>
                <p className="mt-0.5 font-mono text-2xl font-extrabold text-[#0F172A]">
                  RM{BASE_CLASS_PRICE_RM.toFixed(2)}
                </p>
                <p className="text-[11px] font-bold text-slate-600">
                  1 Sesi Khas • 1 Jam 30 Minit
                </p>
              </div>
            ) : (
              <div className="shrink-0 rounded-2xl border border-blue-200/80 bg-blue-50/70 px-4 py-3 text-left lg:text-right">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
                  Semua Sesi Siri (Diskaun 10%)
                </p>
                <div className="mt-0.5 flex items-baseline gap-2 lg:justify-end">
                  <span className="font-mono text-sm font-semibold text-slate-400 line-through">
                    RM{activeSeriesPricing.normalRM}
                  </span>
                  <span className="font-mono text-2xl font-extrabold text-[#0F172A]">
                    {formatRM(activeSeriesPricing.discountedRM)}
                  </span>
                </div>
                <p className="text-[11px] font-bold text-emerald-700">
                  Jimat {formatRM(activeSeriesPricing.savingsRM)} • Asas RM15.00/kelas
                </p>
              </div>
            )}
          </div>

          {activeSeries.status === 'open' && activeSeries.sessionCount === 1 ? (
            <div className="grid gap-5 lg:grid-cols-12">
              <div className="rounded-2xl border border-slate-200/90 bg-white/90 p-5 shadow-sm lg:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-[#0F172A] px-2.5 py-0.5 font-mono text-xs font-extrabold text-white">
                      {activeSeries.code}
                    </span>
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                      {singleActiveSession?.Chapter || 'Sesi Khas'}
                    </span>
                  </div>
                  {singleActiveSession?.Is_Live_Open && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DC2626] px-2.5 py-0.5 text-[11px] font-extrabold text-white">
                      <span className="live-dot h-1.5 w-1.5 rounded-full bg-white" />
                      SEDANG LIVE
                    </span>
                  )}
                </div>

                <h4 className="mt-3 text-lg font-extrabold text-[#0F172A]">
                  {singleActiveSession?.Topic_Title || activeSeries.title}
                </h4>
                <p className="mt-1 text-xs text-slate-500">
                  {singleActiveSession?.Date || 'Jadual Terkini'} •{' '}
                  {singleActiveSession?.Time_Slot || activeSeries.timeSlot}
                </p>

                {SIRI_1_LESSON_BLUEPRINTS[1] && (
                  <ul className="mt-3 space-y-1.5 rounded-xl bg-slate-50/90 p-3">
                    {SIRI_1_LESSON_BLUEPRINTS[1].segments.map((seg, segIdx) => (
                      <li
                        key={segIdx}
                        className="flex items-start gap-2 text-xs text-slate-600"
                      >
                        <span className="mt-0.5 shrink-0 rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#2563EB] shadow-2xs">
                          {seg.minutes}
                        </span>
                        <span>{seg.focus}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="glass-dark flex flex-col justify-between p-6 lg:col-span-5">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                    Pendaftaran Sesi Khas
                  </span>
                  <h4 className="mt-1.5 text-xl font-extrabold text-white">
                    Uji Aliran Lengkap Sistem
                  </h4>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">
                    Daftar Sesi Khas (RM15.00), muat naik resit DuitNow, sahkan di Panel
                    Admin, sertai Google Meet LIVE dan muat turun modul PDF.
                  </p>
                  <p className="mt-4 font-mono text-3xl font-extrabold text-white">
                    RM{BASE_CLASS_PRICE_RM.toFixed(2)}
                  </p>
                </div>

                <div className="mt-5 flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={() => { setSeriesModalOpen(false); onOpenEnroll('custom', singleActiveSession?.Session_No || activeSeries.sessionNos[0], activeSeries.id); }}
                    className="w-full rounded-xl bg-[#2563EB] py-3 text-sm font-extrabold text-white shadow-lg shadow-blue-600/30 transition hover:bg-blue-500"
                  >
                    Daftar Sesi Khas &amp; Bayar DuitNow
                  </button>
                  <Link
                    to="/portal"
                    className="w-full rounded-xl border border-white/20 bg-white/10 py-2.5 text-center text-xs font-bold text-white hover:bg-white/15"
                  >
                    Terus ke Portal Pelajar →
                  </Link>
                </div>
              </div>
            </div>
          ) : activeSeries.status === 'open' ? (
            <>
              {/* 1. Kerangka Sesi Berstruktur (ATAS) */}
              <div className="space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h4 className="text-base font-extrabold text-[#0F172A] sm:text-lg">
                      Kerangka {activeSeriesCount} Sesi Berstruktur ({activeSeries.code})
                    </h4>
                    <p className="text-xs text-slate-600">
                      Setiap sesi dirancang teliti untuk tempoh <strong>1 jam 30 minit</strong>{' '}
                      (90 minit) dengan pembahagian konsep, pengiraan &amp; latih tubi.
                    </p>
                  </div>

                  {activeSeries.id === 'siri-persediaan-f4-f5' && (
                    <div className="glass-pill inline-flex self-start rounded-2xl p-1">
                      {[
                        { id: 'all', label: `Semua (${activeSeriesCount} Sesi)` },
                        { id: 'bab2', label: 'Bab 2 (Sesi 1–2)' },
                        { id: 'bab3', label: 'Bab 3 (Sesi 3–6)' },
                      ].map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() =>
                            setChapterFilter(tab.id as 'all' | 'bab2' | 'bab3')
                          }
                          className={`whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                            chapterFilter === tab.id
                              ? 'bg-[#0F172A] text-white shadow-sm'
                              : 'text-slate-600 hover:text-[#0F172A]'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {filteredSessions.map((session, idx) => {
                    const isBab2 = session.Chapter.startsWith('Bab 2');
                    const blueprint = SIRI_1_LESSON_BLUEPRINTS[session.Session_No];
                    const maxSeats = session.maxSeats || MAX_SESSION_SEATS;
                    const occupied = session.occupiedSeats || 0;
                    const remaining = Math.max(0, maxSeats - occupied);
                    const isFull = remaining === 0;
                    return (
                      <motion.div
                        key={session.Session_No}
                        initial={{ opacity: 0, y: 10 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.25, delay: idx * 0.03 }}
                        className="flex h-full flex-col justify-between rounded-2xl border border-slate-200/90 bg-white/90 p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                      >
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="rounded-lg bg-[#0F172A] px-2.5 py-0.5 font-mono text-xs font-extrabold text-white">
                                SESI {String(session.Session_No).padStart(2, '0')}
                              </span>
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                  isBab2
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-blue-100 text-[#2563EB]'
                                }`}
                              >
                                {session.Chapter}
                              </span>
                            </div>

                            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600">
                              <Clock className="h-3 w-3 text-[#2563EB]" />
                              {blueprint?.duration || '1 Jam 30 Minit'}
                            </span>
                          </div>

                          {session.Is_Live_Open && (
                            <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-0.5 text-[11px] font-extrabold text-[#DC2626]">
                              <span className="live-dot h-1.5 w-1.5 rounded-full bg-[#DC2626]" />
                              SEDANG LIVE
                            </div>
                          )}

                          <h5 className="mt-3 text-base font-extrabold leading-snug text-[#0F172A]">
                            {session.Topic_Title}
                          </h5>

                          {blueprint && (
                            <ul className="mt-3 space-y-1.5 rounded-xl bg-slate-50/90 p-3">
                              {blueprint.segments.map((seg, segIdx) => (
                                <li
                                  key={segIdx}
                                  className="flex items-start gap-2 text-xs text-slate-600"
                                >
                                  <span className="mt-0.5 shrink-0 rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#2563EB] shadow-2xs">
                                    {seg.minutes}
                                  </span>
                                  <span className="leading-snug">{seg.focus}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>

                        <div className="mt-4 space-y-2.5 border-t border-slate-200/70 pt-3">
                          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                            <span className="flex items-center gap-1.5">
                              <Calendar className="h-3.5 w-3.5 text-slate-400" />
                              {session.Date} • {session.Time_Slot.split('–')[0].trim()}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                                isFull
                                  ? 'bg-red-100 text-[#DC2626]'
                                  : remaining <= 10
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-emerald-50 text-emerald-700'
                              }`}
                            >
                              {isFull ? `PENUH (${maxSeats}/${maxSeats})` : `Baki ${remaining}/${maxSeats} slot`}
                            </span>
                          </div>

                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-extrabold text-[#0F172A]">
                              RM{BASE_CLASS_PRICE_RM.toFixed(2)}
                            </span>
                            <div className="flex items-center gap-2">
                              <a
                                href={
                                  session.NotaKimia_URL || 'https://notakimia.cikguhafreez.my'
                                }
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-[#2563EB]"
                              >
                                <BookOpen className="h-3.5 w-3.5" />
                                Nota
                              </a>
                              <button
                                type="button"
                                disabled={isFull}
                                onClick={() => {
                                  setSeriesModalOpen(false);
                                  onOpenEnroll('custom', session.Session_No, activeSeries.id);
                                }}
                                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                                  isFull
                                    ? 'cursor-not-allowed bg-slate-200 text-slate-500'
                                    : 'bg-[#0F172A] text-white hover:bg-[#2563EB]'
                                }`}
                              >
                                {isFull ? 'Slot Penuh' : 'Daftar Sesi Ini'}
                              </button>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </div>

              {/* 2. Pilihan Pelan Bayaran Masuk (BAWAH) */}
              <div className="space-y-3 border-t border-slate-200/80 pt-6">
                <div>
                  <h4 className="text-base font-extrabold text-[#0F172A] sm:text-lg">
                    Pilihan Bayaran Masuk ({activeSeries.code})
                  </h4>
                  <p className="text-xs text-slate-600">
                    Daftar semua {activeSeriesCount} sesi untuk mendapat diskaun automatik 10% (
                    <strong>{formatRM(activeSeriesPricing.discountedRM)}</strong> sahaja berbanding
                    RM{activeSeriesPricing.normalRM}), atau pilih sesi tertentu pada kadar asas
                    RM15.00/kelas.
                  </p>
                </div>

                <div
                  className={`grid gap-3.5 ${
                    activeSeries.id === 'siri-persediaan-f4-f5'
                      ? 'md:grid-cols-2 xl:grid-cols-4'
                      : 'md:grid-cols-2'
                  }`}
                >
                  {(activeSeries.id === 'siri-persediaan-f4-f5'
                    ? PACKAGE_OPTIONS
                    : [
                        {
                          id: 'custom' as PackageId,
                          name: `Sesi Pilihan (${activeSeries.code})`,
                          shortName: 'Fleksibel / Per Kelas',
                          subtitle: `Pilih sesi tertentu sahaja di dalam ${activeSeries.code}.`,
                          priceRM: null,
                          originalPriceRM: undefined,
                          badge: 'RM15 / sesi',
                          features: [
                            `Fleksibel — tanda mana-mana sesi dalam ${activeSeries.code}`,
                            'Kadar asas RM15.00 setiap sesi (90 minit)',
                            `Diskaun 10% automatik apabila pilih kesemua ${activeSeriesCount} sesi`,
                          ],
                        },
                        {
                          id: 'full' as PackageId,
                          name: `Pakej Penuh ${activeSeries.code} (${activeSeriesCount} Sesi)`,
                          shortName: 'Semua Sesi + Diskaun 10%',
                          subtitle: `Akses kesemua ${activeSeriesCount} sesi dalam ${activeSeries.code}.`,
                          priceRM: activeSeriesPricing.discountedRM,
                          originalPriceRM: activeSeriesPricing.normalRM,
                          badge: 'Disyorkan • Jimat 10%',
                          features: [
                            `Kesemua ${activeSeriesCount} Sesi Live (90 minit/sesi)`,
                            'Modul PDF, Skema & Rakaman Ulangan',
                            'Sijil Penyertaan Digital Akademi Kimia',
                          ],
                        },
                      ]
                  ).map((pkg) => {
                    const isPopular = pkg.id === 'full';
                    const pkgSessions =
                      pkg.id === 'custom'
                        ? activeSeriesSessions
                        : pkg.id === 'full'
                          ? activeSeriesSessions
                          : activeSeriesSessions.filter((s) =>
                              (pkg as { defaultSessions?: number[] }).defaultSessions?.includes(
                                s.Session_No,
                              ),
                            );
                    const isPkgUnavailable =
                      pkg.id === 'custom'
                        ? activeSeriesSessions.length > 0 &&
                          activeSeriesSessions.every(
                            (s) => (s.occupiedSeats || 0) >= (s.maxSeats || MAX_SESSION_SEATS),
                          )
                        : pkgSessions.some(
                            (s) => (s.occupiedSeats || 0) >= (s.maxSeats || MAX_SESSION_SEATS),
                          );
                    return (
                      <div
                        key={pkg.id}
                        className={`flex h-full flex-col justify-between rounded-2xl p-5 transition hover:-translate-y-0.5 ${
                          isPopular
                            ? 'glass-dark relative overflow-hidden'
                            : 'border border-slate-200/90 bg-white/85 shadow-sm'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`text-xs font-bold uppercase tracking-wider ${
                                isPopular ? 'text-amber-300' : 'text-[#2563EB]'
                              }`}
                            >
                              {pkg.shortName}
                            </span>
                            {pkg.badge && (
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                  isPopular
                                    ? 'bg-[#F59E0B] text-[#0F172A]'
                                    : 'bg-blue-100 text-[#2563EB]'
                                }`}
                              >
                                {pkg.badge}
                              </span>
                            )}
                          </div>

                          <h5
                            className={`mt-1.5 text-base font-extrabold ${
                              isPopular ? 'text-white' : 'text-[#0F172A]'
                            }`}
                          >
                            {pkg.name}
                          </h5>
                          <p
                            className={`mt-0.5 text-xs leading-relaxed ${
                              isPopular ? 'text-slate-300' : 'text-slate-500'
                            }`}
                          >
                            {pkg.subtitle}
                          </p>

                          <div className="mt-3 flex items-baseline gap-2">
                            {pkg.originalPriceRM && (
                              <span className="font-mono text-sm text-slate-400 line-through">
                                RM{pkg.originalPriceRM}
                              </span>
                            )}
                            <span
                              className={`font-mono text-2xl font-extrabold ${
                                isPopular ? 'text-white' : 'text-[#0F172A]'
                              }`}
                            >
                              {pkg.priceRM !== null ? formatRM(pkg.priceRM) : 'RM15'}
                            </span>
                            <span
                              className={`text-xs ${
                                isPopular ? 'text-slate-300' : 'text-slate-500'
                              }`}
                            >
                              {pkg.priceRM !== null ? '/ pakej' : '/ kelas'}
                            </span>
                          </div>

                          <ul className="mt-3 space-y-1.5">
                            {pkg.features.map((feat) => (
                              <li
                                key={feat}
                                className={`flex items-start gap-2 text-xs ${
                                  isPopular ? 'text-slate-200' : 'text-slate-600'
                                }`}
                              >
                                <Check
                                  className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                                    isPopular ? 'text-[#F59E0B]' : 'text-emerald-600'
                                  }`}
                                />
                                <span>{feat}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <button
                          type="button"
                          disabled={isPkgUnavailable}
                          onClick={() => { setSeriesModalOpen(false); onOpenEnroll(pkg.id, null, activeSeries.id); }}
                          className={`mt-5 w-full rounded-xl py-2.5 text-xs font-extrabold transition sm:text-sm ${
                            isPkgUnavailable
                              ? 'cursor-not-allowed bg-slate-200 text-slate-500'
                              : isPopular
                                ? 'bg-[#2563EB] text-white shadow-lg shadow-blue-600/30 hover:bg-blue-500'
                                : 'bg-[#0F172A] text-white hover:bg-slate-800'
                          }`}
                        >
                          {isPkgUnavailable
                            ? 'Slot Penuh — Pilih Sesi Lain'
                            : 'Daftar & Bayar DuitNow'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

            </>
          ) : (
            /* Coming Soon Series Preview */
            <div className="space-y-5">
              <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <Lock className="mt-0.5 h-5 w-5 shrink-0 text-[#F59E0B]" />
                  <div>
                    <p className="text-sm font-extrabold text-[#0F172A]">
                      {activeSeries.code} Akan Dibuka Tidak Lama Lagi
                    </p>
                    <p className="text-xs text-slate-600">
                      Kadar asas RM{activeSeries.basePricePerClassRM}.00/kelas. Penyertaan
                      penuh semua {activeSeries.sessionCount} sesi layak mendapat{' '}
                      <strong>diskaun 10% ({formatRM(activeSeriesPricing.discountedRM)})</strong>
                      .
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedSeriesId(openSeries.id)}
                  className="shrink-0 rounded-xl bg-[#0F172A] px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
                >
                  Kembali ke {openSeries.code} (Dibuka)
                </button>
              </div>

              {activeSeries.previewTopics && (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {activeSeries.previewTopics.map((topic) => (
                    <div
                      key={topic.code}
                      className="rounded-2xl border border-slate-200/80 bg-white/75 p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-slate-500">
                          {topic.code}
                        </span>
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                          {topic.chapter}
                        </span>
                      </div>
                      <p className="mt-2 text-sm font-bold text-[#0F172A]">{topic.title}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
