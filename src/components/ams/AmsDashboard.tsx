import React, { useState } from 'react';
import {
  Users,
  GraduationCap,
  BookOpen,
  Calendar,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  Plus,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import {
  ROLE_LABELS,
  type ActiveSessionUser,
  type AmsDatabaseState,
  type AnnouncementItem,
  calculateFinalGrade,
} from '../../../shared/amsTypes.ts';
import { SafeImage } from '../SafeImage.tsx';
import { EvaluationBadge, getRolePermissions } from './amsHelpers.tsx';

interface AmsDashboardProps {
  db: AmsDatabaseState;
  currentUser: ActiveSessionUser;
  onNavigateTab: (tab: string) => void;
  onUpdateDb?: (updater: (prev: AmsDatabaseState) => AmsDatabaseState, auditAction?: string) => void;
}

export const AmsDashboard: React.FC<AmsDashboardProps> = ({
  db,
  currentUser,
  onNavigateTab,
  onUpdateDb,
}) => {
  const perms = getRolePermissions(currentUser.role);
  const canManageAnnouncements = Boolean(onUpdateDb && perms.canCrudMaster);

  const [annModalOpen, setAnnModalOpen] = useState(false);
  const [editingAnnId, setEditingAnnId] = useState<string | null>(null);
  const [annForm, setAnnForm] = useState<Omit<AnnouncementItem, 'id'>>({
    title: '',
    date: new Date().toISOString().slice(0, 10),
    author: currentUser.name,
    summary: '',
  });

  const openAddAnnouncement = () => {
    setEditingAnnId(null);
    setAnnForm({
      title: '',
      date: new Date().toISOString().slice(0, 10),
      author: currentUser.name,
      summary: '',
    });
    setAnnModalOpen(true);
  };

  const openEditAnnouncement = (ann: AnnouncementItem) => {
    setEditingAnnId(ann.id);
    setAnnForm({
      title: ann.title,
      date: ann.date,
      author: ann.author,
      summary: ann.summary,
    });
    setAnnModalOpen(true);
  };

  const saveAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdateDb || !annForm.title.trim()) return;
    if (editingAnnId) {
      onUpdateDb(
        (prev) => ({
          ...prev,
          announcements: prev.announcements.map((a) =>
            a.id === editingAnnId ? { id: a.id, ...annForm } : a
          ),
        }),
        `Memperbarui pengumuman "${annForm.title}"`
      );
    } else {
      onUpdateDb(
        (prev) => ({
          ...prev,
          announcements: [{ id: `ann-${Date.now()}`, ...annForm }, ...prev.announcements],
        }),
        `Menambahkan pengumuman "${annForm.title}"`
      );
    }
    setAnnModalOpen(false);
  };

  const deleteAnnouncement = (id: string, title: string) => {
    if (!onUpdateDb) return;
    onUpdateDb(
      (prev) => ({
        ...prev,
        announcements: prev.announcements.filter((a) => a.id !== id),
      }),
      `Menghapus pengumuman "${title}"`
    );
  };
  const totalPresent = db.attendance.filter((a) => a.status === 'Hadir').length;
  const attendanceRate =
    db.attendance.length > 0 ? Math.round((totalPresent / db.attendance.length) * 100) : 100;

  const subjectAverages = db.subjects.map((sub) => {
    const subGrades = db.grades.filter((g) => g.subjectId === sub.id);
    const avg =
      subGrades.length > 0
        ? Math.round(
            (subGrades.reduce((acc, g) => acc + calculateFinalGrade(g), 0) / subGrades.length) * 10
          ) / 10
        : 0;
    return {
      code: sub.code,
      name: sub.name,
      avg,
      kkm: sub.kkm,
    };
  });

  const hancaLancar = db.hancaRecords.filter((h) => h.evaluation === 'Lancar').length;
  const hancaBelum = db.hancaRecords.filter((h) => h.evaluation === 'Belum Lancar').length;
  const hancaUlang = db.hancaRecords.filter((h) => h.evaluation === 'Diulangi').length;

  const activeStudent = currentUser.linkedStudentId
    ? db.students.find((s) => s.id === currentUser.linkedStudentId)
    : db.students[0];

  const studentGrades = activeStudent
    ? db.grades.filter((g) => g.studentId === activeStudent.id)
    : [];
  const studentAvg =
    studentGrades.length > 0
      ? Math.round(
          (studentGrades.reduce((acc, g) => acc + calculateFinalGrade(g), 0) /
            studentGrades.length) *
            10
        ) / 10
      : 0;

  const studentHanca = activeStudent
    ? db.hancaRecords.filter((h) => h.studentId === activeStudent.id)
    : [];
  const latestHanca = studentHanca[studentHanca.length - 1];

  const studentTahfidz = activeStudent
    ? db.tahfidzRecords.filter((t) => t.studentId === activeStudent.id)
    : [];
  const totalAyatHafal = studentTahfidz
    .filter((t) => t.evaluation === 'Lancar')
    .reduce((acc, t) => acc + t.totalVerses, 0);

  const homeroomClassId = currentUser.linkedClassId || 'c-2';
  const homeroomStudents = db.students.filter((s) => s.classId === homeroomClassId);
  const classRanking = homeroomStudents
    .map((s) => {
      const sGrades = db.grades.filter((g) => g.studentId === s.id);
      const avg =
        sGrades.length > 0
          ? Math.round(
              (sGrades.reduce((acc, g) => acc + calculateFinalGrade(g), 0) / sGrades.length) * 10
            ) / 10
          : 0;
      return { student: s, avg };
    })
    .sort((a, b) => b.avg - a.avg);

  const getSubjectName = (id: string) => db.subjects.find((s) => s.id === id)?.name ?? '-';
  const getClassName = (id: string) => db.classes.find((c) => c.id === id)?.name ?? '-';
  const getTeacherName = (id: string) => db.teachers.find((t) => t.id === id)?.fullName ?? '-';

  return (
    <div className="space-y-6">
      {/* Header Banner with Circular Profile Photo beside Name and Role */}
      <div className="bg-white dark:bg-[#1B263B] border border-[#E2E8F0] dark:border-[#2D3B55] rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full overflow-hidden border-2 border-[#D4AF37] bg-[#0F172A] shrink-0">
            <SafeImage
              src={currentUser.avatar}
              alt={currentUser.name}
              title={currentUser.name}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#B59024] dark:text-[#D4AF37] truncate">
              {ROLE_LABELS[currentUser.role]} · {currentUser.title} · 2026/2027
            </p>
            <h1 className="text-lg sm:text-2xl font-bold text-[#1B263B] dark:text-white mt-0.5 truncate">
              Selamat Datang, {currentUser.name}
            </h1>
            <p className="text-xs sm:text-sm text-[#475569] dark:text-slate-300 mt-0.5">
              Ringkasan operasional akademik, evaluasi hanca Al-Qur’an, tahfidz, dan muroja’ah santri.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          {perms.canCrudHanca && (
            <button
              type="button"
              onClick={() => onNavigateTab('hanca')}
              className="min-h-[42px] px-4 py-2 text-xs font-semibold bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A] rounded-lg hover:bg-[#0F172A] dark:hover:bg-white transition-colors cursor-pointer whitespace-nowrap"
            >
              Input Hanca Bacaan
            </button>
          )}
          {perms.canCrudTahfidz && (
            <button
              type="button"
              onClick={() => onNavigateTab('tahfidz')}
              className="min-h-[42px] px-4 py-2 text-xs font-semibold bg-white dark:bg-[#0F172A] border border-slate-300 dark:border-[#2D3B55] text-[#1B263B] dark:text-white rounded-lg hover:border-[#1B263B] dark:hover:border-[#D4AF37] transition-colors cursor-pointer whitespace-nowrap"
            >
              Input Setoran Tahfidz
            </button>
          )}
          {currentUser.role === 'santri' && (
            <button
              type="button"
              onClick={() => onNavigateTab('rapor')}
              className="min-h-[42px] px-4 py-2 text-xs font-semibold bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A] rounded-lg hover:bg-[#0F172A] dark:hover:bg-white transition-colors cursor-pointer whitespace-nowrap"
            >
              Lihat Rapor Digital
            </button>
          )}
          {(currentUser.role === 'guru_mapel' ||
            currentUser.role === 'wali_kelas' ||
            currentUser.role === 'kepala_madrasah') && (
            <button
              type="button"
              onClick={() => onNavigateTab('akademik')}
              className="min-h-[42px] px-4 py-2 text-xs font-semibold bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A] rounded-lg hover:bg-[#0F172A] dark:hover:bg-white transition-colors cursor-pointer whitespace-nowrap"
            >
              Kelola Absensi & Nilai
            </button>
          )}
        </div>
      </div>

      {/* Role-specific KPI Strip */}
      {currentUser.role === 'santri' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-[#1B263B] border border-[#E2E8F0] dark:border-[#2D3B55] rounded-xl p-5">
            <p className="text-xs text-slate-500 dark:text-slate-300">Rata-rata Nilai Akademik</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-[#1B263B] dark:text-white mt-2">
              {studentAvg || '—'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Semester Ganjil 2026/2027
            </p>
          </div>
          <div className="bg-white dark:bg-[#1B263B] border border-[#E2E8F0] dark:border-[#2D3B55] rounded-xl p-5">
            <p className="text-xs text-slate-500 dark:text-slate-300">Hanca Terakhir</p>
            <p className="text-lg font-bold text-[#1B263B] dark:text-white mt-2 truncate">
              {latestHanca
                ? latestHanca.programType === "Iqra'"
                  ? `Iqra' ${latestHanca.iqraVolume} Hal ${latestHanca.page}`
                  : `${latestHanca.surah} Hal ${latestHanca.page}`
                : 'Belum ada'}
            </p>
            <div className="mt-1">
              {latestHanca && <EvaluationBadge status={latestHanca.evaluation} />}
            </div>
          </div>
          <div className="bg-white dark:bg-[#1B263B] border border-[#E2E8F0] dark:border-[#2D3B55] rounded-xl p-5">
            <p className="text-xs text-slate-500 dark:text-slate-300">Total Ayat Lancar</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-[#1B263B] dark:text-white mt-2">
              {totalAyatHafal} Ayat
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Program Tahfidz Dasar</p>
          </div>
          <div className="bg-white dark:bg-[#1B263B] border border-[#E2E8F0] dark:border-[#2D3B55] rounded-xl p-5">
            <p className="text-xs text-slate-500 dark:text-slate-300">Kehadiran Semester</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-[#1B263B] dark:text-white mt-2">
              {attendanceRate}%
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Rekap pertemuan berjalan
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-[#1B263B] border border-[#E2E8F0] dark:border-[#2D3B55] rounded-xl p-5">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-300">
              <span className="text-xs font-medium">Total Guru & Pengajar</span>
              <Users className="w-4 h-4 text-[#B59024] dark:text-[#D4AF37]" />
            </div>
            <p className="text-2xl font-bold font-mono tabular-nums text-[#1B263B] dark:text-white mt-2">
              {db.teachers.length}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Asatidz aktif terdaftar
            </p>
          </div>

          <div className="bg-white dark:bg-[#1B263B] border border-[#E2E8F0] dark:border-[#2D3B55] rounded-xl p-5">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-300">
              <span className="text-xs font-medium">Total Santri Aktif</span>
              <GraduationCap className="w-4 h-4 text-[#B59024] dark:text-[#D4AF37]" />
            </div>
            <p className="text-2xl font-bold font-mono tabular-nums text-[#1B263B] dark:text-white mt-2">
              {db.students.filter((s) => s.status === 'Aktif').length}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Tersebar di {db.classes.length} rombel
            </p>
          </div>

          <div className="bg-white dark:bg-[#1B263B] border border-[#E2E8F0] dark:border-[#2D3B55] rounded-xl p-5">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-300">
              <span className="text-xs font-medium">Mata Pelajaran Aktif</span>
              <BookOpen className="w-4 h-4 text-[#B59024] dark:text-[#D4AF37]" />
            </div>
            <p className="text-2xl font-bold font-mono tabular-nums text-[#1B263B] dark:text-white mt-2">
              {db.subjects.length}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Kurikulum Al-Qur’an & Diniyah
            </p>
          </div>

          <div className="bg-white dark:bg-[#1B263B] border border-[#E2E8F0] dark:border-[#2D3B55] rounded-xl p-5">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-300">
              <span className="text-xs font-medium">Persentase Kehadiran</span>
              <Calendar className="w-4 h-4 text-[#B59024] dark:text-[#D4AF37]" />
            </div>
            <p className="text-2xl font-bold font-mono tabular-nums text-[#1B263B] dark:text-white mt-2">
              {attendanceRate}%
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {totalPresent} dari {db.attendance.length} log pertemuan
            </p>
          </div>
        </div>
      )}

      {/* Middle Analytics & Hanca Overview */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-[#1B263B] border border-[#E2E8F0] dark:border-[#2D3B55] rounded-xl p-5 sm:p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-base font-bold text-[#1B263B] dark:text-white">
                Rata-Rata Nilai per Mata Pelajaran
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-300 mt-0.5">
                Perhitungan berbobot: Harian 30% · Tugas 20% · UTS 20% · UAS 30%
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {subjectAverages.map((item) => (
              <div key={item.code}>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-1.5">
                  <span className="font-medium text-[#1B263B] dark:text-slate-100">
                    <span className="font-mono text-slate-500 dark:text-slate-400 mr-2">
                      {item.code}
                    </span>
                    {item.name}
                  </span>
                  <span className="font-mono tabular-nums font-semibold text-[#1B263B] dark:text-white">
                    {item.avg > 0 ? item.avg.toFixed(1) : '—'}{' '}
                    <span className="text-slate-400 font-normal">/ KKM {item.kkm}</span>
                  </span>
                </div>
                <div className="h-2.5 bg-slate-100 dark:bg-[#0F172A] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#1B263B] dark:bg-[#D4AF37] rounded-full transition-all"
                    style={{ width: `${Math.min(100, item.avg)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-[#1B263B] border border-[#E2E8F0] dark:border-[#2D3B55] rounded-xl p-5 sm:p-6">
          {currentUser.role === 'wali_kelas' ? (
            <>
              <h2 className="text-base font-bold text-[#1B263B] dark:text-white">
                Ranking Akademik Kelas Wali
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-300 mt-0.5 mb-4">
                {getClassName(homeroomClassId)} · Berdasarkan Nilai Akhir
              </p>
              <div className="divide-y divide-slate-100 dark:divide-[#2D3B55]">
                {classRanking.map((row, idx) => (
                  <div key={row.student.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-6 h-6 rounded-md bg-slate-100 dark:bg-[#0F172A] text-xs font-mono font-semibold text-[#1B263B] dark:text-[#D4AF37] flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#1B263B] dark:text-white truncate">
                          {row.student.name}
                        </p>
                        <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                          NIS {row.student.nis}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono tabular-nums text-sm font-bold text-[#1B263B] dark:text-white">
                      {row.avg.toFixed(1)}
                    </span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <>
              <h2 className="text-base font-bold text-[#1B263B] dark:text-white">
                Ringkasan Evaluasi Hanca Bacaan
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-300 mt-0.5 mb-5">
                Distribusi capaian setoran Iqra’ & Al-Qur’an terkini
              </p>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3.5 bg-[#F8FAFC] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#2D3B55] rounded-lg">
                  <span className="inline-flex items-center gap-2 text-sm font-medium text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="w-4 h-4" />
                    Status Lancar
                  </span>
                  <span className="font-mono tabular-nums text-base font-bold text-[#1B263B] dark:text-white">
                    {hancaLancar} setoran
                  </span>
                </div>
                <div className="flex items-center justify-between p-3.5 bg-[#F8FAFC] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#2D3B55] rounded-lg">
                  <span className="inline-flex items-center gap-2 text-sm font-medium text-amber-700 dark:text-amber-400">
                    <AlertCircle className="w-4 h-4" />
                    Status Belum Lancar
                  </span>
                  <span className="font-mono tabular-nums text-base font-bold text-[#1B263B] dark:text-white">
                    {hancaBelum} setoran
                  </span>
                </div>
                <div className="flex items-center justify-between p-3.5 bg-[#F8FAFC] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#2D3B55] rounded-lg">
                  <span className="inline-flex items-center gap-2 text-sm font-medium text-red-700 dark:text-red-400">
                    <RotateCcw className="w-4 h-4" />
                    Harus Diulangi
                  </span>
                  <span className="font-mono tabular-nums text-base font-bold text-[#1B263B] dark:text-white">
                    {hancaUlang} setoran
                  </span>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Bottom: Jadwal Hari Ini & Pengumuman */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-[#1B263B] border border-[#E2E8F0] dark:border-[#2D3B55] rounded-xl p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-[#1B263B] dark:text-white">
              Jadwal Pelajaran Lembaga
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('akademik')}
              className="text-xs font-semibold text-[#B59024] dark:text-[#D4AF37] hover:underline cursor-pointer"
            >
              {perms.canEditSchedule ? 'Kelola Jadwal →' : 'Lihat Jadwal →'}
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#E2E8F0] dark:border-[#2D3B55] text-xs text-slate-500 dark:text-slate-300">
                  <th className="py-2.5 pr-4 font-medium">Hari / Jam</th>
                  <th className="py-2.5 pr-4 font-medium">Mata Pelajaran</th>
                  <th className="py-2.5 pr-4 font-medium">Kelas</th>
                  <th className="py-2.5 font-medium">Pengampu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#2D3B55]">
                {db.schedules.slice(0, 5).map((sch) => (
                  <tr key={sch.id} className="hover:bg-slate-50 dark:hover:bg-[#0F172A]/40">
                    <td className="py-2.5 pr-4 whitespace-nowrap">
                      <span className="font-semibold text-[#1B263B] dark:text-white">{sch.day}</span>
                      <span className="block text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        {sch.timeSlot}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 font-medium text-[#1B263B] dark:text-slate-100">
                      {getSubjectName(sch.subjectId)}
                    </td>
                    <td className="py-2.5 pr-4 text-xs text-slate-600 dark:text-slate-300">
                      {getClassName(sch.classId)}
                    </td>
                    <td className="py-2.5 text-xs text-slate-600 dark:text-slate-300">
                      {getTeacherName(sch.teacherId)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-[#1B263B] border border-[#E2E8F0] dark:border-[#2D3B55] rounded-xl p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-base font-bold text-[#1B263B] dark:text-white">
              Pengumuman Akademik
            </h2>
            {canManageAnnouncements && (
              <button
                type="button"
                onClick={openAddAnnouncement}
                className="inline-flex items-center gap-1 px-2.5 min-h-[34px] text-xs font-semibold bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A] rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah</span>
              </button>
            )}
          </div>
          <div className="divide-y divide-[#E2E8F0] dark:divide-[#2D3B55]">
            {db.announcements.length === 0 ? (
              <p className="py-4 text-xs text-slate-500">Belum ada pengumuman akademik.</p>
            ) : (
              db.announcements.map((ann) => (
                <div key={ann.id} className="py-3.5 first:pt-0 last:pb-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-mono tabular-nums text-[#B59024] dark:text-[#D4AF37]">
                        {ann.date} · {ann.author}
                      </p>
                      <h3 className="text-sm font-semibold text-[#1B263B] dark:text-white mt-1">
                        {ann.title}
                      </h3>
                    </div>
                    {canManageAnnouncements && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditAnnouncement(ann)}
                          title="Edit pengumuman"
                          className="p-1.5 text-slate-400 hover:text-[#1B263B] dark:hover:text-[#D4AF37] cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteAnnouncement(ann.id, ann.title)}
                          title="Hapus pengumuman"
                          className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-[#475569] dark:text-slate-300 mt-1 leading-relaxed">
                    {ann.summary}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Add / Edit Announcement Modal */}
      {annModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/70 p-3 sm:p-4">
          <div className="bg-white dark:bg-[#1B263B] border border-[#E2E8F0] dark:border-[#2D3B55] rounded-xl max-w-md w-full max-h-[92dvh] overflow-y-auto p-6 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0] dark:border-[#2D3B55]">
              <h3 className="text-base font-bold text-[#1B263B] dark:text-white">
                {editingAnnId ? 'Edit Pengumuman Akademik' : 'Tambah Pengumuman Akademik'}
              </h3>
              <button
                type="button"
                onClick={() => setAnnModalOpen(false)}
                className="p-2 text-slate-400 hover:text-[#1B263B] dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={saveAnnouncement} className="mt-4 space-y-3 text-sm">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Judul Pengumuman
                </label>
                <input
                  required
                  value={annForm.title}
                  onChange={(e) => setAnnForm((p) => ({ ...p, title: e.target.value }))}
                  className="w-full min-h-[42px] px-3 py-2 bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white border border-slate-300 dark:border-[#2D3B55] rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Tanggal
                  </label>
                  <input
                    type="date"
                    required
                    value={annForm.date}
                    onChange={(e) => setAnnForm((p) => ({ ...p, date: e.target.value }))}
                    className="w-full min-h-[42px] px-3 py-2 bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white border border-slate-300 dark:border-[#2D3B55] rounded-lg font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Penulis
                  </label>
                  <input
                    required
                    value={annForm.author}
                    onChange={(e) => setAnnForm((p) => ({ ...p, author: e.target.value }))}
                    className="w-full min-h-[42px] px-3 py-2 bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white border border-slate-300 dark:border-[#2D3B55] rounded-lg text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Isi Ringkas Pengumuman
                </label>
                <textarea
                  rows={3}
                  required
                  value={annForm.summary}
                  onChange={(e) => setAnnForm((p) => ({ ...p, summary: e.target.value }))}
                  className="w-full px-3 py-2 bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white border border-slate-300 dark:border-[#2D3B55] rounded-lg text-xs"
                />
              </div>
              <div className="pt-3 flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAnnModalOpen(false)}
                  className="min-h-[42px] px-4 py-2 text-xs font-medium border border-slate-300 dark:border-[#2D3B55] text-[#1B263B] dark:text-slate-200 rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-4 py-2 text-xs font-semibold bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A] rounded-lg cursor-pointer"
                >
                  Simpan Pengumuman
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
