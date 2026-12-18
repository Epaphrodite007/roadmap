// Tests d'intégration réels de l'isolation : chaque test lance un vrai programme
// dans bubblewrap, sous un scope systemd utilisateur limité.
import { execFile } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import { describe, expect, it } from 'vitest'
import { HAS_SANDBOX, runSandboxed, selfTest, withTempDir } from './sandbox.mjs'

const execFileP = promisify(execFile)

const sandboxOk = await HAS_SANDBOX
if (!sandboxOk) {
  const avertissement = "[correcteur] bubblewrap indisponible : tests d'isolation IGNORÉS"
  console.warn(avertissement)
  // Vitest n'affiche pas les console.* d'un fichier dont tous les tests sont ignorés :
  // écriture directe sur stderr pour qu'un saut ne soit jamais silencieux.
  process.stderr.write(`${avertissement}\n`)
}

/** Processus dont la ligne de commande contient `motif` (pgrep -f), hors pgrep lui-même. */
async function processusRestants(motif) {
  try {
    const { stdout } = await execFileP('pgrep', ['-f', motif])
    return stdout.trim().split('\n').filter(Boolean)
  } catch (err) {
    if (err.code === 1) return [] // pgrep : aucun processus trouvé
    throw err
  }
}

describe.skipIf(!sandboxOk)('sandbox (bubblewrap + systemd-run + prlimit)', () => {
  it('selfTest isolation true', async () => {
    const r = await selfTest()
    expect(r.details.length).toBeGreaterThanOrEqual(4)
    expect(r.details.every((d) => d.endsWith(': ok')), r.details.join('\n')).toBe(true)
    expect(r.isolation).toBe(true)
  })

  it('réseau coupé', async () => {
    await withTempDir(async (workdir) => {
      const r = await runSandboxed({
        workdir,
        argv: ['python3', '-I', '-c', "import socket\nsocket.create_connection(('1.1.1.1', 53), 1)\nprint('connecte')"],
      })
      expect(r.sandboxError).toBeNull()
      expect(r.exitCode).not.toBe(0)
      expect(r.stdout).not.toContain('connecte')
      expect(r.stderr).toMatch(/Error/)
    })
  })

  it('HOME hôte illisible', async () => {
    const bashrc = path.join(os.homedir(), '.bashrc')
    await withTempDir(async (workdir) => {
      const r = await runSandboxed({
        workdir,
        argv: ['python3', '-I', '-c', 'import sys\nprint(open(sys.argv[1]).read())', bashrc],
      })
      expect(r.exitCode).not.toBe(0)
      expect(r.stderr).toContain('FileNotFoundError')
    })
  })

  it('jeton illisible', async () => {
    const jeton = path.join(os.homedir(), '.config', 'roadmap-correcteur', 'token')
    // Un secret qui existe réellement sur l'hôte, hors du répertoire de travail :
    // le jeton n'existe peut-être pas encore sur cette machine.
    const dirSecret = mkdtempSync(path.join(os.tmpdir(), 'secret-hote-'))
    const secret = path.join(dirSecret, 'token')
    writeFileSync(secret, 'secret-hote', { mode: 0o600 })
    try {
      expect(readFileSync(secret, 'utf8')).toBe('secret-hote')
      await withTempDir(async (workdir) => {
        const script = [
          'import sys',
          'for p in sys.argv[1:]:',
          '    try:',
          '        open(p).read()',
          "        print('LU', p)",
          '    except OSError as e:',
          "        print('REFUSE', p, type(e).__name__)",
        ].join('\n')
        const r = await runSandboxed({ workdir, argv: ['python3', '-I', '-c', script, jeton, secret] })
        expect(r.exitCode).toBe(0)
        expect(r.stdout).not.toContain('LU')
        expect(r.stdout).toContain(`REFUSE ${jeton}`)
        expect(r.stdout).toContain(`REFUSE ${secret}`)
      })
    } finally {
      rmSync(dirSecret, { recursive: true, force: true })
    }
  })

  it('écriture hors /work impossible', async () => {
    await withTempDir(async (workdir) => {
      const dehors = await runSandboxed({ workdir, argv: ['sh', '-c', 'echo x > /usr/x'] })
      expect(dehors.exitCode).not.toBe(0)
      expect(existsSync('/usr/x')).toBe(false)

      const dedans = await runSandboxed({ workdir, argv: ['sh', '-c', 'echo bonjour > /work/ok'] })
      expect(dedans.exitCode).toBe(0)
      expect(readFileSync(path.join(workdir, 'ok'), 'utf8')).toBe('bonjour\n')
    })
  })

  it('environnement vidé', async () => {
    await withTempDir(async (workdir) => {
      const r = await runSandboxed({ workdir, argv: ['env'] })
      expect(r.sandboxError).toBeNull()
      expect(r.exitCode).toBe(0)
      const noms = r.stdout.trim().split('\n').map((l) => l.split('=')[0]).sort()
      expect(noms).toEqual(['HOME', 'LANG', 'PATH', 'PWD'])
      expect(r.stdout).toContain('PATH=/usr/bin:/bin\n')
      expect(r.stdout).toContain('HOME=/work\n')
      expect(r.stdout).toContain('LANG=C.UTF-8\n')
    })
  })

  it('fork bomb contenue', async () => {
    const wallMs = 3000
    await withTempDir(async (workdir) => {
      // bash : le dash de /bin/sh refuse « : » comme nom de fonction (« Bad function name »).
      // La boucle finale (intégrée, sans fork) garde le shell principal en vie : sinon bwrap
      // termine tout dès que bash rend la main et la bombe ne se développe jamais.
      // $0 = nom du répertoire de travail : les enfants de la bombe sont visibles par pgrep -f.
      const marqueur = path.basename(workdir)
      const debut = Date.now()
      const r = await runSandboxed({
        workdir,
        argv: ['bash', '-c', ':(){ :|:& };:; while :; do :; done', marqueur],
        wallMs,
      })
      expect(Date.now() - debut).toBeLessThan(wallMs + 2000)
      expect(r.durationMs).toBeLessThan(wallMs + 2000)
      expect(r.timedOut).toBe(true)
      // Preuve que la limite TasksMax a réellement mordu.
      expect(r.stderr).toContain('fork: retry: Resource temporarily unavailable')
      expect(await processusRestants(marqueur)).toEqual([])
    })
    // L'hôte reste réactif : un nouveau programme sandboxé et un programme hôte tournent.
    await withTempDir(async (workdir) => {
      const r = await runSandboxed({ workdir, argv: ['echo', 'encore'] })
      expect(r.exitCode).toBe(0)
      expect(r.stdout).toBe('encore\n')
    })
    const { stdout } = await execFileP('echo', ['hote'])
    expect(stdout).toBe('hote\n')
  })

  it('mémoire contenue', async () => {
    await withTempDir(async (workdir) => {
      const r = await runSandboxed({
        workdir,
        argv: ['python3', '-I', '-c', "b = bytearray(512*1024*1024)\nprint('alloue')"],
      })
      expect(r.sandboxError).toBeNull()
      expect(r.exitCode).not.toBe(0)
      expect(r.stdout).not.toContain('alloue')
      // Le noyau a bien tué pour mémoire (compteur oom_kill du scope), pas pour le CPU.
      expect(r.oomKills).toBeGreaterThan(0)
    })
  })

  it('bombe mémoire progressive : oomKills > 0, bien avant la limite CPU', async () => {
    await withTempDir(async (workdir) => {
      const r = await runSandboxed({
        workdir,
        argv: ['python3', '-I', '-c', 'l = []\nwhile True: l.append(bytearray(1 << 20))'],
      })
      expect(r.sandboxError).toBeNull()
      expect(r.oomKills).toBeGreaterThan(0)
      expect(r.timedOut).toBe(false)
      expect(r.durationMs).toBeLessThan(4000)
    })
  })

  it('code qui se tue lui-même par SIGKILL : oomKills = 0', async () => {
    await withTempDir(async (workdir) => {
      const r = await runSandboxed({ workdir, argv: ['python3', '-I', '-c', 'import os; os.kill(os.getpid(), 9)'] })
      expect(r.signal).toBe('SIGKILL')
      expect(r.oomKills).toBe(0)
    })
  })

  it('fichier géant coupé', async () => {
    await withTempDir(async (workdir) => {
      const r = await runSandboxed({ workdir, argv: ['sh', '-c', 'head -c 20M /dev/zero > big'] })
      expect(r.exitCode).not.toBe(0)
      expect(statSync(path.join(workdir, 'big')).size).toBeLessThanOrEqual(10 * 1024 * 1024)
    })
  })

  it('boucle infinie → timedOut', async () => {
    const wallMs = 2000
    await withTempDir(async (workdir) => {
      // $0 = nom du répertoire de travail : le processus bouclant est visible par pgrep -f.
      const marqueur = path.basename(workdir)
      expect(marqueur).toMatch(/^roadmap-run-/)
      const enCours = runSandboxed({ workdir, argv: ['sh', '-c', 'while :; do :; done', marqueur], wallMs })
      await new Promise((ok) => setTimeout(ok, 500))
      // Témoin : pendant l'exécution, pgrep voit bien la chaîne et le programme bouclant.
      expect((await processusRestants(marqueur)).length).toBeGreaterThanOrEqual(2)
      const r = await enCours
      expect(r.sandboxError).toBeNull()
      expect(r.timedOut).toBe(true)
      expect(r.signal).toBe('SIGKILL')
      expect(r.durationMs).toBeLessThan(wallMs + 1500)
      // Marqueur propre à ce test : d'autres fichiers de test peuvent tourner en parallèle.
      expect(await processusRestants(marqueur)).toEqual([])
    })
  })

  it('CPU limité', async () => {
    await withTempDir(async (workdir) => {
      const debut = Date.now()
      const r = await runSandboxed({
        workdir,
        argv: ['python3', '-I', '-c', 'while True: pass'],
        cpuSeconds: 1,
        wallMs: 10000,
      })
      expect(Date.now() - debut).toBeLessThan(3000)
      expect(r.timedOut).toBe(false)
      expect(r.signal).not.toBeNull()
      expect(r.oomKills).toBe(0)
    })
  })

  it('sortie énorme tronquée', async () => {
    await withTempDir(async (workdir) => {
      const r = await runSandboxed({ workdir, argv: ['yes'], wallMs: 2000 })
      expect(r.truncated).toBe(true)
      expect(r.stdout.length).toBeLessThanOrEqual(65536)
      expect(r.stdout.length).toBeGreaterThan(0)
      expect(r.stdout.startsWith('y\ny\n')).toBe(true)
    })
  })

  it('répertoire temporaire supprimé', async () => {
    let vu = ''
    const valeur = await withTempDir(async (dir) => {
      vu = dir
      expect(path.basename(dir)).toMatch(/^roadmap-run-/)
      expect(path.dirname(dir)).toBe(os.tmpdir())
      writeFileSync(path.join(dir, 'f'), 'x')
      return 42
    })
    expect(valeur).toBe(42)
    expect(existsSync(vu)).toBe(false)

    let vu2 = ''
    await expect(
      withTempDir(async (dir) => {
        vu2 = dir
        writeFileSync(path.join(dir, 'f'), 'x')
        throw new Error('boum')
      }),
    ).rejects.toThrow('boum')
    expect(vu2).not.toBe('')
    expect(existsSync(vu2)).toBe(false)
  })

  it('répertoire temporaire supprimé malgré chmod 000, sans suivre les liens', async () => {
    // Cible hôte hors du workdir : un nettoyage qui suivrait le lien la modifierait.
    const dirHote = mkdtempSync(path.join(os.tmpdir(), 'cible-hote-'))
    const cible = path.join(dirHote, 'protege')
    mkdirSync(cible, { mode: 0o500 })
    try {
      let vu = ''
      const valeur = await withTempDir(async (workdir) => {
        vu = workdir
        const r = await runSandboxed({
          workdir,
          argv: ['sh', '-c', `mkdir d && touch d/f && ln -s ${cible} lien && ln -s ${cible} d/lien && chmod 000 d`],
        })
        expect(r.sandboxError).toBeNull()
        expect(r.exitCode).toBe(0)
        return 'valeur de fn'
      })
      expect(valeur).toBe('valeur de fn')
      expect(existsSync(vu)).toBe(false)
      expect(statSync(cible).mode & 0o777).toBe(0o500)
      expect(readdirSync(dirHote)).toEqual(['protege'])
    } finally {
      rmSync(dirHote, { recursive: true, force: true })
    }
  })

  it('échec de démarrage de la sandbox → sandboxError', async () => {
    const absent = path.join(os.tmpdir(), 'roadmap-run-absent-inexistant')
    expect(existsSync(absent)).toBe(false)
    const r = await runSandboxed({ workdir: absent, argv: ['echo', 'ok'] })
    expect(r.sandboxError).toMatch(/^Sandbox : démarrage impossible/)
    expect(r.sandboxError).toContain(absent)
    expect(r.stdout).toBe('')

    await withTempDir(async (workdir) => {
      // Programme absent : la sandbox a démarré, l'exec échoue → résultat ordinaire du programme
      // (sinon du code non fiable pourrait effacer son binaire pour transformer ses échecs en erreurs moteur).
      const introuvable = await runSandboxed({ workdir, argv: ['./commande-introuvable'] })
      expect(introuvable.sandboxError).toBeNull()
      expect(introuvable.exitCode).toBe(127)

      // Un programme qui échoue normalement n'est pas une erreur de sandbox.
      const echec = await runSandboxed({ workdir, argv: ['sh', '-c', 'echo raté >&2; exit 1'] })
      expect(echec.sandboxError).toBeNull()
      expect(echec.exitCode).toBe(1)
      expect(echec.stderr).toBe('raté\n')
    })
  })
})
