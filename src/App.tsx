/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { useEffect, useState } from 'react';
import { INITIAL_AMS_STATE } from '../shared/amsSeedData.ts';
import type { ActiveSessionUser, AmsDatabaseState } from '../shared/amsTypes.ts';
import { InstitutionalSite } from './components/InstitutionalSite.tsx';
import { AmsPortal } from './components/ams/AmsPortal.tsx';

const LOCAL_STORAGE_KEY = 'insan_almukaromah_ams_v1';
const THEME_STORAGE_KEY = 'insan_almukaromah_theme';

export type AppTheme = 'light' | 'dark';

export default function App() {
  const [viewMode, setViewMode] = useState<'website' | 'ams'>('website');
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

  const [db, setDb] = useState<AmsDatabaseState>(() => {
    try {
      const cached = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (cached) {
        return JSON.parse(cached) as AmsDatabaseState;
      }
    } catch {
      // Fallback to initial seed
    }
    return INITIAL_AMS_STATE;
  });

  // Sync initial AMS state from Express backend on mount
  useEffect(() => {
    let active = true;
    fetch('/api/ams/state')
      .then((res) => (res.ok ? res.json() : null))
      .then((serverData: AmsDatabaseState | null) => {
        if (active && serverData && Array.isArray(serverData.students)) {
          setDb(serverData);
          try {
            localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(serverData));
          } catch {
            // ignore storage quota errors
          }
        }
      })
      .catch(() => {
        // Keep cached/seed data silently if offline
      });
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
    }).catch(() => {
      // keep local state if offline
    });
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
      }).catch(() => {
        // ignore
      });

      return nextState;
    });
  };

  const handleResetDb = () => {
    persistDb(INITIAL_AMS_STATE);
    fetch('/api/ams/reset', { method: 'POST' }).catch(() => {
      // ignore
    });
  };

  if (viewMode === 'ams') {
    return (
      <AmsPortal
        db={db}
        theme={theme}
        onToggleTheme={toggleTheme}
        onUpdateDb={handleUpdateDb}
        onResetDb={handleResetDb}
        onBackToSite={() => {
          setViewMode('website');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    );
  }

  return (
    <InstitutionalSite
      theme={theme}
      onToggleTheme={toggleTheme}
      onOpenAms={() => {
        setViewMode('ams');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }}
    />
  );
}
