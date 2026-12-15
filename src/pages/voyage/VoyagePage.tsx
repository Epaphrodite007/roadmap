import { useEffect, useMemo, useRef } from 'react'
import { Link } from 'react-router-dom'
import { db, type RoadmapDB } from '@/db/db'
import { useLive } from '@/db/hooks'
import { alive, patch } from '@/db/repo/base'
import { loadDashboard } from '@/db/repo/dashboard'
import { todayLocal } from '@/domain/dates'
import { mountVoyage, type VoyageHandle } from '@/voyage/engine'
import { buildVoyage, type VoyageWeekItem } from '@/voyage/model'
import '@/voyage/voyage.css'

type Props = { database?: RoadmapDB; today?: string }

/** Le voyage : tes phases en 3D, de la phase 1 jusqu'au stage. */
export default function VoyagePage({ database = db, today = todayLocal() }: Props) {
  const data = useLive(async () => {
    const [dash, phases, goals, skills, modules, exercises, criteria] = await Promise.all([
      loadDashboard(today, database),
      database.phases.toArray(), database.goals.toArray(), database.skills.toArray(),
      database.modules.toArray(), database.exercises.toArray(), database.criteria.toArray(),
    ])
    const voyage = buildVoyage({
      phases: alive(phases), goals: alive(goals), skills: alive(skills), modules: alive(modules),
      exercises: alive(exercises), criteria: alive(criteria),
      prepReal: dash.prepReal, targetDate: dash.targetDate, today,
    })
    const week: VoyageWeekItem[] = dash.weekObjectives.map((o) => ({ id: o.id, label: o.label, done: o.done }))
    return { voyage, week }
  }, [today, database])

  const rootRef = useRef<HTMLDivElement>(null)
  const handle = useRef<VoyageHandle | null>(null)
  // La scène ne se reconstruit que si les phases changent, pas à chaque case cochée.
  const sceneKey = useMemo(() => (data ? JSON.stringify(data.voyage) : ''), [data])

  useEffect(() => {
    if (!sceneKey || !rootRef.current) return
    const h = mountVoyage(rootRef.current, JSON.parse(sceneKey), (id, done) => {
      void patch(database.weeklyObjectives, id, { done })
    })
    handle.current = h
    return () => {
      h.destroy()
      handle.current = null
    }
  }, [sceneKey, database])

  useEffect(() => {
    if (data) handle.current?.setWeek(data.week)
  }, [data, sceneKey])

  if (!data) return <div role="status" className="nova-kicker">Chargement…</div>

  return (
    <div className="voyage" ref={rootRef} data-testid="voyage">
      <div id="v-stage">
        <canvas id="v-gl" aria-hidden="true" />
        <div id="v-num" className="fx" aria-hidden="true" />
        <div id="v-ui" className="wait">
          <header>
            <Link to="/" className="icon glass press" aria-label="Revenir à la vue d'ensemble">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
            </Link>
            <div>
              <div className="over">Ma roadmap</div>
              <h1>2027</h1>
              <div className="note" id="v-note" />
            </div>
            <div className="tools">
              <button type="button" id="v-motionBtn" className="icon glass press" aria-label="Activer le mouvement du téléphone" hidden>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="7" y="2.5" width="10" height="19" rx="2.5" /><path d="M3 8c-1.3 2.5-1.3 5.5 0 8M21 8c1.3 2.5 1.3 5.5 0 8" /></svg>
              </button>
              <button type="button" id="v-allBtn" className="icon glass press" aria-label="Voir toutes les phases" aria-expanded="false">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5.5" /><circle cx="12" cy="12" r="2" /></svg>
              </button>
              <div className="ring" role="img" id="v-ringWrap" aria-label="Préparation 2027">
                <svg width="58" height="58" viewBox="0 0 58 58" aria-hidden="true"><circle cx="29" cy="29" r="24" fill="none" stroke="rgba(255,255,255,.1)" strokeWidth="4" /><circle id="v-ringArc" cx="29" cy="29" r="24" fill="none" stroke="#D4AF6A" strokeWidth="4" strokeLinecap="round" strokeDasharray="0 151" /></svg>
                <b id="v-ringTxt">0%</b>
              </div>
            </div>
          </header>
          <div className="spacer" />
          <section id="v-content" className="fx" aria-live="polite" />
          <nav aria-label="Voyager dans les phases">
            <button type="button" id="v-prev" className="icon glass press" aria-label="Phase précédente"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg></button>
            <div id="v-ticks" />
            <button type="button" id="v-next" className="icon glass press" aria-label="Phase suivante"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg></button>
          </nav>
          <button type="button" id="v-weekBtn" className="glass press" aria-expanded="false" aria-controls="v-week">
            <span className="dot" /><strong>Cette semaine</strong><small id="v-weekCount" />
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#A7ABB0" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 15l6-6 6 6" /></svg>
          </button>
        </div>

        <section id="v-week" className="sheet" role="dialog" aria-label="Cette semaine">
          <div className="shead"><h3>Cette semaine</h3><button type="button" className="icon" data-close aria-label="Fermer" style={{ background: 'none', border: 0 }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#A7ABB0" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg></button></div>
          <div id="v-acts" />
        </section>

        <section id="v-all" className="sheet" role="dialog" aria-label="Toutes les phases">
          <div className="shead"><h3>Toutes les phases</h3><button type="button" className="icon" data-close aria-label="Fermer" style={{ background: 'none', border: 0 }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#A7ABB0" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg></button></div>
          <div id="v-grid" />
        </section>

        <div id="v-intro" aria-hidden="true"><strong>2027</strong><span>Ton voyage</span></div>
      </div>
    </div>
  )
}
