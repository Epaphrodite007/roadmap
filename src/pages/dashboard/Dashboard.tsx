import { db, type RoadmapDB } from '@/db/db'
import { useLive } from '@/db/hooks'
import { alive } from '@/db/repo/base'
import { loadDashboard } from '@/db/repo/dashboard'
import { formatDayFr, todayLocal } from '@/domain/dates'
import ActiveProjects from './ActiveProjects'
import Deadlines from './Deadlines'
import PrepCard from './PrepCard'
import SkillsToWork from './SkillsToWork'
import Suggestions from './Suggestions'
import TodayTasks from './TodayTasks'
import WeekObjectives from './WeekObjectives'

type Props = { database?: RoadmapDB; today?: string }

export default function Dashboard({ database = db, today = todayLocal() }: Props) {
  const data = useLive(() => loadDashboard(today, database), [today, database])
  const phases = useLive(async () => alive(await database.phases.toArray()), [database])
  if (!data) return <div role="status" className="nova-kicker">Chargement…</div>

  const countdown = data.countdownDays >= 0 ? `J-${data.countdownDays}` : `J+${-data.countdownDays}`
  const name = data.profile?.firstName
  return (
    <div className="dash">
      <section className="cockpit" aria-labelledby="dash-hello">
        <div className="cockpit-text">
          <h1 className="nova-page-title cockpit-hello" id="dash-hello">{name ? `Bonjour, ${name}` : 'Bonjour'}</h1>
          {data.priorityGoal ? <p className="cockpit-goal">{data.priorityGoal.title}</p> : null}
          <p className="cockpit-count">
            <strong className="countdown">{countdown}</strong>
            <span className="cockpit-count-meta">échéance le {formatDayFr(data.targetDate)}</span>
          </p>

          <dl className="instruments">
            <div className="instrument">
              <dt className="kpi-label">Planning 7 j</dt>
              <dd className="kpi-value">{data.planned7d}</dd>
              <dd className="kpi-meta">tâches à échéance</dd>
            </div>
            <div className="instrument">
              <dt className="kpi-label">Tâches actives</dt>
              <dd className="kpi-value">{data.activeTasks}</dd>
              <dd className={`kpi-meta${data.overdueTasks > 0 ? ' is-alert' : ''}`}>{data.overdueTasks} en retard</dd>
            </div>
            <div className="instrument instrument-phase">
              <dt className="kpi-label">Étape en cours</dt>
              <dd className="kpi-value">{data.phase ? `Phase ${data.phase.number}` : '—'}</dd>
              <dd className="kpi-meta">{data.phase ? data.phase.objective : 'Aucune phase en cours'}</dd>
              {data.phaseDaysLeft !== null ? <dd className="kpi-meta">{data.phaseDaysLeft} j restants</dd> : null}
            </div>
          </dl>
        </div>
        <PrepCard real={data.prepReal} planned={data.prepPlanned} phases={phases ?? []} today={today} />
      </section>

      <div className="bento">
        <div className="bento-today">
          <TodayTasks tasks={data.todayTasks} today={today} database={database} />
        </div>
        <div className="bento-week">
          <WeekObjectives objectives={data.weekObjectives} />
        </div>
        <div className="bento-deadlines">
          <Deadlines deadlines={data.deadlines} />
        </div>
        <div className="bento-skills">
          <SkillsToWork items={data.skillsToWork} />
        </div>
        <div className="bento-projects">
          <ActiveProjects projects={data.projects} />
        </div>
        <div className="bento-suggestions">
          <Suggestions items={data.suggestions} />
        </div>
      </div>
    </div>
  )
}
