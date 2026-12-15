import { format } from 'date-fns'
import { fr } from 'date-fns/locale/fr'

/** « 15 décembre 2026 à 09:30 » pour un horodatage ISO. */
export function formatInstantFr(iso: string): string {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? iso : format(d, "d MMMM yyyy 'à' HH:mm", { locale: fr })
}
