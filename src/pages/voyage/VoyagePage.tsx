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
import { useGlassNav } from '@/ui/glassNav'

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
  const go = useGlassNav()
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

  const chevron = (d: string) => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
  )
  const sheetHead = (title: string) => (
    <div className="shead">
      <span className="grabber" aria-hidden="true" />
      <h3>{title}</h3>
      <button type="button" className="close" data-close aria-label="Fermer">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
    </div>
  )

  return (
    <div className="voyage" ref={rootRef} data-testid="voyage">
      <div id="v-stage">
        <canvas id="v-gl" aria-hidden="true" />
        <div id="v-num" className="fx" aria-hidden="true" />
        <div id="v-ui" className="wait">
          <header>
            <Link to="/" onClick={go('/', 'tab')} className="icon glass press" aria-label="Revenir à la vue d'ensemble">{chevron('M15 6l-6 6 6 6')}</Link>
            <div className="head-text">
              <h1>Ton voyage</h1>
              <p className="note" id="v-note" />
            </div>
            <div className="tools">
              <button type="button" id="v-motionBtn" className="icon glass press" aria-label="Activer le mouvement du téléphone" hidden>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="7" y="2.5" width="10" height="19" rx="2.5" /><path d="M3 8c-1.3 2.5-1.3 5.5 0 8M21 8c1.3 2.5 1.3 5.5 0 8" /></svg>
              </button>
              <button type="button" id="v-allBtn" className="icon glass press" aria-label="Voir toutes les phases" aria-expanded="false">
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><rect x="4" y="4" width="6.5" height="6.5" rx="1.8" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8" /></svg>
              </button>
              <div className="ring" role="img" id="v-ringWrap" aria-label="Préparation 2027">
                <svg width="52" height="52" viewBox="0 0 58 58" aria-hidden="true">
                  <defs>
                    <linearGradient id="v-ringGrad" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0" stopColor="#64D2FF" />
                      <stop offset="1" stopColor="#0A84FF" />
                    </linearGradient>
                  </defs>
                  <circle cx="29" cy="29" r="24" fill="none" stroke="rgba(120,160,255,.18)" strokeWidth="6" />
                  <circle id="v-ringArc" cx="29" cy="29" r="24" fill="none" stroke="url(#v-ringGrad)" strokeWidth="6" strokeLinecap="round" strokeDasharray="0 151" />
                </svg>
                <b id="v-ringTxt">0%</b>
              </div>
            </div>
          </header>
          <div className="spacer" />
          <section id="v-content" className="fx" aria-live="polite" />
          <nav aria-label="Voyager dans les phases">
            <button type="button" id="v-prev" className="icon glass press" aria-label="Phase précédente">{chevron('M15 6l-6 6 6 6')}</button>
            <div id="v-ticks" className="glass" />
            <button type="button" id="v-next" className="icon glass press" aria-label="Phase suivante">{chevron('M9 6l6 6-6 6')}</button>
          </nav>
          <button type="button" id="v-weekBtn" className="glass press" aria-expanded="false" aria-controls="v-week">
            <span className="week-icon" aria-hidden="true">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
            </span>
            <strong>Cette semaine</strong><small id="v-weekCount" />
            <svg className="up" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 15l6-6 6 6" /></svg>
          </button>
        </div>

        <section id="v-week" className="sheet" role="dialog" aria-label="Cette semaine">
          {sheetHead('Cette semaine')}
          <div id="v-acts" />
        </section>

        <section id="v-all" className="sheet" role="dialog" aria-label="Toutes les phases">
          {sheetHead('Toutes les phases')}
          <div id="v-grid" />
        </section>

        <div id="v-intro" aria-hidden="true"><strong>2027</strong><span>Ton voyage jusqu’au stage</span></div>
      </div>
    </div>
  )
}
