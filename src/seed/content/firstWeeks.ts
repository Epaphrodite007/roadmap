/*
 * Premières tâches [P] (docs/contenu-initial.md §7). La semaine 0 est celle
 * de la première ouverture ; `dayOffset` part du lundi. Ouvert le 15/12/2026,
 * on retrouve exactement les échéances du contenu.
 */
import type { SeedTask, SeedWeeklyObjective } from './types'

export const FIRST_WEEK_TASKS: SeedTask[] = [
  // Semaine du 14/12 : charge supposée normale (environ 8 h perso).
  {
    key: 'task:w0:0',
    title: 'Évaluer ton niveau en A, B, E, F et G : faire sans aide le premier exercice du premier module de chaque compétence, puis noter le résultat dans la note d\'évaluation',
    description: 'Lien : A, B, E, F, G.',
    links: { skill: 'A' },
    minutes: 90, week: 0, dayOffset: 3, category: 'APPRENTISSAGE', kind: 'libre',
  },
  {
    key: 'task:w0:1',
    title: 'Configurer l\'environnement : dépôt Git « exercices », .gitignore, clé SSH sur GitHub',
    description: 'Lien : F1, E5.',
    links: { skill: 'F', module: 'F1' },
    minutes: 60, week: 0, dayOffset: 2, category: 'APPRENTISSAGE', kind: 'libre',
  },
  {
    key: 'task:w0:2',
    title: 'Exercices C A1 : my_strlen, my_putnbr, my_getnbr, avec Makefile et Coding Style',
    links: { skill: 'A', module: 'A1' },
    minutes: 120, week: 0, dayOffset: 4, category: 'APPRENTISSAGE', kind: 'exercice',
  },
  {
    key: 'task:w0:3',
    title: 'Python B1 : lire les chapitres 3 et 4 du tutoriel, puis FizzBuzz et palindromes',
    links: { skill: 'B', module: 'B1' },
    minutes: 90, week: 0, dayOffset: 5, category: 'APPRENTISSAGE', kind: 'exercice',
  },
  {
    key: 'task:w0:4',
    title: 'Linux E1 : 30 commandes essentielles, puis Bandit niveaux 0 à 5',
    links: { skill: 'E', module: 'E1' },
    minutes: 60, week: 0, dayOffset: 6, category: 'APPRENTISSAGE', kind: 'exercice',
  },
  {
    key: 'task:w0:5',
    title: 'Vérifier l\'état d\'ORGANIZED et remplir sa fiche',
    links: { project: 'organized' },
    minutes: 30, week: 0, dayOffset: 6, category: 'PROJETS', kind: 'projet',
  },
  {
    key: 'task:w0:6',
    title: 'Vérifier l\'état de 104neutrinos et remplir sa fiche',
    links: { project: '104neutrinos' },
    minutes: 30, week: 0, dayOffset: 6, category: 'PROJETS', kind: 'projet',
  },

  // Semaine du 21/12 : semaine de Noël, charge à confirmer.
  {
    key: 'task:w1:0',
    title: 'C A2 : my_swap, my_revstr, my_strcpy',
    links: { skill: 'A', module: 'A2' },
    minutes: 120, week: 1, dayOffset: 1, category: 'APPRENTISSAGE', kind: 'exercice',
  },
  {
    key: 'task:w1:1',
    title: 'Git F1 : committer tous les exercices, avec des messages clairs',
    links: { skill: 'F', module: 'F1' },
    minutes: 30, week: 1, dayOffset: 1, category: 'APPRENTISSAGE', kind: 'exercice',
  },
  {
    key: 'task:w1:2',
    title: 'Python B1 : conversion de bases et « devine le nombre »',
    links: { skill: 'B', module: 'B1' },
    minutes: 90, week: 1, dayOffset: 2, category: 'APPRENTISSAGE', kind: 'exercice',
  },
  {
    key: 'task:w1:3',
    title: 'Réseaux G1 : modèles OSI et TCP/IP, puis 10 exercices de sous-réseaux',
    links: { skill: 'G', module: 'G1' },
    minutes: 120, week: 1, dayOffset: 3, category: 'APPRENTISSAGE', kind: 'exercice',
  },
  {
    key: 'task:w1:4',
    title: 'Linux E2 : permissions et chmod, puis Bandit niveaux 6 à 10',
    links: { skill: 'E', module: 'E2' },
    minutes: 60, week: 1, dayOffset: 5, category: 'APPRENTISSAGE', kind: 'exercice',
  },
  {
    key: 'task:w1:5',
    title: 'Révision J+3 du module A1, avec 2 exercices refaits sans regarder',
    links: { skill: 'A', module: 'A1' },
    minutes: 30, week: 1, dayOffset: 5, category: 'APPRENTISSAGE', kind: 'revision',
  },
  {
    key: 'task:w1:6',
    title: 'Inventorier NOVA : état, technologies, ce qui est démontrable',
    links: { project: 'nova' },
    minutes: 20, week: 1, dayOffset: 6, category: 'PROJETS', kind: 'projet',
  },
  {
    key: 'task:w1:7',
    title: 'Inventorier QuiVote : état, technologies, ce qui est démontrable',
    links: { project: 'quivote' },
    minutes: 20, week: 1, dayOffset: 6, category: 'PROJETS', kind: 'projet',
  },
  {
    key: 'task:w1:8',
    title: 'Inventorier ABYSS : état, technologies, ce qui est démontrable',
    links: { project: 'abyss' },
    minutes: 20, week: 1, dayOffset: 6, category: 'PROJETS', kind: 'projet',
  },
  {
    // Seule tâche sans lien (exemptée par le test d'intégrité).
    key: 'task:w1:9',
    title: 'Bilan hebdomadaire et génération de la semaine suivante',
    links: {},
    minutes: 20, week: 1, dayOffset: 6, category: 'PERSONNEL', kind: 'libre',
  },
]

export const FIRST_WEEK_OBJECTIVES: SeedWeeklyObjective[] = [
  { key: 'objective:w0:0', week: 0, label: 'Connaître mon niveau réel dans 5 compétences.' },
  { key: 'objective:w0:1', week: 0, label: 'Avoir un environnement Git et SSH prêt.' },
  { key: 'objective:w0:2', week: 0, label: 'Terminer le module C A1.', skill: 'A' },
  { key: 'objective:w1:0', week: 1, label: 'Avancer en C A2 et en Python B1.', skill: 'A' },
  { key: 'objective:w1:1', week: 1, label: 'Commencer les réseaux.', skill: 'G' },
  { key: 'objective:w1:2', week: 1, label: 'Inventorier mes projets.' },
]
