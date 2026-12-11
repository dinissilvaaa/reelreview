import { useState } from 'react';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { AdminMoviesTab } from '../components/admin/AdminMoviesTab';
import { AdminUsersTab } from '../components/admin/AdminUsersTab';

type Tab = 'movies' | 'users';

const TABS: { id: Tab; label: string }[] = [
  { id: 'movies', label: 'Movies' },
  { id: 'users', label: 'Users' },
];

export function AdminPage() {
  useDocumentTitle('Admin panel');
  const [tab, setTab] = useState<Tab>('movies');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold text-white">Admin panel</h1>
        <p className="mt-1 text-slate-400">Manage the movie catalogue and user accounts.</p>
      </div>

      <div role="tablist" aria-label="Admin sections" className="flex gap-2 border-b border-slate-800">
        {TABS.map((item) => (
          <button
            key={item.id}
            id={`tab-${item.id}`}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            aria-controls={`panel-${item.id}`}
            onClick={() => setTab(item.id)}
            className={`-mb-px border-b-2 px-4 py-2 text-sm font-semibold transition ${
              tab === item.id ? 'border-amber-400 text-amber-300' : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === 'movies' ? <AdminMoviesTab /> : <AdminUsersTab />}
      </div>
    </div>
  );
}
