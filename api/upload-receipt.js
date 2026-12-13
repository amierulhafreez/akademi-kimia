import { uploadReceiptToDrive, isGoogleDriveConfigured } from './_lib/googleClient.js';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Kaedah HTTP tidak dibenarkan. Gunakan POST.' });
  }

  try {
    const { fileName, mimeType, fileBase64, studentGmail } = req.body || {};

    if (!fileName || !mimeType || !fileBase64) {
      return res.status(400).json({
        error: 'Fail resit tidak lengkap (fileName, mimeType, fileBase64 diperlukan).',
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
        error: 'Saiz fail mestilah kurang daripada 5MB.',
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
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Gagal memuat naik resit ke Google Drive.',
    });
  }
}
