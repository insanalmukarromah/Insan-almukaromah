import React, { useState } from 'react';
import {
  LayoutDashboard,
  Database,
  CalendarCheck,
  BookOpen,
  Award,
  FileSpreadsheet,
  History,
  ArrowLeft,
  RotateCcw,
  Menu,
  X,
  Sun,
  Moon,
} from 'lucide-react';
import { DEMO_USERS } from '../../../shared/amsSeedData.ts';
import type { ActiveSessionUser, AmsDatabaseState } from '../../../shared/amsTypes.ts';
import type { AppTheme } from '../../App.tsx';
import { BrandMark } from '../BrandMark.tsx';
import { AmsDashboard } from './AmsDashboard.tsx';
import { MasterDataModule } from './MasterDataModule.tsx';
import { AcademicModule } from './AcademicModule.tsx';
import { QuranModules } from './QuranModules.tsx';
import { ReportsRaporModule } from './ReportsRaporModule.tsx';

interface AmsPortalProps {
  db: AmsDatabaseState;
  theme: AppTheme;
  onToggleTheme: () => void;
  onUpdateDb: (
    updater: (prev: AmsDatabaseState) => AmsDatabaseState,
    actor: ActiveSessionUser,
    auditAction?: string,
    moduleName?: string
  ) => void;
  onResetDb: () => void;
  onBackToSite: () => void;
}

type AmsTabId = 'dashboard' | 'master' | 'akademik' | 'hanca' | 'tahfidz' | 'rapor' | 'audit';

const NAV_ITEMS: Array<{
  id: AmsTabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'master', label: 'Master Data', icon: Database },
  { id: 'akademik', label: 'Akademik & Nilai', icon: CalendarCheck },
  { id: 'hanca', label: 'Hanca Bacaan', icon: BookOpen },
  { id: 'tahfidz', label: 'Tahfidz Al-Qur’an', icon: Award },
  { id: 'rapor', label: 'Laporan & Rapor', icon: FileSpreadsheet },
  { id: 'audit', label: 'Audit Aktivitas', icon: History },
];

export const AmsPortal: React.FC<AmsPortalProps> = ({
  db,
  theme,
  onToggleTheme,
  onUpdateDb,
  onResetDb,
  onBackToSite,
}) => {
  const [activeTab, setActiveTab] = useState<AmsTabId>('dashboard');
  const [currentUser, setCurrentUser] = useState<ActiveSessionUser>(DEMO_USERS[0]);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const activeNavLabel = NAV_ITEMS.find((n) => n.id === activeTab)?.label ?? 'Dashboard';

  const handleScopedUpdate = (
    updater: (prev: AmsDatabaseState) => AmsDatabaseState,
    auditAction?: string
  ) => {
    onUpdateDb(updater, currentUser, auditAction, activeNavLabel);
  };

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-[#F8FAFC] dark:bg-[#0F172A] text-[#1B263B] dark:text-[#F8FAFC] flex transition-colors duration-200">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:w-64 lg:flex-col bg-[#1B263B] text-white shrink-0 border-r border-[#2D3B55]">
        <div className="h-16 px-5 flex items-center border-b border-[#2D3B55]">
          <BrandMark variant="light" size="sm" />
        </div>

        <div className="px-4 py-4 border-b border-[#2D3B55]">
          <label className="block text-[11px] font-medium text-slate-300 mb-1.5">
            Hak Akses Aktif (RBAC)
          </label>
          <select
            value={currentUser.id}
            onChange={(e) => {
              const found = DEMO_USERS.find((u) => u.id === e.target.value);
              if (found) setCurrentUser(found);
            }}
            className="w-full min-h-[40px] px-2.5 py-2 text-xs font-medium bg-[#0F172A] text-white border border-[#2D3B55] rounded-lg focus:outline-none focus:border-[#D4AF37]"
          >
            {DEMO_USERS.map((u) => (
              <option key={u.id} value={u.id}>
                {u.role.replace('_', ' ').toUpperCase()} — {u.name}
              </option>
            ))}
          </select>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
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

      {/* Mobile & Tablet Sidebar Drawer (Landscape scrollable) */}
      {mobileSidebarOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#0F172A]/70"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#1B263B] text-white flex flex-col h-full z-10 overflow-y-auto">
            <div className="h-16 px-5 flex items-center justify-between border-b border-[#2D3B55] shrink-0">
              <BrandMark variant="light" size="sm" />
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(false)}
                aria-label="Tutup menu"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-300 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="px-4 py-4 border-b border-[#2D3B55] shrink-0">
              <label className="block text-xs text-slate-300 mb-1">Peran Pengguna</label>
              <select
                value={currentUser.id}
                onChange={(e) => {
                  const found = DEMO_USERS.find((u) => u.id === e.target.value);
                  if (found) setCurrentUser(found);
                }}
                className="w-full min-h-[42px] px-2.5 py-2 text-xs bg-[#0F172A] text-white border border-[#2D3B55] rounded-lg"
              >
                {DEMO_USERS.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.role.replace('_', ' ').toUpperCase()} — {u.name}
                  </option>
                ))}
              </select>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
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
        {/* Top Breadcrumb Bar */}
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

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <span className="hidden xl:inline text-xs text-slate-500 dark:text-slate-300">
              {currentUser.name} ·{' '}
              <strong className="text-[#1B263B] dark:text-white">{currentUser.title}</strong>
            </span>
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
            />
          )}

          {activeTab === 'master' && (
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

          {activeTab === 'rapor' && (
            <ReportsRaporModule initialTab="rapor" db={db} currentUser={currentUser} />
          )}

          {activeTab === 'audit' && (
            <div className="bg-white dark:bg-[#1B263B] border border-[#E2E8F0] dark:border-[#2D3B55] rounded-xl p-5 sm:p-6 space-y-4">
              <div>
                <h1 className="text-xl font-bold text-[#1B263B] dark:text-white">
                  Audit Trail Aktivitas
                </h1>
                <p className="text-sm text-[#475569] dark:text-slate-300 mt-1">
                  Rekam jejak perubahan data akademik, nilai, dan evaluasi santri.
                </p>
              </div>
              <div className="overflow-x-auto border border-[#E2E8F0] dark:border-[#2D3B55] rounded-lg">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-[#0F172A] border-b border-[#E2E8F0] dark:border-[#2D3B55] text-xs text-slate-500 dark:text-slate-300">
                      <th className="py-3 px-4 font-medium">Waktu</th>
                      <th className="py-3 px-4 font-medium">Pengguna</th>
                      <th className="py-3 px-4 font-medium">Modul</th>
                      <th className="py-3 px-4 font-medium">Aktivitas</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-[#2D3B55]">
                    {db.auditLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-[#0F172A]/40">
                        <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {log.timestamp}
                        </td>
                        <td className="py-3 px-4 text-xs">
                          <span className="font-semibold text-[#1B263B] dark:text-white">
                            {log.actorName}
                          </span>
                          <span className="block text-slate-500 dark:text-slate-400">
                            {log.actorRole}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-xs font-medium text-[#B59024] dark:text-[#D4AF37]">
                          {log.module}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-200">
                          {log.action}
                        </td>
                      </tr>
                    ))}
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
