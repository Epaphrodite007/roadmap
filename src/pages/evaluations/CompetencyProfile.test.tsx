import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { runAttempt } from '@/db/repo/evaluation'
import CompetencyProfile from './CompetencyProfile'
import { assessmentId, evaluatorsFor, fakeCorrecteur, newDb } from './fixtures'

const SQL = assessmentId('sql-select')
const payload = { files: [{ name: 'requete.sql', content: 'SELECT nom, prix FROM produits;' }] }

const renderProfile = (database: Awaited<ReturnType<typeof newDb>>) =>
  render(
    <MemoryRouter>
      <CompetencyProfile database={database} />
    </MemoryRouter>,
  )

describe('CompetencyProfile', () => {
  it('profil vide → tout en Non évaluées, aucun chiffre hors données', async () => {
    const database = await newDb()
    const total = (await database.competencies.toArray()).length
    renderProfile(database)
    await screen.findByRole('heading', { name: 'Profil de compétences' })
    const non = screen.getByRole('region', { name: 'Non évaluées' })
    expect(within(non).getAllByRole('listitem').length).toBeGreaterThanOrEqual(total)
    for (const nom of ['Maîtrisées', 'En pratique', 'À consolider', 'En apprentissage']) {
      expect(within(screen.getByRole('region', { name: nom })).getByText('Aucune')).toBeInTheDocument()
    }
    const recentes = screen.getByRole('region', { name: 'Dernières évaluations' })
    expect(within(recentes).getByText('Aucune')).toBeInTheDocument()
    const historique = screen.getByRole('region', { name: 'Historique des statuts' })
    expect(within(historique).getByText('Aucune')).toBeInTheDocument()
    // Le décompte par domaine ne contient que des 0 maîtrisées.
    const domaines = screen.getByRole('region', { name: 'Par domaine' })
    const textes = within(domaines).getAllByText(/maîtrisée/).map((n) => n.textContent)
    expect(textes.length).toBeGreaterThan(0)
    for (const t of textes) expect(t).toMatch(/^0 \/ \d+ maîtrisée/)
  })

  it('après une réussite injectée → compétence en En pratique', async () => {
    const database = await newDb()
    const { fetchImpl } = fakeCorrecteur()
    const run = await runAttempt(SQL, payload, evaluatorsFor(fetchImpl), {}, database)
    expect(run.status).toBe('REUSSIE')
    const assessment = (await database.assessments.get(SQL))!
    const competency = (await database.competencies.get(assessment.competencyId))!
    renderProfile(database)
    const pratique = await screen.findByRole('region', { name: 'En pratique' })
    expect(within(pratique).getByText(competency.title)).toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: 'Maîtrisées' })).getByText('Aucune')).toBeInTheDocument()
    // dernière preuve datée, dernières évaluations et changement de statut datés
    const recentes = screen.getByRole('region', { name: 'Dernières évaluations' })
    expect(within(recentes).getAllByRole('listitem')).toHaveLength(1)
    const historique = screen.getByRole('region', { name: 'Historique des statuts' })
    expect(within(historique).getAllByRole('listitem')).toHaveLength(1)
    expect(within(historique).getByText(/En pratique/)).toBeInTheDocument()
  })

  it('une erreur moteur n’apparaît pas dans les dernières évaluations', async () => {
    const database = await newDb()
    const down = fakeCorrecteur({ down: true })
    const run = await runAttempt(SQL, payload, evaluatorsFor(down.fetchImpl), {}, database)
    expect(run.status).toBe('ERREUR_MOTEUR')
    renderProfile(database)
    const recentes = await screen.findByRole('region', { name: 'Dernières évaluations' })
    expect(within(recentes).getByText('Aucune')).toBeInTheDocument()
  })
})
