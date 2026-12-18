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
  subject: `Écris une requête qui regroupe des lignes, calcule un nombre et une somme, filtre sur le résultat du regroupement et trie. Seuil de réussite : ${SEUIL} sur 100, sans test critique en échec.`,
  objectives: ["Regrouper avec GROUP BY", "Utiliser COUNT et SUM", "Filtrer un regroupement avec HAVING (et non WHERE)", "Trier sur une colonne calculée"],
  instructions: `Écris un fichier requete.sql qui contient une seule requête SELECT. La base contient deux tables :

    clients(id, nom, ville)
    commandes(id, client_id, montant, date)

commandes.client_id désigne clients.id. Les noms de clients sont tous différents.

Question : pour chaque client qui a passé au moins 2 commandes, renvoie son nom (colonne nom), son nombre de commandes (colonne nb) et le total de ses montants (colonne total), avec ces noms exacts de colonnes. Trie par total décroissant ; à total égal, par nom croissant. Les clients qui ont moins de 2 commandes ne sont pas listés.

Ta requête est exécutée sur plusieurs jeux de données différents. N’écris ni INSERT, ni UPDATE, ni CREATE : seulement la requête.`,
  allowedResources: ['La documentation SQLite (sqlite.org/lang.html)', 'Tes notes de cours'],
  forbiddenResources: ['Une requête qui écrit en dur les valeurs attendues (non vérifié automatiquement : les tests cachés utilisent d’autres données)'],
  expectedFiles: ['requete.sql'],
  estimatedMinutes: 40,
  maxMinutes: null,
  rubric: [{"id": "fonc", "label": "Résultat attendu", "points": 50}, {"id": "limites", "label": "Cas limites", "points": 30}, {"id": "robustesse", "label": "Autres jeux de données", "points": 20}],
  threshold: SEUIL,
  tests: [
    sqlTest({ id: "jeu-1", label: "Clients fidèles", description: "Jeu visible : deux clients ont au moins deux commandes, les autres non.", categoryId: "fonc", weight: 2, critical: true, public: true, setupSql: "INSERT INTO clients (id, nom, ville) VALUES\n    (1, 'Alice', 'Paris'),\n    (2, 'Bob', 'Lyon'),\n    (3, 'Chloé', 'Paris'),\n    (4, 'David', 'Nice');\nINSERT INTO commandes (id, client_id, montant, date) VALUES\n    (1, 1, 50, '2027-01-05'),\n    (2, 1, 20, '2027-01-09'),\n    (3, 2, 35, '2027-02-01'),\n    (4, 3, 10, '2027-02-02'),\n    (5, 3, 15, '2027-02-03'),\n    (6, 3, 40, '2027-02-04');",
      columns: ["nom", "nb", "total"], rows: [["Alice", 2, 70], ["Chloé", 3, 65]] }),
    sqlTest({ id: "personne", label: "Personne n’a deux commandes", description: "Résultat vide : les colonnes doivent quand même être nom, nb et total.", categoryId: "limites", public: true, setupSql: "INSERT INTO clients (id, nom, ville) VALUES\n    (1, 'Alice', 'Paris'),\n    (2, 'Bob', 'Lyon');\nINSERT INTO commandes (id, client_id, montant, date) VALUES\n    (1, 1, 50, '2027-01-05'),\n    (2, 2, 35, '2027-02-01');",
      columns: ["nom", "nb", "total"], rows: [] }),
    sqlTest({ id: "exactement-deux", label: "Exactement deux commandes", description: "Le seuil de 2 est inclus ; un client sans commande est absent.", categoryId: "limites", setupSql: "INSERT INTO clients (id, nom, ville) VALUES\n    (1, 'Léa', 'Metz'),\n    (2, 'Omar', 'Metz'),\n    (3, 'Paul', 'Metz');\nINSERT INTO commandes (id, client_id, montant, date) VALUES\n    (1, 1, 5, '2027-05-01'),\n    (2, 1, 7, '2027-05-02'),\n    (3, 2, 100, '2027-05-03');",
      columns: ["nom", "nb", "total"], rows: [["Léa", 2, 12]] }),
    sqlTest({ id: "egalite-total", label: "Totaux égaux", description: "À total égal, le tri se fait par nom croissant.", categoryId: "robustesse", setupSql: "INSERT INTO clients (id, nom, ville) VALUES\n    (1, 'Zoé', 'Lille'),\n    (2, 'Aline', 'Lille'),\n    (3, 'Marc', 'Lille');\nINSERT INTO commandes (id, client_id, montant, date) VALUES\n    (1, 1, 30, '2027-06-01'),\n    (2, 1, 20, '2027-06-02'),\n    (3, 2, 25, '2027-06-03'),\n    (4, 2, 25, '2027-06-04'),\n    (5, 3, 1, '2027-06-05'),\n    (6, 3, 1, '2027-06-06'),\n    (7, 3, 1, '2027-06-07');",
      columns: ["nom", "nb", "total"], rows: [["Aline", 2, 50], ["Zoé", 2, 50], ["Marc", 3, 3]] }),
    sqlTest({ id: "jeu-3", label: "Autre jeu de données", description: "Plus de clients, plus de commandes, un client sans commande.", categoryId: "robustesse", setupSql: "INSERT INTO clients (id, nom, ville) VALUES\n    (1, 'Ines', 'Pau'),\n    (2, 'Hugo', 'Pau'),\n    (3, 'Sam', 'Pau'),\n    (4, 'Tess', 'Pau'),\n    (5, 'Vic', 'Pau');\nINSERT INTO commandes (id, client_id, montant, date) VALUES\n    (1, 1, 120, '2027-07-01'),\n    (2, 1, 80, '2027-07-02'),\n    (3, 1, 50, '2027-07-03'),\n    (4, 2, 400, '2027-07-04'),\n    (5, 4, 10, '2027-07-05'),\n    (6, 4, 10, '2027-07-06'),\n    (7, 5, 999, '2027-07-07');",
      columns: ["nom", "nb", "total"], rows: [["Ines", 3, 250], ["Tess", 2, 20]] }),
  ],
  recipe: { kind: 'sql', schemaSql: SCHEMA },
}

export const bundle: AssessmentBundle = {
  assessment: {
    slug: "sql-agregations", competencySlug: 'sql-requetes', kind: 'sql', title: "Agrégations et GROUP BY",
    maxAttempts: null, prerequisiteSlugs: [], transfer: false, sortOrder: 9,
  },
  versions: [version],
}
