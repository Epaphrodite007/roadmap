# Roadmap 2027

Site web personnel (React, Vite, TypeScript) pour suivre le parcours vers 2027.
Les données restent dans le navigateur (IndexedDB), l'app fonctionne hors ligne.

## Commandes

- `npm run dev` : serveur de développement
- `npm test` : tests (Vitest)
- `npm run lint` : vérification des types
- `npm run build` : build de production dans `dist/`

## Évaluations et correcteur

L'onglet Évaluations note des épreuves versionnées (C, Python, SQL, théorie). Le code des langages est
exécuté par un **correcteur local** (`correcteur/`), jamais dans le navigateur, et toujours dans une sandbox
bubblewrap sous un scope systemd utilisateur limité.

- `npm run correcteur` : lance le correcteur sur `127.0.0.1:7357`. Il fait un auto-test d'isolation, affiche son
  résultat puis le jeton (créé dans `~/.config/roadmap-correcteur/token`, mode 600). Option : `--origin <url>`.
- Dans l'app, colle le jeton dans Paramètres, puis « Tester la connexion » : l'isolation doit être Active.
- `npm run test:correcteur` : tests d'intégration réels (vraie sandbox, vrai serveur HTTP). Sans bubblewrap,
  ils sont ignorés avec un avertissement visible, jamais comptés comme réussis.
- Correcteur arrêté, jeton faux ou isolation indisponible : le run est en erreur moteur, sans note, et la
  tentative n'est pas comptée.
- Seule la politique d'une compétence la valide ; une tâche, un module ou l'IA ne valident rien.
- Prérequis : Linux avec `bwrap`, `systemd-run --user`, `prlimit`, gcc, Python 3, valgrind. Safari est exclu
  (contenu mixte vers `http://127.0.0.1`). Détails : `correcteur/README.md`.
- Compte rendu de la phase : `docs/superpowers/plans/2026-12-15-moteur-evaluation-compte-rendu.md`.

## Documentation

- `docs/superpowers/specs/` : spécification et plans
- `docs/contenu-initial.md`, `docs/parcours-precharge.md`, `docs/presentation-roadmap-2027.md` : contenu et exigences d'origine
