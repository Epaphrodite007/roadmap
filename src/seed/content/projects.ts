/* Transcrit de docs/contenu-initial.md §4. */
import type { ProjectSeed } from './types'

const EPITECH_FORM = 'Fiche à remplir : objectifs pédagogiques, fonctionnalités, difficultés rencontrées, '
  + 'compétences mobilisées, tests, corrections, livrables.'

const INVENTORY = 'À inventorier : état, technologies, ce qui est démontrable. '
  + 'Compétences à préciser. Aucun n\'est présenté comme projet de portfolio terminé.'

export const PROJECTS: ProjectSeed[] = [
  {
    key: 'organized',
    kind: 'epitech',
    name: 'ORGANIZED',
    description: `Projet Epitech (C).\n${EPITECH_FORM}`,
    objective: '',
    technologies: ['C'],
    status: 'A_VERIFIER',
    skills: ['A', 'E', 'F'],
    origin: 'fourni',
    milestones: [],
  },
  {
    key: '104neutrinos',
    kind: 'epitech',
    name: '104neutrinos',
    description: 'Projet Epitech. Ton parcours le classe dans les projets en C ; le sujet n\'est pas détaillé, '
      + `la compétence principale est à confirmer (A, et les maths du sujet).\n${EPITECH_FORM}`,
    objective: '',
    technologies: [],
    status: 'A_VERIFIER',
    skills: ['A'],
    origin: 'fourni',
    milestones: [],
  },
  {
    key: 'backend',
    kind: 'portfolio',
    name: 'Application backend complète',
    description: [
      'Portfolio, pièce centrale.',
      'Sujets proposés, à choisir :',
      '(a) une API de gestion de candidatures de stage ;',
      '(b) une API de réservation de salles ou de matériel pour une école ;',
      '(c) une API de bibliothèque juridique (textes, recherche, favoris), qui relierait ton double cursus droit et informatique.',
    ].join('\n'),
    objective: '',
    technologies: ['Python', 'FastAPI', 'PostgreSQL', 'authentification', 'permissions', 'tests', 'Docker', 'documentation'],
    status: 'IDEE',
    skills: ['B', 'C', 'D', 'I', 'F', 'H'],
    origin: 'fourni',
    milestones: [
      { title: 'Sujet et modélisation', dueDate: '2027-03-07', origin: 'propose' },
      { title: 'API CRUD et base de données', dueDate: '2027-03-14', origin: 'propose' },
      { title: 'Authentification et permissions', dueDate: '2027-03-21', origin: 'propose' },
      { title: 'Tests, Docker et documentation (v1)', dueDate: '2027-03-31', origin: 'propose' },
      { title: 'Revue de sécurité', dueDate: '2027-04-30', origin: 'propose' },
    ],
  },
  {
    key: 'systemes',
    kind: 'portfolio',
    name: 'Projet systèmes / réseaux / cybersécurité',
    description: [
      'Portfolio. Réalisation à choisir.',
      'Idées proposées, adaptées à ton niveau :',
      '(a) un outil d\'audit de durcissement Linux en Bash ou Python (rapport de conformité d\'une VM) ;',
      '(b) un mini-scanner de ports et un serveur TCP multi-clients en C (sockets) ;',
      '(c) un tableau de bord de surveillance des logs auth.log avec alertes ;',
      '(d) un lab réseau documenté (VMs, pare-feu, NAT, DNS local) avec un guide de diagnostic.',
      'Décision : le choix est prévu le 31/03/2027, avec une tâche dédiée.',
    ].join('\n'),
    objective: '',
    technologies: [],
    status: 'IDEE',
    skills: ['E', 'G', 'H'],
    origin: 'fourni',
    milestones: [],
  },
  { key: 'nova', kind: 'inventaire', name: 'NOVA', description: INVENTORY, objective: '', technologies: [], status: 'A_INVENTORIER', skills: [], origin: 'fourni', milestones: [] },
  { key: 'quivote', kind: 'inventaire', name: 'QuiVote', description: INVENTORY, objective: '', technologies: [], status: 'A_INVENTORIER', skills: [], origin: 'fourni', milestones: [] },
  { key: 'abyss', kind: 'inventaire', name: 'ABYSS', description: INVENTORY, objective: '', technologies: [], status: 'A_INVENTORIER', skills: [], origin: 'fourni', milestones: [] },
]
