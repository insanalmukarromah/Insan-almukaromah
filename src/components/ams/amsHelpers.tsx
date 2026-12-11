import React from 'react';
import {
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  Clock,
  FileCheck2,
  HeartPulse,
  XCircle,
} from 'lucide-react';
import type { AttendanceStatus, EvaluationStatus, UserRole } from '../../../shared/amsTypes.ts';

export function getRolePermissions(role: UserRole) {
  return {
    canCrudMaster: role === 'admin',
    canViewTeachers: role !== 'siswa',
    canEditSchedule: role === 'admin',
    canInputAttendance: role === 'admin' || role === 'guru',
    canInputGrades: role === 'admin' || role === 'guru',
    canValidateGrades: role === 'admin' || role === 'wali_kelas',
    canInputHanca: role === 'admin' || role === 'guru' || role === 'wali_kelas',
    canInputTahfidz: role === 'admin' || role === 'guru' || role === 'wali_kelas',
    canExportReports: role !== 'siswa',
    canPrintRapor: role === 'admin' || role === 'wali_kelas' || role === 'siswa',
  };
}

export function exportToCsv(filename: string, headers: string[], rows: Array<Array<string | number>>) {
  const escapeCell = (cell: string | number) => {
    const str = String(cell ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const csvContent = [
    headers.map(escapeCell).join(','),
    ...rows.map((r) => r.map(escapeCell).join(',')),
  ].join('\n');

  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export const EvaluationBadge: React.FC<{ status: EvaluationStatus }> = ({ status }) => {
  if (status === 'Lancar') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span>Lancar</span>
      </span>
    );
  }
  if (status === 'Belum Lancar') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
        <span>Belum Lancar</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 dark:text-red-400">
      <RotateCcw className="w-3.5 h-3.5 shrink-0" />
      <span>Diulangi</span>
    </span>
  );
};

export const AttendanceBadge: React.FC<{ status: AttendanceStatus }> = ({ status }) => {
  switch (status) {
    case 'Hadir':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>Hadir</span>
        </span>
      );
    case 'Izin':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 dark:text-sky-400">
          <FileCheck2 className="w-3.5 h-3.5 shrink-0" />
          <span>Izin</span>
        </span>
      );
    case 'Sakit':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
          <HeartPulse className="w-3.5 h-3.5 shrink-0" />
          <span>Sakit</span>
        </span>
      );
    case 'Terlambat':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-orange-700 dark:text-orange-400">
          <Clock className="w-3.5 h-3.5 shrink-0" />
          <span>Terlambat</span>
        </span>
      );
    case 'Alpha':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 dark:text-red-400">
          <XCircle className="w-3.5 h-3.5 shrink-0" />
          <span>Alpha</span>
        </span>
      );
  }
};
