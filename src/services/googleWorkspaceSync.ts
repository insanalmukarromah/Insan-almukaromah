import { getApps, initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import type { SiteContentConfig } from '../../shared/appConfig.ts';
import {
  type AmsDatabaseState,
  type AttendanceRecord,
  type GradeRecord,
  type HancaRecord,
  type RegistrationLead,
  type ScheduleItem,
  type Student,
  type Subject,
  type TahfidzRecord,
  type Teacher,
  type Classroom,
} from '../../shared/amsTypes.ts';

export const TARGET_DRIVE_FOLDER_ID = '1uoH3zQ8ns9ednkmoPwSwkTC4rLv5OxTz';
export const TARGET_DRIVE_FOLDER_URL =
  'https://drive.google.com/drive/folders/1uoH3zQ8ns9ednkmoPwSwkTC4rLv5OxTz?usp=sharing';
export const DATABASE_SPREADSHEET_TITLE = 'Database_LPQ_Insan_Al_Mukaromah';

const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive';
const SHEETS_SCOPE = 'https://www.googleapis.com/auth/spreadsheets';

// Strict in-memory OAuth access token cache (never localStorage/sessionStorage)
let inMemoryAccessToken: string | null = null;
let cachedSpreadsheetId: string | null = null;

function getFirebaseAuth(): Auth {
  const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  return getAuth(app);
}

export function getInMemoryAccessToken(): string | null {
  return inMemoryAccessToken;
}

export function getCachedSpreadsheetId(): string | null {
  return cachedSpreadsheetId;
}

export function clearGoogleWorkspaceSession(): void {
  inMemoryAccessToken = null;
  cachedSpreadsheetId = null;
}

export function subscribeWorkspaceAuth(callback: (user: User | null) => void): () => void {
  const auth = getFirebaseAuth();
  return onAuthStateChanged(auth, (user) => {
    if (!user) {
      clearGoogleWorkspaceSession();
    }
    callback(user);
  });
}

export async function signInGoogleWorkspace(): Promise<{ user: User; accessToken: string }> {
  const auth = getFirebaseAuth();
  const provider = new GoogleAuthProvider();
  provider.addScope(DRIVE_SCOPE);
  provider.addScope(SHEETS_SCOPE);
  provider.setCustomParameters({
    prompt: 'consent select_account',
  });

  const result = await signInWithPopup(auth, provider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  const token = credential?.accessToken ?? null;
  if (!token) {
    throw new Error(
      'Token akses Google Drive & Sheets tidak diterima. Pastikan izin akses Google Drive & Spreadsheet disetujui.'
    );
  }
  inMemoryAccessToken = token;
  return { user: result.user, accessToken: token };
}

export async function signOutGoogleWorkspace(): Promise<void> {
  const auth = getFirebaseAuth();
  clearGoogleWorkspaceSession();
  await signOut(auth);
}

async function googleFetch(url: string, accessToken: string, init?: RequestInit) {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const errBody = await res.text();
    let msg = `Google API Error (${res.status})`;
    try {
      const parsed = JSON.parse(errBody) as { error?: { message?: string } };
      if (parsed?.error?.message) msg = parsed.error.message;
    } catch {
      if (errBody) msg = errBody;
    }
    if (res.status === 401 || res.status === 403) {
      inMemoryAccessToken = null;
    }
    throw new Error(msg);
  }
  return res.json();
}

export async function findOrCreateDatabaseSpreadsheet(
  accessToken: string
): Promise<{ id: string; name: string; url: string; created: boolean }> {
  const query = encodeURIComponent(
    `name = '${DATABASE_SPREADSHEET_TITLE}' and '${TARGET_DRIVE_FOLDER_ID}' in parents and mimeType = 'application/vnd.google-apps.spreadsheet' and trashed = false`
  );
  const searchUrl = `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name,webViewLink)&supportsAllDrives=true&includeItemsFromAllDrives=true`;
  const searchData = (await googleFetch(searchUrl, accessToken)) as {
    files?: Array<{ id: string; name: string; webViewLink?: string }>;
  };

  const existing = searchData.files?.[0];
  if (existing?.id) {
    cachedSpreadsheetId = existing.id;
    return {
      id: existing.id,
      name: existing.name,
      url:
        existing.webViewLink ||
        `https://docs.google.com/spreadsheets/d/${existing.id}/edit`,
      created: false,
    };
  }

  // Create spreadsheet inside target Google Drive folder
  const createUrl =
    'https://www.googleapis.com/drive/v3/files?fields=id,name,webViewLink&supportsAllDrives=true';
  const created = (await googleFetch(createUrl, accessToken, {
    method: 'POST',
    body: JSON.stringify({
      name: DATABASE_SPREADSHEET_TITLE,
      mimeType: 'application/vnd.google-apps.spreadsheet',
      parents: [TARGET_DRIVE_FOLDER_ID],
    }),
  })) as { id: string; name: string; webViewLink?: string };

  cachedSpreadsheetId = created.id;
  return {
    id: created.id,
    name: created.name,
    url:
      created.webViewLink ||
      `https://docs.google.com/spreadsheets/d/${created.id}/edit`,
    created: true,
  };
}

const SHEET_TABS = [
  'Santri',
  'Guru',
  'Kelas',
  'Mapel',
  'Jadwal',
  'Absensi',
  'Nilai',
  'Hanca',
  'Tahfidz',
  'Murojaah',
  'Blog',
  'Pendaftaran',
  'Konfigurasi_Situs',
  'Audit_Log',
] as const;

export async function syncDatabaseToGoogleSheets(
  accessToken: string,
  spreadsheetId: string,
  db: AmsDatabaseState,
  siteConfig: SiteContentConfig
): Promise<{ updatedTabs: string[]; totalRows: number; spreadsheetUrl: string }> {
  // 1. Read spreadsheet metadata first so we never hardcode default sheet names
  const metaUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=sheets.properties`;
  const meta = (await googleFetch(metaUrl, accessToken)) as {
    sheets?: Array<{ properties?: { sheetId?: number; title?: string } }>;
  };
  const existingTitles = new Set(
    (meta.sheets ?? [])
      .map((s) => s.properties?.title)
      .filter((t): t is string => Boolean(t))
  );

  // 2. Add any missing tabs
  const missingTabs = SHEET_TABS.filter((tab) => !existingTitles.has(tab));
  if (missingTabs.length > 0) {
    await googleFetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`,
      accessToken,
      {
        method: 'POST',
        body: JSON.stringify({
          requests: missingTabs.map((title) => ({
            addSheet: { properties: { title } },
          })),
        }),
      }
    );
  }

  const tahfidzOnly = db.tahfidzRecords.filter((r) => r.depositType === 'Hafalan Baru');
  const murojaahOnly = db.tahfidzRecords.filter((r) => r.depositType === "Muroja'ah");

  const tabValues: Record<string, Array<Array<string | number | boolean>>> = {
    Santri: [
      [
        'id',
        'nis',
        'nisn',
        'name',
        'gender',
        'birthPlace',
        'birthDate',
        'address',
        'parentName',
        'parentPhone',
        'entryYear',
        'status',
        'classId',
        'tahfidzProgramId',
      ],
      ...db.students.map((s) => [
        s.id,
        s.nis,
        s.nisn,
        s.name,
        s.gender,
        s.birthPlace,
        s.birthDate,
        s.address,
        s.parentName,
        s.parentPhone,
        s.entryYear,
        s.status,
        s.classId,
        s.tahfidzProgramId,
      ]),
    ],
    Guru: [
      [
        'id',
        'nip',
        'fullName',
        'gender',
        'position',
        'employmentStatus',
        'email',
        'phone',
        'address',
        'homeroomClassId',
        'joinedDate',
      ],
      ...db.teachers.map((t) => [
        t.id,
        t.nip,
        t.fullName,
        t.gender,
        t.position,
        t.employmentStatus,
        t.email,
        t.phone,
        t.address,
        t.homeroomClassId ?? '',
        t.joinedDate,
      ]),
    ],
    Kelas: [
      ['id', 'name', 'level', 'homeroomTeacherId', 'academicYear', 'capacity'],
      ...db.classes.map((c) => [
        c.id,
        c.name,
        c.level,
        c.homeroomTeacherId,
        c.academicYear,
        c.capacity,
      ]),
    ],
    Mapel: [
      ['id', 'code', 'name', 'teacherId', 'weeklyHours', 'kkm'],
      ...db.subjects.map((sub) => [
        sub.id,
        sub.code,
        sub.name,
        sub.teacherId,
        sub.weeklyHours,
        sub.kkm,
      ]),
    ],
    Jadwal: [
      ['id', 'day', 'timeSlot', 'subjectId', 'teacherId', 'classId', 'room'],
      ...db.schedules.map((sch) => [
        sch.id,
        sch.day,
        sch.timeSlot,
        sch.subjectId,
        sch.teacherId,
        sch.classId,
        sch.room,
      ]),
    ],
    Absensi: [
      ['id', 'date', 'classId', 'subjectId', 'studentId', 'status', 'note'],
      ...db.attendance.map((a) => [
        a.id,
        a.date,
        a.classId,
        a.subjectId,
        a.studentId,
        a.status,
        a.note ?? '',
      ]),
    ],
    Nilai: [
      [
        'id',
        'studentId',
        'subjectId',
        'semester',
        'academicYear',
        'dailyScore',
        'taskScore',
        'utsScore',
        'uasScore',
        'practiceScore',
        'projectScore',
        'attitude',
        'validatedByHomeroom',
        'teacherNote',
      ],
      ...db.grades.map((g) => [
        g.id,
        g.studentId,
        g.subjectId,
        g.semester,
        g.academicYear,
        g.dailyScore,
        g.taskScore,
        g.utsScore,
        g.uasScore,
        g.practiceScore,
        g.projectScore,
        g.attitude,
        g.validatedByHomeroom ? 'Ya' : 'Belum',
        g.teacherNote,
      ]),
    ],
    Hanca: [
      [
        'id',
        'studentId',
        'classId',
        'programType',
        'date',
        'iqraVolume',
        'surah',
        'juz',
        'page',
        'verseStart',
        'verseEnd',
        'examinerName',
        'evaluation',
        'note',
      ],
      ...db.hancaRecords.map((h) => [
        h.id,
        h.studentId,
        h.classId,
        h.programType,
        h.date,
        h.iqraVolume ?? '',
        h.surah ?? '',
        h.juz ?? '',
        h.page,
        h.verseStart ?? '',
        h.verseEnd ?? '',
        h.examinerName,
        h.evaluation,
        h.note,
      ]),
    ],
    Tahfidz: [
      [
        'id',
        'studentId',
        'programId',
        'date',
        'juz',
        'surah',
        'verseStart',
        'verseEnd',
        'totalVerses',
        'depositType',
        'examinerName',
        'evaluation',
        'fluencyScore',
        'makhrajScore',
        'tajwidScore',
        'fasohahScore',
        'adabScore',
        'note',
      ],
      ...tahfidzOnly.map((t) => [
        t.id,
        t.studentId,
        t.programId,
        t.date,
        t.juz,
        t.surah,
        t.verseStart,
        t.verseEnd,
        t.totalVerses,
        t.depositType,
        t.examinerName,
        t.evaluation,
        t.fluencyScore,
        t.makhrajScore,
        t.tajwidScore,
        t.fasohahScore,
        t.adabScore,
        t.note,
      ]),
    ],
    Murojaah: [
      [
        'id',
        'studentId',
        'programId',
        'date',
        'juz',
        'surah',
        'verseStart',
        'verseEnd',
        'totalVerses',
        'depositType',
        'examinerName',
        'evaluation',
        'fluencyScore',
        'makhrajScore',
        'tajwidScore',
        'fasohahScore',
        'adabScore',
        'note',
      ],
      ...murojaahOnly.map((t) => [
        t.id,
        t.studentId,
        t.programId,
        t.date,
        t.juz,
        t.surah,
        t.verseStart,
        t.verseEnd,
        t.totalVerses,
        t.depositType,
        t.examinerName,
        t.evaluation,
        t.fluencyScore,
        t.makhrajScore,
        t.tajwidScore,
        t.fasohahScore,
        t.adabScore,
        t.note,
      ]),
    ],
    Blog: [
      [
        'id',
        'slug',
        'title',
        'category',
        'publishedAt',
        'author',
        'readTime',
        'coverImage',
        'excerpt',
        'content',
        'published',
      ],
      ...siteConfig.blogs.map((b) => [
        b.id,
        b.slug,
        b.title,
        b.category,
        b.publishedAt,
        b.author,
        b.readTime,
        b.coverImage,
        b.excerpt,
        b.content,
        b.published ? 'Ya' : 'Draft',
      ]),
    ],
    Pendaftaran: [
      [
        'id',
        'submittedAt',
        'Nama Lengkap Wali calon santri',
        'Nomor Kontak Wali calon santri',
        'Alamat tempat tinggal',
        'Alamat Email',
        'Nama Lengkap Calon Santri',
        'Usia Calon Santri',
        'status',
      ],
      ...(db.leads ?? []).map((lead) => [
        lead.id,
        lead.submittedAt,
        lead.guardianName,
        lead.guardianPhone,
        lead.address,
        lead.email,
        lead.studentName,
        lead.studentAge,
        lead.status,
      ]),
    ],
    Konfigurasi_Situs: [
      ['key', 'value'],
      ['brandName', siteConfig.brandName],
      ['businessType', siteConfig.businessType],
      ['heroTitle', siteConfig.heroTitle],
      ['tagline', siteConfig.tagline],
      ['kemenagSubtext', siteConfig.kemenagSubtext],
      ['description', siteConfig.description],
      ['whatsapp', siteConfig.contact.whatsappDisplay],
      ['email', siteConfig.contact.email],
      ['address', siteConfig.contact.address],
      ['siteConfigJson', JSON.stringify(siteConfig)],
    ],
    Audit_Log: [
      ['id', 'timestamp', 'actorName', 'actorRole', 'module', 'action'],
      ...db.auditLogs.map((l) => [
        l.id,
        l.timestamp,
        l.actorName,
        l.actorRole,
        l.module,
        l.action,
      ]),
    ],
  };

  // 3. Clear old rows cleanly before writing updated snapshots
  await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchClear`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        ranges: SHEET_TABS.map((t) => `${t}!A1:Z5000`),
      }),
    }
  );

  // 4. Write all tabs via values:batchUpdate
  const dataPayload = SHEET_TABS.map((tab) => ({
    range: `${tab}!A1`,
    majorDimension: 'ROWS',
    values: tabValues[tab],
  }));

  await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        valueInputOption: 'USER_ENTERED',
        data: dataPayload,
      }),
    }
  );

  const totalRows = Object.values(tabValues).reduce((sum, rows) => sum + Math.max(0, rows.length - 1), 0);
  return {
    updatedTabs: [...SHEET_TABS],
    totalRows,
    spreadsheetUrl: `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`,
  };
}

export async function pullDatabaseFromGoogleSheets(
  accessToken: string,
  spreadsheetId: string
): Promise<{
  partialDb: Partial<AmsDatabaseState>;
  siteConfig?: SiteContentConfig;
  restoredTabs: string[];
}> {
  const metaUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=sheets.properties`;
  const meta = (await googleFetch(metaUrl, accessToken)) as {
    sheets?: Array<{ properties?: { title?: string } }>;
  };
  const availableTabs = new Set(
    (meta.sheets ?? [])
      .map((s) => s.properties?.title)
      .filter((t): t is string => Boolean(t))
  );

  const targetRanges = SHEET_TABS.filter((t) => availableTabs.has(t)).map((t) => `${t}!A1:Z2000`);
  if (targetRanges.length === 0) {
    throw new Error('Spreadsheet tidak memiliki tab database Insan Al Mukaromah.');
  }

  const queryParams = targetRanges.map((r) => `ranges=${encodeURIComponent(r)}`).join('&');
  const batchRes = (await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchGet?${queryParams}`,
    accessToken
  )) as {
    valueRanges?: Array<{ range?: string; values?: string[][] }>;
  };

  const tabRows: Record<string, string[][]> = {};
  for (const vr of batchRes.valueRanges ?? []) {
    const tabName = (vr.range ?? '').split('!')[0].replace(/^'|'$/g, '');
    tabRows[tabName] = vr.values ?? [];
  }

  const partialDb: Partial<AmsDatabaseState> = {};
  const restoredTabs: string[] = [];

  const rowsOf = (name: string) => (tabRows[name] && tabRows[name].length > 1 ? tabRows[name].slice(1) : []);

  if (rowsOf('Santri').length) {
    partialDb.students = rowsOf('Santri').map((r): Student => ({
      id: r[0] || `s-${Date.now()}`,
      nis: r[1] || '',
      nisn: r[2] || '',
      name: r[3] || '',
      gender: r[4] === 'P' ? 'P' : 'L',
      birthPlace: r[5] || 'Bandung',
      birthDate: r[6] || '2015-01-01',
      religion: 'Islam',
      address: r[7] || '',
      parentName: r[8] || '',
      parentPhone: r[9] || '',
      entryYear: Number(r[10]) || 2025,
      status: (r[11] as Student['status']) || 'Aktif',
      classId: r[12] || 'c-1',
      tahfidzProgramId: r[13] || 'tp-1',
    }));
    restoredTabs.push('Santri');
  }

  if (rowsOf('Guru').length) {
    partialDb.teachers = rowsOf('Guru').map((r): Teacher => ({
      id: r[0] || `t-${Date.now()}`,
      nip: r[1] || '',
      fullName: r[2] || '',
      gender: r[3] === 'P' ? 'P' : 'L',
      birthPlaceDate: 'Bandung',
      religion: 'Islam',
      position: r[4] || 'Guru',
      employmentStatus: (r[5] as Teacher['employmentStatus']) || 'Tetap',
      email: r[6] || '',
      phone: r[7] || '',
      address: r[8] || '',
      homeroomClassId: r[9] || null,
      joinedDate: r[10] || '2025-01-01',
      subjectIds: [],
    }));
    restoredTabs.push('Guru');
  }

  if (rowsOf('Kelas').length) {
    partialDb.classes = rowsOf('Kelas').map((r): Classroom => ({
      id: r[0],
      name: r[1],
      level: r[2],
      homeroomTeacherId: r[3],
      academicYear: r[4],
      capacity: Number(r[5]) || 20,
    }));
    restoredTabs.push('Kelas');
  }

  if (rowsOf('Mapel').length) {
    partialDb.subjects = rowsOf('Mapel').map((r): Subject => ({
      id: r[0],
      code: r[1],
      name: r[2],
      teacherId: r[3],
      weeklyHours: Number(r[4]) || 2,
      kkm: Number(r[5]) || 75,
    }));
    restoredTabs.push('Mapel');
  }

  if (rowsOf('Jadwal').length) {
    partialDb.schedules = rowsOf('Jadwal').map((r): ScheduleItem => ({
      id: r[0],
      day: (r[1] as ScheduleItem['day']) || 'Senin',
      timeSlot: r[2] || '',
      subjectId: r[3] || '',
      teacherId: r[4] || '',
      classId: r[5] || '',
      room: r[6] || '',
    }));
    restoredTabs.push('Jadwal');
  }

  if (rowsOf('Absensi').length) {
    partialDb.attendance = rowsOf('Absensi').map((r): AttendanceRecord => ({
      id: r[0],
      date: r[1],
      classId: r[2],
      subjectId: r[3],
      studentId: r[4],
      status: (r[5] as AttendanceRecord['status']) || 'Hadir',
      note: r[6] || undefined,
    }));
    restoredTabs.push('Absensi');
  }

  if (rowsOf('Nilai').length) {
    partialDb.grades = rowsOf('Nilai').map((r): GradeRecord => ({
      id: r[0],
      studentId: r[1],
      subjectId: r[2],
      semester: r[3] === 'Genap' ? 'Genap' : 'Ganjil',
      academicYear: r[4] || '2026/2027',
      dailyScore: Number(r[5]) || 0,
      taskScore: Number(r[6]) || 0,
      utsScore: Number(r[7]) || 0,
      uasScore: Number(r[8]) || 0,
      practiceScore: Number(r[9]) || 0,
      projectScore: Number(r[10]) || 0,
      attitude: (r[11] as GradeRecord['attitude']) || 'Baik',
      validatedByHomeroom: r[12] === 'Ya' || r[12] === 'TRUE',
      teacherNote: r[13] || '',
    }));
    restoredTabs.push('Nilai');
  }

  if (rowsOf('Hanca').length) {
    partialDb.hancaRecords = rowsOf('Hanca').map((r): HancaRecord => ({
      id: r[0],
      studentId: r[1],
      classId: r[2],
      programType: r[3] === "Al-Qur'an" ? "Al-Qur'an" : "Iqra'",
      date: r[4],
      iqraVolume: r[5] ? Number(r[5]) : undefined,
      surah: r[6] || undefined,
      juz: r[7] ? Number(r[7]) : undefined,
      page: Number(r[8]) || 1,
      verseStart: r[9] ? Number(r[9]) : undefined,
      verseEnd: r[10] ? Number(r[10]) : undefined,
      examinerName: r[11] || '',
      evaluation: (r[12] as HancaRecord['evaluation']) || 'Lancar',
      note: r[13] || '',
    }));
    restoredTabs.push('Hanca');
  }

  const parseTahfidzRow = (r: string[], forcedType?: TahfidzRecord['depositType']): TahfidzRecord => ({
    id: r[0],
    studentId: r[1],
    programId: r[2],
    date: r[3],
    juz: Number(r[4]) || 30,
    surah: r[5] || '',
    verseStart: Number(r[6]) || 1,
    verseEnd: Number(r[7]) || 1,
    totalVerses: Number(r[8]) || 1,
    depositType: forcedType || (r[9] === "Muroja'ah" ? "Muroja'ah" : 'Hafalan Baru'),
    examinerName: r[10] || '',
    evaluation: (r[11] as TahfidzRecord['evaluation']) || 'Lancar',
    fluencyScore: Number(r[12]) || 85,
    makhrajScore: Number(r[13]) || 85,
    tajwidScore: Number(r[14]) || 85,
    fasohahScore: Number(r[15]) || 85,
    adabScore: Number(r[16]) || 90,
    note: r[17] || '',
  });

  const combinedTahfidz: TahfidzRecord[] = [];
  if (rowsOf('Tahfidz').length) {
    combinedTahfidz.push(...rowsOf('Tahfidz').map((r) => parseTahfidzRow(r, 'Hafalan Baru')));
    restoredTabs.push('Tahfidz');
  }
  if (rowsOf('Murojaah').length) {
    combinedTahfidz.push(...rowsOf('Murojaah').map((r) => parseTahfidzRow(r, "Muroja'ah")));
    restoredTabs.push('Murojaah');
  }
  if (combinedTahfidz.length) {
    partialDb.tahfidzRecords = combinedTahfidz;
  }

  if (rowsOf('Pendaftaran').length) {
    partialDb.leads = rowsOf('Pendaftaran').map((r): RegistrationLead => ({
      id: r[0],
      submittedAt: r[1] || '',
      guardianName: r[2] || '',
      guardianPhone: r[3] || '',
      address: r[4] || '',
      email: r[5] || '',
      studentName: r[6] || '',
      studentAge: r[7] || '',
      status: (r[8] as RegistrationLead['status']) || 'Baru',
    }));
    restoredTabs.push('Pendaftaran');
  }

  let restoredSiteConfig: SiteContentConfig | undefined;
  const configRows = rowsOf('Konfigurasi_Situs');
  const jsonRow = configRows.find((r) => r[0] === 'siteConfigJson');
  if (jsonRow?.[1]) {
    try {
      restoredSiteConfig = JSON.parse(jsonRow[1]) as SiteContentConfig;
      restoredTabs.push('Konfigurasi_Situs');
    } catch {
      // ignore malformed json
    }
  }

  return {
    partialDb,
    siteConfig: restoredSiteConfig,
    restoredTabs,
  };
}
