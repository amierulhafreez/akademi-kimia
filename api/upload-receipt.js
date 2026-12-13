import {
  uploadReceiptToDrive,
  uploadModuleFileToDrive,
  isGoogleDriveConfigured,
  getSettings,
} from './_lib/googleClient.js';
import { verifyUserFromRequest, isAdminEmail } from './_lib/auth.js';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

const MAX_BYTES = 4 * 1024 * 1024; // 4 MB (selamat di bawah had payload Vercel)

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Kaedah HTTP tidak dibenarkan. Gunakan POST.' });
  }

  try {
    const {
      fileName,
      mimeType,
      fileBase64,
      studentGmail,
      uploadKind = 'receipt',
      sessionNo,
    } = req.body || {};

    if (!fileName || !mimeType || !fileBase64) {
      return res.status(400).json({
        error: 'Fail tidak lengkap (fileName, mimeType, fileBase64 diperlukan).',
      });
    }

    const cleanMime = String(mimeType).toLowerCase().trim();
    if (!ALLOWED_MIME_TYPES.has(cleanMime)) {
      return res.status(400).json({
        error: 'Format fail tidak disokong. Sila muat naik fail JPG, PNG, WEBP atau PDF sahaja.',
      });
    }

    const strippedBase64 = String(fileBase64).includes(',')
      ? String(fileBase64).split(',')[1]
      : String(fileBase64);

    const decodedBytes = Buffer.byteLength(strippedBase64, 'base64');
    if (decodedBytes === 0 || decodedBytes > MAX_BYTES) {
      return res.status(400).json({
        error: 'Saiz fail mestilah kurang daripada 4MB.',
      });
    }

    if (uploadKind === 'module' || uploadKind === 'answer') {
      const user = await verifyUserFromRequest(req);
      if (!user) {
        return res.status(401).json({ error: 'Sila log masuk sebagai admin terlebih dahulu.' });
      }
      const settings = await getSettings();
      if (!isAdminEmail(user.email, settings)) {
        return res.status(403).json({ error: 'Hanya admin dibenarkan memuat naik modul PDF.' });
      }
      if (cleanMime !== 'application/pdf') {
        return res.status(400).json({ error: 'Modul dan skema mestilah dalam format PDF.' });
      }

      const result = await uploadModuleFileToDrive({
        fileName: String(fileName),
        mimeType: cleanMime,
        base64Data: strippedBase64,
        uploadKind,
        sessionNo: Number(sessionNo) || 1,
      });

      return res.status(200).json({
        ...result,
        isGoogleDriveConnected: isGoogleDriveConfigured(),
      });
    }

    const result = await uploadReceiptToDrive({
      fileName: String(fileName),
      mimeType: cleanMime,
      base64Data: strippedBase64,
      studentGmail: String(studentGmail || ''),
    });

    return res.status(200).json({
      ...result,
      isGoogleDriveConnected: isGoogleDriveConfigured(),
    });
  } catch (err) {
    console.error('[api/upload-receipt] Error:', err);
    const statusCode =
      typeof err === 'object' && err !== null && 'statusCode' in err
        ? Number(err.statusCode) || 500
        : 500;
    return res.status(statusCode).json({
      error: err instanceof Error ? err.message : 'Gagal memuat naik fail ke Google Drive.',
    });
  }
}
