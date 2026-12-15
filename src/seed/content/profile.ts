/* Transcrit de docs/contenu-initial.md §1, §5 et §6. */
import type { Goal, Internship, InternshipStep, Origin, Profile, SlotTemplate } from '@/domain/types'
import { DEFAULT_SETTINGS } from '@/domain/defaults'

type Fields<T> = Omit<T, 'id' | 'createdAt' | 'updatedAt' | 'deletedAt' | 'origin'>

export const PROFILE: Fields<Profile> = {
  firstName: 'Epaphrodite',
  situation: [
    'Étudiant en 2e année de droit à la FADESP (Université d\'Abomey-Calavi).',
    'Étudiant à Epitech Bénin, en informatique.',
    'Travaille sous Ubuntu.',
    'Apprentissage orienté pratique et projets, pour pouvoir démontrer ses compétences à un recruteur.',
  ].join('\n'),
  professionalGoal: 'Obtenir un stage informatique en France via Epitech',
}

export type GoalSeed = Fields<Goal> & { key: string; origin: Origin }

export const PRIORITY_GOAL: GoalSeed = {
  key: 'goal:priority',
  title: 'Obtenir un stage informatique en France via Epitech',
  description: [
    'Début souhaité : 01/06/2027.',
    'Durée : 4 mois minimum, 5 mois de préférence.',
    'Période possible : de juin à décembre 2027.',
    'Fin au plus tard le 31/12/2027.',
    'Début des candidatures : 01/02/2027.',
    'Préparation du profil : dès maintenant.',
  ].join('\n'),
  dueDate: '2027-06-01',
  horizon: 'long',
  isPriority: true,
  phaseNumber: null,
  status: 'A_FAIRE',
  origin: 'fourni',
}

const secondary = (
  n: number,
  title: string,
  dueDate: string,
  phaseNumber: number,
  horizon: Goal['horizon'],
  origin: Origin,
  description = '',
): GoalSeed => ({
  key: `goal:${n}`,
  title,
  description,
  dueDate,
  horizon,
  isPriority: false,
  phaseNumber,
  status: 'A_FAIRE',
  origin,
})

/** Objectifs secondaires, un par phase (tableau §1). */
export const SECONDARY_GOALS: GoalSeed[] = [
  secondary(1, 'Consolider les fondamentaux (C, Python, Git, Linux, réseaux)', '2027-01-31', 1, 'court', 'fourni'),
  secondary(2, 'Construire une première API REST connectée à PostgreSQL', '2027-02-28', 2, 'court', 'fourni'),
  secondary(3, 'Lancer les candidatures de stage', '2027-02-28', 2, 'court', 'fourni'),
  secondary(4, 'Livrer une application backend complète, de niveau portfolio', '2027-03-31', 3, 'moyen', 'fourni'),
  secondary(5, 'Savoir sécuriser une API et expliquer les risques courants', '2027-04-30', 4, 'moyen', 'fourni'),
  secondary(6, 'Profil professionnel prêt (3 projets max, CV, portfolio, LinkedIn, entretiens)', '2027-05-31', 5, 'moyen', 'fourni'),
  secondary(7, 'Signer une convention de stage qui respecte les contraintes', '2027-05-31', 5, 'moyen', 'propose', 'Date cible, à ajuster.'),
  secondary(8, 'Effectuer le stage et tenir le journal des compétences', '2027-12-31', 6, 'long', 'fourni'),
]

/** Objectif et contraintes du stage [F] (§5). */
export const INTERNSHIP: Fields<Internship> = {
  startDesired: '2027-06-01',
  minMonths: 4,
  preferredMonths: 5,
  endLatest: '2027-12-31',
  applicationsStart: '2027-02-01',
  country: 'France',
}

/** Étapes du stage [P] (§5), dates indicatives modifiables. */
export const INTERNSHIP_STEPS: Fields<InternshipStep>[] = [
  { order: 1, title: 'Se renseigner sur la procédure de stage d\'Epitech (convention, calendrier, contacts)', periodLabel: 'Avant le 15/01/2027', dueDate: '2027-01-15', status: 'A_FAIRE' },
  { order: 2, title: 'Définir le poste visé et les critères (backend, systèmes, sécurité ; villes ; télétravail)', periodLabel: 'Avant le 25/01', dueDate: '2027-01-25', status: 'A_FAIRE' },
  { order: 3, title: 'Préparer un premier CV informatique et un modèle de lettre', periodLabel: 'Avant le 31/01', dueDate: '2027-01-31', status: 'A_FAIRE' },
  { order: 4, title: 'Construire une liste de 30 entreprises cibles, ajoutées une par une, réelles, recherchées par toi', periodLabel: 'Du 01/02 au 28/02', dueDate: '2027-02-28', status: 'A_FAIRE' },
  { order: 5, title: 'Envoyer les candidatures, à un rythme proposé de 5 par semaine', periodLabel: 'À partir du 01/02', dueDate: '2027-02-01', status: 'A_FAIRE' },
  { order: 6, title: 'Relancer à J+10 sans réponse (rappel automatique dans l\'app)', periodLabel: 'En continu', dueDate: null, status: 'A_FAIRE' },
  { order: 7, title: 'Préparer les entretiens (fiche entreprise, questions techniques, présentation)', periodLabel: 'En continu', dueDate: null, status: 'A_FAIRE' },
  { order: 8, title: 'Démarches administratives : convention, visa ou titre de séjour selon ta situation, logement, assurance', periodLabel: 'Dès qu\'une offre est acceptée', dueDate: null, status: 'A_FAIRE' },
  { order: 9, title: 'Préparer le départ', periodLabel: 'Mai 2027', dueDate: null, status: 'A_FAIRE' },
  { order: 10, title: 'Pendant le stage : objectifs, journal des compétences, bilan mensuel', periodLabel: 'De juin à décembre 2027', dueDate: null, status: 'A_FAIRE' },
]

/** Créneaux suggérés (§6) : modèles modifiables, pas des événements. */
export const SLOT_TEMPLATES: (Fields<SlotTemplate> & { key: string; origin: Origin })[] = [
  { key: 'slot:matin', label: 'Matin Epitech', category: 'EPITECH', weekdays: [1, 2, 3, 4, 5], start: '09:00', end: '12:30', origin: 'propose' },
  { key: 'slot:soir', label: 'Soir perso', category: 'APPRENTISSAGE', weekdays: [1, 2, 3, 4, 5, 6, 7], start: '18:30', end: '21:00', origin: 'propose' },
]

/** Paramètres initiaux : valeurs par défaut (Global Constraints), dont les plafonds de charge §6. */
export const SETTINGS = DEFAULT_SETTINGS
