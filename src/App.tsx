import { Component, useCallback, useEffect, useState, type ReactNode } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './components/Toast';
import { Navbar } from './components/Navbar';
import { LoginModal } from './components/LoginModal';
import { EnrollmentModal } from './components/EnrollmentModal';
import { FeedbackModal } from './components/FeedbackModal';
import { GuideModal } from './components/GuideModal';
import { LandingPage } from './pages/LandingPage';
import { StudentPortalPage } from './pages/StudentPortalPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { fetchPublicData, trackSiteVisit } from './lib/api';
import { ECOSYSTEM_LINKS, SERIES_CATALOG, toWhatsAppLink } from './data/curriculum';
import { Eye, MessageCircle, MessageSquareQuote } from 'lucide-react';
import type { AppSettings, PackageId, PublicSession, SeriesDefinition } from './types';

let visitTrackedInMemory = false;

function AppShell() {
  const { user } = useAuth();
  const [sessions, setSessions] = useState<PublicSession[]>([]);
  const [seriesCatalog, setSeriesCatalog] = useState<SeriesDefinition[]>(SERIES_CATALOG);
  const [settings, setSettings] = useState<AppSettings>({
    DuitNow_QR_Image_URL: '',
    Announcement_Banner: '',
  });
  const [isMockMode, setIsMockMode] = useState(false);
  const [visitorCount, setVisitorCount] = useState<number | null>(null);

  const [loginOpen, setLoginOpen] = useState(false);
  const [enrollOpen, setEnrollOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [enrollPackageId, setEnrollPackageId] = useState<PackageId>('full');
  const [enrollSessionNo, setEnrollSessionNo] = useState<number | null>(null);
  const [enrollSeriesId, setEnrollSeriesId] = useState<string>('siri-persediaan-f4-f5');

  const loadPublic = useCallback(async () => {
    try {
      const res = await fetchPublicData();
      setSessions(res.sessions);
      if (res.seriesCatalog && res.seriesCatalog.length > 0) {
        setSeriesCatalog(res.seriesCatalog);
      }
      setSettings(res.settings);
      setIsMockMode(res.isMockMode);
      setVisitorCount((prev) => (prev !== null && prev > res.visitorCount ? prev : res.visitorCount));
    } catch (err) {
      console.error('Gagal memuatkan data awam:', err);
    }
  }, []);

  useEffect(() => {
    loadPublic();

    if (visitTrackedInMemory) return;
    const visitKey = 'akademi_kimia_visit_v1';
    if (typeof window !== 'undefined' && !sessionStorage.getItem(visitKey)) {
      visitTrackedInMemory = true;
      sessionStorage.setItem(visitKey, '1');
      trackSiteVisit()
        .then((res) => {
          setVisitorCount(res.visitorCount);
        })
        .catch(() => {
          // Non-fatal if visit tracking fails
        });
    }
  }, [loadPublic]);

  const handleOpenEnroll = (
    packageId: PackageId = 'full',
    sessionNo: number | null = null,
    seriesId = 'siri-persediaan-f4-f5',
  ) => {
    setEnrollPackageId(packageId);
    setEnrollSessionNo(sessionNo);
    setEnrollSeriesId(seriesId);
    setEnrollOpen(true);
  };

  const cikguWhatsappHref = (() => {
    const raw = (settings.Contact_WhatsApp || '').trim();
    if (!raw) return 'https://wa.me/amierulhafreez';
    if (raw.startsWith('http://') || raw.startsWith('https://')) return raw;
    return (
      toWhatsAppLink(
        raw,
        'Salam sejahtera Cikgu Hafreez, saya ingin bertanya mengenai Akademi Kimia.',
      ) || 'https://wa.me/amierulhafreez'
    );
  })();

  return (
    <div className="liquid-canvas min-h-screen text-[#0F172A]">
      <Navbar
        announcementBanner={settings.Announcement_Banner}
        isMockMode={isMockMode}
        onOpenLogin={() => setLoginOpen(true)}
        onOpenEnroll={() => handleOpenEnroll('full')}
        onOpenGuide={() => setGuideOpen(true)}
      />

      <Routes>
        <Route
          path="/"
          element={
            <LandingPage
              sessions={sessions}
              seriesCatalog={seriesCatalog}
              visitorCount={visitorCount}
              onOpenEnroll={handleOpenEnroll}
              onOpenLogin={() => setLoginOpen(true)}
            />
          }
        />
        <Route
          path="/portal"
          element={
            <StudentPortalPage
              onOpenLogin={() => setLoginOpen(true)}
              onOpenEnroll={handleOpenEnroll}
            />
          }
        />
        <Route
          path="/admin"
          element={
            <AdminDashboardPage
              onOpenLogin={() => setLoginOpen(true)}
              onSettingsUpdated={loadPublic}
            />
          }
        />
      </Routes>

      <footer className="border-t border-slate-200/70 bg-white/60 py-8 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-center text-xs text-slate-500 sm:flex-row sm:px-6 sm:text-left">
          <div>
            <p className="font-bold text-[#0F172A]">
              Akademi Kimia • akademikimia.cikguhafreez.my
            </p>
            <p className="mt-0.5">
              Dikuasakan oleh Cikgu Hafreez — Guru Kimia MRSM Bagan Datuk
            </p>
            {visitorCount !== null && (
              <p className="mt-1 inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white/80 px-2.5 py-0.5 font-mono text-[11px] font-bold text-slate-700">
                <Eye className="h-3 w-3 text-[#2563EB]" />
                {visitorCount.toLocaleString('ms-MY')} pelawat portal
              </p>
            )}
          </div>
          <div className="flex flex-col items-center gap-3 sm:items-end">
            <div className="flex flex-wrap justify-center gap-2">
              <a
                href={cikguWhatsappHref}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-bold text-emerald-700 transition hover:bg-emerald-100"
              >
                <MessageCircle className="h-3.5 w-3.5 text-[#25D366]" />
                Hubungi Cikgu Hafreez (WhatsApp)
              </a>
              <button
                type="button"
                onClick={() => setFeedbackOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 font-bold text-[#2563EB] transition hover:bg-blue-100"
              >
                <MessageSquareQuote className="h-3.5 w-3.5" />
                Borang Maklum Balas
              </button>
            </div>
            <div className="flex flex-wrap justify-center gap-4 font-semibold">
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
          </div>
        </div>
      </footer>

      {/* Floating Quick Help & Feedback Bar */}
      <div className="fixed bottom-4 right-4 z-40 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setFeedbackOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/60 bg-[#0F172A]/90 px-3.5 py-2.5 text-xs font-bold text-white shadow-xl backdrop-blur-md transition hover:scale-105 hover:bg-[#0F172A]"
        >
          <MessageSquareQuote className="h-4 w-4 text-[#F59E0B]" />
          <span className="hidden sm:inline">Maklum Balas</span>
        </button>
        <a
          href={cikguWhatsappHref}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-full border border-white/50 bg-[#25D366] px-4 py-2.5 text-xs font-extrabold text-white shadow-xl transition hover:scale-105 hover:bg-emerald-600"
        >
          <MessageCircle className="h-4 w-4" />
          <span>Hubungi Cikgu</span>
        </a>
      </div>

      <LoginModal open={loginOpen} onClose={() => setLoginOpen(false)} />
      <FeedbackModal open={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
      <GuideModal
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        onOpenEnroll={() => handleOpenEnroll('full')}
      />

      <EnrollmentModal
        open={enrollOpen}
        onClose={() => setEnrollOpen(false)}
        sessions={sessions}
        seriesCatalog={seriesCatalog}
        qrImageUrl={settings.DuitNow_QR_Image_URL}
        initialPackageId={enrollPackageId}
        initialSessionNo={enrollSessionNo}
        seriesId={enrollSeriesId}
        prefillEmail={
          user?.email &&
          !['amierulhafreez@gmail.com', 'cikguhafreez@gmail.com'].includes(
            user.email.toLowerCase(),
          )
            ? user.email
            : ''
        }
        prefillName={
          user?.email &&
          !['amierulhafreez@gmail.com', 'cikguhafreez@gmail.com'].includes(
            user.email.toLowerCase(),
          )
            ? user.name || ''
            : ''
        }
      />
    </div>
  );
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class AppErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Ralat paparan berlaku.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('[AppErrorBoundary]', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4 text-slate-900">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-xl">
            <h2 className="text-lg font-extrabold text-[#0F172A]">
              Halaman Perlu Dimuat Semula
            </h2>
            <p className="mt-2 text-xs text-slate-600">
              Berlaku ralat sementara pada pelayar anda ({this.state.message}). Sila muat semula
              halaman atau buka pautan menggunakan Google Chrome / Safari.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
              >
                Muat Semula Portal
              </button>
              <button
                type="button"
                onClick={() => {
                  try {
                    localStorage.removeItem('akademi_kimia_auth_v1');
                  } catch {
                    // ignore
                  }
                  window.location.href = '/portal';
                }}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                Set Semula Log Masuk
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export function App() {
  return (
    <AppErrorBoundary>
      <BrowserRouter>
        <ToastProvider>
          <AuthProvider>
            <AppShell />
          </AuthProvider>
        </ToastProvider>
      </BrowserRouter>
    </AppErrorBoundary>
  );
}

export default App;
