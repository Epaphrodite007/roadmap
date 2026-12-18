// Client HTTP du correcteur local : traduit le protocole brut en TestResult, sans jamais inventer de statut.
import { checkCStyle } from '../cstyle'
import {
  TEST_STATUS_LABELS,
  type EngineError, type Evaluator, type ExecTest, type SqlTest, type SubmissionPayload,
  type SubmittedFile, type TestResult, type TestStatus, type VersionContent,
} from '../types'

export interface RunnerConfig { url: string; token: string | null; fetchImpl?: typeof fetch }

/** Le correcteur a refusé la soumission (400) : problème de soumission, pas erreur moteur. */
export class SubmissionRejected extends Error {
  constructor(public readonly problems: string[]) {
    super(problems.join(' ; '))
    this.name = 'SubmissionRejected'
  }
}

const NOM_VALIDE = /^[A-Za-z0-9_.-]{1,64}$/
const STATUTS: readonly string[] = ['PASS', 'FAIL', 'ERROR', 'TIMEOUT', 'SKIPPED', 'NOT_APPLICABLE']
const STYLE_PREFIX = 'style:'

const err = (code: EngineError['code'], message: string): EngineError => ({ code, message })
const INJOIGNABLE = err('correcteur-injoignable', 'Correcteur injoignable : lance `npm run correcteur` sur ton PC.')
const JETON = err('jeton-refuse', 'Jeton refusé : colle le jeton affiché par le correcteur dans Paramètres.')
const ISOLATION = err('isolation-indisponible', 'Isolation indisponible : le correcteur refuse d’exécuter du code hors sandbox.')
const INTERROMPUE = err('interne', 'Évaluation interrompue')

type Outcome<T> = { ok: true; value: T } | { ok: false; error: EngineError }

function joindre(base: string, chemin: string): string {
  return `${base.replace(/\/+$/, '')}${chemin}`
}

/** Appelle le correcteur et traduit les échecs de transport / de protocole ; renvoie le JSON d'un 200. */
async function appeler(
  cfg: RunnerConfig, chemin: string, init: RequestInit, signal?: AbortSignal,
): Promise<Outcome<Record<string, unknown>>> {
  if (cfg.token === null) return { ok: false, error: JETON }
  const f = cfg.fetchImpl ?? fetch
  let res: Response
  try {
    res = await f(joindre(cfg.url, chemin), {
      ...init,
      headers: { ...(init.headers as Record<string, string>), Authorization: `Bearer ${cfg.token}` },
      signal,
    })
  } catch (e) {
    const abandon = signal?.aborted || (e instanceof Error && e.name === 'AbortError')
    return { ok: false, error: abandon ? INTERROMPUE : INJOIGNABLE }
  }
  let corps: unknown
  try {
    corps = await res.json()
  } catch {
    return { ok: false, error: err('interne', `Réponse illisible du correcteur (HTTP ${res.status})`) }
  }
  const objet = corps !== null && typeof corps === 'object' && !Array.isArray(corps) ? (corps as Record<string, unknown>) : null
  if (objet === null) return { ok: false, error: err('interne', 'Réponse inattendue du correcteur') }
  const message = typeof objet.message === 'string' ? objet.message : ''
  if (res.status === 401) return { ok: false, error: JETON }
  if (res.status === 503) return { ok: false, error: ISOLATION }
  if (res.status === 400 && objet.erreur === 'soumission-invalide') throw new SubmissionRejected([message || 'Soumission invalide'])
  if (res.status === 500 && objet.erreur === 'recette-invalide') {
    return { ok: false, error: err('recette-invalide', message || 'Recette invalide') }
  }
  if (res.status !== 200) {
    return { ok: false, error: err('interne', message || `Réponse inattendue du correcteur (HTTP ${res.status})`) }
  }
  return { ok: true, value: objet }
}

export async function pingRunner(cfg: RunnerConfig): Promise<
  | { ok: true; isolation: boolean; correcteur: string; outils: Record<string, string> }
  | { ok: false; error: EngineError }
> {
  try {
    const r = await appeler(cfg, '/sante', { method: 'GET' })
    if (!r.ok) return r
    const { correcteur, isolation, outils } = r.value
    if (typeof correcteur !== 'string' || typeof isolation !== 'boolean') {
      return { ok: false, error: err('interne', 'Réponse /sante inattendue') }
    }
    return { ok: true, isolation, correcteur, outils: texteRecord(outils) }
  } catch (e) {
    return { ok: false, error: err('interne', e instanceof Error ? e.message : String(e)) }
  }
}

function texteRecord(v: unknown): Record<string, string> {
  const out: Record<string, string> = {}
  if (v !== null && typeof v === 'object') {
    for (const [k, val] of Object.entries(v)) out[k] = String(val)
  }
  return out
}

const estTheorie = (t: { id: string }): boolean => 'answer' in t
const estStyle = (t: { id: string }) => t.id.startsWith(STYLE_PREFIX)

function attendu(t: ExecTest | SqlTest): string | null {
  if (!t.public) return null
  if ('check' in t) return JSON.stringify({ columns: t.check.columns, rows: t.check.rows })
  return t.expectStdout
}

interface Brut { testId: string; status: TestStatus; obtained: string | null; durationMs: number; diagnostic: string | null }

function lireBruts(resultats: unknown): Brut[] | null {
  if (!Array.isArray(resultats)) return null
  const out: Brut[] = []
  for (const r of resultats) {
    if (r === null || typeof r !== 'object') return null
    const o = r as Record<string, unknown>
    if (typeof o.testId !== 'string' || typeof o.status !== 'string' || !STATUTS.includes(o.status)) return null
    out.push({
      testId: o.testId,
      status: o.status as TestStatus,
      obtained: typeof o.obtained === 'string' ? o.obtained : null,
      durationMs: typeof o.durationMs === 'number' ? o.durationMs : 0,
      diagnostic: typeof o.diagnostic === 'string' ? o.diagnostic : null,
    })
  }
  return out
}

function resultatStyle(t: ExecTest | SqlTest, files: SubmittedFile[], compileOk: boolean): TestResult | null {
  if (!compileOk) {
    // Un fichier qui ne compile pas ne gagne aucun point de norme.
    return {
      testId: t.id, label: t.label, description: t.description, categoryId: t.categoryId, weight: t.weight,
      critical: t.critical, status: 'SKIPPED', expected: null, obtained: null,
      comment: TEST_STATUS_LABELS.SKIPPED, durationMs: 0, diagnostic: 'Non évalué : la compilation a échoué',
    }
  }
  const regle = checkCStyle(files).find((r) => r.rule === t.id.slice(STYLE_PREFIX.length))
  if (!regle) return null
  const ok = regle.violations.length === 0
  return {
    testId: t.id, label: t.label, description: t.description, categoryId: t.categoryId, weight: t.weight,
    critical: t.critical, status: ok ? 'PASS' : 'FAIL', expected: null, obtained: null,
    comment: regle.label, durationMs: 0, diagnostic: ok ? null : regle.violations.join('\n'),
  }
}

export function createRunnerEvaluator(kind: 'c' | 'python' | 'sql', cfg: RunnerConfig): Evaluator {
  return {
    kind,

    checkSubmission(content: VersionContent, payload: SubmissionPayload): string[] {
      if (!('files' in payload)) return ['Format de soumission invalide']
      const problemes: string[] = []
      for (const nom of content.expectedFiles) {
        const f = payload.files.find((x) => x.name === nom)
        if (!f) problemes.push(`Fichier manquant : ${nom}`)
        else if (f.content.trim() === '') problemes.push(`Fichier vide : ${nom}`)
      }
      for (const f of payload.files) {
        if (!NOM_VALIDE.test(f.name) || f.name === '.' || f.name === '..') {
          problemes.push(`Nom de fichier invalide : ${f.name}`)
        }
      }
      return problemes
    },

    async evaluate(content, payload, signal) {
      if (!('files' in payload)) return { ok: false, error: err('interne', 'Format de soumission invalide') }
      const declares = content.tests.filter((t): t is ExecTest | SqlTest => !estTheorie(t))
      const aEnvoyer = declares.filter((t) => !estStyle(t))
      const r = await appeler(cfg, '/executer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ recipe: content.recipe, files: payload.files, tests: aEnvoyer }),
      }, signal)
      if (!r.ok) return r
      const bruts = lireBruts(r.value.resultats)
      if (bruts === null || typeof r.value.correcteur !== 'string') {
        return { ok: false, error: err('interne', 'Réponse du correcteur inattendue') }
      }
      const parId = new Map(bruts.map((b) => [b.testId, b]))
      const compile = r.value.compile
      const compileOk = !(compile !== null && typeof compile === 'object' && (compile as { ok?: unknown }).ok === false)
      const styleActif = content.recipe.kind === 'c' && content.recipe.style
      const results: TestResult[] = []
      for (const t of declares) {
        if (styleActif && estStyle(t)) {
          const s = resultatStyle(t, payload.files, compileOk)
          if (!s) return { ok: false, error: err('interne', `Règle de style inconnue : ${t.id}`) }
          results.push(s)
          continue
        }
        const b = parId.get(t.id)
        if (!b) return { ok: false, error: err('interne', `Résultat manquant du correcteur pour le test ${t.id}`) }
        results.push({
          testId: t.id, label: t.label, description: t.description, categoryId: t.categoryId, weight: t.weight,
          critical: t.critical, status: b.status, expected: attendu(t), obtained: b.obtained,
          comment: TEST_STATUS_LABELS[b.status], durationMs: b.durationMs, diagnostic: b.diagnostic,
        })
      }
      return { ok: true, results, tools: { ...texteRecord(r.value.outils), correcteur: r.value.correcteur } }
    },
  }
}
