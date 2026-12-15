/*
 * Transcrit de docs/contenu-initial.md §2. Les objectifs, priorités et
 * résultats attendus sont repris tels quels de docs/parcours-precharge.md
 * (« Ma feuille de route globale ») [F]. Les jalons de calendrier sont [P],
 * sauf les dates données par Epaphrodite (§1) : début des candidatures,
 * début de stage visé et fin au plus tard [F].
 */
import type { PhaseSeed } from './types'

const phaseEnd = (n: number, date: string): PhaseSeed['milestones'][number] => ({
  key: `event:phase-end:${n}`,
  title: `Bilan de fin de phase ${n}`,
  date,
  category: 'APPRENTISSAGE',
  origin: 'propose',
})

export const PHASES: PhaseSeed[] = [
  {
    number: 1,
    start: '2026-12-15',
    end: '2027-01-31',
    objective: 'Consolider les fondamentaux',
    priorities: [
      'Renforcer le langage C.',
      'Consolider les bases de Python.',
      'Devenir autonome sur Git et GitHub.',
      'Améliorer ma maîtrise de Linux et Bash.',
      'Commencer sérieusement les réseaux informatiques.',
    ],
    expectedResults: [
      'Être capable de résoudre des exercices C de difficulté progressive.',
      'Écrire des programmes Python fonctionnels.',
      'Utiliser Git sans assistance permanente.',
      'Être autonome dans les opérations courantes sous Linux.',
      'Comprendre les fondamentaux TCP/IP, DNS, HTTP et les adresses IP.',
    ],
    milestones: [
      { key: 'event:mid-phase:1', title: 'Bilan de mi-phase 1', date: '2027-01-03', category: 'APPRENTISSAGE', origin: 'propose' },
      phaseEnd(1, '2027-01-31'),
    ],
  },
  {
    number: 2,
    start: '2027-02-01',
    end: '2027-02-28',
    objective: 'Commencer à construire des applications',
    priorities: [
      'Python orienté objet.',
      'FastAPI.',
      'SQL et PostgreSQL.',
      'Tests automatisés.',
      'Docker : premières notions.',
      'Début des candidatures de stage.',
    ],
    expectedResults: [
      'Développer une première API REST.',
      'Connecter une API à PostgreSQL.',
      'Mettre en place une authentification simple.',
      'Écrire des tests.',
      'Comprendre la conteneurisation.',
      'Commencer à identifier et contacter des entreprises en France.',
    ],
    milestones: [
      { key: 'event:applications-start', title: 'Début des candidatures', date: '2027-02-01', category: 'CANDIDATURES', origin: 'fourni' },
      { key: 'event:first-api', title: 'Première API', date: '2027-02-28', category: 'PROJETS', origin: 'propose' },
      phaseEnd(2, '2027-02-28'),
    ],
  },
  {
    number: 3,
    start: '2027-03-01',
    end: '2027-03-31',
    objective: 'Application backend complète',
    priorities: [
      'Concevoir une application.',
      'Définir son architecture.',
      'Construire son API.',
      'Créer et structurer sa base de données.',
      'Mettre en place l\'authentification.',
      'Gérer les permissions.',
      'Écrire des tests.',
      'Documenter le projet.',
      'Organiser son dépôt GitHub.',
      'Utiliser Docker.',
      'Continuer les candidatures et le suivi des réponses.',
    ],
    expectedResults: [
      'Disposer d\'un projet suffisamment abouti pour démontrer mes compétences techniques.',
    ],
    milestones: [
      { key: 'event:backend-v1', title: 'v1 du projet backend', date: '2027-03-31', category: 'PROJETS', origin: 'propose' },
      phaseEnd(3, '2027-03-31'),
    ],
  },
  {
    number: 4,
    start: '2027-04-01',
    end: '2027-04-30',
    objective: 'Systèmes, réseaux, cybersécurité',
    priorities: [
      'Approfondir TCP/IP.',
      'Comprendre DNS, HTTP et HTTPS.',
      'Approfondir Linux.',
      'Étudier OWASP Top 10.',
      'Apprendre à sécuriser une API.',
      'Comprendre les journaux et les mécanismes de surveillance.',
      'Réaliser des exercices pratiques de sécurité.',
      'Développer un deuxième projet orienté systèmes, réseaux ou cybersécurité.',
    ],
    expectedResults: [
      'Être capable d\'expliquer les risques de sécurité courants et de mettre en place des protections élémentaires dans une application.',
    ],
    milestones: [
      { key: 'event:backend-security-review', title: 'Revue de sécurité du projet backend', date: '2027-04-30', category: 'PROJETS', origin: 'propose' },
      phaseEnd(4, '2027-04-30'),
    ],
  },
  {
    number: 5,
    start: '2027-05-01',
    end: '2027-05-31',
    objective: 'Finaliser le profil professionnel',
    priorities: [
      'Finaliser trois projets présentables au maximum, selon la qualité réelle de leur réalisation.',
      'Nettoyer et documenter les dépôts GitHub.',
      'Préparer un portfolio.',
      'Préparer un CV informatique.',
      'Optimiser mon profil LinkedIn.',
      'Préparer une présentation personnelle.',
      'Réviser les fondamentaux techniques.',
      'Faire des simulations d\'entretiens.',
      'Continuer les candidatures.',
      'Effectuer les relances.',
    ],
    expectedResults: [
      'Disposer d\'un profil crédible, de projets démontrables et être prêt à passer des entretiens.',
    ],
    milestones: [
      { key: 'event:portfolio-online', title: 'Portfolio en ligne', date: '2027-05-15', category: 'PROJETS', origin: 'propose' },
      phaseEnd(5, '2027-05-31'),
    ],
  },
  {
    number: 6,
    start: '2027-06-01',
    end: '2027-12-31',
    objective: 'Obtenir et effectuer le stage',
    priorities: [
      'Suivi des candidatures.',
      'Suivi des entretiens.',
      'Gestion des offres.',
      'Préparation aux entretiens.',
      'Suivi des démarches administratives.',
      'Préparation au départ.',
      'Suivi des objectifs du stage.',
      'Journal des compétences acquises.',
      'Bilan de progression.',
    ],
    expectedResults: [
      'La durée minimale du stage est de quatre mois et sa fin doit intervenir au plus tard en décembre 2027.',
    ],
    milestones: [
      { key: 'event:internship-start', title: 'Début de stage visé', date: '2027-06-01', category: 'PERSONNEL', origin: 'fourni' },
      { key: 'event:internship-end-latest', title: 'Fin de stage au plus tard', date: '2027-12-31', category: 'PERSONNEL', origin: 'fourni' },
      phaseEnd(6, '2027-12-31'),
    ],
  },
]
