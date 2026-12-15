import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { createDb, type RoadmapDB } from '@/db/db'
import { confirmLevel } from '@/db/repo/learning'
import { newId, seedId } from '@/domain/ids'
import { seedIfEmpty } from '@/seed/seed'
import RoadmapPage from './RoadmapPage'
import SkillDetail from './SkillDetail'

async function setup(path: string) {
  const database: RoadmapDB = createDb('test-' + newId())
  await seedIfEmpty(database, new Date(2026, 11, 15))
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/roadmap" element={<RoadmapPage database={database} />} />
        <Route path="/roadmap/:skillId" element={<SkillDetail database={database} />} />
      </Routes>
    </MemoryRouter>,
  )
  return database
}

const bar = (name: string) => screen.getByRole('progressbar', { name })

describe('RoadmapPage', () => {
  it('liste les 10 compétences groupées par priorité, niveau « À évaluer »', async () => {
    await setup('/roadmap')
    expect(await screen.findByRole('heading', { name: 'Élevée' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Intermédiaire' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Complémentaire' })).toBeInTheDocument()
    expect(screen.getAllByRole('link')).toHaveLength(10)
    expect(screen.getAllByText('À évaluer')).toHaveLength(10)
  })
})

describe('SkillDetail', () => {
  it('montre les modules A1 à A6 et les ressources cliquables', async () => {
    await setup(`/roadmap/${seedId('skill:A')}`)
    for (const code of ['A1', 'A2', 'A3', 'A4', 'A5', 'A6']) {
      expect(await screen.findByRole('heading', { name: new RegExp(`^${code} ·`) })).toBeInTheDocument()
    }
    const link = screen.getByRole('link', { name: 'cppreference, partie C' })
    expect(link).toHaveAttribute('href', 'https://en.cppreference.com/w/c')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    expect(screen.getByText(/^Epitech C Coding Style v7.1 : document/)).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Epitech C Coding Style/ })).toBeNull()
  })

  it('affiche les dépendances « Nécessite : … »', async () => {
    await setup(`/roadmap/${seedId('skill:C')}`)
    expect(await screen.findByText(/^Nécessite : /)).toBeInTheDocument()
  })

  it('cocher une leçon ne change pas le pourcentage ; valider un exercice le change', async () => {
    const database = await setup(`/roadmap/${seedId('skill:A')}`)
    const skill = await screen.findByRole('progressbar', { name: 'Progression Programmation en C' })
    expect(skill).toHaveAttribute('aria-valuenow', '0')
    const section = screen.getByRole('region', { name: /^A1 ·/ })
    const lesson = within(section).getAllByRole('checkbox', { name: /^Leçon vue/ })[0]
    await userEvent.click(lesson)
    await waitFor(() => expect(lesson).toBeChecked())
    expect(bar('Progression Programmation en C')).toHaveAttribute('aria-valuenow', '0')
    expect(bar('Progression du module A1')).toHaveAttribute('aria-valuenow', '0')

    const select = within(section).getAllByRole('combobox', { name: /^État de l'exercice/ })[0]
    await userEvent.selectOptions(select, 'VALIDE')
    await waitFor(() => expect(Number(bar('Progression du module A1').getAttribute('aria-valuenow'))).toBeGreaterThan(0))
    expect(Number(bar('Progression Programmation en C').getAttribute('aria-valuenow'))).toBeGreaterThan(0)
    expect((await database.exercises.toArray()).filter((e) => e.state === 'VALIDE')).toHaveLength(1)
  })

  it('marque « proposé » sur un exercice préchargé', async () => {
    await setup(`/roadmap/${seedId('skill:A')}`)
    const section = await screen.findByRole('region', { name: /^A1 ·/ })
    expect(within(section).getAllByText('proposé').length).toBeGreaterThan(0)
  })

  it('affiche le niveau suggéré sans l’écrire, et refuse « Maîtrisé » sans évaluation', async () => {
    const database = await setup(`/roadmap/${seedId('skill:A')}`)
    expect(await screen.findByText(/Niveau suggéré/)).toBeInTheDocument()
    await userEvent.selectOptions(screen.getByLabelText('Niveau à confirmer'), 'MAITRISE')
    await userEvent.click(screen.getByRole('button', { name: 'Confirmer' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/sans évaluation/)
    expect((await database.skills.get(seedId('skill:A')))!.level).toBe('A_EVALUER')
    await expect(confirmLevel(seedId('skill:A'), 'MAITRISE', database)).rejects.toThrow()
  })

  it('modifie un champ préchargé en gardant l’origine', async () => {
    const database = await setup(`/roadmap/${seedId('skill:A')}`)
    await userEvent.click(await screen.findByRole('button', { name: 'Modifier le titre de la compétence' }))
    const input = screen.getByRole('textbox', { name: 'le titre de la compétence' })
    await userEvent.clear(input)
    await userEvent.type(input, 'C avancé')
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
    await waitFor(async () => expect((await database.skills.get(seedId('skill:A')))!.title).toBe('C avancé'))
  })
})
