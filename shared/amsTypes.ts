import type { BlogPost } from './appConfig.ts';

export type UserRole =
  | 'admin'
  | 'kepala_madrasah'
  | 'guru_mapel'
  | 'guru_tahfidz'
  | 'wali_kelas'
  | 'santri';

export type AttendanceStatus = 'Hadir' | 'Izin' | 'Sakit' | 'Alpha' | 'Terlambat';
export type EvaluationStatus = 'Lancar' | 'Belum Lancar' | 'Diulangi';
export type TahfidzDepositType = 'Hafalan Baru' | "Muroja'ah";
export type PredicateGrade = 'A' | 'B' | 'C' | 'D';

export interface ActiveSessionUser {
  id: string;
  name: string;
  role: UserRole;
  title: string;
  avatar: string;
  linkedTeacherId?: string;
  linkedStudentId?: string;
  linkedClassId?: string;
  linkedSubjectIds?: string[];
}

export interface Teacher {
  id: string;
  nip: string;
  fullName: string;
  gender: 'L' | 'P';
  birthPlaceDate: string;
  religion: string;
  address: string;
  email: string;
  phone: string;
  employmentStatus: 'Tetap' | 'Honorer' | 'Khusus Tahfidz';
  position: string;
  subjectIds: string[];
  homeroomClassId: string | null;
  joinedDate: string;
  avatar?: string;
}

export interface Student {
  id: string;
  nis: string;
  nisn: string;
  name: string;
  gender: 'L' | 'P';
  birthPlace: string;
  birthDate: string;
  religion: string;
  address: string;
  parentName: string;
  parentPhone: string;
  entryYear: number;
  status: 'Aktif' | 'Cuti' | 'Lulus';
  classId: string;
  tahfidzProgramId: string;
  avatar?: string;
}

export interface Classroom {
  id: string;
  name: string;
  level: string;
  homeroomTeacherId: string;
  academicYear: string;
  capacity: number;
}

export interface Subject {
  id: string;
  code: string;
  name: string;
  teacherId: string;
  weeklyHours: number;
  kkm: number;
}

export interface ScheduleItem {
  id: string;
  day: 'Senin' | 'Selasa' | 'Rabu' | 'Kamis' | 'Jumat' | 'Sabtu';
  timeSlot: string;
  subjectId: string;
  teacherId: string;
  classId: string;
  room: string;
}

export interface AttendanceRecord {
  id: string;
  date: string;
  classId: string;
  subjectId: string;
  studentId: string;
  status: AttendanceStatus;
  note?: string;
}

export interface GradeRecord {
  id: string;
  studentId: string;
  subjectId: string;
  semester: 'Ganjil' | 'Genap';
  academicYear: string;
  dailyScore: number;
  taskScore: number;
  utsScore: number;
  uasScore: number;
  practiceScore: number;
  projectScore: number;
  attitude: 'Sangat Baik' | 'Baik' | 'Cukup';
  validatedByHomeroom: boolean;
  teacherNote: string;
}

export interface HancaRecord {
  id: string;
  studentId: string;
  classId: string;
  programType: "Iqra'" | "Al-Qur'an";
  date: string;
  iqraVolume?: number;
  surah?: string;
  juz?: number;
  page: number;
  verseStart?: number;
  verseEnd?: number;
  examinerName: string;
  evaluation: EvaluationStatus;
  note: string;
}

export interface TahfidzProgram {
  id: string;
  name: string;
  target: string;
  semesterTarget: string;
  annualTarget: string;
  juzScope: string;
  teacherId: string;
}

export interface TahfidzRecord {
  id: string;
  studentId: string;
  programId: string;
  date: string;
  juz: number;
  surah: string;
  verseStart: number;
  verseEnd: number;
  totalVerses: number;
  depositType: TahfidzDepositType;
  examinerName: string;
  evaluation: EvaluationStatus;
  fluencyScore: number; // Kelancaran 40%
  makhrajScore: number; // Ketepatan Makhraj 20%
  tajwidScore: number;  // Tajwid 20%
  fasohahScore: number; // Kefasihan 10%
  adabScore: number;    // Adab & Sikap 10%
  note: string;
}

export interface RegistrationLead {
  id: string;
  submittedAt: string;
  guardianName: string;
  guardianPhone: string;
  address: string;
  email: string;
  studentName: string;
  studentAge: string;
  status: 'Baru' | 'Dihubungi' | 'Terjadwal Observasi' | 'Diterima';
}

export interface AnnouncementItem {
  id: string;
  title: string;
  date: string;
  author: string;
  summary: string;
}

export interface AuditLogItem {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  module: string;
}

export interface AmsDatabaseState {
  teachers: Teacher[];
  students: Student[];
  classes: Classroom[];
  subjects: Subject[];
  schedules: ScheduleItem[];
  attendance: AttendanceRecord[];
  grades: GradeRecord[];
  hancaRecords: HancaRecord[];
  tahfidzPrograms: TahfidzProgram[];
  tahfidzRecords: TahfidzRecord[];
  announcements: AnnouncementItem[];
  auditLogs: AuditLogItem[];
  blogs?: BlogPost[];
  leads?: RegistrationLead[];
}

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Admin',
  kepala_madrasah: 'Kepala Madrasah',
  guru_mapel: 'Guru Mata Pelajaran',
  guru_tahfidz: 'Guru Tahfidz',
  wali_kelas: 'Wali Kelas',
  santri: 'Santri',
};

export function normalizeLegacyRole(role: string): UserRole {
  if (role === 'siswa') return 'santri';
  if (role === 'guru') return 'guru_mapel';
  if (
    role === 'admin' ||
    role === 'kepala_madrasah' ||
    role === 'guru_mapel' ||
    role === 'guru_tahfidz' ||
    role === 'wali_kelas' ||
    role === 'santri'
  ) {
    return role;
  }
  return 'santri';
}

export function calculateFinalGrade(
  g: Pick<GradeRecord, 'dailyScore' | 'taskScore' | 'utsScore' | 'uasScore'>
): number {
  const raw = g.dailyScore * 0.3 + g.taskScore * 0.2 + g.utsScore * 0.2 + g.uasScore * 0.3;
  return Math.round(raw * 10) / 10;
}

export function calculateTahfidzScore(
  t: Pick<TahfidzRecord, 'fluencyScore' | 'makhrajScore' | 'tajwidScore' | 'fasohahScore' | 'adabScore'>
): number {
  const raw =
    t.fluencyScore * 0.4 +
    t.makhrajScore * 0.2 +
    t.tajwidScore * 0.2 +
    t.fasohahScore * 0.1 +
    t.adabScore * 0.1;
  return Math.round(raw * 10) / 10;
}

export function getPredicate(score: number): PredicateGrade {
  if (score >= 90) return 'A';
  if (score >= 80) return 'B';
  if (score >= 70) return 'C';
  return 'D';
}
