package com.example.data.local

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Update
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
import com.example.data.model.WeeklyReviewEntity
import com.example.data.model.WorkSessionEntity
import kotlinx.coroutines.flow.Flow

@Dao
interface RoadmapDao {
    // Goals
    @Query("SELECT * FROM goals ORDER BY isCompleted ASC, targetDateMillis ASC")
    fun observeGoals(): Flow<List<GoalEntity>>

    @Query("SELECT * FROM goals")
    suspend fun getAllGoals(): List<GoalEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertGoal(goal: GoalEntity): Long

    @Query("DELETE FROM goals WHERE id = :id")
    suspend fun deleteGoal(id: Long)

    // Skills & Modules
    @Query("SELECT * FROM skills ORDER BY sortOrder ASC, id ASC")
    fun observeSkills(): Flow<List<SkillEntity>>

    @Query("SELECT * FROM skills ORDER BY sortOrder ASC, id ASC")
    suspend fun getAllSkills(): List<SkillEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertSkill(skill: SkillEntity): Long

    @Query("SELECT * FROM learning_modules ORDER BY sortOrder ASC, id ASC")
    fun observeModules(): Flow<List<LearningModuleEntity>>

    @Query("SELECT * FROM learning_modules ORDER BY sortOrder ASC, id ASC")
    suspend fun getAllModules(): List<LearningModuleEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertModule(module: LearningModuleEntity): Long

    @Query("DELETE FROM learning_modules WHERE id = :id")
    suspend fun deleteModule(id: Long)

    // Projects & Milestones
    @Query("SELECT * FROM projects ORDER BY createdAtMillis DESC")
    fun observeProjects(): Flow<List<ProjectEntity>>

    @Query("SELECT * FROM projects")
    suspend fun getAllProjects(): List<ProjectEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertProject(project: ProjectEntity): Long

    @Query("DELETE FROM projects WHERE id = :id")
    suspend fun deleteProject(id: Long)

    @Query("SELECT * FROM milestones ORDER BY id ASC")
    fun observeMilestones(): Flow<List<MilestoneEntity>>

    @Query("SELECT * FROM milestones")
    suspend fun getAllMilestones(): List<MilestoneEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertMilestone(milestone: MilestoneEntity): Long

    @Query("DELETE FROM milestones WHERE id = :id")
    suspend fun deleteMilestone(id: Long)

    // Tasks & Subtasks
    @Query("SELECT * FROM tasks ORDER BY createdAtMillis DESC")
    fun observeTasks(): Flow<List<TaskEntity>>

    @Query("SELECT * FROM tasks")
    suspend fun getAllTasks(): List<TaskEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertTask(task: TaskEntity): Long

    @Query("DELETE FROM tasks WHERE id = :id")
    suspend fun deleteTask(id: Long)

    @Query("SELECT * FROM subtasks ORDER BY id ASC")
    fun observeSubTasks(): Flow<List<SubTaskEntity>>

    @Query("SELECT * FROM subtasks")
    suspend fun getAllSubTasks(): List<SubTaskEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertSubTask(subTask: SubTaskEntity): Long

    @Query("DELETE FROM subtasks WHERE id = :id")
    suspend fun deleteSubTask(id: Long)

    @Query("DELETE FROM subtasks WHERE taskId = :taskId")
    suspend fun deleteSubTasksForTask(taskId: Long)

    // Calendar Events
    @Query("SELECT * FROM calendar_events ORDER BY startMillis ASC")
    fun observeEvents(): Flow<List<CalendarEventEntity>>

    @Query("SELECT * FROM calendar_events ORDER BY startMillis ASC")
    suspend fun getAllEvents(): List<CalendarEventEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertEvent(event: CalendarEventEntity): Long

    @Query("DELETE FROM calendar_events WHERE id = :id")
    suspend fun deleteEvent(id: Long)

    // Applications & Interviews
    @Query("SELECT * FROM applications ORDER BY createdAtMillis DESC")
    fun observeApplications(): Flow<List<ApplicationEntity>>

    @Query("SELECT * FROM applications")
    suspend fun getAllApplications(): List<ApplicationEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertApplication(app: ApplicationEntity): Long

    @Query("DELETE FROM applications WHERE id = :id")
    suspend fun deleteApplication(id: Long)

    @Query("SELECT * FROM interviews ORDER BY scheduledMillis ASC")
    fun observeInterviews(): Flow<List<InterviewEntity>>

    @Query("SELECT * FROM interviews")
    suspend fun getAllInterviews(): List<InterviewEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertInterview(interview: InterviewEntity): Long

    @Query("DELETE FROM interviews WHERE id = :id")
    suspend fun deleteInterview(id: Long)

    // Work Sessions & Weekly Reviews
    @Query("SELECT * FROM work_sessions ORDER BY dateMillis DESC")
    fun observeWorkSessions(): Flow<List<WorkSessionEntity>>

    @Query("SELECT * FROM work_sessions")
    suspend fun getAllWorkSessions(): List<WorkSessionEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertWorkSession(session: WorkSessionEntity): Long

    @Query("DELETE FROM work_sessions WHERE id = :id")
    suspend fun deleteWorkSession(id: Long)

    @Query("SELECT * FROM weekly_reviews ORDER BY createdAtMillis DESC")
    fun observeWeeklyReviews(): Flow<List<WeeklyReviewEntity>>

    @Query("SELECT * FROM weekly_reviews")
    suspend fun getAllWeeklyReviews(): List<WeeklyReviewEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertWeeklyReview(review: WeeklyReviewEntity): Long

    // AI Conversations
    @Query("SELECT * FROM ai_conversations ORDER BY timestampMillis ASC")
    fun observeAiConversations(): Flow<List<AiConversationEntity>>

    @Query("SELECT * FROM ai_conversations ORDER BY timestampMillis ASC")
    suspend fun getAllAiConversations(): List<AiConversationEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertAiConversation(message: AiConversationEntity): Long

    @Query("DELETE FROM ai_conversations")
    suspend fun clearAiConversations()

    // Clear all tables (for restore or reset)
    @Query("DELETE FROM goals")
    suspend fun clearGoals()
    @Query("DELETE FROM skills")
    suspend fun clearSkills()
    @Query("DELETE FROM learning_modules")
    suspend fun clearModules()
    @Query("DELETE FROM projects")
    suspend fun clearProjects()
    @Query("DELETE FROM milestones")
    suspend fun clearMilestones()
    @Query("DELETE FROM tasks")
    suspend fun clearTasks()
    @Query("DELETE FROM subtasks")
    suspend fun clearSubTasks()
    @Query("DELETE FROM calendar_events")
    suspend fun clearEvents()
    @Query("DELETE FROM applications")
    suspend fun clearApplications()
    @Query("DELETE FROM interviews")
    suspend fun clearInterviews()
    @Query("DELETE FROM work_sessions")
    suspend fun clearWorkSessions()
    @Query("DELETE FROM weekly_reviews")
    suspend fun clearWeeklyReviews()
}
