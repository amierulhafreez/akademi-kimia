export const MAX_SESSION_SEATS = 90;

export function computeSessionOccupancy(students) {
  const counts = {};
  for (const s of students || []) {
    if (s.Payment_Status !== 'Active' && s.Payment_Status !== 'Pending') continue;
    for (const no of parseSessionList(s.Unlocked_Sessions)) {
      counts[no] = (counts[no] || 0) + 1;
    }
  }
  return counts;
}

export const SERIES_DEFINITIONS = [
  {
    id: 'siri-persediaan-f4-f5',
    code: 'SIRI 01',
    title: 'Siri Persediaan Tingkatan 4 & Ulangkaji Tingkatan 5',
    shortTitle: 'Persediaan T4 & Ulangkaji T5',
    subtitle:
      '6 sesi berstruktur (1 jam 30 minit/sesi) merangkumi Bab 2 Jirim & Struktur Atom serta Bab 3 Konsep Mol & Stoikiometri.',
    targetAudience: 'Pelajar Tingkatan 3 Naik Tingkatan 4 & Ulang Kaji Tingkatan 4/5',
    basePricePerClassRM: 15,
    status: 'open',
    sessionCount: 6,
    sessionNos: [1, 2, 3, 4, 5, 6],
    timeSlot: '8:30 PM – 10:00 PM',
    certificateSubtitle: 'Bengkel Intensif Kimia KSSM (Bab 2 & Bab 3)',
  },
  {
    id: 'siri-jadual-berkala-ikatan',
    code: 'SIRI 02',
    title: 'Siri Jadual Berkala & Ikatan Kimia',
    shortTitle: 'Jadual Berkala & Ikatan',
    subtitle: 'Tingkatan 4: Bab 4 (Jadual Berkala Unsur) & Bab 5 (Ikatan Kimia)',
    targetAudience: 'Pelajar Tingkatan 4 & Ulang Kaji Tingkatan 5',
    basePricePerClassRM: 15,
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
];

export function parseSeriesCatalog(settings) {
  const raw = settings?.Series_Catalog_JSON;
  if (raw && typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((s) => ({
          ...s,
          basePricePerClassRM: Number(s.basePricePerClassRM) || 15,
          sessionNos: Array.isArray(s.sessionNos)
            ? s.sessionNos.map(Number).filter((n) => Number.isInteger(n) && n >= 1)
            : [],
          sessionCount: Number(s.sessionCount) || (Array.isArray(s.sessionNos) ? s.sessionNos.length : 1),
        }));
      }
    } catch {
      // Fallback to default catalog
    }
  }
  return structuredClone(SERIES_DEFINITIONS);
}

export function parseSessionList(arrOrStr) {
  if (Array.isArray(arrOrStr)) {
    return Array.from(
      new Set(arrOrStr.map(Number).filter((n) => Number.isInteger(n) && n >= 1 && n <= 999)),
    ).sort((a, b) => a - b);
  }
  if (!arrOrStr || typeof arrOrStr !== 'string') return [];
  return Array.from(
    new Set(
      arrOrStr
        .split(',')
        .map((part) => Number(part.trim()))
        .filter((n) => Number.isInteger(n) && n >= 1 && n <= 999),
    ),
  ).sort((a, b) => a - b);
}

export function getSeriesById(seriesId, catalog = SERIES_DEFINITIONS) {
  const list = catalog.length > 0 ? catalog : SERIES_DEFINITIONS;
  return list.find((s) => s.id === seriesId) || list[0];
}

export function getSeriesForSession(sessionNo, catalog = SERIES_DEFINITIONS) {
  const n = Number(sessionNo);
  return catalog.find((s) => Array.isArray(s.sessionNos) && s.sessionNos.includes(n)) || null;
}

export function isSessionInSeries(seriesId, sessionNo, catalog = SERIES_DEFINITIONS) {
  const series = catalog.find((s) => s.id === seriesId);
  if (!series || !Array.isArray(series.sessionNos)) return false;
  return series.sessionNos.includes(Number(sessionNo));
}

export function getSeriesSessionCount(seriesId, catalog = SERIES_DEFINITIONS) {
  const series = getSeriesById(seriesId, catalog);
  return Array.isArray(series.sessionNos) && series.sessionNos.length > 0
    ? series.sessionNos.length
    : Number(series.sessionCount) || 1;
}

export function resolveStudentSeriesId(student, catalog = SERIES_DEFINITIONS) {
  const list = catalog.length > 0 ? catalog : SERIES_DEFINITIONS;
  if (!student) return list[0].id;
  if (student.Series_ID && list.some((s) => s.id === student.Series_ID)) {
    return student.Series_ID;
  }
  const unlocked = parseSessionList(student.Unlocked_Sessions);
  if (unlocked.length > 0) {
    const matchedBySession = list.find((s) =>
      Array.isArray(s.sessionNos) && unlocked.some((n) => s.sessionNos.includes(n)),
    );
    if (matchedBySession) return matchedBySession.id;
  }
  const pkg = String(student.Selected_Package || '').toLowerCase();
  if (pkg.includes('siri khas') || pkg.includes('sesi khas')) {
    return 'siri-khas-ujian';
  }
  const matchedByText = list.find(
    (s) =>
      pkg.includes(String(s.code || '').toLowerCase()) ||
      pkg.includes(String(s.shortTitle || '').toLowerCase()) ||
      pkg.includes(String(s.title || '').toLowerCase()),
  );
  return matchedByText ? matchedByText.id : list[0].id;
}

export function isEligibleForNotaKimiaVip(student, catalog = SERIES_DEFINITIONS) {
  if (!student || student.Payment_Status !== 'Active') return false;
  const manual = String(student.NotaKimia_VIP || '').trim().toUpperCase();
  if (manual === 'TRUE') return true;
  if (manual === 'FALSE') return false;
  const seriesId = resolveStudentSeriesId(student, catalog);
  if (seriesId !== 'siri-persediaan-f4-f5') return false;
  const siri1 = getSeriesById('siri-persediaan-f4-f5', catalog);
  const requiredNos = siri1?.sessionNos?.length ? siri1.sessionNos : [1, 2, 3, 4, 5, 6];
  const unlocked = parseSessionList(student.Unlocked_Sessions);
  return requiredNos.every((no) => unlocked.includes(no));
}
