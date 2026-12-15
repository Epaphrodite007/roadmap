/* Transcrit de docs/contenu-initial.md §3.C. Dépendances : B1–B4, D1–D2 et G (HTTP), voir dependencies.ts. */
import type { SkillSeed } from '../types'

export const C: SkillSeed = {
  code: 'C',
  title: 'Backend et développement d\'API',
  priority: 'ELEVEE',
  objective: 'Concevoir et développer une API complète, sécurisée, documentée et testée.',
  origin: 'fourni',
  evaluationNote: '',
  resources: [
    { title: 'Le tutoriel FastAPI', url: 'https://fastapi.tiangolo.com/fr/tutorial/' },
    { title: 'La documentation HTTP de MDN', url: 'https://developer.mozilla.org/fr/docs/Web/HTTP' },
    { title: 'Pydantic', url: 'https://docs.pydantic.dev/' },
    { title: 'OWASP API Security', url: 'https://owasp.org/API-Security/' },
  ],
  masteryCriteria: [
    { label: 'Concevoir et implémenter une API REST (CRUD sur au moins 3 ressources liées).', origin: 'propose' },
    { label: 'Valider toutes les entrées et renvoyer des erreurs cohérentes (codes HTTP, format d\'erreur unique).', origin: 'propose' },
    { label: 'Mettre en place une authentification par jeton et des permissions par rôle.', origin: 'propose' },
    { label: 'Couvrir le code par des tests unitaires et d\'intégration (au moins 70 %).', origin: 'propose' },
    { label: 'Fournir une documentation OpenAPI et un README d\'installation.', origin: 'propose' },
    { label: 'Savoir expliquer l\'architecture choisie à l\'oral (5 min).', origin: 'propose' },
  ],
  modules: [
    {
      code: 'C1',
      title: 'HTTP et REST',
      phases: [1, 2],
      minutes: 240,
      notions: ['HTTP', 'Fonctionnement du Web', 'API REST'],
      miniProject: null,
      exercises: [
        { statement: 'Explorer des requêtes avec curl -v (méthodes, en-têtes, codes)', difficulty: 1 },
        { statement: 'Concevoir sur papier les routes d\'une API « bibliothèque »', difficulty: 2 },
      ],
      criteria: ['Savoir expliquer GET, POST, PUT, PATCH et DELETE, les codes 2xx, 4xx et 5xx, et l\'idempotence.'],
    },
    {
      code: 'C2',
      title: 'FastAPI : les bases',
      phases: [2],
      minutes: 480,
      notions: ['Routes et contrôleurs', 'Validation', 'Gestion des erreurs', 'Documentation d\'API'],
      miniProject: null,
      exercises: [
        { statement: 'Une API de tâches en mémoire (CRUD), avec validation Pydantic, codes d\'erreur et documentation /docs', difficulty: 2 },
      ],
      criteria: ['Tous les cas d\'erreur renvoient le bon code.'],
    },
    {
      code: 'C3',
      title: 'Utilisateurs et sécurité d\'accès',
      phases: [2, 3],
      minutes: 480,
      notions: ['Authentification', 'Autorisations et permissions', 'Gestion des utilisateurs'],
      miniProject: null,
      exercises: [
        { statement: 'Inscription et connexion (mots de passe hachés)', difficulty: 2 },
        { statement: 'Jeton JWT', difficulty: 2 },
        { statement: 'Routes protégées', difficulty: 2 },
        { statement: 'Rôle administrateur', difficulty: 3 },
      ],
      criteria: ['Un utilisateur ne peut ni lire ni modifier les données d\'un autre (vérifié par un test).'],
    },
    {
      code: 'C4',
      title: 'Architecture et tests',
      phases: [3],
      minutes: 480,
      notions: ['Architecture backend', 'Tests unitaires et d\'intégration'],
      miniProject: null,
      exercises: [
        { statement: 'Découper l\'API en couches (routes, services, accès aux données), avec des tests pytest et TestClient', difficulty: 3 },
      ],
      criteria: ['Les critères de maîtrise n° 4 et n° 5.'],
    },
    {
      code: 'C5',
      title: 'Sécurité des API',
      phases: [4],
      minutes: 360,
      notions: ['Sécurité des API (lien avec H5)'],
      miniProject: null,
      exercises: [
        { statement: 'Passer l\'API au crible de l\'OWASP API Security Top 10', difficulty: 2 },
        { statement: 'Ajouter une limite de requêtes, une configuration CORS et une politique de logs', difficulty: 3 },
      ],
      criteria: ['Un rapport de sécurité d\'une page dans le README.'],
    },
  ],
}
