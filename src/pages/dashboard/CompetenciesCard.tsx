import { Link } from 'react-router-dom'
import { db, type RoadmapDB } from '@/db/db'
import { useLive } from '@/db/hooks'
import { competencyStatus, listCompetencies } from '@/db/repo/evaluation'
import { useGlassNav } from '@/ui/glassNav'

/** « Compétences démontrées » : seules celles dont le statut moteur est MAITRISEE comptent (jamais `skills.level`). */
export default function CompetenciesCard({ database = db }: { database?: RoadmapDB }) {
  const go = useGlassNav()
  const counts = useLive(async () => {
    const all = await listCompetencies(undefined, database)
    const statuses = await Promise.all(all.map((c) => competencyStatus(c.id, database)))
    return { mastered: statuses.filter((s) => s.status === 'MAITRISEE').length, total: all.length }
  }, [database])
  return (
    <section className="panel" aria-labelledby="dash-competencies">
      <div className="panel-header">
        <h2 className="panel-title" id="dash-competencies">Compétences démontrées</h2>
      </div>
      {counts ? (
        <p>
          <strong>{counts.mastered} / {counts.total}</strong>{' '}
          <Link to="/evaluations/competences" onClick={go('/evaluations/competences', 'push')}>Voir mon profil de compétences</Link>
        </p>
      ) : (
        <p role="status" className="roadmap-hint">Chargement…</p>
      )}
    </section>
  )
}
