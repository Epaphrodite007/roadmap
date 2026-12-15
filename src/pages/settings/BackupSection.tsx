import { useId, useState, type ChangeEvent } from 'react'
import { exportData, importBackup, parseBackup, resetAll, type ParsedBackup } from '@/backup/backup'
import { downloadBackup } from '@/backup/download'
import type { RoadmapDB } from '@/db/db'
import { updateSettings } from '@/db/repo/settings'
import type { Settings } from '@/domain/types'
import { chooseTheme } from '@/theme/theme'
import Button from '@/ui/Button'
import Modal from '@/ui/Modal'
import { formatInstantFr } from './format'
import ImportPreview from './ImportPreview'

type Props = {
  database: RoadmapDB
  settings: Settings
  /** Appelé après un import ou une remise à zéro, pour relire les formulaires. */
  onDataReplaced: () => void
}

const CONFIRM_WORD = 'SUPPRIMER'

function readText(file: File): Promise<string> {
  if (typeof file.text === 'function') return file.text()
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsText(file)
  })
}

export default function BackupSection({ database, settings, onDataReplaced }: Props) {
  const inputId = useId()
  const confirmId = useId()
  const [parsed, setParsed] = useState<ParsedBackup | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [wipeStep, setWipeStep] = useState<0 | 1 | 2>(0)
  const [typed, setTyped] = useState('')
  const [wipeError, setWipeError] = useState<string | null>(null)

  /** Exporte l'état actuel et le télécharge. */
  const exportNow = async () => {
    const file = await exportData(database)
    downloadBackup(file)
    return file.exportedAt
  }

  const onExport = async () => {
    setBusy(true)
    try {
      await exportNow()
      setMessage('Export téléchargé.')
    } finally {
      setBusy(false)
    }
  }

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    setMessage(null)
    if (!file) return
    try {
      setParsed(parseBackup(await readText(file)))
    } catch {
      setParsed({ kind: 'error', message: 'Impossible de lire ce fichier.' })
    }
  }

  const onConfirm = async () => {
    if (!parsed || parsed.kind === 'error') return
    setBusy(true)
    try {
      const mode = parsed.kind === 'web' ? 'remplacer' : 'ajouter'
      const exportedAt = mode === 'remplacer' ? await exportNow() : null
      await importBackup(database, parsed, mode)
      // Le fichier importé apporte ses propres paramètres : on garde la trace de l'export qui vient d'être fait.
      if (exportedAt) await updateSettings({ lastExportAt: exportedAt }, database)
      if (parsed.kind === 'web') {
        const theme = (parsed.file.data.settings[0] as Settings | undefined)?.theme
        if (theme) chooseTheme(theme)
      } else if (parsed.report.settingsPatch.theme) {
        chooseTheme(parsed.report.settingsPatch.theme)
      }
      const file = parsed.kind === 'web' ? parsed.file : parsed.converted
      const total = Object.values(file.data).reduce((n, rows) => n + rows.length, 0)
      setParsed(null)
      setMessage(`Import terminé : ${total} enregistrements écrits.`)
      onDataReplaced()
    } catch (err) {
      setMessage(`Import impossible : ${err instanceof Error ? err.message : 'erreur inconnue'}. Aucune donnée n'a été modifiée.`)
    } finally {
      setBusy(false)
    }
  }

  const closeWipe = () => {
    setWipeStep(0)
    setTyped('')
    setWipeError(null)
  }

  const onWipe = async () => {
    if (typed !== CONFIRM_WORD) return
    setBusy(true)
    setWipeError(null)
    try {
      const exportedAt = await exportNow()
      await resetAll(database)
      await updateSettings({ lastExportAt: exportedAt }, database)
      closeWipe()
      setMessage('Toutes les données ont été supprimées, puis le parcours a été rechargé.')
      onDataReplaced()
    } catch (err) {
      setWipeError(`Suppression impossible : ${err instanceof Error ? err.message : 'erreur inconnue'}.`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="settings-stack">
      <div className="settings-row">
        <Button onClick={onExport} disabled={busy}>Exporter mes données</Button>
        <span className="roadmap-hint">
          {settings.lastExportAt ? `Dernier export : ${formatInstantFr(settings.lastExportAt)}` : 'Aucun export pour l\'instant.'}
        </span>
      </div>

      <div className="nova-field">
        <label className="nova-field-label" htmlFor={inputId}>Importer une sauvegarde</label>
        <input id={inputId} type="file" accept="application/json,.json" onChange={onFile} disabled={busy} />
        <span className="roadmap-hint">Fichier du site (remplace tout) ou sauvegarde de l'app Android (ajoute ses données).</span>
      </div>

      {parsed?.kind === 'error' ? (
        <p role="alert" className="settings-error">{parsed.message}</p>
      ) : null}
      {parsed && parsed.kind !== 'error' ? (
        <ImportPreview parsed={parsed} busy={busy} onConfirm={onConfirm} onCancel={() => setParsed(null)} />
      ) : null}
      {message ? <p role="status" className="roadmap-hint">{message}</p> : null}

      <div className="settings-row">
        <Button variant="secondary" className="settings-danger" onClick={() => setWipeStep(1)} disabled={busy}>
          Tout supprimer
        </Button>
        <span className="roadmap-hint">Efface toutes tes données locales, puis recharge le parcours de départ.</span>
      </div>

      <Modal open={wipeStep > 0} onClose={closeWipe} title="Tout supprimer">
        {wipeStep === 1 ? (
          <div className="settings-stack">
            <p>
              Toutes tes données locales seront effacées : tâches, progression, projets, candidatures, réglages.
              Un export sera téléchargé juste avant. Le parcours de départ sera ensuite rechargé.
            </p>
            <div className="dash-quick">
              <Button onClick={() => setWipeStep(2)}>Continuer</Button>
              <Button variant="secondary" onClick={closeWipe}>Annuler</Button>
            </div>
          </div>
        ) : (
          <div className="settings-stack">
            <div className="nova-field">
              <label className="nova-field-label" htmlFor={confirmId}>Tape SUPPRIMER pour confirmer</label>
              <input
                id={confirmId}
                className="nova-input"
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                autoComplete="off"
              />
            </div>
            {wipeError ? <p role="alert" className="settings-error">{wipeError}</p> : null}
            <div className="dash-quick">
              <Button onClick={onWipe} disabled={busy || typed !== CONFIRM_WORD}>Supprimer définitivement</Button>
              <Button variant="secondary" onClick={closeWipe} disabled={busy}>Annuler</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
