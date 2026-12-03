-- Hosted regression: requires the operator snapshot and seeded external tenant.
DO $test$
DECLARE
 v_actor uuid; v_org uuid; v_workspace uuid; v_external_actor uuid;
 v_external_org uuid; v_external_workspace uuid; v_snapshot jsonb;
BEGIN
 SELECT wm.user_id,o.id,w.id INTO STRICT v_actor,v_org,v_workspace
 FROM identity.organizations o JOIN enterprise.workspaces w ON w.organization_id=o.id
 JOIN enterprise.workspace_memberships wm ON wm.workspace_id=w.id AND wm.organization_id=o.id
 JOIN identity.organization_memberships om ON om.organization_id=o.id AND om.user_id=wm.user_id
 WHERE o.organization_key='ASPACE' AND w.workspace_key='garden'
 AND wm.membership_status='ACTIVE' AND om.membership_status='ACTIVE' LIMIT 1;
 SELECT wm.user_id,o.id,w.id INTO STRICT v_external_actor,v_external_org,v_external_workspace
 FROM identity.organizations o JOIN enterprise.workspaces w ON w.organization_id=o.id
 JOIN enterprise.workspace_memberships wm ON wm.workspace_id=w.id AND wm.organization_id=o.id
 WHERE o.organization_type='EXTERNAL_ENTERPRISE' AND wm.membership_status='ACTIVE'
 AND NOT EXISTS(SELECT 1 FROM enterprise.workspace_memberships m
 WHERE m.user_id=wm.user_id AND m.workspace_id=v_workspace AND m.organization_id=v_org AND m.membership_status='ACTIVE') LIMIT 1;
 v_snapshot:=integration.read_vpm_projection(v_actor,v_org,v_workspace);
 IF v_snapshot->>'status'<>'CAPTURED' OR v_snapshot->>'projection_only'<>'true'
 OR jsonb_array_length(v_snapshot->'objects')<>(v_snapshot->>'record_count')::int
 OR jsonb_array_length(v_snapshot->'edges')<>(v_snapshot->>'edge_count')::int
 THEN RAISE EXCEPTION 'Operator snapshot read invalid'; END IF;
 BEGIN
 PERFORM integration.read_vpm_projection(v_external_actor,v_org,v_workspace);
 RAISE EXCEPTION 'External actor read operator snapshot';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
 BEGIN
 PERFORM integration.read_vpm_projection(v_external_actor,v_external_org,v_external_workspace);
 RAISE EXCEPTION 'External tenant read accepted';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
 BEGIN
 PERFORM integration.read_vpm_projection(v_actor,v_org,v_external_workspace);
 RAISE EXCEPTION 'Mismatched workspace read accepted';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
 BEGIN
 PERFORM integration.read_vpm_projection(gen_random_uuid(),v_org,v_workspace);
 RAISE EXCEPTION 'Unknown actor read accepted';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
 IF has_function_privilege('anon','integration.read_vpm_projection(uuid,uuid,uuid)','EXECUTE')
 OR has_function_privilege('authenticated','integration.read_vpm_projection(uuid,uuid,uuid)','EXECUTE')
 OR NOT has_function_privilege('service_role','integration.read_vpm_projection(uuid,uuid,uuid)','EXECUTE')
 THEN RAISE EXCEPTION 'Unsafe reader grants'; END IF;
END
$test$;
SELECT 'PASS' AS vpm_projection_read_regression,6 AS asserted_invariants;
