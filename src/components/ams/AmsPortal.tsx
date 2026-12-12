import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Database,
  CalendarCheck,
  BookOpen,
  Award,
  Repeat,
  FileSpreadsheet,
  History,
  ArrowLeft,
  RotateCcw,
  Menu,
  X,
  Sun,
  Moon,
  Cloud,
  Trash2,
} from 'lucide-react';
import type { SiteContentConfig } from '../../../shared/appConfig.ts';
import { DEMO_USERS } from '../../../shared/amsSeedData.ts';
import {
  ROLE_LABELS,
  type ActiveSessionUser,
  type AmsDatabaseState,
} from '../../../shared/amsTypes.ts';
import type { AppTheme } from '../../App.tsx';
import { BrandMark } from '../BrandMark.tsx';
import { SafeImage } from '../SafeImage.tsx';
import { GoogleWorkspacePanel } from '../GoogleWorkspacePanel.tsx';
import { getRolePermissions } from './amsHelpers.tsx';
import { AmsDashboard } from './AmsDashboard.tsx';
import { MasterDataModule } from './MasterDataModule.tsx';
import { AcademicModule } from './AcademicModule.tsx';
import { QuranModules } from './QuranModules.tsx';
import { ReportsRaporModule } from './ReportsRaporModule.tsx';

interface AmsPortalProps {
  db: AmsDatabaseState;
  siteConfig: SiteContentConfig;
  theme: AppTheme;
  onToggleTheme: () => void;
  onUpdateDb: (
    updater: (prev: AmsDatabaseState) => AmsDatabaseState,
    actor: ActiveSessionUser,
    auditAction?: string,
    moduleName?: string
  ) => void;
  onResetDb: () => void;
  onApplyRestoredData: (
    partialDb: Partial<AmsDatabaseState>,
    restoredSiteConfig?: SiteContentConfig
  ) => void;
  onBackToSite: () => void;
}

type AmsTabId =
  | 'dashboard'
  | 'master'
  | 'akademik'
  | 'hanca'
  | 'tahfidz'
  | 'murojaah'
  | 'rapor'
  | 'drive'
  | 'audit';

export const AmsPortal: React.FC<AmsPortalProps> = ({
  db,
  siteConfig,
  theme,
  onToggleTheme,
  onUpdateDb,
  onResetDb,
  onApplyRestoredData,
  onBackToSite,
}) => {
  const [activeTab, setActiveTab] = useState<AmsTabId>('dashboard');
  const [currentUser, setCurrentUser] = useState<ActiveSessionUser>(DEMO_USERS[0]);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const perms = getRolePermissions(currentUser.role);

  const visibleNavItems: Array<{
    id: AmsTabId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    ...(perms.canViewMaster ? [{ id: 'master' as const, label: 'Master Data', icon: Database }] : []),
    { id: 'akademik', label: 'Jadwal, Absensi & Nilai', icon: CalendarCheck },
    { id: 'hanca', label: 'Hanca Bacaan', icon: BookOpen },
    { id: 'tahfidz', label: 'Tahfidz Al-Qur’an', icon: Award },
    { id: 'murojaah', label: "Muroja'ah", icon: Repeat },
    { id: 'rapor', label: 'Laporan & Rapor', icon: FileSpreadsheet },
    ...(perms.canSyncGoogleDrive
      ? [{ id: 'drive' as const, label: 'Google Drive Sync', icon: Cloud }]
      : []),
    ...(currentUser.role !== 'santri'
      ? [{ id: 'audit' as const, label: 'Audit Aktivitas', icon: History }]
      : []),
  ];

  // Ensure if user switches to Santri while on Master Data / Drive / Audit, fallback cleanly to dashboard
  useEffect(() => {
    const allowed = visibleNavItems.some((item) => item.id === activeTab);
    if (!allowed) {
      setActiveTab('dashboard');
    }
  }, [currentUser.role, activeTab]);

  const activeNavLabel =
    visibleNavItems.find((n) => n.id === activeTab)?.label ?? 'Dashboard';

  const handleScopedUpdate = (
    updater: (prev: AmsDatabaseState) => AmsDatabaseState,
    auditAction?: string
  ) => {
    onUpdateDb(updater, currentUser, auditAction, activeNavLabel);
  };

  const ProfileSwitcherCard = () => (
    <div className="px-4 py-4 border-b border-[#2D3B55] space-y-3">
      {/* Circular profile photo beside name and role */}
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-full overflow-hidden border-2 border-[#D4AF37] bg-[#0F172A] shrink-0">
          <SafeImage
            src={currentUser.avatar}
            alt={currentUser.name}
            title={currentUser.name}
            className="w-full h-full object-cover"
          />
        </div>
        <div className="min-w-0">
          <p className="text-xs font-bold text-white truncate">{currentUser.name}</p>
          <p className="text-[11px] font-semibold text-[#D4AF37] truncate">
            {ROLE_LABELS[currentUser.role]}
          </p>
        </div>
      </div>

      <div>
        <label className="block text-[10px] font-semibold uppercase tracking-widest text-slate-400 mb-1">
          Ganti Peran Akses (RBAC)
        </label>
        <select
          value={currentUser.id}
          onChange={(e) => {
            const found = DEMO_USERS.find((u) => u.id === e.target.value);
            if (found) setCurrentUser(found);
          }}
          className="w-full min-h-[38px] px-2.5 py-1.5 text-xs font-medium bg-[#0F172A] text-white border border-[#2D3B55] rounded-lg focus:outline-none focus:border-[#D4AF37]"
        >
          {DEMO_USERS.map((u) => (
            <option key={u.id} value={u.id}>
              {ROLE_LABELS[u.role]} — {u.name}
            </option>
          ))}
        </select>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-[#F8FAFC] dark:bg-[#0F172A] text-[#1B263B] dark:text-[#F8FAFC] flex transition-colors duration-200">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:w-64 lg:flex-col bg-[#1B263B] text-white shrink-0 border-r border-[#2D3B55]">
        <div className="h-16 px-5 flex items-center border-b border-[#2D3B55]">
          <BrandMark
            variant="light"
            size="sm"
            logoPath={siteConfig.logoPath}
            brandName={siteConfig.brandName}
          />
        </div>

        <ProfileSwitcherCard />

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full min-h-[42px] flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#D4AF37] text-[#0F172A] font-semibold'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#2D3B55] space-y-2">
          {currentUser.role === 'admin' && (
            <button
              type="button"
              onClick={onResetDb}
              className="w-full min-h-[40px] flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-300 border border-[#2D3B55] rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Data Awal</span>
            </button>
          )}
          <button
            type="button"
            onClick={onBackToSite}
            className="w-full min-h-[42px] flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold bg-white/10 text-white rounded-lg hover:bg-white/20 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Beranda Lembaga</span>
          </button>
        </div>
      </aside>

      {/* Mobile & Tablet Sidebar Drawer */}
      {mobileSidebarOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#0F172A]/70"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#1B263B] text-white flex flex-col h-full z-10 overflow-y-auto">
            <div className="h-16 px-5 flex items-center justify-between border-b border-[#2D3B55] shrink-0">
              <BrandMark
                variant="light"
                size="sm"
                logoPath={siteConfig.logoPath}
                brandName={siteConfig.brandName}
              />
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(false)}
                aria-label="Tutup menu"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-300 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <ProfileSwitcherCard />

            <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
              {visibleNavItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileSidebarOpen(false);
                    }}
                    className={`w-full min-h-[44px] flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg ${
                      active
                        ? 'bg-[#D4AF37] text-[#0F172A] font-semibold'
                        : 'text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-[#2D3B55] space-y-2 shrink-0">
              {currentUser.role === 'admin' && (
                <button
                  type="button"
                  onClick={() => {
                    onResetDb();
                    setMobileSidebarOpen(false);
                  }}
                  className="w-full min-h-[42px] flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-300 border border-[#2D3B55] rounded-lg"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Data Awal</span>
                </button>
              )}
              <button
                type="button"
                onClick={onBackToSite}
                className="w-full min-h-[44px] flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold bg-white/10 text-white rounded-lg"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Kembali ke Beranda</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Viewport */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Breadcrumb Bar with Circular Profile Photo beside Name & Role */}
        <header className="no-print min-h-[64px] bg-white dark:bg-[#1B263B] border-b border-[#E2E8F0] dark:border-[#2D3B55] px-4 sm:px-6 py-2 flex items-center justify-between gap-3 sticky top-0 z-30">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Buka menu portal"
              className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg border border-[#E2E8F0] dark:border-[#2D3B55] text-[#1B263B] dark:text-white shrink-0"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-xs sm:text-sm min-w-0 truncate">
              <span className="text-slate-500 dark:text-slate-400 shrink-0">Portal Akademik</span>
              <span className="text-slate-400 shrink-0">/</span>
              <span className="font-semibold text-[#1B263B] dark:text-white truncate">
                {activeNavLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            {/* Circular profile photo beside user's name and role */}
            <div className="hidden md:flex items-center gap-2.5 pr-1">
              <div className="w-9 h-9 rounded-full overflow-hidden border-2 border-[#D4AF37] bg-[#0F172A] shrink-0">
                <SafeImage
                  src={currentUser.avatar}
                  alt={currentUser.name}
                  title={currentUser.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="text-left leading-tight">
                <p className="text-xs font-bold text-[#1B263B] dark:text-white max-w-[180px] truncate">
                  {currentUser.name}
                </p>
                <p className="text-[11px] font-semibold text-[#B59024] dark:text-[#D4AF37]">
                  {ROLE_LABELS[currentUser.role]}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Aktifkan Mode Terang' : 'Aktifkan Mode Gelap'}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center border border-[#E2E8F0] dark:border-[#2D3B55] rounded-lg text-[#1B263B] dark:text-[#D4AF37] hover:border-[#D4AF37] transition-colors cursor-pointer shrink-0"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onBackToSite}
              className="inline-flex items-center gap-1.5 px-3 min-h-[40px] text-xs font-semibold border border-[#E2E8F0] dark:border-[#2D3B55] text-[#1B263B] dark:text-white rounded-lg hover:border-[#1B263B] dark:hover:border-[#D4AF37] cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Beranda</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto">
          {activeTab === 'dashboard' && (
            <AmsDashboard
              db={db}
              currentUser={currentUser}
              onNavigateTab={(tab) => setActiveTab(tab as AmsTabId)}
              onUpdateDb={handleScopedUpdate}
            />
          )}

          {activeTab === 'master' && perms.canViewMaster && (
            <MasterDataModule
              db={db}
              currentUser={currentUser}
              onUpdateDb={handleScopedUpdate}
            />
          )}

          {activeTab === 'akademik' && (
            <AcademicModule
              db={db}
              currentUser={currentUser}
              onUpdateDb={handleScopedUpdate}
            />
          )}

          {activeTab === 'hanca' && (
            <QuranModules
              mode="hanca"
              db={db}
              currentUser={currentUser}
              onUpdateDb={handleScopedUpdate}
            />
          )}

          {activeTab === 'tahfidz' && (
            <QuranModules
              mode="tahfidz"
              db={db}
              currentUser={currentUser}
              onUpdateDb={handleScopedUpdate}
            />
          )}

          {activeTab === 'murojaah' && (
            <QuranModules
              mode="murojaah"
              db={db}
              currentUser={currentUser}
              onUpdateDb={handleScopedUpdate}
            />
          )}

          {activeTab === 'rapor' && (
            <ReportsRaporModule initialTab="rapor" db={db} currentUser={currentUser} />
          )}

          {activeTab === 'drive' && perms.canSyncGoogleDrive && (
            <div className="bg-white dark:bg-[#1B263B] border border-[#E2E8F0] dark:border-[#2D3B55] rounded-xl p-5 sm:p-6 space-y-5">
              <div>
                <h1 className="text-xl font-bold text-[#1B263B] dark:text-white">
                  Sinkronisasi Database Google Drive & Google Sheets
                </h1>
                <p className="text-sm text-[#475569] dark:text-slate-300 mt-1">
                  Simpan dan sinkronkan seluruh data akademik, hanca, tahfidz, muroja’ah, blog, dan formulir pendaftaran calon santri ke spreadsheet di folder Google Drive Anda.
                </p>
              </div>
              <GoogleWorkspacePanel
                db={db}
                siteConfig={siteConfig}
                onApplyRestoredData={onApplyRestoredData}
              />
            </div>
          )}

          {activeTab === 'audit' && currentUser.role !== 'santri' && (
            <div className="bg-white dark:bg-[#1B263B] border border-[#E2E8F0] dark:border-[#2D3B55] rounded-xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl font-bold text-[#1B263B] dark:text-white">
                    Audit Trail Aktivitas
                  </h1>
                  <p className="text-sm text-[#475569] dark:text-slate-300 mt-1">
                    Rekam jejak perubahan data akademik, nilai, dan evaluasi santri.
                  </p>
                </div>
                {currentUser.role === 'admin' && db.auditLogs.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateDb(
                        (prev) => ({ ...prev, auditLogs: [] }),
                        currentUser
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 min-h-[38px] text-xs font-semibold text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Bersihkan Log Audit</span>
                  </button>
                )}
              </div>
              <div className="overflow-x-auto border border-[#E2E8F0] dark:border-[#2D3B55] rounded-lg">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-[#0F172A] border-b border-[#E2E8F0] dark:border-[#2D3B55] text-xs text-slate-500 dark:text-slate-300">
                      <th className="py-3 px-4 font-medium">Waktu</th>
                      <th className="py-3 px-4 font-medium">Pengguna</th>
                      <th className="py-3 px-4 font-medium">Modul</th>
                      <th className="py-3 px-4 font-medium">Aktivitas</th>
                      {currentUser.role === 'admin' && (
                        <th className="py-3 px-4 font-medium text-right">Aksi</th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-[#2D3B55]">
                    {db.auditLogs.length === 0 ? (
                      <tr>
                        <td
                          colSpan={currentUser.role === 'admin' ? 5 : 4}
                          className="py-8 text-center text-xs text-slate-500"
                        >
                          Belum ada rekaman aktivitas.
                        </td>
                      </tr>
                    ) : (
                      db.auditLogs.map((log) => (
                        <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-[#0F172A]/40">
                          <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                            {log.timestamp}
                          </td>
                          <td className="py-3 px-4 text-xs">
                            <span className="font-semibold text-[#1B263B] dark:text-white">
                              {log.actorName}
                            </span>
                            <span className="block text-slate-500 dark:text-slate-400">
                              {ROLE_LABELS[log.actorRole] ?? log.actorRole}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-xs font-medium text-[#B59024] dark:text-[#D4AF37]">
                            {log.module}
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-200">
                            {log.action}
                          </td>
                          {currentUser.role === 'admin' && (
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateDb(
                                    (prev) => ({
                                      ...prev,
                                      auditLogs: prev.auditLogs.filter((x) => x.id !== log.id),
                                    }),
                                    currentUser
                                  )
                                }
                                title="Hapus entri log"
                                className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          )}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
