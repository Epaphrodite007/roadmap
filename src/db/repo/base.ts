import type { Table } from 'dexie'
import { newId } from '@/domain/ids'
import type { Base, Origin } from '@/domain/types'

/** Remplit les champs communs. Un `id` fourni dans `data` est conservé. */
export function stamp<T extends object>(
  data: T,
  origin: Origin,
  now: string = new Date().toISOString(),
): T & Base {
  return {
    id: newId(),
    ...data,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    origin,
  } as T & Base
}

/** Retire les clés explicitement `undefined` pour ne jamais écraser une valeur existante ou par défaut. */
export function defined<T extends object>(obj: T): T {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as T
}

export async function put<T extends Base>(table: Table<T, string>, entity: T): Promise<T> {
  await table.put(entity)
  return entity
}

export type PatchChanges<T> = Partial<Omit<T, 'id' | 'createdAt' | 'origin'>>

/** Met à jour `updatedAt` ; `id`, `createdAt` et `origin` ne sont pas modifiables. */
export async function patch<T extends Base>(
  table: Table<T, string>,
  id: string,
  changes: PatchChanges<T>,
  now: string = new Date().toISOString(),
): Promise<T> {
  const current = await table.get(id)
  if (!current) throw new Error(`Enregistrement introuvable : ${id}`)
  const next = {
    ...current,
    ...changes,
    id: current.id,
    createdAt: current.createdAt,
    origin: current.origin,
    updatedAt: now,
  } as T
  await table.put(next)
  return next
}

export async function softDelete<T extends Base>(
  table: Table<T, string>,
  id: string,
  now: string = new Date().toISOString(),
): Promise<void> {
  await patch(table, id, { deletedAt: now } as PatchChanges<T>, now)
}

export function alive<T extends { deletedAt: string | null }>(rows: T[]): T[] {
  return rows.filter((r) => r.deletedAt === null)
}
