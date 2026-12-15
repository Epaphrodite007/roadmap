import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { createDb, type RoadmapDB } from '@/db/db'
import { newId } from '@/domain/ids'
import { seedIfEmpty } from '@/seed/seed'
import VoyagePage from './VoyagePage'

async function setup() {
  const database: RoadmapDB = createDb('test-' + newId())
  await seedIfEmpty(database, new Date(2026, 11, 15))
  render(
    <MemoryRouter>
      <VoyagePage database={database} today="2026-12-15" />
    </MemoryRouter>,
  )
  await screen.findByTestId('voyage')
  return database
}

describe('VoyagePage', () => {
  it('ouvre sur la phase en cours, avec son objectif, ses dates et le compte à rebours', async () => {
    await setup()
    const content = document.getElementById('v-content')!
    await waitFor(() => expect(within(content).getByText('Phase 1')).toBeInTheDocument())
    expect(within(content).getByText('En cours')).toBeInTheDocument()
    expect(within(content).getAllByText(/Consolider les fondamentaux/).length).toBeGreaterThan(0)
    expect(screen.getByText('J-168 avant le stage')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Phase précédente' })).toBeDisabled()
    expect(screen.getByRole('link', { name: "Revenir à la vue d'ensemble" })).toBeInTheDocument()
  })

  it('montre les six phases dans la vue d’ensemble', async () => {
    await setup()
    const grid = document.getElementById('v-grid')!
    await waitFor(() => expect(within(grid).getAllByRole('button')).toHaveLength(6))
    expect(within(grid).getByText('Phase 6')).toBeInTheDocument()
  })

  it('cocher un objectif de la semaine l’enregistre', async () => {
    const database = await setup()
    const sheet = screen.getByRole('dialog', { name: 'Cette semaine', hidden: true })
    const first = await within(sheet).findAllByRole('button', { pressed: false, hidden: true })
    const label = first[0].textContent ?? ''
    await userEvent.click(first[0])
    await waitFor(async () => {
      const rows = await database.weeklyObjectives.toArray()
      expect(rows.find((o) => label.includes(o.label))?.done).toBe(true)
    })
  })
})
