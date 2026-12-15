package com.example.data.model

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "goals")
data class GoalEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val title: String,
    val description: String = "",
    val targetDateMillis: Long,
    val periodLabel: String = "",
    val isWeeklyFocus: Boolean = false,
    val isCompleted: Boolean = false,
    val createdAtMillis: Long = System.currentTimeMillis()
)

@Entity(tableName = "skills")
data class SkillEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val title: String,
    val summary: String,
    val currentLevel: Int = 1,
    val targetLevel: Int = 4,
    val validationCriteria: String = "",
    val sortOrder: Int = 0
)

@Entity(tableName = "learning_modules")
data class LearningModuleEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val skillId: Long,
    val title: String,
    val lessonsSummary: String,
    val exerciseTitle: String,
    val exerciseDescription: String,
    val lessonRead: Boolean = false,
    val exerciseValidated: Boolean = false,
    val estimatedMinutes: Int = 60,
    val sortOrder: Int = 0
)

@Entity(tableName = "projects")
data class ProjectEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val name: String,
    val description: String,
    val objective: String = "",
    val technologiesCsv: String = "",
    val featuresSummary: String = "",
    val deliverablesSummary: String = "",
    val githubUrl: String = "",
    val status: ProjectStatus = ProjectStatus.IDEE,
    val progressPercent: Int = 0,
    val domainTag: String = "Backend",
    val createdAtMillis: Long = System.currentTimeMillis()
)

@Entity(tableName = "milestones")
data class MilestoneEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val projectId: Long,
    val title: String,
    val dueDateMillis: Long? = null,
    val isCompleted: Boolean = false
)

@Entity(tableName = "tasks")
data class TaskEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val title: String,
    val description: String = "",
    val category: WorkCategory = WorkCategory.APPRENTISSAGE,
    val priority: TaskPriority = TaskPriority.NORMALE,
    val status: TaskStatus = TaskStatus.A_FAIRE,
    val startDateMillis: Long? = null,
    val dueDateMillis: Long? = null,
    val estimatedMinutes: Int = 45,
    val actualMinutes: Int = 0,
    val goalId: Long? = null,
    val projectId: Long? = null,
    val skillId: Long? = null,
    val isMovable: Boolean = true,
    val completedAtMillis: Long? = null,
    val createdAtMillis: Long = System.currentTimeMillis()
)

@Entity(tableName = "subtasks")
data class SubTaskEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val taskId: Long,
    val title: String,
    val isCompleted: Boolean = false
)

@Entity(tableName = "calendar_events")
data class CalendarEventEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val title: String,
    val description: String = "",
    val category: WorkCategory = WorkCategory.EPITECH,
    val startMillis: Long,
    val endMillis: Long,
    val isHardDeadline: Boolean = false,
    val reminderMinutesBefore: Int = 30,
    val linkedTaskId: Long? = null,
    val isCompleted: Boolean = false
)

@Entity(tableName = "applications")
data class ApplicationEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val companyName: String,
    val sector: String = "",
    val location: String = "France",
    val roleTitle: String,
    val offerUrl: String = "",
    val appliedDateMillis: Long? = null,
    val contactInfo: String = "",
    val status: ApplicationStatus = ApplicationStatus.A_RECHERCHER,
    val followUpDateMillis: Long? = null,
    val notes: String = "",
    val documentsSummary: String = "CV + Lettre",
    val createdAtMillis: Long = System.currentTimeMillis()
)

@Entity(tableName = "interviews")
data class InterviewEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val applicationId: Long,
    val title: String,
    val scheduledMillis: Long,
    val interviewType: String = "Technique",
    val notes: String = "",
    val outcome: String = "Prévu"
)

@Entity(tableName = "work_sessions")
data class WorkSessionEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val dateMillis: Long,
    val durationMinutes: Int,
    val category: WorkCategory = WorkCategory.APPRENTISSAGE,
    val skillId: Long? = null,
    val taskId: Long? = null,
    val notes: String = ""
)

@Entity(tableName = "weekly_reviews")
data class WeeklyReviewEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val weekLabel: String,
    val createdAtMillis: Long = System.currentTimeMillis(),
    val highlights: String = "",
    val blockers: String = "",
    val nextWeekFocus: String = "",
    val aiSummary: String = ""
)

@Entity(tableName = "ai_conversations")
data class AiConversationEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val role: String,
    val content: String,
    val providerUsed: String,
    val proposedActionJson: String = "",
    val actionStatus: AiActionStatus = AiActionStatus.NONE,
    val timestampMillis: Long = System.currentTimeMillis()
)
