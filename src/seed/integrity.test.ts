import { describe, expect, it } from 'vitest'
import { buildSeed } from '@/seed/seed'
import { PHASES } from '@/seed/content/phases'
import { SKILLS } from '@/seed/content/skills'
import { FIRST_WEEK_TASKS } from '@/seed/content/firstWeeks'
import { PROJECTS } from '@/seed/content/projects'

const data = buildSeed(new Date(2026, 11, 15, 10, 0))

describe('intégrité du préchargement', () => {
  it('contient 10 compétences, de codes A à J', () => {
    expect(data.skills.map((s) => s.code)).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'])
    expect(SKILLS).toHaveLength(10)
  })

  it('chaque module a une compétence existante et des phases dans 1–6', () => {
    const skillIds = new Set(data.skills.map((s) => s.id))
    for (const m of data.modules) {
      expect(skillIds.has(m.skillId)).toBe(true)
      expect(m.phaseNumbers.length).toBeGreaterThan(0)
      for (const p of m.phaseNumbers) expect(p >= 1 && p <= 6).toBe(true)
    }
  })

  it('compte 47 modules (6+6+5+4+5+4+5+5+3+4)', () => {
    expect(data.modules).toHaveLength(47)
    const perSkill = SKILLS.map((s) => s.modules.length)
    expect(perSkill).toEqual([6, 6, 5, 4, 5, 4, 5, 5, 3, 4])
  })

  it('chaque projet a au moins une compétence, sauf les 3 projets « à inventorier » (compétences « À préciser »)', () => {
    expect(data.projects).toHaveLength(7)
    for (const p of data.projects) {
      const n = data.projectSkills.filter((ps) => ps.projectId === p.id).length
      if (p.kind === 'inventaire') expect(n).toBe(0)
      else expect(n).toBeGreaterThanOrEqual(1)
    }
    expect(PROJECTS.filter((p) => p.kind === 'inventaire').map((p) => p.name)).toEqual(['NOVA', 'QuiVote', 'ABYSS'])
  })

  it('chaque tâche a au moins un lien, sauf « Bilan hebdomadaire »', () => {
    for (const t of data.tasks) {
      const linked = t.skillId !== null || t.moduleId !== null || t.projectId !== null
      if (t.title.startsWith('Bilan hebdomadaire')) expect(linked).toBe(false)
      else expect(linked, t.title).toBe(true)
    }
  })

  it('les liens des tâches et objectifs pointent vers des enregistrements existants', () => {
    const ids = new Set([...data.skills, ...data.modules, ...data.projects].map((r) => r.id))
    for (const t of [...data.tasks, ...data.weeklyObjectives]) {
      for (const k of ['skillId', 'moduleId', 'projectId'] as const) {
        const v = (t as unknown as Record<string, string | null | undefined>)[k]
        if (v) expect(ids.has(v)).toBe(true)
      }
    }
    const skillIds = new Set(data.skills.map((s) => s.id))
    for (const d of data.skillDependencies) {
      expect(skillIds.has(d.skillId) && skillIds.has(d.requiresSkillId)).toBe(true)
    }
  })

  it('aucune compétence au niveau MAITRISE ; toutes à A_EVALUER', () => {
    for (const s of data.skills) {
      expect(s.level).not.toBe('MAITRISE')
      expect(s.level).toBe('A_EVALUER')
    }
  })

  it('evaluationNote vaut « Exposé via Epitech » pour A, « Travaille sous Ubuntu » pour E, sinon vide', () => {
    const note = Object.fromEntries(data.skills.map((s) => [s.code, s.evaluationNote]))
    expect(note.A).toBe('Exposé via Epitech')
    expect(note.E).toBe('Travaille sous Ubuntu')
    for (const c of ['B', 'C', 'D', 'F', 'G', 'H', 'I', 'J']) expect(note[c]).toBe('')
  })

  it('0 candidature et 0 entretien', () => {
    expect(data.applications).toHaveLength(0)
    expect(data.interviews).toHaveLength(0)
  })

  it('chaque jalon de phase tombe entre le début et la fin de sa phase', () => {
    expect(PHASES).toHaveLength(6)
    for (const p of PHASES) {
      for (const m of p.milestones) {
        expect(m.date >= p.start && m.date <= p.end, `${m.title} (${m.date})`).toBe(true)
      }
    }
    const dates = new Set(data.events.filter((e) => e.type === 'jalon').map((e) => e.start))
    for (const d of ['2027-01-03', '2027-01-31', '2027-02-01', '2027-02-28', '2027-03-31', '2027-04-30',
      '2027-05-15', '2027-05-31', '2027-06-01', '2027-12-31']) {
      expect(dates.has(d), d).toBe(true)
    }
  })

  it('tous les id sont uniques, toutes tables confondues', () => {
    const all = Object.values(data).flat().map((r) => r.id)
    expect(new Set(all).size).toBe(all.length)
  })

  it('toute URL de ressource commence par https://', () => {
    for (const s of data.skills) {
      for (const r of s.resources) if (r.url !== null) expect(r.url.startsWith('https://'), r.url).toBe(true)
    }
  })

  it('17 tâches de départ : 7 en semaine 0, 10 en semaine 1', () => {
    expect(FIRST_WEEK_TASKS).toHaveLength(17)
    expect(FIRST_WEEK_TASKS.filter((t) => t.week === 0)).toHaveLength(7)
    expect(FIRST_WEEK_TASKS.filter((t) => t.week === 1)).toHaveLength(10)
    expect(data.tasks).toHaveLength(17)
  })

  it('6 objectifs hebdomadaires, 9 objectifs (1 prioritaire + 8), 6 phases, 10 étapes de stage, 2 créneaux', () => {
    expect(data.weeklyObjectives).toHaveLength(6)
    expect(data.goals).toHaveLength(9)
    expect(data.goals.filter((g) => g.isPriority)).toHaveLength(1)
    expect(data.phases).toHaveLength(6)
    expect(data.internshipSteps).toHaveLength(10)
    expect(data.slotTemplates).toHaveLength(2)
    expect(data.profiles[0].firstName).toBe('Epaphrodite')
  })

  it('les étapes de stage datées et le projet backend ont leurs jalons', () => {
    const dated = data.internshipSteps.filter((s) => s.dueDate !== null).map((s) => s.dueDate)
    for (const d of ['2027-01-15', '2027-01-25', '2027-01-31', '2027-02-01']) expect(dated).toContain(d)
    expect(data.milestones.map((m) => m.dueDate)).toEqual(['2027-03-07', '2027-03-14', '2027-03-21', '2027-03-31', '2027-04-30'])
  })

  it('J1 : 1 h/semaine sur les phases 1 à 5, soit 1200 minutes', () => {
    const j1 = data.modules.find((m) => m.code === 'J1')!
    expect(j1.estimatedMinutes).toBe(1200)
    expect(j1.phaseNumbers).toEqual([1, 2, 3, 4, 5])
    expect(j1.objective).toMatch(/1 h par semaine/)
  })

  it('une leçon par notion, avec un identifiant déterministe', () => {
    const notions = data.modules.reduce((n, m) => n + m.notions.length, 0)
    expect(data.lessons).toHaveLength(notions)
    expect(data.lessons.every((l) => l.content === '' && !l.seen)).toBe(true)
  })

  it('aucun enregistrement n’est supprimé et tous portent une origine', () => {
    for (const r of Object.values(data).flat()) {
      expect(r.deletedAt).toBeNull()
      expect(['fourni', 'propose']).toContain(r.origin)
    }
  })
})
