# Day 1 closure matrix — A’Space Marketplace

**Snapshot:** 2026-11-26 · Repository: `Amdkn/Business-Marketplace` · Branch: `foundation/marketplace-product-identity`  
**Day 1 : FERMÉ le 2026-12-06 sur décision du propriétaire. Le cadre des portes Day 1/2/3 est supprimé.** Les restes sont dans [docs/BACKLOG.md](../BACKLOG.md).

This matrix maps D1.01–D1.09 to code, cloud evidence, automated proof and the remaining acceptance boundary. A migration or deployed function is implementation evidence, not Day 1 acceptance by itself.

| Scope | Repository / cloud evidence | Automated proof available | Remaining acceptance | Current status |
|---|---|---|---|---|
| D1.01 Architecture & Platform Core | Marketplace schemas across identity, enterprise, areas, catalog, commerce, integration, finance and workspace_data; four deployed Edge Functions; versioned manifests and installation engines. | Migration/source parity; Edge Function source parity. | Integrated platform lifecycle, operational runtime, replication and Control Tower are not yet demonstrated end-to-end. | PARTIAL |
| D1.02 Governance & Control Tower | Role bindings, membership boundaries, installation ownership/dependencies, append-only event stream, strict Garden writes. | Security baseline; tenant-scoped CRUD and negative authorization checks from prior session; client activity trigger test. | Control Tower must be built from persisted lifecycle/events/metrics; full governance workflow and audit coverage are incomplete. | PARTIAL |
| D1.03 Identity & Authentication | One real Auth user/profile, one active organization membership; authenticated Settings API for self display-name update; Auth email is read-only. | Settings write round-trip rollback test; identity RLS baseline. | Signup, email confirmation/SMTP, password reset, session lifecycle and authenticated browser E2E are not verified. | PARTIAL |
| D1.04 Organizations, Tenants, Workspaces & Memberships | One organization, one active organization membership, one workspace and one active workspace membership; workspace-scoped repositories and storage path policy. | RLS/tenant isolation checks; authenticated storage membership/manager predicate test. | Full tenant provisioning/installation, a second real tenant and browser-level cross-tenant denial remain open. | PARTIAL |
| D1.05 Data Foundation & Complete Data Model | 69 live migration-ledger entries; 68 exact executable repository migration sources plus one catalog-derived reconstruction whose original SQL is not byte-identically recovered; 20 legacy files archived outside the migration path; 117 application tables with RLS. | Migration ledger reconciliation with one documented source-reconstruction exception; 16 SQL regression suites (13 structural + 3 rollback-only integration); schema/persistence contracts. | Full data dictionary/ERD and every business workflow's contract coverage are not yet accepted. | RECONCILED BASELINE / PARTIAL |
| D1.06 Security Foundation | 117/117 RLS; no anon table grants; private engine schemas have no browser table grants; 42 no-policy tables are deny-by-default and have no browser grants; SECURITY DEFINER search paths pinned; trigger-only Finance EXECUTE grants revoked. | Expanded security baseline; Finance ledger suite; tenant-scoped CRUD/negative checks. | Auth leaked-password protection remains disabled and is plan-gated on the current Free tier; project Dashboard reports no backups. Backup/restore drill and complete production security acceptance remain open. | STRUCTURALLY VERIFIED / PARTIAL |
| D1.07 API Foundation & Contracts | `marketplace-api` v30, `adapter-api` v8, `adapter-worker` v8 and OAuth callback v2; deployed worker/callback source matches repo exactly. | Structural API/adapter tests; Edge Function source parity; JWT/custom bearer boundary checks. | Full authenticated route contract tests, OpenAPI compatibility policy and browser E2E across every API family remain open. | PARTIAL |
| D1.08 Auditability, Backups & Observability | Append-only `workspace_data.activity_events`; atomic client lifecycle trigger; storage access logs remain platform-managed. | Client create/update/delete rollback test; security and storage policy tests. | Audit events across all important entity families, backup/restore evidence, metrics/logs/cost attribution and failure alerting remain open. | PARTIAL |
| D1.09 Identity/Tenant Foundation Migration | 69 live migration-ledger entries; 68 exact executable repository sources plus one catalog-derived reconstruction (not byte-identical); one real user/org/workspace membership chain. | Ledger reconciliation; identity/settings tests; RLS baseline. | Full signup-to-tenant-installation journey and browser acceptance remain open. | PARTIAL |

## Security interpretation

The 42 RLS-enabled tables without policies are not a reason to add broad policies. They are private blueprint/engine tables with no direct anon/authenticated table grants; access is routed through server-side Edge Function contracts. The complete table list and grants/function ACL evidence are in [day1-security-inventory.md](day1-security-inventory.md).

## Next closure order

1. Latest branch head `b7c2b29` is Vercel Preview READY with full `bun run verify`: 548/548 Vitest tests, app/API typechecks, Vite build and 102/102 runtime benchmarks, including the IT Software Kernel correction `2fe574f`.
2. Run authenticated browser acceptance for identity, tenant isolation, Garden CRUD and private storage with the authorized session; the protected Preview is READY but no authenticated browser E2E has yet been completed.
3. Complete backup/restore; the project currently reports no backups. Leaked-password protection is disabled and requires a Pro-or-higher plan per Supabase's current Auth documentation.
4. Complete full API contract/authorization tests and extend audit events/observability.
5. Only then evaluate the Day 1 acceptance gate. Day 2 and Day 3 remain separate full-scope gates.


## Verification refresh — 2026-11-26

GitHub Actions run [45856152162](https://github.com/Amdkn/Business-Marketplace/actions/runs/45856152162) passed on application commit [dfc3554](https://github.com/Amdkn/Business-Marketplace/commit/dfc3554b6f35c782d23b8b7721da5a7c2264c9eb): frozen Bun install, app/Node/API TypeScript, 53 Vitest files / 548 tests, Vite build and 102/102 runtime benchmarks. The OAuth Base64URL vectors are included in this passing suite.

Latest branch head `b7c2b29` now has a READY Vercel Preview with full hosted verify (548/548 tests, app/API typechecks, Vite build, 102/102 runtime benchmarks). Do not interpret Preview readiness or CI success as authenticated browser acceptance. The current hosted tenant remains one real user/org/workspace membership chain; do not create another tenant for test convenience.

Migration source accounting is intentionally conservative: 69 cloud migration-ledger entries versus 68 exact executable repository migration sources. A catalog-derived reconstruction exists for the historical RLS ACL migration, but it is not represented as byte-identical recovery of the original SQL. Preserve that exception until exact provenance is available.

## Verification refresh — 2026-11-28 (audit Postgres direct, Capitaine)

**Source :** audit en lecture seule mené par le Capitaine directement sur Postgres (`swegnrvaxxgfrnshdpxx`), 2026-11-28. A0 n'a pas re-vérifié en base (aucune clé service Marketplace enregistrée — la connexion Supabase de Muse détient la clé anon d'Agent OS Backend uniquement) ; en revanche les UUID organisation, utilisateur et client A correspondent exactement aux valeurs vérifiées dans le navigateur le 2026-11-27.

**Tenant A — chaîne `create_tenant` prouvée de bout en bout :**
- `auth.users` : `12e85d8e-64e1-4de3-a161-993034de62ce` (`day1-tenant-a-20261127@example.test`, confirmé à `02:08:39 UTC`).
- `identity.organizations` : `b2aeb721-a2ff-4e86-83dd-e562c15c60f8` (`USR_12E85D8E64E14DE3A1619930`, nom `Day1 Tenant A Workspace`), membership `ACTIVE`, rôle `B1_CEO`.
- `enterprise.workspaces` : `f863c616-b137-4fed-9f91-e9f5f2bc3d05` (`main`, `Main Workspace`), `workspace_role = OWNER`, membership `ACTIVE`.
- Tenant initial (`amdkn777@gmail.com`) intact — passage propre de 1 → 2 tenants sans doublon.
- `enterprise.structure_installation_events` : 19 événements (workspace + 1 domaine + 17 holons).

**CRUD prouvé côté serveur pour Tenant A :** `workspace_data.clients` ne contient plus qu'une seule ligne (`013ca641-8a4d-43ab-9e2f-8bfb4f48a134`, `Day1 Test Client A`, `status = active`). Client A2 (`2f1cde79…`) a bien été supprimé en base avant la perte de contrôle de l'onglet navigateur. Le cycle Create / Read / Update / Delete est donc prouvé côté serveur. **Storage confirmé vide :** 0 ligne dans `storage.objects`, 0 dans `workspace_data.documents`.

**Verdict (Capitaine, 2026-11-28) : on corrige l'app d'abord — lot P0 strict uniquement, 1 patch sur PR #1.** Pas de reprise du test en DevTools (contourner le crash ou simuler une déconnexion violerait le critère E-Myth, cadrage § 6.5). Les 6 bloquants Day 1 :
1. Bouton Déconnexion (`signOut`) absent partout dans l'UI.
2. Crash plein écran `ResizeObserver loop completed with undelivered notifications`.
3. Perte de `orgId` et flash login au rechargement (`Cannot write in saas mode without an active orgId`).
4. Upload Storage privé manquant : câbler le module `Documents` vers le bucket `marketplace-documents` (`<org_id>/<workspace_id>/<fichier>`).
5. Fausses métriques statiques de la « Vue Mobile OMK » (`4 Actifs, 3 Leads, 12 Tâches, 42k $ MRR`) + texte faux sur Workspaces (« No organization or workspace is created automatically »).
6. Panneau Cerritos-HoloDeck qui s'ouvre seul par-dessus les boutons d'action.

Les 15 autres points relevés le 2026-11-27 restent hors de ce lot et ne sont pas modifiés ici : P1 gelés (champ nom d'organisation, boutons Search / Projeter Desktop / Platform settings, tiroir, rideau Garden/Bureau Pro, UUID tronqués) et faux bugs / environnement de test (Vercel Toolbar, alerte INP 281,1 ms, `page_control_lost`, DevTools bloqué, `/api/marketplace-api` en 404 — normal : Edge Function Supabase sur `swegnrvaxxgfrnshdpxx.supabase.co/functions/v1/marketplace-api`, pas une route Vercel).

**Gate Day 1 : toujours OPEN — non fermé.** Aucun code modifié par cette consignation (docs uniquement). Prochaine étape : ticket fermé de correction des 6 points P0 sur PR #1, puis relance de la preuve 2-tenants complète.

## Verification refresh — 2026-12-02 (retest navigateur PR #6, fermé sur verdicts prouvés)

**Source :** retest navigateur authentifié mené le 2026-12-02 (17:47–18:54 EST) sur la Preview `business-marketplace-8qz5a9pwh-amd-lab.vercel.app` (déploiement `jZtLB7FbWxEsq6g5X84DCJYiuKHC`), commit `ef4b2426b75c2159a4bfed6746df6c51099f07c1`, PR #6. Rapport complet : `rapport-retest-pr6-2026-12-02.md` (archives Muse). Session fermée à la décision du Capitaine avec les seuls verdicts prouvés.

**Verdicts :**
- **Point 1 — PASS.** Connexion Google opérateur (`amdkn777@gmail.com`) : même identité, organisation « A'Space Digital Garden · ASPACE », workspace « Garden · garden », aucun doublon de tenant, aucune invite de création.
- **Point 2a — PASS (divergence persistante).** Panneau VPM : 103 objets / 69 relations, capture `2026-12-02T09:52:38.130194+00:00`, SHA-256 `395580b394177ea4363fadbdb363d03aa363aacdfea996915d49d8c061fd2964` (identique porte P1). La lecture live de structure affiche 0 structure installée et ne reflète pas la projection ; la carte sidebar « Tenant context » reste sur « Select an organization in Workspaces ».
- **Point 2b — PASS.** Rechargement à froid : écran de vérification de session, aucun flash de connexion, Dashboard restauré, même tenant, même VPM/SHA. Le FAIL partiel de l'étape 5 P1 est corrigé et prouvé.
- **Point 2c — PASS.** Déconnexion fonctionnelle via le menu Profile du Web Desktop ; introuvable dans Garden Settings / Control Plane. Après déconnexion, rechargement = écran de connexion seul (test négatif PASS).
- **Point 2d — PASS.** Mobile Back-Office : vraie projection VPM (103/69, liste complète), zéro compteur fictif.
- **Point 3a — PASS.** Isolement test → opérateur prouvé : session de test `guindopapa3@gmail.com`, tenant « Papa Guindo Workspace · USR_310DB7DF0AEE470A82F6BE32 » / « Main Workspace · main », compteurs à 0, VPM « Aucun état simulé », aucune donnée ASPACE visible. Réserve : persona « AK — Amadou Kone » codé en dur dans la sidebar de la session de test.
- **Point 3b côté test — PASS (tel que démontré).** Document Vault : envoi de `retest-isolation.txt` réussi, listé, contenu exact servi via lien sécurisé (bucket privé par workspace, liens 5 min). Capture de téléchargement navigateur échouée ; lecture prouvée par le contenu servi.
- **Point 3b côté opérateur — BLOQUÉ (connexion), NON PROUVÉ.** Reconnexion Google opérateur arrêtée à l'étape du mot de passe ; saisie déclinée par le Capitaine (18:54). Absence du fichier dans les Documents opérateur non vérifiée. Intégrité ASPACE/Garden (103/69/SHA) prouvée plus tôt dans la même session (points 1–2).

**Effet sur les 6 bloquants Day 1 (2026-11-28) :**
1. Déconnexion : **requalifié** — fonctionne via le menu Profile du Web Desktop ; reste introuvable depuis Garden Settings / Control Plane.
2. Crash ResizeObserver : non retesté dans cette session.
3. Perte orgId / flash login : **corrigé par PR #6, prouvé au navigateur (2b).**
4. Upload Storage privé : **prouvé côté test (3b)** ; absence côté opérateur non prouvée (connexion déclinée).
5. Fausses métriques mobile : **corrigées par PR #6, prouvées au navigateur (2d).**
6. Panneau Cerritos-HoloDeck : non retesté dans cette session.

**Fusion :** PR #6 fusionnée le 2026-12-02 à 19:11 EST — merge `2015dbe4385afcfeaefa69bc4a3f014b84e3298b` (2 parents : `6267cae` + `ef4b242`, vrai merge) ; arbre du merge identique à celui du commit retesté ; CI « verify » verte sur `ef4b242` avant fusion ; déploiement Vercel du nouvel HEAD en success. PR #1 tête : `2015dbe` (656 commits, brouillon).

**Gate Day 1 : toujours OPEN — non fermé.** Restes : contrôle d'absence côté opérateur (une saisie Google du Capitaine suffit) ; sauvegarde/restauration non démontrée ; compte Day1 d'origine toujours sans connexion utilisable, non réinitialisé ; anomalies restantes (sidebar Tenant context, divergence projection/structure, persona AK, caveats de gouvernance affichés).

## Promotion production — 2026-12-02 (PR #6, PR #3, PR #1 fusionnées)

Sur ordre du Capitaine (« Si vous ne fusionner pas le PR, comment vous voulez que le projet avance? »), les trois PR ouvertes ont été fusionnées le 2026-12-02 au soir, chacune après vérification à l'API :

- **PR #6** (19:11 EST) : merge `2015dbe4385afcfeaefa69bc4a3f014b84e3298b` (2 parents : `6267cae` + `ef4b242`) ; arbre identique au commit retesté ; CI « verify » verte sur `ef4b242` ; Vercel success.
- **PR #3 Madinat** (19:33 EST) : base re-ciblée `main` → foundation ; patch `sandbox="allow-scripts allow-same-origin"` sur l'iframe (`2417ba1`) ; politique d'embedding du déploiement Madinat vérifiée (aucun `X-Frame-Options` ni `frame-ancestors` bloquant) ; branche mise à jour avec foundation (`693637c`) après un premier échec CI sur l'ancien arbre `main` (`npm ci` : lockfile désynchronisé — défaut préexistant de la branche, pas du patch) ; CI « verify » verte sur l'arbre fusionné, Vercel success ; merge `ceffe3637148f271dc90644b5a08ce14e3fa2f2a` (2 parents : `1984ee1` + `693637c`).
- **PR #1** (promotion, 19:35 EST) : CI « verify » verte sur la tête foundation `ceffe36`, Vercel success, marquée prête puis fusionnée sur `main` : merge `89e1d5bf0bfd7cabe7eb0fa88c0151ba5dd94076` (2 parents : `631bfb5` + `ceffe36`, 664 commits) ; arbre du merge identique à `ceffe36` ; déploiement Vercel production en success (`FouRWKp2tkWbo9scBR5ZsQBakzZG`) ; la production sert le nouveau build (`Last-Modified` 2026-12-03T00:39:50Z).
- **Issue #4 fermée** (défaut production `omk_internal`) avec les preuves ci-dessus et la limite honnête : vérification authentifiée du Garden Dashboard en production encore à faire.

**Gate Day 1 : toujours OPEN — non fermé.** La promotion met en production le code prouvé par la porte P1 et le retest ; elle ne ferme pas Day 1. Restes inchangés : contrôle d'absence côté opérateur (3b, une saisie Google du Capitaine — même session que la vérification production authentifiée) ; sauvegarde/restauration non démontrée (étapes 8–9 P1) ; compte Day1 d'origine sans connexion utilisable ; anomalies résiduelles (sidebar Tenant context, divergence projection/structure, persona AK codé en dur, P0 #2 ResizeObserver et P0 #6 Cerritos non retestés, P1 gelés).
