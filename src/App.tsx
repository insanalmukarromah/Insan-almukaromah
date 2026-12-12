/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { useEffect, useState } from 'react';
import { APP_CONFIG, type SiteContentConfig } from '../shared/appConfig.ts';
import { INITIAL_AMS_STATE } from '../shared/amsSeedData.ts';
import type {
  ActiveSessionUser,
  AmsDatabaseState,
  RegistrationLead,
} from '../shared/amsTypes.ts';
import { InstitutionalSite } from './components/InstitutionalSite.tsx';
import { AmsPortal } from './components/ams/AmsPortal.tsx';
import { AdminCmsPanel } from './components/AdminCmsPanel.tsx';

const LOCAL_STORAGE_KEY = 'insan_almukaromah_ams_v2';
const SITE_CONFIG_STORAGE_KEY = 'insan_almukaromah_site_v1';
const THEME_STORAGE_KEY = 'insan_almukaromah_theme';

export type AppTheme = 'light' | 'dark';

export default function App() {
  const [viewMode, setViewMode] = useState<'website' | 'ams'>('website');
  const [adminModalOpen, setAdminModalOpen] = useState(false);

  const [theme, setTheme] = useState<AppTheme>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // ignore storage errors
    }
    return 'light';
  });

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const [siteConfig, setSiteConfig] = useState<SiteContentConfig>(() => {
    try {
      const cached = localStorage.getItem(SITE_CONFIG_STORAGE_KEY);
      if (cached) {
        return { ...APP_CONFIG, ...(JSON.parse(cached) as Partial<SiteContentConfig>) };
      }
    } catch {
      // fallback
    }
    return APP_CONFIG;
  });

  const [db, setDb] = useState<AmsDatabaseState>(() => {
    try {
      const cached = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (cached) {
        return { ...INITIAL_AMS_STATE, ...(JSON.parse(cached) as Partial<AmsDatabaseState>) };
      }
    } catch {
      // Fallback to initial seed
    }
    return INITIAL_AMS_STATE;
  });

  // Sync initial AMS state and SiteConfig from Express backend on mount
  useEffect(() => {
    let active = true;
    fetch('/api/ams/state')
      .then((res) => (res.ok ? res.json() : null))
      .then((serverData: AmsDatabaseState | null) => {
        if (active && serverData && Array.isArray(serverData.students)) {
          const merged = { ...INITIAL_AMS_STATE, ...serverData };
          setDb(merged);
          try {
            localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(merged));
          } catch {
            // ignore
          }
        }
      })
      .catch(() => {});

    fetch('/api/site-config')
      .then((res) => (res.ok ? res.json() : null))
      .then((serverConfig: SiteContentConfig | null) => {
        if (active && serverConfig && typeof serverConfig.brandName === 'string') {
          const mergedConfig = { ...APP_CONFIG, ...serverConfig };
          setSiteConfig(mergedConfig);
          try {
            localStorage.setItem(SITE_CONFIG_STORAGE_KEY, JSON.stringify(mergedConfig));
          } catch {
            // ignore
          }
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  const persistDb = (nextState: AmsDatabaseState) => {
    setDb(nextState);
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(nextState));
    } catch {
      // ignore
    }
    fetch('/api/ams/state', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(nextState),
    }).catch(() => {});
  };

  const handleUpdateDb = (
    updater: (prev: AmsDatabaseState) => AmsDatabaseState,
    actor: ActiveSessionUser,
    auditAction?: string,
    moduleName = 'AMS'
  ) => {
    setDb((prev) => {
      const updated = updater(prev);
      const now = new Date();
      const timestamp = `${now.toISOString().slice(0, 10)} ${now
        .toTimeString()
        .slice(0, 5)}`;

      const nextState: AmsDatabaseState = auditAction
        ? {
            ...updated,
            auditLogs: [
              {
                id: `log-${Date.now()}`,
                timestamp,
                actorName: actor.name,
                actorRole: actor.role,
                action: auditAction,
                module: moduleName,
              },
              ...updated.auditLogs,
            ].slice(0, 50),
          }
        : updated;

      try {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(nextState));
      } catch {
        // ignore
      }
      fetch('/api/ams/state', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nextState),
      }).catch(() => {});

      return nextState;
    });
  };

  const handleResetDb = () => {
    persistDb(INITIAL_AMS_STATE);
    fetch('/api/ams/reset', { method: 'POST' }).catch(() => {});
  };

  const handleSaveSiteConfig = async (next: SiteContentConfig, adminToken: string) => {
    const res = await fetch('/api/site-config', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify(next),
    });
    const data = (await res.json()) as { error?: string; siteConfig?: SiteContentConfig };
    if (!res.ok) {
      throw new Error(data.error || 'Gagal menyimpan konfigurasi situs.');
    }
    const saved = data.siteConfig ?? next;
    setSiteConfig(saved);
    try {
      localStorage.setItem(SITE_CONFIG_STORAGE_KEY, JSON.stringify(saved));
    } catch {
      // ignore
    }
  };

  const handleResetSiteConfig = async (adminToken: string) => {
    const res = await fetch('/api/site-config/reset', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${adminToken}`,
      },
    });
    if (res.ok) {
      const data = (await res.json()) as { siteConfig: SiteContentConfig };
      setSiteConfig(data.siteConfig);
      try {
        localStorage.setItem(SITE_CONFIG_STORAGE_KEY, JSON.stringify(data.siteConfig));
      } catch {
        // ignore
      }
    }
  };

  const handleSubmitLead = async (
    payload: Omit<RegistrationLead, 'id' | 'submittedAt' | 'status'>
  ) => {
    const res = await fetch('/api/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as { lead?: RegistrationLead; error?: string };
    if (!res.ok || !data.lead) {
      throw new Error(data.error || 'Gagal menyimpan formulir pendaftaran.');
    }
    setDb((prev) => {
      const next = { ...prev, leads: [data.lead as RegistrationLead, ...(prev.leads ?? [])] };
      try {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleUpdateLeads = (nextLeads: RegistrationLead[]) => {
    persistDb({ ...db, leads: nextLeads });
  };

  const handleApplyRestoredData = (
    partialDb: Partial<AmsDatabaseState>,
    restoredSiteConfig?: SiteContentConfig
  ) => {
    const nextDb: AmsDatabaseState = {
      ...db,
      ...partialDb,
    };
    persistDb(nextDb);
    if (restoredSiteConfig) {
      setSiteConfig(restoredSiteConfig);
      try {
        localStorage.setItem(SITE_CONFIG_STORAGE_KEY, JSON.stringify(restoredSiteConfig));
      } catch {
        // ignore
      }
    }
  };

  if (viewMode === 'ams') {
    return (
      <AmsPortal
        db={db}
        siteConfig={siteConfig}
        theme={theme}
        onToggleTheme={toggleTheme}
        onUpdateDb={handleUpdateDb}
        onResetDb={handleResetDb}
        onApplyRestoredData={handleApplyRestoredData}
        onBackToSite={() => {
          setViewMode('website');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    );
  }

  return (
    <>
      <InstitutionalSite
        siteConfig={siteConfig}
        theme={theme}
        onToggleTheme={toggleTheme}
        onOpenAms={() => {
          setViewMode('ams');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenAdminPanel={() => setAdminModalOpen(true)}
        onSubmitLead={handleSubmitLead}
      />

      <AdminCmsPanel
        isOpen={adminModalOpen}
        onClose={() => setAdminModalOpen(false)}
        siteConfig={siteConfig}
        db={db}
        onSaveSiteConfig={handleSaveSiteConfig}
        onResetSiteConfig={handleResetSiteConfig}
        onUpdateLeads={handleUpdateLeads}
        onApplyRestoredData={handleApplyRestoredData}
      />
    </>
  );
}
