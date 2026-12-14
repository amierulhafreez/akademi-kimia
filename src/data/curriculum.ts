import type { PackageId, SeriesDefinition } from '../types';

export const BASE_CLASS_PRICE_RM = 15;
export const FULL_SERIES_DISCOUNT_RATE = 0.15;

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
};

export interface PackageOption {
  id: PackageId;
  name: string;
  shortName: string;
  subtitle: string;
  priceRM: number | null; // null means dynamic RM15/kelas (auto 15% off if full 6 selected)
  originalPriceRM?: number;
  discountBadge?: string;
  defaultSessions: number[];
  badge?: string;
  features: string[];
}

const siri1Pricing = getFullSeriesPricing(6);

export const PACKAGE_OPTIONS: PackageOption[] = [
  {
    id: 'full',
    name: 'Pakej Penuh Siri 01 (6 Sesi)',
    shortName: 'Pakej Penuh',
    subtitle: `Diskaun 15% semua sesi (Asal RM${siri1Pricing.normalRM} → RM${siri1Pricing.discountedRM.toFixed(2)})`,
    priceRM: siri1Pricing.discountedRM,
    originalPriceRM: siri1Pricing.normalRM,
    discountBadge: 'JIMAT 15%',
    defaultSessions: [1, 2, 3, 4, 5, 6],
    badge: 'Diskaun 15%',
    features: [
      'Semua 6 sesi live Google Meet (9 jam penuh)',
      `Jimat RM${siri1Pricing.savingsRM.toFixed(2)} berbanding harga asal RM${siri1Pricing.normalRM}`,
      '6 Modul Latihan PDF, Skema & Rakaman HD',
      'Layak Sijil Penyertaan Digital (≥ 5/6 sesi)',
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
    id: 'custom',
    name: 'Sesi Pilihan (RM15.00/kelas)',
    shortName: 'Sesi Pilihan',
    subtitle: 'RM15.00 / kelas (Auto diskaun 15% jika pilih semua 6)',
    priceRM: null,
    defaultSessions: [1, 3],
    features: [
      'Fleksibel — tanda mana-mana Sesi 1–6',
      'Kadar asas RM15.00 setiap sesi (90 minit)',
      'Diskaun 15% automatik apabila pilih kesemua 6 sesi',
      'Modul PDF & Rakaman bagi sesi dipilih',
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
    id: 'siri-khas-ujian',
    code: 'SIRI KHAS',
    title: 'Siri Khas: Sesi Khas & Ujian Lengkap Sistem',
    shortTitle: 'Siri Khas',
    subtitle:
      '1 Sesi Khas berstruktur (1 jam 30 minit) untuk kelas pecutan khas & pengesahan aliran pembayaran, kelas LIVE dan muat turun modul.',
    targetAudience: 'Semua Pelajar Kimia KSSM (Sesi Khas Terbuka)',
    basePricePerClassRM: BASE_CLASS_PRICE_RM,
    status: 'open',
    sessionCount: 1,
    sessionNos: [99],
    timeSlot: '8:30 PM – 10:00 PM',
    certificateSubtitle: 'Sesi Pecutan Kimia KSSM Bersama Cikgu Hafreez',
  },
  {
    id: 'siri-jadual-berkala-ikatan',
    code: 'SIRI 02',
    title: 'Siri Jadual Berkala & Ikatan Kimia',
    shortTitle: 'Jadual Berkala & Ikatan',
    subtitle: 'Tingkatan 4: Bab 4 (Jadual Berkala Unsur) & Bab 5 (Ikatan Kimia)',
    targetAudience: 'Pelajar Tingkatan 4 & Ulang Kaji Tingkatan 5',
    basePricePerClassRM: BASE_CLASS_PRICE_RM,
    status: 'coming_soon',
    sessionCount: 6,
    sessionNos: [101, 102, 103, 104, 105, 106],
    timeSlot: '8:30 PM – 10:00 PM',
    certificateSubtitle: 'Bengkel Intensif Kimia KSSM (Bab 4 & Bab 5)',
    previewTopics: [
      {
        code: 'SESI 01',
        chapter: 'Bab 4.1–4.3',
        title: 'Sejarah Jadual Berkala & Unsur Kumpulan 18 (Gas Adi)',
      },
      {
        code: 'SESI 02',
        chapter: 'Bab 4.4–4.5',
        title: 'Unsur Kumpulan 1 (Logam Alkali) & Kumpulan 17 (Halogen)',
      },
      {
        code: 'SESI 03',
        chapter: 'Bab 4.6–4.7',
        title: 'Unsur Kala 3 & Unsur Peralihan Berserta Ujian Topikal',
      },
      {
        code: 'SESI 04',
        chapter: 'Bab 5.1–5.2',
        title: 'Asas Pembentukan Sebatian & Ikatan Ion',
      },
      {
        code: 'SESI 05',
        chapter: 'Bab 5.3–5.4',
        title: 'Ikatan Kovalen (Tunggal, Ganda Dua, Ganda Tiga) & Ikatan Hidrogen',
      },
      {
        code: 'SESI 06',
        chapter: 'Bab 5.5–5.7',
        title: 'Ikatan Datif, Ikatan Logam & Sifat Sebatian Ion vs Kovalen',
      },
    ],
  },
  {
    id: 'siri-asid-garam-kadar',
    code: 'SIRI 03',
    title: 'Siri Asid, Bes, Garam & Kadar Tindak Balas',
    shortTitle: 'Asid, Garam & Kadar',
    subtitle: 'Tingkatan 4: Bab 6 (Asid, Bes & Garam) & Bab 7 (Kadar Tindak Balas)',
    targetAudience: 'Pelajar Tingkatan 4 & Calon SPM Tingkatan 5',
    basePricePerClassRM: BASE_CLASS_PRICE_RM,
    status: 'coming_soon',
    sessionCount: 8,
    sessionNos: [201, 202, 203, 204, 205, 206, 207, 208],
    timeSlot: '8:30 PM – 10:00 PM',
    certificateSubtitle: 'Bengkel Intensif Kimia KSSM (Bab 6 & Bab 7)',
    previewTopics: [
      {
        code: 'SESI 01',
        chapter: 'Bab 6.1–6.2',
        title: 'Peranan Air dalam Asid & Alkali serta Skala pH',
      },
      {
        code: 'SESI 02',
        chapter: 'Bab 6.3–6.4',
        title: 'Kekuatan Asid/Alkali, Kemolaran & Pencairan Larutan',
      },
      {
        code: 'SESI 03',
        chapter: 'Bab 6.7',
        title: 'Peneutralan, Pentitratan & Pengiraan Stoikiometri Larutan',
      },
      {
        code: 'SESI 04',
        chapter: 'Bab 6.8–6.10',
        title: 'Penyediaan Garam Terlarut, Tak Terlarut & Analisis Kualitatif Garam',
      },
      {
        code: 'SESI 05',
        chapter: 'Bab 7.1–7.2',
        title: 'Penentuan Kadar Tindak Balas Purata & Serta-Merta (Graf)',
      },
      {
        code: 'SESI 06',
        chapter: 'Bab 7.3–7.4',
        title: 'Faktor Mempengaruhi Kadar & Teori Perlanggaran Berkesan',
      },
    ],
  },
  {
    id: 'siri-fokus-spm-f5',
    code: 'SIRI 04',
    title: 'Siri Fokus SPM Tingkatan 5',
    shortTitle: 'Fokus SPM Tingkatan 5',
    subtitle: 'Redoks, Sebatian Karbon & Termokimia (Kertas 1 & 2 SPM)',
    targetAudience: 'Calon SPM Tingkatan 5',
    basePricePerClassRM: BASE_CLASS_PRICE_RM,
    status: 'coming_soon',
    sessionCount: 8,
    sessionNos: [301, 302, 303, 304, 305, 306, 307, 308],
    timeSlot: '8:30 PM – 10:00 PM',
    certificateSubtitle: 'Bengkel Fokus SPM Kimia Tingkatan 5',
    previewTopics: [
      {
        code: 'SESI 01',
        chapter: 'Bab 1.1',
        title: 'Pengoksidaan & Penurunan (Nombor Pengoksidaan & Setengah Persamaan)',
      },
      {
        code: 'SESI 02',
        chapter: 'Bab 1.2–1.4',
        title: 'Keupayaan Elektrod Piawai (E°), Sel Kimia & Sel Elektrolisis',
      },
      {
        code: 'SESI 03',
        chapter: 'Bab 2.1–2.2',
        title: 'Siri Homolog Alkana, Alkena, Alkuna, Alkohol & Asid Karboksilik',
      },
      {
        code: 'SESI 04',
        chapter: 'Bab 2.3–2.4',
        title: 'Tindak Balas Kimia Sebatian Karbon & Isomerisme',
      },
      {
        code: 'SESI 05',
        chapter: 'Bab 3.1–3.2',
        title: 'Tindak Balas Eksotermik/Endotermik & Haba Pemendakan/Penyesaran',
      },
      {
        code: 'SESI 06',
        chapter: 'Bab 3.2–3.3',
        title: 'Pengiraan Haba Peneutralan, Haba Pembakaran & Soalan KBAT SPM',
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

export function getSeriesById(seriesId?: string | null): SeriesDefinition {
  return SERIES_CATALOG.find((s) => s.id === seriesId) || SERIES_CATALOG[0];
}

export function getSeriesForSession(sessionNo: number): SeriesDefinition | undefined {
  const n = Number(sessionNo);
  return SERIES_CATALOG.find((s) => s.sessionNos.includes(n));
}

export function isSessionInSeries(seriesId: string, sessionNo: number): boolean {
  const series = SERIES_CATALOG.find((s) => s.id === seriesId);
  if (!series) return false;
  return series.sessionNos.includes(Number(sessionNo));
}

export function resolveStudentSeriesId(student?: {
  Series_ID?: string;
  Selected_Package?: string;
  Unlocked_Sessions?: string;
} | null): string {
  if (!student) return SERIES_CATALOG[0].id;
  if (student.Series_ID && SERIES_CATALOG.some((s) => s.id === student.Series_ID)) {
    return student.Series_ID;
  }
  const unlocked = parseUnlockedList(student.Unlocked_Sessions || '');
  if (unlocked.length > 0) {
    const matchedBySession = SERIES_CATALOG.find((s) =>
      unlocked.some((n) => s.sessionNos.includes(n)),
    );
    if (matchedBySession) return matchedBySession.id;
  }
  const pkg = String(student.Selected_Package || '').toLowerCase();
  if (pkg.includes('siri khas') || pkg.includes('sesi khas')) {
    return 'siri-khas-ujian';
  }
  const matchedByCodeOrTitle = SERIES_CATALOG.find(
    (s) =>
      pkg.includes(s.code.toLowerCase()) ||
      pkg.includes(s.shortTitle.toLowerCase()) ||
      pkg.includes(s.title.toLowerCase()),
  );
  return matchedByCodeOrTitle ? matchedByCodeOrTitle.id : SERIES_CATALOG[0].id;
}
