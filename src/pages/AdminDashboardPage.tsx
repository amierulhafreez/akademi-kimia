import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  BarChart3,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  Layers,
  Loader2,
  MessageCircle,
  Plus,
  Radio,
  RefreshCw,
  Save,
  Search,
  Send,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UploadCloud,
  Users,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import {
  adminCreateSession,
  adminDeleteSeries,
  adminDeleteSession,
  adminDeleteStudent,
  adminSaveSeries,
  adminSyncStudentsToTelegram,
  adminUpdateSession,
  adminUpdateSettings,
  adminUpdateStudent,
  adminUploadSessionFile,
  fetchAdminOverview,
} from '../lib/api';
import {
  SERIES_CATALOG,
  formatMalaysiaWhatsapp,
  getDisplaySessionNo,
  getSeriesById,
  getSeriesForSession,
  isEligibleForNotaKimiaVip,
  isSessionInSeries,
  parseSessionMaterials,
  parseUnlockedList,
  resolveStudentSeriesId,
  serializeSessionMaterials,
  toWhatsAppLink,
} from '../data/curriculum';
import type {
  AdminOverviewResponse,
  AdminSession,
  FormLevel,
  SeriesDefinition,
  StudentRecord,
} from '../types';

interface AdminDashboardPageProps {
  onOpenLogin: () => void;
  onSettingsUpdated?: () => void;
}

export function AdminDashboardPage({
  onOpenLogin,
  onSettingsUpdated,
}: AdminDashboardPageProps) {
  const { user, token } = useAuth();
  const { showToast } = useToast();

  const [data, setData] = useState<AdminOverviewResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'payments' | 'sessions' | 'attendance'>(
    'payments',
  );
  const [seriesFilter, setSeriesFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Pending' | 'Active' | 'Rejected'>(
    'All',
  );
  const [studentSearch, setStudentSearch] = useState('');
  const [formLevelFilter, setFormLevelFilter] = useState<'all' | 'F3' | 'F4'>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'paid' | 'sponsored' | 'vip'>('all');
  const [sessionNoFilter, setSessionNoFilter] = useState<'all' | number>('all');
  const [sortField, setSortField] = useState<
    'registered' | 'name' | 'school' | 'form' | 'package' | 'status'
  >('registered');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [attendanceSessionFilter, setAttendanceSessionFilter] = useState<string>('all');
  const [attendanceTypeFilter, setAttendanceTypeFilter] = useState<string>('all');

  // Edit unlocked sessions modal state
  const [editingStudent, setEditingStudent] = useState<StudentRecord | null>(null);
  const [editSessions, setEditSessions] = useState<number[]>([]);
  const [savingStudentId, setSavingStudentId] = useState<string | null>(null);

  // Edit student profile modal state
  const [editingProfileStudent, setEditingProfileStudent] = useState<StudentRecord | null>(null);
  const [approvedInviteStudent, setApprovedInviteStudent] = useState<StudentRecord | null>(null);
  const [profileForm, setProfileForm] = useState({
    Full_Name: '',
    Student_Gmail: '',
    Form_Level: 'F4' as FormLevel,
    School_Name: '',
    Parent_Name: '',
    Parent_WhatsApp: '',
    Selected_Package: '',
    NotaKimia_VIP: '',
    Is_Sponsored: '',
  });

  // Session inline drafts
  const [sessionDrafts, setSessionDrafts] = useState<Record<number, AdminSession>>({});
  const [savingSessionNo, setSavingSessionNo] = useState<number | null>(null);
  const [uploadingPdfKey, setUploadingPdfKey] = useState<string | null>(null);

  // Settings draft
  const [settingsDraft, setSettingsDraft] = useState({
    Admin_Emails: '',
    DuitNow_QR_Image_URL: '',
    Announcement_Banner: '',
    WhatsApp_Group_URL: '',
    Contact_WhatsApp: '',
  });
  const [savingSettings, setSavingSettings] = useState(false);
  const [syncingTelegram, setSyncingTelegram] = useState(false);

  // Series CRUD modal state
  const [seriesModalOpen, setSeriesModalOpen] = useState(false);
  const [editingSeriesId, setEditingSeriesId] = useState<string | null>(null);
  const [savingSeries, setSavingSeries] = useState(false);
  const [seriesForm, setSeriesForm] = useState({
    code: '',
    title: '',
    shortTitle: '',
    subtitle: '',
    targetAudience: 'Pelajar Kimia Tingkatan 4 & 5',
    status: 'open' as 'open' | 'coming_soon',
    sessionCount: 6,
    timeSlot: '8:30 PM – 10:00 PM',
  });

  // Session Create modal state
  const [sessionModalOpen, setSessionModalOpen] = useState(false);
  const [creatingSession, setCreatingSession] = useState(false);
  const [newSessionForm, setNewSessionForm] = useState({
    seriesId: '',
    Chapter: '',
    Topic_Title: '',
    Date: '',
    Time_Slot: '8:30 PM – 10:00 PM',
    Meet_URL: '',
  });

  const loadOverview = useCallback(async () => {
    if (!token) {
      setData(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAdminOverview(token);
      setData(res);
      const map: Record<number, AdminSession> = {};
      for (const s of res.sessions) {
        map[s.Session_No] = s;
      }
      setSessionDrafts(map);
      setSettingsDraft({
        Admin_Emails: res.settings.Admin_Emails || '',
        DuitNow_QR_Image_URL: res.settings.DuitNow_QR_Image_URL || '',
        Announcement_Banner: res.settings.Announcement_Banner || '',
        WhatsApp_Group_URL: res.settings.WhatsApp_Group_URL || '',
        Contact_WhatsApp: res.settings.Contact_WhatsApp || '',
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal memuatkan Pusat Kawalan Admin.',
      );
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const catalog = useMemo(
    () => (data?.seriesCatalog && data.seriesCatalog.length > 0 ? data.seriesCatalog : SERIES_CATALOG),
    [data?.seriesCatalog],
  );

  const handleToggleSort = (
    field: 'registered' | 'name' | 'school' | 'form' | 'package' | 'status',
  ) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir(field === 'registered' ? 'desc' : 'asc');
    }
  };

  const hasActiveStudentFilters =
    studentSearch.trim() !== '' ||
    formLevelFilter !== 'all' ||
    categoryFilter !== 'all' ||
    sessionNoFilter !== 'all' ||
    statusFilter !== 'All' ||
    seriesFilter !== 'all';

  const resetStudentFilters = () => {
    setStudentSearch('');
    setFormLevelFilter('all');
    setCategoryFilter('all');
    setSessionNoFilter('all');
    setStatusFilter('All');
    setSeriesFilter('all');
    setSortField('registered');
    setSortDir('desc');
  };

  const filteredStudents = useMemo(() => {
    if (!data?.students) return [];
    const q = studentSearch.trim().toLowerCase();

    const filtered = data.students.filter((s) => {
      if (seriesFilter !== 'all' && resolveStudentSeriesId(s, catalog) !== seriesFilter) {
        return false;
      }
      if (statusFilter !== 'All' && s.Payment_Status !== statusFilter) {
        return false;
      }
      if (formLevelFilter !== 'all' && s.Form_Level !== formLevelFilter) {
        return false;
      }
      const isSponsored = String(s.Is_Sponsored || '').trim().toUpperCase() === 'TRUE';
      const isVip = isEligibleForNotaKimiaVip(s, catalog);
      if (categoryFilter === 'sponsored' && !isSponsored) return false;
      if (categoryFilter === 'paid' && isSponsored) return false;
      if (categoryFilter === 'vip' && !isVip) return false;

      if (sessionNoFilter !== 'all') {
        const list = parseUnlockedList(s.Unlocked_Sessions || '');
        if (!list.includes(sessionNoFilter)) return false;
      }

      if (q) {
        const haystack = [
          s.Student_ID,
          s.Full_Name,
          s.Student_Gmail,
          s.School_Name,
          s.Parent_Name || '',
          s.Parent_WhatsApp || '',
          formatMalaysiaWhatsapp(s.Parent_WhatsApp),
          s.Selected_Package,
          s.Unlocked_Sessions,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    const dir = sortDir === 'asc' ? 1 : -1;
    return [...filtered].sort((a, b) => {
      if (sortField === 'registered') {
        // Keep Pending at top when sorting by newest
        if (sortDir === 'desc') {
          if (a.Payment_Status === 'Pending' && b.Payment_Status !== 'Pending') return -1;
          if (b.Payment_Status === 'Pending' && a.Payment_Status !== 'Pending') return 1;
        }
        return (a.Registered_At || '').localeCompare(b.Registered_At || '') * dir;
      }
      if (sortField === 'name') {
        return (a.Full_Name || '').localeCompare(b.Full_Name || '', 'ms') * dir;
      }
      if (sortField === 'school') {
        return (a.School_Name || '').localeCompare(b.School_Name || '', 'ms') * dir;
      }
      if (sortField === 'form') {
        return (a.Form_Level || '').localeCompare(b.Form_Level || '') * dir;
      }
      if (sortField === 'package') {
        const aCount = parseUnlockedList(a.Unlocked_Sessions || '').length;
        const bCount = parseUnlockedList(b.Unlocked_Sessions || '').length;
        if (aCount !== bCount) return (aCount - bCount) * dir;
        return (a.Selected_Package || '').localeCompare(b.Selected_Package || '', 'ms') * dir;
      }
      if (sortField === 'status') {
        const order: Record<string, number> = { Pending: 1, Active: 2, Rejected: 3 };
        return ((order[a.Payment_Status] || 9) - (order[b.Payment_Status] || 9)) * dir;
      }
      return 0;
    });
  }, [
    data,
    catalog,
    seriesFilter,
    statusFilter,
    formLevelFilter,
    categoryFilter,
    sessionNoFilter,
    studentSearch,
    sortField,
    sortDir,
  ]);

  const filteredSessions = useMemo(() => {
    if (!data?.sessions) return [];
    if (seriesFilter === 'all') return data.sessions;
    return data.sessions.filter((s) => isSessionInSeries(seriesFilter, s.Session_No, catalog));
  }, [data, catalog, seriesFilter]);

  const filteredAttendance = useMemo(() => {
    if (!data?.attendance) return [];
    return [...data.attendance]
      .filter((a) => {
        if (seriesFilter !== 'all' && !isSessionInSeries(seriesFilter, Number(a.Session_No), catalog)) {
          return false;
        }
        if (
          attendanceSessionFilter !== 'all' &&
          Number(a.Session_No) !== Number(attendanceSessionFilter)
        ) {
          return false;
        }
        if (
          attendanceTypeFilter !== 'all' &&
          a.Attendance_Type !== attendanceTypeFilter
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.Timestamp.localeCompare(a.Timestamp));
  }, [data, catalog, seriesFilter, attendanceSessionFilter, attendanceTypeFilter]);

  const handleApproveStudent = async (studentId: string) => {
    if (!token) return;
    setSavingStudentId(studentId);
    try {
      const res = await adminUpdateStudent(token, { studentId, Payment_Status: 'Active' });
      showToast(`Pelajar ${studentId} diluluskan & akses portal dibuka.`, 'success');
      if (res.student) {
        setApprovedInviteStudent(res.student);
      }
      await loadOverview();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal meluluskan pelajar.', 'error');
    } finally {
      setSavingStudentId(null);
    }
  };

  const handleRejectStudent = async (studentId: string) => {
    if (!token) return;
    setSavingStudentId(studentId);
    try {
      await adminUpdateStudent(token, { studentId, Payment_Status: 'Rejected' });
      showToast(`Status pelajar ${studentId} ditukar kepada Ditolak.`, 'info');
      await loadOverview();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengemas kini status.', 'error');
    } finally {
      setSavingStudentId(null);
    }
  };

  const openEditSessionsModal = (student: StudentRecord) => {
    setEditingStudent(student);
    setEditSessions(parseUnlockedList(student.Unlocked_Sessions));
  };

  const openEditProfileModal = (student: StudentRecord) => {
    setEditingProfileStudent(student);
    setProfileForm({
      Full_Name: student.Full_Name || '',
      Student_Gmail: student.Student_Gmail || '',
      Form_Level: student.Form_Level === 'F3' ? 'F3' : 'F4',
      School_Name: student.School_Name || '',
      Parent_Name: student.Parent_Name || '',
      Parent_WhatsApp: student.Parent_WhatsApp || '',
      Selected_Package: student.Selected_Package || '',
      NotaKimia_VIP: student.NotaKimia_VIP || '',
      Is_Sponsored: student.Is_Sponsored || '',
    });
  };

  const handleToggleStudentSponsored = async (student: StudentRecord) => {
    if (!token) return;
    const isCurrentlySponsored =
      String(student.Is_Sponsored || '').trim().toUpperCase() === 'TRUE';
    const nextValue = isCurrentlySponsored ? '' : 'TRUE';
    setSavingStudentId(student.Student_ID);
    try {
      await adminUpdateStudent(token, {
        studentId: student.Student_ID,
        Is_Sponsored: nextValue,
      });
      showToast(
        nextValue === 'TRUE'
          ? `Pendaftaran ${student.Full_Name} ditandakan sebagai Sumbangan (RM0 — tidak dikira dalam kutipan).`
          : `Pendaftaran ${student.Full_Name} dikembalikan kepada yuran berbayar normal.`,
        'success',
      );
      await loadOverview();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Gagal mengemas kini status sumbangan.',
        'error',
      );
    } finally {
      setSavingStudentId(null);
    }
  };

  const handleToggleStudentVip = async (student: StudentRecord) => {
    if (!token) return;
    if (student.Payment_Status !== 'Active') {
      showToast('Sila aktifkan pembayaran pelajar terlebih dahulu sebelum memberi akses VIP.', 'error');
      return;
    }
    const currentlyVip = isEligibleForNotaKimiaVip(student, catalog);
    const nextValue = currentlyVip ? 'FALSE' : 'TRUE';
    setSavingStudentId(student.Student_ID);
    try {
      await adminUpdateStudent(token, {
        studentId: student.Student_ID,
        NotaKimia_VIP: nextValue,
      });
      showToast(
        nextValue === 'TRUE'
          ? `⭐ VIP Akses Nota Kimia diaktifkan untuk ${student.Full_Name}.`
          : `VIP Akses Nota Kimia dinyahaktifkan untuk ${student.Full_Name}.`,
        'success',
      );
      await loadOverview();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengemas kini status VIP.', 'error');
    } finally {
      setSavingStudentId(null);
    }
  };

  const handleSaveEditedProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !editingProfileStudent) return;
    setSavingStudentId(editingProfileStudent.Student_ID);
    try {
      await adminUpdateStudent(token, {
        studentId: editingProfileStudent.Student_ID,
        ...profileForm,
      });
      showToast(
        `Maklumat pelajar ${profileForm.Full_Name} (${editingProfileStudent.Student_ID}) berjaya dikemas kini.`,
        'success',
      );
      setEditingProfileStudent(null);
      await loadOverview();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan maklumat pelajar.', 'error');
    } finally {
      setSavingStudentId(null);
    }
  };

  const handleSaveEditedSessions = async () => {
    if (!token || !editingStudent) return;
    setSavingStudentId(editingStudent.Student_ID);
    try {
      await adminUpdateStudent(token, {
        studentId: editingStudent.Student_ID,
        Unlocked_Sessions: editSessions,
      });
      showToast(
        `Sesi terbuka untuk ${editingStudent.Full_Name} dikemas kini.`,
        'success',
      );
      setEditingStudent(null);
      await loadOverview();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan sesi.', 'error');
    } finally {
      setSavingStudentId(null);
    }
  };

  const handleSessionFieldChange = <K extends keyof AdminSession>(
    sessionNo: number,
    key: K,
    value: AdminSession[K],
  ) => {
    setSessionDrafts((prev) => ({
      ...prev,
      [sessionNo]: {
        ...prev[sessionNo],
        [key]: value,
      },
    }));
  };

  const handleSaveSession = async (sessionNo: number) => {
    if (!token) return;
    const draft = sessionDrafts[sessionNo];
    if (!draft) return;
    setSavingSessionNo(sessionNo);
    try {
      await adminUpdateSession(token, {
        sessionNo,
        Chapter: draft.Chapter,
        Topic_Title: draft.Topic_Title,
        Date: draft.Date,
        Time_Slot: draft.Time_Slot,
        Meet_URL: draft.Meet_URL,
        Worksheet_PDF_URL: draft.Worksheet_PDF_URL,
        Answer_PDF_URL: draft.Answer_PDF_URL,
        Recording_Drive_URL: draft.Recording_Drive_URL,
        NotaKimia_URL: draft.NotaKimia_URL,
        SimulasiKimia_URL: draft.SimulasiKimia_URL,
        Is_Live_Open: draft.Is_Live_Open,
      });
      showToast(`Sesi ${sessionNo} berjaya dikemas kini dalam Google Sheets.`, 'success');
      await loadOverview();
      onSettingsUpdated?.();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan sesi.', 'error');
    } finally {
      setSavingSessionNo(null);
    }
  };

  const handleSyncTelegram = async () => {
    if (!token) return;
    setSyncingTelegram(true);
    try {
      const res = await adminSyncStudentsToTelegram(token);
      showToast(
        `${res.sentCount} rekod pelajar berjaya dihantar ke Telegram Cikgu!`,
        'success',
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghantar rekod ke Telegram.', 'error');
    } finally {
      setSyncingTelegram(false);
    }
  };

  const handleDeleteStudentClick = async (student: StudentRecord) => {
    if (!token) return;
    if (
      !window.confirm(
        `Padam rekod pelajar ${student.Full_Name} (${student.Student_ID}) secara kekal daripada Google Sheets? Slot sesi mereka akan dibuka semula secara automatik.`,
      )
    ) {
      return;
    }
    setSavingStudentId(student.Student_ID);
    try {
      await adminDeleteStudent(token, student.Student_ID);
      showToast(`Rekod pelajar ${student.Full_Name} berjaya dipadam.`, 'success');
      await loadOverview();
      onSettingsUpdated?.();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memadam rekod pelajar.', 'error');
    } finally {
      setSavingStudentId(null);
    }
  };

  const handleCopyFilteredWhatsapp = async () => {
    const numbers = Array.from(
      new Set(
        filteredStudents
          .map((s) => formatMalaysiaWhatsapp(s.Parent_WhatsApp))
          .filter(Boolean),
      ),
    );
    if (numbers.length === 0) {
      showToast('Tiada nombor WhatsApp dalam senarai tapisan ini.', 'info');
      return;
    }
    await navigator.clipboard.writeText(numbers.join('\n'));
    showToast(`${numbers.length} nombor WhatsApp (bermula 0) berjaya disalin!`, 'success');
  };

  const openNewSeriesModal = () => {
    setEditingSeriesId(null);
    setSeriesForm({
      code: `SIRI 0${catalog.length + 1}`,
      title: '',
      shortTitle: '',
      subtitle: '',
      targetAudience: 'Pelajar Kimia Tingkatan 4 & 5',
      status: 'open',
      sessionCount: 6,
      timeSlot: '8:30 PM – 10:00 PM',
    });
    setSeriesModalOpen(true);
  };

  const openEditSeriesModal = (series: SeriesDefinition) => {
    setEditingSeriesId(series.id);
    setSeriesForm({
      code: series.code,
      title: series.title,
      shortTitle: series.shortTitle,
      subtitle: series.subtitle,
      targetAudience: series.targetAudience,
      status: series.status,
      sessionCount: series.sessionCount,
      timeSlot: series.timeSlot,
    });
    setSeriesModalOpen(true);
  };

  const handleSaveSeriesForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSavingSeries(true);
    try {
      await adminSaveSeries(token, {
        ...(editingSeriesId ? { id: editingSeriesId } : {}),
        code: seriesForm.code,
        title: seriesForm.title,
        shortTitle: seriesForm.shortTitle || seriesForm.title,
        subtitle: seriesForm.subtitle,
        targetAudience: seriesForm.targetAudience,
        status: seriesForm.status,
        sessionCount: Number(seriesForm.sessionCount) || 1,
        timeSlot: seriesForm.timeSlot,
      });
      showToast(
        editingSeriesId ? 'Siri berjaya dikemas kini.' : 'Siri baharu berjaya ditambah.',
        'success',
      );
      setSeriesModalOpen(false);
      await loadOverview();
      onSettingsUpdated?.();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan siri.', 'error');
    } finally {
      setSavingSeries(false);
    }
  };

  const handleDeleteSeriesClick = async (series: SeriesDefinition) => {
    if (!token) return;
    if (
      !window.confirm(
        `Padam ${series.code} (${series.title})? Sesi di dalam siri ini juga akan dipadam daripada paparan.`,
      )
    ) {
      return;
    }
    try {
      await adminDeleteSeries(token, series.id, true);
      if (seriesFilter === series.id) setSeriesFilter('all');
      showToast(`${series.code} berjaya dipadam.`, 'success');
      await loadOverview();
      onSettingsUpdated?.();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memadam siri.', 'error');
    }
  };

  const openNewSessionModal = () => {
    const defaultSeriesId =
      seriesFilter !== 'all' ? seriesFilter : catalog[0]?.id || 'siri-persediaan-f4-f5';
    const targetSeries = getSeriesById(defaultSeriesId, catalog);
    setNewSessionForm({
      seriesId: defaultSeriesId,
      Chapter: '',
      Topic_Title: '',
      Date: '',
      Time_Slot: targetSeries?.timeSlot || '8:30 PM – 10:00 PM',
      Meet_URL: '',
    });
    setSessionModalOpen(true);
  };

  const handleCreateSessionForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setCreatingSession(true);
    try {
      const res = await adminCreateSession(token, newSessionForm);
      showToast(`Sesi ${res.session.Session_No} berjaya ditambah.`, 'success');
      setSessionModalOpen(false);
      await loadOverview();
      onSettingsUpdated?.();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menambah sesi.', 'error');
    } finally {
      setCreatingSession(false);
    }
  };

  const handleDeleteSessionClick = async (sessionNo: number) => {
    if (!token) return;
    if (!window.confirm(`Padam Sesi ${sessionNo} secara kekal daripada Google Sheets?`)) {
      return;
    }
    setSavingSessionNo(sessionNo);
    try {
      await adminDeleteSession(token, sessionNo);
      showToast(`Sesi ${sessionNo} berjaya dipadam.`, 'success');
      await loadOverview();
      onSettingsUpdated?.();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memadam sesi.', 'error');
    } finally {
      setSavingSessionNo(null);
    }
  };

  const handleToggleLiveQuick = async (session: AdminSession) => {
    if (!token) return;
    const nextLive = !session.Is_Live_Open;
    setSavingSessionNo(session.Session_No);
    try {
      await adminUpdateSession(token, {
        sessionNo: session.Session_No,
        Is_Live_Open: nextLive,
      });
      showToast(
        `Sesi ${session.Session_No}: Status LIVE ${nextLive ? 'DIBUKA' : 'DITUTUP'}.`,
        'success',
      );
      await loadOverview();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menukar status LIVE.', 'error');
    } finally {
      setSavingSessionNo(null);
    }
  };

  const [manualMaterialUrl, setManualMaterialUrl] = useState<Record<string, string>>({});
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [editingMaterial, setEditingMaterial] = useState<{
    sessionNo: number;
    fieldName: 'Worksheet_PDF_URL' | 'Answer_PDF_URL';
    index: number;
    name: string;
    url: string;
  } | null>(null);

  const handleSaveEditedMaterial = async () => {
    if (!editingMaterial) return;
    const { sessionNo, fieldName, index, name, url } = editingMaterial;
    const trimmedUrl = url.trim();
    if (!trimmedUrl || !/^https?:\/\//i.test(trimmedUrl)) {
      showToast('Sila masukkan pautan URL yang sah bermula dengan http:// atau https://', 'error');
      return;
    }
    const currentRaw = sessionDrafts[sessionNo]?.[fieldName] || '';
    const currentList = parseSessionMaterials(currentRaw);
    const nextList = currentList.map((item, idx) =>
      idx === index
        ? { name: name.trim() || item.name, url: trimmedUrl }
        : item,
    );
    try {
      await persistSessionMaterialList(sessionNo, fieldName, nextList);
      setEditingMaterial(null);
      showToast('Maklumat fail bahan berjaya dikemaskini.', 'success');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Gagal mengemaskini fail bahan.',
        'error',
      );
    }
  };

  const persistSessionMaterialList = async (
    sessionNo: number,
    fieldName: 'Worksheet_PDF_URL' | 'Answer_PDF_URL',
    nextMaterials: { name: string; url: string }[],
  ) => {
    if (!token) return;
    const serialized = serializeSessionMaterials(nextMaterials);
    handleSessionFieldChange(sessionNo, fieldName, serialized);
    await adminUpdateSession(token, {
      sessionNo,
      [fieldName]: serialized,
    });
    await loadOverview();
  };

  const handleRemoveSessionMaterial = async (
    sessionNo: number,
    fieldName: 'Worksheet_PDF_URL' | 'Answer_PDF_URL',
    indexToRemove: number,
  ) => {
    if (!token) return;
    const currentRaw = sessionDrafts[sessionNo]?.[fieldName] || '';
    const currentList = parseSessionMaterials(currentRaw);
    const nextList = currentList.filter((_, idx) => idx !== indexToRemove);
    try {
      await persistSessionMaterialList(sessionNo, fieldName, nextList);
      showToast('Fail bahan berjaya dipadam daripada sesi.', 'success');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Gagal memadam fail bahan.',
        'error',
      );
    }
  };

  const handleAddManualMaterialUrl = async (
    sessionNo: number,
    fieldName: 'Worksheet_PDF_URL' | 'Answer_PDF_URL',
  ) => {
    const key = `${sessionNo}-${fieldName}`;
    const rawUrl = (manualMaterialUrl[key] || '').trim();
    if (!rawUrl) return;
    if (!/^https?:\/\//i.test(rawUrl)) {
      showToast('Sila masukkan pautan URL yang sah bermula dengan http:// atau https://', 'error');
      return;
    }
    const currentRaw = sessionDrafts[sessionNo]?.[fieldName] || '';
    const currentList = parseSessionMaterials(currentRaw);
    const nextList = [
      ...currentList,
      { name: `Pautan Bahan ${currentList.length + 1}`, url: rawUrl },
    ];
    try {
      await persistSessionMaterialList(sessionNo, fieldName, nextList);
      setManualMaterialUrl((prev) => ({ ...prev, [key]: '' }));
      showToast('Pautan bahan berjaya ditambah.', 'success');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Gagal menambah pautan bahan.',
        'error',
      );
    }
  };

  const handleUploadSessionPdf = async (
    sessionNo: number,
    uploadKind: 'module' | 'answer',
    filesInput: FileList | File[] | null | undefined,
  ) => {
    const files = Array.from(filesInput || []);
    if (!token || files.length === 0) return;

    const maxBytes = 50 * 1024 * 1024;
    const oversized = files.filter((f) => f.size > maxBytes);
    if (oversized.length > 0) {
      showToast(
        `Fail "${oversized[0].name}" melebihi had 50MB bagi setiap fail. Sila kecilkan saiz fail atau asingkan fail.`,
        'error',
      );
      return;
    }

    const uploadKey = `${sessionNo}-${uploadKind}`;
    const fieldName = uploadKind === 'module' ? 'Worksheet_PDF_URL' : 'Answer_PDF_URL';
    setUploadingPdfKey(uploadKey);
    setUploadProgress(0);
    try {
      let currentList = parseSessionMaterials(sessionDrafts[sessionNo]?.[fieldName] || '');
      let uploadedCount = 0;

      for (let i = 0; i < files.length; i += 1) {
        const file = files[i];
        const uploaded = await adminUploadSessionFile(token, {
          file,
          uploadKind,
          sessionNo,
          onProgress: (pct) => {
            const overall = Math.round(((i + pct / 100) / files.length) * 100);
            setUploadProgress(overall);
          },
        });

        currentList = [...currentList, { name: file.name, url: uploaded.fileUrl }];
        uploadedCount += 1;
      }

      const serialized = serializeSessionMaterials(currentList);
      handleSessionFieldChange(sessionNo, fieldName, serialized);

      await adminUpdateSession(token, {
        sessionNo,
        [fieldName]: serialized,
      });

      showToast(
        `${uploadedCount} fail ${uploadKind === 'module' ? 'bahan sesi' : 'skema jawapan'} Sesi ${sessionNo} berjaya dimuat naik ke Google Drive & disimpan!`,
        'success',
      );
      await loadOverview();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memuat naik fail bahan sesi.', 'error');
    } finally {
      setUploadingPdfKey(null);
      setUploadProgress(null);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSavingSettings(true);
    try {
      await adminUpdateSettings(token, settingsDraft);
      showToast('Tetapan portal berjaya disimpan.', 'success');
      await loadOverview();
      onSettingsUpdated?.();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan tetapan.', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleExportAttendanceCsv = () => {
    const header = [
      'Record_ID',
      'Timestamp',
      'Session_No',
      'Student_Name',
      'Student_Gmail',
      'Attendance_Type',
    ];
    const escapeCell = (val: unknown) => {
      const s = String(val ?? '');
      return `"${s.replace(/"/g, '""')}"`;
    };
    const rows = filteredAttendance.map((r) =>
      [
        r.Record_ID,
        r.Timestamp,
        r.Session_No,
        r.Student_Name,
        r.Student_Gmail,
        r.Attendance_Type,
      ]
        .map(escapeCell)
        .join(','),
    );
    const csvContent = `\uFEFF${[header.join(','), ...rows].join('\n')}`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Kehadiran_Akademi_Kimia_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('Fail CSV kehadiran berjaya dieksport.', 'success');
  };

  if (!user || !token) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16">
        <div className="glass-card p-8 text-center">
          <ShieldCheck className="mx-auto h-12 w-12 text-[#2563EB]" />
          <h1 className="mt-3 text-2xl font-extrabold text-[#0F172A]">
            Pusat Kawalan Admin Cikgu Hafreez
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Sila log masuk menggunakan emel admin (`cikguhafreez@gmail.com`) untuk mengakses
            panel pengurusan.
          </p>
          <button
            type="button"
            onClick={onOpenLogin}
            className="mt-5 rounded-2xl bg-[#0F172A] px-6 py-3 text-sm font-bold text-white"
          >
            Log Masuk Akaun Admin
          </button>
        </div>
      </main>
    );
  }

  if (loading && !data) {
    return (
      <main className="flex flex-col items-center justify-center py-24">
        <Loader2 className="h-9 w-9 animate-spin text-[#2563EB]" />
        <p className="mt-3 text-sm font-semibold text-slate-600">
          Memuatkan Pusat Kawalan Admin...
        </p>
      </main>
    );
  }

  if (error) {
    const isQuotaOrTransient =
      error.toLowerCase().includes('quota') ||
      error.toLowerCase().includes('rate') ||
      error.toLowerCase().includes('timeout');
    return (
      <main className="mx-auto max-w-2xl px-4 py-16">
        <div className="glass-card p-8 text-center">
          <ShieldAlert className="mx-auto h-12 w-12 text-[#DC2626]" />
          <h2 className="mt-3 text-xl font-extrabold text-[#0F172A]">
            {isQuotaOrTransient
              ? 'Pelayan Google Sheets Sibuk Sementara'
              : 'Akses Admin Tidak Dibenarkan'}
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            {isQuotaOrTransient
              ? 'Had bacaan sementara Google Sheets dicapai. Sila tunggu beberapa saat dan tekan Cuba Lagi.'
              : error}
          </p>
          <div className="mt-5 flex justify-center gap-3">
            {isQuotaOrTransient ? (
              <button
                type="button"
                onClick={loadOverview}
                className="rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
              >
                Cuba Lagi
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenLogin}
                className="rounded-xl bg-[#0F172A] px-5 py-2.5 text-sm font-bold text-white"
              >
                Tukar Akaun
              </button>
            )}
          </div>
        </div>
      </main>
    );
  }

  if (!data) return null;

  const maxLiveCount = Math.max(
    1,
    ...data.kpis.liveAttendanceBySession.map((x) => x.liveCount + x.recordingCount),
  );

  return (
    <main className="mx-auto max-w-7xl space-y-8 px-3 pb-20 pt-6 sm:px-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0F172A] px-3 py-1 text-xs font-bold text-[#F59E0B]">
            <ShieldCheck className="h-3.5 w-3.5" />
            PUSAT KAWALAN ADMIN • CIKGU HAFREEZ
          </span>
          <h1 className="mt-2 text-2xl font-extrabold text-[#0F172A] sm:text-3xl">
            Pengurusan Pendaftaran, Sesi &amp; Kehadiran
          </h1>
        </div>
        <button
          type="button"
          onClick={loadOverview}
          className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 shadow-sm hover:bg-slate-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Segar Semula Data
        </button>
      </div>

      {/* KPI Summary Bento Cards */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="glass-card p-5">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>JUMLAH PENDAFTAR</span>
            <Users className="h-4 w-4 text-[#0F172A]" />
          </div>
          <p className="mt-2 font-mono text-3xl font-extrabold text-[#0F172A]">
            {data.kpis.totalRegistered}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {data.kpis.rejectedCount} ditolak
          </p>
        </div>

        <div className="glass-card p-5">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>PELAJAR AKTIF BERBAYAR</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 font-mono text-3xl font-extrabold text-emerald-600">
            {data.kpis.activePaid}
          </p>
          <p className="mt-1 text-xs text-slate-500">Akses portal telah dibuka</p>
        </div>

        <div className="glass-card p-5">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>MENUNGGU PENGESAHAN</span>
            <Clock className="h-4 w-4 text-[#F59E0B]" />
          </div>
          <p className="mt-2 font-mono text-3xl font-extrabold text-[#F59E0B]">
            {data.kpis.pendingCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Potensi yuran: RM{data.kpis.pendingRevenueRM}
          </p>
        </div>

        <div className="glass-dark p-5">
          <div className="flex items-center justify-between text-xs font-bold text-slate-300">
            <span>JUMLAH KUTIPAN (AKTIF)</span>
            <Wallet className="h-4 w-4 text-[#F59E0B]" />
          </div>
          <p className="mt-2 font-mono text-3xl font-extrabold text-white">
            RM{Number(data.kpis.totalRevenueRM).toFixed(2)}
          </p>
          <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-300">
            <Eye className="h-3.5 w-3.5 text-blue-300" />
            {(data.kpis.visitorCount ?? 0).toLocaleString('ms-MY')} pelawat portal
            {(data.kpis.sponsoredCount ?? 0) > 0 && (
              <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-200">
                {data.kpis.sponsoredCount} sumbangan (RM0)
              </span>
            )}
          </p>
        </div>
      </section>

      {/* Per-Session Attendance Bar Chart */}
      <section className="glass-card p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-[#2563EB]" />
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#0F172A]">
              Statistik Kehadiran Live &amp; Rakaman Mengikut Sesi (Sesi 1–{data.sessions.length})
            </h2>
          </div>
          <div className="flex items-center gap-4 text-xs font-semibold text-slate-600">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#2563EB]" /> Live
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#F59E0B]" /> Rakaman
            </span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
          {data.kpis.liveAttendanceBySession.map((stat) => {
            const livePct = Math.round((stat.liveCount / maxLiveCount) * 100);
            const recPct = Math.round((stat.recordingCount / maxLiveCount) * 100);
            return (
              <div key={stat.sessionNo} className="flex flex-col items-center">
                <div className="flex h-24 w-full items-end justify-center gap-1 rounded-xl bg-slate-100/80 p-1.5">
                  <div
                    className="w-2.5 rounded-t bg-[#2563EB] transition-all"
                    style={{ height: `${Math.max(stat.liveCount > 0 ? 12 : 0, livePct)}%` }}
                    title={`Sesi ${stat.sessionNo} Live: ${stat.liveCount}`}
                  />
                  <div
                    className="w-2.5 rounded-t bg-[#F59E0B] transition-all"
                    style={{
                      height: `${Math.max(stat.recordingCount > 0 ? 12 : 0, recPct)}%`,
                    }}
                    title={`Sesi ${stat.sessionNo} Rakaman: ${stat.recordingCount}`}
                  />
                </div>
                <span className="mt-1.5 font-mono text-[11px] font-bold text-slate-700">
                  {stat.sessionNo === 99 ? 'KHAS' : `S${stat.sessionNo}`}
                </span>
                <span className="text-[10px] text-slate-500">
                  {stat.liveCount}/{stat.recordingCount}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Series Filter Bar */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200/80 bg-white/80 p-2.5 shadow-xs">
        <span className="px-2 text-xs font-bold uppercase tracking-wider text-slate-500">
          Tapis Mengikut Siri:
        </span>
        <button
          type="button"
          onClick={() => setSeriesFilter('all')}
          className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
            seriesFilter === 'all'
              ? 'bg-[#2563EB] text-white shadow-sm'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          Semua Siri
        </button>
        {catalog.map((series) => (
          <button
            key={series.id}
            type="button"
            onClick={() => setSeriesFilter(series.id)}
            className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
              seriesFilter === series.id
                ? 'bg-[#0F172A] text-[#F59E0B] shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {series.code}
          </button>
        ))}
      </div>

      {/* Main Management Tabs */}
      <div className="glass-pill inline-flex flex-wrap gap-1 rounded-2xl p-1.5">
        <button
          type="button"
          onClick={() => setActiveTab('payments')}
          className={`rounded-xl px-4 py-2 text-xs font-bold transition sm:text-sm ${
            activeTab === 'payments'
              ? 'bg-[#0F172A] text-white'
              : 'text-slate-600 hover:text-[#0F172A]'
          }`}
        >
          Semakan Bayaran &amp; Pelajar ({data.kpis.pendingCount} Menunggu)
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('sessions')}
          className={`rounded-xl px-4 py-2 text-xs font-bold transition sm:text-sm ${
            activeTab === 'sessions'
              ? 'bg-[#0F172A] text-white'
              : 'text-slate-600 hover:text-[#0F172A]'
          }`}
        >
          Pengurusan Sesi &amp; Pautan
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('attendance')}
          className={`rounded-xl px-4 py-2 text-xs font-bold transition sm:text-sm ${
            activeTab === 'attendance'
              ? 'bg-[#0F172A] text-white'
              : 'text-slate-600 hover:text-[#0F172A]'
          }`}
        >
          Rekod Kehadiran &amp; Eksport CSV
        </button>
      </div>

      {/* TAB 1: PAYMENT VERIFICATION & STUDENT ROSTER */}
      {activeTab === 'payments' && (
        <section className="glass-card overflow-hidden p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-extrabold text-[#0F172A]">
              Barisan Pengesahan Bayaran &amp; Senarai Pelajar
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyFilteredWhatsapp}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100"
              >
                <Copy className="h-3.5 w-3.5" />
                Salin Semua No. WA
              </button>
              <button
                type="button"
                disabled={syncingTelegram}
                onClick={handleSyncTelegram}
                className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-bold text-[#2563EB] transition hover:bg-blue-100 disabled:opacity-60"
              >
                <Send className="h-3.5 w-3.5" />
                {syncingTelegram ? 'Menghantar...' : 'Hantar Rekod ke Telegram'}
              </button>
              <div className="flex flex-wrap gap-1.5">
              {(['All', 'Pending', 'Active', 'Rejected'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                    statusFilter === status
                      ? 'bg-[#2563EB] text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {status === 'All'
                    ? 'Semua'
                    : status === 'Pending'
                      ? 'Menunggu'
                      : status === 'Active'
                        ? 'Aktif'
                        : 'Ditolak'}
                </button>
              ))}
              </div>
            </div>
          </div>

          {/* Search, Category Filters & Sort Toolbar */}
          <div className="mb-4 space-y-2.5 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3">
            <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  placeholder="Cari nama pelajar, emel, sekolah, waris, no. WA atau ID..."
                  className="glass-input w-full rounded-xl py-2 pl-9 pr-8 text-xs font-medium sm:text-sm"
                />
                {studentSearch && (
                  <button
                    type="button"
                    onClick={() => setStudentSearch('')}
                    aria-label="Kosongkan carian"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={formLevelFilter}
                  onChange={(e) => setFormLevelFilter(e.target.value as 'all' | 'F3' | 'F4')}
                  aria-label="Tapis Tingkatan"
                  className="glass-input rounded-xl px-2.5 py-2 text-xs font-bold text-slate-700"
                >
                  <option value="all">Semua Tingkatan</option>
                  <option value="F3">Tingkatan 3</option>
                  <option value="F4">Tingkatan 4</option>
                </select>

                <select
                  value={categoryFilter}
                  onChange={(e) =>
                    setCategoryFilter(e.target.value as 'all' | 'paid' | 'sponsored' | 'vip')
                  }
                  aria-label="Tapis Kategori Yuran"
                  className="glass-input rounded-xl px-2.5 py-2 text-xs font-bold text-slate-700"
                >
                  <option value="all">Semua Kategori</option>
                  <option value="paid">Berbayar Normal</option>
                  <option value="sponsored">♥ Sumbangan (RM0)</option>
                  <option value="vip">⭐ VIP Nota Kimia</option>
                </select>

                <select
                  value={sessionNoFilter === 'all' ? 'all' : String(sessionNoFilter)}
                  onChange={(e) =>
                    setSessionNoFilter(
                      e.target.value === 'all' ? 'all' : Number(e.target.value),
                    )
                  }
                  aria-label="Tapis Sesi"
                  className="glass-input rounded-xl px-2.5 py-2 text-xs font-bold text-slate-700"
                >
                  <option value="all">Semua Sesi</option>
                  {(data.sessions || []).map((ses) => (
                    <option key={ses.Session_No} value={String(ses.Session_No)}>
                      Sesi {ses.Session_No}
                    </option>
                  ))}
                </select>

                <select
                  value={`${sortField}:${sortDir}`}
                  onChange={(e) => {
                    const [field, dir] = e.target.value.split(':');
                    setSortField(
                      field as 'registered' | 'name' | 'school' | 'form' | 'package' | 'status',
                    );
                    setSortDir(dir as 'asc' | 'desc');
                  }}
                  aria-label="Susun Mengikut"
                  className="glass-input rounded-xl px-2.5 py-2 text-xs font-bold text-slate-700"
                >
                  <option value="registered:desc">Susun: Terkini</option>
                  <option value="registered:asc">Susun: Terlama</option>
                  <option value="name:asc">Nama: A → Z</option>
                  <option value="name:desc">Nama: Z → A</option>
                  <option value="school:asc">Sekolah: A → Z</option>
                  <option value="school:desc">Sekolah: Z → A</option>
                  <option value="form:asc">Tingkatan: T3 → T4</option>
                  <option value="form:desc">Tingkatan: T4 → T3</option>
                  <option value="package:desc">Bil. Sesi: Terbanyak</option>
                  <option value="package:asc">Bil. Sesi: Terendah</option>
                  <option value="status:asc">Status: Menunggu → Aktif</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-slate-500">
              <span>
                Menunjukkan{' '}
                <strong className="font-mono text-[#0F172A]">{filteredStudents.length}</strong>{' '}
                daripada{' '}
                <strong className="font-mono text-[#0F172A]">{data.students.length}</strong>{' '}
                rekod pelajar
              </span>
              {hasActiveStudentFilters && (
                <button
                  type="button"
                  onClick={resetStudentFilters}
                  className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-[#DC2626] ring-1 ring-slate-200 hover:bg-red-50"
                >
                  <X className="h-3 w-3" />
                  Reset Tapisan
                </button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-3 pr-4">
                    <button
                      type="button"
                      onClick={() => handleToggleSort('name')}
                      className="inline-flex items-center gap-1 uppercase hover:text-[#0F172A]"
                    >
                      Pelajar
                      <ArrowUpDown
                        className={`h-3 w-3 ${sortField === 'name' ? 'text-[#2563EB]' : 'opacity-40'}`}
                      />
                    </button>
                  </th>
                  <th className="py-3 pr-4">
                    <button
                      type="button"
                      onClick={() => handleToggleSort('school')}
                      className="inline-flex items-center gap-1 uppercase hover:text-[#0F172A]"
                    >
                      Sekolah / Tingkatan
                      <ArrowUpDown
                        className={`h-3 w-3 ${sortField === 'school' ? 'text-[#2563EB]' : 'opacity-40'}`}
                      />
                    </button>
                  </th>
                  <th className="py-3 pr-4">
                    <button
                      type="button"
                      onClick={() => handleToggleSort('package')}
                      className="inline-flex items-center gap-1 uppercase hover:text-[#0F172A]"
                    >
                      Pakej &amp; Sesi
                      <ArrowUpDown
                        className={`h-3 w-3 ${sortField === 'package' ? 'text-[#2563EB]' : 'opacity-40'}`}
                      />
                    </button>
                  </th>
                  <th className="py-3 pr-4">
                    <button
                      type="button"
                      onClick={() => handleToggleSort('status')}
                      className="inline-flex items-center gap-1 uppercase hover:text-[#0F172A]"
                    >
                      Status
                      <ArrowUpDown
                        className={`h-3 w-3 ${sortField === 'status' ? 'text-[#2563EB]' : 'opacity-40'}`}
                      />
                    </button>
                  </th>
                  <th className="py-3 pr-4">Resit</th>
                  <th className="py-3 text-right">Tindakan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70">
                {filteredStudents.map((student) => {
                  const studentSeries = getSeriesById(resolveStudentSeriesId(student, catalog), catalog);
                  return (
                  <tr key={student.Student_ID} className="hover:bg-slate-50/70">
                    <td className="py-3.5 pr-4">
                      <p className="font-bold text-[#0F172A]">{student.Full_Name}</p>
                      <p className="text-xs text-slate-500">{student.Student_Gmail}</p>
                      <p className="font-mono text-[11px] text-slate-400">
                        {student.Student_ID}
                        {student.Parent_Name ? ` • Waris: ${student.Parent_Name}` : ''} • WA:{' '}
                        <span className="font-bold text-slate-700">
                          {formatMalaysiaWhatsapp(student.Parent_WhatsApp)}
                        </span>
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {toWhatsAppLink(student.Parent_WhatsApp) && (
                          <a
                            href={toWhatsAppLink(
                              student.Parent_WhatsApp,
                              `Salam sejahtera ${student.Parent_Name || 'Tuan/Puan'}, ini Cikgu Hafreez daripada Akademi Kimia mengenai pendaftaran ${student.Full_Name} (${studentSeries.code}).`,
                            )}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100"
                          >
                            <MessageCircle className="h-3 w-3" />
                            WhatsApp Waris
                          </a>
                        )}
                        {data.settings.WhatsApp_Group_URL &&
                          toWhatsAppLink(student.Parent_WhatsApp) && (
                            <a
                              href={toWhatsAppLink(
                                student.Parent_WhatsApp,
                                `Salam sejahtera ${student.Parent_Name || 'Tuan/Puan'}, pendaftaran ${student.Full_Name} untuk ${studentSeries.code} telah disahkan! Sila sertai Group Komuniti Rasmi kelas melalui pautan berikut: ${data.settings.WhatsApp_Group_URL}`,
                              )}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2 py-0.5 text-[11px] font-bold text-sky-700 hover:bg-sky-100"
                            >
                              <Users className="h-3 w-3" />
                              Jemput Group
                            </a>
                          )}
                      </div>
                    </td>
                    <td className="py-3.5 pr-4">
                      <p className="font-medium text-slate-800">{student.School_Name}</p>
                      <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                        {student.Form_Level === 'F3' ? 'Tingkatan 3' : 'Tingkatan 4'}
                      </span>
                    </td>
                    <td className="py-3.5 pr-4">
                      <div className="mb-1 flex flex-wrap items-center gap-1.5">
                        <span className="inline-block rounded-md bg-[#0F172A] px-2 py-0.5 font-mono text-[10px] font-extrabold text-[#F59E0B]">
                          {studentSeries.code}
                        </span>
                        {isEligibleForNotaKimiaVip(student, catalog) ? (
                          <button
                            type="button"
                            disabled={savingStudentId === student.Student_ID}
                            onClick={() => handleToggleStudentVip(student)}
                            title="Klik untuk nyahaktif VIP Nota Kimia"
                            className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-extrabold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
                          >
                            ⭐ VIP Nota Kimia
                            <X className="h-2.5 w-2.5 opacity-60" />
                          </button>
                        ) : student.Payment_Status === 'Active' ? (
                          <button
                            type="button"
                            disabled={savingStudentId === student.Student_ID}
                            onClick={() => handleToggleStudentVip(student)}
                            title="Beri akses VIP percuma Nota Kimia kepada pelajar ini"
                            className="inline-flex items-center gap-1 rounded-md border border-dashed border-amber-300 bg-white px-2 py-0.5 text-[10px] font-bold text-amber-800 hover:bg-amber-50 disabled:opacity-50"
                          >
                            + Beri VIP Nota
                          </button>
                        ) : null}
                        {String(student.Is_Sponsored || '').trim().toUpperCase() === 'TRUE' ? (
                          <button
                            type="button"
                            disabled={savingStudentId === student.Student_ID}
                            onClick={() => handleToggleStudentSponsored(student)}
                            title="Klik untuk kembalikan kepada yuran berbayar normal"
                            className="inline-flex items-center gap-1 rounded-md border border-rose-300 bg-rose-50 px-2 py-0.5 text-[10px] font-extrabold text-rose-800 hover:bg-rose-100 disabled:opacity-50"
                          >
                            ♥ Sumbangan (RM0)
                            <X className="h-2.5 w-2.5 opacity-60" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={savingStudentId === student.Student_ID}
                            onClick={() => handleToggleStudentSponsored(student)}
                            title="Tandakan pendaftaran ini sebagai sumbangan/percuma (RM0)"
                            className="inline-flex items-center gap-1 rounded-md border border-dashed border-rose-200 bg-white px-2 py-0.5 text-[10px] font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                          >
                            + Sumbangan
                          </button>
                        )}
                      </div>
                      <p className="font-semibold text-[#0F172A]">
                        {student.Selected_Package}
                      </p>
                      <p className="font-mono text-xs text-[#2563EB]">
                        Sesi: {student.Unlocked_Sessions}
                      </p>
                    </td>
                    <td className="py-3.5 pr-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${
                          student.Payment_Status === 'Active'
                            ? 'bg-emerald-100 text-emerald-700'
                            : student.Payment_Status === 'Pending'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-red-100 text-[#DC2626]'
                        }`}
                      >
                        {student.Payment_Status === 'Active'
                          ? 'Aktif'
                          : student.Payment_Status === 'Pending'
                            ? 'Menunggu'
                            : 'Ditolak'}
                      </span>
                    </td>
                    <td className="py-3.5 pr-4">
                      <a
                        href={student.Receipt_Drive_URL}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-[#0F172A] hover:border-[#2563EB] hover:text-[#2563EB]"
                      >
                        Lihat Resit
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </td>
                    <td className="py-3.5 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        {student.Payment_Status !== 'Active' && (
                          <button
                            type="button"
                            disabled={savingStudentId === student.Student_ID}
                            onClick={() => handleApproveStudent(student.Student_ID)}
                            className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                          >
                            <Check className="h-3.5 w-3.5" />
                            Approve &amp; Buka Akses
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditProfileModal(student)}
                          className="inline-flex items-center gap-1 rounded-xl border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-bold text-[#2563EB] hover:bg-blue-100"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Edit Profil
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditSessionsModal(student)}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Ubah Sesi
                        </button>
                        {student.Payment_Status !== 'Rejected' && (
                          <button
                            type="button"
                            disabled={savingStudentId === student.Student_ID}
                            onClick={() => handleRejectStudent(student.Student_ID)}
                            className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-bold text-[#DC2626] hover:bg-red-100"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Tolak
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={savingStudentId === student.Student_ID}
                          onClick={() => handleDeleteStudentClick(student)}
                          title="Padam rekod pelajar ini secara kekal"
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-600 hover:border-red-300 hover:bg-red-50 hover:text-[#DC2626] disabled:opacity-60"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Padam
                        </button>
                      </div>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 2: SESSION & LINK MANAGER + SETTINGS */}
      {activeTab === 'sessions' && (
        <div className="space-y-6">
          {/* Settings Panel */}
          <form onSubmit={handleSaveSettings} className="glass-card p-5 sm:p-6">
            <div className="mb-4 flex items-center gap-2">
              <Settings className="h-5 w-5 text-[#2563EB]" />
              <h2 className="text-lg font-extrabold text-[#0F172A]">
                Tetapan Sistem &amp; DuitNow QR (Tab Settings)
              </h2>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              <div className="md:col-span-3">
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Banner Hebahan (Announcement_Banner)
                </label>
                <input
                  type="text"
                  value={settingsDraft.Announcement_Banner}
                  onChange={(e) =>
                    setSettingsDraft((p) => ({
                      ...p,
                      Announcement_Banner: e.target.value,
                    }))
                  }
                  className="glass-input w-full rounded-xl px-3.5 py-2 text-sm"
                />
              </div>
              <div className="md:col-span-2">
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  URL Gambar QR DuitNow (DuitNow_QR_Image_URL)
                </label>
                <input
                  type="text"
                  value={settingsDraft.DuitNow_QR_Image_URL}
                  onChange={(e) =>
                    setSettingsDraft((p) => ({
                      ...p,
                      DuitNow_QR_Image_URL: e.target.value,
                    }))
                  }
                  placeholder="https://drive.google.com/uc?id=..."
                  className="glass-input w-full rounded-xl px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Emel Admin (Dipisahkan koma)
                </label>
                <input
                  type="text"
                  value={settingsDraft.Admin_Emails}
                  onChange={(e) =>
                    setSettingsDraft((p) => ({ ...p, Admin_Emails: e.target.value }))
                  }
                  className="glass-input w-full rounded-xl px-3.5 py-2 text-sm"
                />
              </div>
              <div className="md:col-span-3">
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Pautan Jemputan Komuniti Rasmi (Telegram / WhatsApp)
                </label>
                <input
                  type="url"
                  value={settingsDraft.WhatsApp_Group_URL}
                  onChange={(e) =>
                    setSettingsDraft((p) => ({ ...p, WhatsApp_Group_URL: e.target.value }))
                  }
                  placeholder="https://t.me/+... atau https://chat.whatsapp.com/..."
                  className="glass-input w-full rounded-xl px-3.5 py-2 text-sm"
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  Jika diisi, butang &quot;Sertai Group Komuniti&quot; akan dipaparkan dalam Portal Pelajar Aktif dan pilihan &quot;Hantar Jemputan&quot; akan muncul selepas kelulusan Admin.
                </p>
              </div>
              <div className="md:col-span-3">
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  No. WhatsApp / Pautan Hubungi Cikgu Hafreez (Contact_WhatsApp)
                </label>
                <input
                  type="text"
                  value={settingsDraft.Contact_WhatsApp}
                  onChange={(e) =>
                    setSettingsDraft((p) => ({ ...p, Contact_WhatsApp: e.target.value }))
                  }
                  placeholder="Contoh: 0123456789 atau https://wa.me/amierulhafreez"
                  className="glass-input w-full rounded-xl px-3.5 py-2 text-sm"
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  Digunakan untuk butang &quot;Hubungi Cikgu (WhatsApp)&quot; di seluruh web. Jika dibiarkan kosong, pautan lalai https://wa.me/amierulhafreez digunakan.
                </p>
              </div>
            </div>
            <div className="mt-4 flex justify-end">
              <button
                type="submit"
                disabled={savingSettings}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0F172A] px-5 py-2.5 text-xs font-bold text-white hover:bg-slate-800"
              >
                <Save className="h-3.5 w-3.5" />
                {savingSettings ? 'Menyimpan...' : 'Simpan Tetapan'}
              </button>
            </div>
          </form>

          {/* Pengurusan Siri Pembelajaran (Tambah, Edit & Buang) */}
          <section className="glass-card p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Layers className="h-5 w-5 text-[#2563EB]" />
                <div>
                  <h2 className="text-lg font-extrabold text-[#0F172A]">
                    Pengurusan Siri Pembelajaran
                  </h2>
                  <p className="text-xs text-slate-500">
                    Tambah, sunting status (Dibuka/Akan Datang), atau buang siri terus dari web.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={openNewSeriesModal}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-blue-700"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah Siri Baharu
              </button>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              {catalog.map((series) => (
                <div
                  key={series.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white/85 p-4 shadow-xs"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-lg bg-[#0F172A] px-2.5 py-0.5 font-mono text-xs font-extrabold text-[#F59E0B]">
                        {series.code}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          series.status === 'open'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {series.status === 'open' ? 'Dibuka' : 'Akan Datang'}
                      </span>
                    </div>
                    <h3 className="mt-2 text-sm font-extrabold text-[#0F172A]">
                      {series.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-600">{series.subtitle}</p>
                    <p className="mt-2 font-mono text-[11px] text-slate-500">
                      {series.sessionNos.length} Sesi • {series.timeSlot}
                    </p>
                  </div>

                  <div className="mt-3 flex justify-end gap-2 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => openEditSeriesModal(series)}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit Siri
                    </button>
                    {catalog.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteSeriesClick(series)}
                        className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-[#DC2626] hover:bg-red-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Buang
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Header Bar Pengurusan Sesi */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-[#0F172A]">
                Pengurusan Sesi &amp; Pautan ({filteredSessions.length} Sesi)
              </h2>
              <p className="text-xs text-slate-500">
                Tambah sesi baharu, sunting tajuk/bab, pautan Meet, PDF atau padam sesi.
              </p>
            </div>
            <button
              type="button"
              onClick={openNewSessionModal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F172A] px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Sesi Baharu
            </button>
          </div>

          {/* Sessions Link Manager */}
          <div className="grid gap-4 lg:grid-cols-2">
            {filteredSessions.map((session) => {
              const draft = sessionDrafts[session.Session_No] || session;
              const sessionSeries = getSeriesForSession(session.Session_No, catalog);
              return (
                <div key={session.Session_No} className="glass-card p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {sessionSeries && (
                          <span className="rounded bg-[#0F172A] px-2 py-0.5 font-mono text-[10px] font-extrabold text-[#F59E0B]">
                            {sessionSeries.code}
                          </span>
                        )}
                        <span className="font-mono text-xs font-extrabold text-[#2563EB]">
                          {session.Session_No === 99
                            ? 'SESI KHAS'
                            : `SESI ${String(getDisplaySessionNo(sessionSeries, session.Session_No)).padStart(2, '0')}`}{' '}
                          •{' '}
                          {session.Chapter}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                            (session.occupiedSeats || 0) >= (session.maxSeats || 90)
                              ? 'bg-red-100 text-[#DC2626]'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {session.occupiedSeats ?? 0}/{session.maxSeats ?? 90} slot
                        </span>
                        {(() => {
                          const mCount = parseSessionMaterials(draft.Worksheet_PDF_URL).length;
                          const aCount = parseSessionMaterials(draft.Answer_PDF_URL).length;
                          if (mCount > 0 || aCount > 0) {
                            return (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                                <CheckCircle2 className="h-3 w-3" />
                                {mCount} Bahan{aCount > 0 ? ` • ${aCount} Skema` : ''}
                              </span>
                            );
                          }
                          return (
                            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-500">
                              Tiada Bahan
                            </span>
                          );
                        })()}
                      </div>
                      <h3 className="text-base font-extrabold text-[#0F172A]">
                        {session.Topic_Title}
                      </h3>
                    </div>

                    <button
                      type="button"
                      disabled={savingSessionNo === session.Session_No}
                      onClick={() => handleToggleLiveQuick(session)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
                        session.Is_Live_Open
                          ? 'bg-[#DC2626] text-white shadow-sm'
                          : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <Radio className="h-3.5 w-3.5" />
                      {session.Is_Live_Open ? 'LIVE DIBUKA' : 'LIVE DITUTUP'}
                    </button>
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[11px] font-bold text-slate-600">
                        Tarikh
                      </label>
                      <input
                        type="text"
                        value={draft.Date}
                        onChange={(e) =>
                          handleSessionFieldChange(
                            session.Session_No,
                            'Date',
                            e.target.value,
                          )
                        }
                        className="glass-input w-full rounded-xl px-3 py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-bold text-slate-600">
                        Slot Masa
                      </label>
                      <input
                        type="text"
                        value={draft.Time_Slot}
                        onChange={(e) =>
                          handleSessionFieldChange(
                            session.Session_No,
                            'Time_Slot',
                            e.target.value,
                          )
                        }
                        className="glass-input w-full rounded-xl px-3 py-1.5 text-xs"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-[11px] font-bold text-slate-600">
                        Pautan Google Meet (Disembunyikan daripada paparan awam)
                      </label>
                      <input
                        type="url"
                        value={draft.Meet_URL}
                        onChange={(e) =>
                          handleSessionFieldChange(
                            session.Session_No,
                            'Meet_URL',
                            e.target.value,
                          )
                        }
                        className="glass-input w-full rounded-xl px-3 py-1.5 font-mono text-xs"
                      />
                    </div>
                    <div>
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <label className="text-[11px] font-bold text-slate-600">
                          Bahan Sesi / Modul (Maks 50MB/fail)
                        </label>
                        <label className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1 text-[10px] font-bold text-[#2563EB] hover:bg-blue-100">
                          <UploadCloud className="h-3 w-3" />
                          {uploadingPdfKey === `${session.Session_No}-module`
                            ? `Memuat naik${uploadProgress !== null ? ` (${uploadProgress}%)` : '...'}`
                            : '+ Muat Naik Fail'}
                          <input
                            type="file"
                            multiple
                            accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.zip"
                            disabled={uploadingPdfKey === `${session.Session_No}-module`}
                            onChange={(e) => {
                              handleUploadSessionPdf(
                                session.Session_No,
                                'module',
                                e.target.files,
                              );
                              e.target.value = '';
                            }}
                            className="hidden"
                          />
                        </label>
                      </div>
                      {(() => {
                        const mats = parseSessionMaterials(draft.Worksheet_PDF_URL);
                        if (mats.length === 0) {
                          return (
                            <p className="mb-1.5 rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-[11px] text-slate-400">
                              Belum ada fail bahan dimuat naik.
                            </p>
                          );
                        }
                        return (
                          <div className="mb-1.5 space-y-1.5">
                            <p className="text-[10px] font-bold text-emerald-700">
                              ✓ {mats.length} fail bahan dimuat naik:
                            </p>
                            {mats.map((mat, idx) => {
                              const isEditingThis =
                                editingMaterial?.sessionNo === session.Session_No &&
                                editingMaterial?.fieldName === 'Worksheet_PDF_URL' &&
                                editingMaterial?.index === idx;
                              if (isEditingThis && editingMaterial) {
                                return (
                                  <div
                                    key={`${mat.url}-${idx}`}
                                    className="space-y-1.5 rounded-lg border border-blue-300 bg-blue-50/80 p-2 text-[11px]"
                                  >
                                    <input
                                      type="text"
                                      value={editingMaterial.name}
                                      onChange={(e) =>
                                        setEditingMaterial({
                                          ...editingMaterial,
                                          name: e.target.value,
                                        })
                                      }
                                      placeholder="Nama fail paparan"
                                      className="glass-input w-full rounded-lg px-2 py-1 text-xs"
                                    />
                                    <input
                                      type="url"
                                      value={editingMaterial.url}
                                      onChange={(e) =>
                                        setEditingMaterial({
                                          ...editingMaterial,
                                          url: e.target.value,
                                        })
                                      }
                                      placeholder="URL fail"
                                      className="glass-input w-full rounded-lg px-2 py-1 text-xs"
                                    />
                                    <div className="flex justify-end gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => setEditingMaterial(null)}
                                        className="rounded-lg border border-slate-300 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-50"
                                      >
                                        Batal
                                      </button>
                                      <button
                                        type="button"
                                        onClick={handleSaveEditedMaterial}
                                        className="rounded-lg bg-[#2563EB] px-2.5 py-0.5 text-[10px] font-bold text-white hover:bg-blue-700"
                                      >
                                        Simpan
                                      </button>
                                    </div>
                                  </div>
                                );
                              }
                              return (
                                <div
                                  key={`${mat.url}-${idx}`}
                                  className="flex items-center justify-between gap-1.5 rounded-lg border border-blue-200/80 bg-blue-50/70 px-2.5 py-1.5 text-[11px]"
                                >
                                  <a
                                    href={mat.url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="min-w-0 flex-1 truncate font-semibold text-blue-700 hover:underline"
                                  >
                                    {mat.name}
                                  </a>
                                  <div className="flex shrink-0 items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setEditingMaterial({
                                          sessionNo: session.Session_No,
                                          fieldName: 'Worksheet_PDF_URL',
                                          index: idx,
                                          name: mat.name,
                                          url: mat.url,
                                        })
                                      }
                                      title="Edit nama atau pautan fail"
                                      className="rounded p-1 text-slate-500 hover:bg-blue-100 hover:text-blue-700"
                                    >
                                      <Edit3 className="h-3 w-3" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleRemoveSessionMaterial(
                                          session.Session_No,
                                          'Worksheet_PDF_URL',
                                          idx,
                                        )
                                      }
                                      title="Padam fail"
                                      className="rounded p-1 text-slate-500 hover:bg-red-100 hover:text-red-600"
                                    >
                                      <Trash2 className="h-3 w-3" />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        );
                      })()}
                      <div className="flex gap-1.5">
                        <input
                          type="url"
                          value={manualMaterialUrl[`${session.Session_No}-Worksheet_PDF_URL`] || ''}
                          onChange={(e) =>
                            setManualMaterialUrl((prev) => ({
                              ...prev,
                              [`${session.Session_No}-Worksheet_PDF_URL`]: e.target.value,
                            }))
                          }
                          placeholder="Atau tampal pautan Drive/URL manual..."
                          className="glass-input w-full rounded-xl px-3 py-1.5 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            handleAddManualMaterialUrl(
                              session.Session_No,
                              'Worksheet_PDF_URL',
                            )
                          }
                          className="shrink-0 rounded-xl bg-slate-800 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-slate-700"
                        >
                          Tambah
                        </button>
                      </div>
                    </div>
                    <div>
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <label className="text-[11px] font-bold text-slate-600">
                          Skema Jawapan / Lampiran (Maks 50MB/fail)
                        </label>
                        <label className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-800 hover:bg-amber-100">
                          <UploadCloud className="h-3 w-3" />
                          {uploadingPdfKey === `${session.Session_No}-answer`
                            ? `Memuat naik${uploadProgress !== null ? ` (${uploadProgress}%)` : '...'}`
                            : '+ Muat Naik Fail'}
                          <input
                            type="file"
                            multiple
                            accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.zip"
                            disabled={uploadingPdfKey === `${session.Session_No}-answer`}
                            onChange={(e) => {
                              handleUploadSessionPdf(
                                session.Session_No,
                                'answer',
                                e.target.files,
                              );
                              e.target.value = '';
                            }}
                            className="hidden"
                          />
                        </label>
                      </div>
                      {(() => {
                        const mats = parseSessionMaterials(draft.Answer_PDF_URL);
                        if (mats.length === 0) {
                          return (
                            <p className="mb-1.5 rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-[11px] text-slate-400">
                              Belum ada fail skema dimuat naik.
                            </p>
                          );
                        }
                        return (
                          <div className="mb-1.5 space-y-1.5">
                            <p className="text-[10px] font-bold text-emerald-700">
                              ✓ {mats.length} fail skema dimuat naik:
                            </p>
                            {mats.map((mat, idx) => {
                              const isEditingThis =
                                editingMaterial?.sessionNo === session.Session_No &&
                                editingMaterial?.fieldName === 'Answer_PDF_URL' &&
                                editingMaterial?.index === idx;
                              if (isEditingThis && editingMaterial) {
                                return (
                                  <div
                                    key={`${mat.url}-${idx}`}
                                    className="space-y-1.5 rounded-lg border border-amber-300 bg-amber-50/90 p-2 text-[11px]"
                                  >
                                    <input
                                      type="text"
                                      value={editingMaterial.name}
                                      onChange={(e) =>
                                        setEditingMaterial({
                                          ...editingMaterial,
                                          name: e.target.value,
                                        })
                                      }
                                      placeholder="Nama fail paparan"
                                      className="glass-input w-full rounded-lg px-2 py-1 text-xs"
                                    />
                                    <input
                                      type="url"
                                      value={editingMaterial.url}
                                      onChange={(e) =>
                                        setEditingMaterial({
                                          ...editingMaterial,
                                          url: e.target.value,
                                        })
                                      }
                                      placeholder="URL fail"
                                      className="glass-input w-full rounded-lg px-2 py-1 text-xs"
                                    />
                                    <div className="flex justify-end gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => setEditingMaterial(null)}
                                        className="rounded-lg border border-slate-300 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-50"
                                      >
                                        Batal
                                      </button>
                                      <button
                                        type="button"
                                        onClick={handleSaveEditedMaterial}
                                        className="rounded-lg bg-amber-600 px-2.5 py-0.5 text-[10px] font-bold text-white hover:bg-amber-700"
                                      >
                                        Simpan
                                      </button>
                                    </div>
                                  </div>
                                );
                              }
                              return (
                                <div
                                  key={`${mat.url}-${idx}`}
                                  className="flex items-center justify-between gap-1.5 rounded-lg border border-amber-200/80 bg-amber-50/70 px-2.5 py-1.5 text-[11px]"
                                >
                                  <a
                                    href={mat.url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="min-w-0 flex-1 truncate font-semibold text-amber-900 hover:underline"
                                  >
                                    {mat.name}
                                  </a>
                                  <div className="flex shrink-0 items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setEditingMaterial({
                                          sessionNo: session.Session_No,
                                          fieldName: 'Answer_PDF_URL',
                                          index: idx,
                                          name: mat.name,
                                          url: mat.url,
                                        })
                                      }
                                      title="Edit nama atau pautan fail"
                                      className="rounded p-1 text-slate-500 hover:bg-amber-100 hover:text-amber-800"
                                    >
                                      <Edit3 className="h-3 w-3" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleRemoveSessionMaterial(
                                          session.Session_No,
                                          'Answer_PDF_URL',
                                          idx,
                                        )
                                      }
                                      title="Padam fail"
                                      className="rounded p-1 text-slate-500 hover:bg-red-100 hover:text-red-600"
                                    >
                                      <Trash2 className="h-3 w-3" />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        );
                      })()}
                      <div className="flex gap-1.5">
                        <input
                          type="url"
                          value={manualMaterialUrl[`${session.Session_No}-Answer_PDF_URL`] || ''}
                          onChange={(e) =>
                            setManualMaterialUrl((prev) => ({
                              ...prev,
                              [`${session.Session_No}-Answer_PDF_URL`]: e.target.value,
                            }))
                          }
                          placeholder="Atau tampal pautan skema manual..."
                          className="glass-input w-full rounded-xl px-3 py-1.5 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            handleAddManualMaterialUrl(
                              session.Session_No,
                              'Answer_PDF_URL',
                            )
                          }
                          className="shrink-0 rounded-xl bg-slate-800 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-slate-700"
                        >
                          Tambah
                        </button>
                      </div>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-[11px] font-bold text-slate-600">
                        Bab / Topik Ringkas
                      </label>
                      <div className="grid gap-2 sm:grid-cols-3">
                        <input
                          type="text"
                          value={draft.Chapter}
                          onChange={(e) =>
                            handleSessionFieldChange(
                              session.Session_No,
                              'Chapter',
                              e.target.value,
                            )
                          }
                          placeholder="Bab 2.1"
                          className="glass-input w-full rounded-xl px-3 py-1.5 text-xs"
                        />
                        <input
                          type="text"
                          value={draft.Topic_Title}
                          onChange={(e) =>
                            handleSessionFieldChange(
                              session.Session_No,
                              'Topic_Title',
                              e.target.value,
                            )
                          }
                          placeholder="Tajuk Sesi"
                          className="glass-input w-full rounded-xl px-3 py-1.5 text-xs sm:col-span-2"
                        />
                      </div>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-[11px] font-bold text-slate-600">
                        URL Rakaman Google Drive
                      </label>
                      <input
                        type="url"
                        value={draft.Recording_Drive_URL}
                        onChange={(e) =>
                          handleSessionFieldChange(
                            session.Session_No,
                            'Recording_Drive_URL',
                            e.target.value,
                          )
                        }
                        placeholder="https://drive.google.com/file/d/..."
                        className="glass-input w-full rounded-xl px-3 py-1.5 text-xs"
                      />
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      disabled={savingSessionNo === session.Session_No}
                      onClick={() => handleDeleteSessionClick(session.Session_No)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-[#DC2626] hover:bg-red-100 disabled:opacity-60"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Buang Sesi
                    </button>
                    <button
                      type="button"
                      disabled={savingSessionNo === session.Session_No}
                      onClick={() => handleSaveSession(session.Session_No)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-60"
                    >
                      <Save className="h-3.5 w-3.5" />
                      {savingSessionNo === session.Session_No
                        ? 'Menyimpan...'
                        : `Simpan Sesi ${session.Session_No}`}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: ATTENDANCE ROSTER & CSV EXPORT */}
      {activeTab === 'attendance' && (
        <section className="glass-card overflow-hidden p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-[#0F172A]">
                Rekod Kehadiran Pelajar ({filteredAttendance.length} rekod)
              </h2>
              <p className="text-xs text-slate-500">
                Direkod automatik apabila pelajar klik &ldquo;Masuk Kelas Google Meet&rdquo;
                atau &ldquo;Tonton Rakaman Ulangan&rdquo;.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={attendanceSessionFilter}
                onChange={(e) => setAttendanceSessionFilter(e.target.value)}
                className="glass-input rounded-xl px-3 py-2 text-xs font-bold"
              >
                <option value="all">Semua Sesi (1–{data.sessions.length})</option>
                {data.sessions.map((s) => (
                  <option key={s.Session_No} value={String(s.Session_No)}>
                    {s.Session_No === 99 ? 'Sesi Khas' : `Sesi ${s.Session_No}`}
                  </option>
                ))}
              </select>

              <select
                value={attendanceTypeFilter}
                onChange={(e) => setAttendanceTypeFilter(e.target.value)}
                className="glass-input rounded-xl px-3 py-2 text-xs font-bold"
              >
                <option value="all">Semua Jenis</option>
                <option value="Live">Live Sahaja</option>
                <option value="Recording">Rakaman Sahaja</option>
              </select>

              <button
                type="button"
                onClick={handleExportAttendanceCsv}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F172A] px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
              >
                <Download className="h-3.5 w-3.5 text-[#F59E0B]" />
                Eksport CSV
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-3 pr-4">ID Rekod</th>
                  <th className="py-3 pr-4">Sesi</th>
                  <th className="py-3 pr-4">Nama Pelajar</th>
                  <th className="py-3 pr-4">Emel Gmail</th>
                  <th className="py-3 pr-4">Jenis Kehadiran</th>
                  <th className="py-3">Masa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70">
                {filteredAttendance.map((rec) => (
                  <tr key={rec.Record_ID} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-4 font-mono text-xs text-slate-500">
                      {rec.Record_ID}
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs font-bold text-[#0F172A]">
                      Sesi {rec.Session_No}
                    </td>
                    <td className="py-3 pr-4 font-semibold text-[#0F172A]">
                      {rec.Student_Name}
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-600">{rec.Student_Gmail}</td>
                    <td className="py-3 pr-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          rec.Attendance_Type === 'Live'
                            ? 'bg-blue-100 text-[#2563EB]'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {rec.Attendance_Type === 'Live' ? 'Live' : 'Rakaman'}
                      </span>
                    </td>
                    <td className="py-3 font-mono text-xs text-slate-500">
                      {new Date(rec.Timestamp).toLocaleString('ms-MY')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Modal: Edit Unlocked Sessions */}
      {editingStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="glass-card relative w-full max-w-md p-6">
            <button
              type="button"
              onClick={() => setEditingStudent(null)}
              className="absolute right-4 top-4 rounded-full p-1.5 text-slate-500 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>

            <h3 className="text-lg font-extrabold text-[#0F172A]">
              Ubah Akses Sesi Pelajar
            </h3>
            <p className="mt-1 text-xs text-slate-600">
              {editingStudent.Full_Name} ({editingStudent.Student_ID})
            </p>

            <div className="mt-4 grid grid-cols-3 gap-2">
              {data.sessions
                .filter((s) =>
                  isSessionInSeries(resolveStudentSeriesId(editingStudent, catalog), s.Session_No, catalog),
                )
                .map((s) => {
                const n = s.Session_No;
                const active = editSessions.includes(n);
                return (
                  <button
                    key={n}
                    type="button"
                    onClick={() =>
                      setEditSessions((prev) =>
                        prev.includes(n)
                          ? prev.filter((x) => x !== n)
                          : [...prev, n].sort((a, b) => a - b),
                      )
                    }
                    className={`rounded-xl py-2.5 font-mono text-xs font-bold transition ${
                      active
                        ? 'bg-[#2563EB] text-white'
                        : 'border border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    {n === 99 ? 'Sesi Khas' : `Sesi ${n}`}
                  </button>
                );
              })}
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingStudent(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={savingStudentId === editingStudent.Student_ID}
                onClick={handleSaveEditedSessions}
                className="rounded-xl bg-[#0F172A] px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
              >
                Simpan Perubahan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Tambah / Edit Siri */}
      {seriesModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <form onSubmit={handleSaveSeriesForm} className="glass-card relative w-full max-w-lg p-6">
            <button
              type="button"
              onClick={() => setSeriesModalOpen(false)}
              className="absolute right-4 top-4 rounded-full p-1.5 text-slate-500 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>

            <h3 className="text-lg font-extrabold text-[#0F172A]">
              {editingSeriesId ? 'Edit Maklumat Siri' : 'Tambah Siri Pembelajaran Baharu'}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Perubahan akan terus disimpan dalam Google Sheets &amp; dipaparkan di laman utama.
            </p>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Kod Siri *</label>
                <input
                  type="text"
                  required
                  value={seriesForm.code}
                  onChange={(e) => setSeriesForm((p) => ({ ...p, code: e.target.value }))}
                  placeholder="SIRI 03"
                  className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Status</label>
                <select
                  value={seriesForm.status}
                  onChange={(e) =>
                    setSeriesForm((p) => ({
                      ...p,
                      status: e.target.value as 'open' | 'coming_soon',
                    }))
                  }
                  className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                >
                  <option value="open">Dibuka (Pendaftaran Aktif)</option>
                  <option value="coming_soon">Akan Datang</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-slate-700">Tajuk Siri *</label>
                <input
                  type="text"
                  required
                  value={seriesForm.title}
                  onChange={(e) => setSeriesForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="Contoh: Siri Asid, Bes & Garam"
                  className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-slate-700">Penerangan Ringkas</label>
                <input
                  type="text"
                  value={seriesForm.subtitle}
                  onChange={(e) => setSeriesForm((p) => ({ ...p, subtitle: e.target.value }))}
                  placeholder="Tingkatan 4: Bab 6 & Bab 7"
                  className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Sasaran Pelajar</label>
                <input
                  type="text"
                  value={seriesForm.targetAudience}
                  onChange={(e) =>
                    setSeriesForm((p) => ({ ...p, targetAudience: e.target.value }))
                  }
                  className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Slot Masa</label>
                <input
                  type="text"
                  value={seriesForm.timeSlot}
                  onChange={(e) => setSeriesForm((p) => ({ ...p, timeSlot: e.target.value }))}
                  className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                />
              </div>
              {!editingSeriesId && (
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Bilangan Sesi Dijangka
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={seriesForm.sessionCount}
                    onChange={(e) =>
                      setSeriesForm((p) => ({ ...p, sessionCount: Number(e.target.value) || 1 }))
                    }
                    className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                  />
                </div>
              )}
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSeriesModalOpen(false)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingSeries}
                className="rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {savingSeries ? 'Menyimpan...' : editingSeriesId ? 'Simpan Siri' : 'Tambah Siri'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Tambah Sesi Baharu */}
      {sessionModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <form onSubmit={handleCreateSessionForm} className="glass-card relative w-full max-w-lg p-6">
            <button
              type="button"
              onClick={() => setSessionModalOpen(false)}
              className="absolute right-4 top-4 rounded-full p-1.5 text-slate-500 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>

            <h3 className="text-lg font-extrabold text-[#0F172A]">Tambah Sesi Baharu</h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Nombor sesi akan dijana secara automatik di dalam siri yang dipilih.
            </p>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-slate-700">Pilih Siri *</label>
                <select
                  value={newSessionForm.seriesId}
                  onChange={(e) =>
                    setNewSessionForm((p) => ({ ...p, seriesId: e.target.value }))
                  }
                  className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                >
                  {catalog.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code} — {s.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Bab *</label>
                <input
                  type="text"
                  required
                  value={newSessionForm.Chapter}
                  onChange={(e) => setNewSessionForm((p) => ({ ...p, Chapter: e.target.value }))}
                  placeholder="Contoh: Bab 4.1"
                  className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Tarikh</label>
                <input
                  type="text"
                  value={newSessionForm.Date}
                  onChange={(e) => setNewSessionForm((p) => ({ ...p, Date: e.target.value }))}
                  placeholder="Contoh: 28 Dis 2026"
                  className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-slate-700">Tajuk Topik *</label>
                <input
                  type="text"
                  required
                  value={newSessionForm.Topic_Title}
                  onChange={(e) =>
                    setNewSessionForm((p) => ({ ...p, Topic_Title: e.target.value }))
                  }
                  placeholder="Contoh: Perkembangan Jadual Berkala Unsur"
                  className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Slot Masa</label>
                <input
                  type="text"
                  value={newSessionForm.Time_Slot}
                  onChange={(e) => setNewSessionForm((p) => ({ ...p, Time_Slot: e.target.value }))}
                  className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  URL Google Meet (Pilihan)
                </label>
                <input
                  type="url"
                  value={newSessionForm.Meet_URL}
                  onChange={(e) => setNewSessionForm((p) => ({ ...p, Meet_URL: e.target.value }))}
                  placeholder="https://meet.google.com/..."
                  className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSessionModalOpen(false)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={creatingSession}
                className="rounded-xl bg-[#0F172A] px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-60"
              >
                {creatingSession ? 'Menambah...' : 'Tambah Sesi'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Edit Maklumat Pelajar */}
      {editingProfileStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <form onSubmit={handleSaveEditedProfile} className="glass-card relative w-full max-w-lg p-6">
            <button
              type="button"
              onClick={() => setEditingProfileStudent(null)}
              className="absolute right-4 top-4 rounded-full p-1.5 text-slate-500 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>

            <h3 className="text-lg font-extrabold text-[#0F172A]">
              Edit Maklumat Pelajar
            </h3>
            <p className="mt-0.5 font-mono text-xs text-slate-500">
              {editingProfileStudent.Student_ID} • Perubahan disimpan terus ke Google Sheets
            </p>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Nama Penuh Pelajar *
                </label>
                <input
                  type="text"
                  required
                  value={profileForm.Full_Name}
                  onChange={(e) =>
                    setProfileForm((p) => ({ ...p, Full_Name: e.target.value.toUpperCase() }))
                  }
                  className="glass-input w-full rounded-xl px-3 py-2 text-sm uppercase"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Emel Gmail Pelajar *
                </label>
                <input
                  type="email"
                  required
                  value={profileForm.Student_Gmail}
                  onChange={(e) => setProfileForm((p) => ({ ...p, Student_Gmail: e.target.value }))}
                  className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Tingkatan *
                </label>
                <select
                  value={profileForm.Form_Level}
                  onChange={(e) =>
                    setProfileForm((p) => ({ ...p, Form_Level: e.target.value as FormLevel }))
                  }
                  className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                >
                  <option value="F3">Tingkatan 3</option>
                  <option value="F4">Tingkatan 4</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Nama Sekolah *
                </label>
                <input
                  type="text"
                  required
                  value={profileForm.School_Name}
                  onChange={(e) =>
                    setProfileForm((p) => ({ ...p, School_Name: e.target.value.toUpperCase() }))
                  }
                  className="glass-input w-full rounded-xl px-3 py-2 text-sm uppercase"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Nama Ibu / Bapa / Waris
                </label>
                <input
                  type="text"
                  value={profileForm.Parent_Name}
                  onChange={(e) => setProfileForm((p) => ({ ...p, Parent_Name: e.target.value }))}
                  className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  No. WhatsApp Waris *
                </label>
                <input
                  type="text"
                  required
                  value={profileForm.Parent_WhatsApp}
                  onChange={(e) =>
                    setProfileForm((p) => ({ ...p, Parent_WhatsApp: e.target.value }))
                  }
                  className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Label Pakej Dipilih
                </label>
                <input
                  type="text"
                  value={profileForm.Selected_Package}
                  onChange={(e) =>
                    setProfileForm((p) => ({ ...p, Selected_Package: e.target.value }))
                  }
                  className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Akses VIP Nota Kimia (notakimia.cikguhafreez.my)
                </label>
                <select
                  value={profileForm.NotaKimia_VIP}
                  onChange={(e) =>
                    setProfileForm((p) => ({ ...p, NotaKimia_VIP: e.target.value }))
                  }
                  className="glass-input w-full rounded-xl px-3 py-2 text-sm font-semibold"
                >
                  <option value="">Auto (Pakej Penuh Siri 01 sahaja)</option>
                  <option value="TRUE">⭐ Aktifkan VIP Khas (Mana-mana Siri/Sesi)</option>
                  <option value="FALSE">Nyahaktif VIP</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Status Kewangan / Rekod Yuran
                </label>
                <select
                  value={profileForm.Is_Sponsored}
                  onChange={(e) =>
                    setProfileForm((p) => ({ ...p, Is_Sponsored: e.target.value }))
                  }
                  className="glass-input w-full rounded-xl px-3 py-2 text-sm font-semibold"
                >
                  <option value="">Berbayar Normal (Dikira dalam Jumlah Kutipan)</option>
                  <option value="TRUE">
                    ♥ Sumbangan / Tajaan / Percuma (RM0 — Tidak dikira dalam kutipan)
                  </option>
                </select>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingProfileStudent(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingStudentId === editingProfileStudent.Student_ID}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" />
                {savingStudentId === editingProfileStudent.Student_ID
                  ? 'Menyimpan...'
                  : 'Simpan Maklumat'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Hantar Jemputan Group Selepas Approve */}
      {approvedInviteStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="glass-card relative w-full max-w-md p-6">
            <button
              type="button"
              onClick={() => setApprovedInviteStudent(null)}
              className="absolute right-4 top-4 rounded-full p-1.5 text-slate-500 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-[#0F172A]">
                  Akses Portal Diaktifkan!
                </h3>
                <p className="text-xs text-slate-500">
                  {approvedInviteStudent.Full_Name} ({approvedInviteStudent.Student_ID})
                </p>
              </div>
            </div>

            {(() => {
              const sSeries = getSeriesById(
                resolveStudentSeriesId(approvedInviteStudent, catalog),
                catalog,
              );
              const groupUrl = data.settings.WhatsApp_Group_URL || '';
              const inviteMessage = [
                `Salam sejahtera ${approvedInviteStudent.Parent_Name || 'Tuan/Puan'},`,
                ``,
                `Pendaftaran *${approvedInviteStudent.Full_Name}* untuk *${sSeries.code} (${sSeries.title})* telah disahkan dan diaktifkan! 🎉`,
                ``,
                `📌 *Log Masuk Portal Pelajar:* https://akademikimia.cikguhafreez.my/portal`,
                `(Gunakan emel: ${approvedInviteStudent.Student_Gmail})`,
                ...(groupUrl
                  ? [
                      ``,
                      `💬 *Sertai Group Komuniti Rasmi Akademi Kimia:* ${groupUrl}`,
                    ]
                  : []),
                ``,
                `Terima kasih! — Cikgu Hafreez`,
              ].join('\n');

              const waHref = toWhatsAppLink(approvedInviteStudent.Parent_WhatsApp, inviteMessage);

              return (
                <div className="mt-4 space-y-4">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/90 p-3 text-xs leading-relaxed text-slate-700 whitespace-pre-line">
                    {inviteMessage}
                  </div>

                  <div className="flex flex-col gap-2 sm:flex-row">
                    {waHref && (
                      <a
                        href={waHref}
                        target="_blank"
                        rel="noreferrer"
                        onClick={() => setApprovedInviteStudent(null)}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
                      >
                        <MessageCircle className="h-4 w-4" />
                        Hantar ke WhatsApp Waris
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        await navigator.clipboard.writeText(inviteMessage);
                        showToast('Mesej jemputan berjaya disalin!', 'success');
                      }}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Salin Mesej
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </main>
  );
}
