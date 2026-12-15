package com.example.data.model

enum class WorkCategory(val label: String, val isEpitechWork: Boolean) {
    EPITECH("Epitech", true),
    APPRENTISSAGE("Apprentissage personnel", false),
    PROJETS("Projets", false),
    CANDIDATURES("Candidatures", false),
    ENTRETIENS("Entretiens", false),
    PERSONNEL("Personnel", false)
}

enum class TaskPriority(val label: String, val weight: Int) {
    BASSE("Basse", 1),
    NORMALE("Normale", 2),
    HAUTE("Haute", 3),
    URGENTE("Urgente", 4)
}

enum class TaskStatus(val label: String) {
    A_FAIRE("À faire"),
    EN_COURS("En cours"),
    EN_REVISION("En révision"),
    TERMINEE("Terminée")
}

enum class ProjectStatus(val label: String) {
    IDEE("Idée"),
    EN_COURS("En cours"),
    EN_PAUSE("En pause"),
    TERMINE("Terminé"),
    PUBLIE("Publié")
}

enum class ApplicationStatus(val label: String) {
    A_RECHERCHER("À rechercher"),
    A_PREPARER("À préparer"),
    CANDIDATURE_ENVOYEE("Candidature envoyée"),
    RELANCE_NECESSAIRE("Relance nécessaire"),
    ENTRETIEN_PREVU("Entretien prévu"),
    EN_ATTENTE("En attente"),
    ACCEPTEE("Acceptée"),
    REFUSEE("Refusée")
}

enum class AiProviderMode(val label: String) {
    OLLAMA_LOCAL("Ollama (Local)"),
    GEMINI_CLOUD("Gemini Cloud (Optionnel)")
}

enum class CalendarViewMode(val label: String) {
    JOUR("Jour"),
    SEMAINE("Semaine"),
    MOIS("Mois")
}

enum class AiActionStatus {
    NONE, PENDING, ACCEPTED, DISMISSED
}
