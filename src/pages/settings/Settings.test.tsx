import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { BackupFile } from '@/backup/backup'
import { exportData } from '@/backup/backup'
import { createDb, type RoadmapDB } from '@/db/db'
import { createTask } from '@/db/repo/tasks'
import { newId } from '@/domain/ids'
import { seedIfEmpty } from '@/seed/seed'
import SettingsPage from './SettingsPage'
import ANDROID from '@/backup/fixtures/android-backup.json?raw'

const downloads = vi.hoisted(() => [] as BackupFile[])
const failDownload = vi.hoisted(() => ({ on: false }))
vi.mock('@/backup/download', () => ({
  downloadBackup: vi.fn((file: BackupFile) => {
    if (failDownload.on) throw new Error('téléchargement bloqué')
    downloads.push(file)
  }),
}))


async function setup() {
  const database: RoadmapDB = createDb('test-' + newId())
  await seedIfEmpty(database, new Date(2026, 11, 15))
  render(
    <MemoryRouter>
      <SettingsPage database={database} />
    </MemoryRouter>,
  )
  await screen.findByRole('heading', { name: 'Paramètres' })
  return database
}

const jsonFile = (text: string, name = 'sauvegarde.json') => new File([text], name, { type: 'application/json' })

beforeEach(() => {
  downloads.length = 0
  failDownload.on = false
})

describe('Paramètres — sauvegarde', () => {
  it('« Exporter » télécharge un fichier web et note la date d\'export', async () => {
    const database = await setup()
    await userEvent.click(await screen.findByRole('button', { name: 'Exporter mes données' }))
    await waitFor(() => expect(downloads).toHaveLength(1))
    expect(downloads[0].app).toBe('Roadmap 2027 Web')
    expect((await database.settings.get('settings'))?.lastExportAt).not.toBeNull()
  })

  it('import web : aperçu, rien d\'écrit avant confirmation, export de l\'état actuel avant de remplacer', async () => {
    const database = await setup()
    // Fichier à importer : l'état actuel moins rien, plus une tâche absente de la base
    const other = createDb('test-' + newId())
    await seedIfEmpty(other, new Date(2026, 11, 15))
    await createTask({ title: 'Tâche du fichier importé', category: 'PROJETS' }, other)
    const file = await exportData(other, new Date(2026, 11, 16))
    // Tâche présente seulement dans la base actuelle
    await createTask({ title: 'Tâche locale', category: 'EPITECH' }, database)
    const tasksBefore = await database.tasks.count()

    await userEvent.upload(screen.getByLabelText('Importer une sauvegarde'), jsonFile(JSON.stringify(file)))
    const preview = await screen.findByRole('region', { name: 'Aperçu de l\'import' })
    expect(within(preview).getByText(/Sauvegarde du site/)).toBeInTheDocument()
    expect(within(preview).getByText(/remplacera toutes tes données/i)).toBeInTheDocument()
    expect(within(preview).getByText('Tâches')).toBeInTheDocument()
    expect(await database.tasks.count()).toBe(tasksBefore)
    expect(downloads).toHaveLength(0)

    await userEvent.click(within(preview).getByRole('button', { name: 'Confirmer l\'import' }))
    await screen.findByText(/Import terminé/)
    expect(downloads).toHaveLength(1)
    const exportedTitles = (downloads[0].data.tasks as { title: string }[]).map((t) => t.title)
    expect(exportedTitles).toContain('Tâche locale')
    const titles = (await database.tasks.toArray()).map((t) => t.title)
    expect(titles).toContain('Tâche du fichier importé')
    expect(titles).not.toContain('Tâche locale')
  })

  it('import Android : aperçu avec réglages ignorés et exercices à reporter, puis ajout', async () => {
    const database = await setup()
    const tasksBefore = await database.tasks.count()
    await userEvent.upload(screen.getByLabelText('Importer une sauvegarde'), jsonFile(ANDROID, 'android.json'))
    const preview = await screen.findByRole('region', { name: 'Aperçu de l\'import' })
    expect(within(preview).getByText(/Sauvegarde de l'app Android/)).toBeInTheDocument()
    expect(within(preview).getByText(/targetCity/)).toBeInTheDocument()
    expect(within(preview).getByText('Module exemple — Exercice validé exemple')).toBeInTheDocument()
    expect(within(preview).getByText(/Sous-tâche orpheline/)).toBeInTheDocument()
    expect(await database.tasks.count()).toBe(tasksBefore)

    await userEvent.click(within(preview).getByRole('button', { name: 'Confirmer l\'import' }))
    await screen.findByText(/Import terminé/)
    expect(await database.tasks.count()).toBe(tasksBefore + 2)
    expect(downloads).toHaveLength(0)
  })

  it('fichier invalide : message clair, aucun bouton de confirmation', async () => {
    const database = await setup()
    const before = await database.tasks.count()
    await userEvent.upload(screen.getByLabelText('Importer une sauvegarde'), jsonFile('{oops'))
    expect(await screen.findByRole('alert')).toHaveTextContent(/JSON/)
    expect(screen.queryByRole('button', { name: 'Confirmer l\'import' })).toBeNull()
    expect(await database.tasks.count()).toBe(before)
  })

  it('« Tout supprimer » exige deux confirmations, la seconde en tapant SUPPRIMER', async () => {
    const database = await setup()
    await createTask({ title: 'Tâche à effacer', category: 'EPITECH' }, database)
    await userEvent.click(screen.getByRole('button', { name: 'Tout supprimer' }))
    const dialog = await screen.findByRole('dialog', { name: 'Tout supprimer' })
    await userEvent.click(within(dialog).getByRole('button', { name: 'Continuer' }))
    const confirm = within(dialog).getByRole('button', { name: 'Supprimer définitivement' })
    expect(confirm).toBeDisabled()
    await userEvent.type(within(dialog).getByLabelText(/Tape SUPPRIMER/), 'supprimer')
    expect(confirm).toBeDisabled()
    expect((await database.tasks.toArray()).some((t) => t.title === 'Tâche à effacer')).toBe(true)
    await userEvent.clear(within(dialog).getByLabelText(/Tape SUPPRIMER/))
    await userEvent.type(within(dialog).getByLabelText(/Tape SUPPRIMER/), 'SUPPRIMER')
    await userEvent.click(confirm)
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(downloads).toHaveLength(1)
    expect((await database.tasks.toArray()).some((t) => t.title === 'Tâche à effacer')).toBe(false)
    expect(await database.skills.count()).toBe(10)
  })

  it('« Tout supprimer » affiche une erreur en français si l\'opération échoue, sans rien effacer', async () => {
    const database = await setup()
    await createTask({ title: 'Tâche à garder' }, database)
    failDownload.on = true
    await userEvent.click(screen.getByRole('button', { name: 'Tout supprimer' }))
    const dialog = await screen.findByRole('dialog', { name: 'Tout supprimer' })
    await userEvent.click(within(dialog).getByRole('button', { name: 'Continuer' }))
    await userEvent.type(within(dialog).getByLabelText(/Tape SUPPRIMER/), 'SUPPRIMER')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Supprimer définitivement' }))
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Suppression impossible : téléchargement bloqué.')
    expect((await database.tasks.toArray()).some((t) => t.title === 'Tâche à garder')).toBe(true)
  })
})

describe('Paramètres — réglages', () => {
  it('le thème s\'enregistre dans les paramètres et le stockage local', async () => {
    const database = await setup()
    await userEvent.click(screen.getByRole('button', { name: 'Gris-bleu' }))
    await waitFor(async () => expect((await database.settings.get('settings'))?.theme).toBe('current'))
    expect(localStorage.getItem('roadmap.theme')).toBe('current')
    expect(document.documentElement.dataset.theme).toBe('current')
  })

  it('le prénom, la date cible, l\'URL Ollama et les plafonds s\'enregistrent', async () => {
    const database = await setup()
    const firstName = await screen.findByLabelText('Prénom')
    await userEvent.clear(firstName)
    await userEvent.type(firstName, 'Test')
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer le profil' }))
    await waitFor(async () => expect((await database.profiles.toArray())[0].firstName).toBe('Test'))

    const url = screen.getByLabelText('URL Ollama')
    await userEvent.clear(url)
    await userEvent.type(url, 'http://localhost:9999')
    const cap = screen.getByLabelText('Charge Epitech forte (minutes)')
    await userEvent.clear(cap)
    await userEvent.type(cap, '200')
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer les réglages' }))
    await waitFor(async () => {
      const s = await database.settings.get('settings')
      expect(s?.ollamaUrl).toBe('http://localhost:9999')
      expect(s?.loadCaps.FORTE).toBe(200)
      expect(s?.loadCaps.FAIBLE).toBe(720)
    })
  })

  it('un créneau se modifie (jours et heures)', async () => {
    const database = await setup()
    const card = (await screen.findByRole('group', { name: 'Créneau Matin Epitech' }))
    await userEvent.click(within(card).getByRole('checkbox', { name: 'Samedi' }))
    const start = within(card).getByLabelText('Début')
    await userEvent.clear(start)
    await userEvent.type(start, '08:30')
    await userEvent.click(within(card).getByRole('button', { name: 'Enregistrer le créneau' }))
    await waitFor(async () => {
      const slot = (await database.slotTemplates.toArray()).find((s) => s.label === 'Matin Epitech')
      expect(slot?.weekdays).toEqual([1, 2, 3, 4, 5, 6])
      expect(slot?.start).toBe('08:30')
    })
  })

  it('« Compte et synchronisation » est annoncé sans bouton actif', async () => {
    await setup()
    const section = screen.getByRole('region', { name: 'Compte et synchronisation' })
    expect(within(section).getByText('Disponible à l\'étape suivante')).toBeInTheDocument()
    expect(within(section).queryAllByRole('button').filter((b) => !(b as HTMLButtonElement).disabled)).toHaveLength(0)
  })
})
