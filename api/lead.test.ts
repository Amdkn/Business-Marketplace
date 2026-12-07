import { afterEach, describe, expect, it, vi } from 'vitest'
import { gestionnaire } from './lead'

const valide = { fullName: 'Ada Lovelace', email: 'ada@example.com', company: 'Analytical', plan: 'Pro', notes: '' }
const req = (b: unknown, method = 'POST') =>
  new Request('http://localhost/api/lead', { method, body: method === 'POST' ? JSON.stringify(b) : undefined })

describe('POST /api/lead', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs() })

  it('refuse les autres méthodes', async () => {
    expect((await gestionnaire(req(null, 'GET'))).status).toBe(405)
  })

  it('refuse les champs invalides et le champ piège', async () => {
    expect((await gestionnaire(req({ ...valide, email: 'x' }))).status).toBe(400)
    expect((await gestionnaire(req({ ...valide, website: 'spam' }))).status).toBe(400)
  })

  it('ne confirme rien sans configuration Supabase', async () => {
    vi.stubEnv('SUPABASE_URL', ''); vi.stubEnv('VITE_SUPABASE_URL', '')
    vi.stubEnv('SUPABASE_ANON_KEY', ''); vi.stubEnv('VITE_SUPABASE_ANON_KEY', '')
    expect((await gestionnaire(req(valide))).status).toBe(503)
  })

  it('rend 201 et une référence seulement si Supabase a inséré la ligne', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://x.supabase.co'); vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'anon')
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 201 }))
    vi.stubGlobal('fetch', fetchMock)
    const r = await gestionnaire(req(valide))
    expect(r.status).toBe(201)
    expect(((await r.json()) as { reference: string }).reference).toMatch(/^LEAD-[0-9A-F]{8}$/)
    expect(fetchMock.mock.calls[0][0]).toBe('https://x.supabase.co/rest/v1/landing_leads')
  })

  it('rend 429 quand le frein de la base refuse', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://x.supabase.co'); vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'anon')
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{"code":"P0001"}', { status: 400 })))
    expect((await gestionnaire(req(valide))).status).toBe(429)
  })

  it('rend 502 si Supabase refuse', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://x.supabase.co'); vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'anon')
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 401 })))
    expect((await gestionnaire(req(valide))).status).toBe(502)
  })
})
