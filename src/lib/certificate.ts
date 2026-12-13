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

export function generateCertificatePdf(
  student: StudentRecord,
  attendedCount: number,
  totalSessions = 6,
): string {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const width = 297;
  const height = 210;

  // Crisp White canvas
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, width, height, 'F');

  // Subtle corner accent blocks
  doc.setFillColor(15, 23, 42); // Obsidian Black
  doc.rect(0, 0, width, 16, 'F');
  doc.rect(0, height - 12, width, 12, 'F');

  // Outer Amber Gold border
  doc.setDrawColor(245, 158, 11);
  doc.setLineWidth(1.2);
  doc.rect(10, 22, width - 20, height - 40);

  // Inner Obsidian thin frame
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.35);
  doc.rect(13, 25, width - 26, height - 46);

  // Header bar branding
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('AKADEMI KIMIA  •  AKADEMIKIMIA.CIKGUHAFREEZ.MY', 18, 10.5);
  doc.setFont('helvetica', 'normal');
  doc.text('KIMIA KSSM TINGKATAN 4  |  BAB 2 & BAB 3', width - 18, 10.5, { align: 'right' });

  // Gold crest badge
  doc.setFillColor(245, 158, 11);
  doc.roundedRect(width / 2 - 42, 32, 84, 9, 4.5, 4.5, 'F');
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('PENGHARGAAN RASMI PENYERTAAN', width / 2, 38, { align: 'center' });

  // Certificate main title
  doc.setTextColor(15, 23, 42);
  doc.setFont('times', 'bold');
  doc.setFontSize(34);
  doc.text('SIJIL PENYERTAAN', width / 2, 57, { align: 'center' });

  // Subtitle
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.setTextColor(71, 85, 105);
  doc.text('Dengan sukacitanya sijil ini dianugerahkan kepada', width / 2, 69, { align: 'center' });

  // Student Full Name
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(24);
  doc.setTextColor(37, 99, 235); // Royal Blue
  doc.text(student.Full_Name.toUpperCase(), width / 2, 84, { align: 'center' });

  // Decorative underline
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.5);
  doc.line(55, 89, width - 55, 89);

  // Form Level & School
  const formLabel = student.Form_Level === 'F3' ? 'Tingkatan 3' : 'Tingkatan 4';
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text(`${formLabel}  •  ${student.School_Name}`, width / 2, 98, { align: 'center' });

  // Program description
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11.5);
  doc.setTextColor(51, 65, 85);
  doc.text(
    'kerana telah menyertai dan melengkapkan dengan jayanya program bimbingan intensif',
    width / 2,
    111,
    { align: 'center' },
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.text(
    'Bengkel Intensif Cuti Sekolah: Kimia KSSM (Bab 2 & Bab 3)',
    width / 2,
    120,
    { align: 'center' },
  );

  // Attendance pill
  doc.setFillColor(239, 246, 255);
  doc.setDrawColor(191, 219, 254);
  doc.roundedRect(width / 2 - 48, 126, 96, 10, 5, 5, 'FD');
  doc.setTextColor(37, 99, 235);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text(`Rekod Kehadiran: ${attendedCount}/${totalSessions} Sesi Hadir`, width / 2, 132.5, {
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
  doc.text(`ID Pelajar: ${student.Student_ID}`, 24, 164);
  doc.text(`Tarikh Dikeluarkan: ${issueDate}`, 24, 170);

  // Official Stamp Circle (Center)
  doc.setDrawColor(245, 158, 11);
  doc.setLineWidth(0.8);
  doc.circle(width / 2, 163, 14);
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.3);
  doc.circle(width / 2, 163, 11.5);
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.text('DISAHKAN', width / 2, 161.5, { align: 'center' });
  doc.setTextColor(220, 38, 38);
  doc.text('AKADEMI KIMIA', width / 2, 166, { align: 'center' });

  // Cikgu Hafreez Signature Block (Right)
  const sigX = width - 66;
  doc.setDrawColor(37, 99, 235);
  doc.setLineWidth(0.7);
  // Stylized vector signature curve
  doc.line(sigX - 24, 154, sigX - 10, 146);
  doc.line(sigX - 10, 146, sigX - 4, 155);
  doc.line(sigX - 4, 155, sigX + 12, 148);
  doc.line(sigX + 12, 148, sigX + 26, 153);

  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.5);
  doc.line(sigX - 35, 158, sigX + 35, 158);

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('CIKGU HAFREEZ', sigX, 164, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text('Guru Kimia MRSM Bagan Datuk', sigX, 169, { align: 'center' });
  doc.text('Pengasas Akademi Kimia', sigX, 173.5, { align: 'center' });

  // Footer
  doc.setTextColor(226, 232, 240);
  doc.setFontSize(8);
  doc.text(
    'Sijil ini dijana secara automatik oleh Portal Akademi Kimia (akademikimia.cikguhafreez.my).',
    width / 2,
    height - 4.5,
    { align: 'center' },
  );

  const safeFileName = `Sijil_Akademi_Kimia_${student.Full_Name.replace(/[^a-zA-Z0-9]+/g, '_')}.pdf`;
  doc.save(safeFileName);
  return serialNo;
}
