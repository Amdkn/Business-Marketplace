-- Trusted gateway reads: the actor UUID must come from a verified session, never request JSON.
create function integration.read_vpm_projection(p_actor_user_id uuid,p_organization_id uuid,p_workspace_id uuid)
returns jsonb language plpgsql stable security invoker set search_path=pg_catalog,integration,enterprise,identity as $fn$
declare v_batch integration.vpm_projection_batches%rowtype;
begin
 if not exists (
  select 1 from enterprise.workspaces w
  join identity.organizations o on o.id=w.organization_id
  join enterprise.workspace_memberships wm on wm.workspace_id=w.id and wm.organization_id=o.id
  join identity.organization_memberships om on om.organization_id=o.id and om.user_id=wm.user_id
  where w.id=p_workspace_id and o.id=p_organization_id and wm.user_id=p_actor_user_id
    and w.workspace_status='ACTIVE' and o.status='ACTIVE' and o.organization_type='MARKETPLACE_OPERATOR'
    and wm.membership_status='ACTIVE' and om.membership_status='ACTIVE'
 ) then raise exception 'VPM workspace authorization denied' using errcode='42501'; end if;
 select b.* into v_batch from integration.vpm_projection_heads h
 join integration.vpm_projection_batches b on b.id=h.batch_id
 where h.organization_id=p_organization_id and h.workspace_id=p_workspace_id;
 if not found then return jsonb_build_object('projection_only',true,'status','NOT_CAPTURED','objects','[]'::jsonb,'edges','[]'::jsonb); end if;
 return jsonb_build_object('projection_only',true,'status','CAPTURED','batch_id',v_batch.id,
  'hash',v_batch.content_hash,'captured_at',v_batch.captured_at,'record_count',v_batch.record_count,'edge_count',v_batch.edge_count,
  'objects',(select coalesce(jsonb_agg(to_jsonb(x)-'batch_id' order by x.object_type,x.canonical_id),'[]'::jsonb) from integration.vpm_projection_objects x where x.batch_id=v_batch.id),
  'edges',(select coalesce(jsonb_agg(to_jsonb(x)-'batch_id' order by x.from_type,x.from_key,x.relation,x.to_type,x.to_key),'[]'::jsonb) from integration.vpm_projection_edges x where x.batch_id=v_batch.id));
end
$fn$;
revoke all on function integration.read_vpm_projection(uuid,uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function integration.read_vpm_projection(uuid,uuid,uuid) to service_role;
comment on function integration.read_vpm_projection(uuid,uuid,uuid) is 'Server-only: pass actor from verified auth session; requires active organization and workspace memberships in Marketplace operator. No live task or financial authority.';
