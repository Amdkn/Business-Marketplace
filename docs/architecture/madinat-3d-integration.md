# Madinat — 3D projection integration contract

Status: **integration slice**, not a source-code merger or completed transactional integration.
Canonical Marketplace repository: `Amdkn/Business-Marketplace` (`main`).
3D world source: `Amdkn/madinat-aspace-solarpunk` (`master`).
3D deployed experience: https://madinat-aspace-solarpunk-aeyw.vercel.app/
Marketplace deployed experience: https://business-marketplace-dun.vercel.app/

## Experience hierarchy

- **1D — Dashboard / Digital Garden**: actionable state, KPI, approvals, data.
- **2D — Web Desktop**: multi-window apps and operational interfaces.
- **3D — Madinat A'Space**: spatial simulation and navigational/metaphoric interfaces.
- All three are projections of one Marketplace economy and one tenant-aware control plane; none is an independent source of transactional truth.

## Vercel / GitHub boundary

Vercel is the **experience/deployment heart of Phase 2**, paired with GitHub (code and contracts) and Supabase (identity, authoritative state and RLS). It is not a data authority. Google Workspace belongs in Phase 3 as an active **creation, collaboration and archival** environment, not an archive-only afterthought. Phase 1 Shadow Trio (Notion/Airtable/ClickUp) is disposable projection tooling, not the canonical OS.

The initial integration uses a registered Web Desktop app to display the external Madinat deployment in an iframe, with an explicit separate-window fallback. It DOES NOT copy the 3D repo into Marketplace, assert iframe compatibility, synchronize state, forward credentials, or map gameplay to real financial activity. It preserves an isolated React 18 / @react-three/fiber 8 runtime while Marketplace is React 19; a direct import would require compatibility work and build verification.

## Migration requirements before declaring 3D native

1. Verify iframe policy (CSP frame-ancestors / X-Frame-Options), keyboard focus, accessibility and mobile performance against the deployed site.
2. Introduce a versioned event contract (`open_workspace`, `open_department`, `request_approval`, `navigate_to_record`) with explicit allowed origins. Validate all postMessage payloads; never send session tokens or secrets.
3. Model spatial actors, departments, permissions, activities and mission status in Supabase using workspace-scoped IDs and RLS. The city is a **view**, not a parallel data store. No mock balance may look like real money.
4. Harmonize React, R3F, drei, Three.js and asset loading before moving the 3D engine into the Marketplace build; exercise integration/CI and real deployments.
5. Make real 1D/2D/3D navigation parity and multi-tenant isolation part of release gates, with browser evidence and readback.
6. Archive external reference documents in Google Workspace with source IDs, version, provenance, supersession state and links; retain originals.

## Current defect from user-provided production screenshot

Garden Dashboard displays `[agents] Invalid schema: omk_internal` at business-marketplace-dun.vercel.app. This is a **real observed blocker**; it is not fixed by adding Madinat. Trace the `agents` read path, deployed API/schema configuration and Supabase migrations/RLS. Remove obsolete OMK schema references only after identifying the canonical replacement and testing data compatibility. Re-test the deployed dashboard and other Garden sections. Do not report closure from an untouched screenshot.

## Source lineage

- Madinat README: https://github.com/Amdkn/madinat-aspace-solarpunk
- Business Marketplace: https://github.com/Amdkn/Business-Marketplace
- A'Space anthology registry: https://docs.google.com/document/d/1oAFn-NRunpmzJyjjYRHddb30lXcdejdX5XPdULcj_zU/edit
- A'Space OS V5: https://docs.google.com/document/d/1OafeOg_NtnQNiFh3SPutScfMKIEGCpq4Hl4SQlUOy70/edit
- LD01 Liberty Ride archive root: https://drive.google.com/drive/folders/1TJ_msr26XnDKJwVKpd2R5oRZEiANCz54

No external project (including Liberty Ride) is Marketplace's exclusive dogfooding client. The first client of Marketplace is **Marketplace itself**.

## Google Workspace archive registry (read-back verified)

- MP-CORE source registry, 2026-12-01: https://docs.google.com/document/d/13UhPm4UllaMNMmP1sHaVVgHgECA44mbuIFxv5h1kOdM/edit
- Garden schema blocker: https://github.com/Amdkn/Business-Marketplace/issues/4
- The registry is in the Marketplace LD01 project instance; V4–V5 and Liberty Ride originals remain in their source folders.
