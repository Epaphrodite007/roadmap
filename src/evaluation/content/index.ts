// Contenu d'évaluation fourni : 7 compétences, 7 politiques, 13 épreuves (une version chacune).
// Les solutions de référence (`reference/`) ne sont jamais importées ici : seulement par les tests.
import type { EvaluationContent } from './types'
import { bundle as anglaisGrammaireVocab } from './anglais-grammaire-vocab'
import { bundle as cListeChainee } from './c-liste-chainee'
import { bundle as cStrdup } from './c-strdup'
import { bundle as cStrlenStrcpy } from './c-strlen-strcpy'
import { bundle as cTransfertSplit } from './c-transfert-split'
import { bundle as pyClasseCompte } from './py-classe-compte'
import { bundle as pyExceptions } from './py-exceptions'
import { bundle as pyFonctions } from './py-fonctions'
import { bundle as reseauOsi } from './reseau-osi'
import { bundle as reseauSubnetting } from './reseau-subnetting'
import { bundle as sqlAgregations } from './sql-agregations'
import { bundle as sqlJointures } from './sql-jointures'
import { bundle as sqlSelect } from './sql-select'

export const EVALUATION_CONTENT: EvaluationContent = {
  competencies: [
    {
      slug: 'c-chaines', skillCode: 'A', title: 'Manipuler des chaînes en C',
      description: 'Parcourir, mesurer et copier des chaînes de caractères en C, en traitant les cas limites.',
      objectives: ['Parcourir une chaîne jusqu’au caractère nul', 'Copier une chaîne sans débordement logique', 'Gérer la chaîne vide et le pointeur NULL'],
      subCompetencies: [{ code: 'C-CH-1', label: 'Mesurer une chaîne' }, { code: 'C-CH-2', label: 'Copier une chaîne' }],
      level: 2, sortOrder: 0,
    },
    {
      slug: 'c-memoire', skillCode: 'A', title: 'Gérer la mémoire en C',
      description: 'Allouer, utiliser et libérer la mémoire dynamique sans fuite ni erreur, et transférer cette maîtrise à un problème nouveau.',
      objectives: ['Allouer la bonne taille avec malloc', 'Libérer chaque bloc exactement une fois', 'Construire et détruire une liste chaînée', 'Allouer un tableau de chaînes'],
      subCompetencies: [
        { code: 'C-MEM-1', label: 'Allocation et libération' }, { code: 'C-MEM-2', label: 'Listes chaînées' },
        { code: 'C-MEM-3', label: 'Tableaux alloués (transfert)' },
      ],
      level: 3, sortOrder: 1,
    },
    {
      slug: 'py-bases', skillCode: 'B', title: 'Fonctions et structures',
      description: 'Écrire des fonctions Python qui manipulent listes, chaînes et dictionnaires, et signaler les erreurs avec des exceptions.',
      objectives: ['Écrire des fonctions sur des listes et des dictionnaires', 'Lever et intercepter des exceptions', 'Définir une exception personnalisée'],
      subCompetencies: [{ code: 'PY-FN-1', label: 'Fonctions et structures de données' }, { code: 'PY-FN-2', label: 'Exceptions' }],
      level: 2, sortOrder: 2,
    },
    {
      slug: 'py-objet', skillCode: 'B', title: 'Classe simple',
      description: 'Écrire une classe Python avec état, méthodes, propriété en lecture seule et validation.',
      objectives: ['Définir une classe avec __init__ et des méthodes', 'Utiliser @property', 'Valider les arguments'],
      subCompetencies: [{ code: 'PY-OO-1', label: 'Classe et encapsulation' }],
      level: 3, sortOrder: 3,
    },
    {
      slug: 'sql-requetes', skillCode: 'D', title: 'Interroger une base',
      description: 'Écrire des requêtes SQL de lecture : sélection et tri, jointures, agrégations.',
      objectives: ['Filtrer et trier avec SELECT', 'Joindre plusieurs tables', 'Regrouper et agréger'],
      subCompetencies: [{ code: 'SQL-1', label: 'SELECT, WHERE, ORDER BY' }, { code: 'SQL-2', label: 'Jointures' }, { code: 'SQL-3', label: 'GROUP BY et HAVING' }],
      level: 2, sortOrder: 4,
    },
    {
      slug: 'reseau-fondamentaux', skillCode: 'G', title: 'Modèles et adressage',
      description: 'Connaître les modèles en couches, les protocoles et ports usuels, et calculer l’adressage IPv4.',
      objectives: ['Situer les couches du modèle OSI', 'Connaître les protocoles et ports courants', 'Calculer masques, adresses de réseau et de diffusion'],
      subCompetencies: [{ code: 'RES-1', label: 'Modèle OSI et protocoles' }, { code: 'RES-2', label: 'Sous-réseaux IPv4' }],
      level: 2, sortOrder: 5,
    },
    {
      slug: 'anglais-technique', skillCode: 'J', title: 'Anglais technique écrit',
      description: 'Maîtriser la grammaire de base et le vocabulaire technique courant de l’anglais écrit.',
      objectives: ['Employer les temps et les prépositions courants', 'Connaître les verbes irréguliers usuels', 'Comprendre le vocabulaire du développement'],
      subCompetencies: [{ code: 'EN-1', label: 'Grammaire et vocabulaire' }],
      level: 2, sortOrder: 6,
    },
  ],
  policies: [
    { competencySlug: 'c-chaines', version: 1, requiredAssessmentSlugs: ['c-strlen-strcpy'], minScorePerAssessment: 80, minPassedCount: 1, minAverage: null, requireTransfer: false, validityDays: null },
    { competencySlug: 'c-memoire', version: 1, requiredAssessmentSlugs: ['c-strdup', 'c-liste-chainee'], minScorePerAssessment: 80, minPassedCount: 3, minAverage: null, requireTransfer: true, validityDays: null },
    { competencySlug: 'py-bases', version: 1, requiredAssessmentSlugs: ['py-fonctions', 'py-exceptions'], minScorePerAssessment: 80, minPassedCount: 2, minAverage: null, requireTransfer: false, validityDays: null },
    { competencySlug: 'py-objet', version: 1, requiredAssessmentSlugs: ['py-classe-compte'], minScorePerAssessment: 80, minPassedCount: 1, minAverage: null, requireTransfer: false, validityDays: null },
    { competencySlug: 'sql-requetes', version: 1, requiredAssessmentSlugs: ['sql-select', 'sql-jointures', 'sql-agregations'], minScorePerAssessment: 80, minPassedCount: 3, minAverage: null, requireTransfer: false, validityDays: null },
    { competencySlug: 'reseau-fondamentaux', version: 1, requiredAssessmentSlugs: ['reseau-osi', 'reseau-subnetting'], minScorePerAssessment: 80, minPassedCount: 2, minAverage: null, requireTransfer: false, validityDays: null },
    { competencySlug: 'anglais-technique', version: 1, requiredAssessmentSlugs: ['anglais-grammaire-vocab'], minScorePerAssessment: 80, minPassedCount: 1, minAverage: null, requireTransfer: false, validityDays: null },
  ],
  assessments: [
    cStrlenStrcpy, cStrdup, cListeChainee, cTransfertSplit,
    pyFonctions, pyExceptions, pyClasseCompte,
    sqlSelect, sqlJointures, sqlAgregations,
    reseauOsi, reseauSubnetting, anglaisGrammaireVocab,
  ],
}
