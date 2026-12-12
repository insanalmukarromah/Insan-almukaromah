import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  CheckCircle2,
  CloudUpload,
  DownloadCloud,
  ExternalLink,
  FolderOpen,
  AlertTriangle,
  Loader2,
  LogOut,
  FileSpreadsheet,
} from 'lucide-react';
import type { SiteContentConfig } from '../../shared/appConfig.ts';
import type { AmsDatabaseState } from '../../shared/amsTypes.ts';
import {
  DATABASE_SPREADSHEET_TITLE,
  TARGET_DRIVE_FOLDER_ID,
  TARGET_DRIVE_FOLDER_URL,
  findOrCreateDatabaseSpreadsheet,
  getInMemoryAccessToken,
  pullDatabaseFromGoogleSheets,
  signInGoogleWorkspace,
  signOutGoogleWorkspace,
  subscribeWorkspaceAuth,
  syncDatabaseToGoogleSheets,
} from '../services/googleWorkspaceSync.ts';

interface GoogleWorkspacePanelProps {
  db: AmsDatabaseState;
  siteConfig: SiteContentConfig;
  onApplyRestoredData: (
    partialDb: Partial<AmsDatabaseState>,
    restoredSiteConfig?: SiteContentConfig
  ) => void;
}

export const GoogleWorkspacePanel: React.FC<GoogleWorkspacePanelProps> = ({
  db,
  siteConfig,
  onApplyRestoredData,
}) => {
  const [workspaceUser, setWorkspaceUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(() => getInMemoryAccessToken());
  const [isBusy, setIsBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [spreadsheetUrl, setSpreadsheetUrl] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<'push' | 'pull' | null>(null);

  useEffect(() => {
    const unsub = subscribeWorkspaceAuth((user) => {
      setWorkspaceUser(user);
      if (!user) {
        setAccessToken(null);
      } else {
        setAccessToken(getInMemoryAccessToken());
      }
    });
    return unsub;
  }, []);

  const handleGoogleSignIn = async () => {
    setErrorMessage(null);
    setStatusMessage(null);
    setIsBusy(true);
    try {
      const { user, accessToken: token } = await signInGoogleWorkspace();
      setWorkspaceUser(user);
      setAccessToken(token);
      setStatusMessage(
        `Terhubung ke Google Drive & Sheets sebagai ${user.email || user.displayName || 'Pengguna Google'}.`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Gagal masuk dengan Google Workspace.'
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleGoogleSignOut = async () => {
    setIsBusy(true);
    setErrorMessage(null);
    try {
      await signOutGoogleWorkspace();
      setWorkspaceUser(null);
      setAccessToken(null);
      setStatusMessage('Sesi Google Drive & Sheets telah diputus.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Gagal keluar dari sesi Google.');
    } finally {
      setIsBusy(false);
    }
  };

  const ensureToken = async (): Promise<string> => {
    if (accessToken) return accessToken;
    const { user, accessToken: freshToken } = await signInGoogleWorkspace();
    setWorkspaceUser(user);
    setAccessToken(freshToken);
    return freshToken;
  };

  const executeConfirmedAction = async () => {
    const action = pendingAction;
    if (!action) return;
    setPendingAction(null);
    setIsBusy(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const token = await ensureToken();
      const sheetInfo = await findOrCreateDatabaseSpreadsheet(token);
      setSpreadsheetUrl(sheetInfo.url);

      if (action === 'push') {
        const res = await syncDatabaseToGoogleSheets(token, sheetInfo.id, db, siteConfig);
        setStatusMessage(
          `Sinkronisasi berhasil: ${res.totalRows} baris data ditulis ke ${res.updatedTabs.length} tab spreadsheet "${sheetInfo.name}".`
        );
      } else {
        const pulled = await pullDatabaseFromGoogleSheets(token, sheetInfo.id);
        onApplyRestoredData(pulled.partialDb, pulled.siteConfig);
        setStatusMessage(
          `Berhasil memuat data dari ${pulled.restoredTabs.length} tab spreadsheet "${sheetInfo.name}" ke aplikasi.`
        );
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Operasi Google Drive / Sheets gagal. Pastikan Anda memiliki akses edit ke folder tujuan.'
      );
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Target Folder Summary */}
      <div className="p-4 sm:p-5 bg-[#F8FAFC] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#2D3B55] rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-10 h-10 rounded-lg bg-[#1B263B] text-[#D4AF37] flex items-center justify-center shrink-0">
            <FolderOpen className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-widest text-[#B59024] dark:text-[#D4AF37]">
              Target Penyimpanan Google Drive
            </p>
            <p className="text-sm font-semibold text-[#1B263B] dark:text-white mt-0.5 truncate">
              Spreadsheet: {DATABASE_SPREADSHEET_TITLE}
            </p>
            <p className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate mt-0.5">
              Folder ID: {TARGET_DRIVE_FOLDER_ID}
            </p>
          </div>
        </div>
        <a
          href={TARGET_DRIVE_FOLDER_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-1.5 px-3.5 min-h-[40px] text-xs font-semibold border border-slate-300 dark:border-[#2D3B55] bg-white dark:bg-[#1B263B] text-[#1B263B] dark:text-white rounded-lg hover:border-[#D4AF37] whitespace-nowrap shrink-0"
        >
          <span>Buka Folder Drive</span>
          <ExternalLink className="w-3.5 h-3.5 text-[#D4AF37]" />
        </a>
      </div>

      {/* Google Auth Status + Official Sign In with Google Button */}
      <div className="p-4 sm:p-5 bg-white dark:bg-[#1B263B] border border-[#E2E8F0] dark:border-[#2D3B55] rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {workspaceUser && accessToken ? (
          <div className="flex items-center gap-3 min-w-0">
            {workspaceUser.photoURL ? (
              <img
                src={workspaceUser.photoURL}
                alt={workspaceUser.displayName || 'Akun Google'}
                referrerPolicy="no-referrer"
                className="w-10 h-10 rounded-full object-cover border-2 border-[#D4AF37] shrink-0"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-[#1B263B] text-[#D4AF37] flex items-center justify-center text-sm font-bold border-2 border-[#D4AF37] shrink-0">
                {(workspaceUser.displayName || workspaceUser.email || 'G')[0]?.toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#1B263B] dark:text-white truncate">
                {workspaceUser.displayName || 'Akun Google Terhubung'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-300 truncate">
                {workspaceUser.email}
              </p>
            </div>
          </div>
        ) : (
          <div>
            <p className="text-sm font-bold text-[#1B263B] dark:text-white">
              Hubungkan Akun Google Drive & Sheets
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-300 mt-0.5">
              Autentikasi diperlukan untuk membaca dan menulis database ke Google Spreadsheet Anda.
            </p>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {workspaceUser && accessToken ? (
            <button
              type="button"
              onClick={() => void handleGoogleSignOut()}
              disabled={isBusy}
              className="inline-flex items-center gap-1.5 px-3.5 min-h-[42px] text-xs font-semibold border border-slate-300 dark:border-[#2D3B55] text-[#1B263B] dark:text-slate-200 rounded-lg hover:border-red-500 hover:text-red-600 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Putuskan Sesi Google</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void handleGoogleSignIn()}
              disabled={isBusy}
              className="inline-flex items-center gap-3 px-4 min-h-[42px] bg-white border border-[#747775] rounded-[4px] text-[#1F1F1F] text-sm font-medium hover:bg-[#f8f9fa] transition-colors shadow-xs cursor-pointer"
              style={{ fontFamily: 'Roboto, Arial, sans-serif' }}
            >
              <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
                <path
                  fill="#EA4335"
                  d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                />
                <path
                  fill="#4285F4"
                  d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                />
                <path
                  fill="#FBBC05"
                  d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                />
                <path
                  fill="#34A853"
                  d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                />
              </svg>
              <span>Sign in with Google</span>
            </button>
          )}
        </div>
      </div>

      {/* Sync Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          type="button"
          disabled={isBusy}
          onClick={() => setPendingAction('push')}
          className="flex items-center justify-center gap-2.5 px-4 py-3.5 min-h-[48px] text-xs font-bold uppercase tracking-wider bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A] rounded-xl hover:bg-[#0F172A] dark:hover:bg-white transition-colors cursor-pointer disabled:opacity-60"
        >
          {isBusy ? (
            <Loader2 className="w-4 h-4 animate-spin shrink-0" />
          ) : (
            <CloudUpload className="w-4 h-4 shrink-0" />
          )}
          <span>Simpan Semua Database ke Google Sheets</span>
        </button>

        <button
          type="button"
          disabled={isBusy}
          onClick={() => setPendingAction('pull')}
          className="flex items-center justify-center gap-2.5 px-4 py-3.5 min-h-[48px] text-xs font-bold uppercase tracking-wider bg-white dark:bg-[#0F172A] border border-slate-300 dark:border-[#2D3B55] text-[#1B263B] dark:text-white rounded-xl hover:border-[#D4AF37] transition-colors cursor-pointer disabled:opacity-60"
        >
          <DownloadCloud className="w-4 h-4 text-[#D4AF37] shrink-0" />
          <span>Muat Database dari Google Sheets</span>
        </button>
      </div>

      {/* Feedback Messages */}
      {statusMessage && (
        <div className="p-4 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs text-emerald-800 dark:text-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{statusMessage}</span>
          </div>
          {spreadsheetUrl && (
            <a
              href={spreadsheetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold bg-emerald-700 text-white rounded-lg hover:bg-emerald-800 shrink-0"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Buka Spreadsheet</span>
            </a>
          )}
        </div>
      )}

      {errorMessage && (
        <div className="p-4 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-xl text-xs text-red-800 dark:text-red-200 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Explicit Confirmation Modal before modifying or loading user Google Drive/Sheets data */}
      {pendingAction && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[#0F172A]/80 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white dark:bg-[#1B263B] border border-[#E2E8F0] dark:border-[#2D3B55] rounded-xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-base font-bold text-[#1B263B] dark:text-white">
                  {pendingAction === 'push'
                    ? 'Konfirmasi Sinkronisasi ke Google Sheets'
                    : 'Konfirmasi Muat Data dari Google Sheets'}
                </h3>
                <p className="text-xs text-[#475569] dark:text-slate-300 mt-1.5 leading-relaxed">
                  {pendingAction === 'push'
                    ? `Tindakan ini akan membuat atau memperbarui spreadsheet "${DATABASE_SPREADSHEET_TITLE}" di folder Google Drive (${TARGET_DRIVE_FOLDER_ID}) dengan 14 tab (Santri, Guru, Kelas, Mapel, Jadwal, Absensi, Nilai, Hanca, Tahfidz, Murojaah, Blog, Pendaftaran, Konfigurasi_Situs, Audit_Log).`
                    : `Tindakan ini akan membaca tab data dari spreadsheet "${DATABASE_SPREADSHEET_TITLE}" di folder Google Drive (${TARGET_DRIVE_FOLDER_ID}) dan menimpa tampilan data saat ini di aplikasi.`}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                className="min-h-[40px] px-4 text-xs font-semibold border border-slate-300 dark:border-[#2D3B55] text-[#1B263B] dark:text-slate-200 rounded-lg cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => void executeConfirmedAction()}
                className="min-h-[40px] px-4 text-xs font-bold bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A] rounded-lg cursor-pointer"
              >
                {pendingAction === 'push' ? 'Ya, Sinkronkan Sekarang' : 'Ya, Muat Data'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
