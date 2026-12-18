// Ajoute le contenu d'évaluation fourni (compétences, politiques, épreuves, versions).
// Idempotent et indépendant de `seedIfEmpty` : il tourne à chaque démarrage, y compris pour
// une base v1 déjà préchargée. Il n'ajoute que les ids absents ; il ne modifie ni ne supprime
// jamais une ligne existante (une épreuve modifiée reçoit une nouvelle version, donc un nouvel id).
import { db as defaultDb, type RoadmapDB } from '@/db/db'
import { stamp } from '@/db/repo/base'
import { seedId } from '@/domain/ids'
import type { Assessment, AssessmentVersion, Competency, CompetencyPolicy } from '@/domain/types'
import { contentHash } from '@/engine/hash'
import { SEED_EPOCH } from '@/seed/seed'
import { EVALUATION_CONTENT } from './content'

const competencyId = (slug: string) => seedId(`eval:competency:${slug}`)
const assessmentId = (slug: string) => seedId(`eval:assessment:${slug}`)
const versionId = (slug: string, n: number) => seedId(`eval:version:${slug}:${n}`)
const policyId = (slug: string, v: number) => seedId(`eval:policy:${slug}:${v}`)

const fourni = <T extends object>(data: T) => stamp(data, 'fourni', SEED_EPOCH)

/** Toutes les lignes du contenu fourni, ids déterministes ; les empreintes sont calculées ici. */
async function construire() {
  const { competencies, policies, assessments } = EVALUATION_CONTENT

  const rows = {
    competencies: [] as Competency[],
    competencyPolicies: [] as CompetencyPolicy[],
    assessments: [] as Assessment[],
    assessmentVersions: [] as AssessmentVersion[],
  }

  for (const c of competencies) {
    const policy = policies.filter((p) => p.competencySlug === c.slug).sort((a, b) => b.version - a.version)[0]
    rows.competencies.push(fourni({
      id: competencyId(c.slug),
      skillId: seedId(`skill:${c.skillCode}`),
      moduleId: null,
      title: c.title,
      description: c.description,
      objectives: c.objectives,
      subCompetencies: c.subCompetencies,
      level: c.level,
      policyId: policyId(c.slug, policy.version),
      sortOrder: c.sortOrder,
    }))
  }

  for (const p of policies) {
    rows.competencyPolicies.push(fourni({
      id: policyId(p.competencySlug, p.version),
      competencyId: competencyId(p.competencySlug),
      version: p.version,
      rules: {
        requiredAssessmentIds: p.requiredAssessmentSlugs.map(assessmentId),
        minScorePerAssessment: p.minScorePerAssessment,
        minPassedCount: p.minPassedCount,
        minAverage: p.minAverage,
        requireTransfer: p.requireTransfer,
        validityDays: p.validityDays,
      },
    }))
  }

  for (const { assessment: a, versions } of assessments) {
    rows.assessments.push(fourni({
      id: assessmentId(a.slug),
      competencyId: competencyId(a.competencySlug),
      kind: a.kind,
      title: a.title,
      // Les versions sont rangées par numéro croissant : la dernière est la plus haute.
      currentVersionId: versionId(a.slug, versions.length),
      maxAttempts: a.maxAttempts,
      prerequisiteAssessmentIds: a.prerequisiteSlugs.map(assessmentId),
      transfer: a.transfer,
      sortOrder: a.sortOrder,
    }))
    for (const [i, content] of versions.entries()) {
      rows.assessmentVersions.push(fourni({
        id: versionId(a.slug, i + 1),
        assessmentId: assessmentId(a.slug),
        number: i + 1,
        content,
        // Calculée avant la transaction : crypto.subtle n'est pas une opération IndexedDB.
        contentHash: await contentHash(content),
      }))
    }
  }
  return rows
}

/**
 * `_now` est réservé : toutes les lignes fournies sont horodatées `SEED_EPOCH`, jamais
 * à l'heure du démarrage, pour ne pas l'emporter sur une vraie modification en synchronisation.
 */
export async function seedEvaluationContent(
  database: RoadmapDB = defaultDb,
  _now: Date = new Date(),
): Promise<{ added: number }> {
  const rows = await construire()
  return database.transaction(
    'rw',
    [database.competencies, database.competencyPolicies, database.assessments, database.assessmentVersions],
    async () => {
      let added = 0
      for (const [name, list] of Object.entries(rows)) {
        const table = database.table(name)
        const existing = await table.bulkGet(list.map((r) => r.id))
        const missing = list.filter((_, i) => existing[i] === undefined)
        if (missing.length > 0) await table.bulkAdd(missing)
        added += missing.length
      }
      return { added }
    },
  )
}
