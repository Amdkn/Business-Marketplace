# VPM sovereign projection — execution handoff

Date: 2026-12-02. Scope: Marketplace itself (ENT-001); operator ASPACE / garden. Never Liberty Ride or the external Day1 tenant.

## Delivered and verified in the existing cloud project

- Migration `20261202095136_vpm_projection_registry.sql`: four private integration tables (batches, objects, edges, heads), scoped foreign keys, RLS, least-privilege server grants, deterministic SHA-256, immutable historical snapshots through the capture function, expected-head CAS and transaction lock.
- Migration `20261202095445_vpm_projection_gateway_read.sql`: server-only read requiring active organization AND workspace membership, active Marketplace operator scope. No browser direct access.
- Real Airtable capture from all 15 Work Graph tables: **103 objects, 69 links**, no unresolved links or duplicate identities. Source base `appN7faLIhkZB676s`.
- Current cloud receipt: batch `4c67dd77-8e93-45d0-bd74-723a6610a886`; SHA-256 `395580b394177ea4363fadbdb363d03aa363aacdfea996915d49d8c061fd2964`. Exact replay returned changed=false and same batch/hash. SQL read-back counted 103/69 and one batch.
- Hosted SQL regression suites `vpm_projection_registry.sql` (8 assertions) and `vpm_projection_read.sql` (6 assertions): PASS. Cross-tenant write/read, mismatched scope, unknown actor, stale head and dangling edge rejected; no persistent probe rows.
- Normalization helper `scripts/vpm-projection-normalize.mjs`: allowlisted attributes and relation types, stable logical IDs, rejects duplicate/missing/broken/invalid source input. Seven pure JS assertions passed when the helper was authored; standalone check `node scripts/vpm-projection-normalize.check.mjs` committed, not run via repository CI in this session.
- Marketplace gateway action `get_vpm_projection` committed, reads authenticated actor from session and uses the private reader. Not deployed, not browser-tested.
- Security advisor: informational RLS-no-policy findings on the four deliberately server-only tables; pre-existing Auth leaked-password protection warning remains. See https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection.

## Canonical boundaries

Airtable is the planning graph, ClickUp owns tactical status, Notion owns knowledge, historical Sheets carries source definitions and calculations, Supabase owns transactional state, GitHub owns code. Snapshots retain source status as observation, never as an agent deployment, payment, approved decision or measured DEAL gain. Current capture used Composio reads and native Supabase SQL; this is not a scheduled runtime sync. No external tenant data, runtime principals, operational tasks, financial records or Sheets cells were changed.

For subsequent captures: read the current head hash before fetching, fetch every table and all pages, validate against the normalizer, compare a second read if concurrent source edits are possible, call capture with the observed expected head (null only for initial creation). Same content is a no-op. On 40001, re-read and reconcile rather than force a write. No direct delete, no automatic source-status promotion. Use a secure server-side connection only. Do not assume the ChatGPT/Composio connector credentials are available to the deployed app.

## Remaining release gates

1. Establish actual provider connection/manifest for Airtable in the existing adapter engine (no active native Airtable manifest observed); implement and test continuous/durable jobs, with receipts, backoff and source drift checks.
2. Wire ClickUp task status read and Google Sheets output projection to explicit attribute authority. Test real source-to-destination writes/readback with no duplicate records. No autonomous writes to finance or agent records.
3. Deploy the gateway code only after compile/CI and browser scope checks; make a shared read model for Garden 1D, Desktop 2D and Madinat 3D. No credentials passed to 3D iframe; no mocked financial metrics.
4. Reconcile PR #3 (based on legacy main) with foundation PR #1 before deployment. Do not merge old main and foundation indiscriminately. Issue #4 legacy omk_internal production defect remains open; check the exact deployed commit and real Dashboard readback. No Day 1 closure without end-to-end authenticated two-tenant browser tests.
5. Phase 1 planning remains active. No claims of actual DEAL Net gains, sales, staffed owners or completed VPM tasks.

Sources: https://airtable.com/appN7faLIhkZB676s ; https://app.notion.com/p/42a17d81b05b81448d78d67c3944422a ; https://docs.google.com/spreadsheets/d/1u_d0lFiq7DCsvnohvZjW4tgenc8lX-9KOCCixfnjHQo/edit ; https://drive.google.com/drive/folders/1AXhPQt_J50NqT7k9qsXgorqgoPg2eOr7 ; https://supabase.com/dashboard/project/swegnrvaxxgfrnshdpxx .
