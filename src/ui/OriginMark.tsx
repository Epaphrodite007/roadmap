export type Origin = 'fourni' | 'propose' | 'utilisateur'

export default function OriginMark({ origin }: { origin: Origin }) {
  if (origin !== 'propose') return null
  return <span className="nova-origin">proposé</span>
}
