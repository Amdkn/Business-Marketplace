/**
 * App — Marketplace product entry point.
 *
 * Auth remains the inherited Supabase gate for this foundation pass.
 * After authentication, the Marketplace Control Plane is the primary
 * experience. The inherited Business Office 3-surface runtime remains
 * available as a separate workspace surface.
 */
import { useEffect, useState } from 'react';
import { Desktop } from './components/Desktop';
import { ThemeApplier } from './lib/themes/ThemeApplier';
import { AuthPage } from './apps/auth/AuthPage';
import { OAuthCallback } from './apps/auth/OAuthCallback';
import { supabase } from './lib/supabase';
import type { TenantLevel } from './lib/authProviders';
import { MarketplaceControlPlane } from './apps/control-plane/MarketplaceControlPlane';
import { useTenantStore, TENANT_DEMO_COACH } from './stores/tenant.store';
import { useCmsStore } from './lib/cms/cms.store';
import { canRestoreOffice, type OfficeScope } from './lib/auth/office-resume';
import { useShellStore } from './stores/shell.store';

type AuthMode = 'pending' | 'supabase' | 'demo';
type ProductSurface = 'control-plane' | 'business-office';

const AUTH_BOOT_KEY = 'aspace-marketplace:auth:v1';

interface AuthBootState {
  mode: AuthMode;
  level: TenantLevel;
  email?: string;
}

function isOAuthCallbackPath(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.pathname.toLowerCase().startsWith('/auth/callback');
}

function demandeLaPorte(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).has('auth');
}

function readBootState(): AuthBootState {
  if (typeof window === 'undefined') return { mode: 'pending', level: 'architect' };
  if (demandeLaPorte()) {
    try { window.localStorage.removeItem(AUTH_BOOT_KEY); } catch { /* navigation privee */ }
    return { mode: 'pending', level: 'architect' };
  }
  try {
    const brut = window.localStorage.getItem(AUTH_BOOT_KEY);
    if (!brut) return { mode: 'pending', level: 'architect' };
    const parsed = JSON.parse(brut) as Partial<AuthBootState>;
    if (parsed.mode === 'demo') return { mode: 'demo', level: 'demo' };
    return { mode: 'pending', level: 'architect' };
  } catch {
    return { mode: 'pending', level: 'architect' };
  }
}

function writeBootState(state: AuthBootState): void {
  if (typeof window === 'undefined') return;
  try { window.localStorage.setItem(AUTH_BOOT_KEY, JSON.stringify(state)); } catch { /* quota / private mode */ }
}

async function ensureTenantProvisioned(): Promise<void> {
  const { data: organizationResult, error: organizationError } = await supabase.functions.invoke<{
    data?: Array<{ id: string; name: string }>;
  }>('marketplace-api', { body: { action: 'list_organizations' } });
  if (organizationError) throw new Error(`Unable to resolve organization memberships: ${organizationError.message}`);

  const organizations = organizationResult?.data ?? [];
  // Multiple organizations and workspaces are valid. The Workspaces view
  // owns explicit selection; this boot helper must never block that surface.
  if (organizations.length > 1) return;

  if (organizations.length === 0) {
    const { data: userResult, error: userError } = await supabase.auth.getUser();
    if (userError || !userResult.user) throw new Error('Authenticated user could not be resolved for tenant onboarding.');
    const metadata = userResult.user.user_metadata ?? {};
    const fullName = [metadata.first_name, metadata.last_name]
      .filter((value): value is string => typeof value === 'string' && value.trim().length > 0)
      .join(' ')
      .trim();
    const emailPrefix = userResult.user.email?.split('@')[0] ?? 'My';
    const organizationName = typeof metadata.organization_name === 'string' && metadata.organization_name.trim()
      ? metadata.organization_name.trim()
      : `${fullName || emailPrefix} Workspace`;

    const { data: provisioned, error: provisionError } = await supabase.functions.invoke<{
      data?: { organization?: { id?: string }; workspace?: { id?: string } };
    }>('marketplace-api', {
      body: { action: 'create_tenant', organization_name: organizationName },
    });
    if (provisionError) throw new Error(`Tenant onboarding failed: ${provisionError.message}`);
    if (!provisioned?.data?.organization?.id || !provisioned?.data?.workspace?.id) {
      throw new Error('Tenant onboarding did not return both an organization and a workspace.');
    }
    const { error: refreshError } = await supabase.auth.refreshSession();
    if (refreshError) throw new Error(`Tenant was created but the session could not be refreshed: ${refreshError.message}`);
    return;
  }

  const organization = organizations[0];
  const { data: workspaceResult, error: workspaceError } = await supabase.functions.invoke<{
    data?: Array<{ id: string; workspace_status: string }>;
  }>('marketplace-api', {
    body: { action: 'list_workspaces', organization_id: organization.id },
  });
  if (workspaceError) throw new Error(`Unable to resolve workspace memberships: ${workspaceError.message}`);
  const workspaces = workspaceResult?.data ?? [];
  if (workspaces.length === 0) {
    const { data: created, error: createError } = await supabase.functions.invoke<{
      data?: { id?: string };
    }>('marketplace-api', {
      body: {
        action: 'create_workspace',
        organization_id: organization.id,
        workspace_key: 'main',
        name: 'Main Workspace',
        description: 'Default workspace provisioned during account onboarding.',
      },
    });
    if (createError) throw new Error(`Default workspace provisioning failed: ${createError.message}`);
    if (!created?.data?.id) throw new Error('Default workspace provisioning returned no workspace identifier.');
  }
  // More than one active workspace is valid. Do not choose one silently:
  // the Workspaces view exposes the explicit organization/workspace selector.
}

const OFFICE_RESUME_KEY = 'aspace-marketplace:office-resume:v1';

function readOfficePreference(): string | null {
  try { return window.sessionStorage.getItem(OFFICE_RESUME_KEY); } catch { return null; }
}
function rememberOffice(scope: OfficeScope | null): void {
  try {
    if (scope) window.sessionStorage.setItem(OFFICE_RESUME_KEY, JSON.stringify(scope));
    else window.sessionStorage.removeItem(OFFICE_RESUME_KEY);
  } catch { /* navigation preference only */ }
}
async function verifiedOfficeScope(): Promise<OfficeScope | null> {
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) return null;
  const { data, error } = await supabase.schema('identity').rpc('get_current_workspace_context');
  if (error) return null;
  if (Array.isArray(data) && data.length !== 1) return null;
  const context = Array.isArray(data) ? data[0] : data;
  if (!context?.organization_id || !context?.workspace_id) return null;
  const { data: current } = await supabase.auth.getSession();
  if (current.session?.user.id !== userData.user.id) return null;
  return { userId: userData.user.id, organizationId: context.organization_id as string, workspaceId: context.workspace_id as string };
}
async function prepareCms(): Promise<void> {
  await useTenantStore.getState().bootstrap();
  const tenantId = useTenantStore.getState().activeTenantId;
  useCmsStore.getState().setTenant(tenantId);
  await useCmsStore.getState().seedFor(tenantId);
}

export default function App() {
  const [boot, setBoot] = useState<AuthBootState>(() => readBootState());
  const [surface, setSurface] = useState<ProductSurface>('control-plane');
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const { data: authSubscription } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT' && !cancelled) {
        rememberOffice(null);
        setSurface('control-plane');
        setBoot({ mode: 'pending', level: 'architect' });
        setCheckingSession(false);
      }
    });
    void (async () => {
      try {
        if (isOAuthCallbackPath()) return;
        const { data } = await supabase.auth.getSession();
        if (cancelled) return;
        if (!data.session) {
          rememberOffice(null);
          if (readBootState().mode === 'demo') {
            await useTenantStore.getState().switchTenant(TENANT_DEMO_COACH);
            await useCmsStore.getState().seedFor(TENANT_DEMO_COACH);
          }
          return;
        }
        await ensureTenantProvisioned();
        await prepareCms();
        const scope = await verifiedOfficeScope();
        const { data: restoredSession } = await supabase.auth.getSession();
        if (cancelled || restoredSession.session?.user.id !== data.session.user.id) return;
        if (scope && scope.userId === data.session.user.id && useTenantStore.getState().activeTenantId === scope.organizationId && canRestoreOffice(readOfficePreference(), scope)) {
          useShellStore.getState().toggleSaasOverlay(true);
          setSurface('business-office');
        } else {
          rememberOffice(null);
          setSurface('control-plane');
        }
        setBoot({ mode: 'supabase', level: 'architect', email: data.session.user.email ?? undefined });
      } catch {
        // Never grant a surface using a failed identity check.
        if (!cancelled) { rememberOffice(null); setBoot({ mode: 'pending', level: 'architect' }); }
      } finally {
        if (!cancelled) setCheckingSession(false);
      }
    })();
    return () => { cancelled = true; authSubscription.subscription.unsubscribe(); };
  }, []);

  const openOffice = async (): Promise<void> => {
    if (boot.mode === 'demo') {
      useShellStore.getState().toggleSaasOverlay(true);
      setSurface('business-office');
      return;
    }
    try {
      const scope = await verifiedOfficeScope();
      if (!scope) throw new Error('An active, unique workspace is required to open Business Office.');
      await prepareCms();
      const confirmed = await verifiedOfficeScope();
      if (!canRestoreOffice(JSON.stringify(scope), confirmed) ||
          useTenantStore.getState().activeTenantId !== scope.organizationId) throw new Error('Workspace changed during navigation.');
      rememberOffice(scope);
      useShellStore.getState().toggleSaasOverlay(true);
      setSurface('business-office');
    } catch (err) {
      rememberOffice(null);
      useShellStore.getState().addToast({ source: 'auth', type: 'error', message: err instanceof Error ? err.message : 'Workspace unavailable' });
    }
  };

  const handleAuthenticated = async (session: { mode: 'supabase' | 'demo'; level: TenantLevel; email?: string }): Promise<void> => {
    const next: AuthBootState = {
      mode: session.mode === 'demo' ? 'demo' : 'supabase',
      level: session.level,
      email: session.email,
    };
    rememberOffice(null);
    writeBootState(next);
    if (next.mode === 'supabase') {
      try {
        await ensureTenantProvisioned();
        await prepareCms();
        setSurface('control-plane');
        setBoot(next);
      } catch (reason) {
        const message = reason instanceof Error ? reason.message : 'Tenant onboarding failed.';
        useShellStore.getState().addToast({ source: 'auth', type: 'error', message });
        setBoot({ mode: 'pending', level: 'architect' });
      }
      return;
    }
    await useTenantStore.getState().switchTenant(TENANT_DEMO_COACH);
    await useCmsStore.getState().seedFor(TENANT_DEMO_COACH);
    setSurface('control-plane');
    setBoot(next);
  };

  return (
    <>
      <ThemeApplier />
      {isOAuthCallbackPath() ? (
        <OAuthCallback />
      ) : checkingSession ? (
        <div role="status" className="fixed inset-0 grid place-items-center bg-stone-50 text-slate-600">Vérification de la session et du workspace…</div>
      ) : boot.mode === 'pending' ? (
        <AuthPage onAuthenticated={handleAuthenticated} />
      ) : surface === 'business-office' ? (
        <>
          <Desktop />
          <button
            type="button"
            onClick={() => { rememberOffice(null); setSurface('control-plane'); }}
            style={{ position: 'fixed', zIndex: 100000, top: 12, right: 16, padding: '9px 13px', borderRadius: 8, border: '1px solid #526354', background: '#17231d', color: '#eaf2e3', fontSize: 11, fontWeight: 700, cursor: 'pointer', boxShadow: '0 8px 24px #0003' }}
          >
            ← Business Marketplace
          </button>
        </>
      ) : (
        <MarketplaceControlPlane onOpenOffice={() => void openOffice()} />
      )}
    </>
  );
}
