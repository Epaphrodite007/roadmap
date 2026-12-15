package com.example.ui.viewmodel

import android.app.Application
import android.util.Log
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.example.ai.AiConnectionStatus
import com.example.ai.HybridAiCoordinator
import com.example.ai.ProposedAiAction
import com.example.ai.ProposedTaskItem
import com.example.data.local.AppDatabase
import com.example.data.local.BackupManager
import com.example.data.local.SettingsDataStore
import com.example.data.local.UserSettings
import com.example.data.model.AiActionStatus
import com.example.data.model.AiConversationEntity
import com.example.data.model.AiProviderMode
import com.example.data.model.ApplicationEntity
import com.example.data.model.ApplicationStatus
import com.example.data.model.CalendarEventEntity
import com.example.data.model.GoalEntity
import com.example.data.model.InterviewEntity
import com.example.data.model.LearningModuleEntity
import com.example.data.model.MilestoneEntity
import com.example.data.model.ProjectEntity
import com.example.data.model.ProjectStatus
import com.example.data.model.SkillEntity
import com.example.data.model.SubTaskEntity
import com.example.data.model.TaskEntity
import com.example.data.model.TaskPriority
import com.example.data.model.TaskStatus
import com.example.data.model.WeeklyReviewEntity
import com.example.data.model.WorkCategory
import com.example.data.model.WorkSessionEntity
import com.example.data.repository.RoadmapRepository
import com.example.util.DateUtils
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import org.json.JSONArray
import org.json.JSONObject

private const val TAG = "RoadmapViewModel"

sealed interface AiUiState {
    data object Idle : AiUiState
    data object Loading : AiUiState
    data class Streaming(val text: String) : AiUiState
    data class Success(val text: String) : AiUiState
    data class Error(val message: String) : AiUiState
}

data class RoadmapUiState(
    val settings: UserSettings = UserSettings(),
    val goals: List<GoalEntity> = emptyList(),
    val skills: List<SkillEntity> = emptyList(),
    val modules: List<LearningModuleEntity> = emptyList(),
    val projects: List<ProjectEntity> = emptyList(),
    val milestones: List<MilestoneEntity> = emptyList(),
    val tasks: List<TaskEntity> = emptyList(),
    val subTasks: List<SubTaskEntity> = emptyList(),
    val events: List<CalendarEventEntity> = emptyList(),
    val applications: List<ApplicationEntity> = emptyList(),
    val interviews: List<InterviewEntity> = emptyList(),
    val workSessions: List<WorkSessionEntity> = emptyList(),
    val weeklyReviews: List<WeeklyReviewEntity> = emptyList(),
    val aiMessages: List<AiConversationEntity> = emptyList(),
    val overallReadinessPercent: Int = 0,
    val daysToJune2027: Int = DateUtils.daysUntilJune2027(),
    val calendarConflicts: List<Pair<CalendarEventEntity, CalendarEventEntity>> = emptyList(),
    val isInitialized: Boolean = false
)

class RoadmapViewModel(application: Application) : AndroidViewModel(application) {

    private val database = AppDatabase.getInstance(application)
    private val dao = database.roadmapDao()
    private val settingsStore = SettingsDataStore(application)
    private val backupManager = BackupManager(dao, settingsStore)
    val repository = RoadmapRepository(dao, settingsStore, backupManager)

    private val aiCoordinator = HybridAiCoordinator(
        settingsProvider = { uiState.value.settings }
    )

    private val _aiConnectionStatus = MutableStateFlow<AiConnectionStatus>(AiConnectionStatus.Idle)
    val aiConnectionStatus: StateFlow<AiConnectionStatus> = _aiConnectionStatus.asStateFlow()

    private val _aiUiState = MutableStateFlow<AiUiState>(AiUiState.Idle)
    val aiUiState: StateFlow<AiUiState> = _aiUiState.asStateFlow()

    private val _pendingProposal = MutableStateFlow<ProposedAiAction?>(null)
    val pendingProposal: StateFlow<ProposedAiAction?> = _pendingProposal.asStateFlow()

    private val _feedbackMessage = MutableStateFlow<String?>(null)
    val feedbackMessage: StateFlow<String?> = _feedbackMessage.asStateFlow()

    @Suppress("UNCHECKED_CAST")
    val uiState: StateFlow<RoadmapUiState> = combine(
        repository.settings,
        repository.goals,
        repository.skills,
        repository.modules,
        repository.projects,
        repository.milestones,
        repository.tasks,
        repository.subTasks,
        repository.events,
        repository.applications,
        repository.interviews,
        repository.workSessions,
        repository.weeklyReviews,
        repository.aiConversations
    ) { values ->
        val settings = values[0] as UserSettings
        val goals = values[1] as List<GoalEntity>
        val skills = values[2] as List<SkillEntity>
        val modules = values[3] as List<LearningModuleEntity>
        val projects = values[4] as List<ProjectEntity>
        val milestones = values[5] as List<MilestoneEntity>
        val tasks = values[6] as List<TaskEntity>
        val subTasks = values[7] as List<SubTaskEntity>
        val events = values[8] as List<CalendarEventEntity>
        val applications = values[9] as List<ApplicationEntity>
        val interviews = values[10] as List<InterviewEntity>
        val workSessions = values[11] as List<WorkSessionEntity>
        val weeklyReviews = values[12] as List<WeeklyReviewEntity>
        val aiMessages = values[13] as List<AiConversationEntity>

        RoadmapUiState(
            settings = settings,
            goals = goals,
            skills = skills,
            modules = modules,
            projects = projects,
            milestones = milestones,
            tasks = tasks,
            subTasks = subTasks,
            events = events,
            applications = applications,
            interviews = interviews,
            workSessions = workSessions,
            weeklyReviews = weeklyReviews,
            aiMessages = aiMessages,
            overallReadinessPercent = repository.computeOverallReadinessPercent(
                skills, modules, projects, tasks
            ),
            daysToJune2027 = DateUtils.daysUntilJune2027(),
            calendarConflicts = repository.findCalendarConflicts(events),
            isInitialized = true
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5_000),
        initialValue = RoadmapUiState()
    )

    init {
        viewModelScope.launch {
            repository.initializeIfNeeded()
        }
    }

    fun clearFeedback() {
        _feedbackMessage.value = null
    }

    fun showFeedback(message: String) {
        _feedbackMessage.value = message
    }

    // --- Settings ---
    fun updateSettings(transform: (UserSettings) -> UserSettings) {
        viewModelScope.launch {
            repository.updateSettings(transform)
        }
    }

    // --- Goals ---
    fun saveGoal(goal: GoalEntity) {
        viewModelScope.launch {
            repository.upsertGoal(goal)
            _feedbackMessage.value = "Objectif enregistré."
        }
    }

    fun toggleGoalCompleted(goal: GoalEntity) {
        viewModelScope.launch {
            repository.upsertGoal(goal.copy(isCompleted = !goal.isCompleted))
        }
    }

    fun deleteGoal(id: Long) {
        viewModelScope.launch { repository.deleteGoal(id) }
    }

    // --- Tasks & SubTasks ---
    fun saveTask(task: TaskEntity, subTaskTitles: List<String> = emptyList()) {
        viewModelScope.launch {
            val savedId = repository.upsertTask(task)
            if (subTaskTitles.isNotEmpty() && task.id == 0L) {
                subTaskTitles.filter { it.isNotBlank() }.forEach { subTitle ->
                    repository.upsertSubTask(SubTaskEntity(taskId = savedId, title = subTitle.trim()))
                }
            }
            _feedbackMessage.value = "Tâche enregistrée."
        }
    }

    fun updateTaskStatus(task: TaskEntity, newStatus: TaskStatus) {
        viewModelScope.launch {
            val completedAt = if (newStatus == TaskStatus.TERMINEE) System.currentTimeMillis() else null
            repository.upsertTask(task.copy(status = newStatus, completedAtMillis = completedAt))
        }
    }

    fun deleteTask(id: Long) {
        viewModelScope.launch {
            repository.deleteTask(id)
            _feedbackMessage.value = "Tâche supprimée."
        }
    }

    fun addSubTask(taskId: Long, title: String) {
        if (title.isBlank()) return
        viewModelScope.launch {
            repository.upsertSubTask(SubTaskEntity(taskId = taskId, title = title.trim()))
        }
    }

    fun toggleSubTask(subTask: SubTaskEntity) {
        viewModelScope.launch {
            repository.upsertSubTask(subTask.copy(isCompleted = !subTask.isCompleted))
        }
    }

    // --- Calendar Events ---
    fun saveEvent(event: CalendarEventEntity) {
        viewModelScope.launch {
            repository.upsertEvent(event)
            _feedbackMessage.value = "Événement enregistré."
        }
    }

    fun shiftEventByDays(event: CalendarEventEntity, dayDelta: Int) {
        if (event.isHardDeadline) {
            _feedbackMessage.value = "Échéance ferme Epitech protégée : modification manuelle requise."
            return
        }
        viewModelScope.launch {
            repository.upsertEvent(
                event.copy(
                    startMillis = DateUtils.addDays(event.startMillis, dayDelta),
                    endMillis = DateUtils.addDays(event.endMillis, dayDelta)
                )
            )
            _feedbackMessage.value = "Créneau déplacé."
        }
    }

    fun toggleEventCompleted(event: CalendarEventEntity) {
        viewModelScope.launch {
            repository.upsertEvent(event.copy(isCompleted = !event.isCompleted))
        }
    }

    fun deleteEvent(id: Long) {
        viewModelScope.launch { repository.deleteEvent(id) }
    }

    // --- Skills & Learning Modules ---
    fun toggleModuleLessonRead(module: LearningModuleEntity) {
        viewModelScope.launch {
            repository.upsertModule(module.copy(lessonRead = !module.lessonRead))
        }
    }

    fun toggleModuleExerciseValidated(module: LearningModuleEntity, skill: SkillEntity) {
        viewModelScope.launch {
            val updatedMod = module.copy(
                exerciseValidated = !module.exerciseValidated,
                lessonRead = true
            )
            repository.upsertModule(updatedMod)

            val allSkillMods = uiState.value.modules.map {
                if (it.id == module.id) updatedMod else it
            }.filter { it.skillId == skill.id }

            val validatedCount = allSkillMods.count { it.exerciseValidated }
            val newLevel = if (allSkillMods.isEmpty()) 1 else {
                val ratio = validatedCount.toFloat() / allSkillMods.size
                (1 + (ratio * (skill.targetLevel - 1))).toInt().coerceIn(1, skill.targetLevel)
            }
            repository.upsertSkill(skill.copy(currentLevel = newLevel))
        }
    }

    fun addCustomModule(skillId: Long, title: String, exerciseTitle: String, exerciseDesc: String) {
        if (title.isBlank() || exerciseTitle.isBlank()) return
        viewModelScope.launch {
            repository.upsertModule(
                LearningModuleEntity(
                    skillId = skillId,
                    title = title.trim(),
                    lessonsSummary = "Module personnalisé",
                    exerciseTitle = exerciseTitle.trim(),
                    exerciseDescription = exerciseDesc.trim().ifBlank { "Validation pratique sur dépôt ou script." }
                )
            )
        }
    }

    // --- Projects & Milestones ---
    fun saveProject(project: ProjectEntity) {
        viewModelScope.launch {
            repository.upsertProject(project)
            _feedbackMessage.value = "Projet enregistré."
        }
    }

    fun deleteProject(id: Long) {
        viewModelScope.launch { repository.deleteProject(id) }
    }

    fun addMilestone(project: ProjectEntity, title: String) {
        if (title.isBlank()) return
        viewModelScope.launch {
            repository.upsertMilestone(MilestoneEntity(projectId = project.id, title = title.trim()))
            recalculateProjectProgress(project)
        }
    }

    fun toggleMilestone(milestone: MilestoneEntity, project: ProjectEntity) {
        viewModelScope.launch {
            val updated = milestone.copy(isCompleted = !milestone.isCompleted)
            repository.upsertMilestone(updated)
            val projectMilestones = uiState.value.milestones
                .filter { it.projectId == project.id }
                .map { if (it.id == milestone.id) updated else it }
            if (projectMilestones.isNotEmpty()) {
                val pct = ((projectMilestones.count { it.isCompleted } * 100f) / projectMilestones.size).toInt()
                val nextStatus = when {
                    pct == 100 -> ProjectStatus.TERMINE
                    pct > 0 && project.status == ProjectStatus.IDEE -> ProjectStatus.EN_COURS
                    else -> project.status
                }
                repository.upsertProject(project.copy(progressPercent = pct, status = nextStatus))
            }
        }
    }

    private suspend fun recalculateProjectProgress(project: ProjectEntity) {
        val list = uiState.value.milestones.filter { it.projectId == project.id }
        if (list.isNotEmpty()) {
            val pct = ((list.count { it.isCompleted } * 100f) / list.size).toInt()
            repository.upsertProject(project.copy(progressPercent = pct))
        }
    }

    // --- Applications & Interviews ---
    fun saveApplication(app: ApplicationEntity) {
        viewModelScope.launch {
            repository.upsertApplication(app)
            _feedbackMessage.value = "Candidature enregistrée."
        }
    }

    fun updateApplicationStatus(app: ApplicationEntity, status: ApplicationStatus) {
        viewModelScope.launch {
            val appliedDate = if (status == ApplicationStatus.CANDIDATURE_ENVOYEE && app.appliedDateMillis == null) {
                System.currentTimeMillis()
            } else {
                app.appliedDateMillis
            }
            repository.upsertApplication(app.copy(status = status, appliedDateMillis = appliedDate))
        }
    }

    fun deleteApplication(id: Long) {
        viewModelScope.launch { repository.deleteApplication(id) }
    }

    fun saveInterview(interview: InterviewEntity) {
        viewModelScope.launch {
            repository.upsertInterview(interview)
            _feedbackMessage.value = "Entretien enregistré."
        }
    }

    // --- Work Sessions & Weekly Reviews ---
    fun logWorkSession(minutes: Int, category: WorkCategory, notes: String, skillId: Long? = null) {
        if (minutes <= 0) return
        viewModelScope.launch {
            repository.upsertWorkSession(
                WorkSessionEntity(
                    dateMillis = System.currentTimeMillis(),
                    durationMinutes = minutes,
                    category = category,
                    skillId = skillId,
                    notes = notes.trim()
                )
            )
            _feedbackMessage.value = "Session de ${minutes} min enregistrée."
        }
    }

    fun saveWeeklyReview(highlights: String, blockers: String, nextFocus: String, aiSummary: String = "") {
        viewModelScope.launch {
            repository.upsertWeeklyReview(
                WeeklyReviewEntity(
                    weekLabel = DateUtils.weekLabel(),
                    highlights = highlights.trim(),
                    blockers = blockers.trim(),
                    nextWeekFocus = nextFocus.trim(),
                    aiSummary = aiSummary.trim()
                )
            )
            _feedbackMessage.value = "Bilan hebdomadaire enregistré."
        }
    }

    // --- Hybrid AI Assistant ---
    fun checkAiAvailability() {
        viewModelScope.launch {
            _aiConnectionStatus.value = AiConnectionStatus.Checking
            _aiConnectionStatus.value = aiCoordinator.checkStatus()
        }
    }

    fun sendAiMessage(userText: String) {
        val trimmed = userText.trim()
        if (trimmed.isBlank()) return
        val state = uiState.value

        viewModelScope.launch {
            val providerLabel = aiCoordinator.activeProvider().providerName
            repository.upsertAiMessage(
                AiConversationEntity(
                    role = "user",
                    content = trimmed,
                    providerUsed = providerLabel
                )
            )
            _aiUiState.value = AiUiState.Loading

            val contextSummary = repository.buildContextSummary(
                settings = state.settings,
                skills = state.skills,
                modules = state.modules,
                tasks = state.tasks,
                projects = state.projects,
                events = state.events,
                applications = state.applications
            )
            val history = state.aiMessages.map { it.role to it.content }

            try {
                var finalReply = ""
                aiCoordinator.streamAssistantResponse(contextSummary, history, trimmed).collect { partial ->
                    finalReply = partial
                    _aiUiState.value = AiUiState.Streaming(partial)
                }
                if (finalReply.isNotBlank()) {
                    repository.upsertAiMessage(
                        AiConversationEntity(
                            role = "assistant",
                            content = finalReply,
                            providerUsed = providerLabel
                        )
                    )
                    _aiUiState.value = AiUiState.Success(finalReply)
                } else {
                    _aiUiState.value = AiUiState.Error("L'assistant n'a retourné aucune réponse.")
                }
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                Log.e(TAG, "AI assistant error", e)
                _aiUiState.value = AiUiState.Error(
                    e.localizedMessage ?: "Erreur lors de l'appel à l'assistant IA."
                )
            }
        }
    }

    fun requestGoalBreakdownProposal(goalDescription: String) {
        val trimmed = goalDescription.trim()
        if (trimmed.isBlank()) return
        val state = uiState.value

        viewModelScope.launch {
            _aiUiState.value = AiUiState.Loading
            val contextSummary = repository.buildContextSummary(
                settings = state.settings,
                skills = state.skills,
                modules = state.modules,
                tasks = state.tasks,
                projects = state.projects,
                events = state.events,
                applications = state.applications
            )
            try {
                if (state.settings.aiProviderMode == AiProviderMode.GEMINI_CLOUD &&
                    state.settings.cloudAiConsentGranted
                ) {
                    val proposal = aiCoordinator.proposeTaskBreakdown(trimmed, contextSummary)
                    if (proposal != null) {
                        _pendingProposal.value = proposal
                        _aiUiState.value = AiUiState.Success(proposal.summary)
                        return@launch
                    }
                }
                // Local Ollama text breakdown (streamed into chat)
                val prompt = "Décompose cet objectif en 4 tâches concrètes avec durée estimée et catégorie (Epitech vs Perso), sans modifier le calendrier : $trimmed"
                sendAiMessage(prompt)
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                Log.e(TAG, "Goal breakdown error", e)
                _aiUiState.value = AiUiState.Error(
                    e.localizedMessage ?: "Impossible de générer le découpage."
                )
            }
        }
    }

    fun proposeReorganizeOverloadLocally() {
        val state = uiState.value
        val epitechHeavy = state.tasks.count {
            it.status != TaskStatus.TERMINEE && it.category == WorkCategory.EPITECH
        }
        val movableTask = state.tasks.firstOrNull {
            it.status != TaskStatus.TERMINEE &&
                !it.category.isEpitechWork &&
                it.isMovable &&
                it.priority != TaskPriority.URGENTE &&
                it.dueDateMillis != null
        }
        if (movableTask == null) {
            _feedbackMessage.value = "Aucune tâche personnelle déplaçable à réorganiser."
            return
        }
        val newDue = DateUtils.addDays(movableTask.dueDateMillis!!, 2)
        val reason = if (epitechHeavy > 0) {
            "$epitechHeavy tâche(s) Epitech active(s) : décaler cette tâche personnelle non urgente de 48h libère un créneau soirée."
        } else {
            "Décaler cette tâche personnelle déplaçable de 48h équilibre votre charge hebdomadaire sans toucher aux échéances Epitech."
        }
        _pendingProposal.value = ProposedAiAction.ReschedulePersonalTask(
            taskId = movableTask.id,
            taskTitle = movableTask.title,
            newDueMillis = newDue,
            reason = reason
        )
    }

    fun approvePendingProposal() {
        val proposal = _pendingProposal.value ?: return
        viewModelScope.launch {
            when (proposal) {
                is ProposedAiAction.CreateTasks -> {
                    proposal.tasks.forEach { item ->
                        repository.upsertTask(
                            TaskEntity(
                                title = item.title,
                                description = item.description,
                                category = item.category,
                                priority = item.priority,
                                estimatedMinutes = item.estimatedMinutes,
                                isMovable = !item.category.isEpitechWork
                            )
                        )
                    }
                    _feedbackMessage.value = "${proposal.tasks.size} tâche(s) ajoutée(s) après validation."
                }
                is ProposedAiAction.ReschedulePersonalTask -> {
                    val target = uiState.value.tasks.find { it.id == proposal.taskId }
                    if (target != null && target.isMovable) {
                        repository.upsertTask(target.copy(dueDateMillis = proposal.newDueMillis))
                        _feedbackMessage.value = "Tâche personnelle déplacée avec votre accord."
                    }
                }
            }
            _pendingProposal.value = null
        }
    }

    fun dismissPendingProposal() {
        _pendingProposal.value = null
        _feedbackMessage.value = "Proposition ignorée. Aucune donnée modifiée."
    }

    fun clearAiConversation() {
        viewModelScope.launch {
            repository.clearAiMessages()
            _aiUiState.value = AiUiState.Idle
        }
    }

    // --- Backup / Restore ---
    suspend fun exportBackupJson(): String = repository.exportBackupJson()

    fun importBackupJson(rawJson: String) {
        viewModelScope.launch {
            repository.importBackupJson(rawJson)
                .onSuccess { count ->
                    _feedbackMessage.value = "Sauvegarde restaurée ($count éléments)."
                }
                .onFailure { err ->
                    _feedbackMessage.value = "Échec restauration : ${err.localizedMessage}"
                }
        }
    }

    fun resetAllData() {
        viewModelScope.launch {
            repository.resetAllData()
            _feedbackMessage.value = "Données locales réinitialisées."
        }
    }
}
