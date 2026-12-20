import {
  uploadReceiptToDrive,
  uploadModuleFileToDrive,
  initModuleResumableUpload,
  uploadModuleResumableChunk,
  isGoogleDriveConfigured,
  getSettings,
} from './_lib/googleClient.js';
import { verifyUserFromRequest, isAdminEmail } from './_lib/auth.js';
import { checkRateLimit } from './_lib/rateLimit.js';

const ALLOWED_RECEIPT_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/pjpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
  'application/pdf',
]);

const ALLOWED_MATERIAL_MIMES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/zip',
  'application/x-zip-compressed',
  'text/plain',
  'application/octet-stream',
]);

const MAX_BYTES = 3 * 1024 * 1024; // 3 MB per single request (base64 JSON kekal di bawah had 4.5 MB Vercel)
const MAX_MATERIAL_BYTES = 50 * 1024 * 1024; // 50 MB melalui muat naik berperingkat (resumable chunks)

export default async function handler(req, res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Kaedah HTTP tidak dibenarkan. Gunakan POST.' });
  }

  const rl = checkRateLimit(req, 'upload-receipt', 20, 10 * 60 * 1000);
  if (!rl.allowed) {
    res.setHeader('Retry-After', String(rl.retryAfterSec));
    return res.status(429).json({
      error: 'Terlalu banyak percubaan muat naik. Sila tunggu beberapa minit dan cuba lagi.',
    });
  }

  try {
    const body = req.body || {};
    const { action } = body;

    if (action === 'init-resumable' || action === 'upload-chunk') {
      const user = await verifyUserFromRequest(req);
      if (!user) {
        return res.status(401).json({ error: 'Sila log masuk sebagai admin terlebih dahulu.' });
      }
      const settings = await getSettings();
      if (!isAdminEmail(user.email, settings)) {
        return res.status(403).json({ error: 'Hanya admin dibenarkan memuat naik bahan sesi.' });
      }

      if (action === 'init-resumable') {
        const { fileName, mimeType, fileSize, uploadKind = 'module', sessionNo } = body;
        const cleanMime = String(mimeType || 'application/octet-stream').toLowerCase().trim();
        if (!fileName || !fileSize) {
          return res.status(400).json({ error: 'Maklumat fail tidak lengkap.' });
        }
        if (!ALLOWED_MATERIAL_MIMES.has(cleanMime)) {
          return res.status(400).json({
            error: 'Format bahan sesi tidak disokong. Sila muat naik fail PDF, imej (JPG/PNG), Word, PowerPoint, Excel atau ZIP.',
          });
        }
        if (Number(fileSize) <= 0 || Number(fileSize) > MAX_MATERIAL_BYTES) {
          return res.status(400).json({
            error: 'Saiz setiap fail bahan mestilah kurang daripada 50MB.',
          });
        }
        const initResult = await initModuleResumableUpload({
          fileName: String(fileName),
          mimeType: cleanMime,
          fileSize: Number(fileSize),
          uploadKind,
          sessionNo: Number(sessionNo) || 1,
        });
        return res.status(200).json(initResult);
      }

      // action === 'upload-chunk'
      const { uploadUrl, chunkBase64, startByte, endByte, totalBytes, mimeType } = body;
      if (!uploadUrl || !chunkBase64 || startByte === undefined || endByte === undefined || !totalBytes) {
        return res.status(400).json({ error: 'Data bahagian fail tidak lengkap.' });
      }
      const chunkResult = await uploadModuleResumableChunk({
        uploadUrl: String(uploadUrl),
        chunkBase64: String(chunkBase64),
        startByte: Number(startByte),
        endByte: Number(endByte),
        totalBytes: Number(totalBytes),
        mimeType: String(mimeType || 'application/octet-stream'),
      });
      return res.status(200).json(chunkResult);
    }

    const {
      fileName,
      mimeType,
      fileBase64,
      studentGmail,
      uploadKind = 'receipt',
      sessionNo,
    } = body;

    if (!fileName || !fileBase64) {
      return res.status(400).json({
        error: 'Fail tidak lengkap (fileName dan fileBase64 diperlukan).',
      });
    }

    const inferMimeFromName = (name) => {
      const lower = String(name || '').toLowerCase();
      if (lower.endsWith('.pdf')) return 'application/pdf';
      if (lower.endsWith('.png')) return 'image/png';
      if (lower.endsWith('.webp')) return 'image/webp';
      if (lower.endsWith('.heic')) return 'image/heic';
      if (lower.endsWith('.heif')) return 'image/heif';
      return 'image/jpeg';
    };

    const cleanMime = String(mimeType || inferMimeFromName(fileName)).toLowerCase().trim();
    const isSessionMaterial = uploadKind === 'module' || uploadKind === 'answer';
    const allowedMimes = isSessionMaterial ? ALLOWED_MATERIAL_MIMES : ALLOWED_RECEIPT_MIMES;
    if (!allowedMimes.has(cleanMime)) {
      return res.status(400).json({
        error: isSessionMaterial
          ? 'Format bahan sesi tidak disokong. Sila muat naik fail PDF, imej (JPG/PNG), Word, PowerPoint, Excel atau ZIP.'
          : 'Format fail tidak disokong. Sila muat naik fail JPG, PNG, WEBP atau PDF sahaja.',
      });
    }

    const strippedBase64 = String(fileBase64).includes(',')
      ? String(fileBase64).split(',')[1]
      : String(fileBase64);

    const decodedBytes = Buffer.byteLength(strippedBase64, 'base64');
    if (decodedBytes === 0 || decodedBytes > MAX_BYTES) {
      return res.status(400).json({
        error: 'Saiz setiap fail mestilah kurang daripada 3MB (had muat naik pelayan).',
      });
    }

    if (isSessionMaterial) {
      const user = await verifyUserFromRequest(req);
      if (!user) {
        return res.status(401).json({ error: 'Sila log masuk sebagai admin terlebih dahulu.' });
      }
      const settings = await getSettings();
      if (!isAdminEmail(user.email, settings)) {
        return res.status(403).json({ error: 'Hanya admin dibenarkan memuat naik bahan sesi.' });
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
      error:
        statusCode < 500 && err instanceof Error
          ? err.message
          : 'Gagal memuat naik fail ke Google Drive. Sila cuba lagi.',
    });
  }
}
