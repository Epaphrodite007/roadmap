/* Transcrit de docs/contenu-initial.md §3.G. */
import type { SkillSeed } from '../types'

export const G: SkillSeed = {
  code: 'G',
  title: 'Réseaux informatiques',
  priority: 'ELEVEE',
  objective: 'Comprendre les communications entre machines et diagnostiquer des problèmes réseau.',
  origin: 'fourni',
  evaluationNote: '',
  resources: [
    { title: 'Le centre d\'apprentissage Cloudflare', url: 'https://www.cloudflare.com/fr-fr/learning/' },
    { title: 'Le guide de l\'utilisateur Wireshark', url: 'https://www.wireshark.org/docs/wsug_html_chunked/' },
    // Même ressource que pour C (contenu-initial.md cite le titre sans répéter l'URL).
    { title: 'La documentation HTTP de MDN', url: 'https://developer.mozilla.org/fr/docs/Web/HTTP' },
  ],
  masteryCriteria: [
    { label: 'Calculer un plan d\'adressage avec des sous-réseaux.', origin: 'propose' },
    { label: 'Expliquer ce qui se passe quand on tape une URL : DNS, TCP, TLS, HTTP.', origin: 'propose' },
    { label: 'Diagnostiquer une panne avec ping, ip, ss, dig, traceroute et curl.', origin: 'propose' },
    { label: 'Lire une capture Wireshark (handshake TCP, requête DNS, requête HTTP).', origin: 'propose' },
    { label: 'Écrire un client et un serveur TCP par sockets.', origin: 'propose' },
  ],
  modules: [
    {
      code: 'G1',
      title: 'Modèles et adressage',
      phases: [1],
      minutes: 360,
      notions: ['OSI', 'TCP/IP', 'IPv4 et IPv6', 'Masques et sous-réseaux'],
      miniProject: null,
      exercises: [
        { statement: '20 exercices de calcul de sous-réseaux', difficulty: 2 },
        { statement: 'Le plan d\'adressage d\'un petit réseau', difficulty: 2 },
      ],
      criteria: ['Le critère de maîtrise n° 1.'],
    },
    {
      code: 'G2',
      title: 'Services essentiels',
      phases: [1],
      minutes: 300,
      notions: ['DNS', 'DHCP', 'HTTP et HTTPS'],
      miniProject: null,
      exercises: [
        { statement: 'dig sur plusieurs domaines', difficulty: 1 },
        { statement: 'Suivre un DHCP dans les logs', difficulty: 2 },
        { statement: 'Comparer HTTP et HTTPS avec curl -v', difficulty: 1 },
      ],
      criteria: ['Le critère de maîtrise n° 2, expliqué à l\'écrit.'],
    },
    {
      code: 'G3',
      title: 'Transport et sockets',
      phases: [1, 2, 3, 4],
      minutes: 360,
      notions: ['TCP et UDP', 'Ports et sockets'],
      miniProject: null,
      exercises: [
        { statement: 'Un écho TCP client et serveur en Python (et en C en phase 4)', difficulty: 2 },
        { statement: 'Une comparaison avec UDP', difficulty: 2 },
      ],
      criteria: ['Le critère de maîtrise n° 5.'],
    },
    {
      code: 'G4',
      title: 'Routage et filtrage',
      phases: [4],
      minutes: 360,
      notions: ['Routage', 'Pare-feu', 'NAT', 'SSH'],
      miniProject: null,
      exercises: [
        { statement: 'Lire une table de routage', difficulty: 1 },
        { statement: 'Des règles ufw et nftables dans une VM', difficulty: 2 },
        { statement: 'Comprendre le NAT de sa box', difficulty: 2 },
        { statement: 'Mettre en place un tunnel SSH', difficulty: 2 },
      ],
      criteria: ['Savoir expliquer le chemin d\'un paquet de son PC à un serveur.'],
    },
    {
      code: 'G5',
      title: 'Diagnostic et analyse',
      phases: [4],
      minutes: 360,
      notions: ['Diagnostic réseau', 'Analyse des communications', 'Configuration réseau'],
      miniProject: null,
      exercises: [
        { statement: '5 scénarios de panne à diagnostiquer dans une VM', difficulty: 3 },
        { statement: '3 captures Wireshark à commenter', difficulty: 2 },
      ],
      criteria: ['Les critères de maîtrise n° 3 et n° 4.'],
    },
  ],
}
