import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { createDb, type RoadmapDB } from '@/db/db'
import { createTask } from '@/db/repo/tasks'
import { newId } from '@/domain/ids'
import { seedIfEmpty } from '@/seed/seed'
import TasksPage from './TasksPage'

async function setup() {
  const database: RoadmapDB = createDb('test-' + newId())
  await seedIfEmpty(database, new Date(2026, 11, 15))
  await createTask({ title: 'Rendu projet Epitech', category: 'EPITECH', dueDate: '2026-12-16' }, database)
  render(
    <MemoryRouter>
      <TasksPage database={database} today="2026-12-15" />
    </MemoryRouter>,
  )
  return database
}

describe('TasksPage', () => {
  it('le filtre Epitech masque les tâches des autres catégories', async () => {
    await setup()
    expect(await screen.findByText('Rendu projet Epitech')).toBeInTheDocument()
    expect(screen.getByText(/Configurer l'environnement/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Epitech' }))
    expect(screen.getByText('Rendu projet Epitech')).toBeInTheDocument()
    expect(screen.queryByText(/Configurer l'environnement/)).toBeNull()
  })

  it('la vue kanban affiche les 4 colonnes', async () => {
    await setup()
    await screen.findByText('Rendu projet Epitech')
    await userEvent.click(screen.getByRole('button', { name: 'Kanban' }))
    for (const name of ['À faire', 'En cours', 'En révision', 'Terminée']) {
      expect(screen.getByRole('heading', { name })).toBeInTheDocument()
    }
  })

  it('la vue semaine affiche 7 colonnes et navigue', async () => {
    await setup()
    await screen.findByText('Rendu projet Epitech')
    await userEvent.click(screen.getByRole('button', { name: 'Semaine' }))
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(7)
    expect(screen.getByText('Rendu projet Epitech')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Semaine suivante' }))
    expect(screen.queryByText('Rendu projet Epitech')).toBeNull()
  })

  it('« Ajouter la sélection » ne crée que les propositions cochées', async () => {
    const database = await setup()
    await screen.findByText('Rendu projet Epitech')
    const proposed = async () => (await database.tasks.toArray()).filter((t) => t.origin === 'propose').length
    const before = await proposed()
    await userEvent.click(screen.getByRole('button', { name: 'Proposer ma semaine' }))
    const dialog = await screen.findByRole('dialog', { name: 'Proposition de la semaine' })
    const boxes = await within(dialog).findAllByRole('checkbox')
    expect(boxes.length).toBeGreaterThan(2)
    expect(boxes.every((b) => (b as HTMLInputElement).checked)).toBe(true)
    await userEvent.click(boxes[0])
    await userEvent.click(within(dialog).getByRole('button', { name: 'Ajouter la sélection' }))
    await waitFor(async () => {
      expect(await proposed()).toBe(before + boxes.length - 1)
    })
  })

  it('le bouton Ajouter ouvre le formulaire et crée une tâche avec sous-tâche', async () => {
    const database = await setup()
    await screen.findByText('Rendu projet Epitech')
    await userEvent.click(screen.getByRole('button', { name: 'Nouvelle tâche' }))
    const dialog = await screen.findByRole('dialog', { name: 'Nouvelle tâche' })
    await userEvent.type(within(dialog).getByLabelText('Titre'), 'Ma tâche')
    await userEvent.type(within(dialog).getByLabelText('Nouvelle sous-tâche'), 'Étape 1')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Ajouter la sous-tâche' }))
    await userEvent.click(within(dialog).getByRole('button', { name: 'Enregistrer' }))
    await waitFor(async () => {
      const t = (await database.tasks.toArray()).find((x) => x.title === 'Ma tâche')
      expect(t).toBeTruthy()
      const subs = await database.subTasks.where('id').notEqual('').toArray()
      expect(subs.filter((s) => s.taskId === t!.id && s.title === 'Étape 1')).toHaveLength(1)
    })
  })

  it('modifier l’échéance d’une tâche ferme exige la confirmation', async () => {
    const database = await setup()
    const firm = await createTask({ title: 'Rendu ferme', dueDate: '2026-12-16', isFirmDeadline: true }, database)
    await userEvent.click(await screen.findByRole('button', { name: 'Modifier : Rendu ferme' }))
    const dialog = await screen.findByRole('dialog', { name: 'Modifier la tâche' })
    expect(within(dialog).queryByLabelText('Je confirme déplacer une échéance ferme')).toBeNull()
    await userEvent.clear(within(dialog).getByLabelText('Échéance'))
    await userEvent.type(within(dialog).getByLabelText('Échéance'), '2026-12-22')
    const confirm = await within(dialog).findByLabelText('Je confirme déplacer une échéance ferme')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Enregistrer' }))
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('échéance ferme')
    expect((await database.tasks.get(firm.id))!.dueDate).toBe('2026-12-16')
    await userEvent.click(confirm)
    await userEvent.click(within(dialog).getByRole('button', { name: 'Enregistrer' }))
    await waitFor(async () => expect((await database.tasks.get(firm.id))!.dueDate).toBe('2026-12-22'))
    expect(await database.taskReschedules.where('id').notEqual('').filter((r) => r.taskId === firm.id).count()).toBe(1)
  })
})
