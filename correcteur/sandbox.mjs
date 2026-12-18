// Isolation de chaque exécution : systemd-run (scope utilisateur limité)
// → prlimit (CPU, taille de fichier, core) → bwrap (sans réseau, sans $HOME,
// /usr en lecture seule, seul le répertoire de travail monté).
// Aucune dépendance : modules intégrés de Node seulement.
import { spawn } from 'node:child_process'
import { constants as fsConstants } from 'node:fs'
import { access, chmod, lstat, mkdtemp, readdir, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

/** Nom d'un signal à partir de son numéro (ex. 9 → 'SIGKILL'), ou null. */
function nomSignal(numero) {
  for (const [nom, n] of Object.entries(os.constants.signals)) {
    if (n === numero) return nom
  }
  return null
}

/**
 * Environnement minimal de systemd-run : de quoi joindre le gestionnaire
 * systemd de l'utilisateur. bwrap --clearenv vide de toute façon le reste.
 */
function envLanceur() {
  const env = { PATH: process.env.PATH ?? '/usr/bin:/bin' }
  for (const nom of ['XDG_RUNTIME_DIR', 'DBUS_SESSION_BUS_ADDRESS']) {
    if (process.env[nom]) env[nom] = process.env[nom]
  }
  return env
}

// Lanceur exécuté dans la sandbox juste avant le programme : écrit un octet sur
// le descripteur 3 (preuve que la sandbox est montée), ferme ce descripteur puis
// cède la place au programme (exec), sans condition. Sans cet octet, l'échec vient
// de la sandbox (systemd-run, bwrap). Un exec raté après l'octet (programme absent
// ou non exécutable, 127/126) est un résultat ordinaire du programme : du code non
// fiable peut effacer son propre binaire dans /work, cela ne doit pas devenir une
// erreur moteur. La présence des outils est vérifiée côté hôte par les recettes.
const LANCEUR = 'printf D >&3 && exec 3>&- && exec "$@"'
const FD_DEMARRAGE = 3

// Enveloppe exécutée dans le scope systemd, autour de prlimit/bwrap (hors sandbox) :
// lance la chaîne, puis lit le compteur oom_kill de `memory.events` du scope et le
// transmet au correcteur sur le descripteur 4. Le noyau tue pour mémoire ; avec
// OOMPolicy=continue systemd n'arrête pas le scope, donc cette enveloppe survit et
// lit le compteur. Le descripteur 4 est fermé pour la chaîne (`4>&-`) : le code
// de l'élève ne peut ni l'écrire ni falsifier le compteur.
const ENVELOPPE = [
  'cg=/sys/fs/cgroup$(cut -d: -f3 /proc/self/cgroup)',
  '"$@" 4>&-',
  'rc=$?',
  'n=$(while read -r k v; do [ "$k" = oom_kill ] && echo "$v"; done < "$cg/memory.events" 2>/dev/null)',
  'printf "%s" "${n:-?}" >&4',
  'exit $rc',
].join('; ')
const FD_OOM = 4

/** Construit la ligne de commande complète, dans l'ordre imposé. */
function construireCommande({ workdir, argv, cpuSeconds, memoryMax, tasksMax, fsizeBytes, readOnlyWorkdir }) {
  return [
    'systemd-run', '--user', '--scope', '-q', '--collect',
    '-p', `TasksMax=${tasksMax}`,
    '-p', `MemoryMax=${memoryMax}`,
    '-p', 'MemorySwapMax=0',
    '-p', 'OOMPolicy=continue',
    '--',
    '/usr/bin/sh', '-c', ENVELOPPE, 'sh',
    'prlimit', `--cpu=${cpuSeconds}`, `--fsize=${fsizeBytes}`, '--core=0', '--',
    'bwrap',
    '--unshare-all', '--die-with-parent', '--new-session', '--clearenv',
    '--setenv', 'PATH', '/usr/bin:/bin',
    '--setenv', 'HOME', '/work',
    '--setenv', 'LANG', 'C.UTF-8',
    '--ro-bind', '/usr', '/usr',
    '--symlink', 'usr/lib', '/lib',
    '--symlink', 'usr/lib64', '/lib64',
    '--symlink', 'usr/bin', '/bin',
    '--proc', '/proc',
    '--dev', '/dev',
    '--tmpfs', '/tmp',
    readOnlyWorkdir ? '--ro-bind' : '--bind', workdir, '/work',
    '--chdir', '/work',
    '--',
    '/usr/bin/sh', '-c', LANCEUR, 'sh',
    ...argv,
  ]
}

/** Accumule un flux jusqu'à `limite` octets ; l'excédent est lu puis jeté. */
function collecteur(limite) {
  const morceaux = []
  let taille = 0
  let tronque = false
  return {
    ajouter(buf) {
      if (taille >= limite) {
        tronque = true
        return
      }
      const reste = limite - taille
      if (buf.length > reste) {
        morceaux.push(buf.subarray(0, reste))
        taille = limite
        tronque = true
      } else {
        morceaux.push(buf)
        taille += buf.length
      }
    },
    get tronque() {
      return tronque
    },
    texte() {
      return Buffer.concat(morceaux, taille).toString('utf8')
    },
  }
}

/**
 * Exécute `argv` dans la sandbox, avec `workdir` monté sur /work.
 *
 * Code de sortie : bwrap renvoie 128 + n quand le programme isolé meurt du
 * signal n. Dans ce cas, `exitCode` garde la valeur brute et `signal` reçoit
 * le nom décodé (ex. 152 → 'SIGXCPU'). Si c'est la chaîne elle-même qui est
 * tuée (minuteur horloge, arrêt du scope après un OOM), `exitCode` vaut null.
 *
 * `sandboxError` : message français quand la sandbox n'a pas pu démarrer le
 * programme (bus systemd injoignable, montage bwrap impossible…), null sinon.
 * `oomKills` : nombre de processus tués par le noyau pour dépassement de
 * mémoire pendant l'exécution (compteur `oom_kill` du scope), ou null si le
 * compteur n'a pas pu être lu (par exemple chaîne tuée par le minuteur horloge).
 * Un programme introuvable dans la sandbox donne exit 127 et sandboxError null :
 * c'est un résultat ordinaire (le code élève peut lui aussi sortir en 127).
 * L'absence d'un outil de la recette est détectée par une sonde dédiée
 * (`verifierOutils`), pas ici.
 */
export async function runSandboxed({
  workdir,
  argv,
  stdin = '',
  cpuSeconds = 5,
  wallMs = 10000,
  memoryMax = '256M',
  tasksMax = 64,
  fsizeBytes = 10485760,
  outputLimit = 65536,
  readOnlyWorkdir = false,
}) {
  if (typeof workdir !== 'string' || !path.isAbsolute(workdir)) {
    throw new Error('Sandbox : le répertoire de travail doit être un chemin absolu')
  }
  if (!Array.isArray(argv) || argv.length === 0 || !argv.every((a) => typeof a === 'string')) {
    throw new Error('Sandbox : la commande à exécuter est vide ou invalide')
  }

  const [cmd, ...args] = construireCommande({
    workdir, argv, cpuSeconds, memoryMax, tasksMax, fsizeBytes, readOnlyWorkdir,
  })
  const debut = Date.now()

  return new Promise((resolve, reject) => {
    // detached : le processus devient chef d'un groupe, que le minuteur tue en entier.
    const enfant = spawn(cmd, args, {
      detached: true,
      stdio: ['pipe', 'pipe', 'pipe', 'pipe', 'pipe'],
      env: envLanceur(),
    })
    const sortie = collecteur(outputLimit)
    const erreur = collecteur(outputLimit)
    let timedOut = false
    let fini = false
    let demarre = false
    let compteurOom = ''

    const tuerGroupe = () => {
      try {
        process.kill(-enfant.pid, 'SIGKILL')
      } catch {
        // Groupe déjà terminé.
      }
    }

    const minuteur = setTimeout(() => {
      timedOut = true
      tuerGroupe()
    }, wallMs)

    enfant.stdout.on('data', (b) => sortie.ajouter(b))
    enfant.stderr.on('data', (b) => erreur.ajouter(b))
    enfant.stdio[FD_DEMARRAGE].on('data', () => {
      demarre = true
    })
    enfant.stdio[FD_OOM].on('data', (b) => {
      compteurOom += b.toString('utf8')
    })
    // Le programme peut ne pas lire son entrée : EPIPE n'est pas une erreur moteur.
    enfant.stdin.on('error', () => {})
    enfant.stdin.end(stdin)

    enfant.on('error', (err) => {
      if (fini) return
      fini = true
      clearTimeout(minuteur)
      tuerGroupe()
      reject(new Error(`Sandbox : lancement impossible (${err.code ?? err.message})`))
    })

    enfant.on('close', (code, signal) => {
      if (fini) return
      fini = true
      clearTimeout(minuteur)
      let signalFinal = signal ?? null
      if (signalFinal === null && typeof code === 'number' && code > 128 && code < 128 + 65) {
        signalFinal = nomSignal(code - 128)
      }
      const stderr = erreur.texte()
      let sandboxError = null
      if (!demarre) {
        const diagnostic = stderr.trim().slice(0, 500) || (timedOut ? 'délai dépassé avant le démarrage' : 'aucun diagnostic')
        sandboxError = `Sandbox : démarrage impossible (${diagnostic})`
      }
      resolve({
        sandboxError,
        exitCode: code ?? null,
        signal: signalFinal,
        stdout: sortie.texte(),
        stderr,
        timedOut,
        oomKills: /^\d+$/.test(compteurOom) ? Number(compteurOom) : null,
        truncated: sortie.tronque || erreur.tronque,
        durationMs: Date.now() - debut,
      })
    })
  })
}

/**
 * Rend au propriétaire les droits rwx sur chaque répertoire de l'arbre.
 * lstat : un lien symbolique (que le code sandboxé a pu planter vers un
 * fichier de l'hôte) n'est jamais suivi ni modifié.
 */
async function rendreRepertoiresAccessibles(p) {
  const st = await lstat(p)
  if (!st.isDirectory()) return
  await chmod(p, (st.mode & 0o7777) | 0o700)
  for (const nom of await readdir(p)) {
    await rendreRepertoiresAccessibles(path.join(p, nom))
  }
}

/** Supprime l'arbre ; si des droits retirés (chmod 000) bloquent, les rétablit puis réessaie. */
async function supprimerArbre(dir) {
  try {
    await rm(dir, { recursive: true, force: true })
    return
  } catch (err) {
    if (err.code !== 'EACCES' && err.code !== 'EPERM') throw err
  }
  await rendreRepertoiresAccessibles(dir)
  await rm(dir, { recursive: true, force: true })
}

/**
 * Crée un répertoire temporaire neuf, appelle fn(dir), puis le supprime dans
 * tous les cas. Un échec du nettoyage est journalisé mais ne masque jamais le
 * résultat ni l'erreur de fn.
 */
export async function withTempDir(fn) {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'roadmap-run-'))
  try {
    return await fn(dir)
  } finally {
    try {
      await supprimerArbre(dir)
    } catch (err) {
      console.error(`[correcteur] Suppression du répertoire temporaire impossible (${dir}) : ${err.message}`)
    }
  }
}

// Script de l'auto-test : argv[1] = $HOME réel de l'hôte.
const SCRIPT_AUTO_TEST = [
  'import os, socket, sys',
  'try:',
  "    socket.create_connection(('1.1.1.1', 53), 1).close()",
  "    print('reseau=ouvert')",
  'except OSError:',
  "    print('reseau=coupe')",
  "print('home=' + ('present' if os.path.exists(sys.argv[1]) else 'absent'))",
  "print('passwd=' + ('present' if os.path.exists('/etc/passwd') else 'absent'))",
].join('\n')

/**
 * Auto-test réel de l'isolation : lance `echo ok` et un script Python dans la
 * sandbox, puis vérifie réseau coupé, $HOME de l'hôte invisible, /etc/passwd absent.
 */
export async function selfTest() {
  const details = []
  const verifier = (libelle, ok) => {
    details.push(`${libelle} : ${ok ? 'ok' : 'échec'}`)
    return ok
  }
  try {
    return await withTempDir(async (workdir) => {
      const echo = await runSandboxed({ workdir, argv: ['echo', 'ok'] })
      const echoOk = verifier('Exécution de « echo ok »', echo.exitCode === 0 && echo.stdout === 'ok\n')

      const r = await runSandboxed({
        workdir,
        argv: ['python3', '-I', '-c', SCRIPT_AUTO_TEST, os.homedir()],
      })
      const lignes = r.exitCode === 0 ? r.stdout.split('\n') : []
      const reseauOk = verifier('Réseau coupé (TCP vers 1.1.1.1:53 refusé)', lignes.includes('reseau=coupe'))
      const homeOk = verifier(`Répertoire personnel de l'hôte invisible (${os.homedir()})`, lignes.includes('home=absent'))
      const passwdOk = verifier('/etc/passwd absent', lignes.includes('passwd=absent'))
      if (r.exitCode !== 0) {
        details.push(`Script d'auto-test en erreur (code ${r.exitCode}) : ${r.stderr.trim().slice(0, 500)}`)
      }
      return { isolation: echoOk && reseauOk && homeOk && passwdOk, details }
    })
  } catch (err) {
    details.push(`Auto-test impossible : ${err.message}`)
    return { isolation: false, details }
  }
}

/** Vrai si `nom` est un exécutable trouvé dans le PATH. */
async function executableDisponible(nom) {
  for (const dir of (process.env.PATH ?? '/usr/bin:/bin').split(':')) {
    if (!dir) continue
    try {
      await access(path.join(dir, nom), fsConstants.X_OK)
      return true
    } catch {
      // Essayer le dossier suivant.
    }
  }
  return false
}

/** Calculé une seule fois : outils présents et auto-test d'isolation réussi. */
export const HAS_SANDBOX = (async () => {
  for (const outil of ['bwrap', 'systemd-run', 'prlimit']) {
    if (!(await executableDisponible(outil))) return false
  }
  return (await selfTest()).isolation
})().catch(() => false)
