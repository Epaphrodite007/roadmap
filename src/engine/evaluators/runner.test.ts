import { describe, expect, it, vi } from 'vitest'
import { createRunnerEvaluator, pingRunner, SubmissionRejected } from './runner'
import type { ExecTest, VersionContent } from '../types'

function test(id: string, over: Partial<ExecTest> = {}): ExecTest {
  return {
    id, label: `T ${id}`, description: `d ${id}`, categoryId: 'fonc', weight: 2, critical: false, public: true,
    argv: [], stdin: '', expectStdout: 'ok\n', expectExit: 0, memcheck: false, ...over,
  }
}

function content(tests: ExecTest[], style = false): VersionContent {
  return {
    subject: '', objectives: [], instructions: '', allowedResources: [], forbiddenResources: [],
    expectedFiles: ['my_strlen.c'], estimatedMinutes: 10, maxMinutes: null,
    rubric: [{ id: 'fonc', label: 'Fonc', points: 100 }], threshold: 80, tests,
    recipe: { kind: 'c', cflags: [], support: [], style },
  }
}

const files = [{ name: 'my_strlen.c', content: 'int main(void) { return 0; }\n' }]
const raw = (testId: string, status = 'PASS') => ({ testId, status, obtained: 'ok\n', durationMs: 12, diagnostic: null })
const reponse = (body: unknown, status = 200) =>
  vi.fn(async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch
const ok = (resultats: unknown[]) => ({ correcteur: '1.0', outils: { gcc: '15' }, compile: null, resultats })
const cfg = (fetchImpl: typeof fetch) => ({ url: 'http://127.0.0.1:7357/', token: 'tok', fetchImpl })

describe('client du correcteur', () => {
  it('fetch rejeté → erreur correcteur-injoignable', async () => {
    const f = vi.fn(async () => { throw new TypeError('fetch failed') }) as unknown as typeof fetch
    const r = await createRunnerEvaluator('c', cfg(f)).evaluate(content([test('a')]), { files })
    expect(r).toEqual({
      ok: false,
      error: { code: 'correcteur-injoignable', message: 'Correcteur injoignable : lance `npm run correcteur` sur ton PC.' },
    })
  })

  it('401 → jeton-refuse', async () => {
    const r = await createRunnerEvaluator('c', cfg(reponse({ erreur: 'jeton-refuse' }, 401))).evaluate(content([test('a')]), { files })
    expect(r.ok === false && r.error.code).toBe('jeton-refuse')
  })

  it('503 → isolation-indisponible, 500 recette-invalide, autre 500 → interne', async () => {
    const ev = (f: typeof fetch) => createRunnerEvaluator('c', cfg(f)).evaluate(content([test('a')]), { files })
    const a = await ev(reponse({ erreur: 'isolation-indisponible' }, 503))
    const b = await ev(reponse({ erreur: 'recette-invalide', message: 'x' }, 500))
    const c = await ev(reponse({ erreur: 'interne', message: 'x' }, 500))
    const d = await ev(vi.fn(async () => new Response('pas du json', { status: 200 })) as unknown as typeof fetch)
    expect([a, b, c, d].map((r) => (r.ok ? 'ok' : r.error.code))).toEqual([
      'isolation-indisponible', 'recette-invalide', 'interne', 'interne',
    ])
  })

  it('token null → jeton-refuse sans fetch', async () => {
    const f = vi.fn() as unknown as typeof fetch
    const r = await createRunnerEvaluator('c', { url: 'http://x', token: null, fetchImpl: f }).evaluate(content([test('a')]), { files })
    expect(r.ok === false && r.error.code).toBe('jeton-refuse')
    expect(f).not.toHaveBeenCalled()
  })

  it('réponse sans un des tests → erreur moteur, aucune note', async () => {
    const f = reponse(ok([raw('a')]))
    const r = await createRunnerEvaluator('c', cfg(f)).evaluate(content([test('a'), test('b')]), { files })
    expect(r.ok).toBe(false)
    expect(!r.ok && r.error.code).toBe('interne')
  })

  it('test caché → expected null ; visible → expected renseigné ; métadonnées fusionnées', async () => {
    const f = reponse(ok([raw('a'), raw('b', 'FAIL')]))
    const r = await createRunnerEvaluator('c', cfg(f)).evaluate(
      content([test('a'), test('b', { public: false, critical: true })]), { files })
    if (!r.ok) throw new Error('inattendu')
    expect(r.results[0]).toMatchObject({ testId: 'a', label: 'T a', weight: 2, expected: 'ok\n', obtained: 'ok\n', status: 'PASS', durationMs: 12 })
    expect(r.results[1]).toMatchObject({ testId: 'b', critical: true, expected: null, status: 'FAIL' })
    expect(r.tools).toEqual({ gcc: '15', correcteur: '1.0' })
  })

  it('corps envoyé : sans les tests style: ; URL avec slash final jointe proprement', async () => {
    const f = reponse(ok([raw('a')]))
    await createRunnerEvaluator('c', cfg(f)).evaluate(content([test('a'), test('style:C-F3')], true), { files })
    const [url, init] = (f as unknown as ReturnType<typeof vi.fn>).mock.calls[0] as [string, RequestInit]
    expect(url).toBe('http://127.0.0.1:7357/executer')
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer tok')
    const body = JSON.parse(init.body as string)
    expect(body.tests.map((t: { id: string }) => t.id)).toEqual(['a'])
    expect(body.files).toEqual(files)
    expect(body.recipe.kind).toBe('c')
  })

  it('tests de style remplis par checkCStyle, absents de la réponse sans être « manquants »', async () => {
    const longue = `int main(void) { return 0; }${' '.repeat(5)}\n`
    const f = reponse(ok([raw('a')]))
    const r = await createRunnerEvaluator('c', cfg(f)).evaluate(
      content([test('a'), test('style:C-L3', { categoryId: 'norme' }), test('style:C-F3', { categoryId: 'norme' })], true),
      { files: [{ name: 'my_strlen.c', content: longue }] })
    if (!r.ok) throw new Error('inattendu')
    const l3 = r.results.find((x) => x.testId === 'style:C-L3')!
    const f3 = r.results.find((x) => x.testId === 'style:C-F3')!
    expect(l3.status).toBe('FAIL')
    expect(l3.diagnostic).toContain('my_strlen.c:1')
    expect(l3.categoryId).toBe('norme')
    expect(f3.status).toBe('PASS')
  })

  it('compilation échouée → tests de style SKIPPED, aucun point de norme', async () => {
    const skipped = (id: string) => ({ testId: id, status: 'SKIPPED', obtained: null, durationMs: 0, diagnostic: 'error' })
    const f = reponse({ correcteur: '1.0', outils: {}, compile: { ok: false, diagnostic: 'error: x' }, resultats: [skipped('a')] })
    const r = await createRunnerEvaluator('c', cfg(f)).evaluate(
      content([test('a'), test('style:C-L3', { categoryId: 'norme' }), test('style:C-F3', { categoryId: 'norme' })], true),
      { files: [{ name: 'my_strlen.c', content: 'x\n' }] })
    if (!r.ok) throw new Error('inattendu')
    for (const id of ['style:C-L3', 'style:C-F3']) {
      const s = r.results.find((x) => x.testId === id)!
      expect(s.status).toBe('SKIPPED')
      expect(s.diagnostic).toBe('Non évalué : la compilation a échoué')
    }
  })

  it('règle de style inexistante → erreur moteur interne', async () => {
    const f = reponse(ok([raw('a')]))
    const r = await createRunnerEvaluator('c', cfg(f)).evaluate(content([test('a'), test('style:C-ZZ')], true), { files })
    expect(!r.ok && r.error.code).toBe('interne')
  })

  it('400 soumission-invalide → SubmissionRejected', async () => {
    const f = reponse({ erreur: 'soumission-invalide', message: 'Trop de fichiers' }, 400)
    await expect(createRunnerEvaluator('c', cfg(f)).evaluate(content([test('a')]), { files }))
      .rejects.toMatchObject({ problems: ['Trop de fichiers'] })
    await expect(createRunnerEvaluator('c', cfg(f)).evaluate(content([test('a')]), { files })).rejects.toBeInstanceOf(SubmissionRejected)
  })

  it('abandon → interne « Évaluation interrompue »', async () => {
    const ctl = new AbortController()
    const f = vi.fn(async () => { throw new DOMException('aborted', 'AbortError') }) as unknown as typeof fetch
    ctl.abort()
    const r = await createRunnerEvaluator('c', cfg(f)).evaluate(content([test('a')]), { files }, ctl.signal)
    expect(r).toEqual({ ok: false, error: { code: 'interne', message: 'Évaluation interrompue' } })
  })

  it('fichier manquant → problème « Fichier manquant : my_strlen.c »', () => {
    const ev = createRunnerEvaluator('c', cfg(vi.fn() as unknown as typeof fetch))
    expect(ev.checkSubmission(content([test('a')]), { files: [] })).toEqual(['Fichier manquant : my_strlen.c'])
    expect(ev.checkSubmission(content([test('a')]), { files: [{ name: 'my_strlen.c', content: '  \n' }] }))
      .toEqual(['Fichier vide : my_strlen.c'])
    expect(ev.checkSubmission(content([test('a')]), { files: [...files, { name: '../x', content: 'a' }] }))
      .toEqual(['Nom de fichier invalide : ../x'])
    expect(ev.checkSubmission(content([test('a')]), { files })).toEqual([])
  })
})

describe('pingRunner', () => {
  it('GET /sante avec le jeton', async () => {
    const f = reponse({ correcteur: '1.0', isolation: true, details: '', outils: { gcc: '15' } })
    const r = await pingRunner(cfg(f))
    expect(r).toEqual({ ok: true, isolation: true, correcteur: '1.0', outils: { gcc: '15' } })
    const [url, init] = (f as unknown as ReturnType<typeof vi.fn>).mock.calls[0] as [string, RequestInit]
    expect(url).toBe('http://127.0.0.1:7357/sante')
    expect(init.method).toBe('GET')
  })
  it('erreurs mappées, token null sans appel', async () => {
    expect(await pingRunner(cfg(reponse({ erreur: 'jeton-refuse' }, 401)))).toMatchObject({ ok: false, error: { code: 'jeton-refuse' } })
    const down = vi.fn(async () => { throw new TypeError('x') }) as unknown as typeof fetch
    expect(await pingRunner(cfg(down))).toMatchObject({ ok: false, error: { code: 'correcteur-injoignable' } })
    const spy = vi.fn() as unknown as typeof fetch
    expect(await pingRunner({ url: 'http://x', token: null, fetchImpl: spy })).toMatchObject({ ok: false, error: { code: 'jeton-refuse' } })
    expect(spy).not.toHaveBeenCalled()
  })
})
