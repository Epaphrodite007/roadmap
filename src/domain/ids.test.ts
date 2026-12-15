import { describe, expect, it } from 'vitest'
import { newId, seedId } from '@/domain/ids'

describe('ids', () => {
  it('seedId est déterministe et distinct selon la clé', () => {
    expect(seedId('skill:A')).toBe(seedId('skill:A'))
    expect(seedId('skill:A')).not.toBe(seedId('skill:B'))
  })
  it('seedId est un UUID v5', () => {
    const id = seedId('skill:A')
    expect(id).toMatch(/^[0-9a-f-]{36}$/)
    expect(id[14]).toBe('5')
  })
  it('newId produit des identifiants uniques', () => {
    expect(newId()).not.toBe(newId())
  })
})
