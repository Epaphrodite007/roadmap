import type { VersionContent } from '@/engine/types'
import { C_CFLAGS, C_RUBRIC, SEUIL, STYLE_TESTS, execTest } from '../helpers'
import type { AssessmentBundle } from '../types'
import harness from './support/harness.c?raw'

const version: VersionContent = {
  subject: `Exercice de transfert : applique ce que tu sais de l’allocation (malloc, free, valgrind) à un problème nouveau, découper une chaîne en un tableau de chaînes alloué. Les tests mémoire (valgrind) sont critiques. Seuil de réussite : ${SEUIL} sur 100.`,
  objectives: [
    'Allouer un tableau de pointeurs et chacune de ses chaînes',
    'Terminer le tableau par NULL',
    'Découper selon un séparateur en ignorant les champs vides',
    'Libérer proprement en cas d’échec d’allocation partielle',
  ],
  instructions: `Écris un fichier my_split.c, sans main : le harness (harness.c) appelle ta fonction, affiche le résultat puis libère chaque chaîne et le tableau avec free.

Fichier my_split.c :
    char **my_split(char const *str, char sep);
Découpe str à chaque caractère sep et renvoie un tableau alloué de chaînes allouées, terminé par un pointeur NULL.
- Les champs vides sont ignorés : « a,,b » avec sep ',' donne {"a", "b", NULL} ; un séparateur au début ou à la fin ne crée aucun champ.
- Une chaîne vide, ou composée seulement de séparateurs, donne un tableau qui ne contient que NULL (le tableau lui-même est bien alloué).
- Si str vaut NULL, renvoie NULL.
- Si une allocation échoue, libère tout ce qui a déjà été alloué et renvoie NULL.
- sep n’est jamais le caractère nul.
Chaque chaîne et le tableau doivent pouvoir être libérés par un simple free, dans cet ordre : chaque chaîne, puis le tableau.

Compilation : gcc -std=c11 -Wall -Wextra -Werror. Les tests marqués « mémoire » rejouent ton programme sous valgrind : fuite ou erreur mémoire éliminatoire.
Norme partielle : lignes de 80 colonnes au plus, fonctions de 20 lignes au plus, 4 paramètres au plus, 5 fonctions au plus par fichier .c, pas d’espace en fin de ligne.`,
  allowedResources: ['man malloc, man free', 'Tes notes de cours', 'Tes propres solutions des épreuves my_strdup et liste chaînée'],
  forbiddenResources: ['Appeler strtok, strsep ou strdup (à respecter : non vérifié automatiquement)', 'Écrire un main dans ton fichier'],
  expectedFiles: ['my_split.c'],
  estimatedMinutes: 60,
  maxMinutes: null,
  rubric: C_RUBRIC,
  threshold: SEUIL,
  tests: [
    execTest({ id: 'split-virgule', label: 'Découpage « a,b,c »', description: 'Trois champs séparés par une virgule.', categoryId: 'fonc', weight: 2, critical: true, public: true, argv: ['a,b,c', ','], expectStdout: '3\n[a]\n[b]\n[c]\n' }),
    execTest({ id: 'split-espace', label: 'Découpage par espace', description: 'Trois mots séparés par un espace.', categoryId: 'fonc', public: true, argv: ['le chat noir', ' '], expectStdout: '3\n[le]\n[chat]\n[noir]\n' }),
    execTest({ id: 'split-mots-longs', label: 'Découpage de mots plus longs', description: 'Séparateur deux-points.', categoryId: 'fonc', argv: ['roadmap:2027:python', ':'], expectStdout: '3\n[roadmap]\n[2027]\n[python]\n' }),
    execTest({ id: 'split-vide', label: 'Chaîne vide', description: 'Tableau ne contenant que NULL.', categoryId: 'limites', public: true, argv: ['', ','], expectStdout: '0\n' }),
    execTest({ id: 'split-seulement-separateurs', label: 'Que des séparateurs', description: '« ,,, » ne donne aucun champ.', categoryId: 'limites', argv: [',,,', ','], expectStdout: '0\n' }),
    execTest({ id: 'split-consecutifs', label: 'Séparateurs consécutifs', description: 'Les champs vides sont ignorés.', categoryId: 'limites', argv: ['a,,b', ','], expectStdout: '2\n[a]\n[b]\n' }),
    execTest({ id: 'split-bords', label: 'Séparateurs aux extrémités', description: 'Aucun champ vide au début ni à la fin.', categoryId: 'limites', argv: [',a,b,', ','], expectStdout: '2\n[a]\n[b]\n' }),
    execTest({ id: 'split-sans-separateur', label: 'Aucun séparateur présent', description: 'Un seul champ : la chaîne entière.', categoryId: 'limites', argv: ['abc', ','], expectStdout: '1\n[abc]\n' }),
    execTest({ id: 'split-null', label: 'my_split(NULL)', description: 'Pointeur NULL : renvoie NULL, sans planter.', categoryId: 'erreurs', argv: ['--null'], expectStdout: 'null\n' }),
    execTest({ id: 'mem-simple', label: 'Mémoire : « a,b,c »', description: 'Aucune fuite sous valgrind. Éliminatoire.', categoryId: 'robustesse', critical: true, argv: ['a,b,c', ','], expectStdout: '3\n[a]\n[b]\n[c]\n', memcheck: true }),
    execTest({ id: 'mem-vide', label: 'Mémoire : chaîne vide', description: 'Le tableau vide est alloué puis libéré. Éliminatoire.', categoryId: 'robustesse', critical: true, argv: ['', ','], expectStdout: '0\n', memcheck: true }),
    execTest({ id: 'mem-consecutifs', label: 'Mémoire : champs vides ignorés', description: 'Aucune fuite quand des champs sont sautés. Éliminatoire.', categoryId: 'robustesse', critical: true, argv: ['x,,y,,,z', ','], expectStdout: '3\n[x]\n[y]\n[z]\n', memcheck: true }),
    ...STYLE_TESTS,
  ],
  recipe: { kind: 'c', cflags: C_CFLAGS, support: [{ name: 'harness.c', content: harness }], style: true },
}

export const bundle: AssessmentBundle = {
  assessment: {
    slug: 'c-transfert-split', competencySlug: 'c-memoire', kind: 'c', title: 'Transfert : my_split',
    maxAttempts: null, prerequisiteSlugs: [], transfer: true, sortOrder: 3,
  },
  versions: [version],
}
