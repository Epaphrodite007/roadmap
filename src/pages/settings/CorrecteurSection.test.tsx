import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { createDb } from '@/db/db'
import { getCorrecteurConfig } from '@/db/repo/evaluation'
import { newId } from '@/domain/ids'
import { seedIfEmpty } from '@/seed/seed'
import CorrecteurSection from './CorrecteurSection'

async function setup(fetchImpl?: typeof fetch) {
  const database = createDb('test-' + newId())
  await seedIfEmpty(database, new Date(2026, 11, 15))
  render(<CorrecteurSection database={database} fetchImpl={fetchImpl} />)
  await screen.findByLabelText('Adresse du correcteur')
  return database
}

const sante = (body: unknown, status = 200) =>
  vi.fn(async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch

describe('CorrecteurSection', () => {
  it('Enregistrer stocke adresse et jeton dans la base locale ; le jeton est masqué puis affichable', async () => {
    const database = await setup()
    const jeton = screen.getByLabelText('Jeton du correcteur')
    expect(jeton).toHaveAttribute('type', 'password')
    await userEvent.type(screen.getByLabelText('Adresse du correcteur'), '{Control>}a{/Control}http://127.0.0.1:7357')
    await userEvent.type(jeton, 'abc123')
    await userEvent.click(screen.getByRole('button', { name: 'Afficher' }))
    expect(jeton).toHaveAttribute('type', 'text')
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
    await waitFor(async () => expect(await getCorrecteurConfig(database)).toEqual({ url: 'http://127.0.0.1:7357', token: 'abc123' }))
  })

  it('Tester la connexion : isolation false → message « exécution de code bloquée »', async () => {
    await setup(sante({ correcteur: '1.0', isolation: false, outils: { gcc: '15.1' } }))
    await userEvent.type(screen.getByLabelText('Jeton du correcteur'), 'abc')
    await userEvent.click(screen.getByRole('button', { name: 'Tester la connexion' }))
    expect(await screen.findByText(/Inactive — l’exécution de code est bloquée/)).toBeInTheDocument()
    expect(screen.getByText(/Connecté/)).toBeInTheDocument()
  })

  it('Tester la connexion : isolation active → Connecté, Active et versions des outils', async () => {
    await setup(sante({ correcteur: '1.0', isolation: true, outils: { gcc: '15.1' } }))
    await userEvent.type(screen.getByLabelText('Jeton du correcteur'), 'abc')
    await userEvent.click(screen.getByRole('button', { name: 'Tester la connexion' }))
    expect(await screen.findByText(/Connecté/)).toBeInTheDocument()
    expect(screen.getByText(/Isolation : Active/)).toBeInTheDocument()
    expect(screen.getByText(/gcc 15\.1/)).toBeInTheDocument()
  })

  it('Tester la connexion : correcteur arrêté et jeton refusé → messages en français', async () => {
    const down = (async () => { throw new TypeError('Failed to fetch') }) as unknown as typeof fetch
    await setup(down)
    await userEvent.type(screen.getByLabelText('Jeton du correcteur'), 'abc')
    await userEvent.click(screen.getByRole('button', { name: 'Tester la connexion' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/npm run correcteur/)
  })

  it('jeton refusé (401)', async () => {
    await setup(sante({ erreur: 'jeton' }, 401))
    await userEvent.type(screen.getByLabelText('Jeton du correcteur'), 'mauvais')
    await userEvent.click(screen.getByRole('button', { name: 'Tester la connexion' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/Jeton refusé/)
  })

  it('le jeton n’est jamais écrit dans la console', async () => {
    const spies = (['log', 'info', 'warn', 'error'] as const).map((m) => vi.spyOn(console, m).mockImplementation(() => {}))
    await setup(sante({ correcteur: '1.0', isolation: true, outils: {} }))
    await userEvent.type(screen.getByLabelText('Jeton du correcteur'), 'secret-xyz')
    await userEvent.click(screen.getByRole('button', { name: 'Tester la connexion' }))
    await screen.findByText(/Connecté/)
    for (const s of spies) expect(JSON.stringify(s.mock.calls)).not.toContain('secret-xyz')
    spies.forEach((s) => s.mockRestore())
  })
})
