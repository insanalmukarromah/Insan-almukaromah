import React, { useEffect, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { APP_CONFIG } from '../../../shared/appConfig.ts';
import {
  type ActiveSessionUser,
  type AmsDatabaseState,
  calculateFinalGrade,
  calculateTahfidzScore,
  getPredicate,
} from '../../../shared/amsTypes.ts';
import { EvaluationBadge, exportToCsv, getRolePermissions } from './amsHelpers.tsx';

interface ReportsRaporModuleProps {
  initialTab?: 'laporan' | 'rapor';
  db: AmsDatabaseState;
  currentUser: ActiveSessionUser;
}

type ReportSubTab = 'rapor' | 'kehadiran' | 'nilai' | 'tahfidz';

export const ReportsRaporModule: React.FC<ReportsRaporModuleProps> = ({
  initialTab = 'rapor',
  db,
  currentUser,
}) => {
  const perms = getRolePermissions(currentUser.role);
  const [subTab, setSubTab] = useState<ReportSubTab>(
    initialTab === 'rapor' ? 'rapor' : perms.reportScope === 'tahfidz' ? 'tahfidz' : 'kehadiran'
  );

  // Scope available students strictly according to role
  const availableStudents = (() => {
    if (currentUser.role === 'santri' && currentUser.linkedStudentId) {
      return db.students.filter((s) => s.id === currentUser.linkedStudentId);
    }
    if (perms.reportScope === 'kelas' && currentUser.linkedClassId) {
      const scoped = db.students.filter((s) => s.classId === currentUser.linkedClassId);
      return scoped.length > 0 ? scoped : db.students;
    }
    if (perms.reportScope === 'kelas_diampu' && currentUser.linkedClassId) {
      const scoped = db.students.filter((s) => s.classId === currentUser.linkedClassId);
      return scoped.length > 0 ? scoped : db.students;
    }
    return db.students;
  })();

  const [selectedStudentId, setSelectedStudentId] = useState<string>(
    availableStudents[0]?.id ?? 's-1'
  );
  const [homeroomNote, setHomeroomNote] = useState<string>(
    'Ananda menunjukkan ketekunan yang baik dalam menjaga setoran bacaan dan hafalan. Terus pertahankan adab serta muroja’ah harian di rumah bersama orang tua.'
  );
  const [promotionDecision, setPromotionDecision] = useState<string>(
    'Naik ke jenjang berikutnya / Melanjutkan target juz lanjutan'
  );

  const visibleSubTabs: Array<{ id: ReportSubTab; label: string }> = (() => {
    if (perms.reportScope === 'rapor_only') {
      return [{ id: 'rapor', label: 'Rapor Digital' }];
    }
    if (perms.reportScope === 'tahfidz') {
      return [
        { id: 'rapor', label: 'Rapor Digital (View)' },
        { id: 'tahfidz', label: "Laporan Tahfidz & Muroja'ah" },
      ];
    }
    if (perms.reportScope === 'kelas_diampu') {
      return [
        { id: 'rapor', label: 'Rapor Digital (View)' },
        { id: 'kehadiran', label: 'Kehadiran Kelas Diampu' },
        { id: 'nilai', label: 'Nilai Mapel Diampu' },
      ];
    }
    return [
      { id: 'rapor', label: perms.reportScope === 'kelas' ? 'Rapor Digital (Cetak)' : 'Rapor Digital' },
      { id: 'kehadiran', label: perms.reportScope === 'kelas' ? 'Laporan Kehadiran Kelas' : 'Laporan Kehadiran' },
      { id: 'nilai', label: perms.reportScope === 'kelas' ? 'Laporan Nilai Kelas' : 'Laporan Nilai' },
      { id: 'tahfidz', label: "Laporan Tahfidz & Muroja'ah" },
    ];
  })();

  useEffect(() => {
    if (!visibleSubTabs.some((t) => t.id === subTab)) {
      setSubTab(visibleSubTabs[0]?.id ?? 'rapor');
    }
    if (!availableStudents.some((s) => s.id === selectedStudentId)) {
      setSelectedStudentId(availableStudents[0]?.id ?? 's-1');
    }
  }, [currentUser.role, currentUser.linkedStudentId, currentUser.linkedClassId]);

  const student = availableStudents.find((s) => s.id === selectedStudentId) ?? availableStudents[0];
  const studentClass = db.classes.find((c) => c.id === student?.classId);
  const homeroomTeacher = db.teachers.find((t) => t.id === studentClass?.homeroomTeacherId);

  const studentGrades = db.grades.filter((g) => g.studentId === student?.id);
  const studentAttendance = db.attendance.filter((a) => a.studentId === student?.id);
  const studentHanca = db.hancaRecords.filter((h) => h.studentId === student?.id);
  const latestHanca = studentHanca[studentHanca.length - 1];
  const studentTahfidz = db.tahfidzRecords.filter((t) => t.studentId === student?.id);

  const attCounts = {
    Hadir: studentAttendance.filter((a) => a.status === 'Hadir').length,
    Sakit: studentAttendance.filter((a) => a.status === 'Sakit').length,
    Izin: studentAttendance.filter((a) => a.status === 'Izin').length,
    Alpha: studentAttendance.filter((a) => a.status === 'Alpha').length,
    Terlambat: studentAttendance.filter((a) => a.status === 'Terlambat').length,
  };

  // Attendance summary scoped to availableStudents
  const attendanceReportRows = availableStudents.map((s) => {
    const records = db.attendance.filter((a) => a.studentId === s.id);
    const hadir = records.filter((r) => r.status === 'Hadir').length;
    const izin = records.filter((r) => r.status === 'Izin').length;
    const sakit = records.filter((r) => r.status === 'Sakit').length;
    const alpha = records.filter((r) => r.status === 'Alpha').length;
    const terlambat = records.filter((r) => r.status === 'Terlambat').length;
    const pct = records.length > 0 ? Math.round((hadir / records.length) * 100) : 100;
    return { student: s, hadir, izin, sakit, alpha, terlambat, pct };
  });

  // Grades report scoped by role
  const scopedReportGrades = db.grades.filter((g) => {
    const inStudents = availableStudents.some((s) => s.id === g.studentId);
    if (!inStudents) return false;
    if (
      perms.reportScope === 'kelas_diampu' &&
      currentUser.linkedSubjectIds &&
      currentUser.linkedSubjectIds.length > 0
    ) {
      return currentUser.linkedSubjectIds.includes(g.subjectId);
    }
    return true;
  });

  // Tahfidz & Muroja'ah report scoped by availableStudents
  const scopedTahfidzRecords = db.tahfidzRecords.filter((t) =>
    availableStudents.some((s) => s.id === t.studentId)
  );

  const getSubject = (id: string) => db.subjects.find((s) => s.id === id);

  return (
    <div className="space-y-6">
      {/* Header Controls (hidden when printing) */}
      <div className="no-print bg-white dark:bg-[#1B263B] border border-slate-200 dark:border-[#2D3B55] rounded-xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#1B263B] dark:text-white">
            Laporan Akademik & Rapor Digital
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            {perms.reportScope === 'rapor_only'
              ? 'Lihat rapor hasil belajar semester santri secara digital.'
              : 'Rekap laporan sesuai hak akses peran serta Rapor Digital terintegrasi.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-[#0F172A] rounded-lg w-full lg:w-auto">
          {visibleSubTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`px-3 py-2 min-h-[38px] text-xs font-medium rounded-md cursor-pointer flex-1 sm:flex-none whitespace-nowrap transition-colors ${
                subTab === tab.id
                  ? 'bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A] font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:text-[#1B263B] dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* RAPOR DIGITAL */}
      {subTab === 'rapor' && student && (
        <div className="space-y-4">
          <div className="no-print flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#1B263B] border border-slate-200 dark:border-[#2D3B55] rounded-xl p-4">
            <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap">
                Pilih Santri:
              </label>
              <select
                value={student.id}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="flex-1 sm:flex-none min-w-0 max-w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 dark:border-[#2D3B55] rounded-lg bg-white dark:bg-[#0F172A] font-medium text-[#1B263B] dark:text-white"
              >
                {availableStudents.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} (NIS {s.nis})
                  </option>
                ))}
              </select>
            </div>

            {perms.canPrintRapor ? (
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] text-xs font-semibold bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A] rounded-lg hover:bg-[#0F172A] dark:hover:bg-[#E3C15A] cursor-pointer whitespace-nowrap w-full sm:w-auto"
              >
                <Printer className="w-4 h-4 text-[#D4AF37] dark:text-[#0F172A] shrink-0" />
                <span>Cetak / Simpan PDF Rapor</span>
              </button>
            ) : (
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Mode View (Cetak hanya oleh Admin, Kepala Madrasah, atau Wali Kelas)
              </span>
            )}
          </div>

          {/* Official Printable Rapor Card */}
          <div className="print-only-card bg-white dark:bg-[#1B263B] print:bg-white border border-slate-200 dark:border-[#2D3B55] print:border-slate-200 rounded-xl p-5 sm:p-8 space-y-6">
            {/* Kop Lembaga */}
            <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b-2 border-[#1B263B] dark:border-[#D4AF37] print:border-[#1B263B]">
              <div className="flex items-center gap-4">
                <img
                  src={APP_CONFIG.logoPath}
                  alt={APP_CONFIG.brandName}
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 sm:w-14 sm:h-14 object-contain shrink-0 bg-white rounded-md p-0.5"
                />
                <div>
                  <p className="text-xs font-semibold text-[#B59024] dark:text-[#D4AF37] print:text-[#B59024] tracking-wide">
                    {APP_CONFIG.businessType}
                  </p>
                  <h2 className="text-lg sm:text-xl font-bold text-[#1B263B] dark:text-white print:text-[#1B263B]">
                    {APP_CONFIG.brandName}
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-300 print:text-slate-600">
                    {APP_CONFIG.contact.address}
                  </p>
                </div>
              </div>
              <div className="text-left sm:text-right">
                <p className="text-xs font-semibold text-[#1B263B] dark:text-white print:text-[#1B263B]">
                  LAPORAN HASIL BELAJAR SANTRI
                </p>
                <p className="text-xs font-mono text-slate-500 dark:text-slate-400 print:text-slate-500">
                  Semester Ganjil · 2026/2027
                </p>
              </div>
            </div>

            {/* Identitas Santri */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-[#F8FAFC] dark:bg-[#0F172A] print:bg-[#F8FAFC] border border-slate-200 dark:border-[#2D3B55] print:border-slate-200 rounded-lg p-4">
              <div className="space-y-1.5">
                <p>
                  <span className="text-slate-500 dark:text-slate-400 print:text-slate-500 inline-block w-24 sm:w-28">
                    Nama Santri
                  </span>
                  <span className="font-bold text-[#1B263B] dark:text-white print:text-[#1B263B]">
                    : {student.name}
                  </span>
                </p>
                <p>
                  <span className="text-slate-500 dark:text-slate-400 print:text-slate-500 inline-block w-24 sm:w-28">
                    NIS / NISN
                  </span>
                  <span className="font-mono text-[#1B263B] dark:text-slate-200 print:text-[#1B263B]">
                    : {student.nis} / {student.nisn}
                  </span>
                </p>
                <p>
                  <span className="text-slate-500 dark:text-slate-400 print:text-slate-500 inline-block w-24 sm:w-28">
                    Wali Santri
                  </span>
                  <span className="text-[#1B263B] dark:text-slate-200 print:text-[#1B263B]">
                    : {student.parentName}
                  </span>
                </p>
              </div>
              <div className="space-y-1.5">
                <p>
                  <span className="text-slate-500 dark:text-slate-400 print:text-slate-500 inline-block w-24 sm:w-28">
                    Kelas
                  </span>
                  <span className="font-semibold text-[#1B263B] dark:text-white print:text-[#1B263B]">
                    : {studentClass?.name ?? '-'}
                  </span>
                </p>
                <p>
                  <span className="text-slate-500 dark:text-slate-400 print:text-slate-500 inline-block w-24 sm:w-28">
                    Semester
                  </span>
                  <span className="text-[#1B263B] dark:text-slate-200 print:text-[#1B263B]">
                    : Ganjil
                  </span>
                </p>
                <p>
                  <span className="text-slate-500 dark:text-slate-400 print:text-slate-500 inline-block w-24 sm:w-28">
                    Tahun Ajaran
                  </span>
                  <span className="font-mono text-[#1B263B] dark:text-slate-200 print:text-[#1B263B]">
                    : 2026/2027
                  </span>
                </p>
              </div>
            </div>

            {/* Nilai Akademik */}
            <div>
              <h3 className="text-sm font-bold text-[#1B263B] dark:text-white print:text-[#1B263B] mb-2">
                A. Nilai Akademik
              </h3>
              <div className="overflow-x-auto border border-slate-200 dark:border-[#2D3B55] print:border-slate-200 rounded-lg">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-[#0F172A] print:bg-slate-50 border-b border-slate-200 dark:border-[#2D3B55] print:border-slate-200 text-slate-600 dark:text-slate-300 print:text-slate-600">
                      <th className="py-2.5 px-3 font-medium">Mata Pelajaran</th>
                      <th className="py-2.5 px-3 font-medium text-right">KKM</th>
                      <th className="py-2.5 px-3 font-medium text-right">Nilai Akhir</th>
                      <th className="py-2.5 px-3 font-medium text-center">Predikat</th>
                      <th className="py-2.5 px-3 font-medium">Deskripsi Kompetensi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-[#2D3B55] print:divide-slate-100">
                    {studentGrades.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="py-4 text-center text-slate-500 dark:text-slate-400 print:text-slate-500"
                        >
                          Belum ada nilai tercatat untuk semester ini.
                        </td>
                      </tr>
                    ) : (
                      studentGrades.map((g) => {
                        const sub = getSubject(g.subjectId);
                        const finalScore = calculateFinalGrade(g);
                        return (
                          <tr key={g.id}>
                            <td className="py-2.5 px-3 font-semibold text-[#1B263B] dark:text-white print:text-[#1B263B] whitespace-nowrap">
                              {sub?.name ?? '-'}
                            </td>
                            <td className="py-2.5 px-3 font-mono tabular-nums text-right text-slate-500 dark:text-slate-400 print:text-slate-500">
                              {sub?.kkm ?? 75}
                            </td>
                            <td className="py-2.5 px-3 font-mono tabular-nums text-right font-bold text-[#1B263B] dark:text-white print:text-[#1B263B]">
                              {finalScore.toFixed(1)}
                            </td>
                            <td className="py-2.5 px-3 font-mono font-bold text-center text-[#B59024] dark:text-[#D4AF37] print:text-[#B59024]">
                              {getPredicate(finalScore)}
                            </td>
                            <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300 print:text-slate-700 min-w-[180px]">
                              {g.teacherNote}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Perkembangan Bacaan Al-Qur'an / Iqra' (PRD §12) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="text-sm font-bold text-[#1B263B] dark:text-white print:text-[#1B263B] mb-2">
                  B. Perkembangan Bacaan Al-Qur’an / Iqra’ (Hanca)
                </h3>
                <div className="border border-slate-200 dark:border-[#2D3B55] print:border-slate-200 rounded-lg p-4 text-xs space-y-2">
                  {latestHanca ? (
                    <>
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-500 dark:text-slate-400 print:text-slate-500">
                          Program
                        </span>
                        <span className="font-semibold text-[#1B263B] dark:text-white print:text-[#1B263B]">
                          {latestHanca.programType}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-500 dark:text-slate-400 print:text-slate-500">
                          Jilid / Surah Terakhir
                        </span>
                        <span className="font-semibold text-[#1B263B] dark:text-white print:text-[#1B263B]">
                          {latestHanca.programType === "Iqra'"
                            ? `Iqra' ${latestHanca.iqraVolume}`
                            : `${latestHanca.surah} (Juz ${latestHanca.juz})`}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-500 dark:text-slate-400 print:text-slate-500">
                          Halaman Terakhir
                        </span>
                        <span className="font-mono font-semibold text-[#1B263B] dark:text-white print:text-[#1B263B]">
                          Halaman {latestHanca.page}
                        </span>
                      </div>
                      <div className="flex justify-between items-center gap-2">
                        <span className="text-slate-500 dark:text-slate-400 print:text-slate-500">
                          Evaluasi Terakhir
                        </span>
                        <EvaluationBadge status={latestHanca.evaluation} />
                      </div>
                      <p className="pt-2 border-t border-slate-100 dark:border-[#2D3B55] print:border-slate-100 text-slate-600 dark:text-slate-300 print:text-slate-600">
                        Catatan: {latestHanca.note}
                      </p>
                    </>
                  ) : (
                    <p className="text-slate-500 dark:text-slate-400 print:text-slate-500">
                      Belum ada catatan hanca pada semester ini.
                    </p>
                  )}
                </div>
              </div>

              {/* Kehadiran & Tahfidz */}
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-bold text-[#1B263B] dark:text-white print:text-[#1B263B] mb-2">
                    C. Capaian Tahfidz & Kehadiran
                  </h3>
                  <div className="border border-slate-200 dark:border-[#2D3B55] print:border-slate-200 rounded-lg p-4 text-xs space-y-2">
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500 dark:text-slate-400 print:text-slate-500">
                        Setoran Tahfidz Lancar
                      </span>
                      <span className="font-mono font-bold text-[#1B263B] dark:text-white print:text-[#1B263B]">
                        {studentTahfidz
                          .filter((t) => t.evaluation === 'Lancar')
                          .reduce((acc, t) => acc + t.totalVerses, 0)}{' '}
                        Ayat
                      </span>
                    </div>
                    <div className="pt-2 border-t border-slate-100 dark:border-[#2D3B55] print:border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                      <div className="bg-slate-50 dark:bg-[#0F172A] print:bg-slate-50 rounded p-2">
                        <span className="block font-mono font-bold text-sm text-[#1B263B] dark:text-white print:text-[#1B263B]">
                          {attCounts.Hadir}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400 print:text-slate-500">
                          Hadir
                        </span>
                      </div>
                      <div className="bg-slate-50 dark:bg-[#0F172A] print:bg-slate-50 rounded p-2">
                        <span className="block font-mono font-bold text-sm text-[#1B263B] dark:text-white print:text-[#1B263B]">
                          {attCounts.Sakit}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400 print:text-slate-500">
                          Sakit
                        </span>
                      </div>
                      <div className="bg-slate-50 dark:bg-[#0F172A] print:bg-slate-50 rounded p-2">
                        <span className="block font-mono font-bold text-sm text-[#1B263B] dark:text-white print:text-[#1B263B]">
                          {attCounts.Izin}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400 print:text-slate-500">
                          Izin
                        </span>
                      </div>
                      <div className="bg-slate-50 dark:bg-[#0F172A] print:bg-slate-50 rounded p-2">
                        <span className="block font-mono font-bold text-sm text-[#1B263B] dark:text-white print:text-[#1B263B]">
                          {attCounts.Alpha}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400 print:text-slate-500">
                          Alpha
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Catatan Wali Kelas & Keputusan */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="border border-slate-200 dark:border-[#2D3B55] print:border-slate-200 rounded-lg p-4">
                <p className="font-semibold text-[#1B263B] dark:text-white print:text-[#1B263B] mb-1">
                  Catatan Wali Kelas
                </p>
                {perms.canEditRaporNotes ? (
                  <textarea
                    rows={2}
                    value={homeroomNote}
                    onChange={(e) => setHomeroomNote(e.target.value)}
                    className="w-full text-xs text-slate-700 dark:text-slate-200 print:text-slate-700 bg-white dark:bg-[#0F172A] print:bg-white border border-slate-200 dark:border-[#2D3B55] print:border-slate-200 rounded p-2"
                  />
                ) : (
                  <p className="text-slate-700 dark:text-slate-300 print:text-slate-700 leading-relaxed">
                    {homeroomNote}
                  </p>
                )}
              </div>
              <div className="border border-slate-200 dark:border-[#2D3B55] print:border-slate-200 rounded-lg p-4">
                <p className="font-semibold text-[#1B263B] dark:text-white print:text-[#1B263B] mb-1">
                  Keputusan Kenaikan Kelas
                </p>
                {perms.canEditRaporNotes ? (
                  <input
                    type="text"
                    value={promotionDecision}
                    onChange={(e) => setPromotionDecision(e.target.value)}
                    className="w-full text-xs font-medium text-[#1B263B] dark:text-white print:text-[#1B263B] bg-white dark:bg-[#0F172A] print:bg-white border border-slate-200 dark:border-[#2D3B55] print:border-slate-200 rounded p-2"
                  />
                ) : (
                  <p className="font-medium text-[#1B263B] dark:text-white print:text-[#1B263B]">
                    {promotionDecision}
                  </p>
                )}
              </div>
            </div>

            {/* Tanda Tangan */}
            <div className="pt-6 grid grid-cols-1 sm:grid-cols-3 gap-6 text-center text-xs text-slate-700 dark:text-slate-300 print:text-slate-700">
              <div>
                <p>Guru Al-Qur’an / Pengampu</p>
                <div className="h-12 sm:h-14" />
                <p className="font-bold text-[#1B263B] dark:text-white print:text-[#1B263B] underline">
                  Ust. Deden Supriatna
                </p>
              </div>
              <div>
                <p>Wali Kelas</p>
                <div className="h-12 sm:h-14" />
                <p className="font-bold text-[#1B263B] dark:text-white print:text-[#1B263B] underline">
                  {homeroomTeacher?.fullName ?? 'Ustadzah Nurhayati, S.Ag'}
                </p>
              </div>
              <div>
                <p>Bandung, Juli 2026</p>
                <p>Kepala Lembaga</p>
                <div className="h-8 sm:h-10" />
                <p className="font-bold text-[#1B263B] dark:text-white print:text-[#1B263B] underline">
                  H. Rahmat Hidayat, M.Pd.I
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* LAPORAN KEHADIRAN */}
      {subTab === 'kehadiran' && (
        <div className="bg-white dark:bg-[#1B263B] border border-slate-200 dark:border-[#2D3B55] rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-[#1B263B] dark:text-white">
              Rekap Laporan Kehadiran Santri
            </h2>
            <button
              type="button"
              onClick={() =>
                exportToCsv(
                  'laporan_kehadiran_insan_al_mukaromah.csv',
                  ['NIS', 'Nama Santri', 'Hadir', 'Izin', 'Sakit', 'Alpha', 'Terlambat', 'Persentase'],
                  attendanceReportRows.map((r) => [
                    r.student.nis,
                    r.student.name,
                    r.hadir,
                    r.izin,
                    r.sakit,
                    r.alpha,
                    r.terlambat,
                    `${r.pct}%`,
                  ])
                )
              }
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[40px] text-xs font-semibold bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A] rounded-lg cursor-pointer whitespace-nowrap w-full sm:w-auto"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>Export Excel (CSV)</span>
            </button>
          </div>
          <div className="overflow-x-auto border border-slate-200 dark:border-[#2D3B55] rounded-lg">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 dark:bg-[#0F172A] border-b border-slate-200 dark:border-[#2D3B55] text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4 font-medium">Nama Santri</th>
                  <th className="py-3 px-3 font-medium text-right">Hadir</th>
                  <th className="py-3 px-3 font-medium text-right">Izin</th>
                  <th className="py-3 px-3 font-medium text-right">Sakit</th>
                  <th className="py-3 px-3 font-medium text-right">Alpha</th>
                  <th className="py-3 px-3 font-medium text-right">Terlambat</th>
                  <th className="py-3 px-4 font-medium text-right">Persentase</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#2D3B55]">
                {attendanceReportRows.map((row) => (
                  <tr key={row.student.id} className="hover:bg-slate-50 dark:hover:bg-[#0F172A]/60">
                    <td className="py-3 px-4 font-semibold text-[#1B263B] dark:text-white whitespace-nowrap">
                      {row.student.name}
                    </td>
                    <td className="py-3 px-3 font-mono tabular-nums text-xs text-right text-slate-700 dark:text-slate-200">
                      {row.hadir}
                    </td>
                    <td className="py-3 px-3 font-mono tabular-nums text-xs text-right text-slate-700 dark:text-slate-200">
                      {row.izin}
                    </td>
                    <td className="py-3 px-3 font-mono tabular-nums text-xs text-right text-slate-700 dark:text-slate-200">
                      {row.sakit}
                    </td>
                    <td className="py-3 px-3 font-mono tabular-nums text-xs text-right text-slate-700 dark:text-slate-200">
                      {row.alpha}
                    </td>
                    <td className="py-3 px-3 font-mono tabular-nums text-xs text-right text-slate-700 dark:text-slate-200">
                      {row.terlambat}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-xs font-bold text-right text-[#1B263B] dark:text-[#D4AF37]">
                      {row.pct}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* LAPORAN NILAI */}
      {subTab === 'nilai' && (
        <div className="bg-white dark:bg-[#1B263B] border border-slate-200 dark:border-[#2D3B55] rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-[#1B263B] dark:text-white">
              {perms.reportScope === 'kelas_diampu'
                ? 'Laporan Nilai Mata Pelajaran Diampu'
                : perms.reportScope === 'kelas'
                  ? 'Laporan Nilai Kelas'
                  : 'Laporan Nilai Akademik Lengkap'}
            </h2>
            {perms.canExportReports && (
              <button
                type="button"
                onClick={() =>
                  exportToCsv(
                    'laporan_nilai_insan_al_mukaromah.csv',
                    ['Santri', 'Mata Pelajaran', 'Harian', 'Tugas', 'UTS', 'UAS', 'Akhir', 'Predikat', 'KKM'],
                    scopedReportGrades.map((g) => {
                      const sub = getSubject(g.subjectId);
                      const finalScore = calculateFinalGrade(g);
                      return [
                        db.students.find((s) => s.id === g.studentId)?.name ?? '-',
                        sub?.name ?? '-',
                        g.dailyScore,
                        g.taskScore,
                        g.utsScore,
                        g.uasScore,
                        finalScore,
                        getPredicate(finalScore),
                        sub?.kkm ?? 75,
                      ];
                    })
                  )
                }
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[40px] text-xs font-semibold bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A] rounded-lg cursor-pointer whitespace-nowrap w-full sm:w-auto"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span>Export Excel (CSV)</span>
              </button>
            )}
          </div>
          <div className="overflow-x-auto border border-slate-200 dark:border-[#2D3B55] rounded-lg">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 dark:bg-[#0F172A] border-b border-slate-200 dark:border-[#2D3B55] text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4 font-medium">Santri</th>
                  <th className="py-3 px-4 font-medium">Mata Pelajaran</th>
                  <th className="py-3 px-3 font-medium text-right">Harian</th>
                  <th className="py-3 px-3 font-medium text-right">Tugas</th>
                  <th className="py-3 px-3 font-medium text-right">UTS</th>
                  <th className="py-3 px-3 font-medium text-right">UAS</th>
                  <th className="py-3 px-4 font-medium text-right">Akhir</th>
                  <th className="py-3 px-4 font-medium text-center">Predikat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#2D3B55]">
                {scopedReportGrades.map((g) => {
                  const sub = getSubject(g.subjectId);
                  const finalScore = calculateFinalGrade(g);
                  return (
                    <tr key={g.id} className="hover:bg-slate-50 dark:hover:bg-[#0F172A]/60">
                      <td className="py-3 px-4 font-semibold text-[#1B263B] dark:text-white whitespace-nowrap">
                        {db.students.find((s) => s.id === g.studentId)?.name ?? '-'}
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
                      <td className="py-3 px-4 font-mono tabular-nums text-xs font-bold text-right text-[#1B263B] dark:text-white">
                        {finalScore.toFixed(1)}
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-center text-[#B59024] dark:text-[#D4AF37]">
                        {getPredicate(finalScore)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* LAPORAN TAHFIDZ & MUROJA'AH */}
      {subTab === 'tahfidz' && (
        <div className="bg-white dark:bg-[#1B263B] border border-slate-200 dark:border-[#2D3B55] rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-[#1B263B] dark:text-white">
              Laporan Setoran Tahfidz & Muroja’ah
            </h2>
            {perms.canExportReports && (
              <button
                type="button"
                onClick={() =>
                  exportToCsv(
                    'laporan_tahfidz_murojaah_insan_al_mukaromah.csv',
                    ['Tanggal', 'Santri', 'Jenis', 'Juz', 'Surah', 'Ayat', 'Skor', 'Predikat', 'Evaluasi'],
                    scopedTahfidzRecords.map((t) => {
                      const score = calculateTahfidzScore(t);
                      return [
                        t.date,
                        db.students.find((s) => s.id === t.studentId)?.name ?? '-',
                        t.depositType,
                        t.juz,
                        t.surah,
                        `${t.verseStart}-${t.verseEnd}`,
                        score.toFixed(1),
                        getPredicate(score),
                        t.evaluation,
                      ];
                    })
                  )
                }
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[40px] text-xs font-semibold bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A] rounded-lg cursor-pointer whitespace-nowrap w-full sm:w-auto"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span>Export Excel (CSV)</span>
              </button>
            )}
          </div>
          <div className="overflow-x-auto border border-slate-200 dark:border-[#2D3B55] rounded-lg">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 dark:bg-[#0F172A] border-b border-slate-200 dark:border-[#2D3B55] text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4 font-medium">Tanggal</th>
                  <th className="py-3 px-4 font-medium">Santri</th>
                  <th className="py-3 px-4 font-medium">Jenis</th>
                  <th className="py-3 px-4 font-medium">Juz & Surah</th>
                  <th className="py-3 px-4 font-medium text-right">Skor</th>
                  <th className="py-3 px-4 font-medium">Evaluasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#2D3B55]">
                {scopedTahfidzRecords.map((item) => {
                  const score = calculateTahfidzScore(item);
                  return (
                    <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-[#0F172A]/60">
                      <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {item.date}
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#1B263B] dark:text-white whitespace-nowrap">
                        {db.students.find((s) => s.id === item.studentId)?.name ?? '-'}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {item.depositType}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-200">
                        Juz {item.juz} · {item.surah} ({item.verseStart}–{item.verseEnd})
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-xs font-bold text-right text-[#1B263B] dark:text-[#D4AF37]">
                        {score.toFixed(1)} ({getPredicate(score)})
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <EvaluationBadge status={item.evaluation} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
