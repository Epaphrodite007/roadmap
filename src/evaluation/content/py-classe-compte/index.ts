import type { VersionContent } from '@/engine/types'
import { SEUIL, execTest } from '../helpers'
import type { AssessmentBundle } from '../types'
import harness from './support/harness.py?raw'

const version: VersionContent = {
  subject: `Écris une petite classe Compte (compte bancaire) avec un état, des méthodes, une propriété en lecture seule et une exception propre. Seuil de réussite : ${SEUIL} sur 100, sans test critique en échec.`,
  objectives: [
    'Écrire une classe avec __init__, des attributs et des méthodes',
    'Exposer un attribut en lecture seule avec @property',
    'Valider les arguments et lever des exceptions adaptées',
    'Définir une exception personnalisée',
  ],
  instructions: `Écris un module compte.py qui définit :

FondsInsuffisants : une exception (elle hérite d’Exception).

Compte(titulaire, solde=0) : une classe. Les montants sont des entiers (euros).
- Le titulaire est lisible par l’attribut titulaire.
- solde est une propriété en lecture seule : lire compte.solde renvoie le solde, y affecter une valeur lève AttributeError.
- deposer(montant) ajoute montant au solde ; retirer(montant) l’enlève.
- Un montant inférieur ou égal à 0 lève ValueError, pour le dépôt comme pour le retrait, et ne change pas le solde.
- retirer d’un montant supérieur au solde lève FondsInsuffisants et ne change pas le solde. Retirer exactement le solde est permis.
- Un solde initial négatif lève ValueError dans __init__.
- str(compte) renvoie « <titulaire> : <solde> EUR », par exemple « Alice : 10 EUR ».

Le harness (harness.py) crée le compte à partir de ses arguments, puis exécute les commandes lues sur l’entrée standard (deposer, retirer, solde, afficher, titulaire, affecter). Il affiche le nom du type de chaque exception levée. N’écris pas de code qui s’exécute à l’import.`,
  allowedResources: ['La documentation Python sur les classes et @property (docs.python.org/fr)', 'Tes notes de cours'],
  forbiddenResources: ['dataclasses (à respecter : non vérifié automatiquement)', 'Code qui lit l’entrée standard ou affiche quoi que ce soit à l’import'],
  expectedFiles: ['compte.py'],
  estimatedMinutes: 45,
  maxMinutes: null,
  rubric: [
    { id: 'fonc', label: 'Fonctionnement', points: 50 },
    { id: 'limites', label: 'Cas limites', points: 25 },
    { id: 'erreurs', label: 'Gestion des erreurs', points: 25 },
  ],
  threshold: SEUIL,
  tests: [
    execTest({ id: 'depot-retrait', label: 'Dépôt puis retrait', description: '100 + 50 − 30 = 120.', categoryId: 'fonc', weight: 2, critical: true, public: true, argv: ['Alice', '100'], stdin: 'deposer 50\nretirer 30\nsolde\n', expectStdout: '120\n' }),
    execTest({ id: 'afficher', label: 'str(compte)', description: 'Format « Alice : 10 EUR ».', categoryId: 'fonc', public: true, argv: ['Alice', '10'], stdin: 'afficher\n', expectStdout: 'Alice : 10 EUR\n' }),
    execTest({ id: 'solde-defaut', label: 'Solde initial par défaut', description: 'Sans solde fourni, le compte démarre à 0.', categoryId: 'fonc', argv: ['Bob'], stdin: 'solde\ntitulaire\n', expectStdout: '0\nBob\n' }),
    execTest({ id: 'retrait-exact', label: 'Retirer exactement le solde', description: 'Le solde tombe à 0.', categoryId: 'limites', public: true, argv: ['Lou', '50'], stdin: 'retirer 50\nsolde\n', expectStdout: '0\n' }),
    execTest({ id: 'depot-un', label: 'Dépôt minimal', description: 'Un euro est un montant valide.', categoryId: 'limites', argv: ['Lou', '0'], stdin: 'deposer 1\nsolde\n', expectStdout: '1\n' }),
    execTest({ id: 'operations-enchainees', label: 'Opérations enchaînées', description: 'Plusieurs opérations de suite.', categoryId: 'limites', argv: ['Zoe', '10'], stdin: 'deposer 5\nretirer 7\ndeposer 100\nretirer 8\nsolde\nafficher\n', expectStdout: '100\nZoe : 100 EUR\n' }),
    execTest({ id: 'retrait-trop-grand', label: 'Retrait supérieur au solde', description: 'Lève FondsInsuffisants et laisse le solde intact.', categoryId: 'erreurs', weight: 2, critical: true, public: true, argv: ['Al', '10'], stdin: 'retirer 11\nsolde\n', expectStdout: 'FondsInsuffisants\n10\n' }),
    execTest({ id: 'depot-negatif', label: 'Dépôt négatif', description: 'Lève ValueError, solde intact.', categoryId: 'erreurs', public: true, argv: ['Al', '10'], stdin: 'deposer -5\nsolde\n', expectStdout: 'ValueError\n10\n' }),
    execTest({ id: 'retrait-zero', label: 'Retrait nul', description: 'Lève ValueError.', categoryId: 'erreurs', argv: ['Al', '10'], stdin: 'retirer 0\nsolde\n', expectStdout: 'ValueError\n10\n' }),
    execTest({ id: 'solde-initial-negatif', label: 'Solde initial négatif', description: 'Lève ValueError à la création.', categoryId: 'erreurs', argv: ['Al', '-5'], stdin: '', expectStdout: 'ValueError\n' }),
    execTest({ id: 'solde-lecture-seule', label: 'Solde en lecture seule', description: 'Affecter compte.solde lève AttributeError.', categoryId: 'erreurs', argv: ['Al', '10'], stdin: 'affecter 99\nsolde\n', expectStdout: 'AttributeError\n10\n' }),
  ],
  recipe: { kind: 'python', support: [{ name: 'harness.py', content: harness }] },
}

export const bundle: AssessmentBundle = {
  assessment: {
    slug: 'py-classe-compte', competencySlug: 'py-objet', kind: 'python', title: 'Classe Compte',
    maxAttempts: null, prerequisiteSlugs: [], transfer: false, sortOrder: 6,
  },
  versions: [version],
}
