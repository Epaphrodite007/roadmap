import { toLocalDay } from '@/domain/dates'
import type { BackupFile } from './backup'

/** Nom du fichier d'export : `roadmap-2027-AAAA-MM-JJ.json` (date locale). */
export function backupFileName(now: Date = new Date()): string {
  return `roadmap-2027-${toLocalDay(now)}.json`
}

/** Déclenche le téléchargement d'une sauvegarde dans le navigateur. Isolé pour être remplacé dans les tests. */
export function downloadBackup(file: BackupFile, now: Date = new Date()): void {
  const blob = new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = backupFileName(now)
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 0)
}
