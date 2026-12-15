type PersistentStorage = Pick<StorageManager, 'persist' | 'persisted'>

/**
 * Demande au navigateur de ne pas purger IndexedDB. Sans effet (renvoie false)
 * si l'API est absente ou si la demande échoue.
 */
export async function requestPersistence(
  storage: PersistentStorage | undefined = typeof navigator === 'undefined' ? undefined : navigator.storage,
): Promise<boolean> {
  if (!storage || typeof storage.persist !== 'function') return false
  try {
    if (await storage.persisted()) return true
    return await storage.persist()
  } catch {
    return false
  }
}
