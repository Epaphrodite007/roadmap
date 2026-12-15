import { useLiveQuery } from 'dexie-react-hooks'

/** Enveloppe de `useLiveQuery` : renvoie `undefined` tant que la requête n'a pas répondu. */
export function useLive<T>(fn: () => Promise<T> | T, deps: unknown[] = []): T | undefined {
  return useLiveQuery(fn, deps)
}
