import type { ParsedBackup, TableName } from '@/backup/backup'
import type { AndroidSettingsPatch } from '@/backup/android'
import { THEME_LABELS } from '@/theme/theme'
import Button from '@/ui/Button'
import { formatInstantFr } from './format'

export const TABLE_LABELS: Record<TableName, string> = {
  profiles: 'Profil',
  goals: 'Objectifs',
  phases: 'Phases',
  skills: 'Compétences',
  skillDependencies: 'Dépendances entre compétences',
  modules: 'Modules',
  lessons: 'Leçons',
  exercises: 'Exercices',
  criteria: 'Critères',
  projects: 'Projets',
  projectSkills: 'Liens projet–compétence',
  milestones: 'Jalons',
  tasks: 'Tâches',
  taskReschedules: 'Reports de tâches',
  subTasks: 'Sous-tâches',
  weeklyObjectives: 'Objectifs de la semaine',
  weekPlans: 'Charges de semaine',
  events: 'Événements',
  slotTemplates: 'Créneaux',
  internships: 'Stage',
  internshipSteps: 'Étapes du stage',
  applications: 'Candidatures',
  interviews: 'Entretiens',
  workSessions: 'Sessions de travail',
  weeklyReviews: 'Bilans de semaine',
  skillJournal: 'Journal des compétences',
  aiMessages: 'Messages de l\'assistant',
  settings: 'Paramètres',
  competencies: 'Compétences évaluées',
  assessments: 'Épreuves',
  assessmentVersions: 'Versions d\'épreuves',
  submissions: 'Soumissions',
  evaluationRuns: 'Exécutions d\'évaluation',
  competencyPolicies: 'Politiques de validation',
  competencyEvidence: 'Preuves de compétence',
  competencyHistory: 'Historique des compétences',
}

function appliedSettings(p: AndroidSettingsPatch): string[] {
  const out: string[] = []
  if (p.firstName) out.push(`Prénom : ${p.firstName}`)
  if (p.theme) out.push(`Thème : ${THEME_LABELS[p.theme]}`)
  if (p.ollamaUrl) out.push(`URL Ollama : ${p.ollamaUrl}`)
  if (p.ollamaModel) out.push(`Modèle Ollama : ${p.ollamaModel}`)
  if (p.morningSlot) out.push(`Matin Epitech : ${p.morningSlot.start}–${p.morningSlot.end}`)
  if (p.eveningSlot) out.push(`Soir perso : ${p.eveningSlot.start}–${p.eveningSlot.end}`)
  if (p.preferredMonths !== undefined) out.push(`Durée de stage souhaitée : ${p.preferredMonths} mois`)
  return out
}

function List({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null
  return (
    <div className="settings-preview-block">
      <h4 className="settings-preview-title">{title}</h4>
      <ul className="settings-preview-list">
        {items.map((it) => (
          <li key={it}>{it}</li>
        ))}
      </ul>
    </div>
  )
}

type Props = {
  parsed: Exclude<ParsedBackup, { kind: 'error' }>
  busy: boolean
  onConfirm: () => void
  onCancel: () => void
}

/** Aperçu d'un fichier lu : rien n'est écrit avant « Confirmer l'import ». */
export default function ImportPreview({ parsed, busy, onConfirm, onCancel }: Props) {
  const file = parsed.kind === 'web' ? parsed.file : parsed.converted
  const counts = (Object.keys(TABLE_LABELS) as TableName[])
    .filter((t) => file.data[t].length > 0)
    .map((t) => [t, file.data[t].length] as const)

  return (
    <section className="settings-preview" aria-label="Aperçu de l'import">
      <h3 className="panel-title">
        {parsed.kind === 'web' ? 'Sauvegarde du site' : 'Sauvegarde de l\'app Android'}, exportée le {formatInstantFr(file.exportedAt)}
      </h3>
      <p className="roadmap-hint">
        {parsed.kind === 'web'
          ? 'Cet import remplacera toutes tes données actuelles. Un export de l\'état actuel sera téléchargé juste avant.'
          : 'Ces données seront ajoutées aux tiennes. Les compétences et leurs niveaux ne sont pas modifiés.'}
      </p>

      <ul className="settings-counts">
        {counts.map(([t, n]) => (
          <li key={t}>
            <span>{TABLE_LABELS[t]}</span> <strong>{n}</strong>
          </li>
        ))}
      </ul>

      {parsed.kind === 'android' ? (
        <>
          <List title="Réglages repris" items={appliedSettings(parsed.report.settingsPatch)} />
          <List title="Réglages ignorés" items={parsed.report.ignoredSettings} />
          <List
            title="Exercices validés dans l'app Android, à reporter à la main après vérification"
            items={parsed.report.validatedExercises}
          />
          <List title="Liens retirés ou éléments écartés" items={parsed.report.droppedLinks} />
        </>
      ) : null}

      <div className="dash-quick">
        <Button onClick={onConfirm} disabled={busy}>Confirmer l'import</Button>
        <Button variant="secondary" onClick={onCancel} disabled={busy}>Annuler</Button>
      </div>
    </section>
  )
}
