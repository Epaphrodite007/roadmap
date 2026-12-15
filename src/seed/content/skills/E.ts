/* Transcrit de docs/contenu-initial.md §3.E. */
import type { SkillSeed } from '../types'

export const E: SkillSeed = {
  code: 'E',
  title: 'Linux et Bash',
  priority: 'ELEVEE',
  objective: 'Travailler efficacement sous Linux sans dépendre d\'une interface graphique.',
  origin: 'fourni',
  evaluationNote: 'Travaille sous Ubuntu',
  resources: [
    { title: 'Linux Journey', url: 'https://linuxjourney.com/' },
    { title: 'Le manuel GNU Bash', url: 'https://www.gnu.org/software/bash/manual/' },
    { title: 'OverTheWire Bandit', url: 'https://overthewire.org/wargames/bandit/' },
  ],
  masteryCriteria: [
    { label: 'Passer une journée de travail entièrement au terminal (fichiers, processus, paquets, Git).', origin: 'propose' },
    { label: 'Écrire un script Bash robuste, avec arguments, erreurs et set -euo pipefail.', origin: 'propose' },
    { label: 'Diagnostiquer un service en panne avec systemctl et journalctl.', origin: 'propose' },
    { label: 'Configurer un accès SSH par clé et un ~/.ssh/config.', origin: 'propose' },
    { label: 'Réussir les niveaux 0 à 15 d\'OverTheWire Bandit, un environnement d\'entraînement autorisé.', origin: 'propose' },
  ],
  modules: [
    {
      code: 'E1',
      title: 'Terminal et fichiers',
      phases: [1],
      minutes: 300,
      notions: ['Architecture Linux', 'Système de fichiers', 'Commandes essentielles'],
      miniProject: null,
      exercises: [
        { statement: 'Naviguer et chercher (find, grep, less)', difficulty: 1 },
        { statement: 'Organiser ses dossiers Epitech uniquement au terminal', difficulty: 1 },
      ],
      criteria: ['Les 30 commandes essentielles sont connues.'],
    },
    {
      code: 'E2',
      title: 'Permissions, utilisateurs, paquets',
      phases: [1],
      minutes: 300,
      notions: ['Permissions', 'Utilisateurs et groupes', 'Gestion des paquets', 'Variables d\'environnement'],
      miniProject: null,
      exercises: [
        { statement: 'Modes chmod en octal et en symbolique', difficulty: 1 },
        { statement: 'Créer un utilisateur et un groupe', difficulty: 1 },
        { statement: 'Travailler avec apt et les dépôts', difficulty: 1 },
        { statement: 'Gérer PATH et .bashrc', difficulty: 2 },
      ],
      criteria: ['Savoir expliquer rwx et umask.'],
    },
    {
      code: 'E3',
      title: 'Scripts Bash',
      phases: [1],
      minutes: 480,
      notions: ['Scripts Bash', 'Redirections et pipelines'],
      miniProject: null,
      exercises: [
        { statement: 'Un script de sauvegarde horodatée', difficulty: 2 },
        { statement: 'Un script qui analyse un fichier de log (awk, sort, uniq)', difficulty: 2 },
        { statement: 'L\'automatisation de la création d\'un projet C (Makefile et squelette)', difficulty: 2 },
      ],
      criteria: ['Le critère de maîtrise n° 2.'],
    },
    {
      code: 'E4',
      title: 'Processus, services, journaux',
      phases: [1, 2, 3, 4],
      minutes: 360,
      notions: ['Processus', 'Services', 'Journaux', 'Diagnostic'],
      miniProject: null,
      exercises: [
        { statement: 'ps, top, kill et les signaux', difficulty: 1 },
        { statement: 'Lancer, arrêter et diagnostiquer un service (nginx ou postgresql) avec journalctl', difficulty: 2 },
      ],
      criteria: ['Le critère de maîtrise n° 3.'],
    },
    {
      code: 'E5',
      title: 'SSH et environnement de dev',
      phases: [1],
      minutes: 240,
      notions: ['SSH', 'Configuration d\'un environnement de développement'],
      miniProject: null,
      exercises: [
        { statement: 'Générer une clé SSH et l\'ajouter à GitHub', difficulty: 1 },
        { statement: 'Écrire un ~/.ssh/config', difficulty: 1 },
        { statement: 'Versionner ses dotfiles', difficulty: 2 },
      ],
      criteria: ['Le critère de maîtrise n° 4.'],
    },
  ],
}
