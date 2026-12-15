/*
 * Transcrit de docs/contenu-initial.md §3.H. Dépendances : E, G et C.
 * Règle [F] : les exercices pratiques se font uniquement dans des
 * environnements autorisés et contrôlés (sa propre VM, ses propres
 * applications, et des plateformes d'entraînement faites pour ça).
 */
import type { SkillSeed } from '../types'

export const H: SkillSeed = {
  code: 'H',
  title: 'Cybersécurité',
  priority: 'ELEVEE',
  objective: 'Identifier les risques courants, sécuriser une application et expliquer les mesures prises.\n'
    + 'Priorité élevée, à développer progressivement après les fondamentaux.\n'
    + 'Règle : les exercices pratiques se font uniquement dans des environnements autorisés et contrôlés : '
    + 'sa propre VM, ses propres applications, et des plateformes d\'entraînement faites pour ça.',
  origin: 'fourni',
  evaluationNote: '',
  resources: [
    { title: 'OWASP Top 10', url: 'https://owasp.org/Top10/' },
    { title: 'La Web Security Academy de PortSwigger', url: 'https://portswigger.net/web-security' },
    { title: 'Le site de l\'ANSSI', url: 'https://cyber.gouv.fr/' },
    // contenu-initial.md cite « OverTheWire » sans URL : pas d'URL inventée.
    { title: 'OverTheWire', url: null },
  ],
  masteryCriteria: [
    { label: 'Expliquer la triade CIA et une analyse de risque simple sur son propre projet.', origin: 'propose' },
    { label: 'Expliquer les 10 catégories de l\'OWASP Top 10, avec un exemple de correctif pour chacune.', origin: 'propose' },
    { label: 'Durcir une VM Linux (utilisateurs, SSH, pare-feu, mises à jour, journaux).', origin: 'propose' },
    { label: 'Livrer le rapport de sécurité du projet backend.', origin: 'propose' },
    { label: 'Réussir 10 labs de la Web Security Academy de PortSwigger.', origin: 'propose' },
  ],
  modules: [
    {
      code: 'H1',
      title: 'Fondamentaux',
      phases: [1, 2, 3, 4],
      minutes: 240,
      notions: ['Fondamentaux', 'CIA', 'Gestion des risques'],
      miniProject: null,
      exercises: [
        { statement: 'Une fiche de risques sur ses propres comptes et projets', difficulty: 1 },
      ],
      criteria: ['Le critère de maîtrise n° 1.'],
    },
    {
      code: 'H2',
      title: 'Identités et secrets',
      phases: [4],
      minutes: 300,
      notions: ['Authentification', 'Contrôle d\'accès', 'Mots de passe et secrets', 'Cryptographie fondamentale'],
      miniProject: null,
      exercises: [
        { statement: 'Hachage et chiffrement (bcrypt comparé à SHA-256)', difficulty: 2 },
        { statement: 'Clés asymétriques', difficulty: 2 },
        { statement: 'Gestion des secrets (.env hors Git)', difficulty: 1 },
        { statement: 'Un gestionnaire de mots de passe', difficulty: 1 },
      ],
      criteria: ['Aucun secret dans ses dépôts (vérifié avec un outil de détection).'],
    },
    {
      code: 'H3',
      title: 'Systèmes et réseaux',
      phases: [4],
      minutes: 360,
      notions: ['Sécurité Linux', 'Sécurité réseau', 'Journalisation et surveillance'],
      miniProject: null,
      exercises: [
        { statement: 'Durcir une VM Ubuntu', difficulty: 2 },
        { statement: 'Surveiller auth.log', difficulty: 2 },
      ],
      criteria: ['Le critère de maîtrise n° 3.'],
    },
    {
      code: 'H4',
      title: 'Applications Web',
      phases: [4],
      minutes: 480,
      notions: ['OWASP Top 10', 'Sécurité Web', 'Développement sécurisé'],
      miniProject: null,
      exercises: [
        { statement: 'Les labs PortSwigger (injection SQL, XSS, contrôle d\'accès)', difficulty: 2 },
        { statement: 'Corriger ces failles dans une application volontairement vulnérable installée en local', difficulty: 3 },
      ],
      criteria: ['Les critères de maîtrise n° 2 et n° 5.'],
    },
    {
      code: 'H5',
      title: 'Vulnérabilités et tests',
      phases: [4],
      minutes: 360,
      notions: ['Analyse de vulnérabilités', 'Sécurité des API', 'Introduction aux tests de sécurité autorisés'],
      miniProject: null,
      exercises: [
        { statement: 'pip-audit sur ses projets', difficulty: 1 },
        { statement: 'Un scan de sa propre API avec OWASP ZAP en local', difficulty: 2 },
        { statement: 'La rédaction du rapport', difficulty: 2 },
      ],
      criteria: ['Le critère de maîtrise n° 4.'],
    },
  ],
}
