import React, { useState } from 'react';
import { Plus, Search, Download, Trash2, Pencil, X } from 'lucide-react';
import type {
  ActiveSessionUser,
  AmsDatabaseState,
  Classroom,
  RegistrationLead,
  Student,
  Subject,
  TahfidzProgram,
  Teacher,
} from '../../../shared/amsTypes.ts';
import { exportToCsv, getRolePermissions } from './amsHelpers.tsx';

interface MasterDataModuleProps {
  db: AmsDatabaseState;
  currentUser: ActiveSessionUser;
  onUpdateDb: (updater: (prev: AmsDatabaseState) => AmsDatabaseState, auditAction?: string) => void;
}

type MasterTab = 'santri' | 'guru' | 'kelas' | 'mapel' | 'program' | 'pendaftar';

export const MasterDataModule: React.FC<MasterDataModuleProps> = ({
  db,
  currentUser,
  onUpdateDb,
}) => {
  const perms = getRolePermissions(currentUser.role);
  const [activeTab, setActiveTab] = useState<MasterTab>('santri');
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
  const [editingTeacherId, setEditingTeacherId] = useState<string | null>(null);
  const [teacherForm, setTeacherForm] = useState({
    nip: '',
    fullName: '',
    gender: 'L' as 'L' | 'P',
    email: '',
    phone: '',
    position: 'Guru Al-Qur’an',
    employmentStatus: 'Tetap' as Teacher['employmentStatus'],
    homeroomClassId: '' as string,
  });

  // Classroom CRUD state
  const [classModalOpen, setClassModalOpen] = useState(false);
  const [editingClassId, setEditingClassId] = useState<string | null>(null);
  const [classForm, setClassForm] = useState<Omit<Classroom, 'id'>>({
    name: '',
    level: 'Ula (Dasar)',
    homeroomTeacherId: db.teachers[0]?.id ?? 't-1',
    academicYear: '2026/2027',
    capacity: 20,
  });

  // Subject CRUD state
  const [subjectModalOpen, setSubjectModalOpen] = useState(false);
  const [editingSubjectId, setEditingSubjectId] = useState<string | null>(null);
  const [subjectForm, setSubjectForm] = useState<Omit<Subject, 'id'>>({
    code: '',
    name: '',
    teacherId: db.teachers[0]?.id ?? 't-1',
    weeklyHours: 4,
    kkm: 75,
  });

  // Tahfidz Program CRUD state
  const [programModalOpen, setProgramModalOpen] = useState(false);
  const [editingProgramId, setEditingProgramId] = useState<string | null>(null);
  const [programForm, setProgramForm] = useState<Omit<TahfidzProgram, 'id'>>({
    name: '',
    target: 'Juz 30 (37 Surah)',
    semesterTarget: '18 Surah Pendek',
    annualTarget: 'Tuntas 1 Juz Mutqin',
    juzScope: 'Juz 30',
    teacherId: db.teachers[0]?.id ?? 't-2',
  });

  // Lead CRUD state
  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const [editingLeadId, setEditingLeadId] = useState<string | null>(null);
  const [leadForm, setLeadForm] = useState<Omit<RegistrationLead, 'id' | 'submittedAt'>>({
    guardianName: '',
    guardianPhone: '',
    address: '',
    email: '',
    studentName: '',
    studentAge: '',
    status: 'Baru',
  });

  const getClassName = (id: string) => db.classes.find((c) => c.id === id)?.name ?? '-';
  const getTeacherName = (id: string) => db.teachers.find((t) => t.id === id)?.fullName ?? '-';
  const getProgramName = (id: string) =>
    db.tahfidzPrograms.find((p) => p.id === id)?.name ?? '-';

  const visibleStudents = db.students.filter((s) => {
    if (currentUser.role === 'santri' && currentUser.linkedStudentId) {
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
    if (!studentForm.name.trim() || !perms.canCrudMaster) return;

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
    if (!perms.canCrudMaster) return;
    onUpdateDb(
      (prev) => ({
        ...prev,
        students: prev.students.filter((s) => s.id !== id),
      }),
      `Menghapus data santri ${name}`
    );
  };

  const openAddTeacher = () => {
    setEditingTeacherId(null);
    setTeacherForm({
      nip: `IAM-2026-00${db.teachers.length + 1}`,
      fullName: '',
      gender: 'L',
      email: '',
      phone: '',
      position: 'Guru Al-Qur’an',
      employmentStatus: 'Tetap',
      homeroomClassId: '',
    });
    setTeacherModalOpen(true);
  };

  const openEditTeacher = (t: Teacher) => {
    setEditingTeacherId(t.id);
    setTeacherForm({
      nip: t.nip,
      fullName: t.fullName,
      gender: t.gender,
      email: t.email,
      phone: t.phone,
      position: t.position,
      employmentStatus: t.employmentStatus,
      homeroomClassId: t.homeroomClassId ?? '',
    });
    setTeacherModalOpen(true);
  };

  const saveTeacher = (e: React.FormEvent) => {
    e.preventDefault();
    if (!teacherForm.fullName.trim() || !perms.canCrudMaster) return;
    const homeroomId = teacherForm.homeroomClassId.trim() || null;
    if (editingTeacherId) {
      onUpdateDb(
        (prev) => ({
          ...prev,
          teachers: prev.teachers.map((t) =>
            t.id === editingTeacherId
              ? {
                  ...t,
                  nip: teacherForm.nip || t.nip,
                  fullName: teacherForm.fullName,
                  gender: teacherForm.gender,
                  email: teacherForm.email || t.email,
                  phone: teacherForm.phone || t.phone,
                  position: teacherForm.position,
                  employmentStatus: teacherForm.employmentStatus,
                  homeroomClassId: homeroomId,
                }
              : t
          ),
        }),
        `Memperbarui data guru ${teacherForm.fullName}`
      );
    } else {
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
        homeroomClassId: homeroomId,
        joinedDate: new Date().toISOString().slice(0, 10),
      };
      onUpdateDb(
        (prev) => ({
          ...prev,
          teachers: [...prev.teachers, newTeacher],
        }),
        `Menambahkan guru baru ${teacherForm.fullName}`
      );
    }
    setTeacherModalOpen(false);
  };

  const deleteTeacher = (id: string, name: string) => {
    if (!perms.canCrudMaster) return;
    onUpdateDb(
      (prev) => ({
        ...prev,
        teachers: prev.teachers.filter((t) => t.id !== id),
      }),
      `Menghapus data guru ${name}`
    );
  };

  // Classroom CRUD handlers
  const openAddClass = () => {
    setEditingClassId(null);
    setClassForm({
      name: '',
      level: 'Ula (Dasar)',
      homeroomTeacherId: db.teachers[0]?.id ?? 't-1',
      academicYear: '2026/2027',
      capacity: 20,
    });
    setClassModalOpen(true);
  };

  const openEditClass = (c: Classroom) => {
    setEditingClassId(c.id);
    setClassForm({
      name: c.name,
      level: c.level,
      homeroomTeacherId: c.homeroomTeacherId,
      academicYear: c.academicYear,
      capacity: c.capacity,
    });
    setClassModalOpen(true);
  };

  const saveClass = (e: React.FormEvent) => {
    e.preventDefault();
    if (!classForm.name.trim() || !perms.canCrudMaster) return;
    if (editingClassId) {
      onUpdateDb(
        (prev) => ({
          ...prev,
          classes: prev.classes.map((c) =>
            c.id === editingClassId ? { id: c.id, ...classForm } : c
          ),
        }),
        `Memperbarui data kelas ${classForm.name}`
      );
    } else {
      onUpdateDb(
        (prev) => ({
          ...prev,
          classes: [...prev.classes, { id: `c-${Date.now()}`, ...classForm }],
        }),
        `Menambahkan kelas baru ${classForm.name}`
      );
    }
    setClassModalOpen(false);
  };

  const deleteClass = (id: string, name: string) => {
    if (!perms.canCrudMaster) return;
    onUpdateDb(
      (prev) => ({
        ...prev,
        classes: prev.classes.filter((c) => c.id !== id),
      }),
      `Menghapus data kelas ${name}`
    );
  };

  // Subject CRUD handlers
  const openAddSubject = () => {
    setEditingSubjectId(null);
    setSubjectForm({
      code: `MP-${String(db.subjects.length + 1).padStart(2, '0')}`,
      name: '',
      teacherId: db.teachers[0]?.id ?? 't-1',
      weeklyHours: 4,
      kkm: 75,
    });
    setSubjectModalOpen(true);
  };

  const openEditSubject = (sub: Subject) => {
    setEditingSubjectId(sub.id);
    setSubjectForm({
      code: sub.code,
      name: sub.name,
      teacherId: sub.teacherId,
      weeklyHours: sub.weeklyHours,
      kkm: sub.kkm,
    });
    setSubjectModalOpen(true);
  };

  const saveSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectForm.name.trim() || !perms.canCrudMaster) return;
    if (editingSubjectId) {
      onUpdateDb(
        (prev) => ({
          ...prev,
          subjects: prev.subjects.map((sub) =>
            sub.id === editingSubjectId ? { id: sub.id, ...subjectForm } : sub
          ),
        }),
        `Memperbarui mata pelajaran ${subjectForm.name}`
      );
    } else {
      onUpdateDb(
        (prev) => ({
          ...prev,
          subjects: [...prev.subjects, { id: `sub-${Date.now()}`, ...subjectForm }],
        }),
        `Menambahkan mata pelajaran ${subjectForm.name}`
      );
    }
    setSubjectModalOpen(false);
  };

  const deleteSubject = (id: string, name: string) => {
    if (!perms.canCrudMaster) return;
    onUpdateDb(
      (prev) => ({
        ...prev,
        subjects: prev.subjects.filter((sub) => sub.id !== id),
      }),
      `Menghapus mata pelajaran ${name}`
    );
  };

  // Tahfidz Program CRUD handlers
  const openAddProgram = () => {
    setEditingProgramId(null);
    setProgramForm({
      name: '',
      target: 'Juz 30 (37 Surah)',
      semesterTarget: '18 Surah Pendek',
      annualTarget: 'Tuntas 1 Juz Mutqin',
      juzScope: 'Juz 30',
      teacherId: db.teachers[0]?.id ?? 't-2',
    });
    setProgramModalOpen(true);
  };

  const openEditProgram = (prog: TahfidzProgram) => {
    setEditingProgramId(prog.id);
    setProgramForm({
      name: prog.name,
      target: prog.target,
      semesterTarget: prog.semesterTarget,
      annualTarget: prog.annualTarget,
      juzScope: prog.juzScope,
      teacherId: prog.teacherId,
    });
    setProgramModalOpen(true);
  };

  const saveProgram = (e: React.FormEvent) => {
    e.preventDefault();
    if (!programForm.name.trim() || !perms.canCrudMaster) return;
    if (editingProgramId) {
      onUpdateDb(
        (prev) => ({
          ...prev,
          tahfidzPrograms: prev.tahfidzPrograms.map((p) =>
            p.id === editingProgramId ? { id: p.id, ...programForm } : p
          ),
        }),
        `Memperbarui program tahfidz ${programForm.name}`
      );
    } else {
      onUpdateDb(
        (prev) => ({
          ...prev,
          tahfidzPrograms: [
            ...prev.tahfidzPrograms,
            { id: `tp-${Date.now()}`, ...programForm },
          ],
        }),
        `Menambahkan program tahfidz ${programForm.name}`
      );
    }
    setProgramModalOpen(false);
  };

  const deleteProgram = (id: string, name: string) => {
    if (!perms.canCrudMaster) return;
    onUpdateDb(
      (prev) => ({
        ...prev,
        tahfidzPrograms: prev.tahfidzPrograms.filter((p) => p.id !== id),
      }),
      `Menghapus program tahfidz ${name}`
    );
  };

  // Registration Leads CRUD handlers
  const leadsList = db.leads ?? [];
  const visibleLeads = leadsList.filter((l) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      l.guardianName.toLowerCase().includes(q) ||
      l.studentName.toLowerCase().includes(q) ||
      l.guardianPhone.toLowerCase().includes(q)
    );
  });

  const openAddLead = () => {
    setEditingLeadId(null);
    setLeadForm({
      guardianName: '',
      guardianPhone: '',
      address: '',
      email: '',
      studentName: '',
      studentAge: '',
      status: 'Baru',
    });
    setLeadModalOpen(true);
  };

  const openEditLead = (lead: RegistrationLead) => {
    setEditingLeadId(lead.id);
    setLeadForm({
      guardianName: lead.guardianName,
      guardianPhone: lead.guardianPhone,
      address: lead.address,
      email: lead.email,
      studentName: lead.studentName,
      studentAge: lead.studentAge,
      status: lead.status,
    });
    setLeadModalOpen(true);
  };

  const saveLead = (e: React.FormEvent) => {
    e.preventDefault();
    if (!leadForm.guardianName.trim() || !leadForm.studentName.trim() || !perms.canCrudMaster) return;
    if (editingLeadId) {
      onUpdateDb(
        (prev) => ({
          ...prev,
          leads: (prev.leads ?? []).map((l) =>
            l.id === editingLeadId ? { ...l, ...leadForm } : l
          ),
        }),
        `Memperbarui data pendaftar ${leadForm.studentName}`
      );
    } else {
      const now = new Date();
      const submittedAt = `${now.toISOString().slice(0, 10)} ${now.toTimeString().slice(0, 5)}`;
      const nextLead: RegistrationLead = {
        id: `lead-${Date.now()}`,
        submittedAt,
        ...leadForm,
      };
      onUpdateDb(
        (prev) => ({
          ...prev,
          leads: [nextLead, ...(prev.leads ?? [])],
        }),
        `Menambahkan pendaftar baru ${leadForm.studentName}`
      );
    }
    setLeadModalOpen(false);
  };

  const deleteLead = (id: string, name: string) => {
    if (!perms.canCrudMaster) return;
    onUpdateDb(
      (prev) => ({
        ...prev,
        leads: (prev.leads ?? []).filter((l) => l.id !== id),
      }),
      `Menghapus data pendaftar ${name}`
    );
  };

  const handleExportMaster = () => {
    if (activeTab === 'santri') {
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
    } else if (activeTab === 'kelas') {
      exportToCsv(
        'data_kelas_insan_al_mukaromah.csv',
        ['Nama Kelas', 'Tingkat', 'Wali Kelas', 'Tahun Ajaran', 'Kapasitas'],
        db.classes.map((c) => [
          c.name,
          c.level,
          getTeacherName(c.homeroomTeacherId),
          c.academicYear,
          c.capacity,
        ])
      );
    } else if (activeTab === 'mapel') {
      exportToCsv(
        'mata_pelajaran_insan_al_mukaromah.csv',
        ['Kode', 'Mata Pelajaran', 'Guru Pengampu', 'Jam/Pekan', 'KKM'],
        db.subjects.map((sub) => [
          sub.code,
          sub.name,
          getTeacherName(sub.teacherId),
          sub.weeklyHours,
          sub.kkm,
        ])
      );
    } else if (activeTab === 'program') {
      exportToCsv(
        'program_tahfidz_insan_al_mukaromah.csv',
        ['Nama Program', 'Target', 'Target Semester', 'Target Tahunan', 'Cakupan Juz', 'Pembina'],
        db.tahfidzPrograms.map((p) => [
          p.name,
          p.target,
          p.semesterTarget,
          p.annualTarget,
          p.juzScope,
          getTeacherName(p.teacherId),
        ])
      );
    } else if (activeTab === 'pendaftar') {
      exportToCsv(
        'data_pendaftar_insan_al_mukaromah.csv',
        ['Waktu', 'Nama Wali', 'Kontak', 'Email', 'Calon Santri', 'Usia', 'Alamat', 'Status'],
        visibleLeads.map((l) => [
          l.submittedAt,
          l.guardianName,
          l.guardianPhone,
          l.email,
          l.studentName,
          l.studentAge,
          l.address,
          l.status,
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
            {!perms.canCrudMaster && ' (Mode Baca / Read-Only)'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-[#0F172A] rounded-lg">
          {(
            [
              { id: 'santri', label: 'Data Santri' },
              ...(perms.canViewTeachers ? [{ id: 'guru', label: 'Data Guru' }] : []),
              { id: 'kelas', label: 'Data Kelas' },
              { id: 'mapel', label: 'Mata Pelajaran' },
              { id: 'program', label: 'Program Tahfidz' },
              ...(perms.canCrudMaster ? [{ id: 'pendaftar', label: `Pendaftar (${leadsList.length})` }] : []),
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
          {perms.canExportReports && (
            <button
              type="button"
              onClick={handleExportMaster}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-white dark:bg-[#1B263B] border border-slate-300 dark:border-[#2D3B55] text-[#1B263B] dark:text-white rounded-lg hover:border-[#1B263B] dark:hover:border-[#D4AF37] cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Excel (CSV)</span>
            </button>
          )}
          {perms.canCrudMaster && activeTab === 'santri' && (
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
              onClick={openAddTeacher}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A] rounded-lg hover:bg-[#0F172A] dark:hover:bg-white cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Guru</span>
            </button>
          )}
          {perms.canCrudMaster && activeTab === 'kelas' && (
            <button
              type="button"
              onClick={openAddClass}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A] rounded-lg hover:bg-[#0F172A] dark:hover:bg-white cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Kelas</span>
            </button>
          )}
          {perms.canCrudMaster && activeTab === 'mapel' && (
            <button
              type="button"
              onClick={openAddSubject}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A] rounded-lg hover:bg-[#0F172A] dark:hover:bg-white cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Mapel</span>
            </button>
          )}
          {perms.canCrudMaster && activeTab === 'program' && (
            <button
              type="button"
              onClick={openAddProgram}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A] rounded-lg hover:bg-[#0F172A] dark:hover:bg-white cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Program</span>
            </button>
          )}
          {perms.canCrudMaster && activeTab === 'pendaftar' && (
            <button
              type="button"
              onClick={openAddLead}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A] rounded-lg hover:bg-[#0F172A] dark:hover:bg-white cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Pendaftar</span>
            </button>
          )}
        </div>
      </div>

      {/* Table Area */}
      <div className="bg-white dark:bg-[#1B263B] border border-[#E2E8F0] dark:border-[#2D3B55] rounded-xl overflow-hidden">
        {activeTab === 'santri' && (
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
                  {perms.canCrudMaster && <th className="py-3 px-4 font-medium text-right">Aksi</th>}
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
                    {perms.canCrudMaster && (
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditTeacher(t)}
                          className="p-2 text-slate-500 dark:text-slate-300 hover:text-[#1B263B] dark:hover:text-[#D4AF37] cursor-pointer"
                          title="Edit guru"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteTeacher(t.id, t.fullName)}
                          className="p-2 text-slate-500 dark:text-slate-300 hover:text-red-600 cursor-pointer ml-1"
                          title="Hapus guru"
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
                  {perms.canCrudMaster && <th className="py-3 px-4 font-medium text-right">Aksi</th>}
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
                      {perms.canCrudMaster && (
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openEditClass(c)}
                            className="p-2 text-slate-500 dark:text-slate-300 hover:text-[#1B263B] dark:hover:text-[#D4AF37] cursor-pointer"
                            title="Edit kelas"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteClass(c.id, c.name)}
                            className="p-2 text-slate-500 dark:text-slate-300 hover:text-red-600 cursor-pointer ml-1"
                            title="Hapus kelas"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      )}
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
                  {perms.canCrudMaster && <th className="py-3 px-4 font-medium text-right">Aksi</th>}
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
                    {perms.canCrudMaster && (
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditSubject(sub)}
                          className="p-2 text-slate-500 dark:text-slate-300 hover:text-[#1B263B] dark:hover:text-[#D4AF37] cursor-pointer"
                          title="Edit mata pelajaran"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteSubject(sub.id, sub.name)}
                          className="p-2 text-slate-500 dark:text-slate-300 hover:text-red-600 cursor-pointer ml-1"
                          title="Hapus mata pelajaran"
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

        {activeTab === 'program' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 dark:bg-[#0F172A] border-b border-[#E2E8F0] dark:border-[#2D3B55] text-xs text-slate-500 dark:text-slate-300">
                  <th className="py-3 px-4 font-medium">Nama Program</th>
                  <th className="py-3 px-4 font-medium">Target Utama</th>
                  <th className="py-3 px-4 font-medium">Target Semester & Tahunan</th>
                  <th className="py-3 px-4 font-medium">Cakupan Juz</th>
                  <th className="py-3 px-4 font-medium">Pembina</th>
                  {perms.canCrudMaster && <th className="py-3 px-4 font-medium text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#2D3B55]">
                {db.tahfidzPrograms.map((prog) => (
                  <tr key={prog.id} className="hover:bg-slate-50 dark:hover:bg-[#0F172A]/40">
                    <td className="py-3 px-4 font-semibold text-[#1B263B] dark:text-white">
                      {prog.name}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-200">
                      {prog.target}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">
                      <span className="block">{prog.semesterTarget}</span>
                      <span className="text-slate-400">{prog.annualTarget}</span>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-[#B59024] dark:text-[#D4AF37]">
                      {prog.juzScope}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-200">
                      {getTeacherName(prog.teacherId)}
                    </td>
                    {perms.canCrudMaster && (
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditProgram(prog)}
                          className="p-2 text-slate-500 dark:text-slate-300 hover:text-[#1B263B] dark:hover:text-[#D4AF37] cursor-pointer"
                          title="Edit program"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteProgram(prog.id, prog.name)}
                          className="p-2 text-slate-500 dark:text-slate-300 hover:text-red-600 cursor-pointer ml-1"
                          title="Hapus program"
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

        {activeTab === 'pendaftar' && perms.canCrudMaster && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 dark:bg-[#0F172A] border-b border-[#E2E8F0] dark:border-[#2D3B55] text-xs text-slate-500 dark:text-slate-300">
                  <th className="py-3 px-4 font-medium">Waktu</th>
                  <th className="py-3 px-4 font-medium">Wali Calon Santri</th>
                  <th className="py-3 px-4 font-medium">Kontak & Email</th>
                  <th className="py-3 px-4 font-medium">Calon Santri & Usia</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#2D3B55]">
                {visibleLeads.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-xs text-slate-500">
                      Belum ada data pendaftar calon santri.
                    </td>
                  </tr>
                ) : (
                  visibleLeads.map((lead) => (
                    <tr key={lead.id} className="hover:bg-slate-50 dark:hover:bg-[#0F172A]/40">
                      <td className="py-3 px-4 font-mono text-xs text-slate-500 whitespace-nowrap">
                        {lead.submittedAt}
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-semibold text-[#1B263B] dark:text-white">
                          {lead.guardianName}
                        </span>
                        <span className="block text-xs text-slate-500 truncate max-w-xs">
                          {lead.address}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs">
                        <span className="block font-mono">{lead.guardianPhone}</span>
                        <span className="text-slate-500">{lead.email}</span>
                      </td>
                      <td className="py-3 px-4 text-xs">
                        <span className="font-semibold text-[#1B263B] dark:text-white">
                          {lead.studentName}
                        </span>
                        <span className="block text-slate-500">{lead.studentAge}</span>
                      </td>
                      <td className="py-3 px-4 text-xs">
                        <select
                          value={lead.status}
                          onChange={(e) => {
                            const nextStatus = e.target.value as RegistrationLead['status'];
                            onUpdateDb(
                              (prev) => ({
                                ...prev,
                                leads: (prev.leads ?? []).map((l) =>
                                  l.id === lead.id ? { ...l, status: nextStatus } : l
                                ),
                              }),
                              `Mengubah status pendaftar ${lead.studentName} -> ${nextStatus}`
                            );
                          }}
                          className="px-2 py-1 border border-slate-300 dark:border-[#2D3B55] bg-[#F8FAFC] dark:bg-[#0F172A] rounded"
                        >
                          <option value="Baru">Baru</option>
                          <option value="Dihubungi">Dihubungi</option>
                          <option value="Terjadwal Observasi">Terjadwal Observasi</option>
                          <option value="Diterima">Diterima</option>
                        </select>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditLead(lead)}
                          className="p-2 text-slate-500 dark:text-slate-300 hover:text-[#1B263B] dark:hover:text-[#D4AF37] cursor-pointer"
                          title="Edit pendaftar"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteLead(lead.id, lead.studentName)}
                          className="p-2 text-slate-500 dark:text-slate-300 hover:text-red-600 cursor-pointer ml-1"
                          title="Hapus pendaftar"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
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
                    Jenis Kelamin
                  </label>
                  <select
                    value={studentForm.gender}
                    onChange={(e) =>
                      setStudentForm((p) => ({ ...p, gender: e.target.value as 'L' | 'P' }))
                    }
                    className="w-full min-h-[42px] px-3 py-2 bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white border border-slate-300 dark:border-[#2D3B55] rounded-lg text-xs"
                  >
                    <option value="L">Laki-laki</option>
                    <option value="P">Perempuan</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Status Santri
                  </label>
                  <select
                    value={studentForm.status}
                    onChange={(e) =>
                      setStudentForm((p) => ({
                        ...p,
                        status: e.target.value as Student['status'],
                      }))
                    }
                    className="w-full min-h-[42px] px-3 py-2 bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white border border-slate-300 dark:border-[#2D3B55] rounded-lg text-xs"
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Cuti">Cuti</option>
                    <option value="Lulus">Lulus</option>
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
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Alamat Tempat Tinggal
                </label>
                <input
                  value={studentForm.address}
                  onChange={(e) => setStudentForm((p) => ({ ...p, address: e.target.value }))}
                  className="w-full min-h-[42px] px-3 py-2 bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white border border-slate-300 dark:border-[#2D3B55] rounded-lg text-xs"
                />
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

      {/* Add / Edit Teacher Modal */}
      {teacherModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/70 p-3 sm:p-4">
          <div className="bg-white dark:bg-[#1B263B] border border-[#E2E8F0] dark:border-[#2D3B55] rounded-xl max-w-md w-full max-h-[92dvh] overflow-y-auto p-6 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0] dark:border-[#2D3B55]">
              <h3 className="text-base font-bold text-[#1B263B] dark:text-white">
                {editingTeacherId ? 'Edit Data Guru' : 'Tambah Data Guru'}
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
                    Status Kepegawaian
                  </label>
                  <select
                    value={teacherForm.employmentStatus}
                    onChange={(e) =>
                      setTeacherForm((p) => ({
                        ...p,
                        employmentStatus: e.target.value as Teacher['employmentStatus'],
                      }))
                    }
                    className="w-full min-h-[42px] px-3 py-2 bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white border border-slate-300 dark:border-[#2D3B55] rounded-lg text-xs"
                  >
                    <option value="Tetap">Tetap</option>
                    <option value="Honorer">Honorer</option>
                    <option value="Khusus Tahfidz">Khusus Tahfidz</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Wali Kelas (Opsional)
                  </label>
                  <select
                    value={teacherForm.homeroomClassId}
                    onChange={(e) =>
                      setTeacherForm((p) => ({ ...p, homeroomClassId: e.target.value }))
                    }
                    className="w-full min-h-[42px] px-3 py-2 bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white border border-slate-300 dark:border-[#2D3B55] rounded-lg text-xs"
                  >
                    <option value="">— Bukan Wali Kelas —</option>
                    {db.classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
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

      {/* Add / Edit Class Modal */}
      {classModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/70 p-3 sm:p-4">
          <div className="bg-white dark:bg-[#1B263B] border border-[#E2E8F0] dark:border-[#2D3B55] rounded-xl max-w-md w-full max-h-[92dvh] overflow-y-auto p-6 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0] dark:border-[#2D3B55]">
              <h3 className="text-base font-bold text-[#1B263B] dark:text-white">
                {editingClassId ? 'Edit Data Kelas' : 'Tambah Kelas Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setClassModalOpen(false)}
                className="p-2 text-slate-400 hover:text-[#1B263B] dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={saveClass} className="mt-4 space-y-3 text-sm">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Nama Kelas
                </label>
                <input
                  required
                  value={classForm.name}
                  onChange={(e) => setClassForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="Contoh: Tahfidz Juz 30 B"
                  className="w-full min-h-[42px] px-3 py-2 bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white border border-slate-300 dark:border-[#2D3B55] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Tingkat / Jenjang
                </label>
                <input
                  required
                  value={classForm.level}
                  onChange={(e) => setClassForm((p) => ({ ...p, level: e.target.value }))}
                  className="w-full min-h-[42px] px-3 py-2 bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white border border-slate-300 dark:border-[#2D3B55] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Wali Kelas
                </label>
                <select
                  value={classForm.homeroomTeacherId}
                  onChange={(e) =>
                    setClassForm((p) => ({ ...p, homeroomTeacherId: e.target.value }))
                  }
                  className="w-full min-h-[42px] px-3 py-2 bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white border border-slate-300 dark:border-[#2D3B55] rounded-lg text-xs"
                >
                  {db.teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.fullName}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Tahun Ajaran
                  </label>
                  <input
                    required
                    value={classForm.academicYear}
                    onChange={(e) =>
                      setClassForm((p) => ({ ...p, academicYear: e.target.value }))
                    }
                    className="w-full min-h-[42px] px-3 py-2 bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white border border-slate-300 dark:border-[#2D3B55] rounded-lg font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Kapasitas Santri
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    required
                    value={classForm.capacity}
                    onChange={(e) =>
                      setClassForm((p) => ({ ...p, capacity: Number(e.target.value) }))
                    }
                    className="w-full min-h-[42px] px-3 py-2 bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white border border-slate-300 dark:border-[#2D3B55] rounded-lg font-mono text-xs"
                  />
                </div>
              </div>
              <div className="pt-3 flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setClassModalOpen(false)}
                  className="min-h-[42px] px-4 py-2 text-xs font-medium border border-slate-300 dark:border-[#2D3B55] text-[#1B263B] dark:text-slate-200 rounded-lg"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-4 py-2 text-xs font-semibold bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A] rounded-lg"
                >
                  Simpan Kelas
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Subject Modal */}
      {subjectModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/70 p-3 sm:p-4">
          <div className="bg-white dark:bg-[#1B263B] border border-[#E2E8F0] dark:border-[#2D3B55] rounded-xl max-w-md w-full max-h-[92dvh] overflow-y-auto p-6 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0] dark:border-[#2D3B55]">
              <h3 className="text-base font-bold text-[#1B263B] dark:text-white">
                {editingSubjectId ? 'Edit Mata Pelajaran' : 'Tambah Mata Pelajaran'}
              </h3>
              <button
                type="button"
                onClick={() => setSubjectModalOpen(false)}
                className="p-2 text-slate-400 hover:text-[#1B263B] dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={saveSubject} className="mt-4 space-y-3 text-sm">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Kode
                  </label>
                  <input
                    required
                    value={subjectForm.code}
                    onChange={(e) => setSubjectForm((p) => ({ ...p, code: e.target.value }))}
                    className="w-full min-h-[42px] px-3 py-2 bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white border border-slate-300 dark:border-[#2D3B55] rounded-lg font-mono text-xs"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Nama Mata Pelajaran
                  </label>
                  <input
                    required
                    value={subjectForm.name}
                    onChange={(e) => setSubjectForm((p) => ({ ...p, name: e.target.value }))}
                    className="w-full min-h-[42px] px-3 py-2 bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white border border-slate-300 dark:border-[#2D3B55] rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Guru Pengampu
                </label>
                <select
                  value={subjectForm.teacherId}
                  onChange={(e) => setSubjectForm((p) => ({ ...p, teacherId: e.target.value }))}
                  className="w-full min-h-[42px] px-3 py-2 bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white border border-slate-300 dark:border-[#2D3B55] rounded-lg text-xs"
                >
                  {db.teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.fullName}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Jam / Pekan
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    required
                    value={subjectForm.weeklyHours}
                    onChange={(e) =>
                      setSubjectForm((p) => ({ ...p, weeklyHours: Number(e.target.value) }))
                    }
                    className="w-full min-h-[42px] px-3 py-2 bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white border border-slate-300 dark:border-[#2D3B55] rounded-lg font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    KKM
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    required
                    value={subjectForm.kkm}
                    onChange={(e) =>
                      setSubjectForm((p) => ({ ...p, kkm: Number(e.target.value) }))
                    }
                    className="w-full min-h-[42px] px-3 py-2 bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white border border-slate-300 dark:border-[#2D3B55] rounded-lg font-mono text-xs"
                  />
                </div>
              </div>
              <div className="pt-3 flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSubjectModalOpen(false)}
                  className="min-h-[42px] px-4 py-2 text-xs font-medium border border-slate-300 dark:border-[#2D3B55] text-[#1B263B] dark:text-slate-200 rounded-lg"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-4 py-2 text-xs font-semibold bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A] rounded-lg"
                >
                  Simpan Mapel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Tahfidz Program Modal */}
      {programModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/70 p-3 sm:p-4">
          <div className="bg-white dark:bg-[#1B263B] border border-[#E2E8F0] dark:border-[#2D3B55] rounded-xl max-w-md w-full max-h-[92dvh] overflow-y-auto p-6 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0] dark:border-[#2D3B55]">
              <h3 className="text-base font-bold text-[#1B263B] dark:text-white">
                {editingProgramId ? 'Edit Program Tahfidz' : 'Tambah Program Tahfidz'}
              </h3>
              <button
                type="button"
                onClick={() => setProgramModalOpen(false)}
                className="p-2 text-slate-400 hover:text-[#1B263B] dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={saveProgram} className="mt-4 space-y-3 text-sm">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Nama Program
                </label>
                <input
                  required
                  value={programForm.name}
                  onChange={(e) => setProgramForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="Contoh: Tahfidz Takhassus 3 Juz"
                  className="w-full min-h-[42px] px-3 py-2 bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white border border-slate-300 dark:border-[#2D3B55] rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Target Utama
                  </label>
                  <input
                    required
                    value={programForm.target}
                    onChange={(e) => setProgramForm((p) => ({ ...p, target: e.target.value }))}
                    className="w-full min-h-[42px] px-3 py-2 bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white border border-slate-300 dark:border-[#2D3B55] rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Cakupan Juz
                  </label>
                  <input
                    required
                    value={programForm.juzScope}
                    onChange={(e) => setProgramForm((p) => ({ ...p, juzScope: e.target.value }))}
                    className="w-full min-h-[42px] px-3 py-2 bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white border border-slate-300 dark:border-[#2D3B55] rounded-lg text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Target Semester
                </label>
                <input
                  required
                  value={programForm.semesterTarget}
                  onChange={(e) =>
                    setProgramForm((p) => ({ ...p, semesterTarget: e.target.value }))
                  }
                  className="w-full min-h-[42px] px-3 py-2 bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white border border-slate-300 dark:border-[#2D3B55] rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Target Tahunan
                </label>
                <input
                  required
                  value={programForm.annualTarget}
                  onChange={(e) => setProgramForm((p) => ({ ...p, annualTarget: e.target.value }))}
                  className="w-full min-h-[42px] px-3 py-2 bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white border border-slate-300 dark:border-[#2D3B55] rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Pembina Program
                </label>
                <select
                  value={programForm.teacherId}
                  onChange={(e) => setProgramForm((p) => ({ ...p, teacherId: e.target.value }))}
                  className="w-full min-h-[42px] px-3 py-2 bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white border border-slate-300 dark:border-[#2D3B55] rounded-lg text-xs"
                >
                  {db.teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.fullName}
                    </option>
                  ))}
                </select>
              </div>
              <div className="pt-3 flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setProgramModalOpen(false)}
                  className="min-h-[42px] px-4 py-2 text-xs font-medium border border-slate-300 dark:border-[#2D3B55] text-[#1B263B] dark:text-slate-200 rounded-lg"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-4 py-2 text-xs font-semibold bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A] rounded-lg"
                >
                  Simpan Program
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Registration Lead Modal */}
      {leadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/70 p-3 sm:p-4">
          <div className="bg-white dark:bg-[#1B263B] border border-[#E2E8F0] dark:border-[#2D3B55] rounded-xl max-w-lg w-full max-h-[92dvh] overflow-y-auto p-6 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0] dark:border-[#2D3B55]">
              <h3 className="text-base font-bold text-[#1B263B] dark:text-white">
                {editingLeadId ? 'Edit Data Pendaftar' : 'Tambah Data Pendaftar Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setLeadModalOpen(false)}
                className="p-2 text-slate-400 hover:text-[#1B263B] dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={saveLead} className="mt-4 space-y-3 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Nama Lengkap Wali Calon Santri
                  </label>
                  <input
                    required
                    value={leadForm.guardianName}
                    onChange={(e) => setLeadForm((p) => ({ ...p, guardianName: e.target.value }))}
                    className="w-full min-h-[42px] px-3 py-2 bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white border border-slate-300 dark:border-[#2D3B55] rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Nomor Kontak Wali
                  </label>
                  <input
                    required
                    value={leadForm.guardianPhone}
                    onChange={(e) => setLeadForm((p) => ({ ...p, guardianPhone: e.target.value }))}
                    className="w-full min-h-[42px] px-3 py-2 bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white border border-slate-300 dark:border-[#2D3B55] rounded-lg font-mono text-xs"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Nama Lengkap Calon Santri
                  </label>
                  <input
                    required
                    value={leadForm.studentName}
                    onChange={(e) => setLeadForm((p) => ({ ...p, studentName: e.target.value }))}
                    className="w-full min-h-[42px] px-3 py-2 bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white border border-slate-300 dark:border-[#2D3B55] rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Usia Calon Santri
                  </label>
                  <input
                    required
                    value={leadForm.studentAge}
                    onChange={(e) => setLeadForm((p) => ({ ...p, studentAge: e.target.value }))}
                    className="w-full min-h-[42px] px-3 py-2 bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white border border-slate-300 dark:border-[#2D3B55] rounded-lg text-xs"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Alamat Email
                  </label>
                  <input
                    required
                    type="email"
                    value={leadForm.email}
                    onChange={(e) => setLeadForm((p) => ({ ...p, email: e.target.value }))}
                    className="w-full min-h-[42px] px-3 py-2 bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white border border-slate-300 dark:border-[#2D3B55] rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Status Pendaftaran
                  </label>
                  <select
                    value={leadForm.status}
                    onChange={(e) =>
                      setLeadForm((p) => ({
                        ...p,
                        status: e.target.value as RegistrationLead['status'],
                      }))
                    }
                    className="w-full min-h-[42px] px-3 py-2 bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white border border-slate-300 dark:border-[#2D3B55] rounded-lg text-xs"
                  >
                    <option value="Baru">Baru</option>
                    <option value="Dihubungi">Dihubungi</option>
                    <option value="Terjadwal Observasi">Terjadwal Observasi</option>
                    <option value="Diterima">Diterima</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Alamat Tempat Tinggal
                </label>
                <input
                  required
                  value={leadForm.address}
                  onChange={(e) => setLeadForm((p) => ({ ...p, address: e.target.value }))}
                  className="w-full min-h-[42px] px-3 py-2 bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white border border-slate-300 dark:border-[#2D3B55] rounded-lg text-xs"
                />
              </div>
              <div className="pt-3 flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setLeadModalOpen(false)}
                  className="min-h-[42px] px-4 py-2 text-xs font-medium border border-slate-300 dark:border-[#2D3B55] text-[#1B263B] dark:text-slate-200 rounded-lg"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-4 py-2 text-xs font-semibold bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A] rounded-lg"
                >
                  Simpan Pendaftar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
