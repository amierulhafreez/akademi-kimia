import { jsPDF } from 'jspdf';
import type { StudentRecord } from '../types';

function computeSerialHash(studentId: string, email: string): string {
  const input = `${studentId}:${email.toLowerCase()}:2026`;
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36).toUpperCase().padStart(6, '0').slice(0, 6);
}

async function loadImageAsDataUrl(url: string): Promise<string | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Gagal membaca imej.'));
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

function resolveSeriesTitle(selectedPackage: string): {
  headerTag: string;
  programTitle: string;
  programSubtitle: string;
} {
  const pkg = String(selectedPackage || '').toLowerCase();
  if (pkg.includes('siri khas') || pkg.includes('sesi khas')) {
    return {
      headerTag: 'KIMIA KSSM  |  SIRI KHAS',
      programTitle: 'Siri Khas: Sesi Khas & Ujian Lengkap Sistem',
      programSubtitle: 'Sesi Pecutan Kimia KSSM Bersama Cikgu Hafreez',
    };
  }
  return {
    headerTag: 'KIMIA KSSM  |  BAB 2 & BAB 3',
    programTitle: 'Siri Persediaan Tingkatan 4 & Ulangkaji Tingkatan 5',
    programSubtitle: 'Bengkel Intensif Kimia KSSM (Bab 2 & Bab 3)',
  };
}

export async function generateCertificatePdf(
  student: StudentRecord,
  attendedCount: number,
  totalSessions = 6,
): Promise<string> {
  const [logoDataUrl, signatureDataUrl] = await Promise.all([
    loadImageAsDataUrl('/icon-192.png'),
    loadImageAsDataUrl('/signature-hafreez.png'),
  ]);

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const width = 297;
  const height = 210;
  const { headerTag, programTitle, programSubtitle } = resolveSeriesTitle(
    student.Selected_Package,
  );

  // Crisp White canvas
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, width, height, 'F');

  // Subtle corner soft accent bands
  doc.setFillColor(248, 250, 252);
  doc.rect(13, 25, width - 26, height - 46, 'F');
  doc.setFillColor(255, 255, 255);
  doc.rect(16, 28, width - 32, height - 52, 'F');

  // Top & Bottom Obsidian Bars
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, width, 15, 'F');
  doc.rect(0, height - 11, width, 11, 'F');

  // Outer Amber Gold double border
  doc.setDrawColor(245, 158, 11);
  doc.setLineWidth(1.1);
  doc.rect(10, 21, width - 20, height - 38);

  // Inner Obsidian thin frame
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.35);
  doc.rect(13, 24, width - 26, height - 44);

  // Header bar branding
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('AKADEMI KIMIA  •  AKADEMIKIMIA.CIKGUHAFREEZ.MY', 18, 10);
  doc.setFont('helvetica', 'normal');
  doc.text(headerTag, width - 18, 10, { align: 'right' });

  // Akademi Kimia Logo (Top-left inside frame) & Gold Crest Badge (Center)
  if (logoDataUrl) {
    doc.addImage(logoDataUrl, 'PNG', 21, 28, 22, 22);
  }

  doc.setFillColor(245, 158, 11);
  doc.roundedRect(width / 2 - 42, 30, 84, 8.5, 4.25, 4.25, 'F');
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('PENGHARGAAN RASMI PENYERTAAN', width / 2, 35.6, { align: 'center' });

  // Certificate main title
  doc.setTextColor(15, 23, 42);
  doc.setFont('times', 'bold');
  doc.setFontSize(33);
  doc.text('SIJIL PENYERTAAN', width / 2, 53, { align: 'center' });

  // Subtitle
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11.5);
  doc.setTextColor(71, 85, 105);
  doc.text('Dengan sukacitanya sijil ini dianugerahkan kepada', width / 2, 64, {
    align: 'center',
  });

  // Student Full Name
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(24);
  doc.setTextColor(37, 99, 235);
  doc.text(student.Full_Name.toUpperCase(), width / 2, 78, { align: 'center' });

  // Decorative underline
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.5);
  doc.line(58, 83, width - 58, 83);

  // Form Level & School
  const formLabel = student.Form_Level === 'F3' ? 'Tingkatan 3' : 'Tingkatan 4';
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`${formLabel}  •  ${student.School_Name}`, width / 2, 91, { align: 'center' });

  // Program description & Exact Series Title
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(51, 65, 85);
  doc.text(
    'kerana telah menyertai dan melengkapkan dengan jayanya program bimbingan intensif',
    width / 2,
    102,
    { align: 'center' },
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14.5);
  doc.setTextColor(15, 23, 42);
  doc.text(programTitle, width / 2, 111, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.text(programSubtitle, width / 2, 117.5, { align: 'center' });

  // Attendance pill
  doc.setFillColor(239, 246, 255);
  doc.setDrawColor(191, 219, 254);
  doc.roundedRect(width / 2 - 46, 123, 92, 9.5, 4.75, 4.75, 'FD');
  doc.setTextColor(37, 99, 235);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text(`Rekod Kehadiran: ${attendedCount}/${totalSessions} Sesi Hadir`, width / 2, 129.3, {
    align: 'center',
  });

  // Serial number & Date (Left)
  const serialNo = `AK-2026-CERT-${student.Student_ID}-${computeSerialHash(
    student.Student_ID,
    student.Student_Gmail,
  )}`;
  const issueDate = new Intl.DateTimeFormat('ms-MY', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(`No. Siri Sijil: ${serialNo}`, 24, 158);
  doc.text(`ID Pelajar: ${student.Student_ID}`, 24, 164.5);
  doc.text(`Tarikh Dikeluarkan: ${issueDate}`, 24, 171);

  // Official Stamp Circle (Center)
  doc.setDrawColor(245, 158, 11);
  doc.setLineWidth(0.9);
  doc.circle(width / 2, 162, 14);
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.35);
  doc.circle(width / 2, 162, 11.5);
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.text('DISAHKAN', width / 2, 160.5, { align: 'center' });
  doc.setTextColor(220, 38, 38);
  doc.text('AKADEMI KIMIA', width / 2, 165, { align: 'center' });

  // Cikgu Hafreez Signature Block (Right)
  const sigX = width - 66;
  if (signatureDataUrl) {
    // 1024x576 aspect ratio -> 44mm wide x 24.75mm tall
    doc.addImage(signatureDataUrl, 'PNG', sigX - 22, 136.5, 44, 24.75);
  }

  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.5);
  doc.line(sigX - 35, 160.5, sigX + 35, 160.5);

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('CIKGU HAFREEZ', sigX, 166.5, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text('Guru Kimia MRSM Bagan Datuk', sigX, 171.5, { align: 'center' });
  doc.text('Pengasas Akademi Kimia', sigX, 176, { align: 'center' });

  // Footer
  doc.setTextColor(226, 232, 240);
  doc.setFontSize(8);
  doc.text(
    'Sijil ini dijana secara automatik oleh Portal Akademi Kimia (akademikimia.cikguhafreez.my).',
    width / 2,
    height - 4,
    { align: 'center' },
  );

  const safeFileName = `Sijil_Akademi_Kimia_${student.Full_Name.replace(/[^a-zA-Z0-9]+/g, '_')}.pdf`;
  doc.save(safeFileName);
  return serialNo;
}
