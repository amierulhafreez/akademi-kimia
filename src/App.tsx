import { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './components/Toast';
import { Navbar } from './components/Navbar';
import { LoginModal } from './components/LoginModal';
import { EnrollmentModal } from './components/EnrollmentModal';
import { LandingPage } from './pages/LandingPage';
import { StudentPortalPage } from './pages/StudentPortalPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { fetchPublicData, trackSiteVisit } from './lib/api';
import { ECOSYSTEM_LINKS, SERIES_CATALOG } from './data/curriculum';
import { Eye } from 'lucide-react';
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

  return (
    <div className="liquid-canvas min-h-screen text-[#0F172A]">
      <Navbar
        announcementBanner={settings.Announcement_Banner}
        isMockMode={isMockMode}
        onOpenLogin={() => setLoginOpen(true)}
        onOpenEnroll={() => handleOpenEnroll('full')}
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
      </footer>

      <LoginModal open={loginOpen} onClose={() => setLoginOpen(false)} />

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

export function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <AppShell />
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
