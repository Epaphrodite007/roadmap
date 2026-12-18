import type { VersionContent } from '@/engine/types'
import { C_CFLAGS, C_RUBRIC, SEUIL, STYLE_TESTS, execTest } from '../helpers'
import type { AssessmentBundle } from '../types'
import harness from './support/harness.c?raw'
import liste from './support/liste.h?raw'

const LONGUE = Array.from({ length: 200 }, (_, i) => `+${i}`)
const LONGUE_ATTENDUE = `${Array.from({ length: 200 }, (_, i) => i).join(' ')}\n`

const version: VersionContent = {
  subject: `Écris les trois fonctions de base d’une liste simplement chaînée d’entiers : ajout en fin, suppression d’une valeur, libération. Les tests mémoire (valgrind) sont critiques : un maillon non libéré fait échouer l’épreuve quelle que soit la note. Seuil de réussite : ${SEUIL} sur 100.`,
  objectives: [
    'Allouer et chaîner des maillons',
    'Supprimer un maillon en tête, au milieu ou en queue sans casser la liste',
    'Libérer chaque maillon exactement une fois',
    'Gérer la liste vide et la valeur absente',
  ],
  instructions: `Écris un fichier liste.c, sans main. L’en-tête liste.h et le harness (harness.c) te sont fournis ; inclus-le avec #include "liste.h".

L’en-tête définit :
    typedef struct s_node { int value; struct s_node *next; } t_node;

Fichier liste.c :
    t_node *list_push_back(t_node *head, int value);
Ajoute un maillon de valeur value à la fin de la liste et renvoie la tête de la liste (le nouveau maillon si la liste était vide). Si l’allocation échoue, la liste reste inchangée et head est renvoyée.

    t_node *list_remove(t_node *head, int value);
Supprime et libère le premier maillon dont la valeur est value, puis renvoie la tête de la liste (qui change si on supprime la tête). Si la valeur est absente, ou si la liste est vide (NULL), la liste est renvoyée inchangée.

    void list_free(t_node *head);
Libère tous les maillons. Accepte NULL.

Le harness exécute des opérations données en arguments puis affiche la liste. Les tests marqués « mémoire » rejouent le programme sous valgrind : un maillon perdu est éliminatoire.
Compilation : gcc -std=c11 -Wall -Wextra -Werror.
Norme partielle : lignes de 80 colonnes au plus, fonctions de 20 lignes au plus, 4 paramètres au plus, 5 fonctions au plus par fichier .c, pas d’espace en fin de ligne.`,
  allowedResources: ['man malloc, man free', 'Tes notes de cours sur les listes chaînées'],
  forbiddenResources: ['Modifier liste.h (il est remplacé par la version de l’épreuve)', 'Écrire un main dans liste.c'],
  expectedFiles: ['liste.c'],
  estimatedMinutes: 60,
  maxMinutes: null,
  rubric: C_RUBRIC,
  threshold: SEUIL,
  tests: [
    execTest({ id: 'push-trois', label: 'Ajout de trois valeurs', description: 'Les valeurs apparaissent dans l’ordre d’ajout.', categoryId: 'fonc', weight: 2, critical: true, public: true, argv: ['+1', '+2', '+3'], expectStdout: '1 2 3\n' }),
    execTest({ id: 'remove-milieu', label: 'Suppression au milieu', description: 'Supprime le maillon de valeur 2.', categoryId: 'fonc', public: true, argv: ['+1', '+2', '+3', '-2'], expectStdout: '1 3\n' }),
    execTest({ id: 'remove-tete', label: 'Suppression de la tête', description: 'La tête change.', categoryId: 'fonc', argv: ['+1', '+2', '+3', '-1'], expectStdout: '2 3\n' }),
    execTest({ id: 'remove-queue', label: 'Suppression de la queue', description: 'Le dernier maillon disparaît.', categoryId: 'fonc', argv: ['+1', '+2', '+3', '-3'], expectStdout: '1 2\n' }),
    execTest({ id: 'liste-vide', label: 'Liste vide', description: 'Aucune opération : liste vide, libérable.', categoryId: 'limites', public: true, argv: [], expectStdout: '()\n' }),
    execTest({ id: 'remove-seul', label: 'Supprimer l’unique maillon', description: 'La liste redevient vide.', categoryId: 'limites', argv: ['+5', '-5'], expectStdout: '()\n' }),
    execTest({ id: 'remove-doublons', label: 'Valeurs en double', description: 'Seule la première occurrence est supprimée.', categoryId: 'limites', argv: ['+4', '+4', '+4', '-4'], expectStdout: '4 4\n' }),
    execTest({ id: 'valeurs-negatives', label: 'Valeurs négatives et nulle', description: 'Les valeurs -3, 0 et 7 sont conservées.', categoryId: 'limites', argv: ['+-3', '+0', '+7'], expectStdout: '-3 0 7\n' }),
    execTest({ id: 'remove-absent', label: 'Supprimer une valeur absente', description: 'La liste reste inchangée.', categoryId: 'erreurs', public: true, argv: ['+1', '+2', '-9'], expectStdout: '1 2\n' }),
    execTest({ id: 'remove-liste-vide', label: 'Supprimer dans une liste vide', description: 'Pas de plantage.', categoryId: 'erreurs', argv: ['-1'], expectStdout: '()\n' }),
    execTest({ id: 'mem-ajout-suppression', label: 'Mémoire : ajouts et suppressions', description: 'Aucune fuite sous valgrind. Éliminatoire.', categoryId: 'robustesse', critical: true, argv: ['+1', '+2', '+3', '+4', '-2', '-4'], expectStdout: '1 3\n', memcheck: true }),
    execTest({ id: 'mem-tout-supprimer', label: 'Mémoire : tout supprimer', description: 'La liste vidée à la main ne laisse rien. Éliminatoire.', categoryId: 'robustesse', critical: true, argv: ['+1', '+2', '-1', '-2'], expectStdout: '()\n', memcheck: true }),
    execTest({ id: 'mem-longue', label: 'Mémoire : 200 maillons', description: 'Liste de 200 maillons libérée en fin de programme. Éliminatoire.', categoryId: 'robustesse', critical: true, argv: LONGUE, expectStdout: LONGUE_ATTENDUE, memcheck: true }),
    ...STYLE_TESTS,
  ],
  recipe: {
    kind: 'c',
    cflags: C_CFLAGS,
    support: [{ name: 'harness.c', content: harness }, { name: 'liste.h', content: liste }],
    style: true,
  },
}

export const bundle: AssessmentBundle = {
  assessment: {
    slug: 'c-liste-chainee', competencySlug: 'c-memoire', kind: 'c', title: 'Liste chaînée',
    maxAttempts: null, prerequisiteSlugs: [], transfer: false, sortOrder: 2,
  },
  versions: [version],
}
