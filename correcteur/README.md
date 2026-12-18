# Correcteur local

Petit serveur HTTP qui exécute le code soumis (C, Python, SQL) dans une sandbox
sur ton PC et renvoie des résultats bruts à l'application Roadmap 2027. Il
n'écoute que sur `127.0.0.1` (port 7357 par défaut) et exige un jeton.

## Lancer

```
npm run correcteur
```

Au démarrage, il lance un auto-test d'isolation réel, affiche son résultat, puis
le jeton. Options : `--port <n>` et `--origin <url>` (répétable).

Le jeton est créé au premier lancement dans
`~/.config/roadmap-correcteur/token` (mode 600, 32 octets en hexadécimal) et
réutilisé ensuite.

## Coller le jeton dans l'application

Dans Roadmap 2027, ouvre **Paramètres → Correcteur**, colle le jeton affiché au
démarrage (ou le contenu du fichier `token`) et enregistre. Tant que le jeton
est faux ou que le correcteur est arrêté, une soumission donne une erreur moteur
(« Jeton refusé » ou « Correcteur injoignable »), sans note ni tentative
consommée.

## Origines autorisées (`--origin`)

Par défaut, seules `http://localhost:5173` (dev) et `http://localhost:4173`
(aperçu) peuvent appeler le correcteur depuis un navigateur. Pour une autre
adresse de l'application :

```
npm run correcteur -- --origin https://mon-app.exemple
```

Une requête portant un en-tête `Origin` non autorisé reçoit un 403 sans en-tête
CORS. Une requête sans `Origin` (curl, tests) est acceptée si le jeton est
valide.

## Limite Safari

Safari bloque les appels d'une page `https://` vers `http://127.0.0.1`
(contenu mixte) et ne gère pas l'en-tête d'accès au réseau privé. L'évaluation
des langages doit donc se faire avec Chrome, Chromium ou Firefox, ou avec
l'application servie en `http://localhost`.

## Ce qui est isolé

Chaque test s'exécute dans bubblewrap, sous un scope systemd utilisateur :

- réseau coupé, `$HOME` de l'hôte invisible, pas de `/etc/passwd` ;
- CPU 5 s, horloge 10 s ;
- `MemoryMax=256M`, `MemorySwapMax=0`, `TasksMax=64` ;
- taille de fichier 10 Mo, sortie capturée 64 Ko.

Limites de soumission : 200 Ko au total, 20 fichiers au plus, noms conformes à
`/^[A-Za-z0-9_.-]{1,64}$/` (ni `.` ni `..`), corps de requête 1 Mo au plus. Les
exécutions sont traitées une par une.

Si l'auto-test d'isolation échoue, `/executer` répond `503 isolation-indisponible` :
le code soumis n'est jamais exécuté hors sandbox.

N'est pas isolé : la lecture des versions d'outils au démarrage (`--version`
sur des binaires système fixes). Le serveur lui-même tourne avec tes droits.
