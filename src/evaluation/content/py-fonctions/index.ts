import type { VersionContent } from '@/engine/types'
import { SEUIL, execTest } from '../helpers'
import type { AssessmentBundle } from '../types'
import harness from './support/harness.py?raw'

const version: VersionContent = {
  subject: `Écris quatre fonctions Python qui manipulent des listes, des chaînes et des dictionnaires. Seuil de réussite : ${SEUIL} sur 100, sans test critique en échec.`,
  objectives: [
    'Parcourir une liste et accumuler un résultat',
    'Construire un dictionnaire de comptage',
    'Regrouper des éléments dans un dictionnaire de listes',
    'Gérer les entrées vides et les égalités',
  ],
  instructions: `Écris un module fonctions.py avec les quatre fonctions suivantes. Le harness (harness.py) l’importe et appelle chaque fonction ; n’écris pas de code qui s’exécute à l’import (pas de print, pas d’input).

somme_carres(nombres) : renvoie la somme des carrés des entiers de la liste nombres. Liste vide : 0.

compter_mots(texte) : renvoie un dictionnaire {mot: nombre d’occurrences}. Les mots sont séparés par des espaces (un nombre quelconque, y compris au début et à la fin) et la casse est ignorée : les clés sont en minuscules. Texte vide : {}.

grouper_par_longueur(mots) : renvoie un dictionnaire {longueur: liste des mots de cette longueur}, chaque liste suivant l’ordre d’apparition dans mots. Liste vide : {}.

plus_long(mots) : renvoie le mot le plus long de la liste. En cas d’égalité, renvoie le premier. Liste vide : None.

Exemples : somme_carres([1, 2, 3]) vaut 14 ; compter_mots("Le chat et le chien") vaut {"le": 2, "chat": 1, "et": 1, "chien": 1} ; grouper_par_longueur(["a", "bb", "cc", "d"]) vaut {1: ["a", "d"], 2: ["bb", "cc"]}.`,
  allowedResources: ['La documentation Python (docs.python.org/fr)', 'Tes notes de cours'],
  forbiddenResources: ['collections.Counter et collections.defaultdict (à respecter : non vérifié automatiquement)', 'Code qui lit l’entrée standard ou affiche quoi que ce soit à l’import'],
  expectedFiles: ['fonctions.py'],
  estimatedMinutes: 30,
  maxMinutes: null,
  rubric: [
    { id: 'fonc', label: 'Fonctionnement', points: 60 },
    { id: 'limites', label: 'Cas limites', points: 40 },
  ],
  threshold: SEUIL,
  tests: [
    execTest({ id: 'somme-carres', label: 'somme_carres([1, 2, 3])', description: '1 + 4 + 9 = 14.', categoryId: 'fonc', weight: 2, critical: true, public: true, argv: ['somme_carres', '1', '2', '3'], expectStdout: '14\n' }),
    execTest({ id: 'compter-mots', label: 'compter_mots d’une phrase', description: 'Compte les occurrences ; « le » apparaît deux fois.', categoryId: 'fonc', weight: 2, public: true, argv: ['compter_mots', 'le chat et le chien'], expectStdout: '{"chat": 1, "chien": 1, "et": 1, "le": 2}\n' }),
    execTest({ id: 'grouper', label: 'grouper_par_longueur', description: 'Regroupe par longueur en gardant l’ordre.', categoryId: 'fonc', argv: ['grouper', 'a', 'bb', 'cc', 'd'], expectStdout: '{"1": ["a", "d"], "2": ["bb", "cc"]}\n' }),
    execTest({ id: 'plus-long', label: 'plus_long', description: 'Renvoie le mot le plus long.', categoryId: 'fonc', argv: ['plus_long', 'python', 'java', 'c'], expectStdout: 'python\n' }),
    execTest({ id: 'somme-carres-vide', label: 'somme_carres([])', description: 'Liste vide : 0.', categoryId: 'limites', public: true, argv: ['somme_carres'], expectStdout: '0\n' }),
    execTest({ id: 'somme-carres-negatifs', label: 'somme_carres avec un négatif', description: '(-3)² + 4² = 25.', categoryId: 'limites', argv: ['somme_carres', '-3', '4'], expectStdout: '25\n' }),
    execTest({ id: 'compter-vide', label: 'compter_mots("")', description: 'Texte vide : dictionnaire vide.', categoryId: 'limites', argv: ['compter_mots', ''], expectStdout: '{}\n' }),
    execTest({ id: 'compter-casse-espaces', label: 'compter_mots : casse et espaces multiples', description: 'Les clés sont en minuscules, les espaces multiples comptent pour un séparateur.', categoryId: 'limites', argv: ['compter_mots', '  Le   LE le  '], expectStdout: '{"le": 3}\n' }),
    execTest({ id: 'grouper-vide', label: 'grouper_par_longueur([])', description: 'Liste vide : dictionnaire vide.', categoryId: 'limites', argv: ['grouper'], expectStdout: '{}\n' }),
    execTest({ id: 'plus-long-vide', label: 'plus_long([])', description: 'Liste vide : None.', categoryId: 'limites', argv: ['plus_long'], expectStdout: 'None\n' }),
    execTest({ id: 'plus-long-egalite', label: 'plus_long : égalité', description: 'Le premier des plus longs.', categoryId: 'limites', argv: ['plus_long', 'ab', 'cd'], expectStdout: 'ab\n' }),
  ],
  recipe: { kind: 'python', support: [{ name: 'harness.py', content: harness }] },
}

export const bundle: AssessmentBundle = {
  assessment: {
    slug: 'py-fonctions', competencySlug: 'py-bases', kind: 'python', title: 'Fonctions et structures de données',
    maxAttempts: null, prerequisiteSlugs: [], transfer: false, sortOrder: 4,
  },
  versions: [version],
}
