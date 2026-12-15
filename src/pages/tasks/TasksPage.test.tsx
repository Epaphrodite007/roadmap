import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { createDb, type RoadmapDB } from '@/db/db'
import { createTask, deleteTask, setWeekLoad } from '@/db/repo/tasks'
import { newId } from '@/domain/ids'
import { seedIfEmpty } from '@/seed/seed'
import TasksPage from './TasksPage'

async function setup(before?: (database: RoadmapDB) => Promise<unknown>) {
  const database: RoadmapDB = createDb('test-' + newId())
  await seedIfEmpty(database, new Date(2026, 11, 15))
  await before?.(database)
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
    // La semaine préchargée remplit déjà la charge NORMALE : on déclare une charge Epitech faible.
    const database = await setup((d) => setWeekLoad('2026-12-14', 'FAIBLE', d))
    await screen.findByText('Rendu projet Epitech')
    const proposed = async () => (await database.tasks.toArray()).filter((t) => t.origin === 'propose').length
    const before = await proposed()
    await userEvent.click(screen.getByRole('button', { name: 'Proposer ma semaine' }))
    const dialog = await screen.findByRole('dialog', { name: 'Proposition de la semaine' })
    const boxes = await within(dialog).findAllByRole('checkbox')
    expect(boxes.length).toBeGreaterThanOrEqual(2)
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

  it('« Supprimer » demande confirmation puis supprime logiquement la tâche', async () => {
    const database = await setup()
    const t = await createTask({ title: 'À jeter', dueDate: '2026-12-16' }, database)
    await userEvent.click(await screen.findByRole('button', { name: 'Modifier : À jeter' }))
    const dialog = await screen.findByRole('dialog', { name: 'Modifier la tâche' })
    await userEvent.click(within(dialog).getByRole('button', { name: 'Supprimer' }))
    const confirm = await screen.findByRole('dialog', { name: 'Supprimer la tâche' })
    expect(confirm).toHaveTextContent('À jeter')
    // Annuler ne supprime rien.
    await userEvent.click(within(confirm).getByRole('button', { name: 'Annuler' }))
    expect(screen.queryByRole('dialog', { name: 'Supprimer la tâche' })).toBeNull()
    expect((await database.tasks.get(t.id))!.deletedAt).toBeNull()

    await userEvent.click(within(dialog).getByRole('button', { name: 'Supprimer' }))
    const again = await screen.findByRole('dialog', { name: 'Supprimer la tâche' })
    await userEvent.click(within(again).getByRole('button', { name: 'Supprimer la tâche' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    const row = await database.tasks.get(t.id)
    expect(row).toBeDefined()
    expect(row!.deletedAt).not.toBeNull()
    await waitFor(() => expect(screen.queryByText('À jeter')).toBeNull())
  })

  it('une erreur d’enregistrement s’affiche en français et le formulaire reste ouvert', async () => {
    const database = await setup()
    const t = await createTask({ title: 'Fantôme', dueDate: '2026-12-16' }, database)
    await userEvent.click(await screen.findByRole('button', { name: 'Modifier : Fantôme' }))
    const dialog = await screen.findByRole('dialog', { name: 'Modifier la tâche' })
    await deleteTask(t.id, database)
    await userEvent.click(within(dialog).getByRole('button', { name: 'Enregistrer' }))
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Enregistrement impossible')
    expect(screen.getByRole('dialog', { name: 'Modifier la tâche' })).toBeInTheDocument()
  })
})
