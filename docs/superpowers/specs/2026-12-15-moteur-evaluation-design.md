# Roadmap Evaluation Engine — conception (première livraison)

**Date :** 2026-12-15
**Sources :** cahier des charges « Roadmap Competency Engine v1.0 » et message de cadrage d'Epaphrodite (même jour). En cas de conflit, le message prime.
**Décision prise avec Epaphrodite :** les épreuves de code s'exécutent d'abord sur son PC Linux, via un correcteur local. Le cloud viendra plus tard, derrière la même interface.

## 1. Intention

Roadmap 2027 doit dire ce qu'Epaphrodite **sait réellement faire**, à partir de preuves. Pour cela, on construit une mini-Moulinette : il soumet un travail, de vrais tests s'exécutent, une note est calculée selon un barème fixé à l'avance, et chaque tentative est conservée. Une compétence n'est validée que par le moteur, selon une règle écrite. Le but est d'arriver au stage 2027 avec un profil de compétences démontrées.

**Priorité absolue : la fiabilité.** Trois ou quatre évaluateurs réellement fonctionnels valent mieux que huit qui simulent.

### Buts
- Un noyau déterministe, indépendant de l'interface et de toute IA. Il couvre les épreuves versionnées, les soumissions, l'orchestration, la notation, les conditions éliminatoires, la validation des compétences et l'historique.
- Quatre évaluateurs réellement testés :
  - **C** : compilation, tests, cas limites, mémoire, norme partielle ;
  - **Python** : exécution, tests unitaires, exceptions ;
  - **SQL** : SQLite jetable ;
  - **Théorie** : QCM, réponses courtes et calculs, notés dans le navigateur, sans exécuter de code.
- Un correcteur local isolé, que le site appelle.
- Un onglet **Évaluations** dans le design actuel (Apple / Liquid Glass). Il regroupe la bibliothèque, les consignes, la soumission, les résultats, le rapport, l'historique avec comparaison et le profil de compétences.
- Une suite de tests du moteur qui couvre les 10 scénarios demandés et les tests de sécurité.

### Non-buts (de cette livraison)
- Les évaluateurs **Linux/Bash** (prochaine livraison : bubblewrap le rend peu coûteux), **Réseaux** pratique, **Cybersécurité**, **Backend/API** et **Docker**. Ils apparaissent dans l'app comme « Non disponible ».
- Le correcteur dans le cloud (Vercel Sandbox).
- La synchronisation Supabase, qui reste l'étape 1b.
- L'explication des erreurs par l'IA.
- La vérification complète de l'Epitech Coding Style v7.1. Seul un sous-ensemble de règles objectivement vérifiables est couvert, et il est nommé comme tel.

### Anti-buts (échec même si « ça marche »)
- Un résultat, une note ou un PASS affiché sans exécution réelle.
- Une panne du moteur ou du correcteur comptée comme un échec, ou transformée en réussite.
- Une compétence validée par une tâche cochée, une progression de module, une phrase de preuve ou l'IA.
- Du code soumis exécuté hors isolation. Si l'isolation n'est pas vérifiée, l'exécution est refusée.
- Une modification des objectifs, dates, tâches, modules ou contenus existants. L'ajout est seulement additif.
- Un retour à l'ancienne direction graphique.

## 2. Approches considérées

| Approche | Pour | Contre |
|---|---|---|
| **A. Correcteur local sur le PC (retenue)** | Gratuit et disponible tout de suite. Isolation vérifiée sur la machine (bubblewrap, sans réseau). gcc 15, Python 3.14, SQLite et valgrind sont déjà installés. | Les épreuves de code ne marchent que sur le PC allumé. Le téléphone reste limité à la théorie. |
| B. Cloud (Vercel Sandbox) | Fonctionne sur tous les appareils. | Compte Vercel à relier et coût à l'usage. Repousse tout. |
| C. Dans le navigateur (WASM) | Rien à installer. | Interdit par le cahier des charges : le navigateur n'est pas une sandbox de confiance. Pas de gcc ni de valgrind réels. |

A est conçu pour qu'un correcteur B puisse s'ajouter sans toucher au noyau : même protocole HTTP, adresse configurable.

## 3. Architecture

```
UI (pages Évaluations) ──► engine/ (TS pur, sans React ni Dexie)
                              ├─ orchestrator : choisit l'évaluateur selon le type d'épreuve
                              ├─ evaluators/theory   (navigateur, déterministe)
                              ├─ evaluators/runner   (C, Python, SQL → correcteur HTTP)
                              ├─ scoring             (note /100, éliminatoires)
                              └─ validator           (politique → statut de compétence)
                         db/repo/evaluation.ts ──► Dexie (nouvelles tables, version 2)
correcteur/ (Node 22, sans dépendance) ──► bubblewrap + prlimit ──► gcc / python3 / valgrind
```

- **Le noyau est pur.** Notation et validation sont des fonctions sans effet de bord : mêmes entrées, même sortie. Elles sont testables sans navigateur ni correcteur.
- **Contrat commun des évaluateurs :**
  - `kind` ;
  - `checkSubmission(version, submission)` vérifie le format et renvoie la liste des problèmes ;
  - `evaluate(version, submission, signal)` renvoie des `TestResult[]` ou une `EngineError`.
  - La préparation et le nettoyage de l'environnement relèvent du correcteur.
- **Ajouter un évaluateur** revient à ajouter un fichier dans `engine/evaluators/` et, pour un langage exécuté, une « recette » dans le correcteur. Le noyau ne change pas.

## 4. Correcteur local (`correcteur/` dans le repo)

### Lancement et écoute
- Lancement : `npm run correcteur`, c'est-à-dire `node correcteur/server.mjs`. Aucune dépendance npm.
- Écoute **uniquement sur 127.0.0.1:7357**.

### Appairage
- Au premier lancement, il crée un jeton aléatoire de 32 octets dans `~/.config/roadmap-correcteur/token` (droits 600) et l'affiche.
- On le colle une fois dans Paramètres → Correcteur.
- Toute requête sans `Authorization: Bearer <jeton>` est refusée.

### CORS
- Origines autorisées : `http://localhost:5173`, `http://localhost:4173`, plus celles passées par `--origin` (le domaine Vercel quand il existera).
- Le correcteur répond `Access-Control-Allow-Private-Network: true` pour qu'un site HTTPS puisse appeler localhost (Chrome).
- Limite connue : Safari bloque cet appel. Le PC d'Epaphrodite est sous Linux, donc Chrome ou Firefox.

### Endpoints
- `GET /sante` renvoie :
  - la version du correcteur ;
  - les versions de gcc, python3, SQLite et valgrind ;
  - `isolation: true|false`. Cette valeur vient d'un **auto-test réel au démarrage** : lancer un programme dans bubblewrap et vérifier qu'il ne voit ni le réseau ni `$HOME`.
- `POST /executer` reçoit une recette, des fichiers et des tests. Il renvoie un résultat par test, ou une erreur moteur.
- Si `isolation` vaut `false`, `/executer` répond `503 isolation-indisponible`. L'app affiche alors « Exécution indisponible » : jamais une note.

### Isolation de chaque exécution
- Un répertoire temporaire neuf (`mkdtemp`) est **supprimé dans tous les cas**.
- `bwrap` est lancé avec :
  - `--unshare-all`, donc pas de réseau, pid, ipc ni uts partagés ;
  - `--die-with-parent`, `--new-session`, `--clearenv` ;
  - `/usr` en lecture seule, `/tmp` en tmpfs, et seul le répertoire de travail monté en écriture ;
  - pas de `$HOME`, pas de `/etc` hors du strict nécessaire, pas de jeton.
- `prlimit` limite le CPU (par défaut 5 s par test), la mémoire virtuelle (256 Mo ; valgrind a sa propre marge), la taille de fichier (10 Mo) et le nombre de processus (64).
- Un minuteur « horloge » tue le groupe de processus entier au dépassement. Le statut devient alors `TIMEOUT`.
- Taille max d'une soumission : 200 Ko, 20 fichiers, noms `[A-Za-z0-9_.-]` sans `/`. Taille max capturée par sortie : 64 Ko, puis tronquée et signalée.
- Une seule exécution à la fois (file d'attente). Une même soumission ne peut pas tourner deux fois en parallèle : l'app bloque le bouton et le correcteur sérialise.

### Recettes
- **C**
  - Compilation : `gcc -std=c11 -Wall -Wextra -Werror` (options fixées par la version d'épreuve) du fichier de l'utilisateur et d'un `harness.c` fourni par l'épreuve.
  - Échec de compilation : chaque test reçoit `SKIPPED` et le diagnostic gcc est joint. Le critère éliminatoire « compilation » s'applique.
  - Chaque test lance `./a.out <idTest>`, puis compare la sortie standard et le code de retour attendus.
  - Les tests mémoire passent par `valgrind --leak-check=full --error-exitcode=99`.
- **Python** : `python3 -I harness.py <idTest>`. Le harness importe le module de l'utilisateur et chaque test tourne dans un processus séparé. Une exception non prévue donne `ERROR` (erreur du programme).
- **SQL**
  - Un script Python fixe crée une base SQLite **en mémoire** à partir du schéma et des données de l'épreuve.
  - Il exécute la requête de l'utilisateur, puis compare le résultat (colonnes et lignes, ordonnées ou non selon le test). Il peut aussi comparer l'état de la base après une requête de modification.

### Distinction des erreurs
- `ERROR` est un **plantage du programme soumis**. Il compte comme un échec.
- Une **erreur moteur** est un correcteur injoignable, une recette invalide, bubblewrap absent ou une exception interne. Elle produit une exécution au statut `ERREUR_MOTEUR`, sans note, qui **ne compte pas** comme une tentative échouée.

## 5. Modèle de données (Dexie version 2, tables ajoutées seulement)

Toutes les tables suivent les conventions existantes : `Base`, `stamp`, `patch`, `softDelete`, et paramètre `database` en dernier.

| Table | Rôle | Correspondance cahier des charges |
|---|---|---|
| `competencies` | Une compétence évaluable, rattachée à une compétence-domaine existante (`skillId`, A–J) et optionnellement à un module (`moduleId`). Contient un titre, une description, des objectifs, des sous-compétences (`subCompetencies: {code,label}[]`), un niveau et `policyId`. | competencies, sub_competencies |
| `assessments` | L'épreuve « stable » : `competencyId`, `kind` (`c`/`python`/`sql`/`theorie`), titre, `currentVersionId`, `maxAttempts` (null = illimité), `prerequisiteAssessmentIds`. | assessments |
| `assessmentVersions` | **Immuable.** Contient le sujet, les consignes, les ressources autorisées et interdites, le format de soumission, les durées, le barème (catégories et points, total 100), le seuil, les tests (id, intitulé, description, catégorie, poids, `critical`, attendu, `public: boolean`), la recette, et une empreinte SHA-256 du contenu. | assessment_versions, assessment_rules, test_cases |
| `submissions` | `assessmentId`, `versionId`, fichiers (`{name, content}[]`) ou réponses, `startedAt`, `submittedAt`. Jamais modifiée après envoi. | submissions, submission_files |
| `evaluationRuns` | `submissionId` ; statut (`EN_COURS`, `REUSSIE`, `ECHOUEE`, `SOUMISSION_INVALIDE`, `ERREUR_MOTEUR`) ; résultats par test (statut PASS/FAIL/ERROR/TIMEOUT/SKIPPED/NOT_APPLICABLE, attendu, obtenu, poids, commentaire, durée, diagnostic) ; note brute, note finale, éliminatoires déclenchés, version du correcteur et des outils. | evaluation_runs, test_results, evaluation_reports (le rapport est **dérivé** du run, jamais stocké à part) |
| `competencyPolicies` | Versionnées. Contiennent : épreuves obligatoires, note minimale par épreuve, nombre minimal de réussites, moyenne minimale, épreuve de transfert obligatoire, durée de validité (null = sans limite). | competency_policies |
| `competencyEvidence` | Une ligne par run réussi qui compte pour une compétence. Clé de preuve : `runId`. | competency_evidence |
| `competencyHistory` | Chaque changement de statut : ancien, nouveau, raison, `runId` ou `policyVersion`, date. Jamais effacé. | competency_history |

- Les **domaines** sont les 10 compétences existantes A–J. Les **modules** sont les modules existants.
- Les sauvegardes (export/import) incluent ces tables. L'import Android les ignore.

## 6. Notation (déterministe)

### Calcul de la note
- Le barème regroupe les tests en catégories dont les points font 100. Exemple C : Fonctionnement 40, Cas limites 20, Gestion des erreurs 15, Norme 15, Robustesse 10.
- Note d'une catégorie = points × (poids des tests PASS / poids des tests de la catégorie hors NOT_APPLICABLE).
- Le calcul se fait en entiers (centièmes), puis la note finale est arrondie au plus proche, demi vers le haut.
- `NOT_APPLICABLE` sort du dénominateur. `SKIPPED`, `FAIL`, `ERROR` et `TIMEOUT` valent 0.

### Éliminatoires et seuil
- Tout test `critical` qui n'est pas PASS rend l'épreuve **ÉCHOUÉE**, quelle que soit la note. La raison est écrite dans le rapport.
- Réussite = aucun éliminatoire **et** note ≥ seuil de la version. Il n'y a pas de seuil universel.

### Versions
- Une note n'est jamais recalculée avec une autre version. Le run garde `versionId` et l'empreinte.
- Changer une épreuve, c'est créer une nouvelle version.

## 7. Validation des compétences

### Statuts
Il y a cinq statuts, calculés **uniquement** par `validator` à partir des runs et de la politique :

| Statut | Règle (évaluée dans cet ordre) |
|---|---|
| **Maîtrisée** | Toutes les conditions de la politique en vigueur sont satisfaites par des runs `REUSSIE` dans la période de validité. |
| **À consolider** | Elle était Maîtrisée et ne l'est plus : politique changée, validité dépassée ou épreuve invalidée. Ou bien : 2 échecs consécutifs ou plus sur une même épreuve obligatoire. |
| **En pratique** | Au moins une épreuve obligatoire réussie. |
| **En apprentissage** | Au moins une tentative évaluée (hors `ERREUR_MOTEUR` et `SOUMISSION_INVALIDE`). Ou un module lié commencé (une leçon vue ou un exercice entamé). |
| **Non évaluée** | Sinon. |

- Toute transition écrit une ligne `competencyHistory`. Une validation passée n'est jamais effacée.
- **Lien avec la feuille de route existante.** Le niveau d'une compétence-domaine (A–J) ne peut passer à « Maîtrisé » que si **toutes ses compétences évaluables sont Maîtrisées**. `canConfirmMastery` est remplacé par cette règle. Les critères existants (cases et phrases de preuve) restent comme liste de travail mais **ne valident plus rien**.
- Un domaine sans aucune compétence évaluable ne peut pas être déclaré Maîtrisé. L'interface l'explique.
- Les autres niveaux restent confirmables à la main comme aujourd'hui.

### Liens avec les tâches
- Terminer une tâche ne change jamais un statut de compétence.
- Une tâche peut être liée à une épreuve (`assessmentId` optionnel, ajouté à la tâche).
- **Lacunes** : après 2 échecs ou plus sur un même critère ou une même catégorie, le rapport recommande les leçons du module lié. C'est une règle fixe, pas l'IA.

## 8. Contenu initial (ajouté, rien de modifié)

Ce sont de vraies épreuves, chacune vérifiée par une soumission correcte qui réussit et une soumission fausse qui échoue avant d'être livrée :
- **C (A)** : au moins 3 épreuves.
  - Chaînes (`my_strlen`/`my_strcpy` : cas limites, chaîne vide) ;
  - Mémoire (`my_strdup` et libération : valgrind, critique) ;
  - Liste chaînée (ajout, suppression, libération).
- **Python (B)** : au moins 3 épreuves (fonctions et structures, exceptions, classe simple).
- **SQL (D)** : au moins 3 épreuves (SELECT/WHERE/ORDER, jointures, agrégations/GROUP BY).
- **Théorie** :
  - Réseaux (G) : modèle OSI/TCP-IP, subnetting avec réponses calculées ;
  - Anglais technique : grammaire et vocabulaire à réponses fermées.

Chaque domaine couvert reçoit une ou deux compétences, avec une politique explicite. Exemple : « Gestion de la mémoire en C » exige les épreuves Mémoire et Liste chaînée ≥ 80, sans éliminatoire, plus une épreuve de transfert.

## 9. Interface (design actuel)

Un nouvel onglet **Évaluations** (`/evaluations`) apparaît dans la barre d'onglets ou la barre latérale.

| Page | Contenu |
|---|---|
| Bibliothèque `/evaluations` | Épreuves par domaine, avec un badge : Disponible / Correcteur requis / Non disponible. Filtres : en cours, réussies, échouées. |
| Épreuve `/evaluations/:id` | Sujet, objectifs, consignes, contraintes, ressources, durée, barème et seuil. Les tests non publics ne sont jamais affichés avant la soumission. Espace de soumission : éditeur de code à onglets par fichier, ajout de fichiers, ou formulaire de réponses. |
| Exécution | États réels : envoi → exécution → résultats. Un test s'affiche seulement quand le correcteur l'a renvoyé ; il n'y a pas de faux défilement. |
| Rapport `/evaluations/rapport/:runId` | Note, statut, motif d'échec, résultats par test (attendu/obtenu), points à revoir, statut de la compétence après coup. |
| Historique | Toutes les tentatives par épreuve, avec comparaison de deux tentatives côte à côte. |
| Profil `/evaluations/competences` | Compétences maîtrisées, en pratique, à consolider, non évaluées, et dernières évaluations, calculées depuis les données. |

- **Paramètres → Correcteur** : adresse, jeton, bouton « Tester la connexion », isolation affichée (oui/non) et versions des outils.
- **Page d'un domaine** (SkillDetail) : ses compétences évaluables et leur statut.
- **Vue d'ensemble** : le nombre de compétences démontrées.

## 10. Tests du moteur (exécutés réellement)

Tests unitaires purs (Vitest) :
- calcul de note, arrondis, NOT_APPLICABLE, éliminatoires ;
- statuts et transitions ;
- politique non satisfaite ou satisfaite ;
- soumission incomplète ;
- erreur moteur non comptée.

Tests d'intégration contre le **vrai correcteur** (lancé par le test, sur ce PC) :
1. Soumission C, Python et SQL correcte → réussie.
2. Soumission incorrecte → échouée.
3. Cas limite raté → FAIL sur le bon test.
4. Erreur de compilation, puis plantage à l'exécution.
5. Boucle infinie → TIMEOUT dans le délai.
6. Nouvelle tentative après correction → seconde run réussie, première conservée.
7. Note attendue calculée à la main sur une épreuve fixe.
8. Compétence validée, puis non validée.
9. Persistance : fermeture et réouverture de la base IndexedDB, données intactes.
10. Sécurité :
    - le réseau est inaccessible ;
    - `$HOME` et le jeton sont illisibles ;
    - écrire hors du répertoire de travail est impossible ;
    - une fork bomb est contenue ;
    - le dépassement mémoire est contenu ;
    - un gros fichier est coupé ;
    - l'environnement est vidé ;
    - les processus sont tués au timeout ;
    - le répertoire temporaire est supprimé.

S'y ajoutent : correcteur arrêté → ERREUR_MOTEUR (pas un échec) ; jeton faux → refusé ; isolation absente → 503.

Si bubblewrap n'est pas disponible là où la suite tourne, les tests d'intégration sont **marqués ignorés et signalés comme tels**, jamais comptés comme réussis.

## 11. Ce qui reste au constructeur

- Les noms exacts des fichiers et des composants.
- L'éditeur de code : une zone de texte monospace avec numéros de ligne suffit, sans dépendance lourde.
- Le contenu précis des épreuves, dans le cadre de la section 8.
- Les règles Coding Style vérifiées :
  - lignes ≤ 80 colonnes ;
  - fonctions ≤ 20 lignes ;
  - ≤ 4 paramètres ;
  - ≤ 5 fonctions par fichier ;
  - pas d'espace en fin de ligne.
  - Elles sont listées dans le rapport sous « Norme (partielle) ».

## 12. Décisions complémentaires (après relecture)

Les décisions marquées *(choix de Claude)* peuvent être contestées à la relecture.

1. **Niveaux des domaines A–J.**
   - Les niveaux autres que « Maîtrisé » restent confirmables à la main, et `suggestLevel` reste tel quel. Seule la porte vers « Maîtrisé » change : elle passe par le moteur.
   - Un domaine déjà confirmé « Maîtrisé » n'est **pas modifié** en base. Si le moteur ne le confirme pas, l'interface l'affiche « Maîtrisé (non démontré) ». *(choix de Claude)*
2. **Domaines sans évaluateur** (Backend, Linux, Git, Cyber, Docker, Pro…) : ils ne peuvent pas devenir « Maîtrisé » tant qu'aucune épreuve n'existe. C'est la règle du message de cadrage : « une compétence dont les preuves sont insuffisantes doit rester non validée ».
3. **Tests d'intégration du correcteur.**
   - Ils ont leur propre configuration Vitest, en environnement Node : `npm run test:correcteur`.
   - Sans bubblewrap, ils sont ignorés avec un message explicite et le résumé indique « ignorés ».
   - La persistance est testée en fermant puis rouvrant la base (fake-indexeddb). Elle est aussi vérifiée à la main dans le navigateur, en rechargeant la page. *(choix de Claude)*
4. **Frontière moteur / correcteur.**
   - L'app envoie au correcteur la recette, les fichiers et les tests, y compris les tests cachés et leurs attendus.
   - Le correcteur exécute et compare, puis renvoie un statut par test et la sortie obtenue.
   - La note et la validation sont calculées dans l'app.
   - Les tests cachés sont dans le code du site (le repo est public) : ils sont **masqués dans l'interface** avant la soumission, sans être secrets. C'est acceptable pour un usage personnel et c'est dit tel quel. *(choix de Claude)*
5. **Contrat C.**
   - Le `harness.c` de l'épreuve contient `main`.
   - L'utilisateur fournit un fichier nommé par l'épreuve, par exemple `my_strlen.c`, qui implémente les prototypes donnés dans les consignes.
   - Un `main` dans le fichier de l'utilisateur provoque une erreur de liaison, signalée comme telle.
   - Python suit la même logique : un module nommé, avec les fonctions et les classes imposées.
6. **Théorie.**
   - Les clés de réponse sont stockées dans la version d'épreuve.
   - Normalisation des réponses courtes : espaces de début et de fin retirés, espaces multiples réduits, casse ignorée, plus une liste de réponses acceptées.
   - Les valeurs numériques et les adresses IP doivent être exactes ; les adresses sont comparées en forme canonique.
   - L'anglais technique est rattaché au domaine J.
7. **Tentatives.**
   - `maxAttempts` ne compte que les runs `REUSSIE` et `ECHOUEE`. Il n'y a pas de délai entre deux tentatives.
   - Au démarrage, un run resté `EN_COURS` (page fermée) passe à `ERREUR_MOTEUR`, avec la raison « interrompue ».
8. **Contenu.** `seedEvaluationContent` tourne à chaque démarrage et n'ajoute que les identifiants manquants (`seedId`). Les versions sont immuables, donc une épreuve modifiée reçoit une nouvelle version avec un nouvel identifiant. Le contenu existant n'est jamais réécrit.
9. **Transfert.** Une épreuve de transfert est une épreuve ordinaire marquée `transfer: true`. La politique peut exiger « au moins une épreuve de transfert réussie ».
10. **Règle des 2 échecs.** Elle compte les runs consécutifs par épreuve, toutes versions confondues, triés par date.
11. **Domaine Vercel.** Cette livraison ne vise que `localhost`. L'option `--origin` est prête ; l'appel depuis le site HTTPS sera vérifié au déploiement.

## 13. Compte rendu

Chaque phase se termine par un compte rendu dans `docs/superpowers/plans/` qui liste : ce qui a été développé, les fichiers, les tests exécutés et leurs résultats, les problèmes restants et ce qui est réellement opérationnel.
