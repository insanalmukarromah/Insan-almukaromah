# Website & Academic Management System — Insan Al Mukaromah

Platform digital resmi **Lembaga Pendidikan Al Qur’an Insan Al Mukaromah** (*Taqwa, Cerdas, Berakhlak Mulia*) yang memadukan beranda kelembagaan, **Konsultan Pendidikan AI** berbasis `@google/genai`, dan **Academic Management System (AMS)** sesuai spesifikasi PRD v1.0.

## Fitur Utama

1. **Beranda Kelembagaan (`InstitutionalSite`)**
   - Profil lembaga, pilar pembinaan, 4 program unggulan madrasah (Hanca Iqra’ & Tahsin, Tahfidz Al-Qur’an, Madrasah Diniyah & Adab, Bahasa Arab Dasar).
   - Galeri kegiatan santri dengan filter kategori & lightbox.
   - Testimoni wali santri, FAQ Accordion, serta informasi kontak Cibiru Wetan, Bandung.
2. **Konsultan Pendidikan AI (`/api/recommendation`)**
   - Menggunakan Express.js + SDK resmi `@google/genai` (`gemini-4-hydrogen`) dengan `systemInstruction` dinamis dari `shared/appConfig.ts`.
3. **Academic Management System (AMS)**
   - **RBAC 4 Peran**: Administrator, Guru, Wali Kelas, dan Siswa.
   - **Dashboard Akademik**: Statistik santri, grafik rata-rata nilai per mapel, ringkasan evaluasi hanca, ranking kelas, dan pengumuman.
   - **Master Data**: Data Santri, Guru, Kelas, dan Mata Pelajaran dengan pencarian dan ekspor Excel (CSV).
   - **Modul Akademik**: Jadwal Pelajaran, Absensi Siswa (Hadir, Izin, Sakit, Alpha, Terlambat), dan Buku Nilai otomatis berbobot (`30% Harian + 20% Tugas + 20% UTS + 30% UAS`).
   - **Modul Hanca Bacaan Al-Qur’an / Iqra’**: Pencatatan Jilid Iqra’ 1–6 / Surah, Juz, Halaman, Ayat, dan evaluasi (`Lancar`, `Belum Lancar`, `Diulangi`).
   - **Modul Tahfidz Al-Qur’an**: Setoran Hafalan Baru & Muroja’ah dengan rubrik 5 aspek (`Kelancaran 40%`, `Makhraj 20%`, `Tajwid 20%`, `Kefasihan 10%`, `Adab 10%`).
   - **Laporan & Rapor Digital**: Laporan kehadiran, laporan nilai, ekspor CSV, serta cetak Rapor Digital PDF-ready.

## Pengujian Lokal

```bash
npm install
cp .env.example .env
# Isi GEMINI_API_KEY pada .env
npm run dev
```

Aplikasi berjalan pada `http://localhost:3000`.

## Build & Deployment Produksi

```bash
npm run build
NODE_ENV=production npm start
```
