import type { VersionContent } from '@/engine/types'
import { C_CFLAGS, C_RUBRIC, SEUIL, STYLE_TESTS, execTest } from '../helpers'
import type { AssessmentBundle } from '../types'
import harness from './support/harness.c?raw'

const LONGUE = 'z'.repeat(3000)
const REPETEE = 'abc'.repeat(500)

const version: VersionContent = {
  subject: `Écris my_strdup : une copie d’une chaîne allouée sur le tas, que l’appelant libère. Les tests mémoire (valgrind) sont critiques : une fuite ou une écriture hors du bloc fait échouer l’épreuve quelle que soit la note. Seuil de réussite : ${SEUIL} sur 100.`,
  objectives: [
    'Allouer exactement la place nécessaire, caractère nul compris',
    'Copier une chaîne dans un bloc alloué',
    'Gérer l’échec d’allocation et le pointeur NULL',
    'Ne produire ni fuite ni écriture hors du bloc',
  ],
  instructions: `Écris un fichier my_strdup.c, sans main : le harness (harness.c) appelle ta fonction puis libère la copie avec free.

Fichier my_strdup.c :
    char *my_strdup(char const *src);
Alloue avec malloc un bloc juste assez grand pour src, caractère nul compris, y copie src et renvoie le bloc. La copie est indépendante de src. Si src vaut NULL, ou si malloc échoue, renvoie NULL.

Tu peux utiliser malloc (<stdlib.h>). N’appelle pas strdup. Tu es libre d’écrire tes propres fonctions auxiliaires (static).

Compilation : gcc -std=c11 -Wall -Wextra -Werror. Les tests marqués « mémoire » rejouent ton programme sous valgrind : toute fuite ou erreur mémoire est éliminatoire.
Norme partielle : lignes de 80 colonnes au plus, fonctions de 20 lignes au plus, 4 paramètres au plus, 5 fonctions au plus par fichier .c, pas d’espace en fin de ligne.`,
  allowedResources: ['man malloc, man 3 strdup (pour comprendre le comportement attendu)', 'Tes notes de cours'],
  forbiddenResources: ['Appeler strdup (à respecter : non vérifié automatiquement)', 'Écrire un main dans ton fichier'],
  expectedFiles: ['my_strdup.c'],
  estimatedMinutes: 30,
  maxMinutes: null,
  rubric: C_RUBRIC,
  threshold: SEUIL,
  tests: [
    execTest({ id: 'dup-roadmap', label: 'my_strdup("Roadmap")', description: 'La copie contient « Roadmap », mesure 7 caractères et n’est pas le même pointeur.', categoryId: 'fonc', weight: 2, critical: true, public: true, argv: ['dup', 'Roadmap'], expectStdout: 'Roadmap|7|1\n' }),
    execTest({ id: 'dup-phrase', label: 'my_strdup d’une phrase', description: 'Espaces et chiffres sont copiés.', categoryId: 'fonc', argv: ['dup', 'hello world 2027'], expectStdout: 'hello world 2027|16|1\n' }),
    execTest({ id: 'dup-independante', label: 'La copie est indépendante', description: 'Modifier la copie ne modifie pas l’original.', categoryId: 'fonc', public: true, argv: ['indep', 'abc'], expectStdout: 'abc|#bc\n' }),
    execTest({ id: 'dup-vide', label: 'my_strdup("")', description: 'La chaîne vide donne une copie vide (non NULL).', categoryId: 'limites', public: true, argv: ['dup', ''], expectStdout: '|0|1\n' }),
    execTest({ id: 'dup-un-caractere', label: 'my_strdup d’un caractère', description: 'Un caractère puis le nul.', categoryId: 'limites', argv: ['dup', 'x'], expectStdout: 'x|1|1\n' }),
    execTest({ id: 'dup-longue', label: 'my_strdup d’une longue chaîne', description: 'Chaîne de 3000 caractères.', categoryId: 'limites', argv: ['dup', LONGUE], expectStdout: `${LONGUE}|3000|1\n` }),
    execTest({ id: 'dup-null', label: 'my_strdup(NULL)', description: 'Pointeur NULL : renvoie NULL, sans planter.', categoryId: 'erreurs', argv: ['null'], expectStdout: 'null\n' }),
    execTest({ id: 'mem-roadmap', label: 'Mémoire : « Roadmap »', description: 'Aucune fuite ni erreur sous valgrind. Éliminatoire.', categoryId: 'robustesse', critical: true, argv: ['dup', 'Roadmap'], expectStdout: 'Roadmap|7|1\n', memcheck: true }),
    execTest({ id: 'mem-vide', label: 'Mémoire : chaîne vide', description: 'Le bloc d’un seul octet est valide et libéré. Éliminatoire.', categoryId: 'robustesse', critical: true, argv: ['dup', ''], expectStdout: '|0|1\n', memcheck: true }),
    execTest({ id: 'mem-repetee', label: 'Mémoire : 1500 caractères', description: 'Aucune écriture hors du bloc. Éliminatoire.', categoryId: 'robustesse', critical: true, argv: ['dup', REPETEE], expectStdout: `${REPETEE}|1500|1\n`, memcheck: true }),
    ...STYLE_TESTS,
  ],
  recipe: { kind: 'c', cflags: C_CFLAGS, support: [{ name: 'harness.c', content: harness }], style: true },
}

export const bundle: AssessmentBundle = {
  assessment: {
    slug: 'c-strdup', competencySlug: 'c-memoire', kind: 'c', title: 'my_strdup et libération',
    maxAttempts: null, prerequisiteSlugs: [], transfer: false, sortOrder: 1,
  },
  versions: [version],
}
