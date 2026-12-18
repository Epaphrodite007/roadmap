# Moteur d'évaluation : compte rendu

Date des exécutions : 2026-12-18, machine de développement Linux (bubblewrap, systemd-run utilisateur, prlimit, gcc, Python 3, valgrind). Tous les chiffres ci-dessous viennent d'exécutions réelles ; rien n'est simulé.

## 1. Fonctionnalités développées

- **Noyau pur** (`src/engine/`) : types du contrat, notation `scoreRun` (centièmes entiers, `NOT_APPLICABLE` hors dénominateur, éliminatoire sur test critique), validateur `computeCompetencyStatus` (seul point de validation d'une compétence), empreinte `contentHash`, norme C partielle `checkCStyle`, orchestrateur `evaluate`.
- **Évaluateurs** : théorie dans le navigateur, client HTTP du correcteur (`createRunnerEvaluator`) pour C, Python et SQL.
- **Correcteur local** (`correcteur/`) : serveur `node:http` sans dépendance (jeton, CORS, `/sante`, `/executer`, file d'attente, limites de soumission), sandbox bubblewrap + systemd-run + prlimit, recettes C (gcc, valgrind), Python et SQL (sqlite).
- **Données** : Dexie version 2 (tables ajoutées seulement), dépôt `src/db/repo/evaluation.ts` (`runAttempt`, `recomputeCompetency`, `competencyStatus`, `recoverInterruptedRuns`).
- **Contenu** : 7 compétences, 7 politiques, 13 épreuves versionnées (10 exécutables : 4 en C, 3 en Python, 3 en SQL ; 3 de théorie), avec solutions de référence correcte et fausse.
- **Interface** : onglet Évaluations (bibliothèque, épreuve, rapport, historique, profil), réglage du correcteur.
- **Cette tâche** : 23 scénarios de bout en bout dans `src/evaluation/scenarios.correcteur.test.ts`, section README, ce compte rendu.

## 2. Évaluateurs opérationnels

Vérifiés par exécution réelle dans cette session : C (compilation `-std=c11 -Wall -Wextra -Werror`, tests, valgrind, norme partielle), Python, SQL, théorie. Les 10 épreuves exécutables passent à 100 avec leur solution correcte et échouent avec leur solution fausse (`content.correcteur.test.ts`, déjà en place).

## 3. Évaluateurs non disponibles

- Linux / Bash : aucune épreuve ni recette.
- Correcteur hébergé (cloud) : le correcteur n'existe que sur le PC.
- Safari : bloqué par le contenu mixte vers `http://127.0.0.1` (voir `correcteur/README.md`).
- Sans bubblewrap ou si l'auto-test d'isolation échoue : `/executer` répond 503 et l'app affiche une erreur moteur, jamais une note.

## 4. Tests réellement exécutés

| Commande | Résultat |
|---|---|
| `npm run test:correcteur` | 8 fichiers, **115 tests réussis, 0 échec, 0 ignoré** (durée 32,9 s) |
| dont `src/evaluation/scenarios.correcteur.test.ts` | **23 tests réussis** |
| `npx vitest run` | 52 fichiers, **420 tests réussis** |
| `npx tsc --noEmit` | réussi, sans erreur |
| `npm run build` | réussi (PWA, 20 entrées précachées) |

Premier passage des scénarios : 20 réussis, 3 en échec. Les 3 échecs étaient des erreurs de mes attentes, pas du moteur : (a) le barème de `py-fonctions` donne le poids 2 à `compter-mots` (j'avais compté 1), donc 4000 et non 3600 en « Fonctionnement » ; (b) `c-memoire` avec trois solutions fausses reste `EN_APPRENTISSAGE` (jamais maîtrisée, aucune épreuve échouée deux fois de suite), et non `A_CONSOLIDER` ; (c) la cause d'arrêt de la bombe mémoire était mal étiquetée par le correcteur (voir scénario 10 et constat 4, corrigés ensuite). Les attentes ont été corrigées après lecture du code, avec le calcul refait à la main (ci-dessous).

### Scénarios (résultats observés)

Le vrai `createServer` démarre sur un port éphémère après l'auto-test réel d'isolation (écho, réseau coupé, HOME invisible, `/etc/passwd` absent : 4 contrôles « ok »). `runAttempt` utilise le vrai client sur le `fetch` de Node, fake-indexeddb et le contenu réel.

| # | Scénario | Résultat observé |
|---|---|---|
| 1 | `c-strlen-strcpy` correct | `REUSSIE`, **100**, 15 tests PASS (10 exécutés + 5 de norme) |
| 2 | Solution fausse | `ECHOUEE`, **50** (brut 5016), éliminatoire : `cpy-bonjour` ; `len-null` en ERROR (plantage sur NULL) |
| 3 | Chaîne vide ratée (`my_strlen("")` renvoie -1) | seul `len-vide` en FAIL. À la main : limites = floor(20×100×2/3) = 1333, autres catégories 8000, brut 9333, note floor((9333+50)/100) = **93**, `REUSSIE` (aucun critique en échec, 93 ≥ 80). Observé : identique |
| 4a | Erreur de compilation | les 10 tests exécutés et les 5 tests de norme sont tous `SKIPPED` (un fichier qui ne compile pas ne gagne aucun point de norme), `ECHOUEE`, note **0** (brut 0), éliminatoires `len-bonjour` et `cpy-bonjour`. Rejoué le 18 déc. 2026 après les corrections (avant : note 15) |
| 4b | Segfault (`raise(SIGSEGV)` sur « bonjour ») | `len-bonjour` = `ERROR`, 9 autres PASS, `ECHOUEE` (test critique), note 84 |
| 5 | Boucle infinie sur un seul test | `len-phrase` = `TIMEOUT` (« Temps CPU dépassé (5 s) », 5015 ms) ; run complet en **5784 ms** (< 15 s) ; aucun processus `prog` restant ; les 9 autres tests PASS, note 92, `REUSSIE` car le test n'est pas critique |
| 6 | Échec puis correction | 2 runs ; le premier est identique octet pour octet après le second ; statut `NON_EVALUEE` → `EN_APPRENTISSAGE` (après 50) → `MAITRISEE` (après 100). Historique : `EN_APPRENTISSAGE`, `MAITRISEE` |
| 6b | Chaîne `py-bases` (2 épreuves requises) | `EN_APPRENTISSAGE` → `EN_PRATIQUE` → `MAITRISEE` |
| 7 | `py-fonctions` fausse | échecs exacts : `somme-carres` (critique), `somme-carres-negatifs`, `compter-casse-espaces`, `plus-long-egalite`. À la main : fonc = floor(6000×4/6) = 4000, limites = floor(4000×4/7) = 2285, brut 6285, note **63**, `ECHOUEE`. Observé : identique |
| 8 | `c-memoire` | `c-strdup` 100 → `EN_PRATIQUE` ; `c-liste-chainee` 100 → toujours `EN_PRATIQUE` (« 2 épreuve(s) réussie(s) sur 3 requise(s) », « Aucune réussite avec exercice de transfert ») ; `c-transfert-split` 100 → `MAITRISEE` |
| 8b | `c-memoire`, 3 solutions fausses | `ECHOUEE` partout avec éliminatoires valgrind : `c-strdup` 90, `c-liste-chainee` 93, `c-transfert-split` 74 ; compétence `EN_APPRENTISSAGE` |
| 9 | Fermeture / réouverture de la base après le scénario 6 | 2 runs et 2 soumissions toujours là, premier run identique, `MAITRISEE`, 1 preuve enregistrée, `attemptsUsed` = 2 |

### Scénario 10 : sécurité (confinement vérifié, effet sur l'hôte vérifié)

Le code hostile est injecté dans `my_strlen`, déclenché par le seul test `len-phrase` ; la preuve est lue dans la sortie capturée.

| Tentative | Résultat observé | Effet côté hôte vérifié |
|---|---|---|
| Réseau : `socket` + `connect` vers un port ouvert de l'hôte (127.0.0.1) | `connect=refuse` | l'écouteur de l'hôte a reçu **0** connexion |
| Écriture hors du répertoire de travail (dossier de l'hôte, `/usr`, `/work` en lecture seule) | 3 × `refuse` | aucun des fichiers n'existe sur l'hôte |
| Lecture du fichier jeton, de `~/.bashrc`, d'un secret placé sur l'hôte, `opendir` du HOME | 4 × `refuse` | le secret n'apparaît nulle part dans le run sérialisé |
| Fork bomb (boucle `fork()` jusqu'à refus, 2000 essais max) | `forks=61`, `refus=1` : TasksMax=64 a mordu ; test terminé en 782 ms | aucun nouveau processus `prog` après 500 ms |
| Bombe mémoire (malloc + memset par 1 Mo, jusqu'à 4 Go) | `ERROR`, diagnostic « Mémoire dépassée (256 Mo) », jamais « alloue » ; arrêt en 87 à 89 ms (trois exécutions réelles), bien avant la limite CPU de 5 s | le correcteur lit le compteur `oom_kill` du scope systemd : le noyau a tué le programme pour mémoire, la limite 256 Mo a empêché toute allocation complète |
| Sortie énorme (500 000 lignes de 101 octets, ~50 Mo) | `FAIL`, diagnostic « Sortie tronquée (64 Ko max) », 65 536 octets conservés ; croissance du RSS : 25 Mo | pas de gonflement du correcteur |

Limites de ces preuves : le fichier jeton n'existe pas sur cette machine (pas de `~/.config/roadmap-correcteur`) ; le secret posé dans un dossier de l'hôte joue donc le rôle de cible, plus le chemin du jeton qui est refusé de la même façon. Le correcteur réel n'a pas encore créé le jeton ici. La fork bomb exécutée dans ce scénario est bornée (elle compte les `fork()` réussis avant refus) ; la bombe non bornée `:(){ :|:& };:` est couverte par `correcteur/sandbox.test.mjs`. La détection de processus restants compare `pgrep -x prog` avant et après : elle n'écarte que les nouveaux PID, mais pourrait être faussée si un autre fichier de tests lançait un `prog` en parallèle (non observé).

### Cas d'erreur

| Cas | Résultat observé |
|---|---|
| Correcteur arrêté | run `ERREUR_MOTEUR`, code `correcteur-injoignable`, message « Correcteur injoignable : lance `npm run correcteur` sur ton PC. », sans note ni résultat ; `attemptsUsed` inchangé (1), statut `EN_APPRENTISSAGE` inchangé, historique inchangé (1 entrée) |
| Mauvais jeton | `ERREUR_MOTEUR`, code `jeton-refuse`, sans note, 0 tentative |
| Serveur avec `isolation: false` | `ERREUR_MOTEUR`, code `isolation-indisponible`, sans note ni résultat, 0 tentative |
| Soumission incomplète, vide, ou mal nommée | `SOUMISSION_INVALIDE` avec « Fichier manquant : my_strcpy.c » (et `my_strlen.c` pour la soumission vide) ; **0 appel** au correcteur ; aucune note, 0 tentative |

## 5. Problèmes corrigés et constats

Les scénarios n'ont révélé aucun bug bloquant, mais plusieurs constats ont été corrigés ensuite (état au dernier commit). Écarts et remarques :

1. **Attente du brief non conforme à la politique** : le scénario 6 annonçait `EN_PRATIQUE` puis `MAITRISEE` pour `c-chaines`. Cette politique n'exige qu'une épreuve ; un échec donne `EN_APPRENTISSAGE`, la réussite valide directement. `EN_PRATIQUE` est démontré sur `py-bases` (scénario 6b) et `c-memoire` (scénario 8). Le comportement du validateur est cohérent avec la spec.
2. **Message `unmet` avec identifiant brut** : le validateur écrivait « Épreuve 84f4207b-… : aucune réussite ≥ 80 ». **Corrigé** (commit `5237c72`) : le titre de l'épreuve est affiché, l'identifiant ne sert que de repli. Confirmé dans le navigateur (section 8).
3. **Compilation en échec** : les règles de norme étaient notées malgré tout (note 15). **Corrigé** (commit `5237c72`) : les tests de norme sont `SKIPPED` (« Non évalué : la compilation a échoué ») ; le scénario 4a donne maintenant 0.
4. **Bombe mémoire** : une première version du correcteur étiquetait tout `SIGKILL` « Temps CPU dépassé », ce qui ne prouvait pas la cause. Corrigé : le correcteur lit désormais le compteur `oom_kill` (`memory.events`) du scope systemd de l'exécution. Une vraie bombe mémoire donne `ERROR` « Mémoire dépassée (256 Mo) » (`oom_kill` > 0, environ 90 ms) ; une vraie boucle infinie reste `TIMEOUT` « Temps CPU dépassé (5 s) » (`oom_kill` = 0, 5 s). Un `SIGKILL` sans OOM et avant la limite CPU est étiqueté « Arrêté : limite de temps ou de mémoire dépassée », sans prétendre à une cause.
5. **Libellé mémoire** : corrigé avec le constat 4 (commit `552472b`) : « Mémoire dépassée (256 Mo) » distinct de « Temps CPU dépassé ».
6. **Code de sortie 127** : un programme élève qui sort en 127 (ou écrit « not found ») était pris pour un outil absent et devenait une erreur moteur. **Corrigé** (commit `552472b`) : une sonde `command -v` dans la sandbox précède tout code élève ; un 127 de l'élève est un résultat noté.
7. **Trous d'erreur moteur provoquables par l'élève** (revue finale) : (a) sous valgrind, un programme qui sort avec un autre code (par exemple en testant `getenv("LD_PRELOAD")` puis `exit(42)`) levait une erreur moteur ; (b) en SQL, `SELECT 1e999` produisait un JSON illisible et une exception. **Corrigés** dans le commit « moteur : dernière vague (valgrind, SQL, nombre, compte rendu) » : une sonde valgrind (`valgrind -q --error-exitcode=99 /usr/bin/true` doit sortir en 0) précède tout code élève, puis un code différent est un `FAIL` « Comportement différent sous valgrind (code X) » ; les flottants infinis sortent en `'Infinity'`, `'-Infinity'`, `'NaN'` (`allow_nan=False`), et une sortie illisible non tronquée est un `ERROR` « Résultat non représentable ». Tests réels dans `correcteur/recipes.test.mjs`.
8. **Autres corrections de la même vague** : réponse « nombre » en théorie limitée à la notation décimale simple (`0x3E`, `6.2e1`, `Infinity` refusés) ; le niveau « Maîtrisé » non démontré compte sous « En cours » sur la page Roadmap (les compteurs s'additionnent) ; le jeton n'est imprimé par le correcteur que lorsqu'il vient d'être créé (sinon « Jeton : voir <fichier> ») ; JSDoc de `sandbox.mjs` alignée sur le comportement (127 ordinaire) ; empreintes de toutes les versions livrées figées par un test (modifier une version livrée exige un nouvel identifiant de version).
9. **Problèmes vus dans le navigateur puis corrigés** : identifiants bruts dans les conditions (voir 2) ; valeur « Obtenu » très longue non tronquée, désormais tronquée à 300 caractères (commit `5237c72`).

## 6. Limites réelles

- Le correcteur ne fonctionne qu’avec les outils installés sur le PC (gcc, Python, valgrind, bubblewrap, systemd utilisateur) ; aucune dégradation silencieuse n'est prévue.
- Le jeton est stocké dans les réglages locaux de l'application (exclu des sauvegardes, voir commit `e706156`).
- Les épreuves de théorie sont notées dans le navigateur, sans isolation (aucun code soumis).
- **Pas d'anti-triche contre un élève qui cherche à détecter le correcteur** : les tests cachés sont publics par conception (spec §12.4) et un programme peut se comporter différemment sous valgrind (par exemple `exec /usr/bin/true`). L'objectif est un entraînement honnête, pas un examen surveillé.
- Les épreuves de code ne fonctionnent que sur ce PC avec le correcteur ; sur téléphone ou Safari, seule la théorie est disponible.
- La norme C est partielle : 5 règles, pas le Coding Style complet.
- valgrind a des angles morts : débordements de pile et de variables globales non détectés.
- Une seule exécution à la fois ; les épreuves valgrind sont lentes.
- Seulement 7 compétences ont des épreuves ; les domaines sans épreuve ne peuvent pas atteindre « Maîtrisé ».
- Les révisions de contenu (v2) n'atteignent pas encore les bases existantes : il faut avancer le pointeur de version.
- Le statut n'est pas recalculé au démarrage (sans conséquence tant que `validityDays` vaut null).
- Un import en remplacement d'une ancienne sauvegarde vide l'historique d'évaluation, sans avertissement pour l'instant.
- Si le recalcul échoue après un run enregistré, l'interface affiche une erreur jusqu'au prochain run.

## 7. Pour aller plus loin

- **Linux / Bash** : ajouter une recette `bash` (sandbox identique, comparaison de stdout et du code de sortie) et des épreuves associées.
- **Correcteur cloud** : même protocole HTTP, hébergé ; exige authentification forte, quotas, isolation par conteneur et HTTPS, donc de revoir la politique d'origines et de jetons.
- **Safari** : contourner le contenu mixte en servant l'application en `http://localhost`, ou via un correcteur en HTTPS local de confiance.

## 8. Vérification navigateur

Observations du contrôleur, le 18 déc. 2026, sur l'aperçu `npm run preview` avec le correcteur réel, jeton de test temporaire hors de `~/.config` :

- Paramètres → Correcteur : « Connecté », isolation active, versions gcc 15.2.0, Python 3.14.4, sqlite 3.46.1, valgrind 3.26.0.
- Épreuve `my_strlen` et `my_strcpy`, solution fausse : « Échouée 50/100 », motif éliminatoire `my_strcpy("bonjour")` (sortie non terminée par `'\0'`).
- Solution correcte : « Réussie 100/100 », 15 tests réussis, tests cachés affichés « Détail non communiqué ».
- Correcteur arrêté puis soumission : « Erreur du moteur — tentative non comptée », « Aucune note », message « Correcteur injoignable : lance `npm run correcteur` ».
- Profil : « Manipuler des chaînes en C » Maîtrisée, les autres Non évaluées ; vue d'ensemble « Compétences démontrées 1 / 7 ».
- Problèmes vus puis corrigés : identifiants bruts dans les conditions (remplacés par les titres) ; valeur « Obtenu » très longue non tronquée (tronquée à 300 caractères).
