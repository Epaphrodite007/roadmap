import { describe, expect, it } from 'vitest'
import { requestPersistence } from '@/persistence'

describe('requestPersistence', () => {
  it('demande la persistance et renvoie le résultat', async () => {
    const ok = await requestPersistence({ persist: async () => true, persisted: async () => false })
    expect(ok).toBe(true)
  })
  it('ne fait rien si l\'API est absente', async () => {
    await expect(requestPersistence(undefined)).resolves.toBe(false)
  })
  it('ne lève pas d\'erreur si persist échoue', async () => {
    const ok = await requestPersistence({
      persist: async () => {
        throw new Error('refus')
      },
      persisted: async () => false,
    })
    expect(ok).toBe(false)
  })
  it('ne redemande pas si déjà persistant', async () => {
    let called = false
    const ok = await requestPersistence({
      persist: async () => {
        called = true
        return true
      },
      persisted: async () => true,
    })
    expect(ok).toBe(true)
    expect(called).toBe(false)
  })
})
