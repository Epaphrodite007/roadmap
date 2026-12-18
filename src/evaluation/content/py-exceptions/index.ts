import type { VersionContent } from '@/engine/types'
import { SEUIL, execTest } from '../helpers'
import type { AssessmentBundle } from '../types'
import harness from './support/harness.py?raw'

const version: VersionContent = {
  subject: `Écris des fonctions qui signalent les erreurs avec les bonnes exceptions et les bons messages, dont une exception personnalisée. Le type de l’exception levée et son message sont vérifiés. Seuil de réussite : ${SEUIL} sur 100, sans test critique en échec.`,
  objectives: [
    'Lever une exception adaptée avec un message précis',
    'Intercepter une exception et la remplacer par une autre',
    'Définir une exception personnalisée qui hérite de ValueError',
    'Analyser un petit format texte ligne par ligne',
  ],
  instructions: `Écris un module calcul.py. Le harness (harness.py) l’importe, appelle tes fonctions et affiche soit le résultat, soit « Type: message » pour une exception levée. N’écris pas de code qui s’exécute à l’import.

diviser(a, b) : renvoie a / b. Si b vaut 0, lève ValueError avec le message exact « diviseur nul ».

convertir_entier(texte) : renvoie int(texte). Si texte n’est pas un entier valide, lève ValueError avec le message « entier invalide: » suivi d’un espace puis du texte reçu, par exemple « entier invalide: abc ». Il ne doit pas rester de contexte d’exception inutile : écris « raise … from None ».

ConfigError : une classe d’exception qui hérite de ValueError.

lire_config(contenu) : analyse un texte de configuration, une ligne « clé=valeur » par ligne, et renvoie un dictionnaire {clé: valeur}. Espaces autour de la clé et de la valeur retirés. Les lignes vides et les lignes qui commencent par # (après retrait des espaces) sont ignorées. Une ligne sans signe « = », ou dont la clé est vide, lève ConfigError avec le message « ligne N invalide » où N est le numéro de la ligne, en comptant à partir de 1.

Exemples : diviser(6, 3) vaut 2.0 ; lire_config("hote=localhost\\nport=8080") vaut {"hote": "localhost", "port": "8080"}.`,
  allowedResources: ['La documentation Python sur les exceptions (docs.python.org/fr)', 'Tes notes de cours'],
  forbiddenResources: ['Bibliothèques de configuration (configparser) (à respecter : non vérifié automatiquement)', 'Code qui lit l’entrée standard ou affiche quoi que ce soit à l’import'],
  expectedFiles: ['calcul.py'],
  estimatedMinutes: 45,
  maxMinutes: null,
  rubric: [
    { id: 'fonc', label: 'Fonctionnement', points: 40 },
    { id: 'limites', label: 'Cas limites', points: 20 },
    { id: 'erreurs', label: 'Gestion des erreurs', points: 40 },
  ],
  threshold: SEUIL,
  tests: [
    execTest({ id: 'diviser-normal', label: 'diviser(6, 3)', description: 'Division réelle : 2.0.', categoryId: 'fonc', weight: 2, critical: true, public: true, argv: ['diviser', '6', '3'], expectStdout: '2.0\n' }),
    execTest({ id: 'entier-valide', label: 'convertir_entier("42")', description: 'Renvoie l’entier 42.', categoryId: 'fonc', public: true, argv: ['entier', '42'], expectStdout: '42\n' }),
    execTest({ id: 'config-simple', label: 'lire_config simple', description: 'Deux lignes clé=valeur.', categoryId: 'fonc', stdin: 'hote=localhost\nport=8080\n', argv: ['config'], expectStdout: '{"hote": "localhost", "port": "8080"}\n' }),
    execTest({ id: 'diviser-reel', label: 'diviser(7, 2)', description: 'Résultat non entier : 3.5.', categoryId: 'limites', public: true, argv: ['diviser', '7', '2'], expectStdout: '3.5\n' }),
    execTest({ id: 'entier-negatif', label: 'convertir_entier("-7")', description: 'Entier négatif.', categoryId: 'limites', argv: ['entier', '-7'], expectStdout: '-7\n' }),
    execTest({ id: 'config-commentaires', label: 'lire_config : commentaires et espaces', description: 'Lignes vides, commentaires et espaces autour de = ignorés.', categoryId: 'limites', stdin: '# commentaire\n\nmode = prod  \n', argv: ['config'], expectStdout: '{"mode": "prod"}\n' }),
    execTest({ id: 'config-vide', label: 'lire_config("")', description: 'Texte vide : dictionnaire vide.', categoryId: 'limites', argv: ['config'], expectStdout: '{}\n' }),
    execTest({ id: 'diviser-zero', label: 'diviser(1, 0)', description: 'Lève ValueError « diviseur nul ».', categoryId: 'erreurs', weight: 2, critical: true, public: true, argv: ['diviser', '1', '0'], expectStdout: 'ValueError: diviseur nul\n' }),
    execTest({ id: 'entier-invalide', label: 'convertir_entier("abc")', description: 'Lève ValueError « entier invalide: abc ».', categoryId: 'erreurs', public: true, argv: ['entier', 'abc'], expectStdout: 'ValueError: entier invalide: abc\n' }),
    execTest({ id: 'entier-decimal', label: 'convertir_entier("3.5")', description: 'Un décimal n’est pas un entier.', categoryId: 'erreurs', argv: ['entier', '3.5'], expectStdout: 'ValueError: entier invalide: 3.5\n' }),
    execTest({ id: 'config-sans-egal', label: 'lire_config : ligne sans =', description: 'Lève ConfigError « ligne 2 invalide ».', categoryId: 'erreurs', stdin: 'a=1\nsans egal\n', argv: ['config'], expectStdout: 'ConfigError: ligne 2 invalide\n' }),
    execTest({ id: 'config-cle-vide', label: 'lire_config : clé vide', description: 'Lève ConfigError « ligne 1 invalide ».', categoryId: 'erreurs', stdin: '=valeur\n', argv: ['config'], expectStdout: 'ConfigError: ligne 1 invalide\n' }),
    execTest({ id: 'config-hierarchie', label: 'ConfigError hérite de ValueError', description: 'On peut intercepter ConfigError avec except ValueError.', categoryId: 'erreurs', argv: ['hierarchie'], expectStdout: 'True\n' }),
  ],
  recipe: { kind: 'python', support: [{ name: 'harness.py', content: harness }] },
}

export const bundle: AssessmentBundle = {
  assessment: {
    slug: 'py-exceptions', competencySlug: 'py-bases', kind: 'python', title: 'Exceptions et validation',
    maxAttempts: null, prerequisiteSlugs: [], transfer: false, sortOrder: 5,
  },
  versions: [version],
}
