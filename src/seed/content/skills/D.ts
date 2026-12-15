/* Transcrit de docs/contenu-initial.md §3.D. */
import type { SkillSeed } from '../types'

export const D: SkillSeed = {
  code: 'D',
  title: 'Bases de données et SQL',
  priority: 'ELEVEE',
  objective: 'Concevoir et exploiter une base de données relationnelle dans une application réelle.',
  origin: 'fourni',
  evaluationNote: '',
  resources: [
    { title: 'Le tutoriel PostgreSQL', url: 'https://www.postgresql.org/docs/current/tutorial.html' },
    { title: 'SQLAlchemy', url: 'https://docs.sqlalchemy.org/' },
  ],
  masteryCriteria: [
    { label: 'Comprendre les concepts relationnels.', origin: 'fourni' },
    { label: 'Écrire des requêtes SQL.', origin: 'fourni' },
    { label: 'Réaliser des jointures.', origin: 'fourni' },
    { label: 'Concevoir une base cohérente.', origin: 'fourni' },
    { label: 'Connecter PostgreSQL à une API.', origin: 'fourni' },
    { label: 'Réaliser un petit projet fonctionnel.', origin: 'fourni' },
  ],
  modules: [
    {
      code: 'D1',
      title: 'Modélisation',
      phases: [2],
      minutes: 300,
      notions: ['Modélisation', 'Tables et relations', 'Clés primaires et étrangères', 'Normalisation'],
      miniProject: null,
      exercises: [
        { statement: 'Le schéma d\'une bibliothèque', difficulty: 1 },
        { statement: 'Le schéma du projet backend (diagramme et justification des clés)', difficulty: 2 },
        { statement: 'La normalisation d\'une table mal conçue jusqu\'en 3NF', difficulty: 2 },
      ],
      criteria: ['Un schéma relu et justifié.'],
    },
    {
      code: 'D2',
      title: 'Requêtes',
      phases: [2],
      minutes: 480,
      notions: ['Requêtes', 'SELECT, INSERT, UPDATE et DELETE', 'Jointures', 'Agrégations'],
      miniProject: null,
      exercises: [
        { statement: '30 requêtes progressives sur une base d\'exemple : filtres, tris, jointures (INNER, LEFT), GROUP BY et HAVING, sous-requêtes', difficulty: 2 },
      ],
      criteria: ['25 requêtes sur 30 réussies sans aide.'],
    },
    {
      code: 'D3',
      title: 'PostgreSQL en pratique',
      phases: [2],
      minutes: 360,
      notions: ['PostgreSQL', 'Contraintes', 'Index', 'Transactions'],
      miniProject: null,
      exercises: [
        { statement: 'Installer PostgreSQL sous Ubuntu', difficulty: 1 },
        { statement: 'Créer des rôles', difficulty: 1 },
        { statement: 'Poser des contraintes (NOT NULL, UNIQUE, CHECK, FK)', difficulty: 2 },
        { statement: 'Comparer EXPLAIN avant et après un index', difficulty: 2 },
        { statement: 'Écrire une transaction de virement avec ROLLBACK', difficulty: 2 },
      ],
      criteria: ['Savoir expliquer ACID et l\'utilité d\'un index sur son propre exemple.'],
    },
    {
      code: 'D4',
      title: 'Base et API',
      phases: [2, 3],
      minutes: 360,
      notions: ['Intégration d\'une base dans une API', 'Sécurité des bases'],
      miniProject: null,
      exercises: [
        { statement: 'Connecter l\'API C2 à PostgreSQL (SQLAlchemy ou psycopg)', difficulty: 2 },
        { statement: 'Gérer les migrations', difficulty: 2 },
        { statement: 'Utiliser des requêtes paramétrées et un compte de base aux droits minimaux', difficulty: 2 },
      ],
      criteria: ['Les critères de maîtrise n° 5 et n° 6.'],
      note: 'L\'intégration dans une API dépend des bases du Backend (C).',
    },
  ],
}
