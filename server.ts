import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import { APP_CONFIG, type SiteContentConfig } from './shared/appConfig.ts';
import { INITIAL_AMS_STATE } from './shared/amsSeedData.ts';
import {
  normalizeLegacyRole,
  type AmsDatabaseState,
  type RegistrationLead,
} from './shared/amsTypes.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const DATA_DIR = path.join(__dirname, 'data');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const DATA_FILE = path.join(DATA_DIR, 'ams-store.json');
const SITE_CONFIG_FILE = path.join(DATA_DIR, 'site-config.json');
const ADMIN_AUTH_FILE = path.join(DATA_DIR, 'admin-auth.json');

interface AdminAuthRecord {
  salt: string;
  hash: string;
}

const adminSessions = new Map<string, number>();
const SESSION_TTL_MS = 1000 * 60 * 60 * 6; // 6 hours

function hashPasscode(passcode: string, saltHex?: string): AdminAuthRecord {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(passcode, salt, 64).toString('hex');
  return { salt, hash };
}

function verifyHash(passcode: string, record: AdminAuthRecord): boolean {
  const computed = crypto.scryptSync(passcode, record.salt, 64);
  const stored = Buffer.from(record.hash, 'hex');
  if (computed.length !== stored.length) return false;
  return crypto.timingSafeEqual(computed, stored);
}

function loadAdminAuth(): AdminAuthRecord | null {
  try {
    if (fs.existsSync(ADMIN_AUTH_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(ADMIN_AUTH_FILE, 'utf-8')) as AdminAuthRecord;
      if (parsed?.salt && parsed?.hash) return parsed;
    }
  } catch {
    // ignore read error
  }
  return null;
}

function saveAdminAuth(record: AdminAuthRecord): void {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(ADMIN_AUTH_FILE, JSON.stringify(record, null, 2), 'utf-8');
}

function isAdminConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSCODE?.trim()) || Boolean(loadAdminAuth());
}

function verifyAdminPasscode(passcode: string): boolean {
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  if (envPass) {
    const a = Buffer.from(passcode);
    const b = Buffer.from(envPass);
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }
  const stored = loadAdminAuth();
  if (!stored) return false;
  return verifyHash(passcode, stored);
}

function issueAdminSessionToken(): string {
  const token = crypto.randomBytes(32).toString('hex');
  adminSessions.set(token, Date.now() + SESSION_TTL_MS);
  return token;
}

function isValidAdminBearer(req: express.Request): boolean {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return false;
  const token = authHeader.slice(7).trim();
  const expiresAt = adminSessions.get(token);
  if (!expiresAt) return false;
  if (Date.now() > expiresAt) {
    adminSessions.delete(token);
    return false;
  }
  return true;
}

function normalizeAmsState(raw: Partial<AmsDatabaseState>): AmsDatabaseState {
  const base = structuredClone(INITIAL_AMS_STATE);
  return {
    ...base,
    ...raw,
    teachers: Array.isArray(raw.teachers) ? raw.teachers : base.teachers,
    students: Array.isArray(raw.students) ? raw.students : base.students,
    classes: Array.isArray(raw.classes) ? raw.classes : base.classes,
    subjects: Array.isArray(raw.subjects) ? raw.subjects : base.subjects,
    schedules: Array.isArray(raw.schedules) ? raw.schedules : base.schedules,
    attendance: Array.isArray(raw.attendance) ? raw.attendance : base.attendance,
    grades: Array.isArray(raw.grades) ? raw.grades : base.grades,
    hancaRecords: Array.isArray(raw.hancaRecords) ? raw.hancaRecords : base.hancaRecords,
    tahfidzPrograms: Array.isArray(raw.tahfidzPrograms)
      ? raw.tahfidzPrograms
      : base.tahfidzPrograms,
    tahfidzRecords: Array.isArray(raw.tahfidzRecords) ? raw.tahfidzRecords : base.tahfidzRecords,
    announcements: Array.isArray(raw.announcements) ? raw.announcements : base.announcements,
    auditLogs: Array.isArray(raw.auditLogs)
      ? raw.auditLogs.map((l) => ({
          ...l,
          actorRole: normalizeLegacyRole(String(l.actorRole)),
        }))
      : base.auditLogs,
    blogs: Array.isArray(raw.blogs) ? raw.blogs : base.blogs,
    leads: Array.isArray(raw.leads) ? raw.leads : base.leads,
  };
}

function loadAmsState(): AmsDatabaseState {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<AmsDatabaseState>;
      if (parsed && Array.isArray(parsed.students)) {
        return normalizeAmsState(parsed);
      }
    }
  } catch (err) {
    console.warn('Unable to read ams-store.json, using initial seed data:', err);
  }
  return structuredClone(INITIAL_AMS_STATE);
}

function saveAmsState(nextState: AmsDatabaseState): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(nextState, null, 2), 'utf-8');
  } catch (err) {
    console.warn('Unable to persist ams-store.json to disk (continuing in memory):', err);
  }
}

function loadSiteConfig(): SiteContentConfig {
  const base = structuredClone(APP_CONFIG);
  try {
    if (fs.existsSync(SITE_CONFIG_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(SITE_CONFIG_FILE, 'utf-8')) as Partial<SiteContentConfig>;
      return {
        ...base,
        ...parsed,
        contact: { ...base.contact, ...(parsed.contact || {}) },
        about: { ...base.about, ...(parsed.about || {}) },
        themeColor: { ...base.themeColor, ...(parsed.themeColor || {}) },
        madrasah: Array.isArray(parsed.madrasah) ? parsed.madrasah : base.madrasah,
        gallery: Array.isArray(parsed.gallery) ? parsed.gallery : base.gallery,
        testimonials: Array.isArray(parsed.testimonials) ? parsed.testimonials : base.testimonials,
        faq: Array.isArray(parsed.faq) ? parsed.faq : base.faq,
        blogs: Array.isArray(parsed.blogs) ? parsed.blogs : base.blogs,
        methodologySteps: Array.isArray(parsed.methodologySteps)
          ? parsed.methodologySteps
          : base.methodologySteps,
        amsCapabilities: Array.isArray(parsed.amsCapabilities)
          ? parsed.amsCapabilities
          : base.amsCapabilities,
      };
    }
  } catch (err) {
    console.warn('Unable to read site-config.json, using default config:', err);
  }
  return base;
}

function saveSiteConfig(nextConfig: SiteContentConfig): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(SITE_CONFIG_FILE, JSON.stringify(nextConfig, null, 2), 'utf-8');
  } catch (err) {
    console.warn('Unable to persist site-config.json:', err);
  }
}

let amsState: AmsDatabaseState = loadAmsState();
let siteConfig: SiteContentConfig = loadSiteConfig();

function buildConsultantSystemInstruction(): string {
  const programsSummary = siteConfig.madrasah
    .map(
      (p) =>
        `- [${p.code}] ${p.title} (${p.level}, Jadwal: ${p.schedule}): ${p.summary} Target capaian: ${p.targetOutcome}`
    )
    .join('\n');

  const faqSummary = siteConfig.faq
    .map((f) => `Q: ${f.question}\nA: ${f.answer}`)
    .join('\n');

  return `Anda adalah Konsultan Pendidikan Senior resmi dari ${siteConfig.brandName} (${siteConfig.businessType}).
Tagline lembaga: "${siteConfig.tagline}".
Alamat: ${siteConfig.contact.address}.
Kontak resmi: WhatsApp ${siteConfig.contact.whatsappDisplay}, Email ${siteConfig.contact.email}, Instagram @${siteConfig.contact.instagram}.

Tentang Lembaga:
${siteConfig.description}

Program Pendidikan Utama:
${programsSummary}

Sistem Akademik Digital (Academic Management System / AMS):
- Modul Hanca Bacaan Al-Qur'an / Iqra' (pencatatan Jilid Iqra' 1-6, Surah, Juz, Halaman, Ayat dengan status Lancar, Belum Lancar, atau Diulangi).
- Modul Tahfidz Al-Qur'an & Muroja'ah (Tahfidz Dasar Juz 30 hingga Full 30 Juz, setoran Hafalan Baru & Muroja'ah terpisah, penilaian 5 aspek: Kelancaran 40%, Makhraj 20%, Tajwid 20%, Kefasihan 10%, Adab & Sikap 10%).
- Modul Absensi, Buku Nilai otomatis (30% Harian, 20% Tugas, 20% UTS, 30% UAS), serta Rapor Digital yang dapat diekspor ke PDF dan Excel.

Informasi Tanya Jawab (FAQ):
${faqSummary}

Tugas dan Gaya Komunikasi Anda:
1. Bersikap ramah, santun, berwibawa, persuasif, dan informatif layaknya konsultan pendidikan Islam profesional.
2. Jawab dalam Bahasa Indonesia yang rapi, jelas, dan ringkas (maksimal 3-4 paragraf atau poin terstruktur) agar mudah dibaca orang tua maupun calon santri.
3. Berikan rekomendasi program yang paling relevan berdasarkan usia, kemampuan membaca Al-Qur'an saat ini, dan tujuan belajar yang disampaikan penanya.
4. Jangan pernah mengarang biaya nominal spesifik jika tidak tercantum; arahkan penanya ke konsultasi pendaftaran/observasi melalui formulir Hubungi Kami atau WhatsApp resmi ${siteConfig.contact.whatsappDisplay}.`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  app.use('/uploads', express.static(UPLOADS_DIR));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', brand: siteConfig.brandName });
  });

  // Public site configuration endpoints
  app.get('/api/config', (_req, res) => {
    res.json(siteConfig);
  });

  app.get('/api/site-config', (_req, res) => {
    res.json(siteConfig);
  });

  // Protected Admin Panel Auth routes
  app.get('/api/admin/status', (_req, res) => {
    res.json({ configured: isAdminConfigured() });
  });

  app.post('/api/admin/claim', (req, res) => {
    if (isAdminConfigured()) {
      res.status(409).json({ error: 'Sandi admin sudah dikonfigurasi. Silakan masuk.' });
      return;
    }
    const { passcode } = req.body as { passcode?: string };
    if (!passcode || typeof passcode !== 'string' || passcode.trim().length < 4) {
      res.status(400).json({ error: 'Sandi admin minimal 4 karakter.' });
      return;
    }
    const record = hashPasscode(passcode.trim());
    saveAdminAuth(record);
    const token = issueAdminSessionToken();
    res.json({ ok: true, token });
  });

  app.post('/api/admin/login', (req, res) => {
    if (!isAdminConfigured()) {
      res.status(400).json({ error: 'Sandi admin belum diatur. Lakukan pengaturan awal terlebih dahulu.' });
      return;
    }
    const { passcode } = req.body as { passcode?: string };
    if (!passcode || typeof passcode !== 'string') {
      res.status(400).json({ error: 'Masukkan sandi admin.' });
      return;
    }
    if (!verifyAdminPasscode(passcode.trim())) {
      res.status(401).json({ error: 'Sandi admin tidak sesuai.' });
      return;
    }
    const token = issueAdminSessionToken();
    res.json({ ok: true, token });
  });

  app.post('/api/admin/logout', (req, res) => {
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith('Bearer ')) {
      adminSessions.delete(authHeader.slice(7).trim());
    }
    res.json({ ok: true });
  });

  app.put('/api/site-config', (req, res) => {
    if (!isValidAdminBearer(req)) {
      res.status(401).json({ error: 'Sesi admin tidak valid atau kedaluwarsa. Silakan masuk ulang.' });
      return;
    }
    const incoming = req.body as SiteContentConfig;
    if (!incoming || typeof incoming.brandName !== 'string' || !Array.isArray(incoming.madrasah)) {
      res.status(400).json({ error: 'Format konfigurasi situs tidak valid.' });
      return;
    }
    siteConfig = incoming;
    saveSiteConfig(siteConfig);
    if (Array.isArray(incoming.blogs)) {
      amsState = { ...amsState, blogs: incoming.blogs };
      saveAmsState(amsState);
    }
    res.json({ ok: true, siteConfig });
  });

  app.post('/api/site-config/reset', (req, res) => {
    if (!isValidAdminBearer(req)) {
      res.status(401).json({ error: 'Sesi admin tidak valid.' });
      return;
    }
    siteConfig = structuredClone(APP_CONFIG);
    saveSiteConfig(siteConfig);
    res.json({ ok: true, siteConfig });
  });

  // Protected Admin JPG / PNG Image Upload Endpoint
  app.post('/api/admin/upload', (req, res) => {
    if (!isValidAdminBearer(req)) {
      res.status(401).json({ error: 'Sesi admin tidak valid. Silakan masuk ulang.' });
      return;
    }
    const { filename, dataUrl } = req.body as { filename?: string; dataUrl?: string };
    if (!dataUrl || typeof dataUrl !== 'string') {
      res.status(400).json({ error: 'Data gambar tidak ditemukan.' });
      return;
    }

    const match = dataUrl.match(/^data:(image\/jpeg|image\/jpg|image\/png);base64,([A-Za-z0-9+/=]+)$/);
    if (!match) {
      res.status(400).json({ error: 'Format gambar harus JPG (.jpg/.jpeg) atau PNG (.png).' });
      return;
    }

    const mime = match[1];
    const ext = mime === 'image/png' ? 'png' : 'jpg';
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length === 0 || buffer.length > 8 * 1024 * 1024) {
      res.status(400).json({ error: 'Ukuran gambar setelah optimasi maksimal 8 MB.' });
      return;
    }

    const rawStem = typeof filename === 'string' ? path.parse(filename).name : 'gambar';
    const safeStem =
      rawStem
        .toLowerCase()
        .replace(/[^a-z0-9-_]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 40) || 'gambar';

    const uniqueSuffix = `${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
    const storedName = `${safeStem}-${uniqueSuffix}.${ext}`;
    if (!fs.existsSync(UPLOADS_DIR)) {
      fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    }
    fs.writeFileSync(path.join(UPLOADS_DIR, storedName), buffer);

    res.status(201).json({ ok: true, url: `/uploads/${storedName}` });
  });

  // Public Lead Submission Endpoint (6-field Hubungi Kami Form)
  app.post('/api/leads', (req, res) => {
    const body = req.body as Partial<RegistrationLead>;
    const guardianName = String(body.guardianName ?? '').trim();
    const guardianPhone = String(body.guardianPhone ?? '').trim();
    const address = String(body.address ?? '').trim();
    const email = String(body.email ?? '').trim();
    const studentName = String(body.studentName ?? '').trim();
    const studentAge = String(body.studentAge ?? '').trim();

    if (
      guardianName.length < 2 ||
      guardianPhone.length < 5 ||
      address.length < 4 ||
      !email.includes('@') ||
      studentName.length < 2 ||
      studentAge.length < 1
    ) {
      res.status(400).json({ error: 'Mohon lengkapi seluruh 6 kolom pendaftaran dengan benar.' });
      return;
    }

    const now = new Date();
    const submittedAt = `${now.toISOString().slice(0, 10)} ${now.toTimeString().slice(0, 5)}`;
    const newLead: RegistrationLead = {
      id: `lead-${Date.now()}`,
      submittedAt,
      guardianName,
      guardianPhone,
      address,
      email,
      studentName,
      studentAge,
      status: 'Baru',
    };

    amsState = {
      ...amsState,
      leads: [newLead, ...(amsState.leads ?? [])],
    };
    saveAmsState(amsState);
    res.status(201).json({ ok: true, lead: newLead });
  });

  // Gemini AI Educational Consultant Endpoint
  app.post('/api/recommendation', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({
        error:
          'Layanan Konsultan AI belum memiliki GEMINI_API_KEY di konfigurasi server. Silakan periksa panel Secrets.',
      });
      return;
    }

    const { message, history } = req.body as {
      message?: string;
      history?: Array<{ role: 'user' | 'model'; text: string }>;
    };

    if (!message || typeof message !== 'string' || !message.trim()) {
      res.status(400).json({ error: 'Pesan pertanyaan wajib diisi.' });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const conversationHistory = Array.isArray(history)
        ? history
            .slice(-8)
            .filter(
              (item) =>
                item &&
                (item.role === 'user' || item.role === 'model') &&
                typeof item.text === 'string'
            )
            .map((item) => ({
              role: item.role,
              parts: [{ text: item.text }],
            }))
        : [];

      const contents = [
        ...conversationHistory,
        {
          role: 'user' as const,
          parts: [{ text: message.trim() }],
        },
      ];

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction: buildConsultantSystemInstruction(),
        },
      });

      const replyText = response.text?.trim();
      if (!replyText) {
        res.status(502).json({
          error:
            'Konsultan AI tidak mengembalikan respons teks. Silakan coba kirim ulang pertanyaan Anda.',
        });
        return;
      }

      res.json({
        reply: replyText,
        brandName: siteConfig.brandName,
      });
    } catch (error) {
      const errMsg =
        error instanceof Error ? error.message : 'Terjadi kesalahan saat menghubungi Gemini API.';
      console.error('Gemini /api/recommendation error:', errMsg);
      res.status(500).json({
        error: `Gagal memproses konsultasi AI: ${errMsg}`,
      });
    }
  });

  // Academic Management System (AMS) API Endpoints
  app.get('/api/ams/state', (_req, res) => {
    res.json(amsState);
  });

  app.put('/api/ams/state', (req, res) => {
    const incoming = req.body as AmsDatabaseState;
    if (!incoming || !Array.isArray(incoming.students) || !Array.isArray(incoming.teachers)) {
      res.status(400).json({ error: 'Format data AMS tidak valid.' });
      return;
    }
    amsState = normalizeAmsState(incoming);
    saveAmsState(amsState);
    res.json({ ok: true });
  });

  app.post('/api/ams/reset', (_req, res) => {
    amsState = structuredClone(INITIAL_AMS_STATE);
    saveAmsState(amsState);
    res.json(amsState);
  });

  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`${siteConfig.brandName} server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
