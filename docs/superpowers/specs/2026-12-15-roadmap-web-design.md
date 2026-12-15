# Roadmap 2027 — version site web : document de conception (v2)

Date : 15 décembre 2026 · Branche : `feat/site-web`

**Références d'Epaphrodite :**
- `docs/presentation-roadmap-2027.md` : les modules et le fonctionnement attendu.
- `docs/parcours-precharge.md` : son profil, son programme, sa feuille de route et les données à précharger.
- `docs/contenu-initial.md` : le contenu concret à précharger, rédigé par Claude à partir du parcours, **à relire par Epaphrodite**.

**Changements de la v2 par rapport à la v1 :**
- Synchronisation entre appareils (§4, §7). Epaphrodite l'a demandée explicitement le 15/12 (« les mêmes données sur tous les appareils »). Elle remplace la phrase de la présentation selon laquelle la synchronisation n'était pas une exigence initiale.
- Données initiales reprises du parcours (§8).
- Modèle de données enrichi : niveaux de maîtrise, leçons, dépendances, phases, reports de tâches (§7).

## 1. Intention

Roadmap 2027 est le centre de pilotage personnel d'Epaphrodite. Il est étudiant en 2e année de droit (FADESP, Université d'Abomey-Calavi) et à Epitech Bénin. Il vise un **stage informatique en France** qui commence en juin 2027, dure au moins 4 mois (5 de préférence) et se termine au plus tard en décembre 2027. Les candidatures commencent en février 2027.

Le site remplace l'app Android. Claude le construit, Epaphrodite l'utilise chaque jour depuis **n'importe quel navigateur et n'importe quel appareil, avec les mêmes données partout**.

**Critère de réussite :** à la première ouverture, Epaphrodite voit déjà son parcours réel. Il sait quoi apprendre aujourd'hui, pourquoi, comment le travailler et ce que ça apporte à son objectif de stage. Ensuite, il coche des réalisations concrètes et voit sa préparation avancer. Ce n'est pas une coquille vide.

## 2. Objectifs, non-objectifs, anti-objectifs

**Objectifs**
- **Les 9 modules :** Dashboard, Tâches, Calendrier, Learning Roadmap, Project Lab, Internship Tracker, Analytics, Assistant IA, Paramètres.
- **Données préchargées :** le parcours complet d'Epaphrodite est chargé dès la création, avec de vraies relations entre ses éléments (§8).
- **Même données partout :** les données sont synchronisées entre tous ses appareils. Le site fonctionne hors ligne et synchronise au retour du réseau.
- **Ouverture depuis n'importe quel navigateur :** à son adresse, et installable comme une application (PWA).
- **Sauvegarde :** export, import et restauration en JSON, plus l'import des sauvegardes de l'app Android.
- **Design :** le design system réel de NOVA, avec la police Inter et des thèmes clair, sombre et gris-bleu.
- **IA :** l'IA locale via Ollama, avec un assistant qui exploite tout le parcours (§10).
- **Catégories :** une séparation nette entre Epitech, l'apprentissage perso, les projets, les candidatures, les entretiens et le personnel.

**Non-objectifs (pour l'instant)**
- Les applications desktop natives. La PWA, installable sous Linux et Windows depuis Chrome ou Edge (icône, fenêtre dédiée), couvre la demande « Desktop Linux et Windows » pour l'instant. Tauri pourra venir plus tard sans réécriture. *(Appel de Claude.)*
- Plusieurs utilisateurs ou le partage de données. Il n'y a qu'un seul compte, celui d'Epaphrodite.
- Le fournisseur d'IA externe. Il est prévu dans l'architecture mais livré plus tard (§10).
- Le maintien de l'app Android.

**Anti-objectifs (échec même si « ça marche »)**
- L'IA ou la synchronisation qui modifie une échéance ou une donnée importante sans validation explicite.
- Des données personnelles envoyées à un service d'IA externe sans consentement visible. La synchronisation vers sa propre base n'est pas un service d'IA : elle est choisie explicitement et protégée par son compte.
- Une perte de données silencieuse : un import qui écrase sans confirmation, un conflit de synchronisation résolu en perdant une modification sans trace, ou une absence de sauvegarde sans avertissement.
- Des entreprises, offres, candidatures ou entretiens inventés. Une compétence marquée « maîtrisée » sans évaluation.
- Des centaines de tâches artificielles.
- Une identité visuelle inventée (par exemple noir + cyan) au lieu de celle de NOVA.

## 3. Contraintes

- **Confidentialité (choix d'Epaphrodite, 15/12) :** le repo `roadmap` passe en **privé**, et le site est publié depuis ce repo privé par **Vercel** (plan Hobby gratuit). Rien de personnel n'est public : ni le code, ni les données de départ, ni les documents. *(Vercel plutôt que Cloudflare Pages : appel de Claude, outillage disponible.)*
  - Avant tout push contenant des données personnelles, le repo doit être privé. C'est Epaphrodite qui le passe en privé, ou Claude avec son accord explicite au moment de le faire.
  - Epaphrodite connecte lui-même son compte GitHub à Vercel.
- **Adresse unique :** l'adresse Vercel de production (par exemple `https://roadmap-2027.vercel.app`, nom exact à la création), publiée à chaque push sur `main`. Elle peut changer sans perte de données, puisque les données sont dans Supabase.
  - Le site est une PWA (vite-plugin-pwa).
  - `npm run dev` ne sert qu'au développement, avec une base locale séparée et un projet de synchronisation de test, jamais la vraie base.
- **Site statique :** il n'y a pas de serveur à nous. La synchronisation passe par un service géré (§4).
- **Ollama** tourne sur le PC (`http://localhost:11434`).
  - Il doit autoriser l'origine du site : `OLLAMA_ORIGINS=<adresse Vercel>`. Le site explique ce réglage quand la connexion échoue.
  - Sur téléphone, l'assistant est indisponible, mais le reste fonctionne.
  - L'appel d'une page HTTPS vers `http://localhost` est à vérifier au début de l'étape 3 (Private Network Access de Chrome). **Si le navigateur le bloque,** l'assistant s'utilise depuis une copie du site servie en local sur le PC (`npm run preview`, adresse fixe). Grâce à la synchronisation, cette copie partage les mêmes données. *(Appel de Claude.)*
- **Langue et dates :** l'interface est en français, la semaine commence le lundi, et le fuseau horaire est celui de l'appareil.
- **Police :** Inter est embarquée dans le site, pour fonctionner hors ligne.

## 4. Approches envisagées

**Architecture générale :**

| | Approche | Pour | Contre |
|---|---|---|---|
| **A (retenue)** | Site 100 % navigateur : React + Vite + TS, données dans IndexedDB | Fonctionne hors ligne, rien à lancer, même stack que NOVA | Les données sont liées au navigateur, d'où la synchronisation ci-dessous |
| B | Site + serveur Node local + SQLite | Données dans un fichier | Serveur à lancer, pas d'accès multi-appareils |
| C | Repartir du code NOVA | Design déjà codé | Architecture serveur et comptes à retirer |

**Synchronisation** (demandée après le choix de A : « les mêmes données sur tous les appareils ») :

| | Approche | Pour | Contre |
|---|---|---|---|
| **S1 (retenue, confirmée le 15/12)** | Supabase : PostgreSQL géré, connexion par email et mot de passe, règles d'accès par ligne | Vraie base protégée par un compte, gratuite pour cet usage, et PostgreSQL fait partie du programme d'Epaphrodite | Il doit créer un compte Supabase ; le projet gratuit est mis en pause après 7 jours sans usage |
| S2 | Un fichier JSON dans un repo GitHub privé, via l'API et un jeton | Aucun nouveau service, historique complet | Jeton à saisir sur chaque appareil, fusion moins fine, limites de l'API |
| S3 | Son propre serveur (Express + PostgreSQL, comme NOVA) | Contrôle total | Hébergement et maintenance |

La conception isole la synchronisation derrière une interface `SyncBackend`. Epaphrodite a choisi **S1 (Supabase)**. Il crée lui-même le compte et le projet Supabase, en suivant le guide de Claude. Claude écrit le schéma SQL, les règles RLS et l'adaptateur.

## 5. Choix techniques

- **Framework :** React 19, Vite, TypeScript (strict), Tailwind CSS 4. C'est la stack de NOVA.
- **Routage :** React Router (`/`, `/taches`, `/calendrier`, `/roadmap`, `/projets`, `/stage`, `/analytics`, `/assistant`, `/parametres`), avec des URL normales. Vercel renvoie toutes les routes vers `index.html`.
- **Données locales :** Dexie (IndexedDB) avec `useLiveQuery`. Toute la logique métier passe par une couche `repository`. Les composants n'accèdent jamais directement à Dexie.
- **Validation :** Zod pour les formulaires, l'import et les données reçues de la synchronisation.
- **Autres outils :** date-fns (locale `fr`), lucide-react, Recharts (étape 3), Vitest et Testing Library.
- **Emplacement :** le site remplace l'app Android à la racine du repo `roadmap`. L'app Android reste dans l'historique Git.
- **Rappels :** ils s'affichent uniquement dans l'app (badge et liste dans la barre du haut). *(Appel de Claude.)*

## 6. Design (repris de NOVA)

Source : `~/Project/nova/src/index.css` et `src/utils/themeEngine.ts`, lus le 15/12/2026.

- **Tokens :** les couleurs, les rayons (28 / 22 / 16 / 12), les ombres et la courbe d'animation sont repris tels quels pour les thèmes `light`, `dark` et `current` (gris-bleu). L'accent est monochrome (`--ink` sur `--on-ink`). Il y a aussi une option « suivre le système ». Le thème est appliqué avant le rendu, pour éviter le flash.
- **Composants :** les équivalents des classes NOVA :
  - `nova-card`, `nova-inset`, `nova-input` (pilule) ;
  - `nova-btn-primary` et `nova-btn-secondary` (pilules) ;
  - `nova-segmented` ;
  - `nova-page-title` (32 px, gras 800), `nova-kicker`, `nova-section-title`.
- **Structure :**
  - La coquille fait au maximum 1600 px, arrondie à 36 px.
  - La barre latérale fait 240 px, avec des entrées en pilule, l'icône dans un cercle et des compteurs.
  - La barre du haut contient le fil d'Ariane « ROADMAP / Page », le thème, les rappels, l'état de synchronisation et le bouton « + Ajout ».
  - Sur mobile, un tiroir remplace la barre latérale.
- **Écart assumé :** la police est Inter, pas Plus Jakarta Sans. Les couleurs d'accent alternatives de NOVA ne sont pas reprises.

## 7. Données

**Principes :**
- Les identifiants sont des UUID et les dates sont au format ISO 8601.
- Chaque enregistrement porte `createdAt`, `updatedAt` et `deletedAt` (la suppression est logique, pour que la synchronisation la propage).
- Chaque enregistrement préchargé porte aussi `origin` :
  - `fourni` : l'information vient explicitement d'Epaphrodite ;
  - `propose` : c'est une estimation ou un contenu pédagogique de Claude ;
  - `utilisateur` : il a été créé ensuite par Epaphrodite.
- L'interface affiche une petite marque « proposé » sur ce qui vient de Claude, et tout reste modifiable.

**Tables :**
- `profile` (une ligne) : prénom, situation (droit FADESP + Epitech Bénin), objectif professionnel.
- `goals` : titre, description, échéance, horizon (court, moyen, long), objectif prioritaire ou non, phase liée, statut.
- `phases` : les 6 phases de la feuille de route, avec leurs dates, objectif, priorités ordonnées et résultats attendus.
- `skills` : un domaine A à J, avec sa priorité (élevée, intermédiaire, complémentaire), son objectif, son **niveau de maîtrise**, son niveau cible, ses critères de maîtrise et sa note d'évaluation.
- `skillDependencies` : `skillId` dépend de `requiresSkillId`.
- `modules` : relié à une compétence et à une phase, avec un objectif, les notions à apprendre, une durée estimée, un état, un ordre et un mini-projet optionnel.
- `lessons` : reliée à un module. Titre, contenu court, ressources (titre et URL officielle), case « vue ».
- `exercises` : relié à un module. Énoncé, difficulté (1 à 3), règle « Coding Style Epitech v7.1 » pour le C, lien de preuve (repo, gist ou fichier), état.
- `criteria` : critère de validation, relié à un module ou directement à une compétence (critère de maîtrise). Libellé, état (non atteint ou atteint), date et preuve.
- `projects` : nature (Epitech, portfolio, à inventorier), objectif, technologies, fonctionnalités, livrables, GitHub, statut. Les projets Epitech ont en plus objectifs pédagogiques, difficultés rencontrées, tests et corrections.
- `projectSkills` : les compétences mobilisées par un projet.
- `milestones`
- `tasks` : catégorie, priorité, statut, début, échéance, durée estimée et réelle, liens vers un objectif, une compétence, un module, un exercice ou un projet, semaine cible, et **échéance ferme ou non**.
- `taskReschedules` : l'historique des reports (ancienne date, nouvelle date, raison, date du report).
- `subtasks`
- `weeklyObjectives` : semaine (lundi), libellé, lien vers une compétence ou un projet, statut, charge Epitech déclarée (faible, normale ou forte).
- `events` : catégorie, début, fin, journée entière, type (jalon, échéance ferme, session suggérée, autre), rappel, tâche liée.
- `slotTemplates` : les créneaux suggérés (« Matin Epitech » du lundi au vendredi 09:00–12:30, « Soir perso » tous les jours 18:30–21:00). Ce sont des modèles modifiables, pas des événements.
- `internship` (une ligne) : début souhaité, durées minimale et préférée, fin au plus tard, début des candidatures, pays.
- `internshipSteps` : les étapes de la démarche (recherche, préparation, suivi, relance, entretien, administratif, départ), avec un statut.
- `applications`, `interviews` : vides au départ.
- `workSessions`, `weeklyReviews`, `skillJournal` (le journal des compétences acquises, utile pendant le stage), `aiMessages`, `settings`.

**Niveaux de maîtrise** d'une compétence : À évaluer → Non commencé → En apprentissage → En pratique → À consolider → Maîtrisé.
- La valeur initiale est « À évaluer », sauf indication contraire d'Epaphrodite.
- Le niveau est **suggéré** par le site à partir des réalisations :
  - aucune activité → Non commencé ;
  - une leçon vue ou un exercice commencé → En apprentissage ;
  - au moins 1 exercice validé → En pratique ;
  - au moins 60 % des critères de modules atteints → À consolider.
- Epaphrodite confirme le niveau d'un clic.
- **« Maîtrisé » exige que tous les critères de maîtrise de la compétence soient atteints, chacun avec une preuve** (un lien ou une note). Lire des leçons ne fait jamais monter au-delà de « En apprentissage ».

**Progression :** elle est calculée à partir des réalisations, pas des leçons lues.
- Un module = sa part de critères atteints, pondérée par l'état de ses exercices validés.
- Une compétence = la moyenne de ses modules, pondérée par leur durée estimée.
- « Préparation 2027 » = une moyenne pondérée des compétences selon leur priorité (élevée ×3, intermédiaire ×2, complémentaire ×1), combinée avec l'avancement des projets portfolio et des étapes de stage. Les pondérations sont des réglages modifiables. *(Appel de Claude.)*
- Le Dashboard montre aussi l'écart entre la progression **prévue** (d'après les phases) et la progression **réelle**. Ça répond à la question « Suis-je en retard ? ».

**Synchronisation (adaptateur `SyncBackend`) :**
- La base locale Dexie reste la source de l'interface, ce qui permet de fonctionner hors ligne.
- Chaque écriture locale part dans une file d'envoi. Au retour du réseau, les changements sont envoyés puis les changements distants sont récupérés (`updatedAt > dernier point`).
- **Conflits :** la règle est « dernière modification gagne » enregistrement par enregistrement. Elle a deux exceptions :
  - Si les deux versions ont modifié une **échéance ferme** ou une date d'échéance, aucune n'est appliquée en silence. Le conflit est mis de côté et affiché pour qu'Epaphrodite choisisse.
  - Toute version écrasée est conservée dans un journal local de conflits, consultable dans les Paramètres.
- **Indicateur :** la barre du haut affiche l'état de synchronisation (synchronisé, en attente, hors ligne, erreur).
- **Connexion et sécurité (avec S1) :**
  - La première ouverture sur un appareil demande la connexion.
  - Chaque ligne en base porte `user_id`, et des règles RLS n'autorisent que son propriétaire.
  - La clé publique (anon) de Supabase est dans le code, ce qui est normal. La clé de service n'y est jamais.
- **Hors ligne avant connexion :** le site s'ouvre et fonctionne sans connexion au compte. La connexion ne sert qu'à synchroniser. *(Appel de Claude.)*
- **Identifiants du préchargement :** les éléments préchargés ont des identifiants **fixes et déterministes** (UUID v5 calculé à partir d'une clé stable, par exemple `skill:A`, `module:A3`). Deux appareils préchargés séparément produisent donc les mêmes enregistrements, que la synchronisation fusionne sans doublon. *(Appel de Claude.)*
- **Premier appareil :** un appareil qui se connecte à une base déjà remplie ne relance pas le préchargement.

**Sauvegarde :**
- *Export :* un fichier JSON versionné (`{ app, schemaVersion, exportedAt, data }`).
- *Import :* validation, aperçu du nombre d'éléments, confirmation explicite, puis téléchargement automatique de l'état précédent avant le remplacement.
- *Rappel :* un rappel d'export s'affiche si le dernier export date de plus de 30 jours. Avec la synchronisation, la base distante sert déjà de copie.

**Import Android** (format de `BackupManager.kt` : identifiants numériques, `exportedAtMillis`, clé `learningModules`, énumérations comme `A_FAIRE`) :
- Les identifiants sont convertis en UUID, les clés étrangères sont reconstruites, les dates sont converties et les énumérations sont traduites.
- Les **tâches, événements, candidatures, entretiens, projets, jalons, sessions de travail et bilans** sont **ajoutés** aux données existantes, avec `origin = utilisateur`.
- Les **compétences et modules Android ne sont pas importés**, car le nouveau parcours les remplace. L'aperçu liste les exercices Android déjà validés, pour qu'Epaphrodite reporte ses acquis dans le nouveau programme. *(Appel de Claude, à confirmer.)*
- Les réglages Android sans équivalent sont ignorés et signalés dans l'aperçu.
- Les tests utilisent une sauvegarde Android générée selon `BackupManager.kt`.

## 8. Données initiales (préchargement)

Le contenu détaillé est rédigé dans `docs/contenu-initial.md`. Une fois relu par Epaphrodite, il est transcrit en données TypeScript typées (`src/seed/`). Des tests vérifient l'intégrité :
- chaque module est relié à une compétence et à une phase ;
- chaque projet mobilise au moins une compétence ;
- chaque tâche est reliée à une compétence, un objectif ou un projet, sauf exception justifiée ;
- toutes les échéances tombent dans la période de leur phase ;
- aucune compétence n'est préchargée à « Maîtrisé » ;
- aucune candidature ni aucun entretien n'est préchargé.

**Contenu attendu** (en résumé, issu du parcours) :
- **Profil et objectif :** le profil, l'objectif prioritaire « Stage informatique en France via Epitech » avec ses contraintes, et des objectifs secondaires par phase.
- **Feuille de route :** les 6 phases, du 15/12/2026 à décembre 2027, avec leurs jalons dans le calendrier : début et fin de phase, début des candidatures le 01/02/2027, début de stage visé le 01/06/2027, fin au plus tard le 31/12/2027.
- **Compétences :**
  - Les 10 domaines A à J, avec leurs priorités telles que fournies.
  - Les dépendances entre compétences, proposées par Claude (par exemple Backend ← Python + SQL + HTTP ; Cybersécurité ← Linux + Réseaux).
  - Les modules, leçons et ressources officielles, exercices progressifs, mini-projets et critères. Ils sont proposés par Claude et marqués comme tels.
  - Le niveau initial est « À évaluer » pour tout. Pour C, Linux et Git, une note précise « exposé via Epitech » ou « travaille sous Ubuntu », sans en déduire un niveau.
- **Projets :**
  - Epitech : ORGANIZED et 104neutrinos, à l'état « à vérifier ».
  - Le projet backend complet (Python, FastAPI, PostgreSQL, authentification, permissions, tests, Docker, documentation), qui est la pièce centrale du portfolio.
  - Le projet systèmes, réseaux ou cybersécurité, à définir, avec 3 à 4 idées proposées par Claude adaptées à un débutant.
  - NOVA, QuiVote et ABYSS, « à inventorier ».
- **Stage :** l'objectif et ses contraintes, et les étapes de recherche, préparation, suivi, relance, entretien, démarches administratives et départ. Aucune entreprise.
- **Tâches :** uniquement celles des **2 premières semaines**, soit environ 15 à 25 tâches concrètes. Leurs dates sont **relatives à la première ouverture** : la semaine 1 est la semaine de la première ouverture, et les échéances sont décalées d'autant. Les tâches dont les modules appartiennent à une phase déjà terminée sont reportées dans la phase en cours. Les dates des phases et des jalons restent fixes. Les semaines suivantes sont générées au fur et à mesure (§9). *(Appel de Claude.)*
- **Objectifs de la semaine :** ceux de la semaine en cours et de la suivante.

## 9. Modules

- **Dashboard :**
  - Salutation et objectif prioritaire.
  - Compte à rebours jusqu'au 01/06/2027.
  - Phase en cours, avec son objectif et ses résultats attendus.
  - Préparation 2027, réelle comparée à prévue.
  - Objectifs de la semaine.
  - Tâches prioritaires du jour, à cocher, avec un ajout rapide.
  - Prochaines échéances et jalons.
  - Projets actifs.
  - « Compétences à travailler » : les 3 premières selon la phase, les dépendances satisfaites et le retard.
  - Suggestions locales : retards, conflits, relances, prochain exercice, export à faire.
  - L'état de synchronisation.
- **Tâches :**
  - Créer, modifier, supprimer (avec confirmation) et reporter. Un report enregistre l'historique et demande une raison facultative.
  - Vues liste, kanban et semaine. Filtres par catégorie, statut, priorité, compétence et projet.
  - **Générateur de la semaine :** chaque lundi, ou sur demande, le site propose les tâches de la semaine. Il part des modules de la phase en cours, des exercices pas encore faits, de révisions espacées (J+3, J+10) des modules terminés et des étapes de stage dues. Il respecte la charge Epitech déclarée : forte → au plus 4 h perso proposées, normale → 8 h, faible → 12 h, valeurs réglables. Il ne propose jamais en double une tâche déjà présente. **Rien n'est créé avant qu'Epaphrodite ait accepté la proposition**, en tout ou en partie. *(Appel de Claude.)*
- **Calendrier :**
  - Vues jour, semaine et mois.
  - Jalons de phase, échéances, sessions.
  - Les créneaux suggérés en fond, avec un bouton « planifier une session ici ».
  - Les conflits entre événements sont signalés.
  - Aucun événement quotidien fixe n'est créé automatiquement.
- **Learning Roadmap :**
  - Les compétences par priorité, avec leur niveau, leur progression et leurs dépendances.
  - Dans une compétence : modules → leçons, ressources, exercices, mini-projet, critères. On coche, on joint une preuve, on confirme le niveau.
  - On peut ajouter et modifier tous les éléments.
- **Project Lab :**
  - Les fiches complètes, les compétences mobilisées, les jalons et les tâches liées.
  - Pour les projets Epitech, les objectifs pédagogiques, les difficultés, les tests, les corrections et les livrables.
  - Le statut « à vérifier » et « à inventorier ».
- **Internship Tracker :**
  - L'objectif et ses contraintes, avec une alerte si une date d'offre rend la fin postérieure à décembre 2027 ou la durée inférieure à 4 mois.
  - Les étapes de la démarche.
  - Les candidatures : entreprise, secteur, lieu, poste, lien de l'offre, contact, dates, statut, relance, notes, documents.
  - Les entretiens, la vue pipeline et les relances dues.
  - Pendant le stage : les objectifs du stage, le journal des compétences et le bilan.
- **Analytics (étape 3) :** progression par compétence et par phase, réel comparé à prévu, tâches terminées par semaine, temps passé par catégorie (sessions et chronomètre), reports, avancement des projets, entonnoir des candidatures, bilans hebdomadaires.
- **Paramètres :** profil, thème, créneaux, plafonds de charge, pondérations, compte et synchronisation (connexion, état, journal des conflits), IA (URL Ollama, modèle, test de connexion), export et import, suppression des données (double confirmation).

## 10. Intelligence artificielle

- **Fournisseurs :** une interface `AiProvider` commune (disponibilité, modèles, `chat` en streaming). La première implémentation est Ollama. Un fournisseur externe pourra venir plus tard, désactivé par défaut, avec consentement à chaque envoi.
- **Contexte :** il est construit localement à partir de **tout le parcours** :
  - le profil et l'objectif ;
  - la phase et la date ;
  - les compétences avec leur niveau, leur progression et les critères manquants ;
  - les dépendances ;
  - les projets et ce qui leur manque ;
  - les tâches en retard, les reports et la charge de la semaine ;
  - l'état de la démarche de stage.

  Il est résumé pour tenir dans la fenêtre du modèle, et Epaphrodite peut le consulter.
- **Questions types :** des raccourcis pour les questions du parcours §8 (quoi travailler aujourd'hui, retard, points faibles, projet prioritaire, compétences manquantes pour le backend, prêt pour les candidatures, révision avant entretien). Les réponses s'appuient sur des calculs locaux (retard, critères manquants), fournis au modèle, plutôt que sur sa seule intuition.
- **Exercices générés :** adaptés au niveau et aux critères manquants. Ils sont ajoutés seulement si Epaphrodite accepte, avec `origin = propose`.
- **Actions proposées :** créer des tâches, reporter, planifier une session, réduire la charge perso en période Epitech forte. Elles s'affichent en cartes « Accepter / Ignorer » validées par un schéma. **Rien n'est modifié sans un clic**, et une échéance ferme n'est jamais déplacée sans une confirmation explicite.
- **Bilan hebdomadaire :** l'IA aide à le rédiger à partir des réalisations.

## 11. Découpage en étapes

Chaque étape est livrée utilisable, testée et publiée.

1. **Socle :**
   - **1a :** projet Vite + TS + Tailwind et suppression de l'app Android ; design NOVA (tokens, thèmes, coquille) ; base Dexie, repository et modèle complet ; préchargement à partir de `contenu-initial.md` relu ; Dashboard ; Learning Roadmap ; Tâches (avec reports et générateur de la semaine) ; Paramètres avec export et import (y compris Android) ; PWA et publication sur Vercel.
   - **1b :** connexion et synchronisation (S1 confirmé), indicateur, journal des conflits.
2. **Organisation :** Calendrier et créneaux, Project Lab, Internship Tracker, ajout rapide global, rappels.
3. **Pilotage :** sessions et chronomètre, Analytics, bilans, Assistant IA (Ollama) avec contexte complet et actions à valider.

## 12. Laissé au builder

- L'organisation des dossiers et des composants, et le détail des formulaires (modale ou panneau) dans le style NOVA.
- Les micro-animations, sobres.
- Le format interne des propositions IA et du générateur de la semaine, à condition qu'ils soient validés par schéma.
- La stratégie de cache du service worker, sans perte de données. Une invite « nouvelle version » est acceptable.
- Le schéma SQL côté Supabase, en miroir des tables locales, avec RLS sur `user_id`.
