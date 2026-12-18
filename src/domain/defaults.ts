import type { Base, Settings } from '@/domain/types'

/** Valeurs par défaut des paramètres (Global Constraints). */
export const DEFAULT_SETTINGS: Omit<Settings, keyof Base | 'id'> = {
  loadCaps: { FAIBLE: 720, NORMALE: 480, FORTE: 240 },
  priorityWeights: { ELEVEE: 3, INTERMEDIAIRE: 2, COMPLEMENTAIRE: 1 },
  prepMix: { skills: 0.7, projects: 0.15, internship: 0.15 },
  targetDate: '2027-06-01',
  ollamaUrl: 'http://localhost:11434',
  ollamaModel: null,
  theme: 'system',
  exportReminderDays: 30,
  firstOpenAt: null,
  lastExportAt: null,
  correcteurUrl: 'http://127.0.0.1:7357',
  correcteurToken: null,
}
