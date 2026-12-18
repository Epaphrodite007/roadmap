import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { createDb, type RoadmapDB } from '@/db/db'
import { stamp } from '@/db/repo/base'
import { listCompetencies } from '@/db/repo/evaluation'
import { createTask } from '@/db/repo/tasks'
import type { CompetencyHistoryEntry } from '@/domain/types'
import type { CompetencyStatus } from '@/engine/types'
import { newId } from '@/domain/ids'
import { seedEvaluationContent } from '@/evaluation/seedEvaluation'
import { seedIfEmpty } from '@/seed/seed'
import Dashboard from './Dashboard'

async function setup() {
  const database: RoadmapDB = createDb('test-' + newId())
  await seedIfEmpty(database, new Date(2026, 11, 15))
  // Le préchargement du mardi 15/12 n'a aucune tâche à cette date (la première est le 17/12) : on en ajoute une.
  await createTask({ title: 'Relire les notes de la semaine', dueDate: '2026-12-15', priority: 'HAUTE' }, database)
  render(
    <MemoryRouter>
      <Dashboard database={database} today="2026-12-15" />
    </MemoryRouter>,
  )
  return database
}

describe('Dashboard', () => {
  it('affiche profil, compte à rebours, phase, objectif, tâches du jour, compétences et suggestion d’export', async () => {
    await setup()
    expect(await screen.findByText('Bonjour, Epaphrodite')).toBeInTheDocument()
    expect(screen.getByText('J-168')).toBeInTheDocument()
    expect(screen.getByText('Phase 1')).toBeInTheDocument()
    expect(screen.getByText('Consolider les fondamentaux')).toBeInTheDocument()
    expect(screen.getByText(/Obtenir un stage informatique en France/)).toBeInTheDocument()
    expect(screen.getByText('Préparation 2027')).toBeInTheDocument()
    const today = screen.getByRole('region', { name: 'Tâches du jour' })
    expect(within(today).getAllByRole('checkbox').length).toBeGreaterThanOrEqual(1)
    const skills = screen.getByRole('region', { name: 'Compétences à travailler' })
    expect(within(skills).getAllByRole('link')).toHaveLength(3)
    expect(screen.getByText('Exporter mes données')).toBeInTheDocument()
  })

  it('cocher une tâche la retire des tâches du jour', async () => {
    const database = await setup()
    const today = await screen.findByRole('region', { name: 'Tâches du jour' })
    const boxes = await within(today).findAllByRole('checkbox')
    const before = boxes.length
    const label = boxes[0].getAttribute('aria-label')!
    await userEvent.click(boxes[0])
    await waitFor(() => expect(within(today).queryAllByRole('checkbox')).toHaveLength(before - 1))
    expect(within(today).queryByLabelText(label)).toBeNull()
    const done = (await database.tasks.toArray()).filter((t) => t.status === 'TERMINEE')
    expect(done).toHaveLength(1)
  })

  it('l’ajout rapide crée une tâche du jour d’origine utilisateur', async () => {
    const database = await setup()
    const input = await screen.findByLabelText('Ajout rapide')
    await userEvent.type(input, 'Relire le cours de C')
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter' }))
    await waitFor(async () => {
      const t = (await database.tasks.toArray()).find((x) => x.title === 'Relire le cours de C')
      expect(t).toBeDefined()
      expect(t!.dueDate).toBe('2026-12-15')
      expect(t!.origin).toBe('utilisateur')
      expect(t!.status).toBe('A_FAIRE')
    })
    expect(await screen.findByLabelText('Relire le cours de C')).toBeInTheDocument()
    expect(input).toHaveValue('')
  })
})

describe('Dashboard — compétences démontrées', () => {
  it('vue d’ensemble affiche 0 / 7 et renvoie vers le profil', async () => {
    const database: RoadmapDB = createDb('test-' + newId())
    await seedIfEmpty(database, new Date(2026, 11, 15))
    await seedEvaluationContent(database)
    render(
      <MemoryRouter>
        <Dashboard database={database} today="2026-12-15" />
      </MemoryRouter>,
    )
    const card = await screen.findByRole('region', { name: 'Compétences démontrées' })
    expect(await within(card).findByText('0 / 7')).toBeInTheDocument()
    expect(within(card).getByRole('link', { name: /profil/i })).toHaveAttribute('href', '/evaluations/competences')
  })

  it('ne compte que les compétences au statut moteur MAITRISEE, jamais skills.level', async () => {
    const database: RoadmapDB = createDb('test-' + newId())
    await seedIfEmpty(database, new Date(2026, 11, 15))
    await seedEvaluationContent(database)
    for (const s of await database.skills.toArray()) await database.skills.put({ ...s, level: 'MAITRISE' } as typeof s)
    render(
      <MemoryRouter>
        <Dashboard database={database} today="2026-12-15" />
      </MemoryRouter>,
    )
    const card = await screen.findByRole('region', { name: 'Compétences démontrées' })
    expect(await within(card).findByText('0 / 7')).toBeInTheDocument()
  })

  async function withHistory(rows: { to: CompetencyStatus; from: CompetencyStatus | null; at: string }[]) {
    const database: RoadmapDB = createDb('test-' + newId())
    await seedIfEmpty(database, new Date(2026, 11, 15))
    await seedEvaluationContent(database)
    const [competency] = await listCompetencies(undefined, database)
    for (const r of rows) {
      await database.competencyHistory.put(
        stamp({ competencyId: competency.id, runId: null, reason: 'test', policyVersion: 1, ...r }, 'utilisateur', r.at) as CompetencyHistoryEntry,
      )
    }
    render(
      <MemoryRouter>
        <Dashboard database={database} today="2026-12-15" />
      </MemoryRouter>,
    )
    return within(await screen.findByRole('region', { name: 'Compétences démontrées' }))
  }

  it('une ligne d’historique MAITRISEE donne 1 / 7', async () => {
    const card = await withHistory([{ from: null, to: 'MAITRISEE', at: '2026-12-10T10:00:00.000Z' }])
    expect(await card.findByText('1 / 7')).toBeInTheDocument()
  })

  it('une compétence repassée de MAITRISEE à A_CONSOLIDER n’est pas comptée', async () => {
    const card = await withHistory([
      { from: null, to: 'MAITRISEE', at: '2026-12-10T10:00:00.000Z' },
      { from: 'MAITRISEE', to: 'A_CONSOLIDER', at: '2026-12-12T10:00:00.000Z' },
    ])
    expect(await card.findByText('0 / 7')).toBeInTheDocument()
  })
})
