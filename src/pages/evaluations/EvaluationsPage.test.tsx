import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { runAttempt } from '@/db/repo/evaluation'
import { assessmentId, evaluatorsFor, fakeCorrecteur, newDb, renderApp } from './fixtures'

describe('EvaluationsPage', () => {
  it('bibliothèque liste les 13 épreuves et « Non disponible » pour Docker', async () => {
    const database = await newDb()
    const { fetchImpl } = fakeCorrecteur()
    renderApp(database, fetchImpl, '/evaluations')
    await screen.findByRole('heading', { name: 'Évaluations' })
    await waitFor(() => expect(screen.getAllByRole('link', { name: /Ouvrir l’épreuve/ })).toHaveLength(13))
    const docker = screen.getByRole('region', { name: /Docker/ })
    expect(within(docker).getByText('Non disponible')).toBeInTheDocument()
    // 5 domaines sans épreuve : C, E, F, H, I
    expect(screen.getAllByText('Non disponible')).toHaveLength(5)
    // la théorie est toujours disponible
    const reseau = screen.getByRole('link', { name: /Ouvrir l’épreuve : Modèle OSI/ })
    expect(within(reseau.closest('li')!).getByText('Disponible')).toBeInTheDocument()
  })

  it('badge « Correcteur requis » pour un langage quand le correcteur ne répond pas', async () => {
    const database = await newDb()
    const { fetchImpl } = fakeCorrecteur({ down: true })
    renderApp(database, fetchImpl, '/evaluations')
    const sql = await screen.findByRole('link', { name: /Ouvrir l’épreuve : .*SELECT/i })
    await waitFor(() => expect(within(sql.closest('li')!).getByText('Correcteur requis')).toBeInTheDocument())
  })

  it('badge « Disponible » pour un langage quand le correcteur répond avec isolation', async () => {
    const database = await newDb()
    const { fetchImpl } = fakeCorrecteur()
    renderApp(database, fetchImpl, '/evaluations')
    const sql = await screen.findByRole('link', { name: /Ouvrir l’épreuve : .*SELECT/i })
    await waitFor(() => expect(within(sql.closest('li')!).getByText('Disponible')).toBeInTheDocument())
  })

  it('filtres : un ERREUR_MOTEUR ne compte ni réussi ni échoué', async () => {
    const database = await newDb()
    const down = fakeCorrecteur({ down: true })
    // Une tentative en erreur moteur sur sql-select, une réussie en théorie.
    await runAttempt(assessmentId('sql-select'), { files: [{ name: 'requete.sql', content: 'SELECT 1;' }] }, evaluatorsFor(down.fetchImpl), {}, database)
    const run = (await database.evaluationRuns.toArray())[0]
    expect(run.status).toBe('ERREUR_MOTEUR')
    const { fetchImpl } = fakeCorrecteur()
    renderApp(database, fetchImpl, '/evaluations')
    await screen.findByRole('heading', { name: 'Évaluations' })
    await userEvent.click(screen.getByRole('button', { name: 'Échouées' }))
    expect(screen.queryAllByRole('link', { name: /Ouvrir l’épreuve/ })).toHaveLength(0)
    await userEvent.click(screen.getByRole('button', { name: 'Réussies' }))
    expect(screen.queryAllByRole('link', { name: /Ouvrir l’épreuve/ })).toHaveLength(0)
    await userEvent.click(screen.getByRole('button', { name: 'À faire' }))
    expect(screen.getAllByRole('link', { name: /Ouvrir l’épreuve/ })).toHaveLength(13)
  })
})
