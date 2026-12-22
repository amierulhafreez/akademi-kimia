export type FormLevel = 'F3' | 'F4';

export type PaymentStatus = 'Pending' | 'Active' | 'Rejected';

export type AttendanceType = 'Live' | 'Recording';

export type PackageId = 'full' | 'bab2' | 'bab3' | 'custom';

export interface SeriesPreviewTopic {
  code: string;
  chapter: string;
  title: string;
}

export interface SeriesDefinition {
  id: string;
  code: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  targetAudience: string;
  basePricePerClassRM: number;
  status: 'open' | 'coming_soon';
  sessionCount: number;
  sessionNos: number[];
  timeSlot: string;
  certificateSubtitle?: string;
  previewTopics?: SeriesPreviewTopic[];
}

export interface StudentRecord {
  Student_ID: string;
  Full_Name: string;
  Form_Level: FormLevel;
  School_Name: string;
  Student_Gmail: string;
  Parent_WhatsApp: string;
  Selected_Package: string;
  Unlocked_Sessions: string;
  Payment_Status: PaymentStatus;
  Receipt_Drive_URL: string;
  Registered_At: string;
  Series_ID?: string;
  Parent_Name?: string;
  NotaKimia_VIP?: string;
  Is_Sponsored?: string;
}

export interface PublicSession {
  Session_No: number;
  Chapter: string;
  Topic_Title: string;
  Date: string;
  Time_Slot: string;
  NotaKimia_URL: string;
  SimulasiKimia_URL: string;
  Is_Live_Open: boolean;
  isFull?: boolean;
  occupiedSeats?: number;
  maxSeats?: number;
}

export interface StudentSession extends PublicSession {
  isUnlocked: boolean;
  Worksheet_PDF_URL: string;
  Answer_PDF_URL: string;
  hasRecording: boolean;
}

export interface AdminSession extends PublicSession {
  Meet_URL: string;
  Worksheet_PDF_URL: string;
  Answer_PDF_URL: string;
  Recording_Drive_URL: string;
}

export interface AttendanceRecord {
  Record_ID: string;
  Timestamp: string;
  Session_No: number;
  Student_Name: string;
  Student_Gmail: string;
  Attendance_Type: AttendanceType;
}

export interface AppSettings {
  Admin_Emails?: string;
  DuitNow_QR_Image_URL: string;
  Announcement_Banner: string;
  Visitor_Count?: string;
  Series_Catalog_JSON?: string;
  WhatsApp_Group_URL?: string;
  Contact_WhatsApp?: string;
}

export interface AuthUser {
  email: string;
  name: string;
  picture?: string;
  isDemo?: boolean;
}

export interface PublicDashboardResponse {
  isMockMode: boolean;
  visitorCount: number;
  settings: AppSettings;
  sessions: PublicSession[];
  seriesCatalog?: SeriesDefinition[];
}

export interface StudentDashboardResponse {
  isMockMode: boolean;
  user: AuthUser;
  isAdmin: boolean;
  student: StudentRecord | null;
  enrollments?: StudentRecord[];
  activeSeriesId?: string;
  settings: AppSettings;
  attendance: AttendanceRecord[];
  sessions: StudentSession[];
  seriesCatalog?: SeriesDefinition[];
}

export interface SessionAttendanceStat {
  sessionNo: number;
  liveCount: number;
  recordingCount: number;
}

export interface AdminOverviewResponse {
  isMockMode: boolean;
  students: StudentRecord[];
  sessions: AdminSession[];
  attendance: AttendanceRecord[];
  settings: AppSettings;
  seriesCatalog?: SeriesDefinition[];
  kpis: {
    totalRegistered: number;
    activePaid: number;
    pendingCount: number;
    rejectedCount: number;
    totalRevenueRM: number;
    pendingRevenueRM: number;
    sponsoredCount?: number;
    visitorCount: number;
    liveAttendanceBySession: SessionAttendanceStat[];
  };
}
