// Constructeurs communs aux épreuves : valeurs par défaut des tests, barème et tests de norme C.
import type { ExecTest, RubricCategory, SqlCheck, SqlTest, TheoryAnswer, TheoryTest } from '@/engine/types'

export const C_CFLAGS = ['-std=c11', '-Wall', '-Wextra', '-Werror']

export const C_RUBRIC: RubricCategory[] = [
  { id: 'fonc', label: 'Fonctionnement', points: 40 },
  { id: 'limites', label: 'Cas limites', points: 20 },
  { id: 'erreurs', label: 'Gestion des erreurs', points: 15 },
  { id: 'norme', label: 'Norme', points: 15 },
  { id: 'robustesse', label: 'Robustesse', points: 10 },
]

interface TestOptions {
  id: string
  label: string
  description: string
  categoryId: string
  weight?: number
  critical?: boolean
  public?: boolean
}

/** Test exécuté : arguments, entrée standard, sortie standard attendue. */
export function execTest(
  o: TestOptions & { argv?: string[]; stdin?: string; expectStdout: string | null; expectExit?: number; memcheck?: boolean },
): ExecTest {
  return {
    id: o.id,
    label: o.label,
    description: o.description,
    categoryId: o.categoryId,
    weight: o.weight ?? 1,
    critical: o.critical ?? false,
    public: o.public ?? false,
    argv: o.argv ?? [],
    stdin: o.stdin ?? '',
    expectStdout: o.expectStdout,
    expectExit: o.expectExit ?? 0,
    memcheck: o.memcheck ?? false,
  }
}

/** Test SQL : données du test et résultat attendu de la requête soumise. */
export function sqlTest(o: TestOptions & { setupSql: string; columns: string[]; rows: SqlCheck['rows'] }): SqlTest {
  return {
    id: o.id,
    label: o.label,
    description: o.description,
    categoryId: o.categoryId,
    weight: o.weight ?? 1,
    critical: o.critical ?? false,
    public: o.public ?? false,
    setupSql: o.setupSql,
    check: { columns: o.columns, rows: o.rows, ordered: true, query: null },
  }
}

/** Question de théorie. */
export function theoryTest(o: TestOptions & { prompt: string; answer: TheoryAnswer }): TheoryTest {
  return {
    id: o.id,
    label: o.label,
    description: o.description,
    categoryId: o.categoryId,
    weight: o.weight ?? 1,
    critical: o.critical ?? false,
    public: o.public ?? false,
    prompt: o.prompt,
    answer: o.answer,
  }
}

const style = (rule: string, label: string): ExecTest =>
  execTest({
    id: `style:${rule}`,
    label,
    description: 'Contrôle statique de ton code source (norme partielle), sans exécution.',
    categoryId: 'norme',
    public: true,
    expectStdout: null,
  })

/** Les cinq règles de la norme partielle (voir `src/engine/cstyle.ts`). */
export const STYLE_TESTS: ExecTest[] = [
  style('C-F3', 'Lignes de 80 colonnes au plus'),
  style('C-F4', 'Fonctions de 20 lignes au plus'),
  style('C-F5', 'Fonctions de 4 paramètres au plus'),
  style('C-O3', 'Au plus 5 fonctions par fichier .c'),
  style('C-L3', 'Pas d’espace en fin de ligne'),
]

export const SEUIL = 80
