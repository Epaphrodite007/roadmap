import { v5 } from 'uuid'

export const SEED_NAMESPACE = '6f1c2a40-2027-4e5b-9c1d-0a7e5e2d2027'

/** Identifiant déterministe (UUID v5) dérivé d'une clé stable. */
export function seedId(key: string): string {
  return v5(key, SEED_NAMESPACE)
}

export function newId(): string {
  return crypto.randomUUID()
}
