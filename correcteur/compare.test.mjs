// Tests purs de la comparaison : toujours exécutés, sans sandbox.
import { describe, expect, it } from 'vitest'
import { compareRows, compareStdout, normalizeOut } from './compare.mjs'

describe('compareStdout', () => {
  it('compare normalise CRLF et un seul saut final', () => {
    expect(normalizeOut('a\r\nb\n')).toBe('a\nb')
    expect(compareStdout('a\r\nb\n', 'a\nb')).toBe(true)
    expect(compareStdout('a\nb', 'a\r\nb\n')).toBe(true)
    // Un seul \n final est retiré : deux sauts ne valent pas zéro.
    expect(normalizeOut('a\n\n')).toBe('a\n')
    expect(compareStdout('a\n\n', 'a')).toBe(false)
    // Rien d'autre n'est normalisé.
    expect(compareStdout('a ', 'a')).toBe(false)
    expect(compareStdout('A', 'a')).toBe(false)
  })
})

describe('compareRows', () => {
  const check = {
    columns: ['nom', 'note'],
    rows: [['Alice', 15], ['Chloé', 12]],
    ordered: false,
    query: null,
  }

  it('lignes non ordonnées égales', () => {
    const r = compareRows(check, { columns: ['nom', 'note'], rows: [['Chloé', 12], ['Alice', 15]] })
    expect(r).toEqual({ ok: true, detail: '' })
  })

  it('lignes ordonnées : un autre ordre échoue', () => {
    const r = compareRows({ ...check, ordered: true }, { columns: ['nom', 'note'], rows: [['Chloé', 12], ['Alice', 15]] })
    expect(r.ok).toBe(false)
    expect(r.detail).toMatch(/Ligne 1/)
  })

  it('colonnes différentes → ok false', () => {
    const r = compareRows(check, { columns: ['nom', 'moyenne'], rows: [['Alice', 15], ['Chloé', 12]] })
    expect(r.ok).toBe(false)
    expect(r.detail).toMatch(/Colonnes/)
  })

  it('nombres comparés strictement', () => {
    expect(compareRows(check, { columns: ['nom', 'note'], rows: [['Alice', '15'], ['Chloé', 12]] }).ok).toBe(false)
    expect(compareRows(check, { columns: ['nom', 'note'], rows: [['Alice', 15.5], ['Chloé', 12]] }).ok).toBe(false)
  })

  it('nombre de lignes différent → ok false', () => {
    const r = compareRows(check, { columns: ['nom', 'note'], rows: [['Alice', 15]] })
    expect(r.ok).toBe(false)
    expect(r.detail).toMatch(/1 ligne/)
  })
})
