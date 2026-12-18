import type { VersionContent } from '@/engine/types'
import { SEUIL, theoryTest } from '../helpers'
import type { AssessmentBundle } from '../types'

const COUCHES = ['Physique', 'Liaison de données', 'Réseau', 'Transport', 'Application']

const version: VersionContent = {
  subject: `Questions fermées sur le modèle OSI, le modèle TCP/IP et les protocoles courants. Corrigé automatiquement dans le navigateur. Seuil de réussite : ${SEUIL} sur 100, sans question critique manquée.`,
  objectives: [
    'Situer les fonctions des couches du modèle OSI',
    'Nommer l’unité de données de chaque couche',
    'Reconnaître les protocoles de la couche application',
    'Connaître les ports usuels',
  ],
  instructions: `Réponds à toutes les questions. Pour une question à choix multiples, coche toutes les bonnes propositions : la réponse n’est correcte que si l’ensemble coché est exact. Pour une réponse en un mot, la casse et les espaces autour sont ignorés. Pour un nombre, écris seulement les chiffres.`,
  allowedResources: ['Tes notes de cours'],
  forbiddenResources: ['Moteurs de recherche et assistants pendant l’épreuve'],
  expectedFiles: [],
  estimatedMinutes: 15,
  maxMinutes: null,
  rubric: [
    { id: 'modeles', label: 'Modèles en couches', points: 50 },
    { id: 'protocoles', label: 'Protocoles et ports', points: 50 },
  ],
  threshold: SEUIL,
  tests: [
    theoryTest({ id: 'q-nb-couches', label: 'Nombre de couches OSI', description: 'Le modèle OSI compte sept couches.', categoryId: 'modeles', weight: 2, critical: true, public: true,
      prompt: 'Combien de couches le modèle OSI compte-t-il ?', answer: { type: 'nombre', value: 7 } }),
    theoryTest({ id: 'q-couche-routage', label: 'Couche du routage', description: 'Le routage et les adresses IP relèvent de la couche Réseau (3).', categoryId: 'modeles', public: true,
      prompt: 'Quelle couche du modèle OSI gère l’adressage IP et le routage entre réseaux ?', answer: { type: 'choix', options: COUCHES, correct: [2] } }),
    theoryTest({ id: 'q-couche-mac', label: 'Couche des adresses MAC', description: 'Les adresses MAC relèvent de la couche Liaison de données (2).', categoryId: 'modeles',
      prompt: 'Quelle couche du modèle OSI utilise les adresses MAC ?', answer: { type: 'choix', options: COUCHES, correct: [1] } }),
    theoryTest({ id: 'q-pdu-liaison', label: 'Unité de données de la couche liaison', description: 'On parle de trame.', categoryId: 'modeles',
      prompt: 'Comment appelle-t-on l’unité de données de la couche Liaison de données ? (un mot)', answer: { type: 'texte', accepted: ['trame', 'frame'] } }),
    theoryTest({ id: 'q-pdu-tcp', label: 'Unité de données de TCP', description: 'Les données TCP sont découpées en segments.', categoryId: 'modeles',
      prompt: 'Comment appelle-t-on l’unité de données du protocole TCP ? (un mot)', answer: { type: 'texte', accepted: ['segment'] } }),
    theoryTest({ id: 'q-protocoles-application', label: 'Protocoles de la couche application', description: 'HTTP, DNS et SMTP sont des protocoles applicatifs ; TCP est de la couche transport, IP de la couche réseau.', categoryId: 'protocoles', public: true,
      prompt: 'Quels protocoles appartiennent à la couche Application ? (plusieurs réponses)', answer: { type: 'choix', options: ['HTTP', 'TCP', 'DNS', 'IP', 'SMTP'], correct: [0, 2, 4] } }),
    theoryTest({ id: 'q-protocole-connexion', label: 'Protocole orienté connexion', description: 'TCP établit une connexion ; UDP non.', categoryId: 'protocoles',
      prompt: 'Lequel de ces protocoles de transport est orienté connexion ?', answer: { type: 'choix', options: ['TCP', 'UDP', 'IP', 'ICMP'], correct: [0] } }),
    theoryTest({ id: 'q-arp', label: 'Résolution IPv4 vers MAC', description: 'ARP associe une adresse IPv4 à une adresse MAC.', categoryId: 'protocoles',
      prompt: 'Quel protocole associe une adresse IPv4 à une adresse MAC sur un réseau local ?', answer: { type: 'choix', options: ['ARP', 'DNS', 'DHCP', 'ICMP'], correct: [0] } }),
    theoryTest({ id: 'q-port-https', label: 'Port de HTTPS', description: 'HTTPS écoute par défaut sur le port 443.', categoryId: 'protocoles',
      prompt: 'Quel est le numéro de port par défaut de HTTPS ?', answer: { type: 'nombre', value: 443 } }),
    theoryTest({ id: 'q-port-ssh', label: 'Port de SSH', description: 'SSH écoute par défaut sur le port 22.', categoryId: 'protocoles',
      prompt: 'Quel est le numéro de port par défaut de SSH ?', answer: { type: 'nombre', value: 22 } }),
  ],
  recipe: { kind: 'theorie' },
}

export const bundle: AssessmentBundle = {
  assessment: {
    slug: 'reseau-osi', competencySlug: 'reseau-fondamentaux', kind: 'theorie', title: 'Modèle OSI et protocoles',
    maxAttempts: null, prerequisiteSlugs: [], transfer: false, sortOrder: 10,
  },
  versions: [version],
}
