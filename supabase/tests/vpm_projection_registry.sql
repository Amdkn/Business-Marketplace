-- Hosted integration regression: requires the first operator snapshot.
-- Read-only apart from attempted changes that must fail and roll back in subtransactions.
do $test$
declare
 o uuid; w uuid; external_o uuid; external_w uuid;
 h text; batch uuid; objects jsonb; edges jsonb; modified jsonb; receipt jsonb;
 n bigint; e bigint; before_count bigint;
begin
 select h1.organization_id,h1.workspace_id,b.content_hash,b.id into strict o,w,h,batch
 from integration.vpm_projection_heads h1 join integration.vpm_projection_batches b on b.id=h1.batch_id
 join identity.organizations org on org.id=h1.organization_id
 join enterprise.workspaces ws on ws.id=h1.workspace_id
 where org.organization_key='ASPACE' and ws.workspace_key='garden';
 select jsonb_agg(to_jsonb(x)-'batch_id' order by object_type,canonical_id) into objects
 from integration.vpm_projection_objects x where batch_id=batch;
 select coalesce(jsonb_agg(to_jsonb(x)-'batch_id' order by from_type,from_key,relation,to_type,to_key),'[]'::jsonb) into edges
 from integration.vpm_projection_edges x where batch_id=batch;
 select count(*) into before_count from integration.vpm_projection_batches;
 if exists(select 1 from pg_class c join pg_namespace s on s.oid=c.relnamespace where s.nspname='integration'
 and c.relname in ('vpm_projection_batches','vpm_projection_objects','vpm_projection_edges','vpm_projection_heads')
 and (not c.relrowsecurity or has_table_privilege('anon',c.oid,'SELECT,INSERT,UPDATE,DELETE') or has_table_privilege('authenticated',c.oid,'SELECT,INSERT,UPDATE,DELETE'))) then
 raise exception 'Browser role access or RLS regression'; end if;
 if has_function_privilege('anon','integration.capture_vpm_projection(uuid,uuid,jsonb,jsonb,text)','EXECUTE')
 or has_function_privilege('authenticated','integration.capture_vpm_projection(uuid,uuid,jsonb,jsonb,text)','EXECUTE')
 or not has_function_privilege('service_role','integration.capture_vpm_projection(uuid,uuid,jsonb,jsonb,text)','EXECUTE')
 then raise exception 'Unsafe function grants'; end if;
 receipt:=integration.capture_vpm_projection(o,w,objects,edges,null);
 if receipt->>'changed' <> 'false' or receipt->>'hash'<>h or (receipt->>'batch_id')::uuid<>batch then
 raise exception 'Exact replay not idempotent'; end if;
 select jsonb_agg(v order by pos desc) into modified from jsonb_array_elements(objects) with ordinality a(v,pos);
 receipt:=integration.capture_vpm_projection(o,w,modified,edges,null);
 if receipt->>'changed' <> 'false' or receipt->>'hash'<>h then raise exception 'Array ordering changed hash'; end if;
 modified:=jsonb_set(objects,'{0,title}',to_jsonb('VPM regression probe'::text));
 begin
   perform integration.capture_vpm_projection(o,w,modified,edges,repeat('0',64));
   raise exception 'Stale head accepted';
 exception when serialization_failure then null;
 end;
 select org.id,ws.id into strict external_o,external_w from identity.organizations org
 join enterprise.workspaces ws on ws.organization_id=org.id
 where org.organization_type='EXTERNAL_ENTERPRISE' and org.status='ACTIVE' and ws.workspace_status='ACTIVE' limit 1;
 begin
   perform integration.capture_vpm_projection(external_o,external_w,objects,edges,null);
   raise exception 'External tenant accepted';
 exception when insufficient_privilege then null;
 end;
 begin
   perform integration.capture_vpm_projection(o,external_w,objects,edges,null);
   raise exception 'Mismatched organization and workspace accepted';
 exception when insufficient_privilege then null;
 end;
 begin
   perform integration.capture_vpm_projection(o,w,objects,edges||jsonb_build_array(jsonb_build_object('from_type',objects->0->>'object_type','from_key',objects->0->>'canonical_id','relation','regression_probe','to_type','work_package','to_key','MISSING-REGRESSION-OBJECT')),h);
   raise exception 'Dangling edge accepted';
 exception when foreign_key_violation then null;
 end;
 select count(*) into n from integration.vpm_projection_objects where batch_id=batch;
 select count(*) into e from integration.vpm_projection_edges where batch_id=batch;
 if not exists(select 1 from integration.vpm_projection_batches where id=batch and record_count=n and edge_count=e)
 or not exists(select 1 from integration.vpm_projection_heads where organization_id=o and workspace_id=w and batch_id=batch)
 or (select count(*) from integration.vpm_projection_batches)<>before_count then
 raise exception 'Regression changed persistent snapshot'; end if;
end
$test$;
select 'PASS' as vpm_projection_regression, 8 as asserted_invariants;
