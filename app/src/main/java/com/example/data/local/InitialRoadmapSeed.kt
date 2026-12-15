package com.example.data.local

import com.example.data.model.GoalEntity
import com.example.data.model.LearningModuleEntity
import com.example.data.model.SkillEntity
import com.example.util.DateUtils

object InitialRoadmapSeed {
    suspend fun ensureCurriculumInitialized(dao: RoadmapDao) {
        if (dao.getAllSkills().isNotEmpty()) return

        // Structural 2027 career milestones (zero fake user progress)
        if (dao.getAllGoals().isEmpty()) {
            dao.upsertGoal(
                GoalEntity(
                    title = "Consolidation technique & Portfolio (Déc 2026 – Mai 2027)",
                    description = "Valider les 9 compétences socles et finaliser 3 projets démontrables avant les entretiens.",
                    targetDateMillis = DateUtils.dateMillis(2027, 5, 1),
                    periodLabel = "Déc 2026 – Mai 2027",
                    isWeeklyFocus = true
                )
            )
            dao.upsertGoal(
                GoalEntity(
                    title = "Décrocher un stage informatique en France (Juin 2027)",
                    description = "Stage de 4 à 5 mois (juin à décembre 2027 max) en développement logiciel, backend ou cybersécurité.",
                    targetDateMillis = DateUtils.dateMillis(2027, 6, 1),
                    periodLabel = "Juin 2027",
                    isWeeklyFocus = false
                )
            )
        }

        val skillsSpec = listOf(
            SkillSpec(
                title = "Langage C et algorithmique",
                summary = "Gestion mémoire, pointeurs, structures de données et complexité.",
                targetLevel = 5,
                criteria = "Valider les exercices pratiques (allocateur, structures chaînées, tri) sans fuite Valgrind.",
                modules = listOf(
                    ModuleSpec(
                        "Pointeurs, mémoire & Valgrind",
                        "Arithmétique de pointeurs, malloc/free, pile vs tas.",
                        "Mini-allocateur & liste chaînée sans fuite",
                        "Implémenter une liste générique et vérifier 0 leak avec Valgrind.",
                        90
                    ),
                    ModuleSpec(
                        "Structures de données & graphes",
                        "Arbres binaires, tables de hachage, BFS/DFS.",
                        "Table de hachage & parcours de graphe",
                        "Résoudre 3 problèmes de parcours et mesurer la complexité.",
                        120
                    )
                )
            ),
            SkillSpec(
                title = "Python",
                summary = "Scripting propre, POO, automatisation et tests automatisés.",
                targetLevel = 4,
                criteria = "Livrer un outil CLI typé avec pytest et gestion d'environnement virtuel.",
                modules = listOf(
                    ModuleSpec(
                        "Python idiomatique & typage",
                        "Compréhensions, décorateurs, typing, pathlib.",
                        "Parseur de logs CLI typé",
                        "Écrire un analyseur de logs avec argparse et mypy sans erreur.",
                        75
                    ),
                    ModuleSpec(
                        "Tests & automatisation",
                        "pytest, fixtures, requêtes HTTP, packaging.",
                        "Suite de tests unitaires pytest",
                        "Atteindre >85% de couverture sur le parseur CLI.",
                        60
                    )
                )
            ),
            SkillSpec(
                title = "Linux et Bash",
                summary = "Administration système, permissions, processus, systemd et scripting shell.",
                targetLevel = 4,
                criteria = "Automatiser un déploiement ou audit système en Bash strict (set -euo pipefail).",
                modules = listOf(
                    ModuleSpec(
                        "Système, droits & processus",
                        "chmod/chown, ps/htop, signaux, redirections, grep/awk/sed.",
                        "Script d'audit et monitoring disque/CPU",
                        "Produire un script Bash générant un rapport santé système.",
                        60
                    ),
                    ModuleSpec(
                        "Services systemd & SSH",
                        "Unités systemd, journaux journalctl, durcissement SSH.",
                        "Déploiement d'un service local sécurisé",
                        "Créer un service systemd fonctionnel avec redémarrage auto.",
                        90
                    )
                )
            ),
            SkillSpec(
                title = "Git et GitHub",
                summary = "Workflow professionnel, rebase, résolution de conflits et CI.",
                targetLevel = 5,
                criteria = "Gérer un dépôt propre avec branches, PR, rebase interactif et GitHub Actions.",
                modules = listOf(
                    ModuleSpec(
                        "Branches, rebase & historique propre",
                        "rebase -i, cherry-pick, bisect, conventional commits.",
                        "Résolution d'un conflit multi-branches",
                        "Simuler et résoudre un rebase complexe sans perte.",
                        45
                    ),
                    ModuleSpec(
                        "GitHub Actions & qualité",
                        "Workflows YAML, lint et tests automatiques sur PR.",
                        "Pipeline CI automatisé",
                        "Configurer une action CI lançant build et tests à chaque push.",
                        60
                    )
                )
            ),
            SkillSpec(
                title = "Réseaux informatiques",
                summary = "Modèle TCP/IP, DNS, HTTP/HTTPS, routage et capture Wireshark.",
                targetLevel = 4,
                criteria = "Diagnostiquer un flux TCP/HTTP réel et configurer un pare-feu de base.",
                modules = listOf(
                    ModuleSpec(
                        "TCP/IP, DNS & sous-réseaux",
                        "CIDR, ARP, handshake TCP, résolution DNS.",
                        "Analyse de capture tcpdump / Wireshark",
                        "Identifier le handshake, les requêtes DNS et les codes HTTP sur une capture.",
                        75
                    ),
                    ModuleSpec(
                        "HTTP/HTTPS, TLS & Reverse Proxy",
                        "En-têtes HTTP, certificats TLS, Nginx reverse proxy.",
                        "Configuration Nginx TLS local",
                        "Exposer une API locale derrière Nginx avec en-têtes de sécurité.",
                        75
                    )
                )
            ),
            SkillSpec(
                title = "Backend et API",
                summary = "Architecture REST, validation, authentification JWT et gestion d'erreurs.",
                targetLevel = 5,
                criteria = "Concevoir et documenter une API REST testée avec persistance et auth.",
                modules = listOf(
                    ModuleSpec(
                        "Conception REST & validation",
                        "Ressources, statuts HTTP, pagination, schémas de validation.",
                        "API CRUD structurée avec validation",
                        "Créer les endpoints, codes d'erreur normalisés et documentation OpenAPI.",
                        120
                    ),
                    ModuleSpec(
                        "Authentification & tests d'intégration",
                        "Hachage mots de passe, JWT, middleware, tests HTTP.",
                        "Route protégée avec tests automatisés",
                        "Valider l'inscription, la connexion et le contrôle d'accès.",
                        90
                    )
                )
            ),
            SkillSpec(
                title = "SQL et bases de données",
                summary = "Modélisation relationnelle, jointures, indexation et transactions.",
                targetLevel = 4,
                criteria = "Concevoir un schéma normalisé (3NF) et optimiser des requêtes via EXPLAIN.",
                modules = listOf(
                    ModuleSpec(
                        "Modélisation 3NF & jointures",
                        "Clés étrangères, INNER/LEFT JOIN, agrégations.",
                        "Schéma e-commerce & 10 requêtes analytiques",
                        "Écrire et tester les requêtes avec jointures multiples.",
                        75
                    ),
                    ModuleSpec(
                        "Index, transactions & performances",
                        "ACID, verrous, plans d'exécution EXPLAIN ANALYZE.",
                        "Optimisation d'une requête lente",
                        "Réduire le coût d'exécution grâce à un index composite adapté.",
                        60
                    )
                )
            ),
            SkillSpec(
                title = "Docker",
                summary = "Conteneurisation, images multi-stage, Docker Compose et réseaux.",
                targetLevel = 4,
                criteria = "Orchestrer une stack API + PostgreSQL reproductible via Docker Compose.",
                modules = listOf(
                    ModuleSpec(
                        "Dockerfiles optimisés",
                        "Couches, cache, multi-stage build, utilisateur non-root.",
                        "Image applicative multi-stage légère",
                        "Réduire la taille de l'image et exécuter sans privilèges root.",
                        60
                    ),
                    ModuleSpec(
                        "Docker Compose & volumes",
                        "Réseaux isolés, healthchecks, persistance des données.",
                        "Stack API + BDD avec healthcheck",
                        "Démarrer toute la stack avec une seule commande compose up.",
                        75
                    )
                )
            ),
            SkillSpec(
                title = "Fondamentaux de cybersécurité",
                summary = "OWASP Top 10, cryptographie appliquée, durcissement et analyse de vulnérabilités.",
                targetLevel = 4,
                criteria = "Auditer un mini-projet contre les failles OWASP et corriger chaque vulnérabilité.",
                modules = listOf(
                    ModuleSpec(
                        "OWASP Top 10 & injections",
                        "SQLi, XSS, CSRF, contrôle d'accès défaillant.",
                        "Audit et correctifs sur application vulnérable",
                        "Reproduire puis corriger 3 vulnérabilités classiques.",
                        90
                    ),
                    ModuleSpec(
                        "Secrets, TLS & durcissement",
                        "Gestion de secrets, chiffrement symétrique/asymétrique, logs.",
                        "Checklist sécurité pré-production",
                        "Appliquer et vérifier les bonnes pratiques sur un projet personnel.",
                        60
                    )
                )
            )
        )

        skillsSpec.forEachIndexed { skillIndex, spec ->
            val skillId = dao.upsertSkill(
                SkillEntity(
                    title = spec.title,
                    summary = spec.summary,
                    currentLevel = 1,
                    targetLevel = spec.targetLevel,
                    validationCriteria = spec.criteria,
                    sortOrder = skillIndex
                )
            )
            spec.modules.forEachIndexed { modIndex, mod ->
                dao.upsertModule(
                    LearningModuleEntity(
                        skillId = skillId,
                        title = mod.title,
                        lessonsSummary = mod.lessons,
                        exerciseTitle = mod.exerciseTitle,
                        exerciseDescription = mod.exerciseDesc,
                        lessonRead = false,
                        exerciseValidated = false,
                        estimatedMinutes = mod.minutes,
                        sortOrder = modIndex
                    )
                )
            }
        }
    }

    private data class SkillSpec(
        val title: String,
        val summary: String,
        val targetLevel: Int,
        val criteria: String,
        val modules: List<ModuleSpec>
    )

    private data class ModuleSpec(
        val title: String,
        val lessons: String,
        val exerciseTitle: String,
        val exerciseDesc: String,
        val minutes: Int
    )
}
