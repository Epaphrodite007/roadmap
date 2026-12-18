import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { createDb } from '@/db/db'
import { createTask, updateTask } from '@/db/repo/tasks'
import { newId, seedId } from '@/domain/ids'
import { seedEvaluationContent } from '@/evaluation/seedEvaluation'
import { seedIfEmpty } from '@/seed/seed'
import TasksPage from './TasksPage'

const SQL = seedId('eval:assessment:sql-select')

async function setup() {
  const database = createDb('test-' + newId())
  await seedIfEmpty(database, new Date(2026, 11, 15))
  await seedEvaluationContent(database)
  return database
}

const renderPage = (database: Awaited<ReturnType<typeof setup>>) =>
  render(
    <MemoryRouter>
      <TasksPage database={database} today="2026-12-15" />
    </MemoryRouter>,
  )

describe('Tâche et épreuve liée', () => {
  it('le formulaire propose « Épreuve liée » et l’enregistre sans toucher aux dates ni au statut', async () => {
    const database = await setup()
    const task = await createTask({ title: 'Revoir SELECT', dueDate: '2026-12-16', startDate: '2026-12-15' }, database)
    renderPage(database)
    await userEvent.click(await screen.findByRole('button', { name: 'Modifier : Revoir SELECT' }))
    const select = await screen.findByLabelText('Épreuve liée')
    await waitFor(() => expect(within(select).getAllByRole('option').length).toBeGreaterThan(1))
    await userEvent.selectOptions(select, SQL)
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
    await waitFor(async () => expect((await database.tasks.get(task.id))?.assessmentId).toBe(SQL))
    const after = (await database.tasks.get(task.id))!
    expect(after.dueDate).toBe('2026-12-16')
    expect(after.startDate).toBe('2026-12-15')
    expect(after.status).toBe(task.status)
  })

  it('une tâche liée affiche « Passer l’épreuve » vers l’épreuve ; une tâche d’une ancienne ligne (undefined) n’en a pas', async () => {
    const database = await setup()
    await createTask({ title: 'Liée', assessmentId: SQL }, database)
    const ancienne = await createTask({ title: 'Ancienne' }, database)
    await database.tasks.put({ ...(await database.tasks.get(ancienne.id))!, assessmentId: undefined as unknown as null })
    renderPage(database)
    const liens = await screen.findAllByRole('link', { name: /Passer l’épreuve/ })
    expect(liens).toHaveLength(1)
    expect(liens[0]).toHaveAttribute('href', `/evaluations/${SQL}`)
    expect(liens[0]).toHaveAccessibleName(/Liée/)
  })

  it('terminer une tâche liée ne modifie pas competencyHistory', async () => {
    const database = await setup()
    const task = await createTask({ title: 'Liée', assessmentId: SQL }, database)
    const avant = await database.competencyHistory.toArray()
    renderPage(database)
    await userEvent.click(await screen.findByRole('checkbox', { name: 'Terminer : Liée' }))
    await waitFor(async () => expect((await database.tasks.get(task.id))?.status).toBe('TERMINEE'))
    expect(await database.competencyHistory.toArray()).toEqual(avant)
    expect(await database.competencyEvidence.toArray()).toEqual([])
    // l'édition d'un lien ne change pas non plus le statut
    await updateTask(task.id, { assessmentId: null }, {}, database)
    expect(await database.competencyHistory.toArray()).toEqual(avant)
  })
})
