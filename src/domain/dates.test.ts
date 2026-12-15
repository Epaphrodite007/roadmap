import { describe, expect, it } from 'vitest'
import { addDays, daysBetween, formatDayFr, maxDay, toLocalDay, todayLocal, weekStart } from '@/domain/dates'

describe('dates', () => {
  it('weekStart renvoie le lundi', () => {
    expect(weekStart('2026-12-15')).toBe('2026-12-14')
    expect(weekStart('2026-12-20')).toBe('2026-12-14')
    expect(weekStart('2026-12-14')).toBe('2026-12-14')
  })
  it('addDays traverse les années', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31')
  })
  it('toLocalDay utilise la date locale', () => {
    expect(toLocalDay(new Date(2026, 11, 15, 23, 59))).toBe('2026-12-15')
    expect(todayLocal(new Date(2026, 11, 15, 0, 1))).toBe('2026-12-15')
  })
  it('daysBetween', () => {
    expect(daysBetween('2026-12-15', '2027-06-01')).toBe(168)
    expect(daysBetween('2027-06-01', '2026-12-15')).toBe(-168)
  })
  it('maxDay', () => {
    expect(maxDay('2026-12-15', '2026-12-16')).toBe('2026-12-16')
    expect(maxDay('2027-01-01', '2026-12-16')).toBe('2027-01-01')
  })
  it('formatDayFr', () => {
    expect(formatDayFr('2026-12-15')).toBe('mar. 15 déc.')
  })
})
