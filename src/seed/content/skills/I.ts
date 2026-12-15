/* Transcrit de docs/contenu-initial.md §3.I. Dépendance : E. */
import type { SkillSeed } from '../types'

export const I: SkillSeed = {
  code: 'I',
  title: 'Docker et déploiement',
  priority: 'INTERMEDIAIRE',
  objective: 'Préparer et exécuter une application dans un environnement reproductible.',
  origin: 'fourni',
  evaluationNote: '',
  resources: [
    { title: 'Docker, démarrage', url: 'https://docs.docker.com/get-started/' },
    { title: 'Docker Compose', url: 'https://docs.docker.com/compose/' },
  ],
  masteryCriteria: [
    { label: 'Écrire un Dockerfile optimisé (image légère, utilisateur non-root).', origin: 'propose' },
    { label: 'Lancer l\'API et PostgreSQL avec Docker Compose (volumes, réseau, variables d\'environnement).', origin: 'propose' },
    { label: 'Démarrer le projet backend avec une seule commande sur une machine neuve.', origin: 'propose' },
    { label: 'Expliquer la différence entre un conteneur et une VM.', origin: 'propose' },
  ],
  modules: [
    {
      code: 'I1',
      title: 'Concepts et premiers conteneurs',
      phases: [2],
      minutes: 240,
      notions: ['Virtualisation et conteneurisation', 'Images et conteneurs'],
      miniProject: null,
      exercises: [
        { statement: 'docker run, ps, logs et exec', difficulty: 1 },
        { statement: 'Lancer PostgreSQL dans un conteneur', difficulty: 1 },
      ],
      criteria: ['Le critère de maîtrise n° 4.'],
    },
    {
      code: 'I2',
      title: 'Dockerfile et données',
      phases: [2, 3],
      minutes: 300,
      notions: ['Dockerfile', 'Volumes', 'Variables d\'environnement'],
      miniProject: null,
      exercises: [
        { statement: 'Conteneuriser le client Python B6', difficulty: 2 },
        { statement: 'Conteneuriser l\'API C2', difficulty: 2 },
      ],
      criteria: ['Le critère de maîtrise n° 1.'],
    },
    {
      code: 'I3',
      title: 'Compose et déploiement',
      phases: [3],
      minutes: 360,
      notions: ['Réseaux Docker', 'Compose', 'Conteneuriser une API et PostgreSQL', 'Notions de déploiement'],
      miniProject: null,
      exercises: [
        { statement: 'Un compose.yaml pour l\'API et PostgreSQL', difficulty: 2 },
        { statement: 'Une notion de déploiement sur une VM ou un service gratuit', difficulty: 3 },
      ],
      criteria: ['Les critères de maîtrise n° 2 et n° 3.'],
    },
  ],
}
