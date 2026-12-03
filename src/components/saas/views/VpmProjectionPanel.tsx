import { useEffect, useState } from 'react';
import { supabase, SUPABASE_READY } from '../lib/supabase';

type GraphObject = { object_type: string; canonical_id: string; title: string; source_status: string | null; attributes: Record<string, unknown> };
type GraphEdge = { from_type: string; from_key: string; relation: string; to_type: string; to_key: string };
type Graph = { status: 'CAPTURED' | 'NOT_CAPTURED'; projection_only: true; batch_id?: string; hash?: string; captured_at?: string; record_count?: number; edge_count?: number; objects: GraphObject[]; edges: GraphEdge[] };

const SOURCE_HOSTS = new Set(['app.notion.com','app.clickup.com','airtable.com','docs.google.com','drive.google.com','github.com','supabase.com','madinat-aspace-solarpunk-aeyw.vercel.app','business-marketplace-dun.vercel.app']);
function sourceLink(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  try { const u = new URL(value); return u.protocol === 'https:' && SOURCE_HOSTS.has(u.hostname) && !u.username && !u.password && !u.port ? u.href : null; } catch { return null; }
}
function validateGraph(value: unknown): Graph {
  if (!value || typeof value !== 'object') throw new Error('Invalid projection response');
  const g = value as Graph;
  if (g.projection_only !== true || !Array.isArray(g.objects) || !Array.isArray(g.edges)) throw new Error('Invalid projection contract');
  if (g.status === 'NOT_CAPTURED' && g.objects.length === 0 && g.edges.length === 0) return g;
  if (g.status !== 'CAPTURED' || g.record_count !== g.objects.length || g.edge_count !== g.edges.length || !/^[a-f0-9]{64}$/.test(g.hash ?? '')) throw new Error('Incomplete projection receipt');
  const ids = new Set<string>();
  for (const o of g.objects) {
    if (!o || typeof o.object_type !== 'string' || typeof o.canonical_id !== 'string' || typeof o.title !== 'string' || !o.attributes || typeof o.attributes !== 'object' || Array.isArray(o.attributes)) throw new Error('Invalid projection object');
    const key = o.object_type + ':' + o.canonical_id;
    if (ids.has(key)) throw new Error('Duplicate projection object');
    ids.add(key);
  }
  for (const e of g.edges) {
    if (!e || typeof e.relation !== 'string' || !ids.has(e.from_type+':'+e.from_key) || !ids.has(e.to_type+':'+e.to_key)) throw new Error('Unresolved projection relation');
  }
  return g;
}

export function VpmProjectionPanel({ organizationId, workspaceId }: { organizationId: string; workspaceId: string }) {
  const [graph, setGraph] = useState<Graph | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);
  const [filter, setFilter] = useState('');
  useEffect(() => {
    let alive = true;
    setGraph(null); setError(null); setLoading(true);
    async function load() {
      if (!SUPABASE_READY) throw new Error('Backend not configured');
      const { data, error } = await supabase.functions.invoke('marketplace-api', {
        body: { action: 'get_vpm_projection', organization_id: organizationId, workspace_id: workspaceId },
      });
      if (error || data?.error) throw new Error('Projection unavailable for this workspace');
      return validateGraph(data?.data);
    }
    void load().then(g => { if (alive) setGraph(g); }).catch(() => {
      if (alive) setError('Projection inaccessible ou API non déployée. Aucun état simulé.');
    }).finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [organizationId, workspaceId, refresh]);
  const types = [...new Set(graph?.objects.map(o => o.object_type) ?? [])].sort();
  const objects = graph?.objects.filter(o => !filter || o.object_type === filter) ?? [];
  return <section className="rounded-xl border border-emerald-200 bg-white p-5 space-y-4" aria-label="VPM sovereign projection">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div><h2 className="text-lg font-semibold text-slate-900">VPM · Sovereign Work Graph</h2><p className="text-xs text-slate-500">Snapshot de pilotage en lecture seule · pas de télémétrie runtime.</p></div>
      <button type="button" onClick={() => setRefresh(n => n+1)} disabled={loading} className="rounded-md border px-3 py-1 text-sm">Actualiser</button>
    </div>
    {loading && <p role="status">Lecture du noyau souverain…</p>}
    {error && <p role="alert" className="text-rose-700">{error}</p>}
    {graph?.status === 'NOT_CAPTURED' && <p>Aucun snapshot pour ce workspace.</p>}
    {graph?.status === 'CAPTURED' && <>
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-lg bg-emerald-50 p-3"><p className="text-2xl font-bold">{graph.record_count}</p><p className="text-sm">Objets persistés</p></div>
        <div className="rounded-lg bg-emerald-50 p-3"><p className="text-2xl font-bold">{graph.edge_count}</p><p className="text-sm">Relations persistées</p></div>
      </div>
      <p className="text-xs text-slate-500 break-all">Capture : {graph.captured_at} · SHA-256 : {graph.hash}</p>
      <label className="block text-sm">Famille d’objets <select className="ml-2 rounded border p-1" value={filter} onChange={e => setFilter(e.target.value)}><option value="">Toutes</option>{types.map(t => <option key={t} value={t}>{t}</option>)}</select></label>
      <div className="max-h-80 overflow-auto">
        <table className="w-full text-left text-sm"><thead><tr><th>ID</th><th>Objet</th><th>État source</th><th>Source</th></tr></thead><tbody>
          {objects.map(o => { const link = sourceLink(o.attributes['Source URL']); return <tr key={o.object_type+':'+o.canonical_id} className="border-t"><td className="py-2 pr-2 font-mono text-xs">{o.canonical_id}</td><td>{o.title}</td><td>{o.source_status ?? 'Non renseigné'}</td><td>{link && <a className="text-emerald-700 underline" href={link} target="_blank" rel="noopener noreferrer">Ouvrir</a>}</td></tr>; })}
        </tbody></table>
      </div>
      <details><summary className="cursor-pointer text-sm font-medium">Relations du graphe ({graph.edges.length})</summary><div className="max-h-64 overflow-auto"><ul className="space-y-1 text-xs">{graph.edges.map(e => <li key={JSON.stringify(e)}>{e.from_key} → {e.relation} → {e.to_key}</li>)}</ul></div></details>
    </>}
  </section>;
}
