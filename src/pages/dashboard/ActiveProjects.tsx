import type { ProjectCard } from '@/db/repo/dashboard'
import { PROJECT_STATUS_LABELS } from '@/domain/types'
import Empty from '@/ui/Empty'
import ProgressBar from '@/ui/ProgressBar'

export default function ActiveProjects({ projects }: { projects: ProjectCard[] }) {
  return (
    <section className="panel" aria-labelledby="dash-projects">
      <div className="panel-header">
        <h2 className="panel-title" id="dash-projects">Projets actifs</h2>
      </div>
      {projects.length === 0 ? (
        <Empty title="Aucun projet actif" />
      ) : (
        <ul className="dash-list">
          {projects.map(({ project, progress }) => (
            <li key={project.id} className="dash-row">
              <span>{project.name}</span>
              <span className="dash-row-meta">
                {PROJECT_STATUS_LABELS[project.status]}
                {progress !== null ? ` · ${Math.round(progress * 100)} %` : ''}
              </span>
              {progress !== null ? <ProgressBar value={progress} label={project.name} /> : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
