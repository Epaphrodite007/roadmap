import { describe, expect, it } from 'vitest'
import type { VersionContent } from '@/engine/types'
import { clipLong, displayLabel, hiddenRank, isSecret } from './format'

const t = (id: string, pub: boolean) => ({ id, label: `Libellé ${id}`, public: pub })
const content = { tests: [t('p', true), t('h1', false), t('h2', false)] } as unknown as VersionContent

describe('tests cachés', () => {
  it('numérote les tests cachés, laisse les publics', () => {
    expect(hiddenRank(content, 'p')).toBeNull()
    expect(hiddenRank(content, 'h2')).toBe(2)
    expect(isSecret(content, 'p')).toBe(false)
    expect(isSecret(content, 'h1')).toBe(true)
  })

  it('un test absent du contenu est traité comme secret (jamais son libellé)', () => {
    expect(isSecret(content, 'inconnu')).toBe(true)
    expect(displayLabel(content, { testId: 'inconnu', label: 'Libellé fuité' })).toBe('Test caché')
    expect(displayLabel(content, { testId: 'h1', label: 'Libellé h1' })).toBe('Test caché 1')
    expect(displayLabel(content, { testId: 'p', label: 'Libellé p' })).toBe('Libellé p')
  })
})

describe('clipLong', () => {
  it('laisse intacte une valeur courte', () => {
    expect(clipLong('abc')).toEqual({ text: 'abc', clipped: false })
  })
  it('tronque à 300 caractères avec le total', () => {
    const r = clipLong('x'.repeat(4000))
    expect(r.clipped).toBe(true)
    expect(r.text).toBe(`${'x'.repeat(300)}… (4000 caractères au total)`)
  })
})
