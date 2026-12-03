// src/components/views/DashboardView.tsx
// Zero Bug Sprint — rewired to use Marketplace tenant schema fields.
//
// Bug fixes (D6 #98, D6 #102, D6 #104):
//   - Never synthesize a client progress percentage from status; show persisted status only.
//   - `client.status` translated via CLIENT_STATUS_LABEL.
//   - "View Agent Directory" button now navigates to /agents (was dead).
//   - Added <BackButton /> + EmptyState handling for clients/agents.

import React, { useContext, useEffect, useState } from 'react';
import { AuthContext } from '../auth/AuthProvider';
import { getActiveWorkspaceId } from '../lib/tenant';
import { VpmProjectionPanel } from './VpmProjectionPanel';
import { useNavigate } from 'react-router-dom';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { clientsRepo } from '../data/clients.repo';
import { agentsRepo } from '../data/agents.repo';
import type { Client, Agent } from '../lib/types';
import { CLIENT_STATUS_LABEL, AGENT_STATUS_LABEL } from '../lib/statusLabels';
import { RefreshCw, CheckCircle, Activity, BarChart3, ArrowUpRight, Briefcase, Cpu } from 'lucide-react';
import { BackButton } from '../components/BackButton';
import { EmptyState } from '../components/EmptyState';
import { safeArray, safeStr } from '../lib/safe';

const VARIANT_BY_STATUS: Record<Client['status'], 'success' | 'warning' | 'info' | 'danger'> = {
  active: 'success',
  prospect: 'info',
  paused: 'warning',
  archived: 'danger',
};

interface DashboardViewProps {
  onNavigate?: (tab: string) => void;
}

const WorkspaceDashboard: React.FC<DashboardViewProps> = ({ onNavigate }) => {
  const navigate = useNavigate();
  const [clients, setClients] = useState<Client[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([clientsRepo.list(), agentsRepo.list()])
      .then(([c, a]) => {
        setClients(safeArray<Client>(c));
        setAgents(safeArray<Agent>(a));
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to load'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse" role="status" aria-label="Loading">
        <div className="h-8 bg-stone-200 rounded w-1/3"></div>
        <div className="h-32 bg-stone-100 rounded"></div>
      </div>
    );
  }
  if (error) {
    return (
      <div className="p-6 bg-rose-50 border border-rose-200 rounded-lg text-rose-700" role="alert">
        <p className="font-semibold">Error loading dashboard</p>
        <p className="text-sm mt-1">{error}</p>
      </div>
    );
  }

  const activeClients = clients.filter((c) => c.status === 'active').length;
  const activeAgents = agents.filter((a) => a.status === 'active').length;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <BackButton />

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">Ecosystem Vitals</h1>
          <p className="text-slate-500 text-sm mt-1">
            Live data from this workspace’s clients and agent directory
          </p>
        </div>
        <button
          onClick={() => window.location.reload()}
          className="flex items-center gap-2 bg-white border border-stone-200 px-4 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-stone-50 transition-colors shadow-sm"
        >
          <RefreshCw className="w-4 h-4" /> Sync Systems
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-slate-500">Active Clients</p>
              <h3 className="text-2xl font-bold text-slate-900 mt-2">{activeClients}</h3>
            </div>
            <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
              <CheckCircle className="w-5 h-5" />
            </div>
          </div>
          <p className="text-xs text-slate-400 mt-4">of {clients.length} total</p>
        </Card>
        <Card className="p-5">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-slate-500">Enabled Agent Principals</p>
              <h3 className="text-2xl font-bold text-slate-900 mt-2">{activeAgents}</h3>
            </div>
            <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
              <Cpu className="w-5 h-5" />
            </div>
          </div>
          <p className="text-xs text-slate-400 mt-4">of {agents.length} delegated · runtime state not reported</p>
        </Card>
        <Card className="p-5">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-slate-500">Prospects</p>
              <h3 className="text-2xl font-bold text-slate-900 mt-2">
                {clients.filter((c) => c.status === 'prospect').length}
              </h3>
            </div>
            <div className="p-2 rounded-lg bg-blue-50 text-blue-600">
              <Activity className="w-5 h-5" />
            </div>
          </div>
          <p className="text-xs text-slate-400 mt-4">awaiting onboarding</p>
        </Card>
        <Card className="p-5">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-slate-500">Total Clients</p>
              <h3 className="text-2xl font-bold text-slate-900 mt-2">{clients.length}</h3>
            </div>
            <div className="p-2 rounded-lg bg-stone-50 text-slate-600">
              <BarChart3 className="w-5 h-5" />
            </div>
          </div>
          <p className="text-xs text-slate-400 mt-4">across all statuses</p>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card className="p-6">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-semibold text-slate-900">Wind Direction</h3>
              <span className="text-sm text-slate-500 italic">Things requiring validation</span>
            </div>
            <div className="rounded-xl border border-dashed border-stone-200 bg-stone-50/70 px-5 py-8 text-center">
              <p className="text-sm font-medium text-slate-700">Validation feed not connected</p>
              <p className="text-xs text-slate-500 mt-1">
                Connect the approval and incident event sources to show verified pending actions here.
              </p>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-semibold text-slate-900">Client Pipeline</h3>
              <Badge variant="info">{activeClients} Active</Badge>
            </div>
            {clients.length === 0 ? (
              <EmptyState title="No clients yet" description="Add clients to see them here." />
            ) : (
              <div className="space-y-4">
                {clients.slice(0, 3).map((client) => {
                  const initials = safeStr(client.name)
                    .split(' ')
                    .map((n) => n[0] ?? '')
                    .slice(0, 2)
                    .join('')
                    .toUpperCase();
                  return (
                    <div
                      key={client.id}
                      className="p-4 rounded-xl border border-stone-100 bg-white shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-semibold border border-emerald-200">
                          {initials || '?'}
                        </div>
                        <div>
                          <p className="font-medium text-slate-900">{client.name}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <Briefcase className="w-3 h-3 text-slate-400" />
                            <span className="text-xs text-slate-500">
                              {safeStr(client.service, '—')}
                            </span>
                          </div>
                        </div>
                      </div>
                      <Badge variant={VARIANT_BY_STATUS[client.status]}>
                        {CLIENT_STATUS_LABEL[client.status]}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="p-6 bg-slate-900 text-white border-slate-800">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-semibold">Workspace Agents</h3>
              <span className="px-2 py-1 bg-white/10 text-slate-300 text-xs rounded-full font-medium">{agents.length} assigned</span>
            </div>
            {agents.length === 0 ? (
              <p className="text-sm text-slate-400 italic">No agent delegation is active in this workspace.</p>
            ) : (
              <div className="space-y-4">
                {agents.slice(0, 4).map((agent) => (
                  <div
                    key={agent.id}
                    className="flex items-center justify-between p-3 rounded-lg bg-slate-800/50 border border-slate-700/50"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Cpu className="w-4 h-4 text-emerald-400 shrink-0" />
                      <div className="min-w-0">
                        <span className="text-sm font-medium truncate block">{agent.name}</span>
                        <span className="text-[10px] text-slate-400 truncate block">
                          {safeStr(agent.agentClass, 'Agent class not assigned')} · {safeStr(agent.runtime, 'runtime not configured')}
                        </span>
                      </div>
                    </div>
                    <span className="text-xs text-slate-400 shrink-0">
                      {AGENT_STATUS_LABEL[agent.status]}
                    </span>
                  </div>
                ))}
              </div>
            )}
            <button
              onClick={() => (onNavigate ? onNavigate('people-agents') : navigate('/agents'))}
              className="w-full mt-6 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-sm font-medium transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              View Agent Directory
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </Card>
        </div>
      </div>
    </div>
  );
};

// Auth hydration gates both live business data and the planning projection.
export const DashboardView: React.FC<DashboardViewProps> = (props) => {
  const auth = useContext(AuthContext);
  const organizationId = auth?.user?.orgId;
  const workspaceId = getActiveWorkspaceId();
  if (!auth || auth.isLoading) return <p role="status">Chargement du workspace…</p>;
  if (!auth.user || !organizationId || !workspaceId) return <p role="alert">Contexte de workspace authentifié requis.</p>;
  const scope = auth.user.id + ':' + organizationId + ':' + workspaceId;
  return <div key={scope} className="space-y-6">
    <WorkspaceDashboard {...props} />
    <VpmProjectionPanel organizationId={organizationId} workspaceId={workspaceId} />
  </div>;
};

export default DashboardView;
