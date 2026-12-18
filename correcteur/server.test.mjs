// Tests du serveur HTTP du correcteur. Le serveur écoute sur le port 0 ;
// l'isolation est passée en paramètre. Les tests de bout en bout utilisent la
// vraie sandbox et sont ignorés si elle est indisponible.
import { readFileSync } from 'node:fs'
import net from 'node:net'
import { mkdtemp, rm, stat } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'
import { HAS_SANDBOX } from './sandbox.mjs'
import { createServer, loadOrCreateToken, chargerJeton, ligneJeton } from './server.mjs'

const FIXTURES = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures')
const lire = (rel) => readFileSync(path.join(FIXTURES, rel), 'utf8')

const sandboxOk = await HAS_SANDBOX
if (!sandboxOk) {
  const avertissement = '[correcteur] bubblewrap indisponible : tests HTTP de bout en bout IGNORÉS'
  console.warn(avertissement)
  process.stderr.write(`${avertissement}\n`)
}

const TOKEN = 'a'.repeat(64)
const ORIGINE = 'http://localhost:5173'
const OUTILS = { gcc: 'gcc 15', python3: 'Python 3.14', sqlite: '3.50', valgrind: 'valgrind-3.25' }

const serveurs = []
async function demarrer(options = {}) {
  const server = createServer({
    token: TOKEN,
    origins: [ORIGINE, 'http://localhost:4173'],
    isolation: true,
    tools: OUTILS,
    ...options,
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  serveurs.push(server)
  return `http://127.0.0.1:${server.address().port}`
}
afterEach(async () => {
  await Promise.all(serveurs.splice(0).map((s) => new Promise((r) => { s.close(r); s.closeAllConnections() })))
})

const auth = { authorization: `Bearer ${TOKEN}` }
const post = (base, body, headers = auth) =>
  fetch(`${base}/executer`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
const requeteC = (files = [{ name: 'a.c', content: 'int f(void){return 1;}' }]) => ({
  recipe: { kind: 'c', cflags: ['-std=c11'], support: [], style: false },
  files,
  tests: [],
})

describe('serveur du correcteur', () => {
  it('sans jeton → 401', async () => {
    const base = await demarrer()
    const r = await fetch(`${base}/sante`)
    expect(r.status).toBe(401)
    expect(await r.json()).toEqual({ erreur: 'jeton-refuse' })
  })

  it('mauvais jeton → 401 (y compris de longueur différente)', async () => {
    const base = await demarrer()
    for (const jeton of ['b'.repeat(64), 'court', '']) {
      const r = await fetch(`${base}/sante`, { headers: { authorization: `Bearer ${jeton}` } })
      expect(r.status).toBe(401)
    }
  })

  it('origine inconnue → pas d\'en-tête CORS, 403', async () => {
    const base = await demarrer()
    const r = await fetch(`${base}/sante`, { headers: { ...auth, origin: 'http://evil.example' } })
    expect(r.status).toBe(403)
    expect(r.headers.get('access-control-allow-origin')).toBeNull()
    const p = await fetch(`${base}/executer`, { method: 'OPTIONS', headers: { origin: 'http://evil.example' } })
    expect(p.status).toBe(403)
    expect(p.headers.get('access-control-allow-origin')).toBeNull()
  })

  it('préflight origine autorisée → en-tête Private-Network', async () => {
    const base = await demarrer({ origins: [ORIGINE, 'http://localhost:4173', 'https://exemple.test'] })
    for (const origine of [ORIGINE, 'https://exemple.test']) {
      const r = await fetch(`${base}/executer`, { method: 'OPTIONS', headers: { origin: origine } })
      expect(r.status).toBe(204)
      expect(r.headers.get('access-control-allow-origin')).toBe(origine)
      expect(r.headers.get('access-control-allow-private-network')).toBe('true')
      expect(r.headers.get('access-control-allow-headers')).toBe('authorization, content-type')
      expect(r.headers.get('access-control-allow-methods')).toBe('GET, POST')
    }
  })

  it('origine autorisée avec jeton → réponse avec CORS ; sans Origin → acceptée', async () => {
    const base = await demarrer()
    const r = await fetch(`${base}/sante`, { headers: { ...auth, origin: ORIGINE } })
    expect(r.status).toBe(200)
    expect(r.headers.get('access-control-allow-origin')).toBe(ORIGINE)
    const sans = await fetch(`${base}/sante`, { headers: auth })
    expect(sans.status).toBe(200)
    expect(sans.headers.get('access-control-allow-origin')).toBeNull()
  })

  it('isolation false → 503 sur /executer', async () => {
    const base = await demarrer({ isolation: false })
    const r = await post(base, requeteC())
    expect(r.status).toBe(503)
    expect(await r.json()).toEqual({ erreur: 'isolation-indisponible' })
  })

  it('nom de fichier invalide → 400', async () => {
    const base = await demarrer()
    for (const name of ['../x', '.', '..', 'a/b.c', '', 'x'.repeat(65), 'é.c']) {
      const r = await post(base, requeteC([{ name, content: 'x' }]))
      expect(r.status, name).toBe(400)
      expect((await r.json()).erreur).toBe('soumission-invalide')
    }
  })

  it('soumission 300 Ko → 400', async () => {
    const base = await demarrer()
    const r = await post(base, requeteC([{ name: 'gros.c', content: 'x'.repeat(300 * 1024) }]))
    expect(r.status).toBe(400)
    expect((await r.json()).erreur).toBe('soumission-invalide')
  })

  it('plus de 20 fichiers, corps > 1 Mo, JSON invalide, genre inconnu → 400', async () => {
    const base = await demarrer()
    const vingtEtUn = Array.from({ length: 21 }, (_, i) => ({ name: `f${i}.c`, content: '' }))
    expect((await post(base, requeteC(vingtEtUn))).status).toBe(400)
    expect((await post(base, 'x'.repeat(1024 * 1024 + 10))).status).toBe(400)
    expect((await post(base, '{pas du json')).status).toBe(400)
    const inconnu = { ...requeteC(), recipe: { kind: 'rust' } }
    const r = await post(base, inconnu)
    expect(r.status).toBe(400)
    expect((await r.json()).erreur).toBe('soumission-invalide')
  })

  /** Envoie une requête HTTP brute (cible non normalisée) et renvoie le code de statut. */
  const brute = (base, cible, entetes = '') =>
    new Promise((resolve, reject) => {
      const sock = net.connect(Number(new URL(base).port), '127.0.0.1', () => {
        sock.write(`GET ${cible} HTTP/1.1\r\nHost: x\r\n${entetes}Connection: close\r\n\r\n`)
      })
      let recu = ''
      sock.on('data', (d) => { recu += d })
      sock.on('end', () => resolve(Number(/^HTTP\/1\.1 (\d+)/.exec(recu)?.[1])))
      sock.on('error', reject)
    })

  it('cible d\'URL malformée : 401 avant authentification, 400 après', async () => {
    const base = await demarrer()
    expect(await brute(base, '//')).toBe(401)
    expect(await brute(base, '//', `Authorization: Bearer ${TOKEN}\r\n`)).toBe(400)
  })

  it('plus de 200 tests → 400', async () => {
    const base = await demarrer()
    const tests = Array.from({ length: 201 }, (_, i) => ({ id: `t${i}` }))
    const r = await post(base, { ...requeteC(), tests })
    expect(r.status).toBe(400)
    expect((await r.json()).erreur).toBe('soumission-invalide')
    const ok = await demarrer({ executeur: async () => ({ compile: null, results: [] }) })
    expect((await post(ok, { ...requeteC(), tests: tests.slice(0, 200) })).status).toBe(200)
  })

  it('file d\'attente pleine (1 en cours + 8 en attente) → 503 file-pleine', async () => {
    let liberer
    const barriere = new Promise((r) => { liberer = r })
    let appels = 0
    const base = await demarrer({ executeur: async () => { appels += 1; await barriere; return { compile: null, results: [] } } })
    const acceptees = Array.from({ length: 9 }, () => post(base, requeteC()))
    for (let i = 0; i < 100 && appels === 0; i++) await new Promise((r) => setTimeout(r, 20))
    expect(appels).toBe(1)
    await new Promise((r) => setTimeout(r, 200)) // les 8 autres sont en file
    const refusee = await post(base, requeteC())
    expect(refusee.status).toBe(503)
    const corpsRefus = await refusee.json()
    expect(corpsRefus.erreur).toBe('file-pleine')
    expect(corpsRefus.message).toMatch(/File d'attente pleine/)
    liberer()
    expect((await Promise.all(acceptees)).map((r) => r.status)).toEqual(Array(9).fill(200))
    // La file s'est vidée : une nouvelle requête passe.
    expect((await post(base, requeteC())).status).toBe(200)
  })

  it('/sante renvoie isolation', async () => {
    const base = await demarrer({ details: ['détail'] })
    const r = await fetch(`${base}/sante`, { headers: auth })
    expect(r.status).toBe(200)
    expect(await r.json()).toEqual({ correcteur: '1.0.0', isolation: true, details: ['détail'], outils: OUTILS })
    const base2 = await demarrer({ isolation: false })
    expect((await (await fetch(`${base2}/sante`, { headers: auth })).json()).isolation).toBe(false)
  })

  it('exception de recette → 500 sans statut de test', async () => {
    const mk = (nom) => async () => { const e = new Error(`boom ${nom}`); e.name = nom; throw e }
    for (const [nom, attendu] of [['RecetteInvalide', 'recette-invalide'], ['SandboxFailure', 'interne'], ['Error', 'interne']]) {
      const base = await demarrer({ executeur: mk(nom) })
      const r = await post(base, requeteC())
      expect(r.status).toBe(500)
      const corps = await r.json()
      expect(corps.erreur).toBe(attendu)
      expect(corps.message).toContain('boom')
      expect(corps.resultats).toBeUndefined()
    }
  })

  it('jeton créé avec mode 600 et réutilisé au 2e appel', async () => {
    const dossier = await mkdtemp(path.join(os.tmpdir(), 'correcteur-jeton-'))
    try {
      const dir = path.join(dossier, 'cfg')
      const t1 = await loadOrCreateToken(dir)
      expect(t1).toMatch(/^[0-9a-f]{64}$/)
      expect((await stat(path.join(dir, 'token'))).mode & 0o777).toBe(0o600)
      expect(await loadOrCreateToken(dir)).toBe(t1)
    } finally {
      await rm(dossier, { recursive: true, force: true })
    }
  })
})

describe('affichage du jeton', () => {
  it('imprimé seulement à la création ; sinon renvoi vers le fichier', async () => {
    const dossier = await mkdtemp(path.join(os.tmpdir(), 'correcteur-jeton-'))
    try {
      const dir = path.join(dossier, 'cfg')
      const premier = await chargerJeton(dir)
      expect(premier.cree).toBe(true)
      expect(ligneJeton(premier, dir)).toBe(`Jeton : ${premier.jeton}`)
      const second = await chargerJeton(dir)
      expect(second).toEqual({ jeton: premier.jeton, cree: false })
      const ligne = ligneJeton(second, dir)
      expect(ligne).toBe(`Jeton : voir ${path.join(dir, 'token')}`)
      expect(ligne).not.toContain(premier.jeton)
    } finally {
      await rm(dossier, { recursive: true, force: true })
    }
  })
})

describe.skipIf(!sandboxOk)('serveur du correcteur, exécution réelle', () => {
  const requeteReelle = () => ({
    recipe: {
      kind: 'c',
      cflags: ['-std=c11', '-Wall', '-Wextra', '-Werror'],
      support: [{ name: 'harness.c', content: lire('c/harness_strlen.c') }],
      style: false,
      libelle: 'ignoré',
    },
    files: [{ name: 'my_strlen.c', content: lire('c/strlen_correct.c') }],
    tests: [{
      id: 'bonjour', label: 'x', description: '', categoryId: 'f', weight: 1, critical: false,
      public: true, argv: ['bonjour'], stdin: '', expectStdout: '7\n', expectExit: 0, memcheck: false,
    }],
  })

  it('exécution C de bout en bout via HTTP → 200, résultats', async () => {
    const base = await demarrer()
    const r = await post(base, requeteReelle())
    expect(r.status).toBe(200)
    const corps = await r.json()
    expect(corps.correcteur).toBe('1.0.0')
    expect(corps.outils).toEqual(OUTILS)
    expect(corps.compile.ok).toBe(true)
    expect(corps.resultats).toHaveLength(1)
    expect(corps.resultats[0]).toMatchObject({ testId: 'bonjour', status: 'PASS' })
  })

  it('deux requêtes simultanées → traitées l\'une après l\'autre', async () => {
    const intervalles = []
    const base = await demarrer({
      executeur: async (corps) => {
        const { dispatcher } = await import('./server.mjs')
        const debut = Date.now()
        const res = await dispatcher(corps)
        intervalles.push([debut, Date.now()])
        return res
      },
    })
    const reponses = await Promise.all([post(base, requeteReelle()), post(base, requeteReelle())])
    expect(reponses.map((r) => r.status)).toEqual([200, 200])
    expect(intervalles).toHaveLength(2)
    const [a, b] = intervalles.sort((x, y) => x[0] - y[0])
    expect(b[0]).toBeGreaterThanOrEqual(a[1])
  })
})
