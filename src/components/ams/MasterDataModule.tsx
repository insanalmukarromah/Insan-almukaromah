import React, { useState } from 'react';
import { Plus, Search, Download, Trash2, Pencil, X } from 'lucide-react';
import type {
  ActiveSessionUser,
  AmsDatabaseState,
  Student,
  Teacher,
} from '../../../shared/amsTypes.ts';
import { exportToCsv, getRolePermissions } from './amsHelpers.tsx';

interface MasterDataModuleProps {
  db: AmsDatabaseState;
  currentUser: ActiveSessionUser;
  onUpdateDb: (updater: (prev: AmsDatabaseState) => AmsDatabaseState, auditAction?: string) => void;
}

type MasterTab = 'siswa' | 'guru' | 'kelas' | 'mapel';

export const MasterDataModule: React.FC<MasterDataModuleProps> = ({
  db,
  currentUser,
  onUpdateDb,
}) => {
  const perms = getRolePermissions(currentUser.role);
  const [activeTab, setActiveTab] = useState<MasterTab>('siswa');
  const [search, setSearch] = useState('');

  const [studentModalOpen, setStudentModalOpen] = useState(false);
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);
  const [studentForm, setStudentForm] = useState({
    nis: '',
    nisn: '',
    name: '',
    gender: 'L' as 'L' | 'P',
    birthPlace: 'Bandung',
    birthDate: '2015-05-10',
    address: '',
    parentName: '',
    parentPhone: '',
    classId: db.classes[0]?.id ?? 'c-1',
    tahfidzProgramId: db.tahfidzPrograms[0]?.id ?? 'tp-1',
    status: 'Aktif' as Student['status'],
  });

  const [teacherModalOpen, setTeacherModalOpen] = useState(false);
  const [teacherForm, setTeacherForm] = useState({
    nip: '',
    fullName: '',
    gender: 'L' as 'L' | 'P',
    email: '',
    phone: '',
    position: 'Guru Al-Qur’an',
    employmentStatus: 'Tetap' as Teacher['employmentStatus'],
  });

  const getClassName = (id: string) => db.classes.find((c) => c.id === id)?.name ?? '-';
  const getTeacherName = (id: string) => db.teachers.find((t) => t.id === id)?.fullName ?? '-';
  const getProgramName = (id: string) =>
    db.tahfidzPrograms.find((p) => p.id === id)?.name ?? '-';

  const visibleStudents = db.students.filter((s) => {
    if (currentUser.role === 'siswa' && currentUser.linkedStudentId) {
      if (s.id !== currentUser.linkedStudentId) return false;
    }
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      s.name.toLowerCase().includes(q) ||
      s.nis.toLowerCase().includes(q) ||
      s.parentName.toLowerCase().includes(q)
    );
  });

  const visibleTeachers = db.teachers.filter((t) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return t.fullName.toLowerCase().includes(q) || t.nip.toLowerCase().includes(q);
  });

  const openAddStudent = () => {
    setEditingStudentId(null);
    setStudentForm({
      nis: `2026010${db.students.length + 1}`,
      nisn: `015${Math.floor(1000000 + Math.random() * 8999999)}`,
      name: '',
      gender: 'L',
      birthPlace: 'Bandung',
      birthDate: '2016-01-15',
      address: 'Cibiru Wetan, Kec. Cileunyi, Kab. Bandung',
      parentName: '',
      parentPhone: '',
      classId: db.classes[0]?.id ?? 'c-1',
      tahfidzProgramId: db.tahfidzPrograms[0]?.id ?? 'tp-1',
      status: 'Aktif',
    });
    setStudentModalOpen(true);
  };

  const openEditStudent = (s: Student) => {
    setEditingStudentId(s.id);
    setStudentForm({
      nis: s.nis,
      nisn: s.nisn,
      name: s.name,
      gender: s.gender,
      birthPlace: s.birthPlace,
      birthDate: s.birthDate,
      address: s.address,
      parentName: s.parentName,
      parentPhone: s.parentPhone,
      classId: s.classId,
      tahfidzProgramId: s.tahfidzProgramId,
      status: s.status,
    });
    setStudentModalOpen(true);
  };

  const saveStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentForm.name.trim()) return;

    if (editingStudentId) {
      onUpdateDb(
        (prev) => ({
          ...prev,
          students: prev.students.map((st) =>
            st.id === editingStudentId ? { ...st, ...studentForm } : st
          ),
        }),
        `Memperbarui data santri ${studentForm.name}`
      );
    } else {
      const newStudent: Student = {
        id: `s-${Date.now()}`,
        religion: 'Islam',
        entryYear: 2026,
        ...studentForm,
      };
      onUpdateDb(
        (prev) => ({
          ...prev,
          students: [...prev.students, newStudent],
        }),
        `Menambahkan santri baru ${studentForm.name}`
      );
    }
    setStudentModalOpen(false);
  };

  const deleteStudent = (id: string, name: string) => {
    onUpdateDb(
      (prev) => ({
        ...prev,
        students: prev.students.filter((s) => s.id !== id),
      }),
      `Menghapus data santri ${name}`
    );
  };

  const saveTeacher = (e: React.FormEvent) => {
    e.preventDefault();
    if (!teacherForm.fullName.trim()) return;
    const newTeacher: Teacher = {
      id: `t-${Date.now()}`,
      nip: teacherForm.nip || `IAM-2026-00${db.teachers.length + 1}`,
      fullName: teacherForm.fullName,
      gender: teacherForm.gender,
      birthPlaceDate: 'Bandung, 12 Maret 1992',
      religion: 'Islam',
      address: 'Cibiru Wetan, Kab. Bandung',
      email: teacherForm.email || 'pengajar@insanalmukaromah.sch.id',
      phone: teacherForm.phone || '0813-0000-0000',
      employmentStatus: teacherForm.employmentStatus,
      position: teacherForm.position,
      subjectIds: ['sub-1'],
      homeroomClassId: null,
      joinedDate: new Date().toISOString().slice(0, 10),
    };
    onUpdateDb(
      (prev) => ({
        ...prev,
        teachers: [...prev.teachers, newTeacher],
      }),
      `Menambahkan guru baru ${teacherForm.fullName}`
    );
    setTeacherModalOpen(false);
  };

  const handleExportMaster = () => {
    if (activeTab === 'siswa') {
      exportToCsv(
        'data_santri_insan_al_mukaromah.csv',
        ['NIS', 'NISN', 'Nama Santri', 'L/P', 'Kelas', 'Program Tahfidz', 'Orang Tua', 'HP', 'Status'],
        visibleStudents.map((s) => [
          s.nis,
          s.nisn,
          s.name,
          s.gender,
          getClassName(s.classId),
          getProgramName(s.tahfidzProgramId),
          s.parentName,
          s.parentPhone,
          s.status,
        ])
      );
    } else if (activeTab === 'guru') {
      exportToCsv(
        'data_guru_insan_al_mukaromah.csv',
        ['NIP', 'Nama Lengkap', 'Jabatan', 'Status', 'Email', 'Nomor HP'],
        visibleTeachers.map((t) => [
          t.nip,
          t.fullName,
          t.position,
          t.employmentStatus,
          t.email,
          t.phone,
        ])
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-[#1B263B] border border-[#E2E8F0] dark:border-[#2D3B55] rounded-xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#1B263B] dark:text-white">
            Master Data Akademik
          </h1>
          <p className="text-sm text-[#475569] dark:text-slate-300 mt-1">
            Pengelolaan data guru, santri, rombongan belajar, dan mata pelajaran lembaga.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-[#0F172A] rounded-lg">
          {(
            [
              { id: 'siswa', label: 'Data Siswa' },
              ...(perms.canViewTeachers ? [{ id: 'guru', label: 'Data Guru' }] : []),
              { id: 'kelas', label: 'Data Kelas' },
              { id: 'mapel', label: 'Mata Pelajaran' },
            ] as Array<{ id: MasterTab; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A]'
                  : 'text-slate-600 dark:text-slate-300 hover:text-[#1B263B] dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, NIS, atau NIP..."
            className="w-full min-h-[42px] pl-9 pr-4 py-2 text-sm bg-white dark:bg-[#1B263B] text-[#1B263B] dark:text-white border border-slate-300 dark:border-[#2D3B55] rounded-lg focus:outline-none focus:border-[#D4AF37]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(activeTab === 'siswa' || activeTab === 'guru') && perms.canExportReports && (
            <button
              type="button"
              onClick={handleExportMaster}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-white dark:bg-[#1B263B] border border-slate-300 dark:border-[#2D3B55] text-[#1B263B] dark:text-white rounded-lg hover:border-[#1B263B] dark:hover:border-[#D4AF37] cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Excel (CSV)</span>
            </button>
          )}
          {perms.canCrudMaster && activeTab === 'siswa' && (
            <button
              type="button"
              onClick={openAddStudent}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A] rounded-lg hover:bg-[#0F172A] dark:hover:bg-white cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Santri</span>
            </button>
          )}
          {perms.canCrudMaster && activeTab === 'guru' && (
            <button
              type="button"
              onClick={() => setTeacherModalOpen(true)}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A] rounded-lg hover:bg-[#0F172A] dark:hover:bg-white cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Guru</span>
            </button>
          )}
        </div>
      </div>

      {/* Table Area */}
      <div className="bg-white dark:bg-[#1B263B] border border-[#E2E8F0] dark:border-[#2D3B55] rounded-xl overflow-hidden">
        {activeTab === 'siswa' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 dark:bg-[#0F172A] border-b border-[#E2E8F0] dark:border-[#2D3B55] text-xs text-slate-500 dark:text-slate-300">
                  <th className="py-3 px-4 font-medium">NIS / NISN</th>
                  <th className="py-3 px-4 font-medium">Nama Santri</th>
                  <th className="py-3 px-4 font-medium">Kelas</th>
                  <th className="py-3 px-4 font-medium">Program Tahfidz</th>
                  <th className="py-3 px-4 font-medium">Wali Santri</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  {perms.canCrudMaster && <th className="py-3 px-4 font-medium text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#2D3B55]">
                {visibleStudents.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-[#0F172A]/40">
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300">
                      <span className="font-semibold text-[#1B263B] dark:text-white">{s.nis}</span>
                      <span className="block text-slate-400">{s.nisn}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-semibold text-[#1B263B] dark:text-white">{s.name}</span>
                      <span className="block text-xs text-slate-500 dark:text-slate-400">
                        {s.gender === 'L' ? 'Laki-laki' : 'Perempuan'} · Masuk {s.entryYear}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-200">
                      {getClassName(s.classId)}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-200">
                      {getProgramName(s.tahfidzProgramId)}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-200">
                      <span>{s.parentName}</span>
                      <span className="block font-mono text-slate-500 dark:text-slate-400">
                        {s.parentPhone}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      {s.status}
                    </td>
                    {perms.canCrudMaster && (
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditStudent(s)}
                          className="p-2 text-slate-500 dark:text-slate-300 hover:text-[#1B263B] dark:hover:text-[#D4AF37] cursor-pointer"
                          title="Edit santri"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteStudent(s.id, s.name)}
                          className="p-2 text-slate-500 dark:text-slate-300 hover:text-red-600 cursor-pointer ml-1"
                          title="Hapus santri"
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
        )}

        {activeTab === 'guru' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 dark:bg-[#0F172A] border-b border-[#E2E8F0] dark:border-[#2D3B55] text-xs text-slate-500 dark:text-slate-300">
                  <th className="py-3 px-4 font-medium">NIP</th>
                  <th className="py-3 px-4 font-medium">Nama Lengkap</th>
                  <th className="py-3 px-4 font-medium">Jabatan & Status</th>
                  <th className="py-3 px-4 font-medium">Wali Kelas</th>
                  <th className="py-3 px-4 font-medium">Kontak</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#2D3B55]">
                {visibleTeachers.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50 dark:hover:bg-[#0F172A]/40">
                    <td className="py-3 px-4 font-mono tabular-nums text-xs font-semibold text-[#1B263B] dark:text-[#D4AF37]">
                      {t.nip}
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-semibold text-[#1B263B] dark:text-white">
                        {t.fullName}
                      </span>
                      <span className="block text-xs text-slate-500 dark:text-slate-400">
                        {t.email}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-200">
                      <span>{t.position}</span>
                      <span className="block text-slate-500 dark:text-slate-400">
                        {t.employmentStatus}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-200">
                      {t.homeroomClassId ? getClassName(t.homeroomClassId) : '—'}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-600 dark:text-slate-300">
                      {t.phone}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'kelas' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 dark:bg-[#0F172A] border-b border-[#E2E8F0] dark:border-[#2D3B55] text-xs text-slate-500 dark:text-slate-300">
                  <th className="py-3 px-4 font-medium">Nama Kelas</th>
                  <th className="py-3 px-4 font-medium">Tingkat</th>
                  <th className="py-3 px-4 font-medium">Wali Kelas</th>
                  <th className="py-3 px-4 font-medium">Tahun Ajaran</th>
                  <th className="py-3 px-4 font-medium text-right">Santri / Kapasitas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#2D3B55]">
                {db.classes.map((c) => {
                  const count = db.students.filter((s) => s.classId === c.id).length;
                  return (
                    <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-[#0F172A]/40">
                      <td className="py-3 px-4 font-semibold text-[#1B263B] dark:text-white">
                        {c.name}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-200">
                        {c.level}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-200">
                        {getTeacherName(c.homeroomTeacherId)}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-600 dark:text-slate-300">
                        {c.academicYear}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-xs text-right font-semibold text-[#1B263B] dark:text-white">
                        {count} / {c.capacity}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'mapel' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 dark:bg-[#0F172A] border-b border-[#E2E8F0] dark:border-[#2D3B55] text-xs text-slate-500 dark:text-slate-300">
                  <th className="py-3 px-4 font-medium">Kode Mapel</th>
                  <th className="py-3 px-4 font-medium">Nama Mata Pelajaran</th>
                  <th className="py-3 px-4 font-medium">Guru Pengampu</th>
                  <th className="py-3 px-4 font-medium text-right">Jam/Pekan</th>
                  <th className="py-3 px-4 font-medium text-right">KKM</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#2D3B55]">
                {db.subjects.map((sub) => (
                  <tr key={sub.id} className="hover:bg-slate-50 dark:hover:bg-[#0F172A]/40">
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-[#B59024] dark:text-[#D4AF37]">
                      {sub.code}
                    </td>
                    <td className="py-3 px-4 font-semibold text-[#1B263B] dark:text-white">
                      {sub.name}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-200">
                      {getTeacherName(sub.teacherId)}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-right text-slate-700 dark:text-slate-200">
                      {sub.weeklyHours} JP
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-right font-bold text-[#1B263B] dark:text-white">
                      {sub.kkm}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add/Edit Student Modal (landscape-safe scrollable) */}
      {studentModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/70 p-3 sm:p-4">
          <div className="bg-white dark:bg-[#1B263B] border border-[#E2E8F0] dark:border-[#2D3B55] rounded-xl max-w-lg w-full max-h-[92dvh] overflow-y-auto p-6 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0] dark:border-[#2D3B55]">
              <h3 className="text-base font-bold text-[#1B263B] dark:text-white">
                {editingStudentId ? 'Edit Data Santri' : 'Tambah Santri Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setStudentModalOpen(false)}
                className="p-2 text-slate-400 hover:text-[#1B263B] dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={saveStudent} className="mt-4 space-y-3 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    NIS
                  </label>
                  <input
                    required
                    value={studentForm.nis}
                    onChange={(e) => setStudentForm((p) => ({ ...p, nis: e.target.value }))}
                    className="w-full min-h-[42px] px-3 py-2 bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white border border-slate-300 dark:border-[#2D3B55] rounded-lg font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    NISN
                  </label>
                  <input
                    required
                    value={studentForm.nisn}
                    onChange={(e) => setStudentForm((p) => ({ ...p, nisn: e.target.value }))}
                    className="w-full min-h-[42px] px-3 py-2 bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white border border-slate-300 dark:border-[#2D3B55] rounded-lg font-mono text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Nama Lengkap
                </label>
                <input
                  required
                  value={studentForm.name}
                  onChange={(e) => setStudentForm((p) => ({ ...p, name: e.target.value }))}
                  className="w-full min-h-[42px] px-3 py-2 bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white border border-slate-300 dark:border-[#2D3B55] rounded-lg"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Kelas
                  </label>
                  <select
                    value={studentForm.classId}
                    onChange={(e) => setStudentForm((p) => ({ ...p, classId: e.target.value }))}
                    className="w-full min-h-[42px] px-3 py-2 bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white border border-slate-300 dark:border-[#2D3B55] rounded-lg text-xs"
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
                    Program Tahfidz
                  </label>
                  <select
                    value={studentForm.tahfidzProgramId}
                    onChange={(e) =>
                      setStudentForm((p) => ({ ...p, tahfidzProgramId: e.target.value }))
                    }
                    className="w-full min-h-[42px] px-3 py-2 bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white border border-slate-300 dark:border-[#2D3B55] rounded-lg text-xs"
                  >
                    {db.tahfidzPrograms.map((tp) => (
                      <option key={tp.id} value={tp.id}>
                        {tp.name} ({tp.target})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Nama Orang Tua
                  </label>
                  <input
                    required
                    value={studentForm.parentName}
                    onChange={(e) => setStudentForm((p) => ({ ...p, parentName: e.target.value }))}
                    className="w-full min-h-[42px] px-3 py-2 bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white border border-slate-300 dark:border-[#2D3B55] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Nomor HP Orang Tua
                  </label>
                  <input
                    required
                    value={studentForm.parentPhone}
                    onChange={(e) =>
                      setStudentForm((p) => ({ ...p, parentPhone: e.target.value }))
                    }
                    className="w-full min-h-[42px] px-3 py-2 bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white border border-slate-300 dark:border-[#2D3B55] rounded-lg font-mono text-xs"
                  />
                </div>
              </div>
              <div className="pt-3 flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setStudentModalOpen(false)}
                  className="min-h-[42px] px-4 py-2 text-xs font-medium border border-slate-300 dark:border-[#2D3B55] text-[#1B263B] dark:text-slate-200 rounded-lg"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-4 py-2 text-xs font-semibold bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A] rounded-lg"
                >
                  Simpan Data
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Teacher Modal */}
      {teacherModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/70 p-3 sm:p-4">
          <div className="bg-white dark:bg-[#1B263B] border border-[#E2E8F0] dark:border-[#2D3B55] rounded-xl max-w-md w-full max-h-[92dvh] overflow-y-auto p-6 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0] dark:border-[#2D3B55]">
              <h3 className="text-base font-bold text-[#1B263B] dark:text-white">
                Tambah Data Guru
              </h3>
              <button
                type="button"
                onClick={() => setTeacherModalOpen(false)}
                className="p-2 text-slate-400 hover:text-[#1B263B] dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={saveTeacher} className="mt-4 space-y-3 text-sm">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  NIP
                </label>
                <input
                  value={teacherForm.nip}
                  onChange={(e) => setTeacherForm((p) => ({ ...p, nip: e.target.value }))}
                  placeholder={`IAM-2026-00${db.teachers.length + 1}`}
                  className="w-full min-h-[42px] px-3 py-2 bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white border border-slate-300 dark:border-[#2D3B55] rounded-lg font-mono text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Nama Lengkap
                </label>
                <input
                  required
                  value={teacherForm.fullName}
                  onChange={(e) => setTeacherForm((p) => ({ ...p, fullName: e.target.value }))}
                  className="w-full min-h-[42px] px-3 py-2 bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white border border-slate-300 dark:border-[#2D3B55] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Jabatan
                </label>
                <input
                  required
                  value={teacherForm.position}
                  onChange={(e) => setTeacherForm((p) => ({ ...p, position: e.target.value }))}
                  className="w-full min-h-[42px] px-3 py-2 bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white border border-slate-300 dark:border-[#2D3B55] rounded-lg"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={teacherForm.email}
                    onChange={(e) => setTeacherForm((p) => ({ ...p, email: e.target.value }))}
                    className="w-full min-h-[42px] px-3 py-2 bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white border border-slate-300 dark:border-[#2D3B55] rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Nomor HP
                  </label>
                  <input
                    value={teacherForm.phone}
                    onChange={(e) => setTeacherForm((p) => ({ ...p, phone: e.target.value }))}
                    className="w-full min-h-[42px] px-3 py-2 bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white border border-slate-300 dark:border-[#2D3B55] rounded-lg font-mono text-xs"
                  />
                </div>
              </div>
              <div className="pt-3 flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setTeacherModalOpen(false)}
                  className="min-h-[42px] px-4 py-2 text-xs font-medium border border-slate-300 dark:border-[#2D3B55] text-[#1B263B] dark:text-slate-200 rounded-lg"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-4 py-2 text-xs font-semibold bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A] rounded-lg"
                >
                  Simpan Guru
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
