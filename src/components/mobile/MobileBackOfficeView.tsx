import { useContext } from 'react';
import { useShellStore } from '../../stores/shell.store';
import { AuthContext, AuthProvider } from '../saas/auth/AuthProvider';
import { getActiveWorkspaceId } from '../saas/lib/tenant';
import { VpmProjectionPanel } from '../saas/views/VpmProjectionPanel';

const APPS = [
  { id: 'clients', name: 'Clients', icon: '👥' },
  { id: 'finance', name: 'Finance', icon: '💳' },
  { id: 'sales', name: 'Sales', icon: '🎯' },
  { id: 'operations', name: 'Operations', icon: '⚙️' },
  { id: 'tasks', name: 'Tâches', icon: '✅' },
  { id: 'settings', name: 'Paramètres', icon: '🛠️' },
];

function MobileGraph() {
  const auth = useContext(AuthContext);
  const organizationId = auth?.user?.orgId;
  const workspaceId = getActiveWorkspaceId();
  if (!auth || auth.isLoading) return <p role="status">Vérification du workspace…</p>;
  if (!auth.user || !organizationId || !workspaceId) return <p role="alert">Workspace authentifié requis. Aucune donnée simulée.</p>;
  return <div className="min-w-0 overflow-x-auto text-slate-900">
    <VpmProjectionPanel key={auth.user.id+':'+organizationId+':'+workspaceId} organizationId={organizationId} workspaceId={workspaceId}/>
  </div>;
}

export function MobileBackOfficeView({ inSimulator = false }: { inSimulator?: boolean }): import('react').ReactNode {
  const openApp = useShellStore(s => s.openApp);
  return <div className={`w-full h-full flex flex-col bg-slate-950 text-slate-100 overflow-hidden ${inSimulator ? 'rounded-[2rem]' : 'fixed inset-0 z-50'}`}>
    <header className="shrink-0 px-4 pt-14 pb-3 border-b border-slate-800">
      <h2 className="text-lg font-semibold">A’Space Marketplace · Mobile</h2>
      <p className="text-xs text-slate-400">Projection du Work Graph en lecture seule.</p>
    </header>
    <main className="flex-1 overflow-auto p-3 space-y-4">
      <AuthProvider><MobileGraph/></AuthProvider>
      <section className="rounded-xl border border-slate-800 p-3 space-y-3">
        <h3 className="font-semibold">Applications métier</h3>
        <p className="text-xs text-slate-400">{inSimulator ? 'Ouvrir une application dans le bureau.' : 'Les actions métier restent disponibles dans le Web Desktop. Aucun indicateur non connecté n’est affiché.'}</p>
        <div className="grid grid-cols-2 gap-2">
          {APPS.map(app => <button key={app.id} type="button" disabled={!inSimulator} onClick={() => openApp(app.id,app.name)} className="rounded-lg border border-slate-700 p-3 text-left disabled:opacity-50">
            <span aria-hidden="true">{app.icon} </span>{app.name}
          </button>)}
        </div>
      </section>
    </main>
  </div>;
}
