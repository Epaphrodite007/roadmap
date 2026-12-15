import { db, type RoadmapDB } from '@/db/db'
import { useLive } from '@/db/hooks'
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
  if (!data) return <div role="status" className="nova-kicker">Chargement…</div>

  const countdown = data.countdownDays >= 0 ? `J-${data.countdownDays}` : `J+${-data.countdownDays}`
  const name = data.profile?.firstName
  return (
    <div>
      <header style={{ marginBottom: 14 }}>
        <h1 className="nova-page-title">{name ? `Bonjour, ${name}` : 'Bonjour'}</h1>
        {data.priorityGoal ? <p>{data.priorityGoal.title}</p> : null}
        <p className="nova-kicker">
          <strong>{countdown}</strong> · échéance le {formatDayFr(data.targetDate)}
        </p>
      </header>

      <div className="kpi-strip">
        <PrepCard real={data.prepReal} planned={data.prepPlanned} />
        <div className="kpi-cell">
          <span className="kpi-label">Planning 7 j</span>
          <span className="kpi-value">{data.planned7d}</span>
          <span className="kpi-meta">tâches à échéance</span>
        </div>
        <div className="kpi-cell">
          <span className="kpi-label">Tâches actives</span>
          <span className="kpi-value">{data.activeTasks}</span>
          <span className={`kpi-meta${data.overdueTasks > 0 ? ' is-alert' : ''}`}>
            {data.overdueTasks} en retard
          </span>
        </div>
        <div className="kpi-cell">
          <span className="kpi-label">Phase</span>
          <span className="kpi-value">{data.phase ? `Phase ${data.phase.number}` : '—'}</span>
          <span className="kpi-meta">{data.phase ? data.phase.objective : 'Aucune phase en cours'}</span>
          {data.phaseDaysLeft !== null ? <span className="kpi-meta">{data.phaseDaysLeft} j restants</span> : null}
        </div>
      </div>

      <div className="dashboard-columns">
        <div className="dashboard-primary-col">
          <TodayTasks tasks={data.todayTasks} today={today} database={database} />
          <WeekObjectives objectives={data.weekObjectives} />
          <Deadlines deadlines={data.deadlines} />
        </div>
        <div className="dashboard-primary-col">
          <SkillsToWork items={data.skillsToWork} />
          <ActiveProjects projects={data.projects} />
          <Suggestions items={data.suggestions} />
        </div>
      </div>
    </div>
  )
}
