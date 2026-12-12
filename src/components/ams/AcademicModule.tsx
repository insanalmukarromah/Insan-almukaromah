import React, { useState } from 'react';
import { Calendar, Check, Download, Pencil, Plus, Printer, Trash2, X } from 'lucide-react';
import {
  type ActiveSessionUser,
  type AmsDatabaseState,
  type AttendanceStatus,
  calculateFinalGrade,
  getPredicate,
  type GradeRecord,
  type ScheduleItem,
} from '../../../shared/amsTypes.ts';
import { AttendanceBadge, exportToCsv, getRolePermissions } from './amsHelpers.tsx';

interface AcademicModuleProps {
  db: AmsDatabaseState;
  currentUser: ActiveSessionUser;
  onUpdateDb: (updater: (prev: AmsDatabaseState) => AmsDatabaseState, auditAction?: string) => void;
}

type AcademicTab = 'jadwal' | 'absensi' | 'nilai';

export const AcademicModule: React.FC<AcademicModuleProps> = ({
  db,
  currentUser,
  onUpdateDb,
}) => {
  const perms = getRolePermissions(currentUser.role);
  const [activeTab, setActiveTab] = useState<AcademicTab>('absensi');

  // Attendance form state
  const [attClassId, setAttClassId] = useState<string>(db.classes[0]?.id ?? 'c-1');
  const [attSubjectId, setAttSubjectId] = useState<string>(db.subjects[0]?.id ?? 'sub-1');
  const [attDate, setAttDate] = useState<string>('2026-07-18');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // Grade filter, add & edit modal
  const [gradeClassFilter, setGradeClassFilter] = useState<string>('all');
  const [gradeSubjectFilter, setGradeSubjectFilter] = useState<string>('all');
  const [editingGrade, setEditingGrade] = useState<GradeRecord | null>(null);
  const [addGradeOpen, setAddGradeOpen] = useState(false);
  const [newGradeForm, setNewGradeForm] = useState({
    studentId: db.students[0]?.id ?? 's-1',
    subjectId: db.subjects[0]?.id ?? 'sub-1',
    dailyScore: 85,
    taskScore: 85,
    utsScore: 84,
    uasScore: 86,
    teacherNote: 'Capaian pembelajaran baik dan konsisten.',
  });

  // Schedule add / edit modal
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [editingScheduleId, setEditingScheduleId] = useState<string | null>(null);
  const [scheduleForm, setScheduleForm] = useState<Omit<ScheduleItem, 'id'>>({
    day: 'Senin',
    timeSlot: '15:30 - 16:30',
    subjectId: db.subjects[0]?.id ?? 'sub-1',
    teacherId: db.teachers[0]?.id ?? 't-1',
    classId: db.classes[0]?.id ?? 'c-1',
    room: 'Aula Al-Mukaromah 1',
  });

  const getStudentName = (id: string) => db.students.find((s) => s.id === id)?.name ?? '-';
  const getClassName = (id: string) => db.classes.find((c) => c.id === id)?.name ?? '-';
  const getSubject = (id: string) => db.subjects.find((s) => s.id === id);
  const getTeacherName = (id: string) => db.teachers.find((t) => t.id === id)?.fullName ?? '-';

  const classStudents = db.students.filter((s) => {
    if (currentUser.role === 'santri' && currentUser.linkedStudentId) {
      return s.id === currentUser.linkedStudentId;
    }
    return s.classId === attClassId;
  });

  const getStudentAttendanceRecord = (studentId: string) =>
    db.attendance.find(
      (a) =>
        a.studentId === studentId &&
        a.classId === attClassId &&
        a.subjectId === attSubjectId &&
        a.date === attDate
    );

  const getStudentAttendanceStatus = (studentId: string): AttendanceStatus =>
    getStudentAttendanceRecord(studentId)?.status ?? 'Hadir';

  const setStudentAttendance = (studentId: string, status: AttendanceStatus) => {
    if (!perms.canInputAttendance) return;
    onUpdateDb((prev) => {
      const idx = prev.attendance.findIndex(
        (a) =>
          a.studentId === studentId &&
          a.classId === attClassId &&
          a.subjectId === attSubjectId &&
          a.date === attDate
      );
      const nextAttendance = [...prev.attendance];
      if (idx >= 0) {
        nextAttendance[idx] = { ...nextAttendance[idx], status };
      } else {
        nextAttendance.push({
          id: `att-${Date.now()}-${studentId}`,
          date: attDate,
          classId: attClassId,
          subjectId: attSubjectId,
          studentId,
          status,
        });
      }
      return { ...prev, attendance: nextAttendance };
    }, `Update absensi ${getStudentName(studentId)} (${status}) tanggal ${attDate}`);
    setSavedNotice(`Absensi tanggal ${attDate} tersimpan.`);
    setTimeout(() => setSavedNotice(null), 2500);
  };

  const deleteAttendanceRecord = (recordId: string, studentName: string) => {
    if (!perms.canDeleteAttendance) return;
    onUpdateDb(
      (prev) => ({
        ...prev,
        attendance: prev.attendance.filter((a) => a.id !== recordId),
      }),
      `Menghapus entri absensi ${studentName} tanggal ${attDate}`
    );
  };

  const visibleGrades = db.grades.filter((g) => {
    if (currentUser.role === 'santri' && currentUser.linkedStudentId) {
      if (g.studentId !== currentUser.linkedStudentId) return false;
    }
    if (gradeClassFilter !== 'all') {
      const st = db.students.find((s) => s.id === g.studentId);
      if (!st || st.classId !== gradeClassFilter) return false;
    }
    if (gradeSubjectFilter !== 'all' && g.subjectId !== gradeSubjectFilter) return false;
    return true;
  });

  const canEditSpecificGrade = (grade: GradeRecord): boolean => {
    if (perms.canCrudGrades) return true;
    if (currentUser.role === 'wali_kelas') return true;
    if (currentUser.role === 'guru_mapel') {
      if (currentUser.linkedSubjectIds && currentUser.linkedSubjectIds.length > 0) {
        return currentUser.linkedSubjectIds.includes(grade.subjectId);
      }
      return true;
    }
    return false;
  };

  const saveGradeEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingGrade || !perms.canInputGrades) return;
    onUpdateDb(
      (prev) => ({
        ...prev,
        grades: prev.grades.map((g) => (g.id === editingGrade.id ? editingGrade : g)),
      }),
      `Memperbarui nilai ${getStudentName(editingGrade.studentId)} (${getSubject(editingGrade.subjectId)?.name})`
    );
    setEditingGrade(null);
  };

  const handleAddGrade = (e: React.FormEvent) => {
    e.preventDefault();
    if (!perms.canCrudGrades) return;
    const record: GradeRecord = {
      id: `grd-${Date.now()}`,
      studentId: newGradeForm.studentId,
      subjectId: newGradeForm.subjectId,
      semester: 'Ganjil',
      academicYear: '2026/2027',
      dailyScore: newGradeForm.dailyScore,
      taskScore: newGradeForm.taskScore,
      utsScore: newGradeForm.utsScore,
      uasScore: newGradeForm.uasScore,
      practiceScore: newGradeForm.dailyScore,
      projectScore: newGradeForm.taskScore,
      attitude: 'Sangat Baik',
      validatedByHomeroom: false,
      teacherNote: newGradeForm.teacherNote || 'Capaian pembelajaran baik.',
    };
    onUpdateDb(
      (prev) => ({ ...prev, grades: [...prev.grades, record] }),
      `Menambahkan nilai ${getStudentName(record.studentId)} (${getSubject(record.subjectId)?.name})`
    );
    setAddGradeOpen(false);
  };

  const deleteGrade = (id: string, studentName: string) => {
    if (!perms.canCrudGrades) return;
    onUpdateDb(
      (prev) => ({
        ...prev,
        grades: prev.grades.filter((g) => g.id !== id),
      }),
      `Menghapus nilai santri ${studentName}`
    );
  };

  const toggleValidateGrade = (gradeId: string) => {
    if (!perms.canValidateGrades) return;
    onUpdateDb(
      (prev) => ({
        ...prev,
        grades: prev.grades.map((g) =>
          g.id === gradeId ? { ...g, validatedByHomeroom: !g.validatedByHomeroom } : g
        ),
      }),
      'Validasi nilai oleh Wali Kelas / Pimpinan'
    );
  };

  const openAddSchedule = () => {
    setEditingScheduleId(null);
    setScheduleForm({
      day: 'Senin',
      timeSlot: '15:30 - 16:30',
      subjectId: db.subjects[0]?.id ?? 'sub-1',
      teacherId: db.teachers[0]?.id ?? 't-1',
      classId: db.classes[0]?.id ?? 'c-1',
      room: 'Aula Al-Mukaromah 1',
    });
    setScheduleModalOpen(true);
  };

  const openEditSchedule = (sch: ScheduleItem) => {
    setEditingScheduleId(sch.id);
    setScheduleForm({
      day: sch.day,
      timeSlot: sch.timeSlot,
      subjectId: sch.subjectId,
      teacherId: sch.teacherId,
      classId: sch.classId,
      room: sch.room,
    });
    setScheduleModalOpen(true);
  };

  const saveSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!perms.canEditSchedule) return;
    if (editingScheduleId) {
      onUpdateDb(
        (prev) => ({
          ...prev,
          schedules: prev.schedules.map((s) =>
            s.id === editingScheduleId ? { id: s.id, ...scheduleForm } : s
          ),
        }),
        `Memperbarui jadwal ${scheduleForm.day} ${scheduleForm.timeSlot}`
      );
    } else {
      onUpdateDb(
        (prev) => ({
          ...prev,
          schedules: [
            ...prev.schedules,
            { id: `sch-${Date.now()}`, ...scheduleForm },
          ],
        }),
        `Menambahkan jadwal ${scheduleForm.day} ${scheduleForm.timeSlot}`
      );
    }
    setScheduleModalOpen(false);
  };

  const deleteSchedule = (id: string, label: string) => {
    if (!perms.canEditSchedule) return;
    onUpdateDb(
      (prev) => ({
        ...prev,
        schedules: prev.schedules.filter((s) => s.id !== id),
      }),
      `Menghapus jadwal ${label}`
    );
  };

  const exportGradesCsv = () => {
    exportToCsv(
      'rekap_nilai_akademik.csv',
      ['Nama Santri', 'Mata Pelajaran', 'Harian', 'Tugas', 'UTS', 'UAS', 'Nilai Akhir', 'Predikat', 'KKM', 'Status'],
      visibleGrades.map((g) => {
        const sub = getSubject(g.subjectId);
        const finalScore = calculateFinalGrade(g);
        const kkm = sub?.kkm ?? 75;
        return [
          getStudentName(g.studentId),
          sub?.name ?? '-',
          g.dailyScore,
          g.taskScore,
          g.utsScore,
          g.uasScore,
          finalScore,
          getPredicate(finalScore),
          kkm,
          finalScore >= kkm ? 'Lulus KKM' : 'Perlu Bimbingan',
        ];
      })
    );
  };

  return (
    <div className="space-y-6">
      {/* Header & Tabs */}
      <div className="bg-white dark:bg-[#1B263B] border border-slate-200 dark:border-[#2D3B55] rounded-xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#1B263B] dark:text-white">Modul Akademik</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Jadwal pelajaran, presensi pertemuan santri, dan buku nilai otomatis berbobot.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-[#0F172A] rounded-lg w-full lg:w-auto">
          {(
            [
              { id: 'absensi', label: 'Absensi Santri' },
              { id: 'nilai', label: 'Buku Nilai & Rekap' },
              { id: 'jadwal', label: 'Jadwal Pelajaran' },
            ] as Array<{ id: AcademicTab; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-2 min-h-[38px] text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer flex-1 sm:flex-none text-center ${
                activeTab === tab.id
                  ? 'bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A] font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:text-[#1B263B] dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: ABSENSI SANTRI */}
      {activeTab === 'absensi' && (
        <div className="bg-white dark:bg-[#1B263B] border border-slate-200 dark:border-[#2D3B55] rounded-xl p-5 sm:p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Pilih Kelas
              </label>
              <select
                value={attClassId}
                onChange={(e) => setAttClassId(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 dark:border-[#2D3B55] rounded-lg bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white"
              >
                {db.classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Pilih Mata Pelajaran
              </label>
              <select
                value={attSubjectId}
                onChange={(e) => setAttSubjectId(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 dark:border-[#2D3B55] rounded-lg bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white"
              >
                {db.subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Tanggal Pertemuan
              </label>
              <input
                type="date"
                value={attDate}
                onChange={(e) => setAttDate(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 text-sm font-mono border border-slate-300 dark:border-[#2D3B55] rounded-lg bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white"
              />
            </div>
          </div>

          {savedNotice && (
            <div className="px-4 py-2.5 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 rounded-lg text-xs font-medium text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0" />
              <span>{savedNotice}</span>
            </div>
          )}

          <div className="overflow-x-auto border border-slate-200 dark:border-[#2D3B55] rounded-lg">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 dark:bg-[#0F172A] border-b border-slate-200 dark:border-[#2D3B55] text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4 font-medium">NIS</th>
                  <th className="py-3 px-4 font-medium">Nama Santri</th>
                  <th className="py-3 px-4 font-medium">Status Kehadiran</th>
                  {perms.canInputAttendance && (
                    <th className="py-3 px-4 font-medium text-right">Ubah Status</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#2D3B55]">
                {classStudents.length === 0 ? (
                  <tr>
                    <td
                      colSpan={perms.canInputAttendance ? 4 : 3}
                      className="py-8 text-center text-xs text-slate-500 dark:text-slate-400"
                    >
                      Tidak ada santri terdaftar pada kelas ini.
                    </td>
                  </tr>
                ) : (
                  classStudents.map((st) => {
                    const existingRecord = getStudentAttendanceRecord(st.id);
                    const status = getStudentAttendanceStatus(st.id);
                    return (
                      <tr key={st.id} className="hover:bg-slate-50 dark:hover:bg-[#0F172A]/60">
                        <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {st.nis}
                        </td>
                        <td className="py-3 px-4 font-semibold text-[#1B263B] dark:text-white whitespace-nowrap">
                          {st.name}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <AttendanceBadge status={status} />
                        </td>
                        {perms.canInputAttendance && (
                          <td className="py-3 px-4 text-right">
                            <div className="inline-flex flex-wrap justify-end items-center gap-1 bg-slate-100 dark:bg-[#0F172A] p-1 rounded-lg">
                              {(
                                ['Hadir', 'Izin', 'Sakit', 'Terlambat', 'Alpha'] as AttendanceStatus[]
                              ).map((opt) => (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() => setStudentAttendance(st.id, opt)}
                                  className={`px-2.5 py-1.5 min-h-[34px] text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                                    status === opt
                                      ? 'bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A] font-semibold'
                                      : 'text-slate-600 dark:text-slate-300 hover:text-[#1B263B] dark:hover:text-white'
                                  }`}
                                >
                                  {opt}
                                </button>
                              ))}
                              {perms.canDeleteAttendance && existingRecord && (
                                <button
                                  type="button"
                                  onClick={() => deleteAttendanceRecord(existingRecord.id, st.name)}
                                  title="Hapus entri presensi"
                                  className="p-1.5 text-slate-400 hover:text-red-500 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: BUKU NILAI & REKAP */}
      {activeTab === 'nilai' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-[#1B263B] border border-slate-200 dark:border-[#2D3B55] rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <select
                value={gradeClassFilter}
                onChange={(e) => setGradeClassFilter(e.target.value)}
                className="min-h-[42px] px-3 py-2 text-xs border border-slate-300 dark:border-[#2D3B55] rounded-lg bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white"
              >
                <option value="all">Semua Kelas</option>
                {db.classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <select
                value={gradeSubjectFilter}
                onChange={(e) => setGradeSubjectFilter(e.target.value)}
                className="min-h-[42px] px-3 py-2 text-xs border border-slate-300 dark:border-[#2D3B55] rounded-lg bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white"
              >
                <option value="all">Semua Mata Pelajaran</option>
                {db.subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {perms.canExportReports && (
                <button
                  type="button"
                  onClick={exportGradesCsv}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[42px] text-xs font-semibold bg-white dark:bg-[#0F172A] border border-slate-300 dark:border-[#2D3B55] text-[#1B263B] dark:text-white rounded-lg hover:border-[#1B263B] dark:hover:border-[#D4AF37] cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  <span>Export Rekap Nilai (CSV)</span>
                </button>
              )}
              {perms.canCrudGrades && (
                <button
                  type="button"
                  onClick={() => setAddGradeOpen(true)}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[42px] text-xs font-semibold bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A] rounded-lg cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5 shrink-0" />
                  <span>Tambah Nilai</span>
                </button>
              )}
            </div>
          </div>

          <div className="bg-white dark:bg-[#1B263B] border border-slate-200 dark:border-[#2D3B55] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 dark:bg-[#0F172A] border-b border-slate-200 dark:border-[#2D3B55] text-xs text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-4 font-medium">Santri</th>
                    <th className="py-3 px-4 font-medium">Mata Pelajaran</th>
                    <th className="py-3 px-3 font-medium text-right">Harian 30%</th>
                    <th className="py-3 px-3 font-medium text-right">Tugas 20%</th>
                    <th className="py-3 px-3 font-medium text-right">UTS 20%</th>
                    <th className="py-3 px-3 font-medium text-right">UAS 30%</th>
                    <th className="py-3 px-4 font-medium text-right">Nilai Akhir</th>
                    <th className="py-3 px-4 font-medium">Predikat & KKM</th>
                    {(perms.canInputGrades || perms.canValidateGrades) && (
                      <th className="py-3 px-4 font-medium text-right">Aksi</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#2D3B55]">
                  {visibleGrades.map((g) => {
                    const sub = getSubject(g.subjectId);
                    const finalScore = calculateFinalGrade(g);
                    const pred = getPredicate(finalScore);
                    const kkm = sub?.kkm ?? 75;
                    const passed = finalScore >= kkm;

                    return (
                      <tr key={g.id} className="hover:bg-slate-50 dark:hover:bg-[#0F172A]/60">
                        <td className="py-3 px-4 font-semibold text-[#1B263B] dark:text-white whitespace-nowrap">
                          {getStudentName(g.studentId)}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-300">
                          {sub?.name ?? '-'}
                        </td>
                        <td className="py-3 px-3 font-mono tabular-nums text-xs text-right text-slate-700 dark:text-slate-200">
                          {g.dailyScore}
                        </td>
                        <td className="py-3 px-3 font-mono tabular-nums text-xs text-right text-slate-700 dark:text-slate-200">
                          {g.taskScore}
                        </td>
                        <td className="py-3 px-3 font-mono tabular-nums text-xs text-right text-slate-700 dark:text-slate-200">
                          {g.utsScore}
                        </td>
                        <td className="py-3 px-3 font-mono tabular-nums text-xs text-right text-slate-700 dark:text-slate-200">
                          {g.uasScore}
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums text-sm font-bold text-right text-[#1B263B] dark:text-white">
                          {finalScore.toFixed(1)}
                        </td>
                        <td className="py-3 px-4 text-xs whitespace-nowrap">
                          <span className="font-mono font-bold text-[#1B263B] dark:text-[#D4AF37] mr-2">
                            {pred}
                          </span>
                          <span
                            className={
                              passed
                                ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                                : 'text-red-700 dark:text-red-400 font-medium'
                            }
                          >
                            {passed ? `Lulus KKM (${kkm})` : `Di Bawah KKM (${kkm})`}
                          </span>
                        </td>
                        {(perms.canInputGrades || perms.canValidateGrades) && (
                          <td className="py-3 px-4 text-right whitespace-nowrap space-x-3">
                            {perms.canInputGrades && canEditSpecificGrade(g) && (
                              <button
                                type="button"
                                onClick={() => setEditingGrade(g)}
                                className="text-xs font-semibold text-[#1B263B] dark:text-[#D4AF37] hover:text-[#B59024] dark:hover:text-white cursor-pointer"
                              >
                                Input Nilai
                              </button>
                            )}
                            {perms.canValidateGrades && (
                              <button
                                type="button"
                                onClick={() => toggleValidateGrade(g.id)}
                                className={`text-xs font-medium cursor-pointer ${
                                  g.validatedByHomeroom
                                    ? 'text-emerald-700 dark:text-emerald-400'
                                    : 'text-amber-700 dark:text-amber-400'
                                }`}
                              >
                                {g.validatedByHomeroom ? 'Tervalidasi' : 'Validasi'}
                              </button>
                            )}
                            {perms.canCrudGrades && (
                              <button
                                type="button"
                                onClick={() => deleteGrade(g.id, getStudentName(g.studentId))}
                                title="Hapus nilai"
                                className="text-slate-400 hover:text-red-500 cursor-pointer align-middle"
                              >
                                <Trash2 className="w-3.5 h-3.5 inline" />
                              </button>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: JADWAL PELAJARAN */}
      {activeTab === 'jadwal' && (
        <div className="bg-white dark:bg-[#1B263B] border border-slate-200 dark:border-[#2D3B55] rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1B263B] dark:text-white">
              <Calendar className="w-4 h-4 text-[#B59024] dark:text-[#D4AF37] shrink-0" />
              <span>Kalender Jadwal Pelajaran Mingguan</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-semibold border border-slate-300 dark:border-[#2D3B55] rounded-lg text-[#1B263B] dark:text-white hover:border-[#1B263B] dark:hover:border-[#D4AF37] cursor-pointer whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5 shrink-0" />
                <span>Cetak Jadwal</span>
              </button>
              {perms.canEditSchedule && (
                <button
                  type="button"
                  onClick={openAddSchedule}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-semibold bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A] rounded-lg cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5 shrink-0" />
                  <span>Tambah Jadwal</span>
                </button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 dark:border-[#2D3B55] rounded-lg">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 dark:bg-[#0F172A] border-b border-slate-200 dark:border-[#2D3B55] text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4 font-medium">Hari</th>
                  <th className="py-3 px-4 font-medium">Jam</th>
                  <th className="py-3 px-4 font-medium">Mata Pelajaran</th>
                  <th className="py-3 px-4 font-medium">Kelas</th>
                  <th className="py-3 px-4 font-medium">Guru Pengampu</th>
                  <th className="py-3 px-4 font-medium">Ruangan</th>
                  {perms.canEditSchedule && <th className="py-3 px-4 font-medium text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#2D3B55]">
                {db.schedules.map((sch) => (
                  <tr key={sch.id} className="hover:bg-slate-50 dark:hover:bg-[#0F172A]/60">
                    <td className="py-3 px-4 font-semibold text-[#1B263B] dark:text-white whitespace-nowrap">
                      {sch.day}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {sch.timeSlot}
                    </td>
                    <td className="py-3 px-4 font-medium text-[#1B263B] dark:text-white">
                      {getSubject(sch.subjectId)?.name ?? '-'}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-300">
                      {getClassName(sch.classId)}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-300">
                      {getTeacherName(sch.teacherId)}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400">{sch.room}</td>
                    {perms.canEditSchedule && (
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditSchedule(sch)}
                          className="p-1.5 text-slate-500 dark:text-slate-300 hover:text-[#1B263B] dark:hover:text-[#D4AF37] cursor-pointer"
                          title="Edit jadwal"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteSchedule(sch.id, `${sch.day} ${sch.timeSlot}`)}
                          className="p-1.5 text-slate-500 dark:text-slate-300 hover:text-red-600 cursor-pointer ml-1"
                          title="Hapus jadwal"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Add New Grade (Admin & Kepala Madrasah) */}
      {addGradeOpen && perms.canCrudGrades && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/65 p-4">
          <div className="bg-white dark:bg-[#1B263B] border border-slate-200 dark:border-[#2D3B55] rounded-xl max-w-md w-full max-h-[92dvh] overflow-y-auto p-6 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-[#2D3B55]">
              <h3 className="text-base font-bold text-[#1B263B] dark:text-white">
                Tambah Entri Nilai Santri
              </h3>
              <button
                type="button"
                onClick={() => setAddGradeOpen(false)}
                className="text-slate-400 hover:text-[#1B263B] dark:hover:text-white p-1.5 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddGrade} className="mt-4 space-y-3 text-sm">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Santri
                </label>
                <select
                  value={newGradeForm.studentId}
                  onChange={(e) => setNewGradeForm((p) => ({ ...p, studentId: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg text-xs"
                >
                  {db.students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({getClassName(s.classId)})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Mata Pelajaran
                </label>
                <select
                  value={newGradeForm.subjectId}
                  onChange={(e) => setNewGradeForm((p) => ({ ...p, subjectId: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg text-xs"
                >
                  {db.subjects.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Harian (30%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={newGradeForm.dailyScore}
                    onChange={(e) =>
                      setNewGradeForm((p) => ({ ...p, dailyScore: Number(e.target.value) }))
                    }
                    className="w-full px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Tugas (20%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={newGradeForm.taskScore}
                    onChange={(e) =>
                      setNewGradeForm((p) => ({ ...p, taskScore: Number(e.target.value) }))
                    }
                    className="w-full px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    UTS (20%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={newGradeForm.utsScore}
                    onChange={(e) =>
                      setNewGradeForm((p) => ({ ...p, utsScore: Number(e.target.value) }))
                    }
                    className="w-full px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    UAS (30%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={newGradeForm.uasScore}
                    onChange={(e) =>
                      setNewGradeForm((p) => ({ ...p, uasScore: Number(e.target.value) }))
                    }
                    className="w-full px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg font-mono text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Catatan Kompetensi
                </label>
                <textarea
                  rows={2}
                  value={newGradeForm.teacherNote}
                  onChange={(e) => setNewGradeForm((p) => ({ ...p, teacherNote: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg text-xs"
                />
              </div>
              <div className="pt-2 flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAddGradeOpen(false)}
                  className="px-4 py-2.5 min-h-[40px] text-xs font-medium border border-slate-300 dark:border-[#2D3B55] text-[#1B263B] dark:text-slate-200 rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2.5 min-h-[40px] text-xs font-semibold bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A] rounded-lg cursor-pointer"
                >
                  Simpan Nilai
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Input/Edit Grade */}
      {editingGrade && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/65 p-4">
          <div className="bg-white dark:bg-[#1B263B] border border-slate-200 dark:border-[#2D3B55] rounded-xl max-w-md w-full max-h-[92dvh] overflow-y-auto p-6 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-[#2D3B55]">
              <div>
                <h3 className="text-base font-bold text-[#1B263B] dark:text-white">
                  Input Nilai Akademik
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-300">
                  {getStudentName(editingGrade.studentId)} ·{' '}
                  {getSubject(editingGrade.subjectId)?.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingGrade(null)}
                aria-label="Tutup modal nilai"
                className="text-slate-400 hover:text-[#1B263B] dark:hover:text-white p-1.5 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={saveGradeEdit} className="mt-4 space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Nilai Harian (30%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={editingGrade.dailyScore}
                    onChange={(e) =>
                      setEditingGrade({ ...editingGrade, dailyScore: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Nilai Tugas (20%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={editingGrade.taskScore}
                    onChange={(e) =>
                      setEditingGrade({ ...editingGrade, taskScore: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Nilai UTS (20%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={editingGrade.utsScore}
                    onChange={(e) =>
                      setEditingGrade({ ...editingGrade, utsScore: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Nilai UAS (30%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={editingGrade.uasScore}
                    onChange={(e) =>
                      setEditingGrade({ ...editingGrade, uasScore: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg font-mono tabular-nums"
                  />
                </div>
              </div>

              <div className="p-3 bg-[#F8FAFC] dark:bg-[#0F172A] border border-slate-200 dark:border-[#2D3B55] rounded-lg flex items-center justify-between gap-2 text-xs">
                <span className="text-slate-600 dark:text-slate-300">Preview Nilai Akhir Otomatis</span>
                <span className="font-mono font-bold text-sm text-[#1B263B] dark:text-[#D4AF37]">
                  {calculateFinalGrade(editingGrade).toFixed(1)} (Predikat{' '}
                  {getPredicate(calculateFinalGrade(editingGrade))})
                </span>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Catatan Kompetensi Guru
                </label>
                <textarea
                  rows={2}
                  value={editingGrade.teacherNote}
                  onChange={(e) =>
                    setEditingGrade({ ...editingGrade, teacherNote: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg text-xs"
                />
              </div>

              <div className="pt-2 flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingGrade(null)}
                  className="px-4 py-2.5 min-h-[40px] text-xs font-medium border border-slate-300 dark:border-[#2D3B55] text-[#1B263B] dark:text-slate-200 rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2.5 min-h-[40px] text-xs font-semibold bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A] rounded-lg cursor-pointer"
                >
                  Simpan Nilai
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Add / Edit Schedule */}
      {scheduleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/65 p-4">
          <div className="bg-white dark:bg-[#1B263B] border border-slate-200 dark:border-[#2D3B55] rounded-xl max-w-md w-full max-h-[92dvh] overflow-y-auto p-6 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-[#2D3B55]">
              <h3 className="text-base font-bold text-[#1B263B] dark:text-white">
                {editingScheduleId ? 'Edit Jadwal Pelajaran' : 'Tambah Jadwal Pelajaran'}
              </h3>
              <button
                type="button"
                onClick={() => setScheduleModalOpen(false)}
                aria-label="Tutup modal jadwal"
                className="text-slate-400 hover:text-[#1B263B] dark:hover:text-white p-1.5 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={saveSchedule} className="mt-4 space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Hari
                  </label>
                  <select
                    value={scheduleForm.day}
                    onChange={(e) =>
                      setScheduleForm((p) => ({
                        ...p,
                        day: e.target.value as ScheduleItem['day'],
                      }))
                    }
                    className="w-full px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg text-xs"
                  >
                    {['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'].map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Jam
                  </label>
                  <input
                    required
                    value={scheduleForm.timeSlot}
                    onChange={(e) => setScheduleForm((p) => ({ ...p, timeSlot: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg font-mono text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Mata Pelajaran
                </label>
                <select
                  value={scheduleForm.subjectId}
                  onChange={(e) => setScheduleForm((p) => ({ ...p, subjectId: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg text-xs"
                >
                  {db.subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Guru Pengampu
                </label>
                <select
                  value={scheduleForm.teacherId}
                  onChange={(e) => setScheduleForm((p) => ({ ...p, teacherId: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg text-xs"
                >
                  {db.teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.fullName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Kelas
                </label>
                <select
                  value={scheduleForm.classId}
                  onChange={(e) => setScheduleForm((p) => ({ ...p, classId: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg text-xs"
                >
                  {db.classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Ruangan
                </label>
                <input
                  required
                  value={scheduleForm.room}
                  onChange={(e) => setScheduleForm((p) => ({ ...p, room: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg text-xs"
                />
              </div>
              <div className="pt-2 flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setScheduleModalOpen(false)}
                  className="px-4 py-2.5 min-h-[40px] text-xs font-medium border border-slate-300 dark:border-[#2D3B55] text-[#1B263B] dark:text-slate-200 rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2.5 min-h-[40px] text-xs font-semibold bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A] rounded-lg cursor-pointer"
                >
                  Simpan Jadwal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
