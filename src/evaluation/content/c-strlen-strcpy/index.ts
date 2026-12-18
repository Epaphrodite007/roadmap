import type { VersionContent } from '@/engine/types'
import { C_CFLAGS, C_RUBRIC, SEUIL, STYLE_TESTS, execTest } from '../helpers'
import type { AssessmentBundle } from '../types'
import harness from './support/harness.c?raw'

const LONGUE = 'a'.repeat(4000)
const LONGUE_DOUBLE = 'ab'.repeat(2000)

const version: VersionContent = {
  subject: `Réimplémente deux fonctions de la bibliothèque C : my_strlen et my_strcpy. Seuil de réussite : ${SEUIL} sur 100, sans test critique en échec.`,
  objectives: [
    'Parcourir une chaîne jusqu’au caractère nul de fin',
    'Copier une chaîne sans oublier le caractère nul',
    'Traiter les cas limites : chaîne vide, pointeur NULL',
    'Respecter une norme de style partielle',
  ],
  instructions: `Écris deux fichiers C, un par fonction. Tu ne fournis pas de main : le harness de l’épreuve (harness.c) en contient un et appelle tes fonctions.

Fichier my_strlen.c :
    int my_strlen(char const *str);
Renvoie le nombre de caractères de str, sans compter le caractère nul final. Si str vaut NULL, renvoie -1.

Fichier my_strcpy.c :
    char *my_strcpy(char *dest, char const *src);
Copie src, caractère nul final compris, dans dest, puis renvoie dest. Si dest ou src vaut NULL, ne copie rien et renvoie NULL. On suppose que dest est assez grand et que les deux zones ne se chevauchent pas.

Compilation : gcc -std=c11 -Wall -Wextra -Werror. Un warning fait échouer la compilation.
Norme partielle (contrôlée automatiquement) : lignes de 80 colonnes au plus, fonctions de 20 lignes au plus, 4 paramètres au plus, 5 fonctions au plus par fichier .c, pas d’espace en fin de ligne. Écris l’accolade ouvrante d’une fonction seule sur sa ligne.`,
  allowedResources: ['Le manuel (man 3 strlen, man 3 strcpy) pour comprendre le comportement attendu', 'Tes notes de cours'],
  forbiddenResources: ['Appeler strlen, strcpy, strncpy ou memcpy (à respecter : non vérifié automatiquement)', 'Écrire un main dans tes fichiers'],
  expectedFiles: ['my_strlen.c', 'my_strcpy.c'],
  estimatedMinutes: 30,
  maxMinutes: null,
  rubric: C_RUBRIC,
  threshold: SEUIL,
  tests: [
    execTest({ id: 'len-bonjour', label: 'my_strlen("bonjour")', description: 'Renvoie 7 pour « bonjour ».', categoryId: 'fonc', weight: 2, critical: true, public: true, argv: ['len', 'bonjour'], expectStdout: '7\n' }),
    execTest({ id: 'cpy-bonjour', label: 'my_strcpy("bonjour")', description: 'Copie « bonjour » avec son caractère nul et renvoie dest.', categoryId: 'fonc', weight: 2, critical: true, public: true, argv: ['cpy', 'bonjour'], expectStdout: 'bonjour|1\n' }),
    execTest({ id: 'len-phrase', label: 'my_strlen avec espaces et ponctuation', description: 'Les espaces comptent comme des caractères.', categoryId: 'fonc', argv: ['len', 'Hello, World!'], expectStdout: '13\n' }),
    execTest({ id: 'len-vide', label: 'my_strlen("")', description: 'Chaîne vide : 0.', categoryId: 'limites', public: true, argv: ['len', ''], expectStdout: '0\n' }),
    execTest({ id: 'cpy-vide', label: 'my_strcpy("")', description: 'Copier la chaîne vide écrit seulement le caractère nul.', categoryId: 'limites', argv: ['cpy', ''], expectStdout: '|1\n' }),
    execTest({ id: 'cpy-un-caractere', label: 'my_strcpy d’un seul caractère', description: 'Un caractère puis le nul.', categoryId: 'limites', argv: ['cpy', 'z'], expectStdout: 'z|1\n' }),
    execTest({ id: 'len-null', label: 'my_strlen(NULL)', description: 'Pointeur NULL : renvoie -1, sans planter.', categoryId: 'erreurs', public: true, argv: ['len-null'], expectStdout: '-1\n' }),
    execTest({ id: 'cpy-null', label: 'my_strcpy avec NULL', description: 'dest NULL ou src NULL : renvoie NULL, sans planter.', categoryId: 'erreurs', argv: ['cpy-null'], expectStdout: 'null null\n' }),
    execTest({ id: 'len-longue', label: 'my_strlen d’une longue chaîne', description: 'Chaîne de 4000 caractères, sous valgrind.', categoryId: 'robustesse', argv: ['len', LONGUE], expectStdout: '4000\n', memcheck: true }),
    execTest({ id: 'cpy-longue', label: 'my_strcpy d’une longue chaîne', description: 'Chaîne de 4000 caractères, sous valgrind.', categoryId: 'robustesse', argv: ['cpy', LONGUE_DOUBLE], expectStdout: `${LONGUE_DOUBLE}|1\n`, memcheck: true }),
    ...STYLE_TESTS,
  ],
  recipe: { kind: 'c', cflags: C_CFLAGS, support: [{ name: 'harness.c', content: harness }], style: true },
}

export const bundle: AssessmentBundle = {
  assessment: {
    slug: 'c-strlen-strcpy', competencySlug: 'c-chaines', kind: 'c', title: 'my_strlen et my_strcpy',
    maxAttempts: null, prerequisiteSlugs: [], transfer: false, sortOrder: 0,
  },
  versions: [version],
}
