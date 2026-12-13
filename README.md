# Akademi Kimia (`akademikimia.cikguhafreez.my`)

Portal tuisyen dalam talian rasmi dan gerbang kelas **Cikgu Hafreez** (*Guru Kimia MRSM Bagan Datuk*) bagi **Siri Persediaan Tingkatan 4 & Ulangkaji Tingkatan 5 (Bab 2 & Bab 3 Kimia KSSM)**.

Direka dengan antaramuka **Apple Liquid Glass & Bento Grid**, menggunakan **Google Sheets API** sebagai pangkalan data utama (tanpa Google Apps Script), **Google Drive API** untuk penyimpanan resit bayaran DuitNow, dan **Google OAuth 2.0** untuk pengesahan pelajar dan admin.

---

## 1. Struktur Projek

- `src/` — Frontend React + TypeScript + Vite + Tailwind CSS + Framer Motion + jsPDF
  - `src/pages/LandingPage.tsx` — Halaman utama Bento Grid & Kurikulum 10 Sesi
  - `src/pages/StudentPortalPage.tsx` — Portal Pelajar (`/portal`), Smart Attendance Trigger & Auto-Sijil PDF
  - `src/pages/AdminDashboardPage.tsx` — Pusat Kawalan Admin (`/admin`), pengesahan resit & eksport CSV
  - `src/components/EnrollmentModal.tsx` — Pendaftaran pintar, pengiraan harga automatik, DuitNow QR & muat naik resit
- `api/` — Backend API routes serasi Vercel Serverless Functions & Express/Vite middleware
  - `api/sheets.js` — Operasi baca/tulis 4 tab Google Sheets + keselamatan Meet URL
  - `api/upload-receipt.js` — Muat naik resit bayaran (JPG/PNG/WEBP/PDF) terus ke Google Drive
  - `api/_lib/mockStore.js` — Mod Demo automatik apabila kelayakan Google Cloud belum diisi
- `server.js` — Pelayan produksi Express untuk menjalankan frontend `dist/` + API `/api/*`

---

## 2. Panduan Pemasangan & Mod Demo Pantas

```bash
npm install
npm run dev
```

Aplikasi akan berjalan di `http://localhost:5173` dalam **Mod Demo** secara automatik (menggunakan data sampel yang realistik untuk pelajar Aktif, Menunggu Pengesahan, Belum Berdaftar, dan Admin Cikgu Hafreez).

---

## 3. Cara Menyambung Google Sheets, Google Drive & Google OAuth (Produksi)

### Langkah A: Cipta Projek Google Cloud & Service Account
1. Buka [Google Cloud Console](https://console.cloud.google.com/) dan cipta projek baharu (contoh: `akademi-kimia`).
2. Pergi ke **APIs & Services → Library**, aktifkan dua API berikut:
   - **Google Sheets API**
   - **Google Drive API**
3. Pergi ke **IAM & Admin → Service Accounts → Create Service Account**.
4. Selepas dicipta, buka Service Account tersebut → tab **Keys → Add Key → Create new key → JSON**.
5. Simpan fail JSON tersebut. Anda perlukan nilai:
   - `client_email` → untuk `GOOGLE_SERVICE_ACCOUNT_EMAIL`
   - `private_key` → untuk `GOOGLE_PRIVATE_KEY`

### Langkah B: Sediakan Google Sheet (4 Tab Rasmi)
Cipta satu Google Spreadsheet baharu dan namakan **4 tab** tepat seperti di bawah bersama baris pengepala (Row 1):

1. Tab **`Students`** (`A1:K1`):
   ```
   Student_ID | Full_Name | Form_Level | School_Name | Student_Gmail | Parent_WhatsApp | Selected_Package | Unlocked_Sessions | Payment_Status | Receipt_Drive_URL | Registered_At
   ```
   - `Form_Level`: `F3` atau `F4`
   - `Unlocked_Sessions`: nombor sesi dipisahkan koma (cth: `1,2,3,4,5,6,7,8,9,10`)
   - `Payment_Status`: `Pending`, `Active`, atau `Rejected`

2. Tab **`Sessions`** (`A1:L1`):
   ```
   Session_No | Chapter | Topic_Title | Date | Time_Slot | Meet_URL | Worksheet_PDF_URL | Answer_PDF_URL | Recording_Drive_URL | NotaKimia_URL | SimulasiKimia_URL | Is_Live_Open
   ```
   - Isi 10 baris (`Session_No` `1` hingga `10`) dengan topik Bab 2 & Bab 3 KSSM.
   - `Is_Live_Open`: `TRUE` atau `FALSE`.

3. Tab **`Attendance`** (`A1:F1`):
   ```
   Record_ID | Timestamp | Session_No | Student_Name | Student_Gmail | Attendance_Type
   ```
   - `Attendance_Type`: `Live` atau `Recording`.

4. Tab **`Settings`** (`A1:C1` + Row 2 nilai awal):
   ```
   Admin_Emails | DuitNow_QR_Image_URL | Announcement_Banner
   ```
   - Row 2 contoh: `cikguhafreez@gmail.com` | `https://drive.google.com/...` | `Pendaftaran kini dibuka!`

5. Klik **Share** pada Google Sheet tersebut dan beri akses **Editor** kepada `client_email` Service Account anda. Salin Spreadsheet ID dari URL (`https://docs.google.com/spreadsheets/d/<GOOGLE_SHEET_ID>/edit`).

### Langkah C: Sediakan Folder Google Drive untuk Resit
1. Cipta satu folder baharu di Google Drive (contoh: `Resit_Akademi_Kimia`).
2. Klik **Share** pada folder tersebut dan beri akses **Editor** kepada `client_email` Service Account.
3. Salin Folder ID dari URL (`https://drive.google.com/drive/folders/<GOOGLE_DRIVE_FOLDER_ID>`).

### Langkah D: Sediakan Google OAuth 2.0 Client ID
1. Di Google Cloud Console → **APIs & Services → Credentials → Create Credentials → OAuth client ID → Web application**.
2. Tambah **Authorized JavaScript origins**:
   - `http://localhost:5173` (pembangunan)
   - `https://akademikimia.cikguhafreez.my` (produksi)
3. Salin **Client ID** ke `VITE_GOOGLE_CLIENT_ID` dan `GOOGLE_CLIENT_ID`.

### Langkah E: Konfigurasi `.env` & Jalankan Produksi
Salin `.env.example` kepada `.env` dan isi semua nilai di atas:

```bash
cp .env.example .env
npm run build
npm start
```

Untuk deployment di **Vercel**, tetapkan semua pemboleh ubah `.env` di Vercel Project Settings (`vercel.json` telah disediakan untuk SPA routing + `/api/*` serverless functions).
