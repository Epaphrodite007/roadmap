import type { VersionContent } from '@/engine/types'
import { SEUIL, sqlTest } from '../helpers'
import type { AssessmentBundle } from '../types'

// Les lignes attendues ont été obtenues en exécutant la requête de référence
// (reference/correct/requete.sql) dans SQLite sur chaque jeu de données.
const SCHEMA = `CREATE TABLE produits (
    id INTEGER PRIMARY KEY,
    nom TEXT NOT NULL,
    categorie TEXT NOT NULL,
    prix INTEGER NOT NULL,
    stock INTEGER NOT NULL
);`

const version: VersionContent = {
  subject: `Écris une requête SELECT avec un filtre sur plusieurs conditions et un tri sur deux colonnes. Seuil de réussite : ${SEUIL} sur 100, sans test critique en échec.`,
  objectives: ["Sélectionner des colonnes précises", "Combiner des conditions avec WHERE et AND", "Trier avec ORDER BY sur plusieurs colonnes, croissant et décroissant"],
  instructions: `Écris un fichier requete.sql qui contient une seule requête SELECT (un point-virgule final est permis). La base contient la table :

    produits(id, nom, categorie, prix, stock)

prix et stock sont des entiers.

Question : renvoie le nom et le prix (colonnes nom puis prix, avec ces noms exacts) des produits de la catégorie 'livre' dont le prix est supérieur ou égal à 10 et dont le stock est strictement positif. Trie du prix le plus élevé au plus faible ; à prix égal, par nom dans l’ordre alphabétique croissant.

Ta requête est exécutée sur plusieurs jeux de données différents. N’écris ni INSERT, ni UPDATE, ni CREATE : seulement la requête.`,
  allowedResources: ['La documentation SQLite (sqlite.org/lang.html)', 'Tes notes de cours'],
  forbiddenResources: ['Une requête qui écrit en dur les valeurs attendues (non vérifié automatiquement : les tests cachés utilisent d’autres données)'],
  expectedFiles: ['requete.sql'],
  estimatedMinutes: 20,
  maxMinutes: null,
  rubric: [{"id": "fonc", "label": "Résultat attendu", "points": 50}, {"id": "limites", "label": "Cas limites", "points": 30}, {"id": "robustesse", "label": "Autres jeux de données", "points": 20}],
  threshold: SEUIL,
  tests: [
    sqlTest({ id: "jeu-1", label: "Livres à 10 € ou plus, en stock", description: "Jeu de données visible : filtre sur la catégorie, le prix et le stock, tri sur deux colonnes.", categoryId: "fonc", weight: 2, critical: true, public: true, setupSql: "INSERT INTO produits (id, nom, categorie, prix, stock) VALUES\n    (1, 'Algorithmique', 'livre', 45, 3),\n    (2, 'Clavier', 'accessoire', 30, 10),\n    (3, 'Python pour tous', 'livre', 25, 0),\n    (4, 'Réseaux', 'livre', 25, 5),\n    (5, 'Bash', 'livre', 9, 4),\n    (6, 'Linux', 'livre', 25, 2),\n    (7, 'Souris', 'accessoire', 15, 7);",
      columns: ["nom", "prix"], rows: [["Algorithmique", 45], ["Linux", 25], ["Réseaux", 25]] }),
    sqlTest({ id: "aucun-resultat", label: "Aucun produit ne convient", description: "Résultat vide : les colonnes doivent quand même être nom et prix.", categoryId: "limites", public: true, setupSql: "INSERT INTO produits (id, nom, categorie, prix, stock) VALUES\n    (1, 'Clavier', 'accessoire', 30, 10),\n    (2, 'Mini guide', 'livre', 9, 5),\n    (3, 'Atlas', 'livre', 40, 0);",
      columns: ["nom", "prix"], rows: [] }),
    sqlTest({ id: "frontiere-prix-stock", label: "Frontières du prix et du stock", description: "Prix égal à 10 (inclus) et stock égal à 1 (inclus), stock 0 exclu.", categoryId: "limites", setupSql: "INSERT INTO produits (id, nom, categorie, prix, stock) VALUES\n    (1, 'Dix', 'livre', 10, 1),\n    (2, 'Neuf', 'livre', 9, 50),\n    (3, 'Onze', 'livre', 11, 1),\n    (4, 'Dix bis', 'livre', 10, 2),\n    (5, 'Rupture', 'livre', 10, 0);",
      columns: ["nom", "prix"], rows: [["Onze", 11], ["Dix", 10], ["Dix bis", 10]] }),
    sqlTest({ id: "jeu-2", label: "Autre jeu de données", description: "Noms accentués et égalités de prix : le tri par nom départage.", categoryId: "robustesse", setupSql: "INSERT INTO produits (id, nom, categorie, prix, stock) VALUES\n    (1, 'Zèbre', 'livre', 20, 1),\n    (2, 'Atlas', 'livre', 20, 4),\n    (3, 'Mouse', 'accessoire', 20, 4),\n    (4, 'Bête', 'livre', 20, 2),\n    (5, 'Cartes', 'livre', 60, 9),\n    (6, 'Dés', 'jeu', 12, 5),\n    (7, 'Échecs', 'livre', 12, 1);",
      columns: ["nom", "prix"], rows: [["Cartes", 60], ["Atlas", 20], ["Bête", 20], ["Zèbre", 20], ["Échecs", 12]] }),
    sqlTest({ id: "jeu-3", label: "Jeu de données plus grand", description: "Dix produits, plusieurs catégories.", categoryId: "robustesse", setupSql: "INSERT INTO produits (id, nom, categorie, prix, stock) VALUES\n    (1, 'A1', 'livre', 11, 1),\n    (2, 'A2', 'livre', 12, 1),\n    (3, 'A3', 'livre', 13, 1),\n    (4, 'B1', 'jeu', 50, 1),\n    (5, 'B2', 'jeu', 60, 1),\n    (6, 'C1', 'livre', 100, 0),\n    (7, 'C2', 'livre', 99, 7),\n    (8, 'C3', 'accessoire', 99, 7),\n    (9, 'D1', 'livre', 10, 10),\n    (10, 'D2', 'livre', 9, 10);",
      columns: ["nom", "prix"], rows: [["C2", 99], ["A3", 13], ["A2", 12], ["A1", 11], ["D1", 10]] }),
  ],
  recipe: { kind: 'sql', schemaSql: SCHEMA },
}

export const bundle: AssessmentBundle = {
  assessment: {
    slug: "sql-select", competencySlug: 'sql-requetes', kind: 'sql', title: "SELECT, WHERE et ORDER BY",
    maxAttempts: null, prerequisiteSlugs: [], transfer: false, sortOrder: 7,
  },
  versions: [version],
}
