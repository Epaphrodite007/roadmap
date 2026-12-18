// Comparaison des sorties : stdout (C, Python) et lignes de résultat (SQL).

/** Normalise une sortie : \r\n → \n, puis retire UN seul \n final. Rien d'autre. */
export function normalizeOut(s) {
  const t = String(s).replace(/\r\n/g, '\n')
  return t.endsWith('\n') ? t.slice(0, -1) : t
}

/** Vrai si les deux sorties sont égales après normalizeOut. */
export function compareStdout(expected, obtained) {
  return normalizeOut(expected) === normalizeOut(obtained)
}

const cle = (ligne) => JSON.stringify(ligne)
const trier = (lignes) => [...lignes].sort((a, b) => {
  const ka = cle(a)
  const kb = cle(b)
  return ka < kb ? -1 : ka > kb ? 1 : 0
})
const pluriel = (n) => `${n} ligne${n > 1 ? 's' : ''}`

/**
 * Compare le résultat obtenu `got` ({ columns, rows }) à `check`.
 * Colonnes : mêmes noms, même ordre. Lignes : dans l'ordre si check.ordered,
 * sinon triées par JSON.stringify de chaque ligne. Valeurs comparées
 * strictement (15 ≠ '15', 15 ≠ 15.5).
 */
export function compareRows(check, got) {
  const colonnesAttendues = check.columns
  const colonnesObtenues = got.columns
  if (cle(colonnesAttendues) !== cle(colonnesObtenues)) {
    return {
      ok: false,
      detail: `Colonnes obtenues : ${colonnesObtenues.join(', ') || '(aucune)'} ; attendues : ${colonnesAttendues.join(', ')}`,
    }
  }
  if (got.rows.length !== check.rows.length) {
    return {
      ok: false,
      detail: `${pluriel(got.rows.length)} obtenue${got.rows.length > 1 ? 's' : ''} au lieu de ${pluriel(check.rows.length)}`,
    }
  }
  const attendues = check.ordered ? check.rows : trier(check.rows)
  const obtenues = check.ordered ? got.rows : trier(got.rows)
  for (let i = 0; i < attendues.length; i++) {
    if (cle(attendues[i]) !== cle(obtenues[i])) {
      const position = check.ordered ? `Ligne ${i + 1}` : `Ligne ${i + 1} (après tri)`
      return { ok: false, detail: `${position} : obtenu ${cle(obtenues[i])}, attendu ${cle(attendues[i])}` }
    }
  }
  return { ok: true, detail: '' }
}
