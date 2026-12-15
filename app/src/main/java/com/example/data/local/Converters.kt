package com.example.data.local

import androidx.room.TypeConverter
import com.example.data.model.AiActionStatus
import com.example.data.model.ApplicationStatus
import com.example.data.model.ProjectStatus
import com.example.data.model.TaskPriority
import com.example.data.model.TaskStatus
import com.example.data.model.WorkCategory

class Converters {
    @TypeConverter fun fromWorkCategory(v: WorkCategory): String = v.name
    @TypeConverter fun toWorkCategory(v: String): WorkCategory =
        runCatching { WorkCategory.valueOf(v) }.getOrDefault(WorkCategory.PERSONNEL)

    @TypeConverter fun fromTaskPriority(v: TaskPriority): String = v.name
    @TypeConverter fun toTaskPriority(v: String): TaskPriority =
        runCatching { TaskPriority.valueOf(v) }.getOrDefault(TaskPriority.NORMALE)

    @TypeConverter fun fromTaskStatus(v: TaskStatus): String = v.name
    @TypeConverter fun toTaskStatus(v: String): TaskStatus =
        runCatching { TaskStatus.valueOf(v) }.getOrDefault(TaskStatus.A_FAIRE)

    @TypeConverter fun fromProjectStatus(v: ProjectStatus): String = v.name
    @TypeConverter fun toProjectStatus(v: String): ProjectStatus =
        runCatching { ProjectStatus.valueOf(v) }.getOrDefault(ProjectStatus.IDEE)

    @TypeConverter fun fromApplicationStatus(v: ApplicationStatus): String = v.name
    @TypeConverter fun toApplicationStatus(v: String): ApplicationStatus =
        runCatching { ApplicationStatus.valueOf(v) }.getOrDefault(ApplicationStatus.A_RECHERCHER)

    @TypeConverter fun fromAiActionStatus(v: AiActionStatus): String = v.name
    @TypeConverter fun toAiActionStatus(v: String): AiActionStatus =
        runCatching { AiActionStatus.valueOf(v) }.getOrDefault(AiActionStatus.NONE)
}
