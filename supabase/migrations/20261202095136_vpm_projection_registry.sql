-- Read-only projection snapshots. Operational tables and source authorities remain unchanged.
create table integration.vpm_projection_batches (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  workspace_id uuid not null,
  content_hash text not null check (content_hash ~ '^[0-9a-f]{64}$'),
  record_count integer not null check (record_count > 0),
  edge_count integer not null check (edge_count >= 0),
  captured_at timestamptz not null default now(),
  foreign key (workspace_id, organization_id) references enterprise.workspaces(id,organization_id) on delete restrict,
  unique (id, organization_id, workspace_id),
  unique (organization_id, workspace_id, content_hash)
);
create table integration.vpm_projection_objects (
  batch_id uuid not null references integration.vpm_projection_batches(id) on delete restrict,
  object_type text not null check (object_type in ('work_package','life_domain','framework','department','holon','decision','risk','evidence','release_gate','cycle','deal_net','source','enterprise','capability','projection_contract')),
  canonical_id text not null check (canonical_id ~ '^[A-Z0-9][A-Z0-9_-]{0,95}$'),
  source_record_id text not null check (source_record_id ~ '^rec[A-Za-z0-9]{14}$'),
  title text not null check (length(title) between 1 and 512),
  source_status text,
  attributes jsonb not null default '{}'::jsonb check (jsonb_typeof(attributes) = 'object'),
  primary key(batch_id,object_type,canonical_id),
  unique(batch_id,source_record_id)
);
create table integration.vpm_projection_edges (
  batch_id uuid not null,
  from_type text not null,
  from_key text not null,
  relation text not null check (relation ~ '^[a-z][a-z_]{0,63}$'),
  to_type text not null,
  to_key text not null,
  primary key(batch_id,from_type,from_key,relation,to_type,to_key),
  foreign key(batch_id,from_type,from_key) references integration.vpm_projection_objects(batch_id,object_type,canonical_id) on delete restrict,
  foreign key(batch_id,to_type,to_key) references integration.vpm_projection_objects(batch_id,object_type,canonical_id) on delete restrict
);
create index vpm_projection_edges_target_idx on integration.vpm_projection_edges(batch_id,to_type,to_key);
create table integration.vpm_projection_heads (
  organization_id uuid not null,
  workspace_id uuid not null,
  batch_id uuid not null,
  updated_at timestamptz not null default now(),
  primary key(organization_id,workspace_id),
  foreign key(batch_id,organization_id,workspace_id) references integration.vpm_projection_batches(id,organization_id,workspace_id) on delete restrict
);
create index vpm_projection_heads_batch_idx on integration.vpm_projection_heads(batch_id,organization_id,workspace_id);
alter table integration.vpm_projection_batches enable row level security;
alter table integration.vpm_projection_objects enable row level security;
alter table integration.vpm_projection_edges enable row level security;
alter table integration.vpm_projection_heads enable row level security;
revoke all on integration.vpm_projection_batches,integration.vpm_projection_objects,integration.vpm_projection_edges,integration.vpm_projection_heads from public,anon,authenticated,service_role;
grant select,insert on integration.vpm_projection_batches,integration.vpm_projection_objects,integration.vpm_projection_edges to service_role;
grant select,insert,update on integration.vpm_projection_heads to service_role;

create function integration.capture_vpm_projection(
 p_organization_id uuid,p_workspace_id uuid,p_objects jsonb,p_edges jsonb,p_expected_head text default null
) returns jsonb language plpgsql security invoker set search_path = pg_catalog,integration,enterprise,identity as $fn$
declare
 v_objects jsonb; v_edges jsonb; v_hash text; v_head text; v_batch uuid; v_records int; v_links int;
begin
 -- Operator-only rollout. Do not ingest external tenant data.
 if not exists(select 1 from enterprise.workspaces w join identity.organizations o on o.id=w.organization_id
  where w.id=p_workspace_id and w.organization_id=p_organization_id and w.workspace_status='ACTIVE'
  and o.organization_type='MARKETPLACE_OPERATOR' and o.status='ACTIVE') then
   raise exception 'VPM scope must be an active Marketplace operator workspace' using errcode='42501';
 end if;
 if jsonb_typeof(p_objects) is distinct from 'array' or jsonb_typeof(p_edges) is distinct from 'array' then
  raise exception 'Expected arrays' using errcode='22023';
 end if;
 v_records:=jsonb_array_length(p_objects); v_links:=jsonb_array_length(p_edges);
 if v_records < 1 or v_records > 5000 or v_links > 30000 then
  raise exception 'Snapshot limits exceeded' using errcode='22023';
 end if;
 -- Canonicalize array ordering for deterministic SHA-256.
 select jsonb_agg(e order by e->>'object_type',e->>'canonical_id') into v_objects from jsonb_array_elements(p_objects) e;
 select coalesce(jsonb_agg(e order by e->>'from_type',e->>'from_key',e->>'relation',e->>'to_type',e->>'to_key'),'[]'::jsonb)
 into v_edges from jsonb_array_elements(p_edges) e;
 v_hash:=encode(sha256(convert_to(jsonb_build_object('objects',v_objects,'edges',v_edges)::text,'UTF8')),'hex');
 perform pg_advisory_xact_lock(hashtextextended('vpm:'||p_organization_id::text||':'||p_workspace_id::text,0));
 select b.content_hash,h.batch_id into v_head,v_batch
 from integration.vpm_projection_heads h join integration.vpm_projection_batches b on b.id=h.batch_id
 where h.organization_id=p_organization_id and h.workspace_id=p_workspace_id;
 if v_head=v_hash then
  return jsonb_build_object('batch_id',v_batch,'hash',v_hash,'records',v_records,'edges',v_links,'changed',false);
 end if;
 if v_head is distinct from p_expected_head then
  raise exception 'VPM head conflict: refresh and reconcile before writing' using errcode='40001';
 end if;
 -- Historical batches may be reused, never overwritten.
 select id into v_batch from integration.vpm_projection_batches
 where organization_id=p_organization_id and workspace_id=p_workspace_id and content_hash=v_hash;
 if v_batch is null then
  insert into integration.vpm_projection_batches(organization_id,workspace_id,content_hash,record_count,edge_count)
   values(p_organization_id,p_workspace_id,v_hash,v_records,v_links) returning id into v_batch;
  insert into integration.vpm_projection_objects(batch_id,object_type,canonical_id,source_record_id,title,source_status,attributes)
   select v_batch,x.object_type,x.canonical_id,x.source_record_id,x.title,x.source_status,x.attributes
   from jsonb_to_recordset(v_objects) x(object_type text,canonical_id text,source_record_id text,title text,source_status text,attributes jsonb);
  insert into integration.vpm_projection_edges(batch_id,from_type,from_key,relation,to_type,to_key)
   select v_batch,x.from_type,x.from_key,x.relation,x.to_type,x.to_key
   from jsonb_to_recordset(v_edges) x(from_type text,from_key text,relation text,to_type text,to_key text);
 end if;
 insert into integration.vpm_projection_heads(organization_id,workspace_id,batch_id)
 values(p_organization_id,p_workspace_id,v_batch)
 on conflict(organization_id,workspace_id) do update set batch_id=excluded.batch_id,updated_at=now();
 return jsonb_build_object('batch_id',v_batch,'hash',v_hash,'records',v_records,'edges',v_links,'changed',true);
end
$fn$;
revoke all on function integration.capture_vpm_projection(uuid,uuid,jsonb,jsonb,text) from public,anon,authenticated,service_role;
grant execute on function integration.capture_vpm_projection(uuid,uuid,jsonb,jsonb,text) to service_role;
comment on table integration.vpm_projection_objects is 'Immutable planning snapshots from Airtable; no runtime principal, task status, approval or financial authority.';
comment on function integration.capture_vpm_projection(uuid,uuid,jsonb,jsonb,text) is 'Trusted server ingestion only. Caller must validate complete provider inventory and allowlist non-sensitive fields. Exact replay is idempotent; CAS guards stale writes.';
