import { addDays as addDaysFns, differenceInCalendarDays, format, parseISO, startOfWeek } from 'date-fns'
import { fr } from 'date-fns/locale/fr'

const DAY_FORMAT = 'yyyy-MM-dd'

/** Date « jour » locale (YYYY-MM-DD) d'un instant. */
export function toLocalDay(d: Date): string {
  return format(d, DAY_FORMAT)
}

export function todayLocal(now: Date = new Date()): string {
  return toLocalDay(now)
}

/** Lundi de la semaine contenant `day`. */
export function weekStart(day: string): string {
  return toLocalDay(startOfWeek(parseISO(day), { weekStartsOn: 1 }))
}

export function addDays(day: string, n: number): string {
  return toLocalDay(addDaysFns(parseISO(day), n))
}

export function minDay(a: string, b: string): string {
  return a <= b ? a : b
}

/** Jour local d'un horodatage ISO ; une chaîne « jour » (10 caractères) est renvoyée telle quelle. */
export function isoToLocalDay(iso: string): string {
  return iso.length === 10 ? iso : toLocalDay(new Date(iso))
}

export function maxDay(a: string, b: string): string {
  return a >= b ? a : b
}

/** Nombre de jours de `a` à `b` (négatif si `b` précède `a`). */
export function daysBetween(a: string, b: string): number {
  return differenceInCalendarDays(parseISO(b), parseISO(a))
}

/** Format « mar. 15 déc. ». */
export function formatDayFr(day: string): string {
  return format(parseISO(day), 'EEE d MMM', { locale: fr })
}
