/** Stub de `virtual:pwa-register/react` pour Vitest : jamais de mise à jour en attente. */
export function useRegisterSW() {
  return {
    needRefresh: [false, () => {}] as const,
    offlineReady: [false, () => {}] as const,
    updateServiceWorker: async (_reload?: boolean) => {},
  }
}
