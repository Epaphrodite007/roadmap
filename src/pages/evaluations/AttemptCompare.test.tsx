import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { runAttempt } from '@/db/repo/evaluation'
import { assessmentId, evaluatorsFor, fakeCorrecteur, newDb, renderApp } from './fixtures'

const SQL = assessmentId('sql-select')
const payload = { files: [{ name: 'requete.sql', content: 'SELECT nom, prix FROM produits;' }] }

describe('AttemptCompare', () => {
  it('comparaison montre un test passé de FAIL à PASS, et le delta de note', async () => {
    const database = await newDb()
    let t = 0
    const now = () => new Date(Date.UTC(2026, 11, 15, 10, t++)).toISOString()
    const a = fakeCorrecteur({ fail: ['aucun-resultat'] })
    const b = fakeCorrecteur()
    const runA = await runAttempt(SQL, payload, evaluatorsFor(a.fetchImpl), { now }, database)
    const runB = await runAttempt(SQL, payload, evaluatorsFor(b.fetchImpl), { now }, database)
    renderApp(database, b.fetchImpl, `/evaluations/comparer/${runA.id}/${runB.id}`)
    await screen.findByRole('heading', { name: 'Comparaison de deux tentatives' })
    const row = screen.getByText('Aucun produit ne convient', { selector: 'td' }).closest('tr')!
    expect(within(row).getByText('Échoué')).toBeInTheDocument()
    expect(within(row).getByText('Réussi')).toBeInTheDocument()
    const gain = screen.getByRole('region', { name: 'Passés de Échoué à Réussi' })
    expect(within(gain).getByText('Aucun produit ne convient')).toBeInTheDocument()
    const delta = runB.score!.final - runA.score!.final
    expect(delta).toBeGreaterThan(0)
    expect(screen.getByText(`Écart de note : +${delta}`)).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Passés de Réussi à Échoué' })).toHaveTextContent('Aucun')
  })

  it('seuls FAIL→PASS et PASS→FAIL comptent : un test passé de ERROR à PASS n’est ni gagné ni perdu', async () => {
    const database = await newDb()
    let t = 0
    const now = () => new Date(Date.UTC(2026, 11, 15, 10, t++)).toISOString()
    const f = fakeCorrecteur()
    const runA = await runAttempt(SQL, payload, evaluatorsFor(f.fetchImpl), { now }, database)
    const runB = await runAttempt(SQL, payload, evaluatorsFor(f.fetchImpl), { now }, database)
    const [r0, r1, r2] = runA.results
    await database.evaluationRuns.update(runA.id, {
      results: runA.results.map((r) => (r.testId === r0.testId ? { ...r, status: 'ERROR' as const } : r.testId === r1.testId ? { ...r, status: 'FAIL' as const } : r)),
    })
    await database.evaluationRuns.update(runB.id, {
      results: runB.results.map((r) => (r.testId === r2.testId ? { ...r, status: 'FAIL' as const } : r)),
    })
    renderApp(database, f.fetchImpl, `/evaluations/comparer/${runA.id}/${runB.id}`)
    await screen.findByRole('heading', { name: 'Comparaison de deux tentatives' })
    const gain = screen.getByRole('region', { name: 'Passés de Échoué à Réussi' })
    const loss = screen.getByRole('region', { name: 'Passés de Réussi à Échoué' })
    expect(within(gain).getAllByRole('listitem')).toHaveLength(1)
    expect(within(loss).getAllByRole('listitem')).toHaveLength(1)
  })

  it('deux tentatives de deux épreuves différentes → message clair', async () => {
    const database = await newDb()
    const { fetchImpl } = fakeCorrecteur()
    const ev = evaluatorsFor(fetchImpl)
    const runA = await runAttempt(SQL, payload, ev, {}, database)
    const runB = await runAttempt(assessmentId('sql-jointures'), { files: [{ name: 'requete.sql', content: 'SELECT 1;' }] }, ev, {}, database)
    renderApp(database, fetchImpl, `/evaluations/comparer/${runA.id}/${runB.id}`)
    expect(await screen.findByText(/ne portent pas sur la même épreuve/)).toBeInTheDocument()
  })

  it('historique : cocher deux tentatives ouvre la comparaison', async () => {
    const database = await newDb()
    const a = fakeCorrecteur({ fail: ['aucun-resultat'] })
    const b = fakeCorrecteur()
    let t = 0
    const now = () => new Date(Date.UTC(2026, 11, 15, 10, t++)).toISOString()
    await runAttempt(SQL, payload, evaluatorsFor(a.fetchImpl), { now }, database)
    await runAttempt(SQL, payload, evaluatorsFor(b.fetchImpl), { now }, database)
    renderApp(database, b.fetchImpl, `/evaluations/${SQL}`)
    const boxes = await screen.findAllByRole('checkbox', { name: /Comparer la tentative/ })
    expect(boxes).toHaveLength(2)
    const { default: userEvent } = await import('@testing-library/user-event')
    expect(screen.getByRole('button', { name: 'Comparer' })).toBeDisabled()
    await userEvent.click(boxes[0])
    await userEvent.click(boxes[1])
    await userEvent.click(screen.getByRole('button', { name: 'Comparer' }))
    expect(await screen.findByRole('heading', { name: 'Comparaison de deux tentatives' })).toBeInTheDocument()
  })
})
