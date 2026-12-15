/* Transcrit de docs/contenu-initial.md §3.J. Priorité et objectif [P] : le parcours ne les précise pas. */
import type { SkillSeed } from '../types'

export const J: SkillSeed = {
  code: 'J',
  title: 'Compétences professionnelles complémentaires',
  priority: 'COMPLEMENTAIRE',
  objective: 'Savoir présenter, documenter et défendre son travail devant un recruteur français.',
  origin: 'propose',
  evaluationNote: '',
  resources: [],
  masteryCriteria: [
    { label: 'Lire une documentation technique en anglais sans traduction.', origin: 'propose' },
    { label: 'Présenter un projet en 5 minutes.', origin: 'propose' },
    { label: 'Réussir 3 simulations d\'entretien technique.', origin: 'propose' },
    { label: 'Avoir un CV, un portfolio et un profil LinkedIn validés.', origin: 'propose' },
  ],
  modules: [
    {
      code: 'J1',
      title: 'Anglais technique et documentation',
      phases: [1, 2, 3, 4, 5],
      // 1 h/semaine sur les phases 1 à 5 (continu) : 60 min × 20 semaines.
      minutes: 1200,
      notions: ['Anglais technique', 'Lecture de documentation', 'Recherche de solutions'],
      miniProject: null,
      exercises: [
        { statement: 'Lire une page de documentation officielle par semaine et la résumer en 5 lignes en anglais', difficulty: 1 },
        { statement: 'Tenir un glossaire', difficulty: 1 },
      ],
      criteria: ['Le critère de maîtrise n° 1.'],
      note: '1 h par semaine, en continu sur les phases 1 à 5 (60 min par semaine, 1200 min au total).',
    },
    {
      code: 'J2',
      title: 'Résolution de problèmes et écrit',
      phases: [1, 2, 3, 4, 5],
      minutes: 240,
      notions: ['Résolution de problèmes', 'Rédaction de documentation', 'Communication technique'],
      miniProject: null,
      exercises: [
        { statement: 'Tenir un journal « problème, recherche, solution » pour chaque blocage', difficulty: 1 },
        { statement: 'Documenter un projet', difficulty: 2 },
      ],
      criteria: ['Au moins 10 entrées dans le journal.'],
    },
    {
      code: 'J3',
      title: 'Équipe et présentation',
      phases: [3, 4, 5],
      minutes: 240,
      notions: ['Travail en équipe', 'Présentation de projets'],
      miniProject: null,
      exercises: [
        { statement: 'Une démo de 5 min du projet backend (enregistrée)', difficulty: 2 },
        { statement: 'Faire relire son code par un camarade', difficulty: 1 },
      ],
      criteria: ['Le critère de maîtrise n° 2.'],
    },
    {
      code: 'J4',
      title: 'Entretiens techniques',
      phases: [5],
      minutes: 480,
      notions: ['Préparation aux entretiens techniques'],
      miniProject: null,
      exercises: [
        { statement: 'Une banque de questions (C, Python, SQL, réseaux, sécurité, Git)', difficulty: 2 },
        { statement: 'Des exercices au tableau', difficulty: 2 },
        { statement: 'Des simulations avec l\'assistant IA et avec une vraie personne', difficulty: 3 },
      ],
      criteria: ['Le critère de maîtrise n° 3.'],
    },
  ],
}
