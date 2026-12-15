import { describe, expect, it } from 'vitest'
import { createDb } from '@/db/db'
import { alive, patch, put, softDelete, stamp } from '@/db/repo/base'
import { newId } from '@/domain/ids'

describe('base', () => {
  it('stamp remplit les champs communs', () => {
    const e = stamp({ title: 'x' }, 'fourni', '2026-12-15T10:00:00.000Z')
    expect(e.id).toBeTruthy()
    expect(e.createdAt).toBe('2026-12-15T10:00:00.000Z')
    expect(e.updatedAt).toBe(e.createdAt)
    expect(e.deletedAt).toBeNull()
    expect(e.origin).toBe('fourni')
  })

  it('stamp conserve un id fourni', () => {
    expect(stamp({ id: 'abc' }, 'utilisateur').id).toBe('abc')
  })

  it('patch change updatedAt mais pas createdAt', async () => {
    const db = createDb('test-' + newId())
    const t = stamp({ title: 'a' }, 'utilisateur', '2026-01-01T00:00:00.000Z')
    await put(db.skillJournal as never, t as never)
    const r = await patch(db.skillJournal as never, t.id, { title: 'b' } as never, '2026-01-02T00:00:00.000Z')
    expect(r.createdAt).toBe('2026-01-01T00:00:00.000Z')
    expect(r.updatedAt).toBe('2026-01-02T00:00:00.000Z')
    expect((r as unknown as { title: string }).title).toBe('b')
  })

  it('softDelete renseigne deletedAt', async () => {
    const db = createDb('test-' + newId())
    const t = stamp({}, 'utilisateur')
    await put(db.goals as never, t as never)
    await softDelete(db.goals as never, t.id, '2026-02-01T00:00:00.000Z')
    const row = await db.goals.get(t.id)
    expect(row?.deletedAt).toBe('2026-02-01T00:00:00.000Z')
  })

  it('alive filtre les supprimés', () => {
    expect(alive([{ deletedAt: null, n: 1 }, { deletedAt: 'x', n: 2 }])).toEqual([{ deletedAt: null, n: 1 }])
  })
})
