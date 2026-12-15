/* Transcrit de docs/contenu-initial.md §3.F. Git est transversal : utilisé dans tous les exercices dès la phase 1. */
import type { SkillSeed } from '../types'

export const F: SkillSeed = {
  code: 'F',
  title: 'Git et GitHub',
  priority: 'ELEVEE',
  objective: 'Être autonome en gestion de versions et présenter des dépôts propres à un recruteur.',
  origin: 'fourni',
  evaluationNote: '',
  resources: [
    { title: 'Pro Git (en français)', url: 'https://git-scm.com/book/fr/v2' },
    { title: 'La documentation GitHub', url: 'https://docs.github.com/fr' },
  ],
  masteryCriteria: [
    { label: 'Résoudre seul un conflit de fusion.', origin: 'propose' },
    { label: 'Travailler par branches et ouvrir une pull request avec une description.', origin: 'propose' },
    { label: 'Tenir un historique lisible (messages clairs, commits atomiques).', origin: 'propose' },
    { label: 'Rédiger un README professionnel (but, installation, utilisation, captures).', origin: 'propose' },
    { label: 'Avoir 3 dépôts présentables.', origin: 'propose' },
  ],
  modules: [
    {
      code: 'F1',
      title: 'Bases',
      phases: [1],
      minutes: 240,
      notions: ['Initialisation', 'add, commit, push, pull', '.gitignore', 'Historique'],
      miniProject: null,
      exercises: [
        { statement: 'Versionner tous les exercices C et Python dans un dépôt « exercices », avec un .gitignore adapté (binaires, __pycache__, .venv)', difficulty: 1 },
      ],
      criteria: ['2 semaines de commits réguliers.'],
    },
    {
      code: 'F2',
      title: 'Branches et conflits',
      phases: [1],
      minutes: 300,
      notions: ['Branches', 'Merge', 'Résolution de conflits', 'Dépôts distants'],
      miniProject: null,
      exercises: [
        { statement: 'Provoquer puis résoudre 3 conflits', difficulty: 2 },
        { statement: 'Comparer merge et rebase sur un dépôt de test', difficulty: 2 },
      ],
      criteria: ['Le critère de maîtrise n° 1.'],
    },
    {
      code: 'F3',
      title: 'Collaboration',
      phases: [1, 2],
      minutes: 240,
      notions: ['Pull requests', 'Collaboration', 'Gestion des versions (tags)'],
      miniProject: null,
      exercises: [
        { statement: 'Un workflow avec branches et PR sur ses propres projets', difficulty: 2 },
        { statement: 'Une issue et une PR qui la ferme', difficulty: 1 },
        { statement: 'Des versions taguées', difficulty: 1 },
      ],
      criteria: ['Le critère de maîtrise n° 2.'],
    },
    {
      code: 'F4',
      title: 'Présentation',
      phases: [5],
      minutes: 240,
      notions: ['README professionnels', 'Organisation de projets', 'Bonnes pratiques'],
      miniProject: null,
      exercises: [
        { statement: 'Réécrire les README des 3 projets portfolio et nettoyer les dépôts', difficulty: 2 },
      ],
      criteria: ['Les critères de maîtrise n° 4 et n° 5.'],
    },
  ],
}
