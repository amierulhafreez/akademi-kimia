import type {
  AdminOverviewResponse,
  AdminSession,
  AppSettings,
  AttendanceRecord,
  FormLevel,
  PaymentStatus,
  PublicDashboardResponse,
  SeriesDefinition,
  StudentDashboardResponse,
  StudentRecord,
} from '../types';

async function parseJsonResponse<T>(res: Response): Promise<T> {
  const text = await res.text();
  if (res.status === 413) {
    throw new Error(
      'Saiz fail terlalu besar untuk pelayan (had 3MB setiap fail). Sila kecilkan saiz fail atau muat naik fail berasingan.',
    );
  }
  let data: unknown = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    if (!res.ok) {
      throw new Error(`Ralat pelayan (HTTP ${res.status}).`);
    }
    throw new Error('Respons pelayan tidak sah.');
  }

  if (!res.ok) {
    if (res.status === 401 && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('akademi:session-expired'));
    }
    const errMsg =
      typeof data === 'object' && data !== null && 'error' in data
        ? String((data as { error: unknown }).error)
        : `Ralat HTTP ${res.status}`;
    throw new Error(errMsg);
  }

  return data as T;
}

function authHeaders(token: string | null): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export async function fetchPublicData(): Promise<PublicDashboardResponse> {
  const res = await fetch('/api/sheets?action=public');
  return parseJsonResponse<PublicDashboardResponse>(res);
}

export async function trackSiteVisit(): Promise<{ isMockMode: boolean; visitorCount: number }> {
  const res = await fetch('/api/sheets?action=track-visit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'track-visit' }),
  });
  return parseJsonResponse<{ isMockMode: boolean; visitorCount: number }>(res);
}

export async function createAppSession(credential: string): Promise<{
  token: string;
  expiresAt: number;
  user: { email: string; name: string; picture?: string; isDemo?: boolean };
}> {
  const res = await fetch('/api/sheets?action=create-session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'create-session', credential }),
  });
  return parseJsonResponse(res);
}

export async function fetchStudentDashboard(
  token: string,
  seriesId?: string,
): Promise<StudentDashboardResponse> {
  const qs = seriesId ? `&seriesId=${encodeURIComponent(seriesId)}` : '';
  const res = await fetch(`/api/sheets?action=student-dashboard${qs}`, {
    headers: authHeaders(token),
  });
  return parseJsonResponse<StudentDashboardResponse>(res);
}

export async function fetchAdminOverview(token: string): Promise<AdminOverviewResponse> {
  const res = await fetch('/api/sheets?action=admin-overview', {
    headers: authHeaders(token),
  });
  return parseJsonResponse<AdminOverviewResponse>(res);
}

export interface UploadReceiptPayload {
  fileName: string;
  mimeType: string;
  fileBase64: string;
  studentGmail: string;
}

export async function uploadReceiptFile(
  payload: UploadReceiptPayload,
): Promise<{ isMock: boolean; fileId: string; receiptUrl: string }> {
  const res = await fetch('/api/upload-receipt', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse<{ isMock: boolean; fileId: string; receiptUrl: string }>(res);
}

export async function adminUploadSessionPdf(
  token: string,
  payload: {
    fileName: string;
    mimeType: string;
    fileBase64: string;
    uploadKind: 'module' | 'answer';
    sessionNo: number;
  },
): Promise<{ isMock: boolean; fileId: string; fileUrl: string }> {
  const res = await fetch('/api/upload-receipt', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  return parseJsonResponse<{ isMock: boolean; fileId: string; fileUrl: string }>(res);
}

function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Gagal membaca fail daripada peranti.'));
    reader.readAsDataURL(blob);
  });
}

export async function adminUploadSessionFile(
  token: string,
  payload: {
    file: File;
    uploadKind: 'module' | 'answer';
    sessionNo: number;
    onProgress?: (percent: number) => void;
  },
): Promise<{ isMock: boolean; fileId: string; fileUrl: string }> {
  const { file, uploadKind, sessionNo, onProgress } = payload;
  const mimeType = file.type || 'application/octet-stream';

  // Fast path for files <= 2.5 MB
  if (file.size <= 2.5 * 1024 * 1024) {
    onProgress?.(25);
    const fileBase64 = await readBlobAsDataUrl(file);
    const res = await adminUploadSessionPdf(token, {
      fileName: file.name,
      mimeType,
      fileBase64,
      uploadKind,
      sessionNo,
    });
    onProgress?.(100);
    return res;
  }

  // Chunked resumable upload (2 MB chunks = 8 * 256 KiB) for files up to 10 MB
  onProgress?.(5);
  const initRes = await fetch('/api/upload-receipt', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({
      action: 'init-resumable',
      fileName: file.name,
      mimeType,
      fileSize: file.size,
      uploadKind,
      sessionNo,
    }),
  });
  const initData = await parseJsonResponse<{
    isMock?: boolean;
    uploadUrl: string;
    fileId?: string;
    fileUrl?: string;
  }>(initRes);

  const chunkSize = 2 * 1024 * 1024; // 2 MB (exact multiple of 256 KiB required by Google Drive)
  let offset = 0;

  while (offset < file.size) {
    const end = Math.min(offset + chunkSize, file.size);
    const chunkBlob = file.slice(offset, end);
    const chunkBase64 = await readBlobAsDataUrl(chunkBlob);

    const chunkRes = await fetch('/api/upload-receipt', {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({
        action: 'upload-chunk',
        uploadUrl: initData.uploadUrl,
        chunkBase64,
        startByte: offset,
        endByte: end - 1,
        totalBytes: file.size,
        mimeType,
      }),
    });

    const chunkData = await parseJsonResponse<{
      done: boolean;
      isMock?: boolean;
      fileId?: string;
      fileUrl?: string;
    }>(chunkRes);

    onProgress?.(Math.min(99, Math.round((end / file.size) * 100)));

    if (chunkData.done && chunkData.fileUrl) {
      onProgress?.(100);
      return {
        isMock: Boolean(chunkData.isMock),
        fileId: chunkData.fileId || '',
        fileUrl: chunkData.fileUrl,
      };
    }

    offset = end;
  }

  throw new Error('Muat naik fail tidak selesai. Sila cuba lagi.');
}

export interface RegisterStudentPayload {
  Full_Name: string;
  Form_Level: FormLevel;
  School_Name: string;
  Student_Gmail: string;
  Parent_Name?: string;
  Parent_WhatsApp: string;
  Selected_Package: string;
  Unlocked_Sessions: number[];
  Receipt_Drive_URL: string;
  Series_ID?: string;
}

export async function registerStudent(
  payload: RegisterStudentPayload,
): Promise<{ isMockMode: boolean; student: StudentRecord; message: string }> {
  const res = await fetch('/api/sheets?action=register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'register', ...payload }),
  });
  return parseJsonResponse<{ isMockMode: boolean; student: StudentRecord; message: string }>(res);
}

export async function joinLiveSession(
  token: string,
  sessionNo: number,
): Promise<{ meetUrl: string; attendanceRecord: AttendanceRecord }> {
  const res = await fetch('/api/sheets?action=join-session', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ action: 'join-session', sessionNo }),
  });
  return parseJsonResponse<{ meetUrl: string; attendanceRecord: AttendanceRecord }>(res);
}

export async function watchSessionRecording(
  token: string,
  sessionNo: number,
): Promise<{ recordingUrl: string; attendanceRecord: AttendanceRecord }> {
  const res = await fetch('/api/sheets?action=watch-recording', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ action: 'watch-recording', sessionNo }),
  });
  return parseJsonResponse<{ recordingUrl: string; attendanceRecord: AttendanceRecord }>(res);
}

export async function adminUpdateStudent(
  token: string,
  payload: {
    studentId: string;
    Payment_Status?: PaymentStatus;
    Unlocked_Sessions?: number[] | string;
    Full_Name?: string;
    Form_Level?: FormLevel;
    School_Name?: string;
    Student_Gmail?: string;
    Parent_Name?: string;
    Parent_WhatsApp?: string;
    Selected_Package?: string;
    NotaKimia_VIP?: string;
    Is_Sponsored?: string;
  },
): Promise<{ student: StudentRecord }> {
  const res = await fetch('/api/sheets?action=admin-update-student', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ action: 'admin-update-student', ...payload }),
  });
  return parseJsonResponse<{ student: StudentRecord }>(res);
}

export async function adminDeleteStudent(
  token: string,
  studentId: string,
): Promise<{ deletedStudentId: string }> {
  const res = await fetch('/api/sheets?action=admin-delete-student', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ action: 'admin-delete-student', studentId }),
  });
  return parseJsonResponse<{ deletedStudentId: string }>(res);
}

export async function adminUpdateSession(
  token: string,
  payload: Partial<AdminSession> & { sessionNo: number },
): Promise<{ session: AdminSession }> {
  const res = await fetch('/api/sheets?action=admin-update-session', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ action: 'admin-update-session', ...payload }),
  });
  return parseJsonResponse<{ session: AdminSession }>(res);
}

export async function adminUpdateSettings(
  token: string,
  payload: Partial<AppSettings>,
): Promise<{ settings: Required<AppSettings> }> {
  const res = await fetch('/api/sheets?action=admin-update-settings', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ action: 'admin-update-settings', ...payload }),
  });
  return parseJsonResponse<{ settings: Required<AppSettings> }>(res);
}

export async function adminSaveSeries(
  token: string,
  series: Partial<SeriesDefinition> & { code: string; title: string },
): Promise<{ series: SeriesDefinition; seriesCatalog: SeriesDefinition[] }> {
  const res = await fetch('/api/sheets?action=admin-save-series', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ action: 'admin-save-series', series }),
  });
  return parseJsonResponse<{ series: SeriesDefinition; seriesCatalog: SeriesDefinition[] }>(res);
}

export async function adminDeleteSeries(
  token: string,
  seriesId: string,
  deleteSessions = false,
): Promise<{ seriesCatalog: SeriesDefinition[] }> {
  const res = await fetch('/api/sheets?action=admin-delete-series', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ action: 'admin-delete-series', seriesId, deleteSessions }),
  });
  return parseJsonResponse<{ seriesCatalog: SeriesDefinition[] }>(res);
}

export async function adminCreateSession(
  token: string,
  payload: {
    seriesId: string;
    Chapter: string;
    Topic_Title: string;
    Date?: string;
    Time_Slot?: string;
    Meet_URL?: string;
  },
): Promise<{ session: AdminSession; seriesCatalog: SeriesDefinition[] }> {
  const res = await fetch('/api/sheets?action=admin-create-session', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ action: 'admin-create-session', ...payload }),
  });
  return parseJsonResponse<{ session: AdminSession; seriesCatalog: SeriesDefinition[] }>(res);
}

export async function adminDeleteSession(
  token: string,
  sessionNo: number,
): Promise<{ seriesCatalog: SeriesDefinition[] }> {
  const res = await fetch('/api/sheets?action=admin-delete-session', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ action: 'admin-delete-session', sessionNo }),
  });
  return parseJsonResponse<{ seriesCatalog: SeriesDefinition[] }>(res);
}

export async function adminSyncStudentsToTelegram(
  token: string,
): Promise<{ sentCount: number }> {
  const res = await fetch('/api/sheets?action=admin-sync-telegram', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ action: 'admin-sync-telegram' }),
  });
  return parseJsonResponse<{ sentCount: number }>(res);
}
