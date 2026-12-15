package com.example.data.local

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import androidx.room.TypeConverters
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

@Database(
    entities = [
        GoalEntity::class,
        SkillEntity::class,
        LearningModuleEntity::class,
        ProjectEntity::class,
        MilestoneEntity::class,
        TaskEntity::class,
        SubTaskEntity::class,
        CalendarEventEntity::class,
        ApplicationEntity::class,
        InterviewEntity::class,
        WorkSessionEntity::class,
        WeeklyReviewEntity::class,
        AiConversationEntity::class
    ],
    version = 1,
    exportSchema = false
)
@TypeConverters(Converters::class)
abstract class AppDatabase : RoomDatabase() {
    abstract fun roadmapDao(): RoadmapDao

    companion object {
        @Volatile
        private var INSTANCE: AppDatabase? = null

        fun getInstance(context: Context): AppDatabase {
            return INSTANCE ?: synchronized(this) {
                INSTANCE ?: Room.databaseBuilder(
                    context.applicationContext,
                    AppDatabase::class.java,
                    "roadmap_2027.db"
                ).build().also { INSTANCE = it }
            }
        }
    }
}
