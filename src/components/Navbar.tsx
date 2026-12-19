import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {

  BookOpen,
  ChevronDown,
  ExternalLink,
  GraduationCap,
  LogIn,
  LogOut,
  Megaphone,
  Menu,
  ShieldCheck,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ECOSYSTEM_LINKS } from '../data/curriculum';

interface NavbarProps {
  announcementBanner?: string;
  isMockMode?: boolean;
  onOpenLogin: () => void;
  onOpenEnroll: () => void;
  onOpenGuide: () => void;
}

export function Navbar({
  announcementBanner,
  isMockMode,
  onOpenLogin,
  onOpenEnroll,
  onOpenGuide,
}: NavbarProps) {
  const { user, isAdminEmailHint, logout } = useAuth();
  const location = useLocation();
  const [ecoOpen, setEcoOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (path: string) => location.pathname === path;

  return (
    <header className="sticky top-0 z-40">
      {announcementBanner && (
        <div className="bg-[#0F172A] px-4 py-2 text-xs text-white sm:text-sm">
          <div className="mx-auto flex max-w-7xl items-center justify-center gap-2 text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DC2626] px-2 py-0.5 text-[11px] font-bold tracking-wide text-white">
              <span className="live-dot h-1.5 w-1.5 rounded-full bg-white" />
              HEBAHAN
            </span>
            <Megaphone className="hidden h-3.5 w-3.5 text-[#F59E0B] sm:inline" />
            <span className="font-medium text-slate-100">{announcementBanner}</span>
          </div>
        </div>
      )}

      <div className="mx-auto max-w-7xl px-3 pb-1 pt-2.5 sm:px-6">
        <nav className="glass-card flex items-center justify-between gap-2 px-3.5 py-2 sm:px-5">
          <div className="flex shrink-0 items-center">
            <Link to="/" className="group flex items-center gap-2.5">
              <img
                src="/icon-192.png"
                alt="Logo Akademi Kimia"
                className="h-9 w-9 shrink-0 rounded-xl object-cover shadow-sm transition-transform group-hover:scale-105 sm:h-10 sm:w-10 sm:rounded-2xl"
              />
              <div className="whitespace-nowrap">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-extrabold tracking-tight text-[#0F172A] sm:text-base">
                    Akademi Kimia
                  </span>
                  {isMockMode && (
                    <span className="hidden rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700 sm:inline-block">
                      Mod Demo
                    </span>
                  )}
                </div>
                <p className="hidden text-[10px] font-medium text-slate-500 xl:block">
                  akademikimia.cikguhafreez.my
                </p>
              </div>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden items-center gap-1 lg:flex">
            <Link
              to="/"
              className={`inline-flex h-9 items-center whitespace-nowrap rounded-xl px-2.5 text-xs font-semibold transition xl:px-3 ${
                isActive('/')
                  ? 'bg-[#0F172A] text-white'
                  : 'text-slate-700 hover:bg-slate-100/80'
              }`}
            >
              Laman Utama
            </Link>
            <Link
              to="/portal"
              className={`inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 text-xs font-semibold transition xl:px-3 ${
                isActive('/portal')
                  ? 'bg-[#2563EB] text-white'
                  : 'text-slate-700 hover:bg-slate-100/80'
              }`}
            >
              <GraduationCap className="h-3.5 w-3.5 shrink-0" />
              Portal Pelajar
            </Link>
            <button
              type="button"
              onClick={onOpenGuide}
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100/80 xl:px-3"
            >
              <BookOpen className="h-3.5 w-3.5 shrink-0 text-[#2563EB]" />
              Panduan
            </button>
            {isAdminEmailHint && (
              <Link
                to="/admin"
                className={`inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 text-xs font-semibold transition xl:px-3 ${
                  isActive('/admin')
                    ? 'bg-[#0F172A] text-white'
                    : 'text-slate-700 hover:bg-slate-100/80'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#F59E0B]" />
                Panel Admin
              </Link>
            )}

            {/* Ekosistem Cikgu Hafreez Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setEcoOpen((prev) => !prev)}
                className="inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-xl px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100/80 xl:px-3"
              >
                Ekosistem
                <ChevronDown
                  className={`h-3.5 w-3.5 shrink-0 transition-transform ${ecoOpen ? 'rotate-180' : ''}`}
                />
              </button>
              {ecoOpen && (
                <div
                  onMouseLeave={() => setEcoOpen(false)}
                  className="absolute right-0 mt-2 w-72 rounded-2xl border border-slate-200/90 bg-white/95 p-2 shadow-2xl backdrop-blur-2xl"
                >
                  {ECOSYSTEM_LINKS.map((item) => (
                    <a
                      key={item.domain}
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-start justify-between rounded-xl p-2.5 transition hover:bg-slate-100/80"
                    >
                      <div>
                        <p className="text-sm font-bold text-[#0F172A]">{item.name}</p>
                        <p className="text-xs text-slate-500">{item.domain}</p>
                      </div>
                      <ExternalLink className="mt-0.5 h-3.5 w-3.5 text-slate-400" />
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Auth / CTA Actions */}
          <div className="hidden shrink-0 items-center gap-2 lg:flex">
            <button
              type="button"
              onClick={onOpenEnroll}
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#2563EB] px-3 text-xs font-bold text-white shadow-sm shadow-blue-600/20 transition hover:bg-blue-700 xl:px-3.5"
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              Daftar Sekarang
            </button>

            {user ? (
              <div className="flex h-9 items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white/90 pl-2.5 pr-1">
                <UserCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                <div className="max-w-[100px] truncate text-left xl:max-w-[125px]">
                  <p className="truncate text-[11px] font-bold leading-tight text-[#0F172A]">
                    {user.name}
                  </p>
                  <p className="truncate text-[9px] leading-tight text-slate-500">
                    {user.email}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="whitespace-nowrap rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-700 hover:bg-slate-200"
                >
                  Tukar
                </button>
                <button
                  type="button"
                  onClick={logout}
                  className="rounded-lg p-1 text-slate-500 hover:bg-red-50 hover:text-[#DC2626]"
                  title="Log Keluar"
                  aria-label="Log Keluar"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenLogin}
                className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-300 bg-white/90 px-3 text-xs font-bold text-[#0F172A] transition hover:bg-slate-50 xl:px-3.5"
              >
                <LogIn className="h-3.5 w-3.5 shrink-0" />
                Log Masuk Google
              </button>
            )}
          </div>

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="rounded-xl p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
            aria-label="Buka menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </nav>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="glass-card mt-2 space-y-2 p-4 lg:hidden">
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="block rounded-xl px-3.5 py-2.5 text-sm font-semibold text-[#0F172A] hover:bg-slate-100"
            >
              Laman Utama
            </Link>
            <Link
              to="/portal"
              onClick={() => setMobileOpen(false)}
              className="block rounded-xl px-3.5 py-2.5 text-sm font-semibold text-[#2563EB] hover:bg-blue-50"
            >
              Portal Pelajar
            </Link>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenGuide();
              }}
              className="block w-full rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold text-[#0F172A] hover:bg-slate-100"
            >
              Panduan Penggunaan
            </button>
            {isAdminEmailHint && (
              <Link
                to="/admin"
                onClick={() => setMobileOpen(false)}
                className="block rounded-xl px-3.5 py-2.5 text-sm font-semibold text-[#0F172A] hover:bg-slate-100"
              >
                Pusat Kawalan Admin
              </Link>
            )}
            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenEnroll();
                }}
                className="rounded-xl bg-[#2563EB] px-3 py-2.5 text-sm font-bold text-white"
              >
                Daftar Bengkel
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  if (user) logout();
                  else onOpenLogin();
                }}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-bold text-[#0F172A]"
              >
                {user ? 'Log Keluar' : 'Log Masuk'}
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
