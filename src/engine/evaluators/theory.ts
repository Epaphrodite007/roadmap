// Évaluateur Théorie : notation déterministe dans le navigateur, sans réseau.
import type {
  Evaluator, SubmissionPayload, TestResult, TheoryAnswer, TheoryTest, VersionContent,
} from '../types'

export function normalizeText(s: string): string {
  return s.trim().replace(/\s+/g, ' ').toLowerCase()
}

const OCTET = /^(0|[1-9]\d{0,2})$/

/** a.b.c.d ou a.b.c.d/n, sans zéros de tête ; renvoie l'entrée rognée si valide, sinon null. */
export function canonicalIp(s: string): string | null {
  const t = s.trim()
  const [addr, prefix, ...rest] = t.split('/')
  if (rest.length > 0) return null
  const octets = addr.split('.')
  if (octets.length !== 4) return null
  if (!octets.every((o) => OCTET.test(o) && Number(o) <= 255)) return null
  if (prefix !== undefined && !(/^(0|[1-9]\d?)$/.test(prefix) && Number(prefix) <= 32)) return null
  return t
}

const isTheory = (t: unknown): t is TheoryTest =>
  typeof t === 'object' && t !== null && 'prompt' in t && 'answer' in t

function expectedText(a: TheoryAnswer): string {
  switch (a.type) {
    case 'choix': return a.correct.map((i) => a.options[i]).join(' ; ')
    case 'texte': return a.accepted[0] ?? ''
    case 'ip': return a.value
    case 'nombre': return String(a.value)
  }
}

function obtainedText(a: TheoryAnswer, v: string | number[]): string {
  if (a.type === 'choix' && Array.isArray(v)) return v.map((i) => a.options[i] ?? String(i)).join(' ; ')
  return Array.isArray(v) ? v.join(' ; ') : v
}

function isCorrect(a: TheoryAnswer, v: string | number[]): boolean {
  switch (a.type) {
    case 'choix': {
      if (!Array.isArray(v)) return false
      const given = new Set(v)
      const right = new Set(a.correct)
      return given.size === right.size && [...right].every((i) => given.has(i))
    }
    case 'texte':
      return typeof v === 'string' && a.accepted.some((x) => normalizeText(x) === normalizeText(v))
    case 'ip': {
      if (typeof v !== 'string') return false
      const got = canonicalIp(v)
      return got !== null && got === canonicalIp(a.value)
    }
    case 'nombre': {
      if (typeof v !== 'string') return false
      // Notation décimale simple seulement : ni hexadécimal, ni exposant, ni Infinity.
      const texte = v.trim()
      return /^-?\d+(\.\d+)?$/.test(texte) && Number(texte) === a.value
    }
  }
}

function grade(test: TheoryTest, answers: Record<string, string | number[]>): TestResult {
  const given = Object.prototype.hasOwnProperty.call(answers, test.id) ? answers[test.id] : undefined
  const base = {
    testId: test.id, label: test.label, description: test.description, categoryId: test.categoryId,
    weight: test.weight, critical: test.critical,
    expected: test.public ? expectedText(test.answer) : null,
    durationMs: 0, diagnostic: null,
  }
  if (given === undefined) {
    return { ...base, status: 'FAIL', obtained: null, comment: 'Sans réponse' }
  }
  const ok = isCorrect(test.answer, given)
  return {
    ...base,
    status: ok ? 'PASS' : 'FAIL',
    obtained: obtainedText(test.answer, given),
    comment: ok ? 'Réponse correcte' : 'Réponse incorrecte',
  }
}

export const theoryEvaluator: Evaluator = {
  kind: 'theorie',

  checkSubmission(_content: VersionContent, payload: SubmissionPayload): string[] {
    if (!('answers' in payload)) return ['Format de soumission invalide']
    if (Object.keys(payload.answers).length === 0) return ['Aucune réponse']
    return []
  },

  async evaluate(content, payload) {
    const answers = 'answers' in payload ? payload.answers : {}
    const results = content.tests.filter(isTheory).map((t) => grade(t, answers))
    return { ok: true, results, tools: { moteur: 'theorie-1' } }
  },
}
