// Norme C partielle : analyse purement statique du texte, aucune exécution.
import type { SubmittedFile } from './types'

export interface StyleRuleResult { rule: string; label: string; violations: string[] }

const MAX_COLS = 80
const MAX_BODY_LINES = 20
const MAX_PARAMS = 4
const MAX_FUNCTIONS = 5

interface FnInfo { name: string; line: number; params: number; bodyLines: number }

function paramCount(signature: string): number {
  const open = signature.indexOf('(')
  const close = signature.lastIndexOf(')')
  if (open < 0 || close < open) return 0
  const inner = signature.slice(open + 1, close).trim()
  if (inner === '' || inner === 'void') return 0
  let depth = 0
  let count = 1
  for (const ch of inner) {
    if (ch === '(') depth++
    else if (ch === ')') depth--
    else if (ch === ',' && depth === 0) count++
  }
  return count
}

// Heuristique : signature en colonne 0 terminée par `)`, puis `{` en colonne 0.
function findFunctions(lines: string[]): FnInfo[] {
  const fns: FnInfo[] = []
  for (let i = 0; i + 1 < lines.length; i++) {
    const sig = lines[i]
    if (!/^[A-Za-z_]/.test(sig) || !/\)\s*$/.test(sig) || lines[i + 1] !== '{') continue
    const nameMatch = /([A-Za-z_]\w*)\s*\(/.exec(sig)
    let end = i + 2
    while (end < lines.length && lines[end] !== '}') end++
    fns.push({
      name: nameMatch ? nameMatch[1] : '?',
      line: i + 1,
      params: paramCount(sig),
      bodyLines: end - (i + 2),
    })
    i = end
  }
  return fns
}

const isC = (name: string) => /\.[ch]$/.test(name)

export function checkCStyle(files: SubmittedFile[]): StyleRuleResult[] {
  const f3: string[] = []
  const f4: string[] = []
  const f5: string[] = []
  const o3: string[] = []
  const l3: string[] = []

  for (const file of files) {
    if (!isC(file.name)) continue
    const lines = file.content.split('\n').map((l) => l.replace(/\r$/, ''))
    // Un \n final produit une dernière ligne vide fictive : sans effet sur les règles.
    lines.forEach((line, idx) => {
      const n = idx + 1
      if (line.length > MAX_COLS) f3.push(`${file.name}:${n} : ligne de ${line.length} colonnes`)
      if (/[ \t]+$/.test(line)) l3.push(`${file.name}:${n} : espace en fin de ligne`)
    })
    const fns = findFunctions(lines)
    for (const fn of fns) {
      if (fn.bodyLines > MAX_BODY_LINES) {
        f4.push(`${file.name}:${fn.line} : fonction ${fn.name} de ${fn.bodyLines} lignes`)
      }
      if (fn.params > MAX_PARAMS) {
        f5.push(`${file.name}:${fn.line} : fonction ${fn.name} avec ${fn.params} paramètres`)
      }
    }
    if (file.name.endsWith('.c') && fns.length > MAX_FUNCTIONS) {
      o3.push(`${file.name} : ${fns.length} fonctions`)
    }
  }

  return [
    { rule: 'C-F3', label: 'Lignes de 80 colonnes au plus (norme partielle)', violations: f3 },
    { rule: 'C-F4', label: 'Fonctions de 20 lignes au plus (norme partielle)', violations: f4 },
    { rule: 'C-F5', label: 'Fonctions de 4 paramètres au plus (norme partielle)', violations: f5 },
    { rule: 'C-O3', label: 'Au plus 5 fonctions par fichier .c (norme partielle)', violations: o3 },
    { rule: 'C-L3', label: 'Pas d’espace en fin de ligne (norme partielle)', violations: l3 },
  ]
}
