package com.example.data.repository

import com.example.data.local.BackupManager
import com.example.data.local.InitialRoadmapSeed
import com.example.data.local.RoadmapDao
import com.example.data.local.SettingsDataStore
import com.example.data.local.UserSettings
import com.example.data.model.AiConversationEntity
import com.example.data.model.ApplicationEntity
import com.example.data.model.CalendarEventEntity
import com.example.data.model.GoalEntity
import com.example.data.model.InterviewEntity
import com.example.data.model.LearningModuleEntity
import com.example.data.model.MilestoneEntity
import com.example.data.model.ProjectEntity
import com.example.data.model.SkillEntity
import com.example.data.model.SubTaskEntity
import com.example.data.model.TaskEntity
import com.example.data.model.TaskStatus
import com.example.data.model.WeeklyReviewEntity
import com.example.data.model.WorkCategory
import com.example.data.model.WorkSessionEntity
import kotlinx.coroutines.flow.Flow

class RoadmapRepository(
    private val dao: RoadmapDao,
    private val settingsDataStore: SettingsDataStore,
    private val backupManager: BackupManager
) {
    val settings: Flow<UserSettings> = settingsDataStore.settingsFlow
    val goals: Flow<List<GoalEntity>> = dao.observeGoals()
    val skills: Flow<List<SkillEntity>> = dao.observeSkills()
    val modules: Flow<List<LearningModuleEntity>> = dao.observeModules()
    val projects: Flow<List<ProjectEntity>> = dao.observeProjects()
    val milestones: Flow<List<MilestoneEntity>> = dao.observeMilestones()
    val tasks: Flow<List<TaskEntity>> = dao.observeTasks()
    val subTasks: Flow<List<SubTaskEntity>> = dao.observeSubTasks()
    val events: Flow<List<CalendarEventEntity>> = dao.observeEvents()
    val applications: Flow<List<ApplicationEntity>> = dao.observeApplications()
    val interviews: Flow<List<InterviewEntity>> = dao.observeInterviews()
    val workSessions: Flow<List<WorkSessionEntity>> = dao.observeWorkSessions()
    val weeklyReviews: Flow<List<WeeklyReviewEntity>> = dao.observeWeeklyReviews()
    val aiConversations: Flow<List<AiConversationEntity>> = dao.observeAiConversations()

    suspend fun initializeIfNeeded() {
        InitialRoadmapSeed.ensureCurriculumInitialized(dao)
    }

    suspend fun updateSettings(transform: (UserSettings) -> UserSettings) =
        settingsDataStore.updateSettings(transform)

    suspend fun upsertGoal(goal: GoalEntity): Long = dao.upsertGoal(goal)
    suspend fun deleteGoal(id: Long) = dao.deleteGoal(id)

    suspend fun upsertSkill(skill: SkillEntity): Long = dao.upsertSkill(skill)
    suspend fun upsertModule(module: LearningModuleEntity): Long = dao.upsertModule(module)
    suspend fun deleteModule(id: Long) = dao.deleteModule(id)

    suspend fun upsertProject(project: ProjectEntity): Long = dao.upsertProject(project)
    suspend fun deleteProject(id: Long) = dao.deleteProject(id)
    suspend fun upsertMilestone(milestone: MilestoneEntity): Long = dao.upsertMilestone(milestone)
    suspend fun deleteMilestone(id: Long) = dao.deleteMilestone(id)

    suspend fun upsertTask(task: TaskEntity): Long = dao.upsertTask(task)
    suspend fun deleteTask(id: Long) {
        dao.deleteSubTasksForTask(id)
        dao.deleteTask(id)
    }

    suspend fun upsertSubTask(subTask: SubTaskEntity): Long = dao.upsertSubTask(subTask)
    suspend fun deleteSubTask(id: Long) = dao.deleteSubTask(id)

    suspend fun upsertEvent(event: CalendarEventEntity): Long = dao.upsertEvent(event)
    suspend fun deleteEvent(id: Long) = dao.deleteEvent(id)

    suspend fun upsertApplication(app: ApplicationEntity): Long = dao.upsertApplication(app)
    suspend fun deleteApplication(id: Long) = dao.deleteApplication(id)
    suspend fun upsertInterview(interview: InterviewEntity): Long = dao.upsertInterview(interview)
    suspend fun deleteInterview(id: Long) = dao.deleteInterview(id)

    suspend fun upsertWorkSession(session: WorkSessionEntity): Long = dao.upsertWorkSession(session)
    suspend fun upsertWeeklyReview(review: WeeklyReviewEntity): Long = dao.upsertWeeklyReview(review)

    suspend fun upsertAiMessage(message: AiConversationEntity): Long = dao.upsertAiConversation(message)
    suspend fun clearAiMessages() = dao.clearAiConversations()

    suspend fun exportBackupJson(): String = backupManager.exportToJson()
    suspend fun importBackupJson(rawJson: String): Result<Int> = backupManager.importFromJson(rawJson)

    suspend fun resetAllData() {
        dao.clearSubTasks()
        dao.clearTasks()
        dao.clearMilestones()
        dao.clearProjects()
        dao.clearModules()
        dao.clearSkills()
        dao.clearGoals()
        dao.clearEvents()
        dao.clearInterviews()
        dao.clearApplications()
        dao.clearWorkSessions()
        dao.clearWeeklyReviews()
        dao.clearAiConversations()
        InitialRoadmapSeed.ensureCurriculumInitialized(dao)
    }

    /**
     * Strict validation rule: a skill's progress is determined by validated exercises,
     * never solely by reading a lesson.
     */
    fun computeSkillProgressPercent(skillId: Long, allModules: List<LearningModuleEntity>): Int {
        val skillMods = allModules.filter { it.skillId == skillId }
        if (skillMods.isEmpty()) return 0
        val validatedCount = skillMods.count { it.exerciseValidated }
        return ((validatedCount * 100f) / skillMods.size).toInt().coerceIn(0, 100)
    }

    fun computeOverallReadinessPercent(
        skills: List<SkillEntity>,
        modules: List<LearningModuleEntity>,
        projects: List<ProjectEntity>,
        tasks: List<TaskEntity>
    ): Int {
        val skillAvg = if (skills.isEmpty()) 0f else {
            skills.map { computeSkillProgressPercent(it.id, modules) }.average().toFloat()
        }
        val projectAvg = if (projects.isEmpty()) 0f else {
            projects.map { it.progressPercent }.average().toFloat()
        }
        val taskRatio = if (tasks.isEmpty()) 0f else {
            (tasks.count { it.status == TaskStatus.TERMINEE } * 100f) / tasks.size
        }
        // Weighted readiness: 55% verified skills, 30% portfolio projects, 15% task execution
        return (skillAvg * 0.55f + projectAvg * 0.30f + taskRatio * 0.15f).toInt().coerceIn(0, 100)
    }

    fun findCalendarConflicts(events: List<CalendarEventEntity>): List<Pair<CalendarEventEntity, CalendarEventEntity>> {
        val sorted = events.filter { !it.isCompleted }.sortedBy { it.startMillis }
        val conflicts = mutableListOf<Pair<CalendarEventEntity, CalendarEventEntity>>()
        for (i in 0 until sorted.size - 1) {
            val current = sorted[i]
            val next = sorted[i + 1]
            if (next.startMillis < current.endMillis) {
                conflicts.add(current to next)
            }
        }
        return conflicts
    }

    fun buildContextSummary(
        settings: UserSettings,
        skills: List<SkillEntity>,
        modules: List<LearningModuleEntity>,
        tasks: List<TaskEntity>,
        projects: List<ProjectEntity>,
        events: List<CalendarEventEntity>,
        applications: List<ApplicationEntity>
    ): String {
        val now = System.currentTimeMillis()
        val overdue = tasks.filter {
            it.status != TaskStatus.TERMINEE && it.dueDateMillis != null && it.dueDateMillis < now
        }
        val epitechUpcoming = tasks.filter {
            it.status != TaskStatus.TERMINEE && it.category == WorkCategory.EPITECH
        }
        val movablePersonal = tasks.filter {
            it.status != TaskStatus.TERMINEE && !it.category.isEpitechWork && it.isMovable
        }
        val conflicts = findCalendarConflicts(events)

        return buildString {
            appendLine("Profil: ${settings.profileName} | Objectif: ${settings.targetRole} (${settings.targetCity}), début souhaité Juin 2027 (${settings.preferredDurationMonths} mois).")
            appendLine("Organisation: Matinées Epitech (${settings.epitechMorningSlot}), Soirées Perso (${settings.personalEveningSlot}).")
            appendLine("Progression compétences:")
            skills.forEach { s ->
                val pct = computeSkillProgressPercent(s.id, modules)
                appendLine("- ${s.title}: $pct% (niveau ${s.currentLevel}/${s.targetLevel})")
            }
            appendLine("Tâches: ${tasks.size} total, ${overdue.size} en retard, ${epitechUpcoming.size} Epitech actives, ${movablePersonal.size} personnelles déplaçables.")
            appendLine("Projets: ${projects.size} (moyenne ${if (projects.isEmpty()) 0 else projects.map { it.progressPercent }.average().toInt()}%).")
            appendLine("Candidatures: ${applications.size}.")
            appendLine("Conflits calendrier détectés: ${conflicts.size}.")
        }
    }
}
