// Validation de structure du contenu fourni : aucune exécution, aucun correcteur.
import { describe, expect, it } from 'vitest'
import { createDb } from '@/db/db'
import { newId, seedId } from '@/domain/ids'
import { canonicalIp } from '@/engine/evaluators/theory'
import { contentHash } from '@/engine/hash'
import type { ExecTest, SqlTest, TheoryAnswer, TheoryTest, VersionContent } from '@/engine/types'
import { EVALUATION_CONTENT } from './content'
import { seedEvaluationContent } from './seedEvaluation'

const REGLES_STYLE = ['C-F3', 'C-F4', 'C-F5', 'C-O3', 'C-L3']
const MEMOIRE = ['c-strdup', 'c-liste-chainee', 'c-transfert-split']
const entier = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n)

const versions = EVALUATION_CONTENT.assessments.flatMap((b) =>
  b.versions.map((content, i) => ({ slug: b.assessment.slug, kind: b.assessment.kind, number: i + 1, content })),
)

function reponseBienFormee(a: TheoryAnswer): string | null {
  switch (a.type) {
    case 'choix': {
      if (a.options.length < 2) return 'moins de deux options'
      if (new Set(a.options).size !== a.options.length) return 'options en double'
      if (a.options.some((o) => o.trim() === '')) return 'option vide'
      if (a.correct.length === 0) return 'aucune bonne réponse'
      if (new Set(a.correct).size !== a.correct.length) return 'indices en double'
      if (!a.correct.every((i) => entier(i) && i >= 0 && i < a.options.length)) return 'indice hors des options'
      return null
    }
    case 'texte':
      return a.accepted.length > 0 && a.accepted.every((x) => x.trim() !== '') ? null : 'réponses acceptées vides'
    case 'ip':
      return canonicalIp(a.value) !== null ? null : `adresse invalide : ${a.value}`
    case 'nombre':
      return Number.isFinite(a.value) ? null : 'nombre non fini'
  }
}

describe('structure du contenu fourni', () => {
  it('slugs uniques, compétences et politiques cohérentes', () => {
    const { competencies, policies, assessments } = EVALUATION_CONTENT
    const compSlugs = competencies.map((c) => c.slug)
    const assSlugs = assessments.map((b) => b.assessment.slug)
    expect(new Set(compSlugs).size).toBe(compSlugs.length)
    expect(new Set(assSlugs).size).toBe(assSlugs.length)
    expect(compSlugs).toHaveLength(7)
    expect(assSlugs).toHaveLength(13)
    for (const c of competencies) {
      expect('ABCDEFGHIJ'.includes(c.skillCode) && c.skillCode.length === 1, c.slug).toBe(true)
      expect(policies.filter((p) => p.competencySlug === c.slug && p.version === 1), c.slug).toHaveLength(1)
      expect(c.objectives.length, c.slug).toBeGreaterThan(0)
    }
    for (const b of assessments) {
      expect(compSlugs, b.assessment.slug).toContain(b.assessment.competencySlug)
      expect(b.versions.length).toBeGreaterThan(0)
      for (const p of b.assessment.prerequisiteSlugs) expect(assSlugs).toContain(p)
    }
    for (const p of policies) {
      const siennes = assessments.filter((b) => b.assessment.competencySlug === p.competencySlug)
      for (const slug of p.requiredAssessmentSlugs) {
        expect(siennes.map((b) => b.assessment.slug), `${p.competencySlug} → ${slug}`).toContain(slug)
      }
      expect(p.minPassedCount).toBeLessThanOrEqual(siennes.length)
      expect(p.minScorePerAssessment).toBeGreaterThanOrEqual(1)
      if (p.requireTransfer) expect(siennes.some((b) => b.assessment.transfer)).toBe(true)
    }
  })

  describe.each(versions)('$slug v$number', ({ slug, kind, content }) => {
    const v: VersionContent = content

    it('barème : ids uniques, points entiers positifs, total 100, seuil valide', () => {
      const ids = v.rubric.map((c) => c.id)
      expect(new Set(ids).size).toBe(ids.length)
      for (const c of v.rubric) {
        expect(entier(c.points) && c.points > 0, c.id).toBe(true)
        expect(c.label.trim()).not.toBe('')
      }
      expect(v.rubric.reduce((s, c) => s + c.points, 0)).toBe(100)
      expect(entier(v.threshold) && v.threshold >= 1 && v.threshold <= 100).toBe(true)
    })

    it('tests : ids uniques, poids entiers positifs, catégories résolues, ≥4 tests dont ≥1 caché et ≥1 critique', () => {
      const ids = v.tests.map((t) => t.id)
      expect(new Set(ids).size).toBe(ids.length)
      expect(v.tests.length).toBeGreaterThanOrEqual(4)
      expect(v.tests.some((t) => !t.public)).toBe(true)
      expect(v.tests.some((t) => t.critical)).toBe(true)
      const categories = new Set(v.rubric.map((c) => c.id))
      for (const t of v.tests) {
        expect(entier(t.weight) && t.weight > 0, t.id).toBe(true)
        expect(categories.has(t.categoryId), `${t.id} → ${t.categoryId}`).toBe(true)
        expect(t.label.trim(), t.id).not.toBe('')
      }
      // Une catégorie sans test serait silencieusement « non applicable » : interdit.
      for (const c of v.rubric) expect(v.tests.some((t) => t.categoryId === c.id), c.id).toBe(true)
    })

    it('textes : sujet, objectifs, consignes, et chaque fichier attendu y est nommé', () => {
      expect(v.subject.trim()).not.toBe('')
      expect(v.objectives.length).toBeGreaterThan(0)
      expect(v.instructions.trim()).not.toBe('')
      expect(v.estimatedMinutes).toBeGreaterThan(0)
      expect(v.subject).toContain(String(v.threshold))
      for (const f of v.expectedFiles) expect(v.instructions, f).toContain(f)
    })

    if (kind === 'c') {
      it('C : cflags, style actif, tests style: bien formés, harness fourni', () => {
        expect(v.recipe.kind).toBe('c')
        if (v.recipe.kind !== 'c') return
        expect(v.recipe.cflags).toEqual(['-std=c11', '-Wall', '-Wextra', '-Werror'])
        expect(v.recipe.style).toBe(true)
        expect(v.recipe.support.some((f) => f.name === 'harness.c')).toBe(true)
        expect(v.expectedFiles.length).toBeGreaterThan(0)
        expect(v.expectedFiles.every((f) => f.endsWith('.c'))).toBe(true)
        const style = v.tests.filter((t) => t.id.startsWith('style:')) as ExecTest[]
        expect(style.map((t) => t.id.slice(6)).sort()).toEqual([...REGLES_STYLE].sort())
        for (const t of style) {
          expect(t.argv).toEqual([])
          expect(t.categoryId).toBe('norme')
        }
        expect(v.rubric.map((c) => c.id)).toEqual(['fonc', 'limites', 'erreurs', 'norme', 'robustesse'])
        for (const t of v.tests as ExecTest[]) {
          if (t.memcheck) expect(t.argv.length > 0, t.id).toBe(true)
        }
        if (MEMOIRE.includes(slug)) {
          expect((v.tests as ExecTest[]).some((t) => t.memcheck && t.critical), 'memcheck critique').toBe(true)
        }
      })
    } else {
      it('hors C : aucun test style:', () => {
        expect(v.tests.some((t) => t.id.startsWith('style:'))).toBe(false)
      })
    }

    if (kind === 'python') {
      it('Python : harness.py fourni, module attendu', () => {
        expect(v.recipe.kind).toBe('python')
        if (v.recipe.kind !== 'python') return
        expect(v.recipe.support.some((f) => f.name === 'harness.py')).toBe(true)
        expect(v.expectedFiles.every((f) => f.endsWith('.py'))).toBe(true)
        expect(v.expectedFiles.length).toBeGreaterThan(0)
      })
    }

    if (kind === 'sql') {
      it('SQL : fichier requete.sql, schéma, tests SQL sans requête de contrôle', () => {
        expect(v.recipe.kind).toBe('sql')
        if (v.recipe.kind !== 'sql') return
        expect(v.expectedFiles).toEqual(['requete.sql'])
        expect(v.recipe.schemaSql).toContain('CREATE TABLE')
        for (const t of v.tests as SqlTest[]) {
          expect(t.setupSql, t.id).toContain('INSERT')
          expect(t.check.query).toBeNull()
          expect(t.check.columns.length).toBeGreaterThan(0)
          for (const row of t.check.rows) expect(row, t.id).toHaveLength(t.check.columns.length)
        }
      })
    }

    if (kind === 'theorie') {
      it('théorie : pas de fichier, réponses bien formées', () => {
        expect(v.recipe.kind).toBe('theorie')
        expect(v.expectedFiles).toEqual([])
        for (const t of v.tests as TheoryTest[]) {
          expect(t.prompt.trim(), t.id).not.toBe('')
          expect(reponseBienFormee(t.answer), t.id).toBeNull()
        }
      })
    }
  })

  it('contentHash : celui qui est écrit en base est celui du contenu de la version', async () => {
    const db = createDb('test-' + newId())
    await seedEvaluationContent(db)
    const rows = await db.assessmentVersions.toArray()
    expect(rows).toHaveLength(versions.length)
    for (const row of rows) {
      expect(row.contentHash).toBe(await contentHash(row.content))
    }
    for (const { slug, number, content } of versions) {
      const row = rows.find((r) => r.id === seedId(`eval:version:${slug}:${number}`))
      expect(row, slug).toBeDefined()
      expect(row!.contentHash, slug).toBe(await contentHash(content))
    }
  })
})
