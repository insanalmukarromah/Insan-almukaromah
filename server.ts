import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import { APP_CONFIG } from './shared/appConfig.ts';
import { INITIAL_AMS_STATE } from './shared/amsSeedData.ts';
import type { AmsDatabaseState } from './shared/amsTypes.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Persistent lightweight JSON datastore for AMS state across refreshes
const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'ams-store.json');

function loadAmsState(): AmsDatabaseState {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as AmsDatabaseState;
      if (parsed && Array.isArray(parsed.students) && Array.isArray(parsed.hancaRecords)) {
        return parsed;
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

let amsState: AmsDatabaseState = loadAmsState();

function buildConsultantSystemInstruction(): string {
  const programsSummary = APP_CONFIG.madrasah
    .map(
      (p) =>
        `- [${p.code}] ${p.title} (${p.level}, Jadwal: ${p.schedule}): ${p.summary} Target capaian: ${p.targetOutcome}`
    )
    .join('\n');

  const faqSummary = APP_CONFIG.faq
    .map((f) => `Q: ${f.question}\nA: ${f.answer}`)
    .join('\n');

  return `Anda adalah Konsultan Pendidikan Senior resmi dari ${APP_CONFIG.brandName} (${APP_CONFIG.businessType}).
Tagline lembaga: "${APP_CONFIG.tagline}".
Alamat: ${APP_CONFIG.contact.address}.
Kontak resmi: WhatsApp ${APP_CONFIG.contact.whatsappDisplay}, Email ${APP_CONFIG.contact.email}, Instagram @${APP_CONFIG.contact.instagram}.

Tentang Lembaga:
${APP_CONFIG.description}

Program Pendidikan Utama:
${programsSummary}

Sistem Akademik Digital (Academic Management System / AMS):
- Modul Hanca Bacaan Al-Qur'an / Iqra' (pencatatan Jilid Iqra' 1-6, Surah, Juz, Halaman, Ayat dengan status Lancar, Belum Lancar, atau Diulangi).
- Modul Tahfidz Al-Qur'an (Tahfidz Dasar Juz 30 hingga Full 30 Juz, setoran Hafalan Baru & Muroja'ah, penilaian 5 aspek: Kelancaran 40%, Makhraj 20%, Tajwid 20%, Kefasihan 10%, Adab & Sikap 10%).
- Modul Absensi, Buku Nilai otomatis (30% Harian, 20% Tugas, 20% UTS, 30% UAS), serta Rapor Digital yang dapat diekspor ke PDF dan Excel.

Informasi Tanya Jawab (FAQ):
${faqSummary}

Tugas dan Gaya Komunikasi Anda:
1. Bersikap ramah, santun, berwibawa, persuasif, dan informatif layaknya konsultan pendidikan Islam profesional.
2. Jawab dalam Bahasa Indonesia yang rapi, jelas, dan ringkas (maksimal 3-4 paragraf atau poin terstruktur) agar mudah dibaca orang tua maupun calon santri.
3. Berikan rekomendasi program yang paling relevan berdasarkan usia, kemampuan membaca Al-Qur'an saat ini, dan tujuan belajar yang disampaikan penanya.
4. Jangan pernah mengarang biaya nominal spesifik jika tidak tercantum; arahkan penanya ke konsultasi pendaftaran/observasi melalui WhatsApp resmi ${APP_CONFIG.contact.whatsappDisplay}.`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', brand: APP_CONFIG.brandName });
  });

  // Public whitelabel configuration endpoint
  app.get('/api/config', (_req, res) => {
    res.json(APP_CONFIG);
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
            .filter((item) => item && (item.role === 'user' || item.role === 'model') && typeof item.text === 'string')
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
          error: 'Konsultan AI tidak mengembalikan respons teks. Silakan coba kirim ulang pertanyaan Anda.',
        });
        return;
      }

      res.json({
        reply: replyText,
        brandName: APP_CONFIG.brandName,
      });
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : 'Terjadi kesalahan saat menghubungi Gemini API.';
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
    amsState = incoming;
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
    console.log(`${APP_CONFIG.brandName} server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
