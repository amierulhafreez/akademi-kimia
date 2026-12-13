import dotenv from 'dotenv';
import { google } from 'googleapis';
import {
  isGoogleDriveConfigured,
  isGoogleSheetsConfigured,
  SHEET_HEADERS,
} from '../api/_lib/googleClient.js';

dotenv.config({ override: true });

function getAuth() {
  const key = (process.env.GOOGLE_PRIVATE_KEY || '').replace(/\\n/g, '\n').trim();
  return new google.auth.JWT({
    email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    key,
    scopes: [
      'https://www.googleapis.com/auth/spreadsheets',
      'https://www.googleapis.com/auth/drive',
    ],
  });
}

async function main() {
  const sheetId = process.env.GOOGLE_SHEET_ID || '';
  const folderId = process.env.GOOGLE_DRIVE_FOLDER_ID || '';
  const saEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || '';

  console.log('=== Semakan Pangkalan Data Akademi Kimia ===');
  console.log(`GOOGLE_SHEET_ID       : ${sheetId || '(tiada)'}`);
  console.log(`GOOGLE_DRIVE_FOLDER_ID: ${folderId || '(tiada)'}`);
  console.log(`Service Account Email : ${saEmail || '(belum diisi)'}\n`);

  const sheetsReady = isGoogleSheetsConfigured();
  const driveReady = isGoogleDriveConfigured();

  if (!sheetsReady || !driveReady) {
    console.log('STATUS: Mod Demo masih aktif (kelayakan Service Account belum lengkap di .env).');
    console.log('Sumber Google Drive & Google Sheet anda SUDAH tersedia:');
    if (sheetId) {
      console.log(`- Google Sheet : https://docs.google.com/spreadsheets/d/${sheetId}/edit`);
    }
    if (folderId) {
      console.log(`- Folder Resit : https://drive.google.com/drive/folders/${folderId}`);
    }
    console.log('\nLangkah seterusnya:');
    console.log(
      '1. Jalankan `npm run db:connect -- /laluan/ke/service-account.json` setelah memuat turun fail kunci JSON Service Account dari Google Cloud Console.',
    );
    console.log(
      '2. Pastikan Google Sheet dan Folder Resit dikongsi (Editor) dengan email Service Account tersebut.',
    );
    process.exit(0);
  }

  const auth = getAuth();
  const sheets = google.sheets({ version: 'v4', auth });
  const drive = google.drive({ version: 'v3', auth });

  let hasFailure = false;

  try {
    const meta = await sheets.spreadsheets.get({
      spreadsheetId: sheetId,
      fields: 'properties.title,sheets.properties.title',
    });
    const tabNames = (meta.data.sheets || []).map((s) => s.properties?.title);
    console.log(`[OK] Google Sheet disambung: "${meta.data.properties?.title}"`);
    console.log(`     Tab ditemui: ${tabNames.join(', ')}`);

    for (const tab of Object.keys(SHEET_HEADERS)) {
      const range = `${tab}!A1:Z2`;
      const res = await sheets.spreadsheets.values.get({
        spreadsheetId: sheetId,
        range,
      });
      const rows = res.data.values || [];
      const headerOk =
        rows[0] &&
        SHEET_HEADERS[tab].every((col, idx) => (rows[0][idx] || '').trim() === col);
      console.log(
        `     - Tab "${tab}": ${headerOk ? 'Pengepala SAH' : 'Amaran: semak pengepala'} (${rows.length} baris sampel dibaca)`,
      );
    }
  } catch (err) {
    hasFailure = true;
    console.error(`[GAGAL] Google Sheets: ${err.message}`);
  }

  try {
    const folder = await drive.files.get({
      fileId: folderId,
      fields: 'id,name,mimeType,capabilities(canAddChildren)',
      supportsAllDrives: true,
    });
    const canWrite = folder.data.capabilities?.canAddChildren;
    console.log(
      `[OK] Google Drive Folder disambung: "${folder.data.name}" (${folder.data.id}) | Boleh muat naik: ${canWrite ? 'YA' : 'TIDAK'}`,
    );
    if (!canWrite) hasFailure = true;
  } catch (err) {
    hasFailure = true;
    console.error(`[GAGAL] Google Drive Folder: ${err.message}`);
  }

  if (hasFailure) {
    process.exit(1);
  }
  console.log('\nSEMUA SAMBUNGAN PANGKALAN DATA BERJAYA (isMockMode = false).');
}

main();
