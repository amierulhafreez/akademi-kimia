import type { PackageId, SeriesDefinition } from '../types';

export const BASE_CLASS_PRICE_RM = 15;
export const FULL_SERIES_DISCOUNT_RATE = 0.1;
export const MAX_SESSION_SEATS = 90;

export interface FullSeriesPricing {
  sessionCount: number;
  normalRM: number;
  discountedRM: number;
  savingsRM: number;
}

export function getFullSeriesPricing(sessionCount: number): FullSeriesPricing {
  const normalRM = sessionCount * BASE_CLASS_PRICE_RM;
  const discountedRM =
    Math.round(normalRM * (1 - FULL_SERIES_DISCOUNT_RATE) * 100) / 100;
  const savingsRM = Math.round((normalRM - discountedRM) * 100) / 100;
  return { sessionCount, normalRM, discountedRM, savingsRM };
}

export function formatRM(amount: number): string {
  return Number.isInteger(amount) ? `RM${amount}` : `RM${amount.toFixed(2)}`;
}

export interface LessonSegment {
  minutes: string;
  focus: string;
}

export interface LessonBlueprint {
  duration: string;
  segments: LessonSegment[];
}

export const SIRI_1_LESSON_BLUEPRINTS: Record<number, LessonBlueprint> = {
  1: {
    duration: '1 Jam 30 Minit',
    segments: [
      { minutes: '25m', focus: 'Teori zarah & perubahan keadaan jirim' },
      { minutes: '35m', focus: 'Tafsir graf lengkung pemanasan/penyejukan naftalena' },
      { minutes: '30m', focus: 'Evolusi model atom (Dalton–Chadwick) & soalan struktur' },
    ],
  },
  2: {
    duration: '1 Jam 30 Minit',
    segments: [
      { minutes: '30m', focus: 'Nombor proton, nukleon & lukis susunan elektron (1–20)' },
      { minutes: '30m', focus: 'Isotop & pengiraan Jisim Atom Relatif (JAR)' },
      { minutes: '30m', focus: 'Latih tubi topikal & kuiz pantas Bab 2' },
    ],
  },
  3: {
    duration: '1 Jam 30 Minit',
    segments: [
      { minutes: '25m', focus: 'Pengiraan JMR & JFR pelbagai sebatian kimia' },
      { minutes: '35m', focus: 'Pemalar Avogadro & jisim molar' },
      { minutes: '30m', focus: 'Bengkel penukaran zarah ↔ mol ↔ jisim' },
    ],
  },
  4: {
    duration: '1 Jam 30 Minit',
    segments: [
      { minutes: '25m', focus: 'Isi padu molar gas STP (22.4 dm³) & bilik (24 dm³)' },
      { minutes: '35m', focus: 'Peta minda penukaran 4 hala (zarah–mol–jisim–isipadu)' },
      { minutes: '30m', focus: 'Soalan bersepadu berformat SPM' },
    ],
  },
  5: {
    duration: '1 Jam 30 Minit',
    segments: [
      { minutes: '35m', focus: 'Jadual formula empirik & eksperimen MgO/CuO' },
      { minutes: '25m', focus: 'Penentuan formula molekul daripada formula empirik' },
      { minutes: '30m', focus: 'Teknik silang cas formula sebatian ion & kovalen' },
    ],
  },
  6: {
    duration: '1 Jam 30 Minit',
    segments: [
      { minutes: '30m', focus: 'Teknik pantas menulis & mengimbangi persamaan kimia' },
      { minutes: '35m', focus: 'Penyelesaian masalah stoikiometri 3-langkah' },
      { minutes: '25m', focus: 'Ujian diagnostik akhir & semakan kesilapan lazim' },
    ],
  },
  101: {
    duration: '1 Jam 30 Minit',
    segments: [
      { minutes: '25m', focus: '4 definisi pengoksidaan & penurunan + teknik OIL RIG' },
      { minutes: '35m', focus: 'Pengiraan nombor pengoksidaan, IUPAC & agen redoks' },
      { minutes: '30m', focus: 'Persamaan setengah, persamaan ion & latih tubi SPM' },
    ],
  },
  102: {
    duration: '1 Jam 30 Minit',
    segments: [
      { minutes: '25m', focus: 'Konsep asas sel elektrolisis & elektrolisis leburan' },
      { minutes: '40m', focus: '3 faktor pemilihan ion dinyahcas dalam larutan akueus' },
      { minutes: '25m', focus: 'Aplikasi penyaduran/penulenan logam & soalan struktur SPM' },
    ],
  },
  103: {
    duration: '1 Jam 30 Minit',
    segments: [
      { minutes: '25m', focus: 'Siri Keupayaan Elektrod Piawai (E°) & ramalan tindak balas' },
      { minutes: '35m', focus: 'Sel kimia ringkas, sel Daniell, notasi sel & kiraan E° sel' },
      { minutes: '30m', focus: 'Perbandingan Sel Kimia vs Elektrolisis & latih tubi Kertas 2' },
    ],
  },
  104: {
    duration: '1 Jam 30 Minit',
    segments: [
      { minutes: '30m', focus: 'Mekanisme pengaratan besi (anod/katod & pembentukan karat)' },
      { minutes: '30m', focus: 'Eksperimen sentuhan logam lain & ujian kalium heksasianoferat(III)' },
      { minutes: '30m', focus: 'Pencegahan pengaratan, logam pengorbanan & soalan KBAT/esei SPM' },
    ],
  },
};

export interface PackageOption {
  id: PackageId;
  name: string;
  shortName: string;
  subtitle: string;
  priceRM: number | null; // null means dynamic RM15/kelas (auto 10% off if full 6 selected)
  originalPriceRM?: number;
  discountBadge?: string;
  defaultSessions: number[];
  badge?: string;
  features: string[];
}

const siri1Pricing = getFullSeriesPricing(6);

export const PACKAGE_OPTIONS: PackageOption[] = [
  {
    id: 'custom',
    name: 'Sesi Pilihan (RM15.00/kelas)',
    shortName: 'Sesi Pilihan',
    subtitle: 'RM15.00 / kelas (Auto diskaun 10% jika pilih semua 6)',
    priceRM: null,
    defaultSessions: [1, 3],
    features: [
      'Fleksibel — tanda mana-mana Sesi 1–6',
      'Kadar asas RM15.00 setiap sesi (90 minit)',
      'Diskaun 10% automatik apabila pilih kesemua 6 sesi',
      'Modul PDF & Rakaman bagi sesi dipilih',
    ],
  },
  {
    id: 'bab2',
    name: 'Pakej Bab 2 Sahaja (Sesi 1–2)',
    shortName: 'Bab 2 Sahaja',
    subtitle: '2 sesi × RM15.00 = RM30.00 (3 jam berfokus)',
    priceRM: 30,
    defaultSessions: [1, 2],
    features: [
      'Sesi 1 & Sesi 2 (Bab 2.1 – 2.4 lengkap)',
      'Lengkung Pemanasan, Model Atom, Isotop & JAR',
      'Modul PDF, Skema & Latih Tubi Topikal Bab 2',
      'Rakaman ulangan Sesi 1–2',
    ],
  },
  {
    id: 'bab3',
    name: 'Pakej Bab 3 Sahaja (Sesi 3–6)',
    shortName: 'Bab 3 Sahaja',
    subtitle: '4 sesi × RM15.00 = RM60.00 (6 jam berfokus)',
    priceRM: 60,
    defaultSessions: [3, 4, 5, 6],
    badge: 'Fokus Kiraan',
    features: [
      'Sesi 3 hingga Sesi 6 (Bab 3.1 – 3.4 lengkap)',
      'Konsep Mol, Formula Empirik & Stoikiometri',
      'Modul PDF, Skema & Ujian Diagnostik Akhir',
      'Rakaman ulangan Sesi 3–6',
    ],
  },
  {
    id: 'full',
    name: 'Pakej Penuh Siri 01 (6 Sesi)',
    shortName: 'Pakej Penuh',
    subtitle: `Diskaun 10% semua sesi (Asal RM${siri1Pricing.normalRM} → RM${siri1Pricing.discountedRM.toFixed(2)})`,
    priceRM: siri1Pricing.discountedRM,
    originalPriceRM: siri1Pricing.normalRM,
    discountBadge: 'JIMAT 10%',
    defaultSessions: [1, 2, 3, 4, 5, 6],
    badge: 'Diskaun 10%',
    features: [
      'Semua 6 sesi live Google Meet (9 jam penuh)',
      `Jimat RM${siri1Pricing.savingsRM.toFixed(2)} berbanding harga asal RM${siri1Pricing.normalRM}`,
      '6 Modul Latihan PDF, Skema & Rakaman HD',
      'Layak Sijil Penyertaan Digital (≥ 5/6 sesi)',
    ],
  },
];

export const SERIES_CATALOG: SeriesDefinition[] = [
  {
    id: 'siri-persediaan-f4-f5',
    code: 'SIRI 01',
    title: 'Siri Persediaan Tingkatan 4 & Ulangkaji Tingkatan 5',
    shortTitle: 'Persediaan T4 & Ulangkaji T5',
    subtitle:
      '6 sesi berstruktur (1 jam 30 minit/sesi) merangkumi Bab 2 Jirim & Struktur Atom serta Bab 3 Konsep Mol & Stoikiometri.',
    targetAudience: 'Pelajar Tingkatan 3 Naik Tingkatan 4 & Ulang Kaji Tingkatan 4/5',
    basePricePerClassRM: BASE_CLASS_PRICE_RM,
    status: 'open',
    sessionCount: 6,
    sessionNos: [1, 2, 3, 4, 5, 6],
    timeSlot: '8:30 PM – 10:00 PM',
    certificateSubtitle: 'Bengkel Intensif Kimia KSSM (Bab 2 & Bab 3)',
  },
  {
    id: 'siri-redoks-t5',
    code: 'SIRI 02',
    title: 'Siri Keseimbangan Redoks (Bab 1 Tingkatan 5)',
    shortTitle: 'Keseimbangan Redoks T5',
    subtitle:
      '4 sesi berstruktur (1 jam 30 minit/sesi) setiap Selasa — 5, 12, 19 & 26 Januari 2027.',
    targetAudience: 'Pelajar Tingkatan 5 & Ulang Kaji SPM',
    basePricePerClassRM: BASE_CLASS_PRICE_RM,
    status: 'open',
    sessionCount: 4,
    sessionNos: [101, 102, 103, 104],
    timeSlot: '8:30 PM – 10:00 PM',
    certificateSubtitle: 'Bengkel Intensif Kimia KSSM Tingkatan 5 (Bab 1: Keseimbangan Redoks)',
    previewTopics: [
      {
        code: 'SESI 01',
        chapter: 'Bab 1.1',
        title: 'Asas Redoks, Nombor Pengoksidaan & Agen Pengoksidaan/Penurunan (5 Jan 2027)',
      },
      {
        code: 'SESI 02',
        chapter: 'Bab 1.4',
        title: 'Sel Elektrolisis — Sebatian Leburan & Larutan Akueus (12 Jan 2027)',
      },
      {
        code: 'SESI 03',
        chapter: 'Bab 1.2–1.3',
        title: 'Sel Voltan (Sel Kimia) & Keupayaan Elektrod Piawai E° (19 Jan 2027)',
      },
      {
        code: 'SESI 04',
        chapter: 'Bab 1.6',
        title: 'Pengaratan Besi sebagai Tindak Balas Redoks & Pencegahan (26 Jan 2027)',
      },
    ],
  },
];

export const PORTAL_UTAMA_LINK = {
  name: 'Portal Utama Cikgu Hafreez',
  domain: 'cikguhafreez.my',
  url: 'https://cikguhafreez.my/',
  description: 'Hab utama sumber pendidikan Kimia KSSM & inovasi PdP digital.',
  badge: 'Utama',
} as const;

export const ECOSYSTEM_WEB_APPS = [
  {
    name: 'Simulasi Kimia',
    domain: 'simulasikimia.cikguhafreez.my',
    url: 'https://simulasikimia.cikguhafreez.my',
    description: 'Makmal maya & simulasi interaktif konsep zarah, mol dan eksperimen.',
    badge: 'Emas',
    accent: 'blue',
  },
  {
    name: 'Nota Kimia SPM',
    domain: 'notakimia.cikguhafreez.my',
    url: 'https://notakimia.cikguhafreez.my',
    description: 'Nota visual ringkas dan padat mengikut DSKP Kimia Tingkatan 4 & 5.',
    badge: 'Baharu',
    accent: 'amber',
  },
  {
    name: 'MyTutorKimia',
    domain: 'mytutorkimia.cikguhafreez.my',
    url: 'https://mytutorkimia.cikguhafreez.my/',
    description: 'Latih tubi pintar dan kuiz intensif persediaan SPM Kimia.',
    badge: 'Kuiz SPM',
    accent: 'rose',
  },
  {
    name: 'RadasLab',
    domain: 'radaslab.cikguhafreez.my',
    url: 'https://radaslab.cikguhafreez.my/',
    description: 'Panduan radas makmal interaktif & susunan eksperimen Kimia KSSM.',
    badge: 'Makmal',
    accent: 'indigo',
  },
  {
    name: 'eRPH Pintar KSSM',
    domain: 'erph-pintar.cikguhafreez.my',
    url: 'https://erph-pintar.cikguhafreez.my/',
    description: 'Sistem penyediaan Rancangan Pengajaran Harian pintar untuk guru.',
    badge: 'Guru',
    accent: 'emerald',
  },
] as const;

export const ECOSYSTEM_LINKS = [PORTAL_UTAMA_LINK, ...ECOSYSTEM_WEB_APPS] as const;

export function parseUnlockedList(raw: string): number[] {
  if (!raw) return [];
  return Array.from(
    new Set(
      raw
        .split(',')
        .map((x) => Number(x.trim()))
        .filter((n) => Number.isInteger(n) && n >= 1 && n <= 999),
    ),
  ).sort((a, b) => a - b);
}

export function calculatePriceRM(
  packageId: PackageId,
  selectedSessions: number[],
  totalSeriesSessions = 6,
): number {
  if (packageId === 'full') return getFullSeriesPricing(totalSeriesSessions).discountedRM;
  if (packageId === 'bab2') return 30;
  if (packageId === 'bab3') return 60;
  if (totalSeriesSessions > 0 && selectedSessions.length >= totalSeriesSessions) {
    return getFullSeriesPricing(selectedSessions.length).discountedRM;
  }
  return selectedSessions.length * BASE_CLASS_PRICE_RM;
}

export function calculateStudentFeeRM(
  selectedPackage: string,
  unlockedSessions: string,
  totalSeriesSessions = 6,
): number {
  const count = parseUnlockedList(unlockedSessions).length;
  const pkg = (selectedPackage || '').toLowerCase();
  if (pkg.includes('siri khas') || pkg.includes('sesi khas') || totalSeriesSessions <= 1) {
    return (count || 1) * BASE_CLASS_PRICE_RM;
  }
  if (pkg.includes('penuh') || (totalSeriesSessions > 1 && count >= totalSeriesSessions)) {
    const effective = count || totalSeriesSessions;
    return getFullSeriesPricing(effective).discountedRM;
  }
  if (pkg.includes('bab 2')) return (count || 2) * BASE_CLASS_PRICE_RM;
  if (pkg.includes('bab 3')) return (count || 4) * BASE_CLASS_PRICE_RM;
  return count * BASE_CLASS_PRICE_RM;
}

export function getSeriesById(
  seriesId?: string | null,
  catalog: SeriesDefinition[] = SERIES_CATALOG,
): SeriesDefinition {
  const list = catalog.length > 0 ? catalog : SERIES_CATALOG;
  return list.find((s) => s.id === seriesId) || list[0];
}

export function getSeriesForSession(
  sessionNo: number,
  catalog: SeriesDefinition[] = SERIES_CATALOG,
): SeriesDefinition | undefined {
  const n = Number(sessionNo);
  return catalog.find((s) => s.sessionNos.includes(n));
}

export function isSessionInSeries(
  seriesId: string,
  sessionNo: number,
  catalog: SeriesDefinition[] = SERIES_CATALOG,
): boolean {
  const series = catalog.find((s) => s.id === seriesId);
  if (!series) return false;
  return series.sessionNos.includes(Number(sessionNo));
}

export function resolveStudentSeriesId(
  student?: {
    Series_ID?: string;
    Selected_Package?: string;
    Unlocked_Sessions?: string;
  } | null,
  catalog: SeriesDefinition[] = SERIES_CATALOG,
): string {
  const list = catalog.length > 0 ? catalog : SERIES_CATALOG;
  if (!student) return list[0].id;
  if (student.Series_ID && list.some((s) => s.id === student.Series_ID)) {
    return student.Series_ID;
  }
  const unlocked = parseUnlockedList(student.Unlocked_Sessions || '');
  if (unlocked.length > 0) {
    const matchedBySession = list.find((s) =>
      unlocked.some((n) => s.sessionNos.includes(n)),
    );
    if (matchedBySession) return matchedBySession.id;
  }
  const pkg = String(student.Selected_Package || '').toLowerCase();
  if (pkg.includes('siri khas') || pkg.includes('sesi khas')) {
    return 'siri-khas-ujian';
  }
  const matchedByCodeOrTitle = list.find(
    (s) =>
      pkg.includes(s.code.toLowerCase()) ||
      pkg.includes(s.shortTitle.toLowerCase()) ||
      pkg.includes(s.title.toLowerCase()),
  );
  return matchedByCodeOrTitle ? matchedByCodeOrTitle.id : list[0].id;
}

export function isEligibleForNotaKimiaVip(
  student?: {
    Payment_Status?: string;
    Series_ID?: string;
    Selected_Package?: string;
    Unlocked_Sessions?: string;
    NotaKimia_VIP?: string;
  } | null,
  catalog: SeriesDefinition[] = SERIES_CATALOG,
): boolean {
  if (!student || student.Payment_Status !== 'Active') return false;
  const manual = String(student.NotaKimia_VIP || '').trim().toUpperCase();
  if (manual === 'TRUE') return true;
  if (manual === 'FALSE') return false;
  const seriesId = resolveStudentSeriesId(student, catalog);
  if (seriesId !== 'siri-persediaan-f4-f5') return false;
  const siri1 = getSeriesById('siri-persediaan-f4-f5', catalog);
  const requiredNos = siri1?.sessionNos?.length ? siri1.sessionNos : [1, 2, 3, 4, 5, 6];
  const unlocked = parseUnlockedList(student.Unlocked_Sessions || '');
  return requiredNos.every((no) => unlocked.includes(no));
}

export function formatMalaysiaWhatsapp(raw?: string | null): string {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('60') && digits.length >= 10) {
    return `0${digits.slice(2)}`;
  }
  if (digits.startsWith('0')) {
    return digits;
  }
  return `0${digits}`;
}

export function toWhatsAppLink(raw?: string | null, message?: string): string {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '';
  let intl = digits;
  if (digits.startsWith('0')) {
    intl = `6${digits}`;
  } else if (!digits.startsWith('60')) {
    intl = `60${digits}`;
  }
  const base = `https://wa.me/${intl}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export function getDisplaySessionNo(
  series: Pick<SeriesDefinition, 'sessionNos'> | null | undefined,
  sessionNo: number,
): number {
  const num = Number(sessionNo);
  const idx = series?.sessionNos?.indexOf(num) ?? -1;
  if (idx >= 0) return idx + 1;
  if (num >= 100) return (num % 100) || 1;
  return num;
}

export interface SessionMaterialItem {
  name: string;
  url: string;
}

function inferMaterialName(url: string, index: number): string {
  try {
    const parsed = new URL(url);
    const segments = parsed.pathname.split('/').filter(Boolean);
    const last = segments[segments.length - 1];
    if (last && !last.includes('view') && last.length <= 60) {
      return decodeURIComponent(last);
    }
  } catch {
    // Ignore URL parse error and fall back to generic label.
  }
  return `Fail Bahan ${index + 1}`;
}

export function parseSessionMaterials(raw?: string | null): SessionMaterialItem[] {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return [];

  if (trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed
          .map((item, idx) => {
            if (typeof item === 'string') {
              const url = item.trim();
              return url ? { name: inferMaterialName(url, idx), url } : null;
            }
            if (item && typeof item === 'object') {
              const url = String((item as { url?: unknown }).url || '').trim();
              if (!url) return null;
              const name = String((item as { name?: unknown }).name || '').trim();
              return { name: name || inferMaterialName(url, idx), url };
            }
            return null;
          })
          .filter((item): item is SessionMaterialItem => Boolean(item));
      }
    } catch {
      // Fall through to plain URL parsing if JSON is malformed.
    }
  }

  return trimmed
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((url, idx) => ({
      name: inferMaterialName(url, idx),
      url,
    }));
}

export function serializeSessionMaterials(items: SessionMaterialItem[]): string {
  const clean = items
    .map((item, idx) => ({
      name: item.name.trim() || inferMaterialName(item.url.trim(), idx),
      url: item.url.trim(),
    }))
    .filter((item) => Boolean(item.url));

  if (clean.length === 0) return '';
  return JSON.stringify(clean);
}
