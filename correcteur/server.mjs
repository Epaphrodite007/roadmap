// Serveur HTTP du correcteur : jeton, CORS, /sante, /executer, file d'attente
// et limites de soumission. Aucune dépendance : node:http uniquement.
import { execFile } from 'node:child_process'
import crypto from 'node:crypto'
import { chmod, mkdir, readFile, writeFile } from 'node:fs/promises'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { selfTest } from './sandbox.mjs'
import { runRecipe as runC } from './recipes/c.mjs'
import { runRecipe as runPython } from './recipes/python.mjs'
import { runRecipe as runSql } from './recipes/sql.mjs'

const VERSION = '1.0.0'
const PORT_DEFAUT = 7357
const ORIGINES_PAR_DEFAUT = ['http://localhost:5173', 'http://localhost:4173']
const LIMITE_CORPS = 1024 * 1024
const LIMITE_SOUMISSION = 200 * 1024
const MAX_FICHIERS = 20
const MAX_TESTS = 200
const MAX_EN_ATTENTE = 8
const NOM_VALIDE = /^[A-Za-z0-9_.-]{1,64}$/
const RECETTES = { c: runC, python: runPython, sql: runSql }

/** Répertoire par défaut du jeton. */
export function dossierJeton() {
  return path.join(os.homedir(), '.config', 'roadmap-correcteur')
}

/** Lit le jeton, ou en crée un (32 octets en hexadécimal, mode 600). `cree` : vrai s'il vient d'être créé. */
export async function chargerJeton(dir = dossierJeton()) {
  const fichier = path.join(dir, 'token')
  try {
    const existant = (await readFile(fichier, 'utf8')).trim()
    if (/^[0-9a-f]{64}$/.test(existant)) return { jeton: existant, cree: false }
  } catch {
    // Absent : on le crée.
  }
  await mkdir(dir, { recursive: true, mode: 0o700 })
  const jeton = crypto.randomBytes(32).toString('hex')
  await writeFile(fichier, `${jeton}\n`, { mode: 0o600 })
  await chmod(fichier, 0o600)
  return { jeton, cree: true }
}

export async function loadOrCreateToken(dir = dossierJeton()) {
  return (await chargerJeton(dir)).jeton
}

/** Ligne affichée au démarrage : le jeton n'est imprimé que lorsqu'il vient d'être créé. */
export function ligneJeton({ jeton, cree }, dir = dossierJeton()) {
  return cree ? `Jeton : ${jeton}` : `Jeton : voir ${path.join(dir, 'token')}`
}

/** Versions des outils, lues une fois par `--version`, hors sandbox, sur des binaires système fixes. */
export async function lireOutils() {
  const lancer = (cmd, args) =>
    new Promise((resolve) => {
      execFile(cmd, args, { timeout: 5000 }, (err, stdout, stderr) => {
        if (err) return resolve(null)
        resolve(`${stdout}${stderr}`.split('\n')[0].trim() || null)
      })
    })
  const [gcc, python3, sqlite, valgrind] = await Promise.all([
    lancer('/usr/bin/gcc', ['--version']),
    lancer('/usr/bin/python3', ['--version']),
    lancer('/usr/bin/python3', ['-c', 'import sqlite3; print(sqlite3.sqlite_version)']),
    lancer('/usr/bin/valgrind', ['--version']),
  ])
  return { gcc, python3, sqlite, valgrind }
}

class SoumissionInvalide extends Error {}

/** Aiguille la requête vers la recette selon `recipe.kind`. */
export async function dispatcher(corps) {
  const executer = RECETTES[corps.recipe.kind]
  return executer(corps)
}

/** Valide la forme et les limites ; lève SoumissionInvalide. */
function valider(corps) {
  if (corps === null || typeof corps !== 'object' || Array.isArray(corps)) {
    throw new SoumissionInvalide('Corps de requête invalide')
  }
  const { recipe, files, tests } = corps
  if (recipe === null || typeof recipe !== 'object' || !Object.hasOwn(RECETTES, recipe.kind)) {
    throw new SoumissionInvalide('Genre de recette inconnu (attendu : c, python ou sql)')
  }
  if (!Array.isArray(files) || !Array.isArray(tests)) {
    throw new SoumissionInvalide('Les champs « files » et « tests » doivent être des listes')
  }
  if (files.length > MAX_FICHIERS) {
    throw new SoumissionInvalide(`Trop de fichiers (${files.length}, maximum ${MAX_FICHIERS})`)
  }
  if (tests.length > MAX_TESTS) {
    throw new SoumissionInvalide(`Trop de tests (${tests.length}, maximum ${MAX_TESTS})`)
  }
  let taille = 0
  for (const f of files) {
    if (f === null || typeof f !== 'object' || typeof f.name !== 'string' || typeof f.content !== 'string') {
      throw new SoumissionInvalide('Fichier soumis invalide')
    }
    if (!NOM_VALIDE.test(f.name) || f.name === '.' || f.name === '..') {
      throw new SoumissionInvalide(`Nom de fichier invalide : ${JSON.stringify(f.name)}`)
    }
    taille += Buffer.byteLength(f.content, 'utf8')
  }
  if (taille > LIMITE_SOUMISSION) {
    throw new SoumissionInvalide(`Soumission trop grosse (${taille} octets, maximum ${LIMITE_SOUMISSION})`)
  }
}

/** Comparaison à temps constant ; une longueur différente ne lève pas. */
function jetonValide(attendu, recu) {
  const a = Buffer.from(attendu, 'utf8')
  const b = Buffer.from(recu, 'utf8')
  if (a.length !== b.length) {
    crypto.timingSafeEqual(a, a)
    return false
  }
  return crypto.timingSafeEqual(a, b)
}

/** Lit le corps JSON ; au-delà de 1 Mo, il est écarté puis refusé. */
function lireCorps(req) {
  return new Promise((resolve, reject) => {
    let taille = 0
    let trop = false
    const morceaux = []
    req.on('data', (c) => {
      taille += c.length
      if (taille > LIMITE_CORPS) {
        trop = true
        morceaux.length = 0
        if (taille > 8 * LIMITE_CORPS) req.destroy()
        return
      }
      morceaux.push(c)
    })
    req.on('end', () => {
      if (trop) return reject(new SoumissionInvalide('Corps de requête trop gros (maximum 1 Mo)'))
      try {
        resolve(JSON.parse(Buffer.concat(morceaux).toString('utf8')))
      } catch {
        reject(new SoumissionInvalide('JSON invalide'))
      }
    })
    req.on('error', reject)
  })
}

/**
 * `details` (détails de l'auto-test) et `executeur` (remplace le dispatcher,
 * pour les tests) sont facultatifs.
 */
export function createServer({ token, origins = ORIGINES_PAR_DEFAUT, isolation, tools, details = [], executeur = dispatcher }) {
  const autorisees = new Set(origins)
  let file = Promise.resolve()
  let enCours = 0 // exécution en cours + requêtes en attente

  const repondre = (res, code, corps, entetes = {}) => {
    const texte = JSON.stringify(corps)
    res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...entetes })
    res.end(texte)
  }

  const traiter = async (req, res) => {
    const origine = req.headers.origin
    const cors = {}
    if (origine !== undefined) {
      if (!autorisees.has(origine)) return repondre(res, 403, { erreur: 'origine-refusee' })
      cors['access-control-allow-origin'] = origine
      cors.vary = 'Origin'
    }

    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        ...cors,
        ...(origine !== undefined && {
          'access-control-allow-private-network': 'true',
          'access-control-allow-headers': 'authorization, content-type',
          'access-control-allow-methods': 'GET, POST',
          'access-control-max-age': '600',
        }),
      })
      return res.end()
    }

    const entete = req.headers.authorization ?? ''
    const recu = entete.startsWith('Bearer ') ? entete.slice(7) : ''
    if (!jetonValide(token, recu)) return repondre(res, 401, { erreur: 'jeton-refuse' }, cors)

    // Cible analysée seulement après le jeton : une cible malformée sans jeton reste un 401.
    let url
    try {
      url = new URL(req.url ?? '/', 'http://127.0.0.1')
    } catch {
      return repondre(res, 400, { erreur: 'requete-invalide', message: 'Cible de requête invalide' }, cors)
    }

    if (req.method === 'GET' && url.pathname === '/sante') {
      return repondre(res, 200, { correcteur: VERSION, isolation, details, outils: tools }, cors)
    }

    if (req.method === 'POST' && url.pathname === '/executer') {
      if (!isolation) return repondre(res, 503, { erreur: 'isolation-indisponible' }, cors)
      let corps
      try {
        corps = await lireCorps(req)
        valider(corps)
      } catch (err) {
        if (err instanceof SoumissionInvalide) {
          return repondre(res, 400, { erreur: 'soumission-invalide', message: err.message }, cors)
        }
        throw err
      }
      // Une seule exécution à la fois (chaînage de promesses), 8 requêtes en attente au plus.
      if (enCours >= 1 + MAX_EN_ATTENTE) {
        return repondre(res, 503, { erreur: 'file-pleine', message: 'File d\'attente pleine : réessaie dans un instant' }, cors)
      }
      enCours += 1
      const travail = file.then(() => executeur(corps))
      file = travail.then(() => undefined, () => undefined)
      try {
        const { compile, results } = await travail
        return repondre(res, 200, { correcteur: VERSION, outils: tools, compile, resultats: results }, cors)
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err)
        const erreur = err instanceof Error && err.name === 'RecetteInvalide' ? 'recette-invalide' : 'interne'
        return repondre(res, 500, { erreur, message }, cors)
      } finally {
        enCours -= 1
      }
    }

    return repondre(res, 404, { erreur: 'introuvable' }, cors)
  }

  return http.createServer((req, res) => {
    traiter(req, res).catch((err) => {
      if (!res.headersSent) {
        repondre(res, 500, { erreur: 'interne', message: err instanceof Error ? err.message : String(err) })
      } else {
        res.end()
      }
    })
  })
}

async function main() {
  const args = process.argv.slice(2)
  let port = PORT_DEFAUT
  const origins = [...ORIGINES_PAR_DEFAUT]
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--port') port = Number(args[++i])
    else if (args[i] === '--origin') origins.push(args[++i])
    else {
      console.error(`Argument inconnu : ${args[i]}`)
      process.exit(2)
    }
  }
  if (!Number.isInteger(port) || port < 0 || port > 65535 || origins.some((o) => !o)) {
    console.error('Usage : node correcteur/server.mjs [--port N] [--origin URL]...')
    process.exit(2)
  }
  const infoJeton = await chargerJeton()
  const token = infoJeton.jeton
  const { isolation, details } = await selfTest()
  const tools = await lireOutils()
  console.log(`Isolation : ${isolation ? 'disponible' : 'INDISPONIBLE (/executer répondra 503)'}`)
  for (const d of details) console.log(`  - ${d}`)
  const server = createServer({ token, origins, isolation, tools, details })
  server.listen(port, '127.0.0.1', () => {
    console.log(`Correcteur ${VERSION} à l'écoute sur http://127.0.0.1:${server.address().port}`)
    console.log(`Origines autorisées : ${origins.join(', ')}`)
    console.log(ligneJeton(infoJeton))
  })
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err)
    process.exit(1)
  })
}
