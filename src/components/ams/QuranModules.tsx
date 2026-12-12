import React, { useState } from 'react';
import { BookOpen, Award, Plus, Download, Repeat, Pencil, Trash2 } from 'lucide-react';
import {
  type ActiveSessionUser,
  type AmsDatabaseState,
  calculateTahfidzScore,
  type EvaluationStatus,
  getPredicate,
  type HancaRecord,
  type TahfidzDepositType,
  type TahfidzRecord,
} from '../../../shared/amsTypes.ts';
import { EvaluationBadge, exportToCsv, getRolePermissions } from './amsHelpers.tsx';

interface QuranModulesProps {
  mode: 'hanca' | 'tahfidz' | 'murojaah';
  db: AmsDatabaseState;
  currentUser: ActiveSessionUser;
  onUpdateDb: (updater: (prev: AmsDatabaseState) => AmsDatabaseState, auditAction?: string) => void;
}

export const QuranModules: React.FC<QuranModulesProps> = ({
  mode,
  db,
  currentUser,
  onUpdateDb,
}) => {
  const perms = getRolePermissions(currentUser.role);
  const [selectedStudentId, setSelectedStudentId] = useState<string>(
    currentUser.linkedStudentId || db.students[2]?.id || db.students[0]?.id || 's-1'
  );

  // Hanca form state
  const [editingHancaId, setEditingHancaId] = useState<string | null>(null);
  const [hancaProgram, setHancaProgram] = useState<"Iqra'" | "Al-Qur'an">("Iqra'");
  const [hancaIqraVol, setHancaIqraVol] = useState<number>(2);
  const [hancaSurah, setHancaSurah] = useState<string>('Al-Baqarah');
  const [hancaJuz, setHancaJuz] = useState<number>(1);
  const [hancaPage, setHancaPage] = useState<number>(21);
  const [hancaVerseStart, setHancaVerseStart] = useState<number>(1);
  const [hancaVerseEnd, setHancaVerseEnd] = useState<number>(10);
  const [hancaEval, setHancaEval] = useState<EvaluationStatus>('Lancar');
  const [hancaNote, setHancaNote] = useState<string>('');

  // Tahfidz & Muroja'ah form state
  const [editingQuranRecordId, setEditingQuranRecordId] = useState<string | null>(null);
  const [tahfidzJuz, setTahfidzJuz] = useState<number>(30);
  const [tahfidzSurah, setTahfidzSurah] = useState<string>("An-Nazi'at");
  const [tahfidzStart, setTahfidzStart] = useState<number>(1);
  const [tahfidzEnd, setTahfidzEnd] = useState<number>(15);
  const [tahfidzEval, setTahfidzEval] = useState<EvaluationStatus>('Lancar');
  const [fluency, setFluency] = useState<number>(90);
  const [makhraj, setMakhraj] = useState<number>(88);
  const [tajwid, setTajwid] = useState<number>(86);
  const [fasohah, setFasohah] = useState<number>(88);
  const [adab, setAdab] = useState<number>(94);
  const [tahfidzNote, setTahfidzNote] = useState<string>('');

  const effectiveStudents =
    currentUser.role === 'santri' && currentUser.linkedStudentId
      ? db.students.filter((s) => s.id === currentUser.linkedStudentId)
      : db.students;

  const activeStudent =
    effectiveStudents.find((s) => s.id === selectedStudentId) ?? effectiveStudents[0];

  const getStudentName = (id: string) => db.students.find((s) => s.id === id)?.name ?? '-';
  const getClassName = (id: string) => db.classes.find((c) => c.id === id)?.name ?? '-';

  // Filtered histories
  const hancaHistory = db.hancaRecords.filter((r) =>
    activeStudent ? r.studentId === activeStudent.id : true
  );

  const depositFilter: TahfidzDepositType =
    mode === 'murojaah' ? "Muroja'ah" : 'Hafalan Baru';

  const quranHistory = db.tahfidzRecords.filter((r) => {
    if (activeStudent && r.studentId !== activeStudent.id) return false;
    return r.depositType === depositFilter;
  });

  // Progress calculation for Hanca
  const latestIqra = [...hancaHistory].reverse().find((r) => r.programType === "Iqra'");
  const latestQuran = [...hancaHistory].reverse().find((r) => r.programType === "Al-Qur'an");

  // Progress calculation for Tahfidz / Muroja'ah
  const lancarRecords = quranHistory.filter((t) => t.evaluation === 'Lancar');
  const uniqueSurahDone = new Set(lancarRecords.map((t) => t.surah)).size;
  const uniqueJuzDone = new Set(lancarRecords.map((t) => t.juz)).size;
  const totalAyat = lancarRecords.reduce((sum, t) => sum + t.totalVerses, 0);
  const avgScore =
    quranHistory.length > 0
      ? quranHistory.reduce((acc, item) => acc + calculateTahfidzScore(item), 0) / quranHistory.length
      : 0;

  const resetHancaForm = () => {
    setEditingHancaId(null);
    setHancaNote('');
  };

  const handleSaveHanca = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStudent || !perms.canCrudHanca) return;

    if (editingHancaId) {
      onUpdateDb(
        (prev) => ({
          ...prev,
          hancaRecords: prev.hancaRecords.map((h) =>
            h.id === editingHancaId
              ? {
                  ...h,
                  programType: hancaProgram,
                  iqraVolume: hancaProgram === "Iqra'" ? hancaIqraVol : undefined,
                  surah: hancaProgram === "Al-Qur'an" ? hancaSurah : undefined,
                  juz: hancaProgram === "Al-Qur'an" ? hancaJuz : undefined,
                  page: hancaPage,
                  verseStart: hancaProgram === "Al-Qur'an" ? hancaVerseStart : undefined,
                  verseEnd: hancaProgram === "Al-Qur'an" ? hancaVerseEnd : undefined,
                  evaluation: hancaEval,
                  note: hancaNote || h.note,
                }
              : h
          ),
        }),
        `Memperbarui Hanca ${hancaProgram} (${activeStudent.name})`
      );
      resetHancaForm();
      return;
    }

    const record: HancaRecord = {
      id: `hnc-${Date.now()}`,
      studentId: activeStudent.id,
      classId: activeStudent.classId,
      programType: hancaProgram,
      date: new Date().toISOString().slice(0, 10),
      iqraVolume: hancaProgram === "Iqra'" ? hancaIqraVol : undefined,
      surah: hancaProgram === "Al-Qur'an" ? hancaSurah : undefined,
      juz: hancaProgram === "Al-Qur'an" ? hancaJuz : undefined,
      page: hancaPage,
      verseStart: hancaProgram === "Al-Qur'an" ? hancaVerseStart : undefined,
      verseEnd: hancaProgram === "Al-Qur'an" ? hancaVerseEnd : undefined,
      examinerName: currentUser.name,
      evaluation: hancaEval,
      note: hancaNote || 'Evaluasi bacaan tercatat.',
    };
    onUpdateDb(
      (prev) => ({ ...prev, hancaRecords: [...prev.hancaRecords, record] }),
      `Input Hanca ${hancaProgram} (${activeStudent.name}) - ${hancaEval}`
    );
    resetHancaForm();
  };

  const handleEditHanca = (item: HancaRecord) => {
    setEditingHancaId(item.id);
    setHancaProgram(item.programType);
    if (item.iqraVolume) setHancaIqraVol(item.iqraVolume);
    if (item.surah) setHancaSurah(item.surah);
    if (item.juz) setHancaJuz(item.juz);
    setHancaPage(item.page);
    if (item.verseStart) setHancaVerseStart(item.verseStart);
    if (item.verseEnd) setHancaVerseEnd(item.verseEnd);
    setHancaEval(item.evaluation);
    setHancaNote(item.note);
  };

  const handleDeleteHanca = (id: string) => {
    if (!perms.canCrudHanca) return;
    onUpdateDb(
      (prev) => ({
        ...prev,
        hancaRecords: prev.hancaRecords.filter((h) => h.id !== id),
      }),
      `Menghapus catatan Hanca (${activeStudent?.name ?? '-'})`
    );
  };

  const canCrudCurrentQuranMode =
    mode === 'murojaah' ? perms.canCrudMurojaah : perms.canCrudTahfidz;

  const resetQuranForm = () => {
    setEditingQuranRecordId(null);
    setTahfidzNote('');
  };

  const handleSaveQuranRecord = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStudent || !canCrudCurrentQuranMode) return;
    const totalVerses = Math.max(1, tahfidzEnd - tahfidzStart + 1);

    if (editingQuranRecordId) {
      onUpdateDb(
        (prev) => ({
          ...prev,
          tahfidzRecords: prev.tahfidzRecords.map((r) =>
            r.id === editingQuranRecordId
              ? {
                  ...r,
                  juz: tahfidzJuz,
                  surah: tahfidzSurah,
                  verseStart: tahfidzStart,
                  verseEnd: tahfidzEnd,
                  totalVerses,
                  depositType: depositFilter,
                  evaluation: tahfidzEval,
                  fluencyScore: fluency,
                  makhrajScore: makhraj,
                  tajwidScore: tajwid,
                  fasohahScore: fasohah,
                  adabScore: adab,
                  note: tahfidzNote || r.note,
                }
              : r
          ),
        }),
        `Memperbarui setoran ${depositFilter} ${tahfidzSurah} (${activeStudent.name})`
      );
      resetQuranForm();
      return;
    }

    const record: TahfidzRecord = {
      id: `thf-${Date.now()}`,
      studentId: activeStudent.id,
      programId: activeStudent.tahfidzProgramId,
      date: new Date().toISOString().slice(0, 10),
      juz: tahfidzJuz,
      surah: tahfidzSurah,
      verseStart: tahfidzStart,
      verseEnd: tahfidzEnd,
      totalVerses,
      depositType: depositFilter,
      examinerName: currentUser.name,
      evaluation: tahfidzEval,
      fluencyScore: fluency,
      makhrajScore: makhraj,
      tajwidScore: tajwid,
      fasohahScore: fasohah,
      adabScore: adab,
      note:
        tahfidzNote ||
        (mode === 'murojaah'
          ? 'Muroja’ah kelancaran hafalan terjaga.'
          : 'Setoran hafalan tercatat.'),
    };
    onUpdateDb(
      (prev) => ({ ...prev, tahfidzRecords: [...prev.tahfidzRecords, record] }),
      `Input Setoran ${depositFilter} ${tahfidzSurah} (${activeStudent.name}) - ${tahfidzEval}`
    );
    resetQuranForm();
  };

  const handleEditQuranRecord = (item: TahfidzRecord) => {
    setEditingQuranRecordId(item.id);
    setTahfidzJuz(item.juz);
    setTahfidzSurah(item.surah);
    setTahfidzStart(item.verseStart);
    setTahfidzEnd(item.verseEnd);
    setTahfidzEval(item.evaluation);
    setFluency(item.fluencyScore);
    setMakhraj(item.makhrajScore);
    setTajwid(item.tajwidScore);
    setFasohah(item.fasohahScore);
    setAdab(item.adabScore);
    setTahfidzNote(item.note);
  };

  const handleDeleteQuranRecord = (id: string, surah: string) => {
    if (!canCrudCurrentQuranMode) return;
    onUpdateDb(
      (prev) => ({
        ...prev,
        tahfidzRecords: prev.tahfidzRecords.filter((t) => t.id !== id),
      }),
      `Menghapus setoran ${depositFilter} ${surah}`
    );
  };

  const previewTahfidzScore = calculateTahfidzScore({
    fluencyScore: fluency,
    makhrajScore: makhraj,
    tajwidScore: tajwid,
    fasohahScore: fasohah,
    adabScore: adab,
  });

  if (mode === 'hanca') {
    return (
      <div className="space-y-6">
        {/* Header & Student selector */}
        <div className="bg-white dark:bg-[#1B263B] border border-slate-200 dark:border-[#2D3B55] rounded-xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#1B263B] dark:bg-[#0F172A] text-[#D4AF37] border border-transparent dark:border-[#2D3B55] flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-[#1B263B] dark:text-white">
                Modul Hanca Bacaan Al-Qur’an / Iqra’
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">
                Pencatatan perkembangan bacaan Iqra’ Jilid 1–6 dan Al-Qur’an setiap pertemuan.
                {!perms.canCrudHanca && ' (Mode View)'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
            <select
              value={activeStudent?.id ?? ''}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="flex-1 sm:flex-none min-w-0 max-w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 dark:border-[#2D3B55] rounded-lg bg-white dark:bg-[#0F172A] font-medium text-[#1B263B] dark:text-white"
            >
              {effectiveStudents.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({getClassName(s.classId)})
                </option>
              ))}
            </select>
            {perms.canExportReports && (
              <button
                type="button"
                onClick={() =>
                  exportToCsv(
                    `riwayat_hanca_${activeStudent?.nis ?? 'all'}.csv`,
                    ['Tanggal', 'Santri', 'Program', 'Materi', 'Halaman', 'Evaluasi', 'Guru Penguji', 'Catatan'],
                    hancaHistory.map((h) => [
                      h.date,
                      getStudentName(h.studentId),
                      h.programType,
                      h.programType === "Iqra'"
                        ? `Iqra' ${h.iqraVolume}`
                        : `Juz ${h.juz} · ${h.surah} (${h.verseStart}-${h.verseEnd})`,
                      h.page,
                      h.evaluation,
                      h.examinerName,
                      h.note,
                    ])
                  )
                }
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[42px] text-xs font-semibold border border-slate-300 dark:border-[#2D3B55] rounded-lg bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white hover:border-[#1B263B] dark:hover:border-[#D4AF37] cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span>Export</span>
              </button>
            )}
          </div>
        </div>

        {/* Progress Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-[#1B263B] border border-slate-200 dark:border-[#2D3B55] rounded-xl p-5">
            <p className="text-xs text-slate-500 dark:text-slate-400">Santri Terpilih</p>
            <p className="text-base font-bold text-[#1B263B] dark:text-white mt-1 truncate">
              {activeStudent?.name}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {activeStudent ? getClassName(activeStudent.classId) : '-'}
            </p>
          </div>
          <div className="bg-white dark:bg-[#1B263B] border border-slate-200 dark:border-[#2D3B55] rounded-xl p-5">
            <p className="text-xs text-slate-500 dark:text-slate-400">Capaian Iqra’ Terakhir</p>
            <p className="text-base font-bold font-mono text-[#1B263B] dark:text-white mt-1">
              {latestIqra ? `Iqra' ${latestIqra.iqraVolume} · Hal ${latestIqra.page}` : 'Belum ada'}
            </p>
            <div className="mt-1">
              {latestIqra && <EvaluationBadge status={latestIqra.evaluation} />}
            </div>
          </div>
          <div className="bg-white dark:bg-[#1B263B] border border-slate-200 dark:border-[#2D3B55] rounded-xl p-5">
            <p className="text-xs text-slate-500 dark:text-slate-400">Capaian Al-Qur’an Terakhir</p>
            <p className="text-base font-bold text-[#1B263B] dark:text-white mt-1">
              {latestQuran ? `${latestQuran.surah} (Juz ${latestQuran.juz})` : 'Belum masuk Al-Qur’an'}
            </p>
            <p className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-1">
              {latestQuran ? `Hal ${latestQuran.page} · Ayat ${latestQuran.verseEnd}` : 'Tahap Iqra’'}
            </p>
          </div>
          <div className="bg-white dark:bg-[#1B263B] border border-slate-200 dark:border-[#2D3B55] rounded-xl p-5">
            <p className="text-xs text-slate-500 dark:text-slate-400">Total Setoran Hanca</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-[#1B263B] dark:text-white mt-1">
              {hancaHistory.length}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {hancaHistory.filter((h) => h.evaluation === 'Lancar').length} kali berstatus Lancar
            </p>
          </div>
        </div>

        {/* Input Form + History Table */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {perms.canCrudHanca && (
            <form
              onSubmit={handleSaveHanca}
              className="lg:col-span-4 bg-white dark:bg-[#1B263B] border border-slate-200 dark:border-[#2D3B55] rounded-xl p-6 space-y-4 h-fit"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-[#1B263B] dark:text-white">
                  {editingHancaId ? 'Edit Setoran Hanca' : 'Catat Setoran Hanca Baru'}
                </h2>
                {editingHancaId && (
                  <button
                    type="button"
                    onClick={resetHancaForm}
                    className="text-xs text-slate-500 hover:text-[#1B263B] dark:hover:text-white cursor-pointer"
                  >
                    Batal Edit
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-[#0F172A] rounded-lg">
                {(["Iqra'", "Al-Qur'an"] as const).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setHancaProgram(type)}
                    className={`py-2 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                      hancaProgram === type
                        ? 'bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A]'
                        : 'text-slate-600 dark:text-slate-300 hover:text-[#1B263B] dark:hover:text-white'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>

              {hancaProgram === "Iqra'" ? (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Jilid Iqra’ (1–6)
                    </label>
                    <select
                      value={hancaIqraVol}
                      onChange={(e) => setHancaIqraVol(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-[#2D3B55] bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg font-mono"
                    >
                      {[1, 2, 3, 4, 5, 6].map((v) => (
                        <option key={v} value={v}>
                          Iqra’ {v}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Halaman
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={64}
                      value={hancaPage}
                      onChange={(e) => setHancaPage(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-[#2D3B55] bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg font-mono tabular-nums"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        Surah
                      </label>
                      <input
                        required
                        value={hancaSurah}
                        onChange={(e) => setHancaSurah(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-[#2D3B55] bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        Juz
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={30}
                        value={hancaJuz}
                        onChange={(e) => setHancaJuz(Number(e.target.value))}
                        className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-[#2D3B55] bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg font-mono"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        Hal
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={hancaPage}
                        onChange={(e) => setHancaPage(Number(e.target.value))}
                        className="w-full px-2.5 py-2 text-xs border border-slate-300 dark:border-[#2D3B55] bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        Ayat Awal
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={hancaVerseStart}
                        onChange={(e) => setHancaVerseStart(Number(e.target.value))}
                        className="w-full px-2.5 py-2 text-xs border border-slate-300 dark:border-[#2D3B55] bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        Ayat Akhir
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={hancaVerseEnd}
                        onChange={(e) => setHancaVerseEnd(Number(e.target.value))}
                        className="w-full px-2.5 py-2 text-xs border border-slate-300 dark:border-[#2D3B55] bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg font-mono"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Hasil Evaluasi Bacaan
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['Lancar', 'Belum Lancar', 'Diulangi'] as EvaluationStatus[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setHancaEval(st)}
                      className={`py-2 px-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                        hancaEval === st
                          ? 'bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A] border-[#1B263B] dark:border-[#D4AF37]'
                          : 'bg-white dark:bg-[#0F172A] text-slate-700 dark:text-slate-300 border-slate-300 dark:border-[#2D3B55]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Catatan Guru Penguji
                </label>
                <textarea
                  rows={2}
                  value={hancaNote}
                  onChange={(e) => setHancaNote(e.target.value)}
                  placeholder="Catatan tajwid, makhraj, atau target pertemuan berikutnya..."
                  className="w-full px-3 py-2 text-xs border border-slate-300 dark:border-[#2D3B55] bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg"
                />
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 min-h-[42px] text-xs font-semibold bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A] rounded-lg hover:bg-[#0F172A] dark:hover:bg-[#E3C15A] cursor-pointer"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>{editingHancaId ? 'Perbarui Evaluasi Hanca' : 'Simpan Evaluasi Hanca'}</span>
              </button>
            </form>
          )}

          <div
            className={`${
              perms.canCrudHanca ? 'lg:col-span-8' : 'lg:col-span-12'
            } bg-white dark:bg-[#1B263B] border border-slate-200 dark:border-[#2D3B55] rounded-xl overflow-hidden`}
          >
            <div className="px-6 py-4 border-b border-slate-200 dark:border-[#2D3B55]">
              <h2 className="text-base font-bold text-[#1B263B] dark:text-white">
                Riwayat Hanca Bacaan
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 dark:bg-[#0F172A] border-b border-slate-200 dark:border-[#2D3B55] text-xs text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-4 font-medium">Tanggal</th>
                    <th className="py-3 px-4 font-medium">Materi</th>
                    <th className="py-3 px-4 font-medium">Halaman</th>
                    <th className="py-3 px-4 font-medium">Evaluasi</th>
                    <th className="py-3 px-4 font-medium">Guru & Catatan</th>
                    {perms.canCrudHanca && <th className="py-3 px-4 font-medium text-right">Aksi</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#2D3B55]">
                  {hancaHistory.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-[#0F172A]/60">
                      <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {item.date}
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#1B263B] dark:text-white">
                        {item.programType === "Iqra'"
                          ? `Iqra' ${item.iqraVolume}`
                          : `${item.surah} (Juz ${item.juz})`}
                        {item.verseStart && item.verseEnd && (
                          <span className="block text-xs font-mono font-normal text-slate-500 dark:text-slate-400">
                            Ayat {item.verseStart}–{item.verseEnd}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-xs font-semibold text-[#1B263B] dark:text-slate-200 whitespace-nowrap">
                        Hal {item.page}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <EvaluationBadge status={item.evaluation} />
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">
                        <span className="font-medium text-[#1B263B] dark:text-white">
                          {item.examinerName}
                        </span>
                        <span className="block text-slate-500 dark:text-slate-400 mt-0.5">
                          {item.note}
                        </span>
                      </td>
                      {perms.canCrudHanca && (
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleEditHanca(item)}
                            className="p-1.5 text-slate-500 dark:text-slate-300 hover:text-[#1B263B] dark:hover:text-[#D4AF37] cursor-pointer"
                            title="Edit Hanca"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteHanca(item.id)}
                            className="p-1.5 text-slate-500 dark:text-slate-300 hover:text-red-500 cursor-pointer ml-1"
                            title="Hapus Hanca"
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
        </div>
      </div>
    );
  }

  // MODE: TAHFIDZ AL-QUR'AN OR DEDICATED MUROJA'AH
  const isMurojaah = mode === 'murojaah';

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-[#1B263B] border border-slate-200 dark:border-[#2D3B55] rounded-xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#1B263B] dark:bg-[#0F172A] text-[#D4AF37] border border-transparent dark:border-[#2D3B55] flex items-center justify-center shrink-0">
            {isMurojaah ? <Repeat className="w-5 h-5" /> : <Award className="w-5 h-5" />}
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#1B263B] dark:text-white">
              {isMurojaah
                ? "Modul Muroja'ah Al-Qur'an (Pengulangan Hafalan)"
                : 'Modul Tahfidz Al-Qur’an (Hafalan Baru)'}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">
              {isMurojaah
                ? 'Pemantauan rutin pengulangan hafalan agar tetap mutqin dengan rubrik penilaian 5 aspek.'
                : 'Monitoring setoran hafalan baru serta rubrik penilaian 5 aspek berbobot.'}
              {!canCrudCurrentQuranMode && ' (Mode View)'}
            </p>
          </div>
        </div>

        <select
          value={activeStudent?.id ?? ''}
          onChange={(e) => setSelectedStudentId(e.target.value)}
          className="w-full lg:w-auto min-w-0 max-w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 dark:border-[#2D3B55] rounded-lg bg-white dark:bg-[#0F172A] font-medium text-[#1B263B] dark:text-white"
        >
          {effectiveStudents.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} ({getClassName(s.classId)})
            </option>
          ))}
        </select>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#1B263B] border border-slate-200 dark:border-[#2D3B55] rounded-xl p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isMurojaah ? 'Fokus Pembinaan' : 'Program Tahfidz'}
          </p>
          <p className="text-base font-bold text-[#1B263B] dark:text-white mt-1">
            {db.tahfidzPrograms.find((p) => p.id === activeStudent?.tahfidzProgramId)?.name ??
              'Tahfidz Dasar'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {isMurojaah
              ? `Rata-rata Skor: ${avgScore ? avgScore.toFixed(1) : '—'}`
              : `Target: ${
                  db.tahfidzPrograms.find((p) => p.id === activeStudent?.tahfidzProgramId)
                    ?.target ?? 'Juz 30'
                }`}
          </p>
        </div>
        <div className="bg-white dark:bg-[#1B263B] border border-slate-200 dark:border-[#2D3B55] rounded-xl p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isMurojaah ? "Total Juz Dimuroja'ah" : 'Total Juz Tersentuh'}
          </p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#1B263B] dark:text-white mt-1">
            {uniqueJuzDone} Juz
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Setoran berstatus Lancar</p>
        </div>
        <div className="bg-white dark:bg-[#1B263B] border border-slate-200 dark:border-[#2D3B55] rounded-xl p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isMurojaah ? 'Surah Diulang' : 'Total Surah Setoran'}
          </p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#1B263B] dark:text-white mt-1">
            {uniqueSurahDone} Surah
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Tercatat mutqin</p>
        </div>
        <div className="bg-white dark:bg-[#1B263B] border border-slate-200 dark:border-[#2D3B55] rounded-xl p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isMurojaah ? 'Total Ayat Diulang' : 'Total Ayat Dihafal'}
          </p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#1B263B] dark:text-white mt-1">
            {totalAyat} Ayat
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {isMurojaah ? 'Akumulasi muroja’ah lancar' : 'Akumulasi hafalan lancar'}
          </p>
        </div>
      </div>

      {/* Form + History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {canCrudCurrentQuranMode && (
          <form
            onSubmit={handleSaveQuranRecord}
            className="lg:col-span-5 bg-white dark:bg-[#1B263B] border border-slate-200 dark:border-[#2D3B55] rounded-xl p-6 space-y-4 h-fit"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#1B263B] dark:text-white">
                {editingQuranRecordId
                  ? isMurojaah
                    ? "Edit Setoran Muroja'ah"
                    : 'Edit Setoran Hafalan'
                  : isMurojaah
                    ? "Input Setoran Muroja'ah"
                    : 'Input Setoran Hafalan Baru'}
              </h2>
              {editingQuranRecordId && (
                <button
                  type="button"
                  onClick={resetQuranForm}
                  className="text-xs text-slate-500 hover:text-[#1B263B] dark:hover:text-white cursor-pointer"
                >
                  Batal Edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Juz
                </label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={tahfidzJuz}
                  onChange={(e) => setTahfidzJuz(Number(e.target.value))}
                  className="w-full px-3 py-2 text-xs border border-slate-300 dark:border-[#2D3B55] bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg font-mono"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Surah
                </label>
                <input
                  required
                  value={tahfidzSurah}
                  onChange={(e) => setTahfidzSurah(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 dark:border-[#2D3B55] bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Ayat Mulai
                </label>
                <input
                  type="number"
                  min={1}
                  value={tahfidzStart}
                  onChange={(e) => setTahfidzStart(Number(e.target.value))}
                  className="w-full px-3 py-2 text-xs border border-slate-300 dark:border-[#2D3B55] bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Ayat Selesai
                </label>
                <input
                  type="number"
                  min={1}
                  value={tahfidzEnd}
                  onChange={(e) => setTahfidzEnd(Number(e.target.value))}
                  className="w-full px-3 py-2 text-xs border border-slate-300 dark:border-[#2D3B55] bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Jumlah Ayat
                </label>
                <div className="px-3 py-2 text-xs font-mono font-bold bg-slate-50 dark:bg-[#0F172A] border border-slate-200 dark:border-[#2D3B55] text-[#1B263B] dark:text-[#D4AF37] rounded-lg">
                  {Math.max(1, tahfidzEnd - tahfidzStart + 1)}
                </div>
              </div>
            </div>

            {/* 5-Aspect Rubric */}
            <div className="pt-2 border-t border-slate-200 dark:border-[#2D3B55] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#1B263B] dark:text-white">
                  {isMurojaah ? "Rubrik Penilaian Muroja'ah" : 'Rubrik Penilaian Tahfidz'}
                </span>
                <span className="font-mono font-bold text-[#B59024] dark:text-[#D4AF37]">
                  Skor {previewTahfidzScore.toFixed(1)} · Predikat {getPredicate(previewTahfidzScore)}
                </span>
              </div>

              {(
                [
                  { label: 'Kelancaran (40%)', val: fluency, set: setFluency },
                  { label: 'Ketepatan Makhraj (20%)', val: makhraj, set: setMakhraj },
                  { label: 'Tajwid (20%)', val: tajwid, set: setTajwid },
                  { label: 'Kefasihan (10%)', val: fasohah, set: setFasohah },
                  { label: 'Adab & Sikap (10%)', val: adab, set: setAdab },
                ] as const
              ).map((metric) => (
                <div key={metric.label} className="flex items-center gap-3">
                  <span className="text-xs text-slate-600 dark:text-slate-300 w-36 sm:w-40 shrink-0">
                    {metric.label}
                  </span>
                  <input
                    type="range"
                    min={50}
                    max={100}
                    value={metric.val}
                    onChange={(e) => metric.set(Number(e.target.value))}
                    className="flex-1 min-w-0 accent-[#1B263B] dark:accent-[#D4AF37]"
                  />
                  <span className="font-mono tabular-nums text-xs font-semibold w-8 text-right text-[#1B263B] dark:text-white shrink-0">
                    {metric.val}
                  </span>
                </div>
              ))}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Status Evaluasi
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(['Lancar', 'Belum Lancar', 'Diulangi'] as EvaluationStatus[]).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setTahfidzEval(st)}
                    className={`py-2 px-2 text-xs font-semibold rounded-lg border cursor-pointer transition-colors ${
                      tahfidzEval === st
                        ? 'bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A] border-[#1B263B] dark:border-[#D4AF37]'
                        : 'bg-white dark:bg-[#0F172A] text-slate-700 dark:text-slate-300 border-slate-300 dark:border-[#2D3B55]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Catatan
              </label>
              <input
                type="text"
                value={tahfidzNote}
                onChange={(e) => setTahfidzNote(e.target.value)}
                placeholder="Catatan kelancaran ayat atau tajwid..."
                className="w-full px-3 py-2 text-xs border border-slate-300 dark:border-[#2D3B55] bg-white dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg"
              />
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 min-h-[42px] text-xs font-semibold bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A] rounded-lg hover:bg-[#0F172A] dark:hover:bg-[#E3C15A] cursor-pointer"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>
                {editingQuranRecordId
                  ? isMurojaah
                    ? "Perbarui Setoran Muroja'ah"
                    : 'Perbarui Setoran Tahfidz'
                  : isMurojaah
                    ? "Simpan Setoran Muroja'ah"
                    : 'Simpan Setoran Tahfidz'}
              </span>
            </button>
          </form>
        )}

        <div
          className={`${
            canCrudCurrentQuranMode ? 'lg:col-span-7' : 'lg:col-span-12'
          } bg-white dark:bg-[#1B263B] border border-slate-200 dark:border-[#2D3B55] rounded-xl overflow-hidden`}
        >
          <div className="px-6 py-4 border-b border-slate-200 dark:border-[#2D3B55] flex items-center justify-between">
            <h2 className="text-base font-bold text-[#1B263B] dark:text-white">
              {isMurojaah ? "Riwayat Setoran Muroja'ah" : 'Riwayat Setoran Hafalan Baru'}
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 dark:bg-[#0F172A] border-b border-slate-200 dark:border-[#2D3B55] text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4 font-medium">Tanggal</th>
                  <th className="py-3 px-4 font-medium">Juz & Surah</th>
                  <th className="py-3 px-4 font-medium">Jenis</th>
                  <th className="py-3 px-4 font-medium text-right">Nilai</th>
                  <th className="py-3 px-4 font-medium">Evaluasi</th>
                  {canCrudCurrentQuranMode && (
                    <th className="py-3 px-4 font-medium text-right">Aksi</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#2D3B55]">
                {quranHistory.length === 0 ? (
                  <tr>
                    <td
                      colSpan={canCrudCurrentQuranMode ? 6 : 5}
                      className="py-8 text-center text-xs text-slate-500 dark:text-slate-400"
                    >
                      Belum ada riwayat setoran {depositFilter} untuk santri ini.
                    </td>
                  </tr>
                ) : (
                  quranHistory.map((item) => {
                    const score = calculateTahfidzScore(item);
                    const pred = getPredicate(score);
                    return (
                      <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-[#0F172A]/60">
                        <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {item.date}
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-semibold text-[#1B263B] dark:text-white">
                            Juz {item.juz} · {item.surah}
                          </span>
                          <span className="block text-xs font-mono text-slate-500 dark:text-slate-400">
                            Ayat {item.verseStart}–{item.verseEnd} ({item.totalVerses} ayat)
                          </span>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
                          {item.depositType}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-xs whitespace-nowrap">
                          <span className="font-bold text-[#1B263B] dark:text-white">
                            {score.toFixed(1)}
                          </span>
                          <span className="ml-1 text-[#B59024] dark:text-[#D4AF37] font-bold">
                            ({pred})
                          </span>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <EvaluationBadge status={item.evaluation} />
                        </td>
                        {canCrudCurrentQuranMode && (
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => handleEditQuranRecord(item)}
                              className="p-1.5 text-slate-500 dark:text-slate-300 hover:text-[#1B263B] dark:hover:text-[#D4AF37] cursor-pointer"
                              title="Edit setoran"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteQuranRecord(item.id, item.surah)}
                              className="p-1.5 text-slate-500 dark:text-slate-300 hover:text-red-500 cursor-pointer ml-1"
                              title="Hapus setoran"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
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
      </div>
    </div>
  );
};
