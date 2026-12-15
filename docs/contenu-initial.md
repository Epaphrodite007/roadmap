# Roadmap 2027 — contenu initial à précharger

> Rédigé par Claude le 15/12/2026 à partir de `parcours-precharge.md`. **À relire par Epaphrodite** avant d'être transcrit dans le site.
>
> **Légende de l'origine de chaque élément :**
> - **[F]** : *fourni*, c'est-à-dire repris de ce que tu as écrit.
> - **[P]** : *proposé*, c'est-à-dire une estimation ou un contenu pédagogique de Claude. Tu peux le modifier ou le supprimer.
>
> **Durées :** ce sont des estimations de travail personnel, hors cours Epitech.
>
> **Niveau initial :** toutes les compétences démarrent à « À évaluer ». Aucune ne commence à « Maîtrisé ».

---

## 1. Profil et objectif

**Profil [F] :**
- Étudiant en 2e année de droit à la FADESP (Université d'Abomey-Calavi).
- Étudiant à Epitech Bénin, en informatique.
- Travaille sous Ubuntu.
- Apprentissage orienté pratique et projets, pour pouvoir démontrer ses compétences à un recruteur.

**Objectif prioritaire [F] : « Obtenir un stage informatique en France via Epitech »**
- Début souhaité : 01/06/2027.
- Durée : 4 mois minimum, 5 mois de préférence.
- Période possible : de juin à décembre 2027.
- Fin au plus tard le 31/12/2027.
- Début des candidatures : 01/02/2027.
- Préparation du profil : dès maintenant.

**Objectifs secondaires**, un par phase :

| Objectif | Échéance | Origine |
|---|---|---|
| Consolider les fondamentaux (C, Python, Git, Linux, réseaux) | 31/01/2027 | [F] |
| Construire une première API REST connectée à PostgreSQL | 28/02/2027 | [F] |
| Lancer les candidatures de stage | 28/02/2027 | [F] |
| Livrer une application backend complète, de niveau portfolio | 31/03/2027 | [F] |
| Savoir sécuriser une API et expliquer les risques courants | 30/04/2027 | [F] |
| Profil professionnel prêt (3 projets max, CV, portfolio, LinkedIn, entretiens) | 31/05/2027 | [F] |
| Signer une convention de stage qui respecte les contraintes | 31/05/2027 | [P] (date cible, à ajuster) |
| Effectuer le stage et tenir le journal des compétences | 31/12/2027 | [F] |

---

## 2. Feuille de route (phases) [F]

Les objectifs, priorités et résultats attendus de chaque phase sont repris tels quels de ton parcours. Les jalons de calendrier ci-dessous sont ajoutés par Claude [P].

| Phase | Dates | Objectif | Jalons ajoutés au calendrier |
|---|---|---|---|
| 1 | 15/12/2026 – 31/01/2027 | Consolider les fondamentaux | Bilan de mi-phase le 03/01 ; fin de phase le 31/01 |
| 2 | 01/02 – 28/02/2027 | Commencer à construire des applications | **Début des candidatures le 01/02** ; première API le 28/02 |
| 3 | 01/03 – 31/03/2027 | Application backend complète | v1 du projet backend le 31/03 |
| 4 | 01/04 – 30/04/2027 | Systèmes, réseaux, cybersécurité | Revue de sécurité du projet backend le 30/04 |
| 5 | 01/05 – 31/05/2027 | Finaliser le profil professionnel | Portfolio en ligne le 15/05 ; simulations d'entretien |
| 6 | 01/06 – 31/12/2027 | Obtenir et effectuer le stage | **Début de stage visé le 01/06** ; **fin au plus tard le 31/12** |

Un bilan de fin de phase est prévu à chaque dernière date de phase [P].

---

## 3. Compétences (Learning Roadmap)

**Comment lire cette section :**
- La **priorité** et l'**objectif** de chaque compétence sont fournis [F].
- Les **notions** reprennent ta liste, regroupée en modules [F pour les notions, P pour le regroupement].
- Les exercices, mini-projets, critères, durées et ressources sont proposés [P], sauf mention contraire.
- Les ressources sont des documentations officielles ou des références reconnues.

### Dépendances entre compétences [P]

- Backend & API ← Python (fondamentaux), SQL (bases), Réseaux (HTTP).
- SQL → intégration dans une API ← Backend (bases).
- Docker ← Linux (bases).
- Cybersécurité ← Linux, Réseaux, Backend (pour la sécurité des API).
- Git est transversal : il est utilisé dans tous les exercices dès la phase 1.

---

### A. Programmation en C

- **Priorité :** élevée [F].
- **Contexte [F] :** déjà exposé via Epitech. Le niveau reste à évaluer.
- **Objectif [F] :** résoudre des exercices algorithmiques sans assistance permanente, en respectant l'**Epitech C Coding Style v7.1**.

**Critères de maîtrise [P] :**
1. Écrire de mémoire une liste chaînée générique (création, ajout, suppression, libération) sans fuite (Valgrind : 0 octet perdu).
2. Résoudre 10 exercices algorithmiques de difficulté 2 ou plus sans aide extérieure, en moins de 45 min chacun.
3. Expliquer la complexité de ses algorithmes de tri et de recherche.
4. Déboguer un crash avec GDB (backtrace, points d'arrêt).
5. Livrer un projet avec un Makefile propre, conforme au Coding Style (0 faute majeure).

| # | Module | Phase | Durée | Notions [F] |
|---|---|---|---|---|
| A1 | Bases et rigueur | 1 | 6 h | Variables et types, conditions et boucles, fonctions et modularité, compilation et erreurs, Coding Style |
| A2 | Pointeurs, tableaux et chaînes | 1 | 8 h | Pointeurs, tableaux, chaînes de caractères |
| A3 | Mémoire dynamique | 1 | 8 h | Allocation dynamique, gestion de la mémoire, débogage |
| A4 | Structures et listes chaînées | 1 | 8 h | Structures, listes chaînées |
| A5 | Algorithmique | 1–2 | 10 h | Tri, recherche, récursivité, complexité |
| A6 | Fichiers et programmation système | 2–4 | 10 h | Manipulation de fichiers, programmation système, qualité et organisation du code |

**A1 — Bases et rigueur**
- *Exercices :* `my_strlen`, `my_putnbr` et `my_getnbr`, avec gestion des négatifs et du dépassement.
- *Mise en place :* un Makefile (`all`, `clean`, `fclean`, `re`) et une vérification du Coding Style sur tous les fichiers.
- *Critère :* tous les exercices compilent avec `-Wall -Wextra` sans avertissement, et respectent le Coding Style.

**A2 — Pointeurs, tableaux et chaînes**
- *Exercices :* `my_swap`, `my_revstr`, `my_strcpy` et `my_strncpy`, `my_str_to_word_array`, puis tri d'un tableau d'entiers par pointeurs.
- *Critère :* savoir expliquer `*p`, `&x`, `p[i]` et `*(p + i)`, et réussir les 5 exercices sans aide.

**A3 — Mémoire dynamique**
- *Exercices :* `my_strdup`, puis un tableau dynamique redimensionnable (`push`, `pop`, `free`).
- *Débogage :* corriger 3 programmes fournis qui fuient ou plantent, en s'aidant de Valgrind et GDB.
- *Mini-projet :* un mini-allocateur pédagogique (un pool de blocs de taille fixe).
- *Critère :* Valgrind n'affiche aucune erreur ni aucune fuite sur tous les exercices.

**A4 — Structures et listes chaînées**
- *Exercices :* une liste chaînée (`push_front`, `push_back`, `delete_if`, `reverse`, `sort`), puis une pile et une file construites dessus.
- *Mini-projet :* un carnet de contacts en ligne de commande (ajout, recherche, suppression, sauvegarde dans un fichier à partir du module A6).
- *Critère :* la liste est réécrite de mémoire en moins de 40 min, sans fuite.

**A5 — Algorithmique**
- *Exercices :*
  - tri à bulles, tri par insertion, tri fusion et tri rapide, avec mesure du temps d'exécution ;
  - recherche dichotomique ;
  - récursivité : factorielle, puissance, permutations, N-reines (8 dames).
- *Pratique régulière :* 2 exercices algorithmiques par semaine, sans aide.
- *Critère :* savoir justifier O(n²) ou O(n log n) pour chaque tri, et réussir 10 exercices autonomes (critère de maîtrise n° 2).

**A6 — Fichiers et programmation système**
- *Exercices :* `open`, `read` et `write` pour une version simplifiée de `cat` et `wc`, la gestion de `errno`, puis `fork`, `exec` et `wait` (mini-shell à 1 commande).
- *Mini-projet :* un mini-shell (commande, arguments, `cd`, `exit`).
- *Critère :* tous les cas d'erreur système sont gérés, et le code est découpé en fichiers et modules.

**Ressources :**
- cppreference, partie C : https://en.cppreference.com/w/c
- Pages de manuel Linux : https://man7.org/linux/man-pages/
- Démarrage rapide de Valgrind : https://valgrind.org/docs/manual/quick-start.html
- Documentation GDB : https://sourceware.org/gdb/documentation/
- Epitech C Coding Style v7.1 : document de l'intranet Epitech [F].

**Projets liés :** ORGANIZED et 104neutrinos (voir §4).

---

### B. Python

- **Priorité :** élevée [F].
- **Objectif [F] :** développer seul des programmes Python structurés et maintenables.

**Critères de maîtrise [F], repris de ton exemple :**
1. Écrire des fonctions.
2. Manipuler les structures de données.
3. Utiliser les exceptions.
4. Créer des classes.
5. Organiser un projet.
6. Écrire des tests.
7. Développer une application fonctionnelle.

| # | Module | Phase | Durée | Notions [F] |
|---|---|---|---|---|
| B1 | Fondamentaux | 1 | 8 h | Syntaxe et types, conditions et boucles, fonctions, chaînes |
| B2 | Structures de données | 1 | 6 h | Listes, tuples, dictionnaires, ensembles |
| B3 | Robustesse et organisation | 1 | 6 h | Exceptions, modules et packages, fichiers, environnements virtuels, dépendances, débogage |
| B4 | Programmation orientée objet | 2 | 8 h | POO, classes, héritage |
| B5 | Tests et données | 2 | 6 h | Tests automatisés, manipulation de données |
| B6 | Python appliqué | 2 | 6 h | Consommation d'API, préparation au backend |

**B1 — Fondamentaux**
- *Exercices :* FizzBuzz paramétrable, détection de palindromes, conversion de bases, puis le jeu « devine le nombre ».
- *Critère :* 4 scripts fonctionnels, avec des fonctions documentées.

**B2 — Structures de données**
- *Exercices :* compter les mots d'un texte (dictionnaire), trouver des doublons (ensemble), trier des enregistrements (tuples), et un gestionnaire de dépenses en mémoire.
- *Critère :* savoir choisir la bonne structure et justifier son choix.

**B3 — Robustesse et organisation**
- *Exercices :* un lecteur de CSV avec gestion des erreurs, un projet découpé en package avec `venv` et `requirements.txt`, et un débogage avec `pdb`.
- *Mini-projet :* un gestionnaire de tâches en ligne de commande (sauvegarde JSON, exceptions, package).
- *Critère :* le projet s'installe de zéro dans un environnement virtuel propre.

**B4 — Programmation orientée objet**
- *Exercices :* modéliser une bibliothèque (Livre, Membre, Emprunt), avec héritage et polymorphisme, et refactoriser le mini-projet B3 en classes.
- *Critère :* savoir expliquer encapsulation, héritage et composition sur son propre code.

**B5 — Tests et données**
- *Exercices :* écrire des tests pytest pour B3 et B4 (au moins 80 % des fonctions couvertes), et analyser un CSV (agrégations, sans bibliothèque puis avec pandas en option).
- *Critère :* `pytest` passe, avec des tests utiles (cas limites et erreurs).

**B6 — Python appliqué**
- *Exercices :* consommer une API publique avec `requests` (pagination, erreurs, délai d'attente), puis un petit client météo ou de taux de change.
- *Critère :* les erreurs réseau sont gérées, la clé d'API est dans une variable d'environnement, et le dépôt est propre.

**Ressources :**
- Le tutoriel Python officiel (en français) : https://docs.python.org/fr/3/tutorial/
- `venv` : https://docs.python.org/fr/3/library/venv.html
- pytest : https://docs.pytest.org/
- Requests : https://requests.readthedocs.io/

---

### C. Backend et développement d'API

- **Priorité :** élevée [F].
- **Objectif [F] :** concevoir et développer une API complète, sécurisée, documentée et testée.
- **Dépendances :** B1–B4, D1–D2 et G (HTTP).

**Critères de maîtrise [P] :**
1. Concevoir et implémenter une API REST (CRUD sur au moins 3 ressources liées).
2. Valider toutes les entrées et renvoyer des erreurs cohérentes (codes HTTP, format d'erreur unique).
3. Mettre en place une authentification par jeton et des permissions par rôle.
4. Couvrir le code par des tests unitaires et d'intégration (au moins 70 %).
5. Fournir une documentation OpenAPI et un README d'installation.
6. Savoir expliquer l'architecture choisie à l'oral (5 min).

| # | Module | Phase | Durée | Notions [F] |
|---|---|---|---|---|
| C1 | HTTP et REST | 1–2 | 4 h | HTTP, fonctionnement du Web, API REST |
| C2 | FastAPI : les bases | 2 | 8 h | Routes et contrôleurs, validation, gestion des erreurs, documentation d'API |
| C3 | Utilisateurs et sécurité d'accès | 2–3 | 8 h | Authentification, autorisations et permissions, gestion des utilisateurs |
| C4 | Architecture et tests | 3 | 8 h | Architecture backend, tests unitaires et d'intégration |
| C5 | Sécurité des API | 4 | 6 h | Sécurité des API (lien avec H5) |

**C1 — HTTP et REST**
- *Exercices :* explorer des requêtes avec `curl -v` (méthodes, en-têtes, codes), puis concevoir sur papier les routes d'une API « bibliothèque ».
- *Critère :* savoir expliquer GET, POST, PUT, PATCH et DELETE, les codes 2xx, 4xx et 5xx, et l'idempotence.

**C2 — FastAPI : les bases**
- *Exercices :* une API de tâches en mémoire (CRUD), avec validation Pydantic, codes d'erreur et documentation `/docs`.
- *Critère :* tous les cas d'erreur renvoient le bon code.

**C3 — Utilisateurs et sécurité d'accès**
- *Exercices :* inscription et connexion (mots de passe hachés), jeton JWT, routes protégées, rôle administrateur.
- *Critère :* un utilisateur ne peut ni lire ni modifier les données d'un autre (vérifié par un test).

**C4 — Architecture et tests**
- *Exercices :* découper l'API en couches (routes, services, accès aux données), avec des tests pytest et `TestClient`.
- *Critère :* les critères de maîtrise n° 4 et n° 5.

**C5 — Sécurité des API**
- *Exercices :* passer l'API au crible de l'OWASP API Security Top 10, puis ajouter une limite de requêtes, une configuration CORS et une politique de logs.
- *Critère :* un rapport de sécurité d'une page dans le README.

**Ressources :**
- Le tutoriel FastAPI : https://fastapi.tiangolo.com/fr/tutorial/
- La documentation HTTP de MDN : https://developer.mozilla.org/fr/docs/Web/HTTP
- Pydantic : https://docs.pydantic.dev/
- OWASP API Security : https://owasp.org/API-Security/

**Projet lié :** le projet backend complet (§4).

---

### D. Bases de données et SQL

- **Priorité :** élevée [F].
- **Objectif [F] :** concevoir et exploiter une base de données relationnelle dans une application réelle.

**Critères de maîtrise [F], repris de ton exemple :**
1. Comprendre les concepts relationnels.
2. Écrire des requêtes SQL.
3. Réaliser des jointures.
4. Concevoir une base cohérente.
5. Connecter PostgreSQL à une API.
6. Réaliser un petit projet fonctionnel.

| # | Module | Phase | Durée | Notions [F] |
|---|---|---|---|---|
| D1 | Modélisation | 2 | 5 h | Modélisation, tables et relations, clés primaires et étrangères, normalisation |
| D2 | Requêtes | 2 | 8 h | Requêtes, SELECT, INSERT, UPDATE et DELETE, jointures, agrégations |
| D3 | PostgreSQL en pratique | 2 | 6 h | PostgreSQL, contraintes, index, transactions |
| D4 | Base et API | 2–3 | 6 h | Intégration d'une base dans une API, sécurité des bases |

**D1 — Modélisation**
- *Exercices :* le schéma d'une bibliothèque, puis celui du projet backend (diagramme et justification des clés), et la normalisation d'une table mal conçue jusqu'en 3NF.
- *Critère :* un schéma relu et justifié.

**D2 — Requêtes**
- *Exercices :* 30 requêtes progressives sur une base d'exemple : filtres, tris, jointures (INNER, LEFT), GROUP BY et HAVING, sous-requêtes.
- *Critère :* 25 requêtes sur 30 réussies sans aide.

**D3 — PostgreSQL en pratique**
- *Exercices :* installer PostgreSQL sous Ubuntu, créer des rôles, poser des contraintes (NOT NULL, UNIQUE, CHECK, FK), comparer `EXPLAIN` avant et après un index, et écrire une transaction de virement avec ROLLBACK.
- *Critère :* savoir expliquer ACID et l'utilité d'un index sur son propre exemple.

**D4 — Base et API**
- *Exercices :* connecter l'API C2 à PostgreSQL (SQLAlchemy ou psycopg), gérer les migrations, utiliser des requêtes paramétrées et un compte de base aux droits minimaux.
- *Critère :* les critères de maîtrise n° 5 et n° 6.

**Ressources :**
- Le tutoriel PostgreSQL : https://www.postgresql.org/docs/current/tutorial.html
- SQLAlchemy : https://docs.sqlalchemy.org/

---

### E. Linux et Bash

- **Priorité :** élevée [F].
- **Contexte [F] :** travaille déjà sous Ubuntu. Le niveau reste à évaluer.
- **Objectif [F] :** travailler efficacement sous Linux sans dépendre d'une interface graphique.

**Critères de maîtrise [P] :**
1. Passer une journée de travail entièrement au terminal (fichiers, processus, paquets, Git).
2. Écrire un script Bash robuste, avec arguments, erreurs et `set -euo pipefail`.
3. Diagnostiquer un service en panne avec `systemctl` et `journalctl`.
4. Configurer un accès SSH par clé et un `~/.ssh/config`.
5. Réussir les niveaux 0 à 15 d'OverTheWire Bandit, un environnement d'entraînement autorisé.

| # | Module | Phase | Durée | Notions [F] |
|---|---|---|---|---|
| E1 | Terminal et fichiers | 1 | 5 h | Architecture Linux, système de fichiers, commandes essentielles |
| E2 | Permissions, utilisateurs, paquets | 1 | 5 h | Permissions, utilisateurs et groupes, gestion des paquets, variables d'environnement |
| E3 | Scripts Bash | 1 | 8 h | Scripts Bash, redirections et pipelines |
| E4 | Processus, services, journaux | 1–4 | 6 h | Processus, services, journaux, diagnostic |
| E5 | SSH et environnement de dev | 1 | 4 h | SSH, configuration d'un environnement de développement |

**E1 — Terminal et fichiers**
- *Exercices :* naviguer et chercher (`find`, `grep`, `less`), puis organiser ses dossiers Epitech uniquement au terminal.
- *Critère :* les 30 commandes essentielles sont connues.

**E2 — Permissions, utilisateurs, paquets**
- *Exercices :* modes `chmod` en octal et en symbolique, créer un utilisateur et un groupe, travailler avec `apt` et les dépôts, et gérer `PATH` et `.bashrc`.
- *Critère :* savoir expliquer `rwx` et `umask`.

**E3 — Scripts Bash**
- *Exercices :* un script de sauvegarde horodatée, un script qui analyse un fichier de log (`awk`, `sort`, `uniq`), et l'automatisation de la création d'un projet C (Makefile et squelette).
- *Critère :* le critère de maîtrise n° 2.

**E4 — Processus, services, journaux**
- *Exercices :* `ps`, `top`, `kill` et les signaux, puis lancer, arrêter et diagnostiquer un service (`nginx` ou `postgresql`) avec `journalctl`.
- *Critère :* le critère de maîtrise n° 3.

**E5 — SSH et environnement de dev**
- *Exercices :* générer une clé SSH, l'ajouter à GitHub, écrire un `~/.ssh/config`, et versionner ses dotfiles.
- *Critère :* le critère de maîtrise n° 4.

**Ressources :**
- Linux Journey : https://linuxjourney.com/
- Le manuel GNU Bash : https://www.gnu.org/software/bash/manual/
- OverTheWire Bandit : https://overthewire.org/wargames/bandit/

---

### F. Git et GitHub

- **Priorité :** élevée [F].
- **Objectif [F] :** être autonome en gestion de versions et présenter des dépôts propres à un recruteur.

**Critères de maîtrise [P] :**
1. Résoudre seul un conflit de fusion.
2. Travailler par branches et ouvrir une pull request avec une description.
3. Tenir un historique lisible (messages clairs, commits atomiques).
4. Rédiger un README professionnel (but, installation, utilisation, captures).
5. Avoir 3 dépôts présentables.

| # | Module | Phase | Durée | Notions [F] |
|---|---|---|---|---|
| F1 | Bases | 1 | 4 h | Initialisation, add, commit, push, pull, `.gitignore`, historique |
| F2 | Branches et conflits | 1 | 5 h | Branches, merge, résolution de conflits, dépôts distants |
| F3 | Collaboration | 1–2 | 4 h | Pull requests, collaboration, gestion des versions (tags) |
| F4 | Présentation | 5 | 4 h | README professionnels, organisation de projets, bonnes pratiques |

**F1 — Bases**
- *Exercices :* versionner tous les exercices C et Python dans un dépôt « exercices », avec un `.gitignore` adapté (binaires, `__pycache__`, `.venv`).
- *Critère :* 2 semaines de commits réguliers.

**F2 — Branches et conflits**
- *Exercices :* provoquer puis résoudre 3 conflits, et comparer `merge` et `rebase` sur un dépôt de test.
- *Critère :* le critère de maîtrise n° 1.

**F3 — Collaboration**
- *Exercices :* un workflow avec branches et PR sur ses propres projets, une issue et une PR qui la ferme, et des versions taguées.
- *Critère :* le critère de maîtrise n° 2.

**F4 — Présentation**
- *Exercices :* réécrire les README des 3 projets portfolio et nettoyer les dépôts.
- *Critère :* les critères de maîtrise n° 4 et n° 5.

**Ressources :**
- Pro Git (en français) : https://git-scm.com/book/fr/v2
- La documentation GitHub : https://docs.github.com/fr

---

### G. Réseaux informatiques

- **Priorité :** élevée [F].
- **Objectif [F] :** comprendre les communications entre machines et diagnostiquer des problèmes réseau.

**Critères de maîtrise [P] :**
1. Calculer un plan d'adressage avec des sous-réseaux.
2. Expliquer ce qui se passe quand on tape une URL : DNS, TCP, TLS, HTTP.
3. Diagnostiquer une panne avec `ping`, `ip`, `ss`, `dig`, `traceroute` et `curl`.
4. Lire une capture Wireshark (handshake TCP, requête DNS, requête HTTP).
5. Écrire un client et un serveur TCP par sockets.

| # | Module | Phase | Durée | Notions [F] |
|---|---|---|---|---|
| G1 | Modèles et adressage | 1 | 6 h | OSI, TCP/IP, IPv4 et IPv6, masques et sous-réseaux |
| G2 | Services essentiels | 1 | 5 h | DNS, DHCP, HTTP et HTTPS |
| G3 | Transport et sockets | 1–4 | 6 h | TCP et UDP, ports et sockets |
| G4 | Routage et filtrage | 4 | 6 h | Routage, pare-feu, NAT, SSH |
| G5 | Diagnostic et analyse | 4 | 6 h | Diagnostic réseau, analyse des communications, configuration réseau |

**G1 — Modèles et adressage**
- *Exercices :* 20 exercices de calcul de sous-réseaux, puis le plan d'adressage d'un petit réseau.
- *Critère :* le critère de maîtrise n° 1.

**G2 — Services essentiels**
- *Exercices :* `dig` sur plusieurs domaines, suivre un DHCP dans les logs, et comparer HTTP et HTTPS avec `curl -v`.
- *Critère :* le critère de maîtrise n° 2, expliqué à l'écrit.

**G3 — Transport et sockets**
- *Exercices :* un écho TCP client et serveur en Python (et en C en phase 4), puis une comparaison avec UDP.
- *Critère :* le critère de maîtrise n° 5.

**G4 — Routage et filtrage**
- *Exercices :* lire une table de routage, des règles `ufw` et `nftables` dans une VM, comprendre le NAT de sa box, et mettre en place un tunnel SSH.
- *Critère :* savoir expliquer le chemin d'un paquet de son PC à un serveur.

**G5 — Diagnostic et analyse**
- *Exercices :* 5 scénarios de panne à diagnostiquer dans une VM, et 3 captures Wireshark à commenter.
- *Critère :* les critères de maîtrise n° 3 et n° 4.

**Ressources :**
- Le centre d'apprentissage Cloudflare : https://www.cloudflare.com/fr-fr/learning/
- Le guide de l'utilisateur Wireshark : https://www.wireshark.org/docs/wsug_html_chunked/
- La documentation HTTP de MDN

---

### H. Cybersécurité

- **Priorité [F] :** élevée, à développer progressivement après les fondamentaux.
- **Objectif [F] :** identifier les risques courants, sécuriser une application et expliquer les mesures prises.
- **Règle [F] :** les exercices pratiques se font **uniquement dans des environnements autorisés et contrôlés** : sa propre VM, ses propres applications, et des plateformes d'entraînement faites pour ça.
- **Dépendances :** E, G et C.

**Critères de maîtrise [P] :**
1. Expliquer la triade CIA et une analyse de risque simple sur son propre projet.
2. Expliquer les 10 catégories de l'OWASP Top 10, avec un exemple de correctif pour chacune.
3. Durcir une VM Linux (utilisateurs, SSH, pare-feu, mises à jour, journaux).
4. Livrer le rapport de sécurité du projet backend.
5. Réussir 10 labs de la Web Security Academy de PortSwigger.

| # | Module | Phase | Durée | Notions [F] |
|---|---|---|---|---|
| H1 | Fondamentaux | 1–4 | 4 h | Fondamentaux, CIA, gestion des risques |
| H2 | Identités et secrets | 4 | 5 h | Authentification, contrôle d'accès, mots de passe et secrets, cryptographie fondamentale |
| H3 | Systèmes et réseaux | 4 | 6 h | Sécurité Linux, sécurité réseau, journalisation et surveillance |
| H4 | Applications Web | 4 | 8 h | OWASP Top 10, sécurité Web, développement sécurisé |
| H5 | Vulnérabilités et tests | 4 | 6 h | Analyse de vulnérabilités, sécurité des API, introduction aux tests de sécurité autorisés |

**H1 — Fondamentaux**
- *Exercice :* une fiche de risques sur ses propres comptes et projets.
- *Critère :* le critère de maîtrise n° 1.

**H2 — Identités et secrets**
- *Exercices :* hachage et chiffrement (bcrypt comparé à SHA-256), clés asymétriques, gestion des secrets (`.env` hors Git), et un gestionnaire de mots de passe.
- *Critère :* aucun secret dans ses dépôts (vérifié avec un outil de détection).

**H3 — Systèmes et réseaux**
- *Exercices :* durcir une VM Ubuntu et surveiller `auth.log`.
- *Critère :* le critère de maîtrise n° 3.

**H4 — Applications Web**
- *Exercices :* les labs PortSwigger (injection SQL, XSS, contrôle d'accès), puis corriger ces failles dans une application volontairement vulnérable installée **en local**.
- *Critère :* les critères de maîtrise n° 2 et n° 5.

**H5 — Vulnérabilités et tests**
- *Exercices :* `pip-audit` sur ses projets, un scan de sa propre API avec OWASP ZAP en local, et la rédaction du rapport.
- *Critère :* le critère de maîtrise n° 4.

**Ressources :**
- OWASP Top 10 : https://owasp.org/Top10/
- La Web Security Academy de PortSwigger : https://portswigger.net/web-security
- Le site de l'ANSSI : https://cyber.gouv.fr/
- OverTheWire

---

### I. Docker et déploiement

- **Priorité :** intermédiaire [F].
- **Objectif [F] :** préparer et exécuter une application dans un environnement reproductible.
- **Dépendance :** E.

**Critères de maîtrise [P] :**
1. Écrire un Dockerfile optimisé (image légère, utilisateur non-root).
2. Lancer l'API et PostgreSQL avec Docker Compose (volumes, réseau, variables d'environnement).
3. Démarrer le projet backend avec une seule commande sur une machine neuve.
4. Expliquer la différence entre un conteneur et une VM.

| # | Module | Phase | Durée | Notions [F] |
|---|---|---|---|---|
| I1 | Concepts et premiers conteneurs | 2 | 4 h | Virtualisation et conteneurisation, images et conteneurs |
| I2 | Dockerfile et données | 2–3 | 5 h | Dockerfile, volumes, variables d'environnement |
| I3 | Compose et déploiement | 3 | 6 h | Réseaux Docker, Compose, conteneuriser une API et PostgreSQL, notions de déploiement |

**I1 — Concepts et premiers conteneurs**
- *Exercices :* `docker run`, `ps`, `logs` et `exec`, puis lancer PostgreSQL dans un conteneur.
- *Critère :* le critère de maîtrise n° 4.

**I2 — Dockerfile et données**
- *Exercice :* conteneuriser le client Python B6, puis l'API C2.
- *Critère :* le critère de maîtrise n° 1.

**I3 — Compose et déploiement**
- *Exercices :* un `compose.yaml` pour l'API et PostgreSQL, puis une notion de déploiement sur une VM ou un service gratuit.
- *Critère :* les critères de maîtrise n° 2 et n° 3.

**Ressources :**
- Docker, démarrage : https://docs.docker.com/get-started/
- Docker Compose : https://docs.docker.com/compose/

---

### J. Compétences professionnelles complémentaires

- **Priorité :** complémentaire [P], car ton parcours ne la précise pas.
- **Objectif [P] :** savoir présenter, documenter et défendre son travail devant un recruteur français.

**Critères de maîtrise [P] :**
1. Lire une documentation technique en anglais sans traduction.
2. Présenter un projet en 5 minutes.
3. Réussir 3 simulations d'entretien technique.
4. Avoir un CV, un portfolio et un profil LinkedIn validés.

| # | Module | Phase | Durée | Notions [F] |
|---|---|---|---|---|
| J1 | Anglais technique et documentation | 1–5 (continu) | 1 h/sem | Anglais technique, lecture de documentation, recherche de solutions |
| J2 | Résolution de problèmes et écrit | 1–5 | 4 h | Résolution de problèmes, rédaction de documentation, communication technique |
| J3 | Équipe et présentation | 3–5 | 4 h | Travail en équipe, présentation de projets |
| J4 | Entretiens techniques | 5 | 8 h | Préparation aux entretiens techniques |

**J1 — Anglais technique et documentation**
- *Exercices :* lire une page de documentation officielle par semaine et la résumer en 5 lignes en anglais, puis tenir un glossaire.
- *Critère :* le critère de maîtrise n° 1.

**J2 — Résolution de problèmes et écrit**
- *Exercices :* tenir un journal « problème, recherche, solution » pour chaque blocage, et documenter un projet.
- *Critère :* au moins 10 entrées dans le journal.

**J3 — Équipe et présentation**
- *Exercices :* une démo de 5 min du projet backend (enregistrée), puis faire relire son code par un camarade.
- *Critère :* le critère de maîtrise n° 2.

**J4 — Entretiens techniques**
- *Exercices :* une banque de questions (C, Python, SQL, réseaux, sécurité, Git), des exercices au tableau, puis des simulations avec l'assistant IA et avec une vraie personne.
- *Critère :* le critère de maîtrise n° 3.

---

## 4. Projets (Project Lab)

| Projet | Nature | Statut initial | Compétences | Origine |
|---|---|---|---|---|
| ORGANIZED | Epitech (C) | **À vérifier** | A, E, F | [F] |
| 104neutrinos | Epitech | **À vérifier** | A (et les maths du sujet) | [F] |
| Application backend complète | Portfolio, pièce centrale | Idée | B, C, D, I, F, H | [F] |
| Projet systèmes / réseaux / cybersécurité | Portfolio | Idée, réalisation à choisir | E, G, H | [F] |
| NOVA | À inventorier | À inventorier | À préciser | [F] |
| QuiVote | À inventorier | À inventorier | À préciser | [F] |
| ABYSS | À inventorier | À inventorier | À préciser | [F] |

**Projets Epitech (ORGANIZED, 104neutrinos) :**
- Chaque fiche contient des champs vides à remplir : objectifs pédagogiques, fonctionnalités, difficultés rencontrées, compétences mobilisées, tests, corrections, livrables.
- *Première tâche :* « Vérifier l'état réel du projet et remplir la fiche ».
- Ton parcours précise que ce sont des projets en C. Pour 104neutrinos, dont le sujet n'est pas détaillé, la compétence principale est à confirmer.

**Application backend complète [F] :**
- Technologies : Python, FastAPI, PostgreSQL, authentification, permissions, tests, Docker, documentation.
- *Jalons [P] :* sujet et modélisation le 07/03 ; API CRUD et base de données le 14/03 ; authentification et permissions le 21/03 ; tests, Docker et documentation (v1) le 31/03 ; revue de sécurité le 30/04.
- *Sujets proposés [P], à choisir :*
  - (a) une API de gestion de candidatures de stage ;
  - (b) une API de réservation de salles ou de matériel pour une école ;
  - (c) une API de bibliothèque juridique (textes, recherche, favoris), qui relierait ton double cursus droit et informatique.

**Projet systèmes / réseaux / cybersécurité [F, réalisation à choisir] :**
- *Idées [P], adaptées à ton niveau :*
  - (a) un outil d'audit de durcissement Linux en Bash ou Python (rapport de conformité d'une VM) ;
  - (b) un mini-scanner de ports et un serveur TCP multi-clients en C (sockets) ;
  - (c) un tableau de bord de surveillance des logs `auth.log` avec alertes ;
  - (d) un lab réseau documenté (VMs, pare-feu, NAT, DNS local) avec un guide de diagnostic.
- *Décision :* le choix est prévu le 31/03/2027, avec une tâche dédiée.

**NOVA, QuiVote, ABYSS :**
- *Une tâche par projet [P] :* « Inventorier : état, technologies, ce qui est démontrable ».
- Aucun n'est présenté comme projet de portfolio terminé.

---

## 5. Stage (Internship Tracker)

**Objectif et contraintes [F] :**
- Début le 01/06/2027.
- 4 mois minimum, 5 mois préférés.
- Fin au plus tard le 31/12/2027.
- Candidatures à partir du 01/02/2027.
- Pays : France.
- Via Epitech.

**Étapes [P]**, avec des dates indicatives modifiables :

| # | Étape | Période |
|---|---|---|
| 1 | Se renseigner sur la procédure de stage d'Epitech (convention, calendrier, contacts) | Avant le 15/01/2027 |
| 2 | Définir le poste visé et les critères (backend, systèmes, sécurité ; villes ; télétravail) | Avant le 25/01 |
| 3 | Préparer un premier CV informatique et un modèle de lettre | Avant le 31/01 |
| 4 | Construire une liste de 30 entreprises cibles, ajoutées une par une, **réelles**, recherchées par toi | Du 01/02 au 28/02 |
| 5 | Envoyer les candidatures, à un rythme proposé de 5 par semaine | À partir du 01/02 |
| 6 | Relancer à J+10 sans réponse (rappel automatique dans l'app) | En continu |
| 7 | Préparer les entretiens (fiche entreprise, questions techniques, présentation) | En continu |
| 8 | Démarches administratives : convention, visa ou titre de séjour selon ta situation, logement, assurance | Dès qu'une offre est acceptée |
| 9 | Préparer le départ | Mai 2027 |
| 10 | Pendant le stage : objectifs, journal des compétences, bilan mensuel | De juin à décembre 2027 |

Aucune entreprise, offre, candidature ni entretien n'est préchargé.

---

## 6. Organisation du temps [F, avec des réglages P]

**Créneaux suggérés (modèles modifiables, pas des événements) :**
- Matin : priorité Epitech, du lundi au vendredi, 09:00–12:30 [F pour le principe, P pour les heures].
- Soir : apprentissage perso, projets et stage, tous les jours, 18:30–21:00 [F pour le principe, P pour les heures].

**Charge perso hebdomadaire proposée [P] :**
- Charge Epitech faible : 12 h.
- Normale : 8 h.
- Forte : 4 h.

**Règles [F] :**
- **Reports :** un report conserve l'historique.
- **Échéances importantes :** elles ne sont jamais déplacées sans ton autorisation.
- **Période Epitech chargée :** l'assistant **propose** de réduire ou de décaler le perso non urgent.

**Révisions espacées [P] :** une révision est proposée à J+3 puis à J+10 après chaque module terminé.

---

## 7. Premières tâches (du 15/12/2026 au 27/12/2026) [P]

**Semaine du 14/12 (du mardi 15 au dimanche 20) :** charge supposée normale, soit environ 8 h perso. À ajuster dans l'app.

| Tâche | Lien | Durée | Échéance |
|---|---|---|---|
| Évaluer ton niveau en A, B, E, F et G : faire sans aide le premier exercice du premier module de chaque compétence, puis noter le résultat dans la note d'évaluation | A, B, E, F, G | 1 h 30 | 17/12 |
| Configurer l'environnement : dépôt Git « exercices », `.gitignore`, clé SSH sur GitHub | F1, E5 | 1 h | 16/12 |
| Exercices C A1 : `my_strlen`, `my_putnbr`, `my_getnbr`, avec Makefile et Coding Style | A1 | 2 h | 18/12 |
| Python B1 : lire les chapitres 3 et 4 du tutoriel, puis FizzBuzz et palindromes | B1 | 1 h 30 | 19/12 |
| Linux E1 : 30 commandes essentielles, puis Bandit niveaux 0 à 5 | E1 | 1 h | 20/12 |
| Vérifier l'état d'ORGANIZED et remplir sa fiche | Projet | 30 min | 20/12 |
| Vérifier l'état de 104neutrinos et remplir sa fiche | Projet | 30 min | 20/12 |

**Semaine du 21/12 (du lundi 21 au dimanche 27) :** semaine de Noël, charge à confirmer.

| Tâche | Lien | Durée | Échéance |
|---|---|---|---|
| C A2 : `my_swap`, `my_revstr`, `my_strcpy` | A2 | 2 h | 22/12 |
| Git F1 : committer tous les exercices, avec des messages clairs | F1 | 30 min | 22/12 |
| Python B1 : conversion de bases et « devine le nombre » | B1 | 1 h 30 | 23/12 |
| Réseaux G1 : modèles OSI et TCP/IP, puis 10 exercices de sous-réseaux | G1 | 2 h | 24/12 |
| Linux E2 : permissions et `chmod`, puis Bandit niveaux 6 à 10 | E2 | 1 h | 26/12 |
| Révision J+3 du module A1, avec 2 exercices refaits sans regarder | A1 | 30 min | 26/12 |
| Inventorier NOVA, QuiVote et ABYSS (3 tâches distinctes) | Projets | 3 × 20 min | 27/12 |
| Bilan hebdomadaire et génération de la semaine suivante | — | 20 min | 27/12 |

**Objectifs de la semaine du 14/12 [P] :**
1. Connaître mon niveau réel dans 5 compétences.
2. Avoir un environnement Git et SSH prêt.
3. Terminer le module C A1.

**Objectifs de la semaine du 21/12 [P] :**
1. Avancer en C A2 et en Python B1.
2. Commencer les réseaux.
3. Inventorier mes projets.

---

## 8. Points à valider par Epaphrodite

1. **Créneaux :** les horaires 09:00–12:30 et 18:30–21:00 viennent de l'app Android. Correspondent-ils à ta réalité ?
2. **Charge :** le plafond de **8 h perso par semaine** en charge Epitech normale te convient-il ?
3. **104neutrinos :** quel est le langage et le sujet ? Ton parcours le classe dans les projets C.
4. **Projet backend :** lequel des 3 sujets proposés préfères-tu ? Le choix peut attendre février.
5. **Compétence J :** sa priorité « complémentaire » te convient-elle ?
6. **Noël :** la semaine du 21/12 est-elle une semaine de travail perso normale ?
