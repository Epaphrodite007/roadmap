import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { createDb, type RoadmapDB } from '@/db/db'
import { put, stamp } from '@/db/repo/base'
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

describe('RoadmapPage — niveau hérité « Maîtrisé »', () => {
  it('sans preuve du moteur : badge « Maîtrisé (non démontré) » et non compté comme maîtrisé', async () => {
    const database: RoadmapDB = createDb('test-' + newId())
    await seedIfEmpty(database, new Date(2026, 11, 15))
    await database.skills.update(seedId('skill:A'), { level: 'MAITRISE' })
    render(
      <MemoryRouter initialEntries={['/roadmap']}>
        <Routes><Route path="/roadmap" element={<RoadmapPage database={database} />} /></Routes>
      </MemoryRouter>,
    )
    expect(await screen.findByText('Maîtrisé (non démontré)')).toBeInTheDocument()
    expect(screen.queryByText('Maîtrisé')).toBeNull()
    const maitrisees = screen.getByText('Maîtrisées').closest('div')!
    expect(within(maitrisees).getByText('0')).toBeInTheDocument()
    // Les compteurs s'additionnent : le niveau non démontré est rangé sous « En cours ».
    const enCours = screen.getByText('En cours').closest('div')!
    expect(within(enCours).getByText('1')).toBeInTheDocument()
    const sansNiveau = screen.getByText('Sans niveau').closest('div')!
    expect(within(sansNiveau).getByText('9')).toBeInTheDocument()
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

  it('affiche le niveau suggéré sans l’écrire, et refuse « Maîtrisé » tant que le moteur ne l’a pas démontré', async () => {
    const database = await setup(`/roadmap/${seedId('skill:A')}`)
    expect(await screen.findByText(/Niveau suggéré/)).toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'Maîtrisé' })).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: 'Confirmer' }))
    await waitFor(async () => expect((await database.skills.get(seedId('skill:A')))!.level).toBe('NON_COMMENCE'))
    await expect(confirmLevel(seedId('skill:A'), 'MAITRISE', database)).rejects.toThrow(/démontrées par le moteur/)
  })

  it('affiche « Maîtrisé (non démontré) » quand le niveau est MAITRISE sans démonstration', async () => {
    const database = createDb('test-' + newId())
    await seedIfEmpty(database, new Date(2026, 11, 15))
    await database.skills.update(seedId('skill:A'), { level: 'MAITRISE' })
    render(
      <MemoryRouter initialEntries={[`/roadmap/${seedId('skill:A')}`]}>
        <Routes>
          <Route path="/roadmap/:skillId" element={<SkillDetail database={database} />} />
        </Routes>
      </MemoryRouter>,
    )
    expect(await screen.findByText('Maîtrisé (non démontré)')).toBeInTheDocument()
    expect((await database.skills.get(seedId('skill:A')))!.level).toBe('MAITRISE')
  })

  it('le domaine Docker affiche le message sans épreuve', async () => {
    await setup(`/roadmap/${seedId('skill:I')}`)
    const section = await screen.findByRole('region', { name: 'Compétences évaluables' })
    expect(section).toHaveTextContent(
      'Aucune épreuve pour ce domaine pour l’instant : il ne peut pas encore être déclaré Maîtrisé.',
    )
  })

  it('liste les compétences évaluables avec statut, conditions manquantes et lien vers les épreuves', async () => {
    const database = createDb('test-' + newId())
    await seedIfEmpty(database, new Date(2026, 11, 15))
    const at = '2026-12-16T10:00:00.000Z'
    await put(database.competencyPolicies, stamp({
      id: 'pol', competencyId: 'comp', version: 1,
      rules: { requiredAssessmentIds: ['ass'], minScorePerAssessment: 80, minPassedCount: 1, minAverage: null, requireTransfer: false, validityDays: null },
    }, 'fourni', at))
    await put(database.competencies, stamp({
      id: 'comp', skillId: seedId('skill:A'), moduleId: null, title: 'Pointeurs', description: '', objectives: [],
      subCompetencies: [], level: 1 as const, policyId: 'pol', sortOrder: 1,
    }, 'fourni', at))
    await put(database.assessments, stamp({
      id: 'ass', competencyId: 'comp', kind: 'theorie' as const, title: 'Quiz pointeurs', currentVersionId: 'v',
      maxAttempts: null, prerequisiteAssessmentIds: [], transfer: false, sortOrder: 1,
    }, 'fourni', at))
    render(
      <MemoryRouter initialEntries={[`/roadmap/${seedId('skill:A')}`]}>
        <Routes>
          <Route path="/roadmap/:skillId" element={<SkillDetail database={database} />} />
        </Routes>
      </MemoryRouter>,
    )
    const section = await screen.findByRole('region', { name: 'Compétences évaluables' })
    expect(within(section).getByText('Pointeurs')).toBeInTheDocument()
    expect(within(section).getByText('Non évaluée')).toBeInTheDocument()
    expect(within(section).getByRole('link', { name: 'Quiz pointeurs' })).toHaveAttribute('href', '/evaluations/ass')
    expect(screen.getByRole('option', { name: 'Maîtrisé' })).toBeDisabled()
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
