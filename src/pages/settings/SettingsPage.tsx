import { useId, useState, type FormEvent, type ReactNode } from 'react'
import { db, type RoadmapDB } from '@/db/db'
import { useLive } from '@/db/hooks'
import { getProfile, getSettings, listSlotTemplates, updateProfile, updateSettings, updateSlotTemplate } from '@/db/repo/settings'
import type { EpitechLoad, Profile, Settings, SkillPriority, SlotTemplate } from '@/domain/types'
import { chooseTheme, getStoredTheme, THEME_CYCLE, THEME_LABELS, type ThemeMode } from '@/theme/theme'
import Button from '@/ui/Button'
import Field from '@/ui/Field'
import Segmented from '@/ui/Segmented'
import CorrecteurSection from './CorrecteurSection'
import BackupSection from './BackupSection'

type Props = { database?: RoadmapDB }

function Section({ title, children }: { title: string; children: ReactNode }) {
  const id = useId()
  return (
    <section className="nova-card p-5 settings-section" aria-labelledby={id}>
      <h2 id={id} className="panel-title">{title}</h2>
      {children}
    </section>
  )
}

function Saved({ show }: { show: boolean }) {
  return show ? <span role="status" className="roadmap-hint">Enregistré.</span> : null
}

/* ---------- Profil ---------- */

function ProfileForm({ profile, database }: { profile: Profile; database: RoadmapDB }) {
  const [firstName, setFirstName] = useState(profile.firstName)
  const [saved, setSaved] = useState(false)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!firstName.trim()) return
    await updateProfile(profile.id, { firstName: firstName.trim() }, database)
    setSaved(true)
  }
  return (
    <form className="settings-stack" onSubmit={submit}>
      <Field label="Prénom">
        <input className="nova-input" value={firstName} onChange={(e) => { setFirstName(e.target.value); setSaved(false) }} required />
      </Field>
      <div className="settings-row">
        <Button type="submit" disabled={!firstName.trim()}>Enregistrer le profil</Button>
        <Saved show={saved} />
      </div>
    </form>
  )
}

/* ---------- Réglages : date cible, plafonds, poids, Ollama ---------- */

const LOADS: [EpitechLoad, string][] = [['FAIBLE', 'faible'], ['NORMALE', 'normale'], ['FORTE', 'forte']]
const WEIGHTS: [SkillPriority, string][] = [['ELEVEE', 'élevée'], ['INTERMEDIAIRE', 'intermédiaire'], ['COMPLEMENTAIRE', 'complémentaire']]

const toNumbers = <K extends string>(r: Record<K, string>): Record<K, number> | null => {
  const out = {} as Record<K, number>
  for (const [k, v] of Object.entries(r) as [K, string][]) {
    const n = Number(v)
    if (v.trim() === '' || !Number.isFinite(n) || n < 0) return null
    out[k] = n
  }
  return out
}
const toStrings = <K extends string>(r: Record<K, number>) =>
  Object.fromEntries(Object.entries(r).map(([k, v]) => [k, String(v)])) as Record<K, string>

function SettingsForm({ settings, database }: { settings: Settings; database: RoadmapDB }) {
  const [targetDate, setTargetDate] = useState(settings.targetDate)
  const [caps, setCaps] = useState(() => toStrings(settings.loadCaps))
  const [weights, setWeights] = useState(() => toStrings(settings.priorityWeights))
  const [ollamaUrl, setOllamaUrl] = useState(settings.ollamaUrl)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const touch = () => {
    setSaved(false)
    setError(null)
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const loadCaps = toNumbers(caps)
    const priorityWeights = toNumbers(weights)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) return setError('Indique une date cible.')
    if (!loadCaps) return setError('Les plafonds de charge doivent être des nombres positifs.')
    if (!priorityWeights) return setError('Les poids de priorité doivent être des nombres positifs.')
    if (!ollamaUrl.trim()) return setError('Indique l\'URL d\'Ollama.')
    await updateSettings({ targetDate, loadCaps, priorityWeights, ollamaUrl: ollamaUrl.trim() }, database)
    setSaved(true)
  }

  return (
    <form className="settings-stack" onSubmit={submit} noValidate>
      <Field label="Date cible">
        <input className="nova-input" type="date" value={targetDate} onChange={(e) => { setTargetDate(e.target.value); touch() }} />
      </Field>

      <fieldset className="settings-fieldset">
        <legend className="nova-field-label">Plafonds de charge perso, selon la charge Epitech de la semaine</legend>
        <div className="settings-grid">
          {LOADS.map(([k, label]) => (
            <Field key={k} label={`Charge Epitech ${label} (minutes)`}>
              <input
                className="nova-input" type="number" min={0} step={15} value={caps[k]}
                onChange={(e) => { setCaps({ ...caps, [k]: e.target.value }); touch() }}
              />
            </Field>
          ))}
        </div>
      </fieldset>

      <fieldset className="settings-fieldset">
        <legend className="nova-field-label">Poids des priorités de compétence</legend>
        <div className="settings-grid">
          {WEIGHTS.map(([k, label]) => (
            <Field key={k} label={`Priorité ${label}`}>
              <input
                className="nova-input" type="number" min={0} step={1} value={weights[k]}
                onChange={(e) => { setWeights({ ...weights, [k]: e.target.value }); touch() }}
              />
            </Field>
          ))}
        </div>
      </fieldset>

      <Field label="URL Ollama">
        <input className="nova-input" type="url" value={ollamaUrl} onChange={(e) => { setOllamaUrl(e.target.value); touch() }} />
      </Field>
      <span className="roadmap-hint">Le test de connexion à l'assistant local arrivera à une étape suivante.</span>

      {error ? <p role="alert" className="settings-error">{error}</p> : null}
      <div className="settings-row">
        <Button type="submit">Enregistrer les réglages</Button>
        <Saved show={saved} />
      </div>
    </form>
  )
}

/* ---------- Créneaux ---------- */

const DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche']

function SlotForm({ slot, database }: { slot: SlotTemplate; database: RoadmapDB }) {
  const [days, setDays] = useState<number[]>(slot.weekdays)
  const [start, setStart] = useState(slot.start)
  const [end, setEnd] = useState(slot.end)
  const [saved, setSaved] = useState(false)
  const startId = useId()
  const endId = useId()

  const valid = days.length > 0 && /^\d{2}:\d{2}$/.test(start) && /^\d{2}:\d{2}$/.test(end) && start < end
  const toggle = (d: number) => {
    setDays((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d].sort((a, b) => a - b)))
    setSaved(false)
  }
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!valid) return
    await updateSlotTemplate(slot.id, { weekdays: days, start, end }, database)
    setSaved(true)
  }

  return (
    <form onSubmit={submit}>
      <fieldset className="settings-fieldset" aria-label={`Créneau ${slot.label}`}>
        <legend className="settings-slot-title">{slot.label}</legend>
        <div className="settings-days">
          {DAYS.map((label, i) => (
            <label key={label} className="settings-day">
              <input type="checkbox" checked={days.includes(i + 1)} onChange={() => toggle(i + 1)} aria-label={label} />
              <span aria-hidden="true">{label.slice(0, 3)}</span>
            </label>
          ))}
        </div>
        <div className="settings-row">
          <label className="nova-field-label" htmlFor={startId}>Début</label>
          <input id={startId} className="nova-input settings-time" type="time" value={start} onChange={(e) => { setStart(e.target.value); setSaved(false) }} />
          <label className="nova-field-label" htmlFor={endId}>Fin</label>
          <input id={endId} className="nova-input settings-time" type="time" value={end} onChange={(e) => { setEnd(e.target.value); setSaved(false) }} />
        </div>
        {!valid ? <p className="settings-error">Choisis au moins un jour, et une fin après le début.</p> : null}
        <div className="settings-row">
          <Button type="submit" variant="secondary" disabled={!valid}>Enregistrer le créneau</Button>
          <Saved show={saved} />
        </div>
      </fieldset>
    </form>
  )
}

/* ---------- Page ---------- */

export default function SettingsPage({ database = db }: Props) {
  /** Incrémenté après un import ou une remise à zéro : les formulaires relisent la base. */
  const [generation, setGeneration] = useState(0)
  const [theme, setTheme] = useState<ThemeMode>(getStoredTheme)

  const data = useLive(async () => {
    const [settings, profile, slots] = await Promise.all([
      getSettings(database), getProfile(database), listSlotTemplates(database),
    ])
    return { settings, profile, slots }
  }, [database])

  if (!data) return <div role="status" className="nova-kicker">Chargement…</div>
  const { settings, profile, slots } = data

  const onTheme = async (mode: ThemeMode) => {
    setTheme(mode)
    chooseTheme(mode)
    await updateSettings({ theme: mode }, database)
  }

  return (
    <div className="settings-page">
      <header style={{ marginBottom: 14 }}>
        <h1 className="nova-page-title">Paramètres</h1>
      </header>

      <div className="settings-stack">
        <Section title="Profil">
          {profile ? <ProfileForm key={generation} profile={profile} database={database} /> : <p className="roadmap-hint">Aucun profil.</p>}
        </Section>

        <Section title="Apparence">
          <Segmented
            label="Thème"
            options={THEME_CYCLE.map((m) => ({ value: m, label: THEME_LABELS[m] }))}
            value={theme}
            onChange={onTheme}
          />
        </Section>

        <Section title="Réglages du planning">
          <SettingsForm key={generation} settings={settings} database={database} />
        </Section>

        <Section title="Créneaux">
          <div className="settings-stack">
            {slots.map((s) => <SlotForm key={`${s.id}:${generation}`} slot={s} database={database} />)}
          </div>
        </Section>

        <Section title="Correcteur">
          <CorrecteurSection key={generation} database={database} />
        </Section>

        <Section title="Sauvegarde">
          <BackupSection
            database={database}
            settings={settings}
            onDataReplaced={() => {
              setTheme(getStoredTheme())
              setGeneration((g) => g + 1)
            }}
          />
        </Section>

        <Section title="Compte et synchronisation">
          <p className="roadmap-hint">Disponible à l'étape suivante</p>
          <p className="roadmap-hint">Tes données restent pour l'instant sur cet appareil. Pense à exporter régulièrement.</p>
        </Section>
      </div>
    </div>
  )
}
