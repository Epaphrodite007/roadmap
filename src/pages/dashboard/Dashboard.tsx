import { db, type RoadmapDB } from '@/db/db'
import { useLive } from '@/db/hooks'
import { alive } from '@/db/repo/base'
import { loadDashboard } from '@/db/repo/dashboard'
import { todayLocal } from '@/domain/dates'
import CompetenciesCard from './CompetenciesCard'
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
  const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`
  return (
    <div className="dash">
      <section className="home" aria-labelledby="dash-hello">
        <h1 className="nova-page-title home-title" id="dash-hello">{name ? `Bonjour, ${name}` : 'Bonjour'}</h1>
        {data.priorityGoal ? <p className="home-goal">{data.priorityGoal.title}</p> : null}

        <PrepCard
          real={data.prepReal}
          planned={data.prepPlanned}
          phases={phases ?? []}
          today={today}
          target={data.targetDate}
          countdown={countdown}
        />

        <p className="home-summary">
          {data.phase ? (
            <>
              Tu es en <strong>{`Phase ${data.phase.number}`}</strong>, <em>{data.phase.objective}</em>
              {data.phaseDaysLeft !== null ? `, encore ${plural(data.phaseDaysLeft, 'jour', 'jours')}` : ''}.{' '}
            </>
          ) : (
            <>Aucune phase n'est en cours. </>
          )}
          {data.planned7d === 0
            ? "Aucune tâche n'arrive à échéance d'ici 7 jours. "
            : `${plural(data.planned7d, 'tâche arrive', 'tâches arrivent')} à échéance d'ici 7 jours. `}
          {data.activeTasks === 0
            ? "Aucune tâche n'est active."
            : plural(data.activeTasks, 'tâche est active', 'tâches sont actives')}
          {data.activeTasks > 0 && data.overdueTasks > 0 ? (
            <>
              , dont <span className="is-alert">{data.overdueTasks} en retard</span>
            </>
          ) : null}
          {data.activeTasks > 0 ? '.' : null}
        </p>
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
        <div className="bento-competencies">
          <CompetenciesCard database={database} />
        </div>
      </div>
    </div>
  )
}
