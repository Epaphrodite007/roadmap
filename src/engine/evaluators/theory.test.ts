import { describe, expect, it } from 'vitest'
import { canonicalIp, normalizeText, theoryEvaluator } from './theory'
import type { TheoryAnswer, TheoryTest, VersionContent } from '../types'

function t(id: string, answer: TheoryAnswer, isPublic = true): TheoryTest {
  return {
    id, label: `Q ${id}`, description: `desc ${id}`, categoryId: 'cat', weight: 2, critical: id === 'crit',
    public: isPublic, prompt: `Question ${id}`, answer,
  }
}

function content(tests: TheoryTest[]): VersionContent {
  return {
    subject: '', objectives: [], instructions: '', allowedResources: [], forbiddenResources: [],
    expectedFiles: [], estimatedMinutes: 10, maxMinutes: null,
    rubric: [{ id: 'cat', label: 'Cat', points: 100 }], threshold: 80, tests, recipe: { kind: 'theorie' },
  }
}

async function run(tests: TheoryTest[], answers: Record<string, string | number[]>) {
  const r = await theoryEvaluator.evaluate(content(tests), { answers })
  if (!r.ok) throw new Error('inattendu')
  return r
}

describe('normalizeText / canonicalIp', () => {
  it('normalise espaces et casse', () => {
    expect(normalizeText('  Couche   Transport ')).toBe('couche transport')
  })
  it('canonicalIp', () => {
    expect(canonicalIp('192.168.1.1')).toBe('192.168.1.1')
    expect(canonicalIp(' 10.0.0.0/8 ')).toBe('10.0.0.0/8')
    expect(canonicalIp('192.168.001.1')).toBeNull()
    expect(canonicalIp('256.1.1.1')).toBeNull()
    expect(canonicalIp('1.1.1')).toBeNull()
    expect(canonicalIp('1.1.1.1/33')).toBeNull()
    expect(canonicalIp('1.1.1.1/08')).toBeNull()
    expect(canonicalIp('1.1.1.1/0')).toBe('1.1.1.1/0')
    expect(canonicalIp('a.b.c.d')).toBeNull()
  })
})

describe('theoryEvaluator', () => {
  const qcm = t('qcm', { type: 'choix', options: ['A', 'B', 'C'], correct: [0, 2] })

  it('QCM multiple : ensemble exact', async () => {
    const ok = await run([qcm], { qcm: [2, 0] })
    expect(ok.results[0].status).toBe('PASS')
    expect(ok.results[0].comment).toBe('Réponse correcte')
    expect(ok.results[0].expected).toBe('A ; C')
    expect(ok.results[0].obtained).toBe('C ; A')
    const ko = await run([qcm], { qcm: [0] })
    expect(ko.results[0].status).toBe('FAIL')
    expect(ko.results[0].comment).toBe('Réponse incorrecte')
    expect((await run([qcm], { qcm: [0, 1, 2] })).results[0].status).toBe('FAIL')
  })

  it('texte normalisé', async () => {
    const q = t('tx', { type: 'texte', accepted: ['Couche Transport', 'transport'] })
    const r = await run([q], { tx: '  Couche  Transport ' })
    expect(r.results[0].status).toBe('PASS')
    expect(r.results[0].expected).toBe('Couche Transport')
    expect(r.results[0].obtained).toBe('  Couche  Transport ')
    expect((await run([q], { tx: 'réseau' })).results[0].status).toBe('FAIL')
  })

  it('IP canonique', async () => {
    const q = t('ip', { type: 'ip', value: '192.168.1.1' })
    expect((await run([q], { ip: '192.168.001.1' })).results[0].status).toBe('FAIL')
    expect((await run([q], { ip: 'nimporte' })).results[0].status).toBe('FAIL')
    expect((await run([q], { ip: ' 192.168.1.1 ' })).results[0].status).toBe('PASS')
    const c = t('cidr', { type: 'ip', value: '192.168.1.0/26' })
    expect((await run([c], { cidr: '192.168.1.0/26' })).results[0].status).toBe('PASS')
    expect((await run([c], { cidr: '192.168.1.0/27' })).results[0].status).toBe('FAIL')
  })

  it('nombre', async () => {
    const q = t('n', { type: 'nombre', value: 62 })
    expect((await run([q], { n: '62' })).results[0].status).toBe('PASS')
    expect((await run([q], { n: ' 62 ' })).results[0].status).toBe('PASS')
    expect((await run([q], { n: '63' })).results[0].status).toBe('FAIL')
    expect((await run([q], { n: 'abc' })).results[0].status).toBe('FAIL')
    expect((await run([q], { n: '' })).results[0].status).toBe('FAIL')
    expect((await run([q], { n: '62' })).results[0].expected).toBe('62')
    // Seule la notation décimale simple est acceptée.
    for (const forme of ['0x3E', '6.2e1', 'Infinity', '+62', '62.0.0', '.62']) {
      expect((await run([q], { n: forme })).results[0].status, forme).toBe('FAIL')
    }
    const d = t('d', { type: 'nombre', value: 6.5 })
    expect((await run([d], { d: '6.5' })).results[0].status).toBe('PASS')
    expect((await run([t('m', { type: 'nombre', value: -3 })], { m: '-3' })).results[0].status).toBe('PASS')
  })

  it('réponse absente : FAIL « Sans réponse »', async () => {
    const r = await run([qcm], { autre: 'x' })
    expect(r.results[0].status).toBe('FAIL')
    expect(r.results[0].comment).toBe('Sans réponse')
    expect(r.results[0].obtained).toBeNull()
  })

  it('expected null pour un test caché ; champs copiés', async () => {
    const q = t('crit', { type: 'texte', accepted: ['secret'] }, false)
    const r = await run([q], { crit: 'faux' })
    const x = r.results[0]
    expect(x.expected).toBeNull()
    expect(x.obtained).toBe('faux')
    expect(x).toMatchObject({
      testId: 'crit', label: 'Q crit', description: 'desc crit', categoryId: 'cat',
      weight: 2, critical: true, durationMs: 0, diagnostic: null,
    })
    expect(r.tools).toEqual({ moteur: 'theorie-1' })
  })

  it('ignore les tests non théoriques', async () => {
    const exec = {
      id: 'e', label: 'e', description: '', categoryId: 'cat', weight: 1, critical: false, public: true,
      argv: [], stdin: '', expectStdout: null, expectExit: 0, memcheck: false,
    }
    const c = content([qcm])
    c.tests = [exec, qcm]
    const r = await theoryEvaluator.evaluate(c, { answers: { qcm: [0, 2] } })
    expect(r.ok && r.results.map((x) => x.testId)).toEqual(['qcm'])
  })

  it('checkSubmission', () => {
    const c = content([qcm])
    expect(theoryEvaluator.kind).toBe('theorie')
    expect(theoryEvaluator.checkSubmission(c, { files: [] })).toEqual(['Format de soumission invalide'])
    expect(theoryEvaluator.checkSubmission(c, { answers: {} })).toEqual(['Aucune réponse'])
    expect(theoryEvaluator.checkSubmission(c, { answers: { qcm: [0] } })).toEqual([])
  })
})
