import { Link, useParams } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import { db, type RoadmapDB } from '@/db/db'
import { useLive } from '@/db/hooks'
import { getRun } from '@/db/repo/evaluation'
import type { EvaluationRun } from '@/domain/types'
import { TEST_STATUS_LABELS, type TestResult, type VersionContent } from '@/engine/types'
import Empty from '@/ui/Empty'
import { displayLabel, formatDate, RUN_STATUS_LABELS } from './format'

interface Row { testId: string; label: string; a: TestResult | undefined; b: TestResult | undefined }

const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0')

function rows(a: EvaluationRun, b: EvaluationRun, ca: VersionContent, cb: VersionContent): Row[] {
  const ids = [...new Set([...a.results, ...b.results].map((r) => r.testId))]
  return ids.map((testId) => {
    const ra = a.results.find((r) => r.testId === testId)
    const rb = b.results.find((r) => r.testId === testId)
    const src = rb ?? ra!
    // Caché dans l'une ou l'autre version : on ne donne jamais son libellé.
    const hiddenIn = (c: VersionContent, r: TestResult | undefined) => (r ? displayLabel(c, r) : null)
    const la = hiddenIn(ca, ra)
    const lb = hiddenIn(cb, rb)
    const label = [lb, la].find((l) => l !== null && l.startsWith('Test caché')) ?? lb ?? la ?? src.label
    return { testId, label, a: ra, b: rb }
  })
}

export default function AttemptCompare({ database = db }: { database?: RoadmapDB }) {
  const { runA = '', runB = '' } = useParams()
  const data = useLive(async () => {
    const [a, b] = await Promise.all([getRun(runA, database), getRun(runB, database)])
    if (!a || !b) return { missing: true as const }
    const [va, vb, assessment] = await Promise.all([
      database.assessmentVersions.get(a.versionId), database.assessmentVersions.get(b.versionId), database.assessments.get(a.assessmentId),
    ])
    return { missing: false as const, a, b, va, vb, assessment }
  }, [database, runA, runB])

  if (data === undefined) return <div role="status" className="nova-kicker">Chargement…</div>
  if (data.missing || !data.va || !data.vb) {
    return (
      <div>
        <Empty title="Tentative introuvable" />
        <Link to="/evaluations">Retour aux évaluations</Link>
      </div>
    )
  }
  const { a, b, va, vb, assessment } = data
  const back = (
    <p className="back-link">
      <Link to={`/evaluations/${a.assessmentId}`}><ChevronLeft aria-hidden="true" />Retour à l’épreuve</Link>
    </p>
  )
  if (a.assessmentId !== b.assessmentId) {
    return (
      <div className="space-y-3">
        <h1 className="nova-page-title">Comparaison de deux tentatives</h1>
        <p role="alert">Ces deux tentatives ne portent pas sur la même épreuve : comparaison impossible.</p>
        <Link to="/evaluations">Retour aux évaluations</Link>
      </div>
    )
  }

  const table = rows(a, b, va.content, vb.content)
  // Transitions explicites : les autres statuts (erreur, non exécuté…) ne sont comptés ni en gain ni en perte.
  const gained = table.filter((r) => r.a?.status === 'FAIL' && r.b?.status === 'PASS')
  const lost = table.filter((r) => r.a?.status === 'PASS' && r.b?.status === 'FAIL')
  const cell = (r: TestResult | undefined) => (r ? TEST_STATUS_LABELS[r.status] : '—')
  const finalOf = (r: EvaluationRun) => (r.score ? `${r.score.final}/100` : 'sans note')

  const list = (title: string, items: Row[]) => (
    <section className="panel" aria-label={title}>
      <h2 className="panel-title">{title}</h2>
      {items.length === 0 ? <p className="roadmap-hint">Aucun</p> : <ul className="item-list">{items.map((r) => <li key={r.testId}>{r.label}</li>)}</ul>}
    </section>
  )

  return (
    <div className="space-y-5">
      {back}
      <h1 className="nova-page-title">Comparaison de deux tentatives</h1>
      <p className="roadmap-hint">{assessment?.title}</p>
      <section className="panel" aria-label="Notes">
        <p>Tentative A ({formatDate(a.startedAt)}) : {RUN_STATUS_LABELS[a.status]}, {finalOf(a)}</p>
        <p>Tentative B ({formatDate(b.startedAt)}) : {RUN_STATUS_LABELS[b.status]}, {finalOf(b)}</p>
        {a.score && b.score ? <p>{`Écart de note : ${signed(b.score.final - a.score.final)}`}</p> : <p className="roadmap-hint">Écart de note indisponible : une des tentatives n’a pas de note.</p>}
      </section>
      <section className="panel" aria-label="Tests">
        <table className="w-full text-left text-[13px]">
          <thead><tr><th>Test</th><th>Tentative A</th><th>Tentative B</th></tr></thead>
          <tbody>
            {table.map((r) => (
              <tr key={r.testId}><td>{r.label}</td><td>{cell(r.a)}</td><td>{cell(r.b)}</td></tr>
            ))}
          </tbody>
        </table>
      </section>
      {list('Passés de Échoué à Réussi', gained)}
      {list('Passés de Réussi à Échoué', lost)}
    </div>
  )
}
