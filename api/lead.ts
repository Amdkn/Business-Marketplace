// api/lead.ts
// POST /api/lead : enregistre une demande de la landing publique dans
// Supabase (public.landing_leads, insertion seule pour anon). La landing
// n'affiche une confirmation que si cette fonction rend 201 avec une reference.
import { randomUUID } from 'node:crypto'
import { versNode } from './_agent/adapt.js'

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  })
}

function champ(v: unknown, min: number, max: number): string | null {
  if (typeof v !== 'string') return null
  const t = v.trim()
  return t.length >= min && t.length <= max ? t : null
}

export async function gestionnaire(request: Request): Promise<Response> {
  if (request.method !== 'POST') return json(405, { error: 'Méthode non autorisée.' })

  let body: Record<string, unknown>
  try {
    const brut = await request.text()
    if (brut.length > 8_000) return json(413, { error: 'Demande trop volumineuse.' })
    body = JSON.parse(brut) as Record<string, unknown>
  } catch {
    return json(400, { error: 'Corps JSON invalide.' })
  }

  // Champ piège : invisible pour un humain, rempli par les robots.
  if (typeof body.website === 'string' && body.website.trim() !== '') {
    return json(400, { error: 'Demande rejetée.' })
  }

  const fullName = champ(body.fullName, 2, 120)
  const email = champ(body.email, 5, 254)
  const company = champ(body.company, 2, 160)
  const plan = champ(body.plan, 1, 40)
  const notes = body.notes == null || body.notes === '' ? null : champ(body.notes, 1, 2000)
  if (!fullName || !email || !EMAIL.test(email) || !company || !plan || (body.notes && notes === null)) {
    return json(400, { error: 'Champs invalides.' })
  }

  const url = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL
  const key = process.env.SUPABASE_ANON_KEY ?? process.env.VITE_SUPABASE_ANON_KEY
  if (!url || !key) return json(503, { error: 'Réception des demandes indisponible.' })

  const id = randomUUID()
  const reponse = await fetch(`${url.replace(/\/$/, '')}/rest/v1/landing_leads`, {
    method: 'POST',
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal',
    },
    body: JSON.stringify({ id, full_name: fullName, email, company, plan, notes, source: 'landing' }),
  })
  if (reponse.status !== 201) {
    // Le frein de la base (trigger landing_leads_throttle) leve P0001.
    const detail = (await reponse.json().catch(() => null)) as { code?: string } | null
    if (detail?.code === 'P0001') {
      return json(429, { error: 'Trop de demandes. Réessayez plus tard.' })
    }
    return json(502, { error: 'La demande n’a pas pu être enregistrée.' })
  }
  return json(201, { reference: `LEAD-${id.slice(0, 8).toUpperCase()}` })
}

export default versNode(gestionnaire)
