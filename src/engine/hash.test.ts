import { describe, expect, it } from 'vitest'
import { contentHash } from './hash'

describe('contentHash', () => {
  it("donne la même empreinte quel que soit l'ordre des clés", async () => {
    const a = { x: 1, y: { b: [1, { d: 4, c: 3 }], a: 'z' } }
    const b = { y: { a: 'z', b: [1, { c: 3, d: 4 }] }, x: 1 }
    expect(await contentHash(a)).toBe(await contentHash(b))
  })

  it('change si une valeur change', async () => {
    expect(await contentHash({ x: 1 })).not.toBe(await contentHash({ x: 2 }))
  })

  it('fait 64 caractères hexadécimaux', async () => {
    expect(await contentHash({ x: 1 })).toMatch(/^[0-9a-f]{64}$/)
  })
})
