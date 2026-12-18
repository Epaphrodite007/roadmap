// Outils communs aux recettes : préparation du répertoire, exécution sandboxée,
// classement d'un résultat (TIMEOUT, ERROR, FAIL…).
import { constants as fsConstants } from 'node:fs'
import { access, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { compareStdout } from '../compare.mjs'
import { runSandboxed } from '../sandbox.mjs'

export const LIMITE_SORTIE = 65536
const NOM_VALIDE = /^[A-Za-z0-9_.-]{1,64}$/

/** La sandbox (ou un outil requis) est indisponible : erreur moteur, jamais un statut de test. */
export class SandboxFailure extends Error {
  constructor(message) {
    super(message)
    this.name = 'SandboxFailure'
  }
}

/** La requête ou la recette elle-même est incohérente (faute de l'épreuve, pas de l'élève). */
export class RecetteInvalide extends Error {
  constructor(message) {
    super(message)
    this.name = 'RecetteInvalide'
  }
}

/** Les tests `style:` sont remplis plus tard par le client : ni exécutés, ni renvoyés. */
export function testsExecutables(tests) {
  return tests.filter((t) => !String(t.id).startsWith('style:'))
}

/**
 * Vérifie côté hôte qu'un outil existe dans /usr/bin, seul dossier du PATH
 * de la sandbox (/bin y est un lien vers usr/bin).
 */
export async function exigerOutil(nom) {
  try {
    await access(path.join('/usr/bin', nom), fsConstants.X_OK)
  } catch {
    throw new SandboxFailure(`Outil requis introuvable sur la machine : ${nom}`)
  }
}

/**
 * Écrit les fichiers dans le répertoire neuf `dir`, avant toute exécution
 * sandboxée (aucun lien planté ne peut encore exister). Les fichiers de
 * support, écrits après, l'emportent sur un fichier élève du même nom.
 */
export async function ecrireFichiers(dir, fichiers) {
  for (const f of fichiers) {
    if (typeof f?.name !== 'string' || !NOM_VALIDE.test(f.name) || f.name === '.' || f.name === '..') {
      throw new RecetteInvalide(`Nom de fichier invalide : ${JSON.stringify(f?.name)}`)
    }
    if (typeof f.content !== 'string') {
      throw new RecetteInvalide(`Contenu invalide pour le fichier ${f.name}`)
    }
    await writeFile(path.join(dir, f.name), f.content)
  }
}

/** runSandboxed, mais toute défaillance de la sandbox devient une SandboxFailure. */
export async function executer(options) {
  let r
  try {
    r = await runSandboxed(options)
  } catch (err) {
    throw new SandboxFailure(err.message)
  }
  if (r.sandboxError !== null) throw new SandboxFailure(r.sandboxError)
  return r
}

/**
 * Sonde, dans la sandbox et AVANT tout code élève, que chaque outil de la
 * recette (gcc, python3, valgrind) y est trouvable (`command -v`). C'est le
 * seul endroit où l'absence d'un outil devient une SandboxFailure : après la
 * sonde, un exit 127 d'une exécution est un résultat ordinaire du programme
 * de l'élève (il peut sortir en 127 et écrire « not found » sur stderr).
 */
export async function verifierOutils(workdir, outils) {
  for (const outil of outils) {
    const r = await executer({
      workdir,
      argv: ['sh', '-c', 'command -v "$1" >/dev/null', 'sh', outil],
      cpuSeconds: 5,
      wallMs: 10000,
      outputLimit: 4096,
      readOnlyWorkdir: true,
    })
    if (r.exitCode !== 0) {
      throw new SandboxFailure(`Outil de la recette introuvable dans la sandbox : ${outil}`)
    }
  }
}

/** Tronque un diagnostic à `max` octets UTF-8 environ (coupe sur un caractère entier). */
export function tronquer(texte, max) {
  const buf = Buffer.from(texte, 'utf8')
  if (buf.length <= max) return texte
  return `${buf.subarray(0, max).toString('utf8').replace(/\uFFFD+$/, '')}\n… (tronqué)`
}

/** Dernière ligne non vide d'un texte. */
export function derniereLigne(texte) {
  const lignes = texte.split('\n').map((l) => l.trimEnd()).filter((l) => l.trim() !== '')
  return lignes.at(-1) ?? ''
}

/**
 * Classe une exécution terminée, avant toute comparaison de la sortie.
 * Renvoie { status, diagnostic } si le statut est déjà décidé, sinon null.
 * Ordre : temps dépassé → plantage → exception Python (si `python`) → sortie tronquée.
 *
 * Cause d'un SIGKILL, du plus sûr au moins sûr :
 * - le noyau a tué pour mémoire (compteur oom_kill du scope, `r.oomKills`) →
 *   ERROR « Mémoire dépassée » ;
 * - SIGXCPU, ou durée ≥ limite CPU (prlimit tue alors à la limite) → TIMEOUT CPU ;
 * - SIGKILL plus tôt, sans OOM : cause inconnue, jamais présentée comme du CPU.
 * Le minuteur horloge, lui, donne timedOut.
 */
export function classerExecution(r, { cpuSeconds, wallMs, memoryMo = 256, python = false }) {
  if (r.timedOut) {
    return { status: 'TIMEOUT', diagnostic: `Temps dépassé (${wallMs / 1000} s d'horloge)` }
  }
  if (r.oomKills > 0) {
    return { status: 'ERROR', diagnostic: `Mémoire dépassée (${memoryMo} Mo)` }
  }
  if (r.signal === 'SIGXCPU' || (r.signal === 'SIGKILL' && r.durationMs >= cpuSeconds * 1000)) {
    return { status: 'TIMEOUT', diagnostic: `Temps CPU dépassé (${cpuSeconds} s)` }
  }
  if (r.signal === 'SIGKILL') {
    return { status: 'ERROR', diagnostic: 'Arrêté : limite de temps ou de mémoire dépassée' }
  }
  if (r.signal !== null) {
    return { status: 'ERROR', diagnostic: `Plantage (${r.signal})` }
  }
  if (r.exitCode === null || r.exitCode >= 128) {
    return { status: 'ERROR', diagnostic: `Plantage (code de sortie ${r.exitCode ?? 'inconnu'})` }
  }
  if (python && r.exitCode === 1 && r.stderr.includes('Traceback')) {
    return { status: 'ERROR', diagnostic: tronquer(derniereLigne(r.stderr), 1024) }
  }
  if (r.truncated) {
    return { status: 'FAIL', diagnostic: 'Sortie tronquée (64 Ko max)' }
  }
  return null
}

/** Limites d'un test exécuté (valeurs par test du correcteur). */
export const LIMITES_TEST = { cpuSeconds: 5, wallMs: 10000 }

/**
 * Résultat brut d'un test C ou Python à partir de son exécution `r`.
 * FAIL si la sortie (quand expectStdout n'est pas null) ou le code de sortie diffère.
 */
export function resultatExec(test, r, { python = false } = {}) {
  const base = { testId: test.id, obtained: r.stdout, durationMs: r.durationMs }
  const classe = classerExecution(r, { ...LIMITES_TEST, python })
  if (classe) return { ...base, ...classe }
  if (test.expectStdout !== null && !compareStdout(test.expectStdout, r.stdout)) {
    return { ...base, status: 'FAIL', diagnostic: 'Sortie différente de la sortie attendue' }
  }
  if (r.exitCode !== test.expectExit) {
    return { ...base, status: 'FAIL', diagnostic: `Code de sortie ${r.exitCode} au lieu de ${test.expectExit}` }
  }
  return { ...base, status: 'PASS', diagnostic: null }
}
