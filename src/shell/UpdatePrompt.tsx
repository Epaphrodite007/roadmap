import { useRegisterSW } from 'virtual:pwa-register/react'
import Button from '@/ui/Button'

/** Bandeau affiché quand une nouvelle version du site est prête (registerType « prompt »). */
export default function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW()

  if (!needRefresh) return null
  return (
    <div
      role="status"
      className="fixed bottom-4 right-4 z-50 flex items-center gap-3 rounded-lg border border-[var(--nova-border)] bg-[var(--card)] p-3 shadow-lg"
    >
      <span>Nouvelle version disponible</span>
      <Button onClick={() => void updateServiceWorker(true)}>Mettre à jour</Button>
      <Button variant="secondary" onClick={() => setNeedRefresh(false)}>
        Plus tard
      </Button>
    </div>
  )
}
