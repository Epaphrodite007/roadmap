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
| `npm run test:correcteur` | 7 fichiers, **100 tests réussis, 0 échec, 0 ignoré** (durée 24,7 s) |
| dont `src/evaluation/scenarios.correcteur.test.ts` | **23 tests réussis** |
| `npm test` | 50 fichiers, **406 tests réussis** |
| `npm run lint` (`tsc --noEmit`) | réussi, sans erreur |
| `npm run build` | réussi (PWA, 20 entrées précachées) |

Premier passage des scénarios : 20 réussis, 3 en échec. Les 3 échecs étaient des erreurs de mes attentes, pas du moteur : (a) le barème de `py-fonctions` donne le poids 2 à `compter-mots` (j'avais compté 1), donc 4000 et non 3600 en « Fonctionnement » ; (b) `c-memoire` avec trois solutions fausses reste `EN_APPRENTISSAGE` (jamais maîtrisée, aucune épreuve échouée deux fois de suite), et non `A_CONSOLIDER` ; (c) la cause d'arrêt de la bombe mémoire était mal étiquetée par le correcteur (voir scénario 10 et constat 4, corrigés ensuite). Les attentes ont été corrigées après lecture du code, avec le calcul refait à la main (ci-dessous).

### Scénarios (résultats observés)

Le vrai `createServer` démarre sur un port éphémère après l'auto-test réel d'isolation (écho, réseau coupé, HOME invisible, `/etc/passwd` absent : 4 contrôles « ok »). `runAttempt` utilise le vrai client sur le `fetch` de Node, fake-indexeddb et le contenu réel.

| # | Scénario | Résultat observé |
|---|---|---|
| 1 | `c-strlen-strcpy` correct | `REUSSIE`, **100**, 15 tests PASS (10 exécutés + 5 de norme) |
| 2 | Solution fausse | `ECHOUEE`, **50** (brut 5016), éliminatoire : `cpy-bonjour` ; `len-null` en ERROR (plantage sur NULL) |
| 3 | Chaîne vide ratée (`my_strlen("")` renvoie -1) | seul `len-vide` en FAIL. À la main : limites = floor(20×100×2/3) = 1333, autres catégories 8000, brut 9333, note floor((9333+50)/100) = **93**, `REUSSIE` (aucun critique en échec, 93 ≥ 80). Observé : identique |
| 4a | Erreur de compilation | les 10 tests exécutés `SKIPPED`, `ECHOUEE`, note **15** : les 5 règles de norme (contrôle statique, sans compilation) restent PASS et valent 15 points, deux tests critiques non réussis |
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

Aucun bug du code existant n'a été révélé par les scénarios : aucun fichier source existant n'a été modifié dans cette tâche. Écarts et remarques :

1. **Attente du brief non conforme à la politique** : le scénario 6 annonçait `EN_PRATIQUE` puis `MAITRISEE` pour `c-chaines`. Cette politique n'exige qu'une épreuve ; un échec donne `EN_APPRENTISSAGE`, la réussite valide directement. `EN_PRATIQUE` est démontré sur `py-bases` (scénario 6b) et `c-memoire` (scénario 8). Le comportement du validateur est cohérent avec la spec.
2. **Message `unmet` avec identifiant brut** : pour une épreuve requise manquante, le validateur écrit « Épreuve 84f4207b-… : aucune réussite ≥ 80 » (identifiant à la place du titre). Cosmétique, à vérifier dans l'interface lors de la vérification navigateur ; non corrigé, hors périmètre.
3. **Compilation en échec** : les règles de norme (statiques) sont notées malgré tout, d'où une note de 15 et non 0. Cohérent avec « norme contrôlée sans exécution », mais à connaître.
4. **Bombe mémoire** : une première version du correcteur étiquetait tout `SIGKILL` « Temps CPU dépassé », ce qui ne prouvait pas la cause. Corrigé : le correcteur lit désormais le compteur `oom_kill` (`memory.events`) du scope systemd de l'exécution. Une vraie bombe mémoire donne `ERROR` « Mémoire dépassée (256 Mo) » (`oom_kill` > 0, environ 90 ms) ; une vraie boucle infinie reste `TIMEOUT` « Temps CPU dépassé (5 s) » (`oom_kill` = 0, 5 s). Un `SIGKILL` sans OOM et avant la limite CPU est étiqueté « Arrêté : limite de temps ou de mémoire dépassée », sans prétendre à une cause.

## 6. Limites restantes

- Le correcteur ne fonctionne qu’avec les outils installés sur le PC (gcc, Python, valgrind, bubblewrap, systemd utilisateur) ; aucune dégradation silencieuse n'est prévue.
- Une seule exécution à la fois (file d'attente) : un lot de tests valgrind est lent.
- La norme C est partielle (5 règles).
- Le jeton est stocké dans les réglages locaux de l'application (exclu des sauvegardes, voir commit `e706156`).
- Les épreuves de théorie sont notées dans le navigateur, sans isolation (aucun code soumis).
- Les épreuves fournies couvrent 7 compétences ; les autres compétences de la roadmap n'ont pas d'épreuve.

## 7. Pour aller plus loin

- **Linux / Bash** : ajouter une recette `bash` (sandbox identique, comparaison de stdout et du code de sortie) et des épreuves associées.
- **Correcteur cloud** : même protocole HTTP, hébergé ; exige authentification forte, quotas, isolation par conteneur et HTTPS, donc de revoir la politique d'origines et de jetons.
- **Safari** : contourner le contenu mixte en servant l'application en `http://localhost`, ou via un correcteur en HTTPS local de confiance.
- Traduire l'identifiant d'épreuve en titre dans les raisons de non-validation (constat 2).

## 8. Vérification navigateur

**À compléter par le contrôleur.** Étapes prévues (`npm run correcteur` + `npm run preview`) : coller le jeton ; « Tester la connexion » affiche l'isolation Active ; soumettre `c-strlen-strcpy` faux puis correct ; ouvrir le rapport puis la comparaison ; recharger la page et retrouver l'historique ; arrêter le correcteur et soumettre : « ne compte pas ». Captures dans `captures/evaluations/`.

Résultat : _à compléter_.
