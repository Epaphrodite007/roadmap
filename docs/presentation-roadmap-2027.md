# Présentation du projet — Roadmap 2027

## 1. Vue d'ensemble

**Roadmap 2027** est une application personnelle de planification, d'organisation et de suivi de progression, conçue pour m'accompagner dans la préparation de mon avenir académique et professionnel.

Son objectif principal est de centraliser dans un seul environnement mes activités quotidiennes, mes apprentissages techniques, mes projets informatiques et mes démarches de recherche de stage.

Il ne s'agit pas simplement d'une application de gestion de tâches. Roadmap 2027 doit fonctionner comme un véritable espace de pilotage personnel, capable de m'aider à définir des objectifs, organiser mon temps, mesurer mes progrès et identifier les prochaines actions à entreprendre.

## 2. Objectif principal

L'objectif prioritaire est de me préparer efficacement à obtenir un stage informatique en France à partir de juin 2027.

Pour atteindre cet objectif, l'application doit me permettre de :

- Organiser mon emploi du temps et mes activités.
- Suivre ma progression dans les différentes compétences informatiques.
- Planifier et gérer mes projets techniques.
- Définir des objectifs à court, moyen et long terme.
- Suivre mes candidatures et mes opportunités de stage.
- Identifier mes retards, mes difficultés et mes axes d'amélioration.
- Maintenir une organisation cohérente entre mes études, mes projets et mon apprentissage personnel.

## 3. Modules principaux

L'application devra être organisée autour des modules suivants :

### Dashboard
Un tableau de bord central présentant :
- Ma progression générale.
- Mes tâches du jour.
- Mes prochaines échéances.
- Mes objectifs actifs.
- Mes projets en cours.
- Mes activités récentes.
- Les suggestions pertinentes de l'assistant IA.
- Un compte à rebours jusqu'à juin 2027.

### Gestion des tâches
Un système complet permettant de créer, modifier, supprimer et organiser des tâches avec :
- Des priorités.
- Des statuts d'avancement.
- Des dates limites.
- Des sous-tâches.
- Des estimations de durée.
- Des catégories.
- Des liens vers des objectifs, projets ou compétences.

### Calendrier
Une interface permettant de visualiser et organiser les activités à l'échelle journalière, hebdomadaire et mensuelle.

### Learning Roadmap
Un espace dédié à mon apprentissage technique, notamment :
- Langage C et algorithmique.
- Python.
- Linux et Bash.
- Git et GitHub.
- Réseaux informatiques.
- Développement backend et API.
- SQL et bases de données.
- Docker.
- Cybersécurité.

Chaque compétence devra posséder un niveau, des modules d'apprentissage, des exercices, des objectifs et des critères de validation.

### Project Lab
Un espace pour organiser mes projets informatiques :
- Objectifs.
- Technologies utilisées.
- Fonctionnalités.
- Tâches associées.
- Étapes de développement.
- Progression.
- Livrables.
- Liens GitHub.

### Internship Tracker
Un module consacré à ma recherche de stage :
- Entreprises ciblées.
- Localisation.
- Offres de stage.
- Liens vers les annonces.
- Contacts.
- Dates de candidature.
- Statut des candidatures.
- Relances.
- Entretiens.
- Notes et documents associés.

### Analytics
Un espace de suivi de progression permettant de visualiser les compétences développées, les tâches accomplies, le temps consacré aux activités, l'avancement des projets et les résultats des candidatures.

### Assistant IA
Un assistant intelligent intégré à l'application, capable de :
- Construire des plans d'apprentissage.
- Transformer des objectifs en tâches concrètes.
- Proposer une organisation hebdomadaire.
- Analyser les retards et les conflits de planning.
- Suggérer des ajustements.
- Proposer des exercices.
- Préparer des entretiens techniques.
- Réaliser des bilans hebdomadaires.

L'assistant doit proposer des actions, mais ne jamais modifier silencieusement les échéances ou les données importantes.

### Paramètres
Gestion des thèmes, préférences d'affichage, configuration de l'IA, sauvegarde, restauration et gestion des données locales.

## 4. Intelligence artificielle

Roadmap 2027 utilisera une architecture IA hybride.

- **IA locale :** utilisation d'Ollama pour exécuter des modèles localement.
- **IA externe :** possibilité de connecter des fournisseurs d'IA via API.
- **Priorité au local :** les fonctionnalités compatibles doivent fonctionner sans envoyer systématiquement les données personnelles vers des services externes.
- **Contrôle utilisateur :** toute transmission de données à un fournisseur externe doit être transparente et soumise à mon consentement.

L'application devra détecter la disponibilité du service IA local et gérer proprement les erreurs ou indisponibilités.

## 5. Plateformes et stockage

Roadmap 2027 doit fonctionner sur :

- Le Web.
- Desktop Linux.
- Desktop Windows.

L'application adoptera une architecture **local-first** : les données doivent être stockées localement et rester accessibles sans dépendre d'un serveur distant.

Les bases de données pourront être adaptées à chaque environnement, avec une architecture de stockage suffisamment abstraite pour partager la logique métier.

Une fonctionnalité d'exportation, d'importation, de sauvegarde et de restauration devra être prévue.

Il ne faut pas supposer qu'une synchronisation automatique entre les appareils existe : elle n'est pas une exigence initiale.

## 6. Identité visuelle et expérience utilisateur

Le design de Roadmap 2027 doit reprendre le véritable système graphique de mon ancien projet **NOVA**.

NOVA constitue la référence visuelle obligatoire : il faut chercher à reproduire son langage graphique, ses couleurs, ses composants, ses proportions, sa typographie et son approche générale de l'interface.

Le design doit être :
- Moderne.
- Minimaliste.
- Élégant.
- Professionnel.
- Cohérent.
- Adaptatif aux différentes tailles d'écran.

La typographie principale choisie est **Inter**, avec une famille sans-serif.

L'application doit proposer un thème clair et un thème sombre.

Attention : ne pas inventer une nouvelle identité visuelle sans avoir étudié celle de NOVA. Ne pas imposer une combinaison noir et bleu cyan. Il faut reprendre le véritable design system de NOVA.

## 7. Organisation du travail

L'application doit distinguer clairement :
- Les activités liées à Epitech.
- L'apprentissage personnel.
- Les projets informatiques.
- Les démarches de recherche de stage.
- Les activités personnelles.

L'assistant IA pourra tenir compte de ces différentes catégories pour proposer une organisation réaliste.

## 8. Vision à long terme

Roadmap 2027 doit évoluer progressivement vers un véritable assistant personnel de développement académique et professionnel.

L'application devra rester simple à utiliser malgré la richesse de ses fonctionnalités. Chaque module doit avoir une utilité concrète et contribuer à l'objectif général.

La priorité est de construire un produit fiable, cohérent, agréable à utiliser et réellement fonctionnel, plutôt qu'une interface impressionnante mais superficielle.

## 9. Consignes importantes

Avant toute implémentation :

1. Étudier attentivement cette présentation.
2. Examiner l'architecture et les ressources du projet existant.
3. Vérifier si les fichiers du projet NOVA sont accessibles pour analyser son design system.
4. Identifier les choix techniques nécessaires.
5. Proposer une architecture cohérente.
6. Découper le développement en étapes réalisables.
7. Présenter les décisions importantes avant de commencer leur implémentation.

Ne pas inventer des fonctionnalités déjà inexistantes, ne pas prétendre avoir analysé des fichiers qui ne sont pas accessibles et ne pas effectuer de refonte technique inutile.

**L'objectif final : faire de Roadmap 2027 mon véritable centre de pilotage personnel pour apprendre, construire des projets et décrocher mon stage en France en 2027.**
