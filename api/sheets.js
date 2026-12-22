import {
  isGoogleSheetsConfigured,
  getStudents,
  appendStudent,
  updateStudentById,
  deleteStudentById,
  getSessions,
  updateSessionByNo,
  appendSession,
  deleteSessionByNo,
  getAttendance,
  appendAttendance,
  getSettings,
  updateSettings,
  incrementVisitorCount,
  parseUnlockedSessions,
  formatUnlockedSessions,
} from './_lib/googleClient.js';
import { calculatePackagePrice, isSessionInStudentSeries } from './_lib/mockStore.js';
import {
  MAX_SESSION_SEATS,
  computeSessionOccupancy,
  getSeriesById,
  getSeriesSessionCount,
  isEligibleForNotaKimiaVip,
  isSessionInSeries,
  parseSeriesCatalog,
  resolveStudentSeriesId,
} from './_lib/seriesCatalog.js';
import {
  verifyUserFromRequest,
  verifyGoogleIdToken,
  issueAppSessionToken,
  isAdminEmail,
} from './_lib/auth.js';
import { sendRegistrationTelegramNotification } from './_lib/telegram.js';
import { checkRateLimit } from './_lib/rateLimit.js';

const ALLOWED_ORIGINS = new Set([
  'https://akademikimia.cikguhafreez.my',
  'https://notakimia.cikguhafreez.my',
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:5175',
  'http://localhost:3000',
]);

const MONTH_MAP = {
  jan: 1, januari: 1, january: 1,
  feb: 2, februari: 2, february: 2,
  mac: 3, mar: 3, march: 3,
  apr: 4, april: 4,
  mei: 5, may: 5,
  jun: 6, june: 6,
  jul: 7, julai: 7, july: 7,
  ogo: 8, ogos: 8, aug: 8, august: 8,
  sep: 9, sept: 9, september: 9,
  okt: 10, oct: 10, oktober: 10, october: 10,
  nov: 11, november: 11,
  dis: 12, dec: 12, disember: 12, december: 12,
};

function parseTimeToMinutes(timeRaw) {
  const m = String(timeRaw || '').trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?$/i);
  if (!m) return null;
  let hour = Number(m[1]);
  const minute = Number(m[2] || 0);
  const mer = m[3] ? m[3].toUpperCase() : null;
  if (mer === 'PM' && hour < 12) hour += 12;
  if (mer === 'AM' && hour === 12) hour = 0;
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
  return hour * 60 + minute;
}

function isWithinAutoLiveWindow(dateStr, timeSlotStr, bufferMinutes = 15, nowMs = Date.now()) {
  const dRaw = String(dateStr || '').trim();
  const tRaw = String(timeSlotStr || '').trim();
  if (!dRaw || !tRaw) return false;

  let year;
  let month;
  let day;

  const isoMatch = dRaw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (isoMatch) {
    year = Number(isoMatch[1]);
    month = Number(isoMatch[2]);
    day = Number(isoMatch[3]);
  } else {
    const textMatch = dRaw.match(/(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/);
    if (!textMatch) return false;
    day = Number(textMatch[1]);
    month = MONTH_MAP[textMatch[2].toLowerCase()];
    year = Number(textMatch[3]);
  }
  if (!year || !month || !day) return false;

  const parts = tRaw.split(/\s*[–—-]\s*/);
  if (parts.length < 2) return false;
  const startMin = parseTimeToMinutes(parts[0]);
  const endMin = parseTimeToMinutes(parts[1]);
  if (startMin === null || endMin === null) return false;

  const pad = (n) => String(n).padStart(2, '0');
  const startIso = `${year}-${pad(month)}-${pad(day)}T${pad(Math.floor(startMin / 60))}:${pad(startMin % 60)}:00+08:00`;
  const endIso = `${year}-${pad(month)}-${pad(day)}T${pad(Math.floor(endMin / 60))}:${pad(endMin % 60)}:00+08:00`;
  const startMs = Date.parse(startIso);
  let endMs = Date.parse(endIso);
  if (Number.isNaN(startMs) || Number.isNaN(endMs)) return false;
  if (endMs <= startMs) endMs += 24 * 60 * 60 * 1000;

  const bufferMs = bufferMinutes * 60 * 1000;
  return nowMs >= startMs - bufferMs && nowMs <= endMs + bufferMs;
}

function isEffectiveLiveOpen(session) {
  return Boolean(session?.Is_Live_Open) || isWithinAutoLiveWindow(session?.Date, session?.Time_Slot, 15);
}

function sanitizePublicSession(session, occupancy = {}) {
  const sessionNo = Number(session.Session_No);
  // NEVER expose Meet_URL, Worksheet_PDF_URL, Answer_PDF_URL, Recording_Drive_URL, or seat counts publicly
  return {
    Session_No: sessionNo,
    Chapter: session.Chapter,
    Topic_Title: session.Topic_Title,
    Date: session.Date,
    Time_Slot: session.Time_Slot,
    NotaKimia_URL: session.NotaKimia_URL,
    SimulasiKimia_URL: session.SimulasiKimia_URL,
    Is_Live_Open: isEffectiveLiveOpen(session),
    isAutoLive: isWithinAutoLiveWindow(session.Date, session.Time_Slot, 15),
    isFull: (occupancy[sessionNo] || 0) >= MAX_SESSION_SEATS,
  };
}

function sanitizeStudentSession(session, isUnlocked) {
  const base = sanitizePublicSession(session);
  if (!isUnlocked) {
    return {
      ...base,
      isUnlocked: false,
      Worksheet_PDF_URL: '',
      Answer_PDF_URL: '',
      hasRecording: false,
    };
  }
  // Note: Meet_URL is intentionally omitted here too; fetched only on join-session click
  return {
    ...base,
    isUnlocked: true,
    Worksheet_PDF_URL: session.Worksheet_PDF_URL || '',
    Answer_PDF_URL: session.Answer_PDF_URL || '',
    hasRecording: Boolean(session.Recording_Drive_URL),
  };
}

function generateSequentialId(prefix, existingIds) {
  let maxNum = 0;
  for (const id of existingIds) {
    const parts = String(id || '').split('-');
    const tail = Number(parts[parts.length - 1]);
    if (Number.isInteger(tail) && tail > maxNum) {
      maxNum = tail;
    }
  }
  return `${prefix}-${String(maxNum + 1).padStart(3, '0')}`;
}

export default async function handler(req, res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  const origin = String(req.headers?.origin || '');
  if (ALLOWED_ORIGINS.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const rlKey = req.method === 'POST' ? 'sheets-post' : 'sheets-get';
  const rlMax = req.method === 'POST' ? 30 : 90;
  const rl = checkRateLimit(req, rlKey, rlMax, 60 * 1000);
  if (!rl.allowed) {
    res.setHeader('Retry-After', String(rl.retryAfterSec));
    return res.status(429).json({
      error: 'Terlalu banyak permintaan. Sila cuba lagi sebentar lagi.',
    });
  }

  const isMockMode = !isGoogleSheetsConfigured();
  const action = req.query?.action || req.body?.action || '';

  try {
    if (req.method === 'GET') {
      if (action === 'check-vip') {
        res.setHeader('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=60');
        const email = String(req.query?.email || '')
          .trim()
          .toLowerCase();
        if (!email || !email.includes('@')) {
          return res.status(200).json({ isVip: false });
        }
        const [students, settings] = await Promise.all([getStudents(), getSettings()]);
        const seriesCatalog = parseSeriesCatalog(settings);
        const eligible = students.find(
          (s) =>
            String(s.Student_Gmail || '').trim().toLowerCase() === email &&
            isEligibleForNotaKimiaVip(s, seriesCatalog),
        );
        if (!eligible) {
          return res.status(200).json({ isVip: false });
        }
        return res.status(200).json({
          isVip: true,
          studentId: eligible.Student_ID,
          note:
            String(eligible.NotaKimia_VIP || '').trim().toUpperCase() === 'TRUE'
              ? 'VIP Percuma — Akses Khas Admin Akademi Kimia'
              : 'VIP Percuma — Pakej Penuh Siri 01 Akademi Kimia',
        });
      }

      if (action === 'public') {
        res.setHeader('Cache-Control', 'public, s-maxage=15, stale-while-revalidate=30');
        const [sessions, settings, students] = await Promise.all([
          getSessions(),
          getSettings(),
          getStudents(),
        ]);
        const seriesCatalog = parseSeriesCatalog(settings);
        const occupancy = computeSessionOccupancy(students);
        return res.status(200).json({
          isMockMode,
          visitorCount: Number(settings.Visitor_Count) || 0,
          settings: {
            DuitNow_QR_Image_URL: settings.DuitNow_QR_Image_URL || '',
            Announcement_Banner: settings.Announcement_Banner || '',
            WhatsApp_Group_URL: settings.WhatsApp_Group_URL || '',
            Contact_WhatsApp: settings.Contact_WhatsApp || '',
          },
          seriesCatalog,
          sessions: sessions.map((s) => sanitizePublicSession(s, occupancy)),
        });
      }

      if (action === 'student-dashboard') {
        const user = await verifyUserFromRequest(req);
        if (!user) {
          return res.status(401).json({ error: 'Sila log masuk dengan akaun Google anda.' });
        }

        const [students, sessions, attendance, settings] = await Promise.all([
          getStudents(),
          getSessions(),
          getAttendance(),
          getSettings(),
        ]);

        const seriesCatalog = parseSeriesCatalog(settings);
        const isAdmin = isAdminEmail(user.email, settings);
        const enrollments = students
          .filter((s) => String(s.Student_Gmail || '').trim().toLowerCase() === user.email)
          .map((s) => ({
            ...s,
            Series_ID: resolveStudentSeriesId(s, seriesCatalog),
          }));

        const requestedSeriesId = String(req.query.seriesId || '').trim();
        const pickedStudent =
          (requestedSeriesId
            ? enrollments.find(
                (s) => s.Series_ID === requestedSeriesId && s.Payment_Status === 'Active',
              ) || enrollments.find((s) => s.Series_ID === requestedSeriesId)
            : null) ||
          enrollments.find((s) => s.Payment_Status === 'Active') ||
          enrollments[0] ||
          null;

        const activeSeriesId = pickedStudent ? pickedStudent.Series_ID : '';
        const activeSeriesEnrollments = activeSeriesId
          ? enrollments.filter(
              (s) => s.Series_ID === activeSeriesId && s.Payment_Status === 'Active',
            )
          : [];

        const unlockedSet = new Set(
          activeSeriesEnrollments.flatMap((enr) =>
            parseUnlockedSessions(enr.Unlocked_Sessions).filter((n) =>
              isSessionInSeries(activeSeriesId, n, seriesCatalog),
            ),
          ),
        );

        const mergedVip = activeSeriesEnrollments.some(
          (enr) => String(enr.NotaKimia_VIP || '').trim().toUpperCase() === 'TRUE',
        )
          ? 'TRUE'
          : pickedStudent?.NotaKimia_VIP || '';

        const student = pickedStudent
          ? {
              ...pickedStudent,
              Unlocked_Sessions:
                pickedStudent.Payment_Status === 'Active'
                  ? formatUnlockedSessions(Array.from(unlockedSet))
                  : pickedStudent.Unlocked_Sessions,
              NotaKimia_VIP: mergedVip,
            }
          : null;

        const visibleSessions = student
          ? sessions.filter((s) =>
              isSessionInSeries(activeSeriesId, Number(s.Session_No), seriesCatalog),
            )
          : [];

        const visibleSet = new Set(visibleSessions.map((s) => Number(s.Session_No)));
        const studentAttendance = attendance.filter(
          (a) =>
            String(a.Student_Gmail || '').trim().toLowerCase() === user.email &&
            visibleSet.has(Number(a.Session_No)),
        );

        return res.status(200).json({
          isMockMode,
          user,
          isAdmin,
          student,
          enrollments,
          activeSeriesId,
          seriesCatalog,
          settings: {
            DuitNow_QR_Image_URL: settings.DuitNow_QR_Image_URL || '',
            Announcement_Banner: settings.Announcement_Banner || '',
            WhatsApp_Group_URL: settings.WhatsApp_Group_URL || '',
            Contact_WhatsApp: settings.Contact_WhatsApp || '',
          },
          attendance: studentAttendance,
          sessions: visibleSessions.map((s) =>
            sanitizeStudentSession(s, unlockedSet.has(Number(s.Session_No))),
          ),
        });
      }

      if (action === 'admin-overview') {
        const user = await verifyUserFromRequest(req);
        if (!user) {
          return res.status(401).json({ error: 'Log masuk diperlukan.' });
        }
        const settings = await getSettings();
        if (!isAdminEmail(user.email, settings)) {
          return res
            .status(403)
            .json({ error: 'Akses ditolak. Hanya akaun admin Cikgu Hafreez dibenarkan.' });
        }

        const [students, sessions, attendance] = await Promise.all([
          getStudents(),
          getSessions(),
          getAttendance(),
        ]);

        const seriesCatalog = parseSeriesCatalog(settings);
        const enrichedStudents = students.map((s) => ({
          ...s,
          Series_ID: resolveStudentSeriesId(s, seriesCatalog),
        }));

        const activeStudents = enrichedStudents.filter((s) => s.Payment_Status === 'Active');
        const pendingStudents = enrichedStudents.filter((s) => s.Payment_Status === 'Pending');
        const rejectedStudents = enrichedStudents.filter((s) => s.Payment_Status === 'Rejected');

        const isSponsoredStudent = (s) =>
          String(s.Is_Sponsored || '').trim().toUpperCase() === 'TRUE';

        const sponsoredActiveStudents = activeStudents.filter(isSponsoredStudent);
        const sponsoredCount = enrichedStudents.filter(isSponsoredStudent).length;

        const totalRevenueRM =
          Math.round(
            activeStudents
              .filter((s) => !isSponsoredStudent(s))
              .reduce(
                (sum, s) =>
                  sum +
                  calculatePackagePrice(
                    s.Selected_Package,
                    s.Unlocked_Sessions,
                    getSeriesSessionCount(s.Series_ID, seriesCatalog),
                  ),
                0,
              ) * 100,
          ) / 100;
        const pendingRevenueRM =
          Math.round(
            pendingStudents
              .filter((s) => !isSponsoredStudent(s))
              .reduce(
                (sum, s) =>
                  sum +
                  calculatePackagePrice(
                    s.Selected_Package,
                    s.Unlocked_Sessions,
                    getSeriesSessionCount(s.Series_ID, seriesCatalog),
                  ),
                0,
              ) * 100,
          ) / 100;

        const liveAttendanceBySession = sessions.map((session) => {
          const sessionNo = Number(session.Session_No);
          const matching = attendance.filter((a) => Number(a.Session_No) === sessionNo);
          const uniqueLive = new Set(
            matching
              .filter((a) => a.Attendance_Type === 'Live')
              .map((a) => String(a.Student_Gmail || '').toLowerCase()),
          );
          const uniqueRecording = new Set(
            matching
              .filter((a) => a.Attendance_Type === 'Recording')
              .map((a) => String(a.Student_Gmail || '').toLowerCase()),
          );
          return {
            sessionNo,
            liveCount: uniqueLive.size,
            recordingCount: uniqueRecording.size,
          };
        });

        const occupancy = computeSessionOccupancy(students);
        const sessionsWithOccupancy = sessions.map((s) => ({
          ...s,
          occupiedSeats: occupancy[Number(s.Session_No)] || 0,
          maxSeats: MAX_SESSION_SEATS,
        }));

        return res.status(200).json({
          isMockMode,
          students: enrichedStudents,
          sessions: sessionsWithOccupancy,
          attendance,
          settings,
          seriesCatalog,
          kpis: {
            totalRegistered: students.length,
            activePaid: activeStudents.length,
            pendingCount: pendingStudents.length,
            rejectedCount: rejectedStudents.length,
            totalRevenueRM,
            pendingRevenueRM,
            sponsoredCount: sponsoredActiveStudents.length || sponsoredCount,
            visitorCount: Number(settings.Visitor_Count) || 0,
            liveAttendanceBySession,
          },
        });
      }

      return res.status(400).json({ error: 'Parameter action GET tidak sah.' });
    }

    if (req.method === 'POST') {
      const body = req.body || {};

      if (action === 'track-visit') {
        const visitorCount = await incrementVisitorCount();
        return res.status(200).json({ isMockMode, visitorCount });
      }

      if (action === 'create-session') {
        const credential = String(body.credential || '').trim();
        if (!credential) {
          return res.status(400).json({ error: 'Token log masuk Google diperlukan.' });
        }
        const verifiedUser = await verifyGoogleIdToken(credential);
        if (!verifiedUser) {
          return res.status(401).json({ error: 'Pengesahan akaun Google gagal.' });
        }
        const session = issueAppSessionToken(verifiedUser);
        return res.status(200).json(session);
      }

      if (action === 'register') {
        const {
          Full_Name,
          Form_Level,
          School_Name,
          Student_Gmail,
          Parent_Name,
          Parent_WhatsApp,
          Selected_Package,
          Unlocked_Sessions,
          Receipt_Drive_URL,
          Series_ID,
        } = body;

        if (
          !Full_Name?.trim() ||
          !School_Name?.trim() ||
          !Student_Gmail?.trim() ||
          !Parent_WhatsApp?.trim() ||
          !Selected_Package?.trim()
        ) {
          return res.status(400).json({
            error: 'Sila lengkapkan semua maklumat pelajar dan pakej yang dipilih.',
          });
        }

        const email = Student_Gmail.trim().toLowerCase();
        if (!email.includes('@')) {
          return res.status(400).json({ error: 'Format Emel Gmail Pelajar tidak sah.' });
        }

        const [existingStudents, settings] = await Promise.all([
          getStudents(),
          getSettings(),
        ]);
        const seriesCatalog = parseSeriesCatalog(settings);

        const targetSeriesId = resolveStudentSeriesId(
          {
            Series_ID,
            Selected_Package,
            Unlocked_Sessions: formatUnlockedSessions(Unlocked_Sessions),
          },
          seriesCatalog,
        );
        const targetSeries = getSeriesById(targetSeriesId, seriesCatalog);

        const normalizedForm = Form_Level === 'F3' ? 'F3' : 'F4';
        const seriesScopedSessions = parseUnlockedSessions(Unlocked_Sessions).filter((n) =>
          isSessionInSeries(targetSeriesId, n, seriesCatalog),
        );
        const formattedSessions = formatUnlockedSessions(seriesScopedSessions);
        if (!formattedSessions) {
          return res
            .status(400)
            .json({ error: `Sila pilih sekurang-kurangnya satu sesi di dalam ${targetSeries.code}.` });
        }

        if (!Receipt_Drive_URL?.trim()) {
          return res
            .status(400)
            .json({ error: 'Sila muat naik resit pembayaran DuitNow terlebih dahulu.' });
        }

        const existingInSeries = existingStudents.filter(
          (s) =>
            String(s.Student_Gmail || '').trim().toLowerCase() === email &&
            resolveStudentSeriesId(s, seriesCatalog) === targetSeriesId &&
            s.Payment_Status !== 'Rejected',
        );

        const alreadyOwnedSessions = new Set(
          existingInSeries.flatMap((s) => parseUnlockedSessions(s.Unlocked_Sessions)),
        );

        const newSessions = seriesScopedSessions.filter(
          (n) => !alreadyOwnedSessions.has(n),
        );

        if (existingInSeries.length > 0 && newSessions.length === 0) {
          const hasPendingOnly = existingInSeries.every(
            (s) => s.Payment_Status === 'Pending',
          );
          return res.status(409).json({
            error: hasPendingOnly
              ? `Pendaftaran untuk sesi yang dipilih dalam ${targetSeries.code} sedang dalam semakan Cikgu Hafreez.`
              : `Semua sesi yang dipilih (${seriesScopedSessions.join(', ')}) telah pun aktif di bawah Emel Gmail ini. Sila pilih sesi lain yang belum disertai.`,
          });
        }

        const effectiveSessions =
          existingInSeries.length > 0 ? newSessions : seriesScopedSessions;
        const effectiveFormattedSessions = formatUnlockedSessions(effectiveSessions);

        // Enforce 90-seat capacity per session (Active + Pending reserve slots)
        const occupancy = computeSessionOccupancy(existingStudents);
        const fullSessions = effectiveSessions.filter(
          (no) => (occupancy[no] || 0) >= MAX_SESSION_SEATS,
        );
        if (fullSessions.length > 0) {
          return res.status(409).json({
            error: `Maaf, slot untuk Sesi ${fullSessions.join(', ')} telah penuh. Sila pilih sesi lain yang masih dibuka.`,
          });
        }

        const totalFeeRM = calculatePackagePrice(
          Selected_Package.trim(),
          effectiveFormattedSessions,
          getSeriesSessionCount(targetSeriesId, seriesCatalog),
        );

        const notifyTelegram = async (studentRecord, isResubmission) => {
          try {
            await sendRegistrationTelegramNotification({
              studentId: studentRecord.Student_ID,
              fullName: studentRecord.Full_Name,
              formLevel: studentRecord.Form_Level,
              schoolName: studentRecord.School_Name,
              studentGmail: studentRecord.Student_Gmail,
              parentName: Parent_Name?.trim() || '',
              parentWhatsapp: studentRecord.Parent_WhatsApp,
              seriesCode: targetSeries.code,
              seriesTitle: targetSeries.title,
              selectedPackage: studentRecord.Selected_Package,
              unlockedSessions: studentRecord.Unlocked_Sessions,
              sessionCount: effectiveSessions.length,
              totalFeeRM,
              receiptUrl: studentRecord.Receipt_Drive_URL,
              isResubmission,
            });
          } catch (tgErr) {
            console.error('[Telegram] Gagal menghantar notifikasi:', tgErr);
          }
        };

        const rejectedDuplicate = existingStudents.find(
          (s) =>
            String(s.Student_Gmail || '').trim().toLowerCase() === email &&
            resolveStudentSeriesId(s, seriesCatalog) === targetSeriesId &&
            s.Payment_Status === 'Rejected',
        );

        if (rejectedDuplicate && existingInSeries.length === 0) {
          const updated = await updateStudentById(rejectedDuplicate.Student_ID, {
            Full_Name: Full_Name.trim().toUpperCase(),
            Form_Level: normalizedForm,
            School_Name: School_Name.trim().toUpperCase(),
            Parent_Name: Parent_Name?.trim() || '',
            Parent_WhatsApp: Parent_WhatsApp.trim(),
            Selected_Package: Selected_Package.trim(),
            Unlocked_Sessions: effectiveFormattedSessions,
            Payment_Status: 'Pending',
            Receipt_Drive_URL: Receipt_Drive_URL.trim(),
            Registered_At: new Date().toISOString(),
            Series_ID: targetSeriesId,
          });
          await notifyTelegram(updated, true);
          return res.status(200).json({
            isMockMode,
            student: updated,
            message: 'Pendaftaran semula berjaya dihantar untuk pengesahan.',
          });
        }

        const newStudent = {
          Student_ID: generateSequentialId(
            'AK-2026',
            existingStudents.map((s) => s.Student_ID),
          ),
          Full_Name: Full_Name.trim().toUpperCase(),
          Form_Level: normalizedForm,
          School_Name: School_Name.trim().toUpperCase(),
          Student_Gmail: email,
          Parent_Name: Parent_Name?.trim() || '',
          Parent_WhatsApp: Parent_WhatsApp.trim(),
          Selected_Package: Selected_Package.trim(),
          Unlocked_Sessions: effectiveFormattedSessions,
          Payment_Status: 'Pending',
          Receipt_Drive_URL: Receipt_Drive_URL.trim(),
          Registered_At: new Date().toISOString(),
          Series_ID: targetSeriesId,
        };

        const created = await appendStudent(newStudent);
        await notifyTelegram(created, false);
        return res.status(201).json({
          isMockMode,
          student: created,
          message: 'Pendaftaran Diterima! Pembayaran anda sedang disahkan oleh Cikgu Hafreez.',
        });
      }

      if (action === 'join-session') {
        const user = await verifyUserFromRequest(req);
        if (!user) {
          return res.status(401).json({ error: 'Sila log masuk dengan akaun Google anda.' });
        }

        const sessionNo = Number(body.sessionNo);
        if (!Number.isInteger(sessionNo) || sessionNo < 1 || sessionNo > 999) {
          return res.status(400).json({ error: 'Nombor sesi tidak sah.' });
        }

        const [students, sessions, attendance, settings] = await Promise.all([
          getStudents(),
          getSessions(),
          getAttendance(),
          getSettings(),
        ]);

        const seriesCatalog = parseSeriesCatalog(settings);
        const isAdmin = isAdminEmail(user.email, settings);
        const matchingEnrollments = students.filter(
          (s) => String(s.Student_Gmail || '').trim().toLowerCase() === user.email,
        );
        const student =
          matchingEnrollments.find(
            (s) =>
              s.Payment_Status === 'Active' &&
              isSessionInSeries(resolveStudentSeriesId(s, seriesCatalog), sessionNo, seriesCatalog) &&
              parseUnlockedSessions(s.Unlocked_Sessions).includes(sessionNo),
          ) ||
          matchingEnrollments.find(
            (s) =>
              s.Payment_Status === 'Active' &&
              isSessionInSeries(resolveStudentSeriesId(s, seriesCatalog), sessionNo, seriesCatalog),
          ) ||
          matchingEnrollments.find((s) =>
            isSessionInSeries(resolveStudentSeriesId(s, seriesCatalog), sessionNo, seriesCatalog),
          ) ||
          matchingEnrollments[0];

        const session = sessions.find((s) => Number(s.Session_No) === sessionNo);
        if (!session) {
          return res.status(404).json({ error: 'Sesi tidak dijumpai.' });
        }

        if (!isAdmin) {
          if (!student || student.Payment_Status !== 'Active') {
            return res
              .status(403)
              .json({ error: 'Akses kelas hanya untuk pelajar berstatus Aktif.' });
          }
          if (!isSessionInSeries(resolveStudentSeriesId(student, seriesCatalog), sessionNo, seriesCatalog)) {
            return res
              .status(403)
              .json({ error: 'Sesi ini bukan sebahagian daripada siri yang anda daftarkan.' });
          }
          const unlocked = parseUnlockedSessions(student.Unlocked_Sessions);
          if (!unlocked.includes(sessionNo)) {
            return res
              .status(403)
              .json({ error: `Sesi ${sessionNo} tidak termasuk dalam pakej anda.` });
          }
          if (!isEffectiveLiveOpen(session)) {
            return res
              .status(403)
              .json({ error: 'Bilik Google Meet untuk sesi ini belum dibuka oleh Cikgu Hafreez.' });
          }
        }

        if (!session.Meet_URL) {
          return res
            .status(404)
            .json({ error: 'Pautan Google Meet belum ditetapkan untuk sesi ini.' });
        }

        const record = {
          Record_ID: generateSequentialId(
            'ATT-2026',
            attendance.map((a) => a.Record_ID),
          ),
          Timestamp: new Date().toISOString(),
          Session_No: sessionNo,
          Student_Name: student?.Full_Name || user.name || user.email,
          Student_Gmail: user.email,
          Attendance_Type: 'Live',
        };

        const saved = await appendAttendance(record);
        return res.status(200).json({
          isMockMode,
          meetUrl: session.Meet_URL,
          attendanceRecord: saved,
        });
      }

      if (action === 'watch-recording') {
        const user = await verifyUserFromRequest(req);
        if (!user) {
          return res.status(401).json({ error: 'Sila log masuk dengan akaun Google anda.' });
        }

        const sessionNo = Number(body.sessionNo);
        if (!Number.isInteger(sessionNo) || sessionNo < 1 || sessionNo > 999) {
          return res.status(400).json({ error: 'Nombor sesi tidak sah.' });
        }

        const [students, sessions, attendance, settings] = await Promise.all([
          getStudents(),
          getSessions(),
          getAttendance(),
          getSettings(),
        ]);

        const seriesCatalog = parseSeriesCatalog(settings);
        const isAdmin = isAdminEmail(user.email, settings);
        const matchingEnrollments = students.filter(
          (s) => String(s.Student_Gmail || '').trim().toLowerCase() === user.email,
        );
        const student =
          matchingEnrollments.find(
            (s) =>
              s.Payment_Status === 'Active' &&
              isSessionInSeries(resolveStudentSeriesId(s, seriesCatalog), sessionNo, seriesCatalog) &&
              parseUnlockedSessions(s.Unlocked_Sessions).includes(sessionNo),
          ) ||
          matchingEnrollments.find(
            (s) =>
              s.Payment_Status === 'Active' &&
              isSessionInSeries(resolveStudentSeriesId(s, seriesCatalog), sessionNo, seriesCatalog),
          ) ||
          matchingEnrollments.find((s) =>
            isSessionInSeries(resolveStudentSeriesId(s, seriesCatalog), sessionNo, seriesCatalog),
          ) ||
          matchingEnrollments[0];
        const session = sessions.find((s) => Number(s.Session_No) === sessionNo);

        if (!session) {
          return res.status(404).json({ error: 'Sesi tidak dijumpai.' });
        }

        if (!isAdmin) {
          if (!student || student.Payment_Status !== 'Active') {
            return res
              .status(403)
              .json({ error: 'Akses rakaman hanya untuk pelajar berstatus Aktif.' });
          }
          if (!isSessionInSeries(resolveStudentSeriesId(student, seriesCatalog), sessionNo, seriesCatalog)) {
            return res
              .status(403)
              .json({ error: 'Sesi ini bukan sebahagian daripada siri yang anda daftarkan.' });
          }
          const unlocked = parseUnlockedSessions(student.Unlocked_Sessions);
          if (!unlocked.includes(sessionNo)) {
            return res
              .status(403)
              .json({ error: `Sesi ${sessionNo} tidak termasuk dalam pakej anda.` });
          }
        }

        if (!session.Recording_Drive_URL) {
          return res
            .status(404)
            .json({ error: 'Rakaman ulangan untuk sesi ini belum dimuat naik lagi.' });
        }

        const record = {
          Record_ID: generateSequentialId(
            'ATT-2026',
            attendance.map((a) => a.Record_ID),
          ),
          Timestamp: new Date().toISOString(),
          Session_No: sessionNo,
          Student_Name: student?.Full_Name || user.name || user.email,
          Student_Gmail: user.email,
          Attendance_Type: 'Recording',
        };

        const saved = await appendAttendance(record);
        return res.status(200).json({
          isMockMode,
          recordingUrl: session.Recording_Drive_URL,
          attendanceRecord: saved,
        });
      }

      if (action === 'admin-update-student') {
        const user = await verifyUserFromRequest(req);
        if (!user) return res.status(401).json({ error: 'Log masuk diperlukan.' });
        const settings = await getSettings();
        if (!isAdminEmail(user.email, settings)) {
          return res.status(403).json({ error: 'Akses ditolak.' });
        }

        const {
          studentId,
          Payment_Status,
          Unlocked_Sessions,
          Full_Name,
          Form_Level,
          School_Name,
          Student_Gmail,
          Parent_Name,
          Parent_WhatsApp,
          Selected_Package,
          NotaKimia_VIP,
          Is_Sponsored,
        } = body;
        if (!studentId) {
          return res.status(400).json({ error: 'studentId diperlukan.' });
        }

        const patch = {};
        if (Full_Name !== undefined && String(Full_Name).trim()) {
          patch.Full_Name = String(Full_Name).trim().toUpperCase();
        }
        if (Form_Level !== undefined && ['F3', 'F4'].includes(String(Form_Level))) {
          patch.Form_Level = String(Form_Level);
        }
        if (School_Name !== undefined && String(School_Name).trim()) {
          patch.School_Name = String(School_Name).trim().toUpperCase();
        }
        if (Student_Gmail !== undefined) {
          const cleanEmail = String(Student_Gmail).trim().toLowerCase();
          if (!cleanEmail.includes('@')) {
            return res.status(400).json({ error: 'Format Emel Gmail Pelajar tidak sah.' });
          }
          patch.Student_Gmail = cleanEmail;
        }
        if (Parent_Name !== undefined) {
          patch.Parent_Name = String(Parent_Name).trim();
        }
        if (Parent_WhatsApp !== undefined && String(Parent_WhatsApp).trim()) {
          patch.Parent_WhatsApp = String(Parent_WhatsApp).trim();
        }
        if (Selected_Package !== undefined && String(Selected_Package).trim()) {
          patch.Selected_Package = String(Selected_Package).trim();
        }
        if (NotaKimia_VIP !== undefined) {
          const normVip = String(NotaKimia_VIP).trim().toUpperCase();
          patch.NotaKimia_VIP = ['TRUE', 'FALSE'].includes(normVip) ? normVip : '';
        }
        if (Is_Sponsored !== undefined) {
          const normSponsored = String(Is_Sponsored).trim().toUpperCase();
          patch.Is_Sponsored = normSponsored === 'TRUE' ? 'TRUE' : '';
        }
        if (Payment_Status && ['Pending', 'Active', 'Rejected'].includes(Payment_Status)) {
          patch.Payment_Status = Payment_Status;
        }
        if (Unlocked_Sessions !== undefined) {
          const seriesCatalog = parseSeriesCatalog(settings);
          const allStudents = await getStudents();
          const targetStudent = allStudents.find((s) => s.Student_ID === studentId);
          if (targetStudent) {
            const targetSeriesId = resolveStudentSeriesId(targetStudent, seriesCatalog);
            const scoped = parseUnlockedSessions(Unlocked_Sessions).filter((n) =>
              isSessionInSeries(targetSeriesId, n, seriesCatalog),
            );
            patch.Unlocked_Sessions = formatUnlockedSessions(scoped);
          } else {
            patch.Unlocked_Sessions = formatUnlockedSessions(Unlocked_Sessions);
          }
        }

        const updated = await updateStudentById(studentId, patch);
        if (!updated) {
          return res.status(404).json({ error: 'Rekod pelajar tidak dijumpai.' });
        }
        return res.status(200).json({ isMockMode, student: updated });
      }

      if (action === 'admin-delete-student') {
        const user = await verifyUserFromRequest(req);
        if (!user) return res.status(401).json({ error: 'Log masuk diperlukan.' });
        const settings = await getSettings();
        if (!isAdminEmail(user.email, settings)) {
          return res.status(403).json({ error: 'Akses ditolak.' });
        }

        const { studentId } = body;
        if (!studentId) {
          return res.status(400).json({ error: 'studentId diperlukan.' });
        }

        const deleted = await deleteStudentById(studentId);
        if (!deleted) {
          return res.status(404).json({ error: 'Rekod pelajar tidak dijumpai.' });
        }
        return res.status(200).json({ isMockMode, deletedStudentId: studentId });
      }

      if (action === 'admin-update-session') {
        const user = await verifyUserFromRequest(req);
        if (!user) return res.status(401).json({ error: 'Log masuk diperlukan.' });
        const settings = await getSettings();
        if (!isAdminEmail(user.email, settings)) {
          return res.status(403).json({ error: 'Akses ditolak.' });
        }

        const { sessionNo, ...fields } = body;
        if (!sessionNo) {
          return res.status(400).json({ error: 'sessionNo diperlukan.' });
        }

        const allowedKeys = [
          'Chapter',
          'Topic_Title',
          'Date',
          'Time_Slot',
          'Meet_URL',
          'Worksheet_PDF_URL',
          'Answer_PDF_URL',
          'Recording_Drive_URL',
          'NotaKimia_URL',
          'SimulasiKimia_URL',
          'Is_Live_Open',
        ];
        const patch = {};
        for (const k of allowedKeys) {
          if (fields[k] !== undefined) {
            patch[k] = fields[k];
          }
        }

        const updated = await updateSessionByNo(sessionNo, patch);
        if (!updated) {
          return res.status(404).json({ error: 'Sesi tidak dijumpai.' });
        }
        return res.status(200).json({ isMockMode, session: updated });
      }

      if (action === 'admin-update-settings') {
        const user = await verifyUserFromRequest(req);
        if (!user) return res.status(401).json({ error: 'Log masuk diperlukan.' });
        const settings = await getSettings();
        if (!isAdminEmail(user.email, settings)) {
          return res.status(403).json({ error: 'Akses ditolak.' });
        }

        const patch = {};
        if (body.Admin_Emails !== undefined) patch.Admin_Emails = String(body.Admin_Emails);
        if (body.DuitNow_QR_Image_URL !== undefined)
          patch.DuitNow_QR_Image_URL = String(body.DuitNow_QR_Image_URL);
        if (body.Announcement_Banner !== undefined)
          patch.Announcement_Banner = String(body.Announcement_Banner);
        if (body.WhatsApp_Group_URL !== undefined)
          patch.WhatsApp_Group_URL = String(body.WhatsApp_Group_URL).trim();
        if (body.Contact_WhatsApp !== undefined)
          patch.Contact_WhatsApp = String(body.Contact_WhatsApp).trim();

        const updated = await updateSettings(patch);
        return res.status(200).json({ isMockMode, settings: updated });
      }

      if (action === 'admin-save-series') {
        const user = await verifyUserFromRequest(req);
        if (!user) return res.status(401).json({ error: 'Log masuk diperlukan.' });
        const settings = await getSettings();
        if (!isAdminEmail(user.email, settings)) {
          return res.status(403).json({ error: 'Akses ditolak.' });
        }

        const { series } = body;
        if (!series || !series.code?.trim() || !series.title?.trim()) {
          return res.status(400).json({ error: 'Kod Siri dan Tajuk Siri diperlukan.' });
        }

        const catalog = parseSeriesCatalog(settings);
        const existingIdx = series.id ? catalog.findIndex((s) => s.id === series.id) : -1;
        const desiredCount = Math.max(1, Math.min(20, Number(series.sessionCount) || 1));

        let nextSeries;
        if (existingIdx >= 0) {
          const existing = catalog[existingIdx];
          let sessionNos = Array.isArray(series.sessionNos) && series.sessionNos.length > 0
            ? series.sessionNos.map(Number).filter((n) => Number.isInteger(n) && n >= 1)
            : existing.sessionNos;
          nextSeries = {
            ...existing,
            code: String(series.code).trim().toUpperCase(),
            title: String(series.title).trim(),
            shortTitle: String(series.shortTitle || series.title).trim(),
            subtitle: String(series.subtitle || '').trim(),
            targetAudience: String(series.targetAudience || 'Pelajar Kimia KSSM').trim(),
            basePricePerClassRM: Number(series.basePricePerClassRM) || 15,
            status: series.status === 'open' ? 'open' : 'coming_soon',
            timeSlot: String(series.timeSlot || '8:30 PM – 10:00 PM').trim(),
            certificateSubtitle: String(series.certificateSubtitle || series.subtitle || '').trim(),
            sessionNos,
            sessionCount: sessionNos.length || desiredCount,
          };
          catalog[existingIdx] = nextSeries;
        } else {
          const slug = String(series.code)
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '');
          const newId = `${slug || 'siri'}-${Date.now().toString(36)}`;
          const allUsedNos = catalog.flatMap((s) => s.sessionNos || []);
          const maxNo = allUsedNos.length > 0 ? Math.max(...allUsedNos) : 0;
          const startBlock = Math.max(101, Math.ceil((maxNo + 1) / 100) * 100 + 1);
          const sessionNos = Array.from({ length: desiredCount }, (_, idx) => startBlock + idx);

          nextSeries = {
            id: newId,
            code: String(series.code).trim().toUpperCase(),
            title: String(series.title).trim(),
            shortTitle: String(series.shortTitle || series.title).trim(),
            subtitle: String(series.subtitle || '').trim(),
            targetAudience: String(series.targetAudience || 'Pelajar Kimia KSSM').trim(),
            basePricePerClassRM: Number(series.basePricePerClassRM) || 15,
            status: series.status === 'open' ? 'open' : 'coming_soon',
            sessionCount: desiredCount,
            sessionNos,
            timeSlot: String(series.timeSlot || '8:30 PM – 10:00 PM').trim(),
            certificateSubtitle: String(series.certificateSubtitle || series.subtitle || '').trim(),
          };
          catalog.push(nextSeries);
        }

        await updateSettings({ Series_Catalog_JSON: JSON.stringify(catalog) });
        return res.status(200).json({ isMockMode, series: nextSeries, seriesCatalog: catalog });
      }

      if (action === 'admin-delete-series') {
        const user = await verifyUserFromRequest(req);
        if (!user) return res.status(401).json({ error: 'Log masuk diperlukan.' });
        const settings = await getSettings();
        if (!isAdminEmail(user.email, settings)) {
          return res.status(403).json({ error: 'Akses ditolak.' });
        }

        const { seriesId, deleteSessions = false } = body;
        if (!seriesId) {
          return res.status(400).json({ error: 'seriesId diperlukan.' });
        }

        const catalog = parseSeriesCatalog(settings);
        const target = catalog.find((s) => s.id === seriesId);
        if (!target) {
          return res.status(404).json({ error: 'Siri tidak dijumpai.' });
        }
        if (catalog.length <= 1) {
          return res.status(400).json({ error: 'Sekurang-kurangnya satu siri mesti dikekalkan.' });
        }

        const nextCatalog = catalog.filter((s) => s.id !== seriesId);
        if (deleteSessions && Array.isArray(target.sessionNos)) {
          for (const no of target.sessionNos) {
            await deleteSessionByNo(no);
          }
        }
        await updateSettings({ Series_Catalog_JSON: JSON.stringify(nextCatalog) });
        return res.status(200).json({ isMockMode, seriesCatalog: nextCatalog });
      }

      if (action === 'admin-sync-telegram') {
        const user = await verifyUserFromRequest(req);
        if (!user) return res.status(401).json({ error: 'Log masuk diperlukan.' });
        const settings = await getSettings();
        if (!isAdminEmail(user.email, settings)) {
          return res.status(403).json({ error: 'Akses ditolak.' });
        }

        if (!process.env.TELEGRAM_BOT_TOKEN?.trim() || !process.env.TELEGRAM_CHAT_ID?.trim()) {
          return res.status(400).json({
            error:
              'Bot Telegram belum dikonfigurasi. Sila isi TELEGRAM_BOT_TOKEN dan TELEGRAM_CHAT_ID dalam Vercel terlebih dahulu.',
          });
        }

        const students = await getStudents();
        const seriesCatalog = parseSeriesCatalog(settings);
        let sentCount = 0;

        for (const s of students) {
          const sSeriesId = resolveStudentSeriesId(s, seriesCatalog);
          const sSeries = getSeriesById(sSeriesId, seriesCatalog);
          const unlockedList = parseUnlockedSessions(s.Unlocked_Sessions);
          const feeRM = calculatePackagePrice(
            s.Selected_Package,
            s.Unlocked_Sessions,
            getSeriesSessionCount(sSeriesId, seriesCatalog),
          );
          await sendRegistrationTelegramNotification({
            studentId: s.Student_ID,
            fullName: s.Full_Name,
            formLevel: s.Form_Level,
            schoolName: s.School_Name,
            studentGmail: s.Student_Gmail,
            parentName: s.Parent_Name || '',
            parentWhatsapp: s.Parent_WhatsApp,
            seriesCode: sSeries.code,
            seriesTitle: sSeries.title,
            selectedPackage: `${s.Selected_Package} [${s.Payment_Status}]`,
            unlockedSessions: s.Unlocked_Sessions,
            sessionCount: unlockedList.length,
            totalFeeRM: feeRM,
            receiptUrl: s.Receipt_Drive_URL,
            isResubmission: false,
          });
          sentCount += 1;
        }

        return res.status(200).json({ isMockMode, sentCount });
      }

      if (action === 'admin-create-session') {
        const user = await verifyUserFromRequest(req);
        if (!user) return res.status(401).json({ error: 'Log masuk diperlukan.' });
        const settings = await getSettings();
        if (!isAdminEmail(user.email, settings)) {
          return res.status(403).json({ error: 'Akses ditolak.' });
        }

        const { seriesId, Chapter, Topic_Title, Date: sessionDate, Time_Slot, Meet_URL } = body;
        if (!seriesId || !Chapter?.trim() || !Topic_Title?.trim()) {
          return res.status(400).json({ error: 'Siri, Bab dan Tajuk Topik sesi diperlukan.' });
        }

        const catalog = parseSeriesCatalog(settings);
        const targetIdx = catalog.findIndex((s) => s.id === seriesId);
        if (targetIdx === -1) {
          return res.status(404).json({ error: 'Siri sasaran tidak dijumpai.' });
        }

        const existingSessions = await getSessions();
        const existingSessionNos = new Set(existingSessions.map((s) => Number(s.Session_No)));
        const targetSeries = catalog[targetIdx];

        // Pick first unused Session_No in targetSeries.sessionNos, or allocate next consecutive number
        let nextNo = (targetSeries.sessionNos || []).find((n) => !existingSessionNos.has(n));
        if (!nextNo) {
          const seriesMax =
            targetSeries.sessionNos && targetSeries.sessionNos.length > 0
              ? Math.max(...targetSeries.sessionNos)
              : Math.max(0, ...Array.from(existingSessionNos));
          nextNo = seriesMax + 1;
          while (existingSessionNos.has(nextNo)) {
            nextNo += 1;
          }
        }

        const created = await appendSession({
          Session_No: nextNo,
          Chapter: Chapter.trim(),
          Topic_Title: Topic_Title.trim(),
          Date: String(sessionDate || 'Akan Diumumkan').trim(),
          Time_Slot: String(Time_Slot || targetSeries.timeSlot || '8:30 PM – 10:00 PM').trim(),
          Meet_URL: String(Meet_URL || '').trim(),
          Is_Live_Open: false,
        });

        const updatedNos = Array.from(
          new Set([...(targetSeries.sessionNos || []), nextNo]),
        ).sort((a, b) => a - b);
        catalog[targetIdx] = {
          ...targetSeries,
          sessionNos: updatedNos,
          sessionCount: updatedNos.length,
        };
        await updateSettings({ Series_Catalog_JSON: JSON.stringify(catalog) });

        return res.status(201).json({
          isMockMode,
          session: created,
          seriesCatalog: catalog,
        });
      }

      if (action === 'admin-delete-session') {
        const user = await verifyUserFromRequest(req);
        if (!user) return res.status(401).json({ error: 'Log masuk diperlukan.' });
        const settings = await getSettings();
        if (!isAdminEmail(user.email, settings)) {
          return res.status(403).json({ error: 'Akses ditolak.' });
        }

        const sessionNo = Number(body.sessionNo);
        if (!Number.isInteger(sessionNo) || sessionNo < 1) {
          return res.status(400).json({ error: 'Nombor sesi tidak sah.' });
        }

        await deleteSessionByNo(sessionNo);

        const catalog = parseSeriesCatalog(settings);
        let changed = false;
        const nextCatalog = catalog.map((s) => {
          if (Array.isArray(s.sessionNos) && s.sessionNos.includes(sessionNo)) {
            changed = true;
            const remainingNos = s.sessionNos.filter((n) => n !== sessionNo);
            return {
              ...s,
              sessionNos: remainingNos,
              sessionCount: remainingNos.length,
            };
          }
          return s;
        });

        if (changed) {
          await updateSettings({ Series_Catalog_JSON: JSON.stringify(nextCatalog) });
        }

        return res.status(200).json({ isMockMode, seriesCatalog: nextCatalog });
      }

      if (action === 'admin-sync-telegram') {
        const user = await verifyUserFromRequest(req);
        if (!user) return res.status(401).json({ error: 'Log masuk diperlukan.' });
        const settings = await getSettings();
        if (!isAdminEmail(user.email, settings)) {
          return res.status(403).json({ error: 'Akses ditolak.' });
        }

        if (!process.env.TELEGRAM_BOT_TOKEN?.trim() || !process.env.TELEGRAM_CHAT_ID?.trim()) {
          return res.status(400).json({
            error:
              'Bot Telegram belum dikonfigurasi. Sila isi TELEGRAM_BOT_TOKEN dan TELEGRAM_CHAT_ID dalam Vercel terlebih dahulu.',
          });
        }

        const students = await getStudents();
        const seriesCatalog = parseSeriesCatalog(settings);
        let sentCount = 0;

        for (const s of students) {
          const sSeriesId = resolveStudentSeriesId(s, seriesCatalog);
          const sSeries = getSeriesById(sSeriesId, seriesCatalog);
          const unlockedList = parseUnlockedSessions(s.Unlocked_Sessions);
          const feeRM = calculatePackagePrice(
            s.Selected_Package,
            s.Unlocked_Sessions,
            getSeriesSessionCount(sSeriesId, seriesCatalog),
          );
          await sendRegistrationTelegramNotification({
            studentId: s.Student_ID,
            fullName: s.Full_Name,
            formLevel: s.Form_Level,
            schoolName: s.School_Name,
            studentGmail: s.Student_Gmail,
            parentName: s.Parent_Name || '',
            parentWhatsapp: s.Parent_WhatsApp,
            seriesCode: sSeries.code,
            seriesTitle: sSeries.title,
            selectedPackage: `${s.Selected_Package} [${s.Payment_Status}]`,
            unlockedSessions: s.Unlocked_Sessions,
            sessionCount: unlockedList.length,
            totalFeeRM: feeRM,
            receiptUrl: s.Receipt_Drive_URL,
            isResubmission: false,
          });
          sentCount += 1;
        }

        return res.status(200).json({ isMockMode, sentCount });
      }

      return res.status(400).json({ error: 'Parameter action POST tidak sah.' });
    }

    return res.status(405).json({ error: 'Kaedah HTTP tidak dibenarkan.' });
  } catch (err) {
    console.error('[api/sheets] Error:', err);
    const statusCode =
      typeof err === 'object' && err !== null && 'statusCode' in err
        ? Number(err.statusCode) || 500
        : 500;
    return res.status(statusCode).json({
      error: err instanceof Error ? err.message : 'Ralat pelayan dalaman.',
    });
  }
}
