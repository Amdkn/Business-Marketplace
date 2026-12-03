import { ExternalLink, Globe2, LayoutDashboard, Monitor, ShieldCheck } from 'lucide-react';
import { useShellStore } from '../../stores/shell.store';

/**
 * Madinat — the 3D spatial projection of A'Space Marketplace.
 *
 * Deliberately keeps the existing React 18 / R3F 8 world isolated from the
 * React 19 Marketplace shell. No cross-origin credentials or tenant data
 * are forwarded. The 3D world's own Garden/Desktop previews are NOT the
 * Marketplace's authoritative 1D and 2D interfaces.
 *
 * See docs/architecture/madinat-3d-integration.md for the migration contract.
 */
export const MADINAT_WORLD_URL = 'https://madinat-aspace-solarpunk-aeyw.vercel.app/';

export function MadinatWorldApp() {
  const openApp = useShellStore((state) => state.openApp);
  const closeApp = useShellStore((state) => state.closeApp);

  return (
    <div className="flex h-full min-h-0 w-full flex-col bg-[#07151a] text-white">
      <header className="flex flex-wrap items-center gap-2 border-b border-white/15 bg-[#101f25] px-3 py-2">
        <div className="mr-auto flex items-center gap-2">
          <Globe2 className="h-5 w-5 text-emerald-300" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold">A'Space · Cité 3D</p>
            <p className="text-xs text-white/65">Madinat · projection spatiale expérimentale</p>
          </div>
        </div>
        <button
          type="button"
          className="rounded-md border border-white/25 px-3 py-1.5 text-xs hover:bg-white/10"
          onClick={() => openApp('dashboard', 'Dashboard')}
        >
          <LayoutDashboard className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
          1D · Dashboard
        </button>
        <button
          type="button"
          className="rounded-md border border-white/25 px-3 py-1.5 text-xs hover:bg-white/10"
          onClick={() => closeApp('madinat-world')}
        >
          <Monitor className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
          2D · Bureau
        </button>
        <a
          className="rounded-md bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
          href={MADINAT_WORLD_URL}
          target="_blank"
          rel="noopener noreferrer"
        >
          <ExternalLink className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
          Plein écran 3D
        </a>
      </header>

      <div className="relative min-h-0 flex-1">
        <iframe
          title="Madinat A'Space · monde GTA Solarpunk"
          src={MADINAT_WORLD_URL}
          className="h-full w-full border-0"
          allow="fullscreen; gamepad"
          sandbox="allow-scripts allow-same-origin"
          referrerPolicy="no-referrer"
        />
      </div>

      <footer className="flex items-center gap-2 border-t border-white/15 bg-[#101f25] px-3 py-1.5 text-xs text-white/65">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        Moteur 3D isolé · pas de session ni de données tenant transmises.
        Si l'intégration est refusée par le navigateur, utiliser « Plein écran 3D ».
      </footer>
    </div>
  );
}
