import type {
  AdminOverviewResponse,
  AdminSession,
  AppSettings,
  AttendanceRecord,
  FormLevel,
  PaymentStatus,
  PublicDashboardResponse,
  StudentDashboardResponse,
  StudentRecord,
} from '../types';

async function parseJsonResponse<T>(res: Response): Promise<T> {
  const text = await res.text();
  let data: unknown = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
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

export interface RegisterStudentPayload {
  Full_Name: string;
  Form_Level: FormLevel;
  School_Name: string;
  Student_Gmail: string;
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
  },
): Promise<{ student: StudentRecord }> {
  const res = await fetch('/api/sheets?action=admin-update-student', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ action: 'admin-update-student', ...payload }),
  });
  return parseJsonResponse<{ student: StudentRecord }>(res);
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
