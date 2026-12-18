import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { runAttempt } from '@/db/repo/evaluation'
import { assessmentId, evaluatorsFor, fakeCorrecteur, newDb, renderApp } from './fixtures'

const SQL = assessmentId('sql-select')
const payload = { files: [{ name: 'requete.sql', content: 'SELECT nom, prix FROM produits;' }] }

describe('RunReport', () => {
  it('affiche note, catégories, tests publics détaillés et tests cachés sans détail', async () => {
    const database = await newDb()
    const { fetchImpl } = fakeCorrecteur({ fail: ['aucun-resultat', 'frontiere-prix-stock'] })
    const run = await runAttempt(SQL, payload, evaluatorsFor(fetchImpl), {}, database)
    renderApp(database, fetchImpl, `/evaluations/rapport/${run.id}`)
    await screen.findByText(`${run.score!.final}/100`)
    expect(screen.getByText('Résultat attendu')).toBeInTheDocument()
    // test public : libellé, attendu, obtenu, diagnostic repliable
    const pub = screen.getByText('Aucun produit ne convient').closest('tr')!
    expect(within(pub).getByText('Échoué')).toBeInTheDocument()
    expect(within(pub).getByText('diagnostic secret')).toBeInTheDocument()
    // test caché : numéroté, statut seul
    expect(screen.queryByText('Frontières du prix et du stock')).toBeNull()
    const caches = screen.getAllByText(/^Test caché \d$/)
    expect(caches).toHaveLength(3)
    const cache1 = screen.getByText('Test caché 1').closest('tr')!
    expect(within(cache1).getByText('Échoué')).toBeInTheDocument()
    expect(within(cache1).queryByText('diagnostic secret')).toBeNull()
    expect(within(cache1).queryByText('sortie obtenue')).toBeNull()
    // versions et outils
    expect(screen.getByText(/version 1/)).toBeInTheDocument()
    expect(screen.getByText(/sqlite/)).toBeInTheDocument()
  })

  it('points à revoir : catégorie sous 100 %, lien vers les leçons, lacune récurrente au 2e échec', async () => {
    const database = await newDb()
    const { fetchImpl } = fakeCorrecteur({ fail: ['aucun-resultat'] })
    const ev = evaluatorsFor(fetchImpl)
    let t = 0
    const now = () => new Date(Date.UTC(2026, 11, 15, 10, t++)).toISOString()
    const r1 = await runAttempt(SQL, payload, ev, { now }, database)
    renderApp(database, fetchImpl, `/evaluations/rapport/${r1.id}`)
    await screen.findByText(`${r1.score!.final}/100`)
    expect(screen.getByRole('heading', { name: 'Points à revoir' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Cas limites/ })).toHaveAttribute('href', expect.stringMatching(/^\/roadmap\//))
    expect(screen.queryByText(/Lacune récurrente/)).toBeNull()
  })

  it('lacune récurrente quand la catégorie est sous 100 % sur les 2 derniers runs évalués', async () => {
    const database = await newDb()
    const { fetchImpl } = fakeCorrecteur({ fail: ['aucun-resultat'] })
    const ev = evaluatorsFor(fetchImpl)
    let t = 0
    const now = () => new Date(Date.UTC(2026, 11, 15, 10, t++)).toISOString()
    await runAttempt(SQL, payload, ev, { now }, database)
    const r2 = await runAttempt(SQL, payload, ev, { now }, database)
    renderApp(database, fetchImpl, `/evaluations/rapport/${r2.id}`)
    expect(await screen.findByText(/Lacune récurrente : reprends les leçons du module/)).toBeInTheDocument()
  })

  it('motif d’échec : éliminatoires par libellé de test, échec affiché comme « Échouée »', async () => {
    const database = await newDb()
    const { fetchImpl } = fakeCorrecteur({ fail: ['jeu-1'] })
    const run = await runAttempt(SQL, payload, evaluatorsFor(fetchImpl), {}, database)
    renderApp(database, fetchImpl, `/evaluations/rapport/${run.id}`)
    expect(await screen.findByText('Échouée')).toBeInTheDocument()
    const motif = screen.getByText(/Motif d’échec/).closest('section')!
    expect(within(motif).getByText(/Livres à 10 € ou plus, en stock/)).toBeInTheDocument()
  })

  it('statut de la compétence après l’évaluation', async () => {
    const database = await newDb()
    const { fetchImpl } = fakeCorrecteur()
    const run = await runAttempt(SQL, payload, evaluatorsFor(fetchImpl), {}, database)
    renderApp(database, fetchImpl, `/evaluations/rapport/${run.id}`)
    await screen.findByText(`${run.score!.final}/100`)
    expect(screen.getByText(/Statut de la compétence/)).toBeInTheDocument()
  })

  it('valeur obtenue très longue : tronquée à 300 caractères, valeur complète repliable', async () => {
    const database = await newDb()
    const { fetchImpl } = fakeCorrecteur()
    const run = await runAttempt(SQL, payload, evaluatorsFor(fetchImpl), {}, database)
    const long = 'ab'.repeat(2000)
    const results = run.results.map((r, i) => (i === 0 ? { ...r, expected: 'attendu', obtained: long } : r))
    await database.evaluationRuns.update(run.id, { results })
    renderApp(database, fetchImpl, `/evaluations/rapport/${run.id}`)
    await screen.findByText(`${run.score!.final}/100`)
    expect(screen.getByText(`${long.slice(0, 300)}… (4000 caractères au total)`)).toBeInTheDocument()
    const details = screen.getByText('Valeur complète').closest('details')!
    expect(within(details).getByText(long)).toBeInTheDocument()
  })

  it('test absent du contenu de la version : traité comme secret, ni libellé ni détail', async () => {
    const database = await newDb()
    const { fetchImpl } = fakeCorrecteur()
    const run = await runAttempt(SQL, payload, evaluatorsFor(fetchImpl), {}, database)
    const first = run.results[0]
    const ghost = { ...first, testId: 'fantome', label: 'Libellé fantôme', expected: 'attendu fantôme', obtained: 'obtenu fantôme', diagnostic: 'diag fantôme' }
    await database.evaluationRuns.update(run.id, { results: [...run.results, ghost] })
    renderApp(database, fetchImpl, `/evaluations/rapport/${run.id}`)
    await screen.findByText(`${run.score!.final}/100`)
    expect(screen.queryByText(/fantôme/)).toBeNull()
  })

  it('run sans évaluation (erreur moteur) : aucune note affichée', async () => {
    const database = await newDb()
    const { fetchImpl } = fakeCorrecteur()
    const run = await runAttempt(SQL, payload, evaluatorsFor(fetchImpl), {}, database)
    await database.evaluationRuns.update(run.id, { status: 'ERREUR_MOTEUR', engineError: { code: 'interne', message: 'boum' } })
    renderApp(database, fetchImpl, `/evaluations/rapport/${run.id}`)
    await screen.findByText('boum')
    expect(screen.queryByText(`${run.score!.final}/100`)).toBeNull()
  })

  it('rapport introuvable', async () => {
    const database = await newDb()
    const { fetchImpl } = fakeCorrecteur()
    renderApp(database, fetchImpl, '/evaluations/rapport/inconnu')
    expect(await screen.findByText('Rapport introuvable')).toBeInTheDocument()
  })
})
