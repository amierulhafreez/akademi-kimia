import {
  isGoogleSheetsConfigured,
  getStudents,
  appendStudent,
  updateStudentById,
  getSessions,
  updateSessionByNo,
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
  getSeriesById,
  getSeriesSessionCount,
  isSessionInSeries,
  resolveStudentSeriesId,
} from './_lib/seriesCatalog.js';
import {
  verifyUserFromRequest,
  verifyGoogleIdToken,
  issueAppSessionToken,
  isAdminEmail,
} from './_lib/auth.js';

function sanitizePublicSession(session) {
  // NEVER expose Meet_URL, Worksheet_PDF_URL, Answer_PDF_URL, or Recording_Drive_URL publicly
  return {
    Session_No: Number(session.Session_No),
    Chapter: session.Chapter,
    Topic_Title: session.Topic_Title,
    Date: session.Date,
    Time_Slot: session.Time_Slot,
    NotaKimia_URL: session.NotaKimia_URL,
    SimulasiKimia_URL: session.SimulasiKimia_URL,
    Is_Live_Open: Boolean(session.Is_Live_Open),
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
  const isMockMode = !isGoogleSheetsConfigured();
  const action = req.query?.action || req.body?.action || '';

  try {
    if (req.method === 'GET') {
      if (action === 'public') {
        const [sessions, settings] = await Promise.all([getSessions(), getSettings()]);
        return res.status(200).json({
          isMockMode,
          visitorCount: Number(settings.Visitor_Count) || 0,
          settings: {
            DuitNow_QR_Image_URL: settings.DuitNow_QR_Image_URL || '',
            Announcement_Banner: settings.Announcement_Banner || '',
          },
          sessions: sessions.map(sanitizePublicSession),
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

        const isAdmin = isAdminEmail(user.email, settings);
        const enrollments = students
          .filter((s) => String(s.Student_Gmail || '').trim().toLowerCase() === user.email)
          .map((s) => ({
            ...s,
            Series_ID: resolveStudentSeriesId(s),
          }));

        const requestedSeriesId = String(req.query.seriesId || '').trim();
        const student =
          (requestedSeriesId
            ? enrollments.find((s) => s.Series_ID === requestedSeriesId)
            : null) ||
          enrollments.find((s) => s.Payment_Status === 'Active') ||
          enrollments[0] ||
          null;

        const activeSeriesId = student ? student.Series_ID : '';

        const unlockedSet = new Set(
          student && student.Payment_Status === 'Active'
            ? parseUnlockedSessions(student.Unlocked_Sessions).filter((n) =>
                isSessionInStudentSeries(student, n),
              )
            : [],
        );

        const visibleSessions = student
          ? sessions.filter((s) => isSessionInStudentSeries(student, Number(s.Session_No)))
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
          settings: {
            DuitNow_QR_Image_URL: settings.DuitNow_QR_Image_URL || '',
            Announcement_Banner: settings.Announcement_Banner || '',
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

        const enrichedStudents = students.map((s) => ({
          ...s,
          Series_ID: resolveStudentSeriesId(s),
        }));

        const activeStudents = enrichedStudents.filter((s) => s.Payment_Status === 'Active');
        const pendingStudents = enrichedStudents.filter((s) => s.Payment_Status === 'Pending');
        const rejectedStudents = enrichedStudents.filter((s) => s.Payment_Status === 'Rejected');

        const totalRevenueRM =
          Math.round(
            activeStudents.reduce(
              (sum, s) =>
                sum +
                calculatePackagePrice(
                  s.Selected_Package,
                  s.Unlocked_Sessions,
                  getSeriesSessionCount(s.Series_ID),
                ),
              0,
            ) * 100,
          ) / 100;
        const pendingRevenueRM =
          Math.round(
            pendingStudents.reduce(
              (sum, s) =>
                sum +
                calculatePackagePrice(
                  s.Selected_Package,
                  s.Unlocked_Sessions,
                  getSeriesSessionCount(s.Series_ID),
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

        return res.status(200).json({
          isMockMode,
          students: enrichedStudents,
          sessions,
          attendance,
          settings,
          kpis: {
            totalRegistered: students.length,
            activePaid: activeStudents.length,
            pendingCount: pendingStudents.length,
            rejectedCount: rejectedStudents.length,
            totalRevenueRM,
            pendingRevenueRM,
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

        const targetSeriesId = resolveStudentSeriesId({
          Series_ID,
          Selected_Package,
          Unlocked_Sessions: formatUnlockedSessions(Unlocked_Sessions),
        });
        const targetSeries = getSeriesById(targetSeriesId);

        const normalizedForm = Form_Level === 'F3' ? 'F3' : 'F4';
        const seriesScopedSessions = parseUnlockedSessions(Unlocked_Sessions).filter((n) =>
          isSessionInSeries(targetSeriesId, n),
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

        const existingStudents = await getStudents();
        const duplicate = existingStudents.find(
          (s) =>
            String(s.Student_Gmail || '').trim().toLowerCase() === email &&
            resolveStudentSeriesId(s) === targetSeriesId,
        );

        if (duplicate && duplicate.Payment_Status !== 'Rejected') {
          return res.status(409).json({
            error:
              duplicate.Payment_Status === 'Active'
                ? `Emel Gmail ini telah berdaftar dan aktif untuk ${targetSeries.code}. Sila terus log masuk ke Portal Pelajar.`
                : `Pendaftaran untuk ${targetSeries.code} dengan Emel Gmail ini sedang dalam semakan Cikgu Hafreez.`,
          });
        }

        if (duplicate && duplicate.Payment_Status === 'Rejected') {
          const updated = await updateStudentById(duplicate.Student_ID, {
            Full_Name: Full_Name.trim(),
            Form_Level: normalizedForm,
            School_Name: School_Name.trim(),
            Parent_WhatsApp: Parent_WhatsApp.trim(),
            Selected_Package: Selected_Package.trim(),
            Unlocked_Sessions: formattedSessions,
            Payment_Status: 'Pending',
            Receipt_Drive_URL: Receipt_Drive_URL.trim(),
            Registered_At: new Date().toISOString(),
            Series_ID: targetSeriesId,
          });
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
          Full_Name: Full_Name.trim(),
          Form_Level: normalizedForm,
          School_Name: School_Name.trim(),
          Student_Gmail: email,
          Parent_WhatsApp: Parent_WhatsApp.trim(),
          Selected_Package: Selected_Package.trim(),
          Unlocked_Sessions: formattedSessions,
          Payment_Status: 'Pending',
          Receipt_Drive_URL: Receipt_Drive_URL.trim(),
          Registered_At: new Date().toISOString(),
          Series_ID: targetSeriesId,
        };

        const created = await appendStudent(newStudent);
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

        const isAdmin = isAdminEmail(user.email, settings);
        const matchingEnrollments = students.filter(
          (s) => String(s.Student_Gmail || '').trim().toLowerCase() === user.email,
        );
        const student =
          matchingEnrollments.find((s) => isSessionInStudentSeries(s, sessionNo)) ||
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
          if (!isSessionInStudentSeries(student, sessionNo)) {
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
          if (!session.Is_Live_Open) {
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

        const isAdmin = isAdminEmail(user.email, settings);
        const matchingEnrollments = students.filter(
          (s) => String(s.Student_Gmail || '').trim().toLowerCase() === user.email,
        );
        const student =
          matchingEnrollments.find((s) => isSessionInStudentSeries(s, sessionNo)) ||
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
          if (!isSessionInStudentSeries(student, sessionNo)) {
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

        const { studentId, Payment_Status, Unlocked_Sessions } = body;
        if (!studentId) {
          return res.status(400).json({ error: 'studentId diperlukan.' });
        }

        const patch = {};
        if (Payment_Status && ['Pending', 'Active', 'Rejected'].includes(Payment_Status)) {
          patch.Payment_Status = Payment_Status;
        }
        if (Unlocked_Sessions !== undefined) {
          const allStudents = await getStudents();
          const targetStudent = allStudents.find((s) => s.Student_ID === studentId);
          if (targetStudent) {
            const targetSeriesId = resolveStudentSeriesId(targetStudent);
            const scoped = parseUnlockedSessions(Unlocked_Sessions).filter((n) =>
              isSessionInSeries(targetSeriesId, n),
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

        const updated = await updateSettings(patch);
        return res.status(200).json({ isMockMode, settings: updated });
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
