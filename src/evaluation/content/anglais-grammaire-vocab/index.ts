import type { VersionContent } from '@/engine/types'
import { SEUIL, theoryTest } from '../helpers'
import type { AssessmentBundle } from '../types'

// Les questions sont en anglais ; la consigne est en français.
const version: VersionContent = {
  subject: `Questions fermées de grammaire et de vocabulaire de l’anglais technique écrit. Seuil de réussite : ${SEUIL} sur 100, sans question critique manquée.`,
  objectives: [
    'Maîtriser les structures de base : auxiliaires, temps du passé, prépositions',
    'Connaître les verbes irréguliers courants',
    'Employer le vocabulaire technique courant du développement',
  ],
  instructions: `Réponds à toutes les questions, rédigées en anglais. Pour une question à choix multiples (« select all »), coche toutes les bonnes propositions : la réponse n’est correcte que si l’ensemble coché est exact. Pour une réponse en un mot, la casse et les espaces autour sont ignorés.`,
  allowedResources: ['Tes notes de cours'],
  forbiddenResources: ['Traducteurs en ligne et assistants pendant l’épreuve'],
  expectedFiles: [],
  estimatedMinutes: 15,
  maxMinutes: null,
  rubric: [
    { id: 'grammaire', label: 'Grammaire', points: 50 },
    { id: 'vocabulaire', label: 'Vocabulaire technique', points: 50 },
  ],
  threshold: SEUIL,
  tests: [
    theoryTest({ id: 'q-auxiliaire', label: 'Negation in the present simple', description: 'With “she”, the negation is “doesn’t”.', categoryId: 'grammaire', weight: 2, critical: true, public: true,
      prompt: 'Choose the correct word: “She ___ work on weekends.”', answer: { type: 'choix', options: ['don’t', 'doesn’t', 'isn’t', 'haven’t'], correct: [1] } }),
    theoryTest({ id: 'q-passe', label: 'Simple past', description: 'A finished action in the past takes the simple past: “crashed”.', categoryId: 'grammaire', public: true,
      prompt: 'Choose the correct form: “The server ___ yesterday evening.”', answer: { type: 'choix', options: ['crash', 'crashes', 'crashed', 'crashing'], correct: [2] } }),
    theoryTest({ id: 'q-for-since', label: 'Duration with “for”', description: '“For” introduces a length of time; “since” introduces a starting point.', categoryId: 'grammaire',
      prompt: 'Choose the correct word: “I have been learning Python ___ two years.”', answer: { type: 'choix', options: ['since', 'for', 'during', 'from'], correct: [1] } }),
    theoryTest({ id: 'q-write', label: 'Past tense of “write”', description: 'write – wrote – written.', categoryId: 'grammaire',
      prompt: 'What is the past tense (simple past) of the verb “write”? (one word)', answer: { type: 'texte', accepted: ['wrote'] } }),
    theoryTest({ id: 'q-build', label: 'Past participle of “build”', description: 'build – built – built.', categoryId: 'grammaire',
      prompt: 'What is the past participle of the verb “build”? (one word)', answer: { type: 'texte', accepted: ['built'] } }),
    theoryTest({ id: 'q-irreguliers', label: 'Irregular verbs', description: 'bring, keep and go are irregular; install and deploy are regular.', categoryId: 'grammaire',
      prompt: 'Select all the irregular verbs.', answer: { type: 'choix', options: ['bring', 'install', 'keep', 'deploy', 'go'], correct: [0, 2, 4] } }),
    theoryTest({ id: 'q-debug', label: 'Vocabulary: debug', description: 'To debug is to find and fix errors in code.', categoryId: 'vocabulaire', public: true,
      prompt: 'Which verb means “to find and fix errors in code”?', answer: { type: 'choix', options: ['compile', 'debug', 'deploy', 'commit'], correct: [1] } }),
    theoryTest({ id: 'q-bug', label: 'Vocabulary: bug', description: 'A bug is a mistake in a program.', categoryId: 'vocabulaire',
      prompt: 'In software, what is a “bug”?', answer: { type: 'choix', options: ['A mistake in a program', 'A type of network cable', 'A programming language', 'A backup copy'], correct: [0] } }),
    theoryTest({ id: 'q-preposition', label: 'Preposition after “responsible”', description: 'One is “responsible for” something.', categoryId: 'vocabulaire',
      prompt: 'Which sentence is correct?', answer: { type: 'choix', options: ['He is responsible of the database.', 'He is responsible for the database.', 'He is responsible to the database.', 'He is responsible about the database.'], correct: [1] } }),
    theoryTest({ id: 'q-upload', label: 'Opposite of “upload”', description: 'To download is to transfer from a remote machine to yours.', categoryId: 'vocabulaire',
      prompt: 'What is the opposite of “to upload” a file?', answer: { type: 'choix', options: ['download', 'update', 'upgrade', 'uninstall'], correct: [0] } }),
  ],
  recipe: { kind: 'theorie' },
}

export const bundle: AssessmentBundle = {
  assessment: {
    slug: 'anglais-grammaire-vocab', competencySlug: 'anglais-technique', kind: 'theorie', title: 'Anglais technique : grammaire et vocabulaire',
    maxAttempts: null, prerequisiteSlugs: [], transfer: false, sortOrder: 12,
  },
  versions: [version],
}
