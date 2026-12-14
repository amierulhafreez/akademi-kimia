export const SERIES_DEFINITIONS = [
  {
    id: 'siri-persediaan-f4-f5',
    code: 'SIRI 01',
    title: 'Siri Persediaan Tingkatan 4 & Ulangkaji Tingkatan 5',
    shortTitle: 'Persediaan T4 & Ulangkaji T5',
    sessionNos: [1, 2, 3, 4, 5, 6],
  },
  {
    id: 'siri-khas-ujian',
    code: 'SIRI KHAS',
    title: 'Siri Khas: Sesi Khas & Ujian Lengkap Sistem',
    shortTitle: 'Siri Khas',
    sessionNos: [99],
  },
  {
    id: 'siri-jadual-berkala-ikatan',
    code: 'SIRI 02',
    title: 'Siri Jadual Berkala & Ikatan Kimia',
    shortTitle: 'Jadual Berkala & Ikatan',
    sessionNos: [101, 102, 103, 104, 105, 106],
  },
  {
    id: 'siri-asid-garam-kadar',
    code: 'SIRI 03',
    title: 'Siri Asid, Bes, Garam & Kadar Tindak Balas',
    shortTitle: 'Asid, Garam & Kadar',
    sessionNos: [201, 202, 203, 204, 205, 206, 207, 208],
  },
  {
    id: 'siri-fokus-spm-f5',
    code: 'SIRI 04',
    title: 'Siri Fokus SPM Tingkatan 5',
    shortTitle: 'Fokus SPM Tingkatan 5',
    sessionNos: [301, 302, 303, 304, 305, 306, 307, 308],
  },
];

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

export function getSeriesById(seriesId) {
  return SERIES_DEFINITIONS.find((s) => s.id === seriesId) || SERIES_DEFINITIONS[0];
}

export function getSeriesForSession(sessionNo) {
  const n = Number(sessionNo);
  return SERIES_DEFINITIONS.find((s) => s.sessionNos.includes(n)) || null;
}

export function isSessionInSeries(seriesId, sessionNo) {
  const series = SERIES_DEFINITIONS.find((s) => s.id === seriesId);
  if (!series) return false;
  return series.sessionNos.includes(Number(sessionNo));
}

export function getSeriesSessionCount(seriesId) {
  const series = getSeriesById(seriesId);
  return series.sessionNos.length;
}

export function resolveStudentSeriesId(student) {
  if (!student) return SERIES_DEFINITIONS[0].id;
  if (student.Series_ID && SERIES_DEFINITIONS.some((s) => s.id === student.Series_ID)) {
    return student.Series_ID;
  }
  const unlocked = parseSessionList(student.Unlocked_Sessions);
  if (unlocked.length > 0) {
    const matchedBySession = SERIES_DEFINITIONS.find((s) =>
      unlocked.some((n) => s.sessionNos.includes(n)),
    );
    if (matchedBySession) return matchedBySession.id;
  }
  const pkg = String(student.Selected_Package || '').toLowerCase();
  if (pkg.includes('siri khas') || pkg.includes('sesi khas')) {
    return 'siri-khas-ujian';
  }
  const matchedByText = SERIES_DEFINITIONS.find(
    (s) =>
      pkg.includes(s.code.toLowerCase()) ||
      pkg.includes(s.shortTitle.toLowerCase()) ||
      pkg.includes(s.title.toLowerCase()),
  );
  return matchedByText ? matchedByText.id : SERIES_DEFINITIONS[0].id;
}
