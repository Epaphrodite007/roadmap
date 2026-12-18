import { useState, type FormEvent } from 'react'
import { db, type RoadmapDB } from '@/db/db'
import { useLive } from '@/db/hooks'
import { getCorrecteurConfig, setCorrecteurConfig } from '@/db/repo/evaluation'
import { pingRunner } from '@/engine/evaluators/runner'
import Button from '@/ui/Button'
import Field from '@/ui/Field'

type Props = { database?: RoadmapDB; fetchImpl?: typeof fetch }

type Test =
  | { kind: 'ok'; isolation: boolean; outils: Record<string, string> }
  | { kind: 'erreur'; message: string }

/**
 * Réglages du correcteur local. Le jeton reste dans la base locale : champ masqué, jamais journalisé,
 * jamais placé dans une URL.
 */
function CorrecteurForm({ initial, database, fetchImpl }: { initial: { url: string; token: string | null } } & Props & { database: RoadmapDB }) {
  const [url, setUrl] = useState(initial.url)
  const [token, setToken] = useState(initial.token ?? '')
  const [shown, setShown] = useState(false)
  const [saved, setSaved] = useState(false)
  const [testing, setTesting] = useState(false)
  const [test, setTest] = useState<Test | null>(null)

  const touch = () => {
    setSaved(false)
    setTest(null)
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    await setCorrecteurConfig({ url: url.trim(), token: token.trim() === '' ? null : token.trim() }, database)
    setSaved(true)
  }

  const run = async () => {
    setTesting(true)
    setTest(null)
    const r = await pingRunner({ url: url.trim(), token: token.trim() === '' ? null : token.trim(), fetchImpl })
    setTest(r.ok ? { kind: 'ok', isolation: r.isolation, outils: r.outils } : { kind: 'erreur', message: r.error.message })
    setTesting(false)
  }

  const outils = test?.kind === 'ok' ? Object.entries(test.outils) : []
  return (
    <form className="settings-stack" onSubmit={(e) => void submit(e)}>
      <Field label="Adresse du correcteur">
        <input className="nova-input" type="url" value={url} onChange={(e) => { setUrl(e.target.value); touch() }} />
      </Field>
      <div className="settings-row">
        <Field label="Jeton du correcteur">
          <input
            className="nova-input" type={shown ? 'text' : 'password'} value={token} autoComplete="off" spellCheck={false}
            onChange={(e) => { setToken(e.target.value); touch() }}
          />
        </Field>
        <Button variant="secondary" aria-pressed={shown} onClick={() => setShown((s) => !s)}>
          {shown ? 'Masquer' : 'Afficher'}
        </Button>
      </div>
      <span className="roadmap-hint">
        Lance le correcteur sur ton PC avec <code>npm run correcteur</code>, puis colle ici le jeton qu’il affiche.
        Le jeton reste dans la base de cet appareil.
      </span>
      <div className="settings-row">
        <Button type="submit">Enregistrer</Button>
        <Button variant="secondary" onClick={() => void run()} disabled={testing}>Tester la connexion</Button>
        {saved ? <span role="status" className="roadmap-hint">Enregistré.</span> : null}
      </div>
      {testing ? <p role="status" className="roadmap-hint">Test en cours…</p> : null}
      {test?.kind === 'erreur' ? <p role="alert" className="settings-error">{test.message}</p> : null}
      {test?.kind === 'ok' ? (
        <ul className="settings-stack" aria-label="Résultat du test">
          <li role="status">Connecté</li>
          <li>
            Isolation : {test.isolation ? 'Active' : 'Inactive — l’exécution de code est bloquée'}
          </li>
          <li>Outils : {outils.length === 0 ? 'aucune version annoncée' : outils.map(([k, v]) => `${k} ${v}`).join(', ')}</li>
        </ul>
      ) : null}
    </form>
  )
}

export default function CorrecteurSection({ database = db, fetchImpl }: Props) {
  const config = useLive(() => getCorrecteurConfig(database), [database])
  if (!config) return <p role="status" className="roadmap-hint">Chargement…</p>
  return <CorrecteurForm initial={config} database={database} fetchImpl={fetchImpl} />
}
