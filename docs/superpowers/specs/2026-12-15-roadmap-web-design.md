# Roadmap 2027 — version site web : document de conception

Date : 15 décembre 2026 · Branche : `feat/site-web`

## 1. Intention

Roadmap 2027 est le centre de pilotage personnel d'Epaphrodite. Il sert à apprendre, à mener des projets informatiques et à décrocher un stage en France à partir de juin 2027. Une seule personne l'utilise, au quotidien.

Aujourd'hui, l'app existe en Android natif (Kotlin, Jetpack Compose, Room). Elle est remplacée par un **site web**, construit par Claude et utilisé par Epaphrodite. La présentation du projet, enregistrée dans `docs/presentation-roadmap-2027.md`, reste la référence fonctionnelle module par module. Quand elle ne précise pas un comportement, on se réfère au code Android. Ce document fixe la façon de la réaliser.

Le critère de réussite : Epaphrodite ouvre le site chaque jour, y voit quoi faire, coche ce qu'il a fait, et voit sa préparation 2027 avancer. Le produit doit être fiable et réellement utile plutôt qu'impressionnant mais creux.

## 2. Objectifs, non-objectifs, anti-objectifs

**Objectifs**
- Couvrir les 9 modules de la présentation : Dashboard, Tâches, Calendrier, Learning Roadmap, Project Lab, Internship Tracker, Analytics, Assistant IA, Paramètres.
- Local-first : toutes les données restent dans le navigateur, sans compte ni serveur, et le site fonctionne hors ligne.
- Export, import, sauvegarde et restauration en JSON, plus l'import des sauvegardes de l'app Android (Epaphrodite y a de vraies données).
- Accès quotidien sans rien lancer : le site est publié sur GitHub Pages et installable comme une application (PWA).
- Le design system réel de NOVA, avec un thème clair et un thème sombre.
- Une IA locale via Ollama, avec détection de disponibilité et des erreurs gérées proprement.
- Une distinction nette entre Epitech, l'apprentissage perso, les projets, les candidatures, les entretiens et le personnel.

**Non-objectifs (pour l'instant)**
- La synchronisation entre appareils, les comptes utilisateur et un serveur distant.
- Les applications desktop Linux et Windows natives (la PWA installable en tient lieu pour l'instant). L'architecture doit permettre de les emballer plus tard avec Tauri sans réécriture, mais elles ne sont pas livrées dans ce projet.
- Le maintien de l'app Android.

**Anti-objectifs (échec même si « ça marche »)**
- L'IA qui modifie des échéances ou des données importantes sans validation explicite.
- Des données personnelles envoyées à un service externe sans consentement visible.
- Une perte de données silencieuse : import qui écrase sans confirmation, ou absence de sauvegarde sans avertissement.
- Une identité visuelle inventée (par exemple noir + cyan) au lieu de celle de NOVA.
- Des écrans décoratifs sans fonction réelle, ou des données de démo factices présentées comme réelles.

## 3. Contraintes

- **Adresse unique :** les données IndexedDB sont liées à l'adresse exacte du site.
  - L'adresse d'usage réel est **`https://epaphrodite007.github.io/roadmap/`**, publiée par GitHub Actions à chaque push sur `main`.
  - Le site est une PWA : manifeste et service worker (vite-plugin-pwa), installable et utilisable hors ligne une fois chargé.
  - `npm run dev` ne sert qu'au développement. Sa base est séparée, et il ne faut pas y saisir de vraies données.
  - Seul le code est public. Les données ne quittent jamais le navigateur.

- Le site est un frontend uniquement (fichiers statiques), sans backend.
- Le stockage se fait dans IndexedDB, qui peut être effacé par le navigateur ou par l'utilisateur. D'où la demande de stockage persistant et le rappel d'export (§7).
- Ollama tourne sur `http://localhost:11434`. Pour qu'un site l'appelle depuis le navigateur, Ollama doit autoriser son origine : `OLLAMA_ORIGINS=https://epaphrodite007.github.io`. Le site doit expliquer ce réglage quand la connexion échoue. Une page HTTPS qui appelle `http://localhost` est acceptée par Chrome et Firefox, car localhost est considéré comme sûr. Le comportement réel est à vérifier au début de l'étape 3, en particulier les contrôles « Private Network Access » de Chrome.
- La langue de l'interface est le français. Les dates sont au format français, avec la semaine qui commence le lundi.
- La police est Inter, embarquée dans le site (pas de Google Fonts), pour fonctionner hors ligne.

## 4. Approches envisagées

| | Approche | Pour | Contre |
|---|---|---|---|
| **A (retenue)** | Site 100 % navigateur : React + Vite + TS, données dans IndexedDB, appel direct à Ollama | Local-first réel, aucun serveur à lancer, marche hors ligne, même stack que NOVA, emballable plus tard en desktop (Tauri) | Données fragiles si le navigateur est vidé (d'où l'export régulier) ; réglage `OLLAMA_ORIGINS` nécessaire |
| B | Site + petit serveur Node local + SQLite | Données dans un vrai fichier, accès à Ollama sans réglage | Serveur à lancer à chaque usage ; plus de site autonome |
| C | Repartir du code NOVA (Express + PostgreSQL + comptes) | Design déjà codé | Architecture serveur et comptes, contraire au local-first ; gros travail de retrait |

Epaphrodite a choisi **A**.

## 5. Choix techniques (appels de Claude, validés avec l'option A)

- **Framework :** React 19, Vite, TypeScript (strict), Tailwind CSS 4. C'est la stack de NOVA, ce qui permet de reprendre ses tokens et ses classes de composants.
- **Routage :** React Router, une URL par module (`/`, `/taches`, `/calendrier`, `/roadmap`, `/projets`, `/candidatures`, `/analytics`, `/assistant`, `/parametres`).
- **Données :** Dexie (au-dessus d'IndexedDB) avec `useLiveQuery`, pour que l'interface se mette à jour seule. Toute la logique métier passe par une couche `repository`. Les composants n'accèdent jamais directement à Dexie. Ce découpage permettra de changer de stockage pour la version desktop.
- **Validation :** Zod pour les formulaires et l'import JSON.
- **Dates :** date-fns, avec la locale `fr`.
- **Icônes :** lucide-react, comme NOVA.
- **Graphiques (étape 3) :** Recharts, avec les couleurs `--nova-chart-*`.
- **Tests :** Vitest pour la logique métier, plus Testing Library pour quelques composants clés.
- **Emplacement :** le site prend la place de l'app Android à la racine du repo `roadmap`. Tous les fichiers Android sont supprimés de l'arbre et restent dans l'historique Git (Gradle, Firebase et Gemini compris). Cela découle de la demande d'Epaphrodite de « changer complètement ».

- **Rappels :** uniquement dans l'app, via le badge de la barre du haut et une liste déroulante. Pas de notifications système. *(Appel de Claude.)*
- **Créneaux :** « Matin Epitech » s'applique du lundi au vendredi, « Soir perso » tous les jours. Les jours sont réglables dans les Paramètres, et un créneau ne crée jamais de conflit à lui seul. Seuls deux événements qui se chevauchent créent un conflit. *(Appel de Claude.)*

## 6. Design (repris de NOVA)

Source : `~/Project/nova/src/index.css` et `src/utils/themeEngine.ts`, lus le 15/12/2026.

- **Tokens :**
  - Couleurs, repris tels quels : `--canvas`, `--shell`, `--card`, `--ink`, `--ink-2`, `--ink-3`, `--line`, `--chip`, `--chip-2`, `--ok`, `--warn`, `--alert`.
  - Rayons : `--r-xl` 28, `--r-lg` 22, `--r-md` 16, `--r-sm` 12.
  - Ombres `--shadow` et `--pop`, courbe `--ease`.
  - L'accent est monochrome : l'action principale est `--ink` sur `--on-ink`.
- **Thèmes :** clair, sombre, et « gris-bleu » (le thème `current` de NOVA, visible sur les captures), plus une option « suivre le système ». Le thème est appliqué avant le rendu pour éviter le flash, comme le `theme-init.js` de NOVA.
- **Composants :** les équivalents des classes NOVA :
  - `.nova-card`, `.nova-inset`, `.nova-input` (pilule) ;
  - `.nova-btn-primary` et `.nova-btn-secondary` (pilules) ;
  - `.nova-segmented` ;
  - `.nova-page-title` (32 px, gras 800, interlettrage −0,035 em), `.nova-kicker`, `.nova-section-title`.
- **Structure :**
  - La coquille `.app-shell` est centrée, d'une largeur maximale de 1600 px, arrondie à 36 px.
  - La barre latérale fait 240 px. Ses entrées sont en pilule avec l'icône dans un cercle `--chip`, l'entrée active est inversée, et des compteurs apparaissent à droite.
  - La barre du haut contient le fil d'Ariane « ROADMAP / Page », le sélecteur de thème, les rappels et le bouton « + Ajout ».
  - Sur mobile, la barre latérale devient un tiroir.
- **Écart assumé :** NOVA utilise Plus Jakarta Sans. Roadmap 2027 utilise **Inter**, conformément à la présentation. Tout le reste suit NOVA.
- Les sélecteurs de couleur d'accent de NOVA (violet, océan…) ne sont pas repris. L'interface reste monochrome.

## 7. Données

Le modèle reprend celui de l'app Android (`Entities.kt`, `DomainEnums.kt`), qui couvre déjà tous les modules. Les identifiants sont des UUID (chaînes), pour faciliter l'import et l'export. Les dates sont en ISO 8601.

**Tables :**
- `goals`
- `skills`
- `modules`, pour les modules d'apprentissage : leçon lue, exercice validé, durée estimée.
- `projects`
- `milestones`
- `tasks`
- `subtasks`
- `events`, pour le calendrier : échéance ferme ou non, rappel, tâche liée.
- `applications`, pour les candidatures.
- `interviews`
- `workSessions`, pour le temps passé.
- `weeklyReviews`
- `aiMessages`
- `settings`, une ligne unique.

**Énumérations :** elles sont conservées avec leurs libellés français.
- Catégories : Epitech, Apprentissage personnel, Projets, Candidatures, Entretiens, Personnel.
- Priorités : Basse, Normale, Haute, Urgente.
- Statuts de tâche : À faire, En cours, En révision, Terminée.
- Statuts de projet : Idée, En cours, En pause, Terminé, Publié.
- Statuts de candidature : les 8 statuts de l'app Android.

**Contenu initial :** au premier lancement uniquement, la base est remplie avec le contenu de `InitialRoadmapSeed.kt`.
- Les 2 objectifs : consolidation déc. 2026 – mai 2027, et stage juin 2027.
- Les 9 compétences, avec leurs modules, exercices et critères de validation.

Ce n'est pas un contenu de démo : c'est le vrai programme de départ, modifiable ensuite.

**Paramètres :**
- Le prénom affiché.
- La date cible du stage (1er juin 2027 par défaut).
- Les créneaux « Matin Epitech » (09:00–12:30) et « Soir perso » (18:30–21:00).
- Le thème.
- L'URL et le modèle Ollama.
- La date du dernier export.

**Règles de progression :**
- Une compétence est validée uniquement par ses exercices (critère de l'app Android : « compétences socles validées uniquement par exercices »).
- Progression d'une compétence = exercices validés ÷ exercices de la compétence.
- « Préparation 2027 » = exercices validés ÷ total des exercices.
- Avancement d'un projet = jalons terminés ÷ jalons. Il est saisi à la main s'il n'y a aucun jalon.

**Sauvegarde :**
- *Export :* un fichier JSON versionné (`{ app, schemaVersion, exportedAt, data }`).
- *Import :* le fichier est validé avec Zod. Un aperçu indique le nombre d'éléments par type, puis une confirmation explicite remplace les données actuelles. Une sauvegarde automatique de l'état précédent est proposée en téléchargement juste avant.
- *Protection du stockage :* `navigator.storage.persist()` est demandé au premier lancement.
- *Rappel :* le Dashboard affiche un rappel si le dernier export date de plus de 7 jours.

**Migrations :** elles passent par les versions de schéma de Dexie. L'import accepte les anciennes versions du format web et les migre.

**Import des sauvegardes Android :** le format est celui de `BackupManager.kt` (`schemaVersion` 1, `exportedAtMillis`, identifiants numériques, clé `learningModules`, noms d'énumérations comme `A_FAIRE`).
- L'import est détecté automatiquement.
- Les identifiants numériques sont convertis en UUID, et toutes les clés étrangères sont reconstruites.
- Les dates en millisecondes sont converties en ISO.
- Les noms d'énumérations sont convertis vers les valeurs web.
- Les réglages Android sans équivalent (rôle visé, ville visée, notifications, consentement Gemini) sont ignorés. L'aperçu d'import les signale.
- Le même aperçu et la même confirmation que l'import normal s'appliquent.
- Epaphrodite doit d'abord exporter sa sauvegarde depuis l'app Android (Paramètres → Exporter) et la transférer sur son ordinateur.
- Les tests utilisent une sauvegarde Android générée à partir du code de `BackupManager.kt`.

## 8. Modules

Les comportements reprennent ceux de la présentation et de l'app Android.

- **Dashboard :**
  - Salutation avec la date.
  - Compte à rebours « J-xxx » avant la date cible.
  - Cartes : Préparation 2027 (%), Planning 7 jours, Tâches actives (et en retard), Candidatures (et entretiens).
  - Suggestions d'organisation calculées localement, sans IA : tâches en retard, conflits d'horaires entre événements, relances de candidature dues, prochain exercice à faire.
  - Tâches prioritaires du jour, à cocher, avec un ajout rapide.
  - Prochaines échéances, objectifs actifs, projets en cours, activité récente.
  - À partir de l'étape 3, une suggestion de l'assistant.
- **Tâches :**
  - Créer, modifier et supprimer, avec confirmation à la suppression.
  - Champs : priorité, statut, date de début et date limite, durée estimée, catégorie, sous-tâches, liens vers un objectif, un projet ou une compétence.
  - Vues liste et kanban par statut, filtres par catégorie, statut et priorité.
  - Une tâche est « en retard » si sa date limite est dépassée et qu'elle n'est pas terminée.
- **Calendrier :**
  - Vues jour, semaine et mois.
  - Les événements sont colorés par catégorie, et les tâches à date limite s'affichent aussi.
  - Les créneaux Epitech et perso apparaissent en fond.
  - Deux événements qui se chevauchent sont signalés comme conflit.
- **Learning Roadmap :**
  - Les compétences avec leur niveau actuel et cible (1 à 5), leurs modules, exercices et critère de validation.
  - On coche « leçon consultée » et « exercice validé ».
  - On peut ajouter et modifier des compétences et des modules.
- **Project Lab :**
  - Champs d'un projet : objectif, technologies, fonctionnalités, livrables, lien GitHub, statut, jalons, tâches liées, progression.
- **Internship Tracker :**
  - Champs d'une candidature : entreprise, secteur, lieu, poste, lien de l'offre, contact, date de candidature, statut, date de relance, notes, documents envoyés.
  - Entretiens liés, avec type, date, notes et résultat.
  - Vue pipeline par statut, et liste des relances à faire.
- **Analytics (étape 3) :**
  - Progression par compétence.
  - Tâches terminées par semaine.
  - Temps passé par catégorie, à partir des sessions de travail saisies via un chronomètre ou à la main sur une tâche.
  - Avancement des projets.
  - Entonnoir des candidatures.
  - Bilan hebdomadaire : points forts, blocages, focus de la semaine suivante, avec un résumé IA optionnel.
- **Assistant IA (étape 3) :** voir §9.
- **Paramètres :**
  - Thème, prénom, date cible, créneaux.
  - Configuration de l'IA (URL Ollama, choix du modèle parmi ceux installés, test de connexion).
  - Export, import, et suppression de toutes les données, avec une double confirmation.

## 9. Intelligence artificielle

- **Fournisseurs :** une interface `AiProvider` commune (`isAvailable()`, `listModels()`, `chat(messages)`, avec streaming). La première implémentation est Ollama (`/api/tags`, `/api/chat`).
- **Détection :** la disponibilité est vérifiée à l'ouverture de l'assistant et dans les Paramètres. Si Ollama ne répond pas, un message clair s'affiche (Ollama non lancé, ou origine non autorisée), avec la commande à utiliser. Le reste du site fonctionne normalement.
- **Contexte envoyé :** un résumé construit localement (objectifs, tâches actives et en retard, progression, prochaines échéances, créneaux), affichable par l'utilisateur.
- **Actions proposées :** l'IA peut renvoyer des propositions structurées : créer des tâches, déplacer une échéance, planifier un créneau. Elles s'affichent sous forme de cartes « Accepter / Ignorer ». Rien n'est écrit sans un clic sur « Accepter ».
- **Raccourcis :** construire un plan d'apprentissage, transformer un objectif en tâches, proposer ma semaine, analyser mes retards, proposer des exercices, préparer un entretien technique, faire le bilan de la semaine.
- **Fournisseur externe :** il est prévu par l'interface, mais il n'est pas livré dans ce projet. Il sera ajouté plus tard, désactivé par défaut, avec un consentement visible à chaque envoi.

## 10. Découpage en étapes

Chaque étape est livrée utilisable et testée.

1. **Socle :**
   - Projet Vite + TS + Tailwind, et suppression de l'app Android.
   - Design NOVA (tokens, thèmes, coquille, barre latérale, barre du haut, composants).
   - Base Dexie, couche repository, contenu initial.
   - Dashboard (sans IA), Tâches, Learning Roadmap.
   - Paramètres avec export et import, y compris l'import Android.
   - PWA et publication sur GitHub Pages.
2. **Organisation :** Calendrier, Project Lab, Internship Tracker, ajout rapide global, rappels dans la barre du haut.
3. **Pilotage :** sessions de travail et chronomètre, Analytics, bilans hebdomadaires, Assistant IA (Ollama) avec actions à valider.

## 11. Laissé au builder

- L'organisation précise des dossiers et des composants.
- Le détail des formulaires (modale ou panneau latéral), dans le style NOVA.
- Les micro-animations, sobres comme dans NOVA.
- Le format exact des propositions d'actions IA, à condition qu'elles soient validées par schéma avant affichage.
- La stratégie de cache du service worker. Les mises à jour du site doivent s'appliquer sans perdre de données ; une invite « nouvelle version » est acceptable.
