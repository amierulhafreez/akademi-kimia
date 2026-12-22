import { google } from 'googleapis';
import { Readable } from 'node:stream';
import {
  mockDb,
  parseUnlockedSessions,
  formatUnlockedSessions,
} from './mockStore.js';

export const SHEET_HEADERS = {
  Students: [
    'Student_ID',
    'Full_Name',
    'Form_Level',
    'School_Name',
    'Student_Gmail',
    'Parent_WhatsApp',
    'Selected_Package',
    'Unlocked_Sessions',
    'Payment_Status',
    'Receipt_Drive_URL',
    'Registered_At',
    'Series_ID',
    'Parent_Name',
    'NotaKimia_VIP',
    'Is_Sponsored',
  ],
  Sessions: [
    'Session_No',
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
  ],
  Attendance: [
    'Record_ID',
    'Timestamp',
    'Session_No',
    'Student_Name',
    'Student_Gmail',
    'Attendance_Type',
  ],
  Settings: [
    'Admin_Emails',
    'DuitNow_QR_Image_URL',
    'Announcement_Banner',
    'Visitor_Count',
    'Series_Catalog_JSON',
    'WhatsApp_Group_URL',
    'Contact_WhatsApp',
  ],
};

function getNormalizedPrivateKey() {
  const raw = process.env.GOOGLE_PRIVATE_KEY || '';
  return raw.replace(/\\n/g, '\n').trim();
}

export function isGoogleSheetsConfigured() {
  return Boolean(
    process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL &&
      getNormalizedPrivateKey() &&
      process.env.GOOGLE_SHEET_ID,
  );
}

function isDriveOAuthConfigured() {
  const clientId = process.env.GOOGLE_CLIENT_ID || process.env.VITE_GOOGLE_CLIENT_ID;
  return Boolean(
    clientId &&
      process.env.GOOGLE_CLIENT_SECRET &&
      process.env.GOOGLE_DRIVE_REFRESH_TOKEN,
  );
}

export function isGoogleDriveConfigured() {
  return Boolean(
    process.env.GOOGLE_DRIVE_FOLDER_ID &&
      (isDriveOAuthConfigured() ||
        (process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL && getNormalizedPrivateKey())),
  );
}

function createAuthClient(scopes) {
  return new google.auth.JWT({
    email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    key: getNormalizedPrivateKey(),
    scopes,
  });
}

function getSheetsApi() {
  const auth = createAuthClient(['https://www.googleapis.com/auth/spreadsheets']);
  return google.sheets({ version: 'v4', auth });
}

function getDriveAuthClient() {
  if (isDriveOAuthConfigured()) {
    const clientId = process.env.GOOGLE_CLIENT_ID || process.env.VITE_GOOGLE_CLIENT_ID;
    const oauth2Client = new google.auth.OAuth2(
      clientId,
      process.env.GOOGLE_CLIENT_SECRET,
    );
    oauth2Client.setCredentials({
      refresh_token: process.env.GOOGLE_DRIVE_REFRESH_TOKEN,
    });
    return oauth2Client;
  }

  return createAuthClient(['https://www.googleapis.com/auth/drive.file']);
}

function getDriveApi() {
  return google.drive({ version: 'v3', auth: getDriveAuthClient() });
}

function rowsToObjects(rows, headers) {
  if (!rows || rows.length === 0) return [];
  const firstRow = rows[0] || [];
  const hasHeader =
    firstRow[0] === headers[0] ||
    headers.every((h, idx) => (firstRow[idx] || '').trim() === h);

  const headerRow = hasHeader ? firstRow : headers;
  const dataRows = hasHeader ? rows.slice(1) : rows;

  return dataRows
    .filter((row) => row.some((cell) => String(cell ?? '').trim() !== ''))
    .map((row) => {
      const obj = {};
      headers.forEach((key, idx) => {
        const headerIdx = headerRow.indexOf(key);
        const targetIdx = headerIdx >= 0 ? headerIdx : idx;
        obj[key] = row[targetIdx] ?? '';
      });
      return obj;
    });
}

function objectToRow(obj, headers) {
  return headers.map((key) => {
    const val = obj[key];
    if (typeof val === 'boolean') return val ? 'TRUE' : 'FALSE';
    return val ?? '';
  });
}

function parseBool(val) {
  if (typeof val === 'boolean') return val;
  const s = String(val ?? '')
    .trim()
    .toLowerCase();
  return s === 'true' || s === '1' || s === 'yes' || s === 'ya';
}

// Short-TTL in-memory cache + in-flight deduplication to stay well under Google Sheets' 60 read/min quota
const CACHE_TTL_MS = 20_000;
const sheetCache = new Map();
const inFlightReads = new Map();

function invalidateCache(key) {
  sheetCache.delete(key);
}

async function cachedRead(key, fetcher, ttlMs = CACHE_TTL_MS) {
  const cached = sheetCache.get(key);
  const now = Date.now();
  if (cached && now - cached.ts < ttlMs) {
    return structuredClone(cached.data);
  }
  if (inFlightReads.has(key)) {
    const shared = await inFlightReads.get(key);
    return structuredClone(shared);
  }
  const promise = (async () => {
    try {
      const data = await fetcher();
      sheetCache.set(key, { data, ts: Date.now() });
      return data;
    } catch (err) {
      if (cached) {
        console.warn(`[googleClient] Returning stale cache for "${key}" after error:`, err?.message);
        return cached.data;
      }
      throw err;
    } finally {
      inFlightReads.delete(key);
    }
  })();
  inFlightReads.set(key, promise);
  const result = await promise;
  return structuredClone(result);
}

function normalizeMalaysiaPhone(raw) {
  const digits = String(raw ?? '').replace(/\D/g, '');
  if (!digits) return String(raw ?? '').trim();
  if (digits.startsWith('60') && digits.length >= 10) return `0${digits.slice(2)}`;
  if (digits.startsWith('0')) return digits;
  return `0${digits}`;
}

function formatPhoneForSheet(raw) {
  const normalized = normalizeMalaysiaPhone(raw);
  return normalized ? `'${normalized}` : '';
}

export async function getStudents() {
  if (!isGoogleSheetsConfigured()) {
    return structuredClone(mockDb.students).map((s) => ({
      ...s,
      Parent_WhatsApp: normalizeMalaysiaPhone(s.Parent_WhatsApp),
    }));
  }
  return cachedRead('students', async () => {
    const sheets = getSheetsApi();
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId: process.env.GOOGLE_SHEET_ID,
      range: 'Students!A1:O',
    });
    return rowsToObjects(res.data.values || [], SHEET_HEADERS.Students).map((s) => ({
      ...s,
      Parent_WhatsApp: normalizeMalaysiaPhone(s.Parent_WhatsApp),
    }));
  });
}

export async function appendStudent(student) {
  const cleanStudent = {
    ...student,
    Parent_WhatsApp: normalizeMalaysiaPhone(student.Parent_WhatsApp),
    Unlocked_Sessions: formatUnlockedSessions(student.Unlocked_Sessions),
  };

  if (!isGoogleSheetsConfigured()) {
    mockDb.students.push(cleanStudent);
    return structuredClone(cleanStudent);
  }

  const sheets = getSheetsApi();
  const sheetStudent = {
    ...cleanStudent,
    Parent_WhatsApp: formatPhoneForSheet(cleanStudent.Parent_WhatsApp),
  };
  await sheets.spreadsheets.values.append({
    spreadsheetId: process.env.GOOGLE_SHEET_ID,
    range: 'Students!A:O',
    valueInputOption: 'USER_ENTERED',
    requestBody: {
      values: [objectToRow(sheetStudent, SHEET_HEADERS.Students)],
    },
  });
  invalidateCache('students');
  return cleanStudent;
}

export async function updateStudentById(studentId, patch) {
  if (!isGoogleSheetsConfigured()) {
    const idx = mockDb.students.findIndex((s) => s.Student_ID === studentId);
    if (idx === -1) return null;
    const updated = {
      ...mockDb.students[idx],
      ...patch,
    };
    if (patch.Unlocked_Sessions !== undefined) {
      updated.Unlocked_Sessions = formatUnlockedSessions(patch.Unlocked_Sessions);
    }
    mockDb.students[idx] = updated;
    return structuredClone(updated);
  }

  const sheets = getSheetsApi();
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: process.env.GOOGLE_SHEET_ID,
    range: 'Students!A1:O',
  });
  const rows = res.data.values || [];
  const rowIndex = rows.findIndex((r, i) => i > 0 && r[0] === studentId);
  if (rowIndex === -1) return null;

  const existing = rowsToObjects([rows[0], rows[rowIndex]], SHEET_HEADERS.Students)[0];
  const updated = {
    ...existing,
    ...patch,
  };
  if (patch.Unlocked_Sessions !== undefined) {
    updated.Unlocked_Sessions = formatUnlockedSessions(patch.Unlocked_Sessions);
  }
  if (patch.Parent_WhatsApp !== undefined) {
    updated.Parent_WhatsApp = normalizeMalaysiaPhone(patch.Parent_WhatsApp);
  }

  const sheetRowNumber = rowIndex + 1;
  const sheetUpdated = {
    ...updated,
    Parent_WhatsApp: formatPhoneForSheet(updated.Parent_WhatsApp),
  };
  await sheets.spreadsheets.values.update({
    spreadsheetId: process.env.GOOGLE_SHEET_ID,
    range: `Students!A${sheetRowNumber}:O${sheetRowNumber}`,
    valueInputOption: 'USER_ENTERED',
    requestBody: {
      values: [objectToRow(sheetUpdated, SHEET_HEADERS.Students)],
    },
  });
  invalidateCache('students');
  return updated;
}

export async function deleteStudentById(studentId) {
  if (!isGoogleSheetsConfigured()) {
    const idx = mockDb.students.findIndex((s) => s.Student_ID === studentId);
    if (idx === -1) return false;
    mockDb.students.splice(idx, 1);
    return true;
  }

  const sheets = getSheetsApi();
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: process.env.GOOGLE_SHEET_ID,
    range: 'Students!A1:O',
  });
  const rows = res.data.values || [];
  const header = rows[0] || SHEET_HEADERS.Students;
  const remaining = rows.filter((r, i) => i === 0 || r[0] !== studentId);
  if (remaining.length === rows.length) return false;

  await sheets.spreadsheets.values.clear({
    spreadsheetId: process.env.GOOGLE_SHEET_ID,
    range: 'Students!A1:O',
  });
  await sheets.spreadsheets.values.update({
    spreadsheetId: process.env.GOOGLE_SHEET_ID,
    range: 'Students!A1:O',
    valueInputOption: 'USER_ENTERED',
    requestBody: {
      values: remaining.length > 0 ? remaining : [header],
    },
  });
  invalidateCache('students');
  return true;
}

export async function getSessions() {
  if (!isGoogleSheetsConfigured()) {
    return structuredClone(mockDb.sessions).sort(
      (a, b) => Number(a.Session_No) - Number(b.Session_No),
    );
  }
  return cachedRead('sessions', async () => {
    const sheets = getSheetsApi();
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId: process.env.GOOGLE_SHEET_ID,
      range: 'Sessions!A1:L',
    });
    const list = rowsToObjects(res.data.values || [], SHEET_HEADERS.Sessions);
    return list
      .map((s) => ({
        ...s,
        Session_No: Number(s.Session_No),
        Is_Live_Open: parseBool(s.Is_Live_Open),
      }))
      .sort((a, b) => a.Session_No - b.Session_No);
  });
}

export async function updateSessionByNo(sessionNo, patch) {
  const targetNo = Number(sessionNo);
  if (!isGoogleSheetsConfigured()) {
    const idx = mockDb.sessions.findIndex((s) => Number(s.Session_No) === targetNo);
    if (idx === -1) return null;
    const updated = {
      ...mockDb.sessions[idx],
      ...patch,
      Session_No: targetNo,
    };
    if (patch.Is_Live_Open !== undefined) {
      updated.Is_Live_Open = parseBool(patch.Is_Live_Open);
    }
    mockDb.sessions[idx] = updated;
    return structuredClone(updated);
  }

  const sheets = getSheetsApi();
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: process.env.GOOGLE_SHEET_ID,
    range: 'Sessions!A1:L',
  });
  const rows = res.data.values || [];
  const rowIndex = rows.findIndex((r, i) => i > 0 && Number(r[0]) === targetNo);
  if (rowIndex === -1) return null;

  const existing = rowsToObjects([rows[0], rows[rowIndex]], SHEET_HEADERS.Sessions)[0];
  const updated = {
    ...existing,
    ...patch,
    Session_No: targetNo,
  };
  if (patch.Is_Live_Open !== undefined) {
    updated.Is_Live_Open = parseBool(patch.Is_Live_Open);
  }

  const sheetRowNumber = rowIndex + 1;
  await sheets.spreadsheets.values.update({
    spreadsheetId: process.env.GOOGLE_SHEET_ID,
    range: `Sessions!A${sheetRowNumber}:L${sheetRowNumber}`,
    valueInputOption: 'USER_ENTERED',
    requestBody: {
      values: [objectToRow(updated, SHEET_HEADERS.Sessions)],
    },
  });
  invalidateCache('sessions');
  return {
    ...updated,
    Is_Live_Open: parseBool(updated.Is_Live_Open),
  };
}

export async function appendSession(session) {
  const cleanSession = {
    Session_No: Number(session.Session_No),
    Chapter: String(session.Chapter || '').trim(),
    Topic_Title: String(session.Topic_Title || '').trim(),
    Date: String(session.Date || '').trim(),
    Time_Slot: String(session.Time_Slot || '8:30 PM – 10:00 PM').trim(),
    Meet_URL: String(session.Meet_URL || '').trim(),
    Worksheet_PDF_URL: String(session.Worksheet_PDF_URL || '').trim(),
    Answer_PDF_URL: String(session.Answer_PDF_URL || '').trim(),
    Recording_Drive_URL: String(session.Recording_Drive_URL || '').trim(),
    NotaKimia_URL: String(session.NotaKimia_URL || 'https://notakimia.cikguhafreez.my').trim(),
    SimulasiKimia_URL: String(
      session.SimulasiKimia_URL || 'https://simulasikimia.cikguhafreez.my',
    ).trim(),
    Is_Live_Open: parseBool(session.Is_Live_Open),
  };

  if (!isGoogleSheetsConfigured()) {
    mockDb.sessions.push(cleanSession);
    return structuredClone(cleanSession);
  }

  const sheets = getSheetsApi();
  await sheets.spreadsheets.values.append({
    spreadsheetId: process.env.GOOGLE_SHEET_ID,
    range: 'Sessions!A:L',
    valueInputOption: 'USER_ENTERED',
    requestBody: {
      values: [objectToRow(cleanSession, SHEET_HEADERS.Sessions)],
    },
  });
  invalidateCache('sessions');
  return cleanSession;
}

export async function deleteSessionByNo(sessionNo) {
  const targetNo = Number(sessionNo);
  if (!isGoogleSheetsConfigured()) {
    const idx = mockDb.sessions.findIndex((s) => Number(s.Session_No) === targetNo);
    if (idx === -1) return false;
    mockDb.sessions.splice(idx, 1);
    return true;
  }

  const sheets = getSheetsApi();
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: process.env.GOOGLE_SHEET_ID,
    range: 'Sessions!A1:L',
  });
  const rows = res.data.values || [];
  const header = rows[0] || SHEET_HEADERS.Sessions;
  const remaining = rows.filter((r, i) => i === 0 || Number(r[0]) !== targetNo);
  if (remaining.length === rows.length) return false;

  await sheets.spreadsheets.values.clear({
    spreadsheetId: process.env.GOOGLE_SHEET_ID,
    range: 'Sessions!A1:L',
  });
  await sheets.spreadsheets.values.update({
    spreadsheetId: process.env.GOOGLE_SHEET_ID,
    range: 'Sessions!A1:L',
    valueInputOption: 'USER_ENTERED',
    requestBody: {
      values: remaining.length > 0 ? remaining : [header],
    },
  });
  invalidateCache('sessions');
  return true;
}

export async function getAttendance() {
  if (!isGoogleSheetsConfigured()) {
    return structuredClone(mockDb.attendance);
  }
  return cachedRead('attendance', async () => {
    const sheets = getSheetsApi();
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId: process.env.GOOGLE_SHEET_ID,
      range: 'Attendance!A1:F',
    });
    return rowsToObjects(res.data.values || [], SHEET_HEADERS.Attendance).map((a) => ({
      ...a,
      Session_No: Number(a.Session_No),
    }));
  });
}

export async function appendAttendance(record) {
  if (!isGoogleSheetsConfigured()) {
    mockDb.attendance.push(record);
    return structuredClone(record);
  }
  const sheets = getSheetsApi();
  await sheets.spreadsheets.values.append({
    spreadsheetId: process.env.GOOGLE_SHEET_ID,
    range: 'Attendance!A:F',
    valueInputOption: 'USER_ENTERED',
    requestBody: {
      values: [objectToRow(record, SHEET_HEADERS.Attendance)],
    },
  });
  invalidateCache('attendance');
  return record;
}

export async function getSettings() {
  if (!isGoogleSheetsConfigured()) {
    return structuredClone(mockDb.settings);
  }
  return cachedRead('settings', async () => {
    const sheets = getSheetsApi();
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId: process.env.GOOGLE_SHEET_ID,
      range: 'Settings!A1:G2',
    });
    const list = rowsToObjects(res.data.values || [], SHEET_HEADERS.Settings);
    return (
      list[0] || {
        Admin_Emails: process.env.ADMIN_EMAILS || 'amierulhafreez@gmail.com,cikguhafreez@gmail.com',
        DuitNow_QR_Image_URL: '',
        Announcement_Banner: '',
        Visitor_Count: '0',
        Series_Catalog_JSON: '',
        WhatsApp_Group_URL: '',
        Contact_WhatsApp: '',
      }
    );
  });
}

export async function updateSettings(patch) {
  if (!isGoogleSheetsConfigured()) {
    mockDb.settings = {
      ...mockDb.settings,
      ...patch,
    };
    return structuredClone(mockDb.settings);
  }
  const current = await getSettings();
  const updated = {
    ...current,
    ...patch,
  };
  const sheets = getSheetsApi();
  await sheets.spreadsheets.values.update({
    spreadsheetId: process.env.GOOGLE_SHEET_ID,
    range: 'Settings!A1:G2',
    valueInputOption: 'USER_ENTERED',
    requestBody: {
      values: [SHEET_HEADERS.Settings, objectToRow(updated, SHEET_HEADERS.Settings)],
    },
  });
  invalidateCache('settings');
  return updated;
}

export async function incrementVisitorCount() {
  if (!isGoogleSheetsConfigured()) {
    const current = Number(mockDb.settings.Visitor_Count) || 0;
    const next = current + 1;
    mockDb.settings.Visitor_Count = String(next);
    return next;
  }

  const sheets = getSheetsApi();
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: process.env.GOOGLE_SHEET_ID,
    range: 'Settings!D1:D2',
  });
  const rows = res.data.values || [];
  const headerVal = String(rows[0]?.[0] || '').trim();
  const current = Number(rows[1]?.[0] || 0) || 0;
  const next = current + 1;

  if (headerVal !== 'Visitor_Count') {
    await sheets.spreadsheets.values.update({
      spreadsheetId: process.env.GOOGLE_SHEET_ID,
      range: 'Settings!D1:D2',
      valueInputOption: 'USER_ENTERED',
      requestBody: {
        values: [['Visitor_Count'], [String(next)]],
      },
    });
  } else {
    await sheets.spreadsheets.values.update({
      spreadsheetId: process.env.GOOGLE_SHEET_ID,
      range: 'Settings!D2',
      valueInputOption: 'USER_ENTERED',
      requestBody: {
        values: [[String(next)]],
      },
    });
  }
  return next;
}

async function uploadToDriveFolder({ cleanName, mimeType, base64Data, folderId }) {
  if (!isGoogleDriveConfigured()) {
    const mockId = `mock-drive-${Date.now()}`;
    const mockUrl = `https://drive.google.com/file/d/${mockId}/view`;
    mockDb.mockReceipts.set(mockId, {
      fileName: cleanName,
      mimeType,
      createdAt: new Date().toISOString(),
    });
    return {
      isMock: true,
      fileId: mockId,
      fileUrl: mockUrl,
    };
  }

  const drive = getDriveApi();
  const buffer = Buffer.from(base64Data, 'base64');

  const createRes = await drive.files.create({
    requestBody: {
      name: cleanName,
      parents: [folderId],
    },
    media: {
      mimeType,
      body: Readable.from(buffer),
    },
    fields: 'id, webViewLink',
    supportsAllDrives: true,
  });

  const fileId = createRes.data.id;
  await drive.permissions.create({
    fileId,
    requestBody: {
      role: 'reader',
      type: 'anyone',
    },
    supportsAllDrives: true,
  });

  const fileUrl =
    createRes.data.webViewLink || `https://drive.google.com/file/d/${fileId}/view`;

  return {
    isMock: false,
    fileId,
    fileUrl,
  };
}

async function ensureDriveSubfolder(drive, folderName, parentId) {
  const safeName = String(folderName || 'Lain-lain').trim().replace(/'/g, "\\'");
  const q = `name = '${safeName}' and mimeType = 'application/vnd.google-apps.folder' and '${parentId}' in parents and trashed = false`;
  const existing = await drive.files.list({
    q,
    fields: 'files(id, name)',
    pageSize: 1,
    supportsAllDrives: true,
    includeItemsFromAllDrives: true,
  });
  if (existing.data.files && existing.data.files.length > 0) {
    return existing.data.files[0].id;
  }
  const created = await drive.files.create({
    requestBody: {
      name: String(folderName || 'Lain-lain').trim(),
      mimeType: 'application/vnd.google-apps.folder',
      parents: [parentId],
    },
    fields: 'id, name',
    supportsAllDrives: true,
  });
  return created.data.id;
}

async function resolveSeriesFolderNameForSession(sessionNo) {
  const num = Number(sessionNo);
  try {
    const settings = await getSettings();
    if (settings?.Series_Catalog_JSON) {
      const parsed = JSON.parse(settings.Series_Catalog_JSON);
      if (Array.isArray(parsed)) {
        const matched = parsed.find(
          (s) => Array.isArray(s?.sessionNos) && s.sessionNos.includes(num),
        );
        if (matched?.code) {
          const code = String(matched.code).trim();
          return code.replace(/^SIRI\s+/i, 'Siri ');
        }
      }
    }
  } catch {
    // Fallback below
  }
  if (num >= 1 && num <= 6) return 'Siri 01';
  if (num >= 7 && num <= 12) return 'Siri 02';
  return 'Arkib & Ujian Sistem';
}

export async function uploadReceiptToDrive({
  fileName,
  mimeType,
  base64Data,
  studentGmail,
  seriesFolder = 'Siri 01',
}) {
  const safeStudent = (studentGmail || 'pelajar').replace(/[^a-zA-Z0-9._@-]/g, '_');
  const cleanName = `Resit_${safeStudent}_${Date.now()}_${fileName}`;
  let targetFolderId = process.env.GOOGLE_DRIVE_FOLDER_ID;
  if (isGoogleDriveConfigured() && targetFolderId) {
    try {
      const drive = getDriveApi();
      targetFolderId = await ensureDriveSubfolder(drive, seriesFolder, targetFolderId);
    } catch {
      // Fallback to root receipt folder if subfolder lookup fails
    }
  }
  const result = await uploadToDriveFolder({
    cleanName,
    mimeType,
    base64Data,
    folderId: targetFolderId,
  });
  return {
    isMock: result.isMock,
    fileId: result.fileId,
    receiptUrl: result.fileUrl,
  };
}

async function resolveModuleTargetFolderId(sessionNo) {
  const baseFolderId =
    process.env.GOOGLE_DRIVE_MODULES_FOLDER_ID || process.env.GOOGLE_DRIVE_FOLDER_ID;
  if (!isGoogleDriveConfigured() || !baseFolderId) {
    return baseFolderId;
  }
  const drive = getDriveApi();
  const seriesFolderName = await resolveSeriesFolderNameForSession(sessionNo);
  const seriesFolderId = await ensureDriveSubfolder(drive, seriesFolderName, baseFolderId);
  const sesiFolderName = `Sesi ${String(Number(sessionNo) || 1).padStart(2, '0')}`;
  return ensureDriveSubfolder(drive, sesiFolderName, seriesFolderId);
}

export async function uploadModuleFileToDrive({
  fileName,
  mimeType,
  base64Data,
  uploadKind,
  sessionNo,
}) {
  const prefix = uploadKind === 'answer' ? 'Skema' : 'Modul';
  const cleanFile = String(fileName || 'dokumen.pdf').replace(/[^a-zA-Z0-9._-]/g, '_');
  const cleanName = `${prefix}_Sesi${sessionNo || 'X'}_${Date.now()}_${cleanFile}`;
  const targetFolderId = await resolveModuleTargetFolderId(sessionNo);
  return uploadToDriveFolder({
    cleanName,
    mimeType,
    base64Data,
    folderId: targetFolderId,
  });
}

export async function initModuleResumableUpload({
  fileName,
  mimeType,
  fileSize,
  uploadKind,
  sessionNo,
}) {
  const prefix = uploadKind === 'answer' ? 'Skema' : 'Modul';
  const cleanFile = String(fileName || 'dokumen.pdf').replace(/[^a-zA-Z0-9._-]/g, '_');
  const cleanName = `${prefix}_Sesi${sessionNo || 'X'}_${Date.now()}_${cleanFile}`;
  const targetFolderId = await resolveModuleTargetFolderId(sessionNo);

  if (!isGoogleDriveConfigured() || !targetFolderId) {
    const fakeId = `mock-drive-${Date.now()}`;
    return {
      isMock: true,
      uploadUrl: `mock://resumable/${fakeId}`,
      fileId: fakeId,
      fileUrl: `https://drive.google.com/file/d/${fakeId}/view`,
    };
  }

  const authClient = getDriveAuthClient();
  const tokenResponse = await authClient.getAccessToken();
  const accessToken =
    typeof tokenResponse === 'string' ? tokenResponse : tokenResponse?.token;
  if (!accessToken) {
    throw new Error('Gagal mendapatkan token akses Google Drive.');
  }

  const initRes = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&supportsAllDrives=true&fields=id,webViewLink',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json; charset=UTF-8',
        'X-Upload-Content-Type': mimeType,
        'X-Upload-Content-Length': String(fileSize),
      },
      body: JSON.stringify({
        name: cleanName,
        parents: [targetFolderId],
      }),
    },
  );

  if (!initRes.ok) {
    const errText = await initRes.text().catch(() => '');
    throw new Error(`Gagal memulakan sesi muat naik Drive (${initRes.status}): ${errText}`);
  }

  const uploadUrl = initRes.headers.get('location');
  if (!uploadUrl) {
    throw new Error('Google Drive tidak memulangkan pautan sesi muat naik.');
  }

  return {
    isMock: false,
    uploadUrl,
  };
}

export async function uploadModuleResumableChunk({
  uploadUrl,
  chunkBase64,
  startByte,
  endByte,
  totalBytes,
  mimeType,
}) {
  if (String(uploadUrl || '').startsWith('mock://resumable/')) {
    const fakeId = String(uploadUrl).replace('mock://resumable/', '');
    return {
      done: true,
      isMock: true,
      fileId: fakeId,
      fileUrl: `https://drive.google.com/file/d/${fakeId}/view`,
    };
  }

  if (
    !String(uploadUrl || '').startsWith(
      'https://www.googleapis.com/upload/drive/v3/files',
    )
  ) {
    throw new Error('URL sesi muat naik Google Drive tidak sah.');
  }

  const stripped = String(chunkBase64).includes(',')
    ? String(chunkBase64).split(',')[1]
    : String(chunkBase64);
  const buffer = Buffer.from(stripped, 'base64');

  const putRes = await fetch(uploadUrl, {
    method: 'PUT',
    headers: {
      'Content-Length': String(buffer.length),
      'Content-Range': `bytes ${startByte}-${endByte}/${totalBytes}`,
      'Content-Type': mimeType || 'application/octet-stream',
    },
    body: buffer,
  });

  if (putRes.status === 308) {
    return { done: false };
  }

  if (!putRes.ok) {
    const errText = await putRes.text().catch(() => '');
    throw new Error(`Gagal menghantar bahagian fail ke Drive (${putRes.status}): ${errText}`);
  }

  const data = await putRes.json();
  const fileId = data.id;
  if (!fileId) {
    throw new Error('Google Drive tidak memulangkan ID fail selepas muat naik.');
  }

  const drive = getDriveApi();
  await drive.permissions.create({
    fileId,
    requestBody: {
      role: 'reader',
      type: 'anyone',
    },
    supportsAllDrives: true,
  });

  const fileUrl = data.webViewLink || `https://drive.google.com/file/d/${fileId}/view`;
  return {
    done: true,
    isMock: false,
    fileId,
    fileUrl,
  };
}

export { parseUnlockedSessions, formatUnlockedSessions };
