import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import './lib/app-discovery'; // side-effect: registers all apps before first render
// (file extension is .tsx, resolved by Vite at build time)
import { initObservability } from './lib/observability';
import { initWindowOpenTracker } from './lib/windowOpenTracker';
import { maybeUseSupabaseMembershipBackend } from './lib/auth/backend.supabase';
import App from './App';

initObservability();
initWindowOpenTracker();

// Brancher le backend memberships Supabase reel si la config est OK.
// Si supabase n'est pas configure, le backend in-memory par defaut reste
// en place (mode demo). Voir _briefs/2026-08-15_MEMBERSHIPS/.
const supabaseMembershipsActive = maybeUseSupabaseMembershipBackend();
if (supabaseMembershipsActive) {
  // eslint-disable-next-line no-console
  console.info('[memberships] backend Supabase actif');
} else {
  // eslint-disable-next-line no-console
  console.info('[memberships] backend in-memory (Supabase non configure)');
}

// Tenant and CMS initialization is owned by App after session verification.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
