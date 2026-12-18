import type { VersionContent } from '@/engine/types'
import { SEUIL, sqlTest } from '../helpers'
import type { AssessmentBundle } from '../types'

// Les lignes attendues ont été obtenues en exécutant la requête de référence
// (reference/correct/requete.sql) dans SQLite sur chaque jeu de données.
const SCHEMA = `CREATE TABLE clients (
    id INTEGER PRIMARY KEY,
    nom TEXT NOT NULL,
    ville TEXT NOT NULL
);
CREATE TABLE commandes (
    id INTEGER PRIMARY KEY,
    client_id INTEGER NOT NULL,
    montant INTEGER NOT NULL,
    date TEXT NOT NULL
);`

const version: VersionContent = {
  subject: `Écris une requête qui relie deux tables et conserve les clients sans commande. Seuil de réussite : ${SEUIL} sur 100, sans test critique en échec.`,
  objectives: ["Joindre deux tables sur une clé étrangère", "Choisir entre jointure interne et jointure externe", "Reconnaître une valeur NULL dans un résultat"],
  instructions: `Écris un fichier requete.sql qui contient une seule requête SELECT. La base contient deux tables :

    clients(id, nom, ville)
    commandes(id, client_id, montant, date)

commandes.client_id désigne clients.id. Une commande a toujours un montant entier.

Question : liste chaque client avec le montant de chacune de ses commandes (colonnes nom puis montant, avec ces noms exacts). Un client sans aucune commande doit apparaître une fois, avec un montant NULL. Trie par nom du client, puis par montant croissant. Les commandes dont le client n’existe pas ne doivent pas apparaître.

Ta requête est exécutée sur plusieurs jeux de données différents. N’écris ni INSERT, ni UPDATE, ni CREATE : seulement la requête.`,
  allowedResources: ['La documentation SQLite (sqlite.org/lang.html)', 'Tes notes de cours'],
  forbiddenResources: ['Une requête qui écrit en dur les valeurs attendues (non vérifié automatiquement : les tests cachés utilisent d’autres données)'],
  expectedFiles: ['requete.sql'],
  estimatedMinutes: 30,
  maxMinutes: null,
  rubric: [{"id": "fonc", "label": "Résultat attendu", "points": 50}, {"id": "limites", "label": "Cas limites", "points": 30}, {"id": "robustesse", "label": "Autres jeux de données", "points": 20}],
  threshold: SEUIL,
  tests: [
    sqlTest({ id: "jeu-1", label: "Clients et commandes", description: "Jeu visible : un client a deux commandes, un autre une seule, un dernier aucune.", categoryId: "fonc", weight: 2, critical: true, public: true, setupSql: "INSERT INTO clients (id, nom, ville) VALUES\n    (1, 'Alice', 'Paris'),\n    (2, 'Bob', 'Lyon'),\n    (3, 'Chloé', 'Paris');\nINSERT INTO commandes (id, client_id, montant, date) VALUES\n    (1, 1, 50, '2027-01-05'),\n    (2, 1, 20, '2027-01-09'),\n    (3, 2, 35, '2027-02-01');",
      columns: ["nom", "montant"], rows: [["Alice", 20], ["Alice", 50], ["Bob", 35], ["Chloé", null]] }),
    sqlTest({ id: "aucune-commande", label: "Aucun client n’a commandé", description: "Chaque client apparaît une fois avec un montant NULL.", categoryId: "limites", public: true, setupSql: "INSERT INTO clients (id, nom, ville) VALUES\n    (1, 'Zoé', 'Nice'),\n    (2, 'Alex', 'Lille');",
      columns: ["nom", "montant"], rows: [["Alex", null], ["Zoé", null]] }),
    sqlTest({ id: "commande-orpheline", label: "Commande sans client", description: "Une commande dont le client n’existe pas ne doit pas apparaître.", categoryId: "limites", setupSql: "INSERT INTO clients (id, nom, ville) VALUES\n    (1, 'Alice', 'Paris');\nINSERT INTO commandes (id, client_id, montant, date) VALUES\n    (1, 99, 500, '2027-03-01');",
      columns: ["nom", "montant"], rows: [["Alice", null]] }),
    sqlTest({ id: "jeu-2", label: "Autre jeu de données", description: "Plusieurs clients, montants dans le désordre, un client sans commande au milieu.", categoryId: "robustesse", setupSql: "INSERT INTO clients (id, nom, ville) VALUES\n    (1, 'Mina', 'Brest'),\n    (2, 'Karim', 'Nantes'),\n    (3, 'Anaïs', 'Lyon'),\n    (4, 'Jules', 'Paris');\nINSERT INTO commandes (id, client_id, montant, date) VALUES\n    (1, 1, 300, '2027-01-01'),\n    (2, 1, 100, '2027-01-02'),\n    (3, 4, 75, '2027-01-03'),\n    (4, 3, 10, '2027-01-04'),\n    (5, 1, 200, '2027-01-05'),\n    (6, 4, 75, '2027-01-06');",
      columns: ["nom", "montant"], rows: [["Anaïs", 10], ["Jules", 75], ["Jules", 75], ["Karim", null], ["Mina", 100], ["Mina", 200], ["Mina", 300]] }),
    sqlTest({ id: "jeu-3", label: "Montant nul et doublons", description: "Un montant de 0 est un montant, pas une absence de commande.", categoryId: "robustesse", setupSql: "INSERT INTO clients (id, nom, ville) VALUES\n    (1, 'Eli', 'Tours'),\n    (2, 'Dan', 'Metz');\nINSERT INTO commandes (id, client_id, montant, date) VALUES\n    (1, 1, 0, '2027-04-01'),\n    (2, 1, 0, '2027-04-02'),\n    (3, 2, 5, '2027-04-03');",
      columns: ["nom", "montant"], rows: [["Dan", 5], ["Eli", 0], ["Eli", 0]] }),
  ],
  recipe: { kind: 'sql', schemaSql: SCHEMA },
}

export const bundle: AssessmentBundle = {
  assessment: {
    slug: "sql-jointures", competencySlug: 'sql-requetes', kind: 'sql', title: "Jointures",
    maxAttempts: null, prerequisiteSlugs: [], transfer: false, sortOrder: 8,
  },
  versions: [version],
}
