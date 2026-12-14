import dotenv from 'dotenv';
import { google } from 'googleapis';
import { INITIAL_SESSIONS } from '../api/_lib/mockStore.js';
import { isGoogleSheetsConfigured, SHEET_HEADERS } from '../api/_lib/googleClient.js';

dotenv.config({ override: true });

async function main() {
  if (!isGoogleSheetsConfigured()) {
    console.log('Google Sheets belum dikonfigurasi. Tiada penyegerakan langsung diperlukan.');
    return;
  }

  const key = (process.env.GOOGLE_PRIVATE_KEY || '').replace(/\\n/g, '\n').trim();
  const auth = new google.auth.JWT({
    email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    key,
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });

  const sheets = google.sheets({ version: 'v4', auth });
  const spreadsheetId = process.env.GOOGLE_SHEET_ID;

  // 1. Read existing Sessions rows so we preserve any Meet_URL / PDF / Recording URLs already entered
  const existingSessionsRes = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: 'Sessions!A2:L15',
  });
  const existingRows = existingSessionsRes.data.values || [];
  const existingByNo = new Map(existingRows.map((r) => [Number(r[0]), r]));

  const sessionRows = INITIAL_SESSIONS.map((s) => {
    const prev = existingByNo.get(Number(s.Session_No)) || [];
    const meetUrl = prev[5] || '';
    const worksheetUrl = prev[6] || '';
    const answerUrl = prev[7] || '';
    const recordingUrl = prev[8] || '';
    const isLive = prev[11] === 'TRUE' ? 'TRUE' : 'FALSE';

    return [
      s.Session_No,
      s.Chapter,
      s.Topic_Title,
      s.Date,
      s.Time_Slot,
      meetUrl,
      worksheetUrl,
      answerUrl,
      recordingUrl,
      s.NotaKimia_URL,
      s.SimulasiKimia_URL,
      isLive,
    ];
  });

  // Update Sessions header + 7 rows (Sesi 1..6 + Sesi 99 Sesi Khas)
  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: `Sessions!A1:L${sessionRows.length + 1}`,
    valueInputOption: 'USER_ENTERED',
    requestBody: {
      values: [SHEET_HEADERS.Sessions, ...sessionRows],
    },
  });

  // Clear any stale rows after our synced rows
  await sheets.spreadsheets.values.clear({
    spreadsheetId,
    range: `Sessions!A${sessionRows.length + 2}:L20`,
  });

  // 2. Ensure Settings has Visitor_Count in column D and clean Announcement_Banner
  const settingsRes = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: 'Settings!A1:D2',
  });
  const settingsRows = settingsRes.data.values || [];
  const row2 = settingsRows[1] || [];
  const adminEmails =
    row2[0] || 'amierulhafreez@gmail.com,cikguhafreez@gmail.com';
  const qrUrl = row2[1] || '';
  const banner =
    'Pendaftaran Siri 01 (6 Sesi • 1 Jam 30 Minit/sesi) kini dibuka! Diskaun 15% untuk penyertaan penuh siri.';
  const visitorCount = Number(row2[3]) > 0 ? String(Number(row2[3])) : '1';

  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: 'Settings!A1:D2',
    valueInputOption: 'USER_ENTERED',
    requestBody: {
      values: [SHEET_HEADERS.Settings, [adminEmails, qrUrl, banner, visitorCount]],
    },
  });

  console.log('[OK] Google Sheet disegerakkan: 6 sesi (1 jam 30 minit/sesi) & Visitor_Count.');
}

main().catch((err) => {
  console.error('[GAGAL]', err);
  process.exit(1);
});
