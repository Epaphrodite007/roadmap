package com.example.data.local

import com.example.data.model.AiActionStatus
import com.example.data.model.AiConversationEntity
import com.example.data.model.AiProviderMode
import com.example.data.model.ApplicationEntity
import com.example.data.model.ApplicationStatus
import com.example.data.model.CalendarEventEntity
import com.example.data.model.CalendarViewMode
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
import com.example.ui.theme.ThemeMode
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject

class BackupManager(
    private val dao: RoadmapDao,
    private val settingsDataStore: SettingsDataStore
) {
    suspend fun exportToJson(): String = withContext(Dispatchers.IO) {
        val settings = settingsDataStore.settingsFlow.first()
        val root = JSONObject().apply {
            put("app", "Roadmap 2027")
            put("schemaVersion", 1)
            put("exportedAtMillis", System.currentTimeMillis())

            put("settings", JSONObject().apply {
                put("profileName", settings.profileName)
                put("targetRole", settings.targetRole)
                put("targetCity", settings.targetCity)
                put("preferredDurationMonths", settings.preferredDurationMonths)
                put("themeMode", settings.themeMode.name)
                put("defaultCalendarView", settings.defaultCalendarView.name)
                put("epitechMorningSlot", settings.epitechMorningSlot)
                put("personalEveningSlot", settings.personalEveningSlot)
                put("notificationsEnabled", settings.notificationsEnabled)
                put("aiProviderMode", settings.aiProviderMode.name)
                put("ollamaBaseUrl", settings.ollamaBaseUrl)
                put("ollamaModel", settings.ollamaModel)
                put("cloudAiConsentGranted", settings.cloudAiConsentGranted)
            })

            put("goals", JSONArray().apply {
                dao.getAllGoals().forEach { g ->
                    put(JSONObject().apply {
                        put("id", g.id)
                        put("title", g.title)
                        put("description", g.description)
                        put("targetDateMillis", g.targetDateMillis)
                        put("periodLabel", g.periodLabel)
                        put("isWeeklyFocus", g.isWeeklyFocus)
                        put("isCompleted", g.isCompleted)
                        put("createdAtMillis", g.createdAtMillis)
                    })
                }
            })

            put("skills", JSONArray().apply {
                dao.getAllSkills().forEach { s ->
                    put(JSONObject().apply {
                        put("id", s.id)
                        put("title", s.title)
                        put("summary", s.summary)
                        put("currentLevel", s.currentLevel)
                        put("targetLevel", s.targetLevel)
                        put("validationCriteria", s.validationCriteria)
                        put("sortOrder", s.sortOrder)
                    })
                }
            })

            put("learningModules", JSONArray().apply {
                dao.getAllModules().forEach { m ->
                    put(JSONObject().apply {
                        put("id", m.id)
                        put("skillId", m.skillId)
                        put("title", m.title)
                        put("lessonsSummary", m.lessonsSummary)
                        put("exerciseTitle", m.exerciseTitle)
                        put("exerciseDescription", m.exerciseDescription)
                        put("lessonRead", m.lessonRead)
                        put("exerciseValidated", m.exerciseValidated)
                        put("estimatedMinutes", m.estimatedMinutes)
                        put("sortOrder", m.sortOrder)
                    })
                }
            })

            put("projects", JSONArray().apply {
                dao.getAllProjects().forEach { p ->
                    put(JSONObject().apply {
                        put("id", p.id)
                        put("name", p.name)
                        put("description", p.description)
                        put("objective", p.objective)
                        put("technologiesCsv", p.technologiesCsv)
                        put("featuresSummary", p.featuresSummary)
                        put("deliverablesSummary", p.deliverablesSummary)
                        put("githubUrl", p.githubUrl)
                        put("status", p.status.name)
                        put("progressPercent", p.progressPercent)
                        put("domainTag", p.domainTag)
                        put("createdAtMillis", p.createdAtMillis)
                    })
                }
            })

            put("milestones", JSONArray().apply {
                dao.getAllMilestones().forEach { ms ->
                    put(JSONObject().apply {
                        put("id", ms.id)
                        put("projectId", ms.projectId)
                        put("title", ms.title)
                        put("dueDateMillis", ms.dueDateMillis ?: JSONObject.NULL)
                        put("isCompleted", ms.isCompleted)
                    })
                }
            })

            put("tasks", JSONArray().apply {
                dao.getAllTasks().forEach { t ->
                    put(JSONObject().apply {
                        put("id", t.id)
                        put("title", t.title)
                        put("description", t.description)
                        put("category", t.category.name)
                        put("priority", t.priority.name)
                        put("status", t.status.name)
                        put("startDateMillis", t.startDateMillis ?: JSONObject.NULL)
                        put("dueDateMillis", t.dueDateMillis ?: JSONObject.NULL)
                        put("estimatedMinutes", t.estimatedMinutes)
                        put("actualMinutes", t.actualMinutes)
                        put("goalId", t.goalId ?: JSONObject.NULL)
                        put("projectId", t.projectId ?: JSONObject.NULL)
                        put("skillId", t.skillId ?: JSONObject.NULL)
                        put("isMovable", t.isMovable)
                        put("completedAtMillis", t.completedAtMillis ?: JSONObject.NULL)
                        put("createdAtMillis", t.createdAtMillis)
                    })
                }
            })

            put("subTasks", JSONArray().apply {
                dao.getAllSubTasks().forEach { st ->
                    put(JSONObject().apply {
                        put("id", st.id)
                        put("taskId", st.taskId)
                        put("title", st.title)
                        put("isCompleted", st.isCompleted)
                    })
                }
            })

            put("calendarEvents", JSONArray().apply {
                dao.getAllEvents().forEach { ev ->
                    put(JSONObject().apply {
                        put("id", ev.id)
                        put("title", ev.title)
                        put("description", ev.description)
                        put("category", ev.category.name)
                        put("startMillis", ev.startMillis)
                        put("endMillis", ev.endMillis)
                        put("isHardDeadline", ev.isHardDeadline)
                        put("reminderMinutesBefore", ev.reminderMinutesBefore)
                        put("linkedTaskId", ev.linkedTaskId ?: JSONObject.NULL)
                        put("isCompleted", ev.isCompleted)
                    })
                }
            })

            put("applications", JSONArray().apply {
                dao.getAllApplications().forEach { a ->
                    put(JSONObject().apply {
                        put("id", a.id)
                        put("companyName", a.companyName)
                        put("sector", a.sector)
                        put("location", a.location)
                        put("roleTitle", a.roleTitle)
                        put("offerUrl", a.offerUrl)
                        put("appliedDateMillis", a.appliedDateMillis ?: JSONObject.NULL)
                        put("contactInfo", a.contactInfo)
                        put("status", a.status.name)
                        put("followUpDateMillis", a.followUpDateMillis ?: JSONObject.NULL)
                        put("notes", a.notes)
                        put("documentsSummary", a.documentsSummary)
                        put("createdAtMillis", a.createdAtMillis)
                    })
                }
            })

            put("interviews", JSONArray().apply {
                dao.getAllInterviews().forEach { iv ->
                    put(JSONObject().apply {
                        put("id", iv.id)
                        put("applicationId", iv.applicationId)
                        put("title", iv.title)
                        put("scheduledMillis", iv.scheduledMillis)
                        put("interviewType", iv.interviewType)
                        put("notes", iv.notes)
                        put("outcome", iv.outcome)
                    })
                }
            })

            put("workSessions", JSONArray().apply {
                dao.getAllWorkSessions().forEach { ws ->
                    put(JSONObject().apply {
                        put("id", ws.id)
                        put("dateMillis", ws.dateMillis)
                        put("durationMinutes", ws.durationMinutes)
                        put("category", ws.category.name)
                        put("skillId", ws.skillId ?: JSONObject.NULL)
                        put("taskId", ws.taskId ?: JSONObject.NULL)
                        put("notes", ws.notes)
                    })
                }
            })

            put("weeklyReviews", JSONArray().apply {
                dao.getAllWeeklyReviews().forEach { wr ->
                    put(JSONObject().apply {
                        put("id", wr.id)
                        put("weekLabel", wr.weekLabel)
                        put("createdAtMillis", wr.createdAtMillis)
                        put("highlights", wr.highlights)
                        put("blockers", wr.blockers)
                        put("nextWeekFocus", wr.nextWeekFocus)
                        put("aiSummary", wr.aiSummary)
                    })
                }
            })

            put("aiConversations", JSONArray().apply {
                dao.getAllAiConversations().forEach { msg ->
                    put(JSONObject().apply {
                        put("id", msg.id)
                        put("role", msg.role)
                        put("content", msg.content)
                        put("providerUsed", msg.providerUsed)
                        put("proposedActionJson", msg.proposedActionJson)
                        put("actionStatus", msg.actionStatus.name)
                        put("timestampMillis", msg.timestampMillis)
                    })
                }
            })
        }
        root.toString(2)
    }

    suspend fun importFromJson(rawJson: String): Result<Int> = withContext(Dispatchers.IO) {
        runCatching {
            val root = JSONObject(rawJson)
            if (root.optString("app") != "Roadmap 2027") {
                throw IllegalArgumentException("Fichier invalide : signature Roadmap 2027 absente.")
            }
            var restoredCount = 0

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

            root.optJSONObject("settings")?.let { s ->
                settingsDataStore.updateSettings { prev ->
                    prev.copy(
                        profileName = s.optString("profileName", prev.profileName),
                        targetRole = s.optString("targetRole", prev.targetRole),
                        targetCity = s.optString("targetCity", prev.targetCity),
                        preferredDurationMonths = s.optInt("preferredDurationMonths", prev.preferredDurationMonths),
                        themeMode = runCatching { ThemeMode.valueOf(s.optString("themeMode")) }.getOrDefault(prev.themeMode),
                        defaultCalendarView = runCatching { CalendarViewMode.valueOf(s.optString("defaultCalendarView")) }.getOrDefault(prev.defaultCalendarView),
                        epitechMorningSlot = s.optString("epitechMorningSlot", prev.epitechMorningSlot),
                        personalEveningSlot = s.optString("personalEveningSlot", prev.personalEveningSlot),
                        notificationsEnabled = s.optBoolean("notificationsEnabled", prev.notificationsEnabled),
                        aiProviderMode = runCatching { AiProviderMode.valueOf(s.optString("aiProviderMode")) }.getOrDefault(prev.aiProviderMode),
                        ollamaBaseUrl = s.optString("ollamaBaseUrl", prev.ollamaBaseUrl),
                        ollamaModel = s.optString("ollamaModel", prev.ollamaModel),
                        cloudAiConsentGranted = s.optBoolean("cloudAiConsentGranted", prev.cloudAiConsentGranted)
                    )
                }
            }

            root.optJSONArray("goals")?.let { arr ->
                for (i in 0 until arr.length()) {
                    val o = arr.getJSONObject(i)
                    dao.upsertGoal(
                        GoalEntity(
                            id = o.optLong("id", 0),
                            title = o.getString("title"),
                            description = o.optString("description"),
                            targetDateMillis = o.getLong("targetDateMillis"),
                            periodLabel = o.optString("periodLabel"),
                            isWeeklyFocus = o.optBoolean("isWeeklyFocus"),
                            isCompleted = o.optBoolean("isCompleted"),
                            createdAtMillis = o.optLong("createdAtMillis", System.currentTimeMillis())
                        )
                    )
                    restoredCount++
                }
            }

            root.optJSONArray("skills")?.let { arr ->
                for (i in 0 until arr.length()) {
                    val o = arr.getJSONObject(i)
                    dao.upsertSkill(
                        SkillEntity(
                            id = o.optLong("id", 0),
                            title = o.getString("title"),
                            summary = o.optString("summary"),
                            currentLevel = o.optInt("currentLevel", 1),
                            targetLevel = o.optInt("targetLevel", 4),
                            validationCriteria = o.optString("validationCriteria"),
                            sortOrder = o.optInt("sortOrder", i)
                        )
                    )
                    restoredCount++
                }
            }

            root.optJSONArray("learningModules")?.let { arr ->
                for (i in 0 until arr.length()) {
                    val o = arr.getJSONObject(i)
                    dao.upsertModule(
                        LearningModuleEntity(
                            id = o.optLong("id", 0),
                            skillId = o.getLong("skillId"),
                            title = o.getString("title"),
                            lessonsSummary = o.optString("lessonsSummary"),
                            exerciseTitle = o.optString("exerciseTitle"),
                            exerciseDescription = o.optString("exerciseDescription"),
                            lessonRead = o.optBoolean("lessonRead"),
                            exerciseValidated = o.optBoolean("exerciseValidated"),
                            estimatedMinutes = o.optInt("estimatedMinutes", 60),
                            sortOrder = o.optInt("sortOrder", i)
                        )
                    )
                    restoredCount++
                }
            }

            root.optJSONArray("projects")?.let { arr ->
                for (i in 0 until arr.length()) {
                    val o = arr.getJSONObject(i)
                    dao.upsertProject(
                        ProjectEntity(
                            id = o.optLong("id", 0),
                            name = o.getString("name"),
                            description = o.optString("description"),
                            objective = o.optString("objective"),
                            technologiesCsv = o.optString("technologiesCsv"),
                            featuresSummary = o.optString("featuresSummary"),
                            deliverablesSummary = o.optString("deliverablesSummary"),
                            githubUrl = o.optString("githubUrl"),
                            status = runCatching { ProjectStatus.valueOf(o.optString("status")) }.getOrDefault(ProjectStatus.IDEE),
                            progressPercent = o.optInt("progressPercent", 0),
                            domainTag = o.optString("domainTag", "Backend"),
                            createdAtMillis = o.optLong("createdAtMillis", System.currentTimeMillis())
                        )
                    )
                    restoredCount++
                }
            }

            root.optJSONArray("milestones")?.let { arr ->
                for (i in 0 until arr.length()) {
                    val o = arr.getJSONObject(i)
                    dao.upsertMilestone(
                        MilestoneEntity(
                            id = o.optLong("id", 0),
                            projectId = o.getLong("projectId"),
                            title = o.getString("title"),
                            dueDateMillis = if (o.isNull("dueDateMillis")) null else o.optLong("dueDateMillis"),
                            isCompleted = o.optBoolean("isCompleted")
                        )
                    )
                    restoredCount++
                }
            }

            root.optJSONArray("tasks")?.let { arr ->
                for (i in 0 until arr.length()) {
                    val o = arr.getJSONObject(i)
                    dao.upsertTask(
                        TaskEntity(
                            id = o.optLong("id", 0),
                            title = o.getString("title"),
                            description = o.optString("description"),
                            category = runCatching { WorkCategory.valueOf(o.optString("category")) }.getOrDefault(WorkCategory.APPRENTISSAGE),
                            priority = runCatching { TaskPriority.valueOf(o.optString("priority")) }.getOrDefault(TaskPriority.NORMALE),
                            status = runCatching { TaskStatus.valueOf(o.optString("status")) }.getOrDefault(TaskStatus.A_FAIRE),
                            startDateMillis = if (o.isNull("startDateMillis")) null else o.optLong("startDateMillis"),
                            dueDateMillis = if (o.isNull("dueDateMillis")) null else o.optLong("dueDateMillis"),
                            estimatedMinutes = o.optInt("estimatedMinutes", 45),
                            actualMinutes = o.optInt("actualMinutes", 0),
                            goalId = if (o.isNull("goalId")) null else o.optLong("goalId"),
                            projectId = if (o.isNull("projectId")) null else o.optLong("projectId"),
                            skillId = if (o.isNull("skillId")) null else o.optLong("skillId"),
                            isMovable = o.optBoolean("isMovable", true),
                            completedAtMillis = if (o.isNull("completedAtMillis")) null else o.optLong("completedAtMillis"),
                            createdAtMillis = o.optLong("createdAtMillis", System.currentTimeMillis())
                        )
                    )
                    restoredCount++
                }
            }

            root.optJSONArray("subTasks")?.let { arr ->
                for (i in 0 until arr.length()) {
                    val o = arr.getJSONObject(i)
                    dao.upsertSubTask(
                        SubTaskEntity(
                            id = o.optLong("id", 0),
                            taskId = o.getLong("taskId"),
                            title = o.getString("title"),
                            isCompleted = o.optBoolean("isCompleted")
                        )
                    )
                    restoredCount++
                }
            }

            root.optJSONArray("calendarEvents")?.let { arr ->
                for (i in 0 until arr.length()) {
                    val o = arr.getJSONObject(i)
                    dao.upsertEvent(
                        CalendarEventEntity(
                            id = o.optLong("id", 0),
                            title = o.getString("title"),
                            description = o.optString("description"),
                            category = runCatching { WorkCategory.valueOf(o.optString("category")) }.getOrDefault(WorkCategory.EPITECH),
                            startMillis = o.getLong("startMillis"),
                            endMillis = o.getLong("endMillis"),
                            isHardDeadline = o.optBoolean("isHardDeadline"),
                            reminderMinutesBefore = o.optInt("reminderMinutesBefore", 30),
                            linkedTaskId = if (o.isNull("linkedTaskId")) null else o.optLong("linkedTaskId"),
                            isCompleted = o.optBoolean("isCompleted")
                        )
                    )
                    restoredCount++
                }
            }

            root.optJSONArray("applications")?.let { arr ->
                for (i in 0 until arr.length()) {
                    val o = arr.getJSONObject(i)
                    dao.upsertApplication(
                        ApplicationEntity(
                            id = o.optLong("id", 0),
                            companyName = o.getString("companyName"),
                            sector = o.optString("sector"),
                            location = o.optString("location"),
                            roleTitle = o.getString("roleTitle"),
                            offerUrl = o.optString("offerUrl"),
                            appliedDateMillis = if (o.isNull("appliedDateMillis")) null else o.optLong("appliedDateMillis"),
                            contactInfo = o.optString("contactInfo"),
                            status = runCatching { ApplicationStatus.valueOf(o.optString("status")) }.getOrDefault(ApplicationStatus.A_RECHERCHER),
                            followUpDateMillis = if (o.isNull("followUpDateMillis")) null else o.optLong("followUpDateMillis"),
                            notes = o.optString("notes"),
                            documentsSummary = o.optString("documentsSummary"),
                            createdAtMillis = o.optLong("createdAtMillis", System.currentTimeMillis())
                        )
                    )
                    restoredCount++
                }
            }

            root.optJSONArray("interviews")?.let { arr ->
                for (i in 0 until arr.length()) {
                    val o = arr.getJSONObject(i)
                    dao.upsertInterview(
                        InterviewEntity(
                            id = o.optLong("id", 0),
                            applicationId = o.getLong("applicationId"),
                            title = o.getString("title"),
                            scheduledMillis = o.getLong("scheduledMillis"),
                            interviewType = o.optString("interviewType"),
                            notes = o.optString("notes"),
                            outcome = o.optString("outcome")
                        )
                    )
                    restoredCount++
                }
            }

            root.optJSONArray("workSessions")?.let { arr ->
                for (i in 0 until arr.length()) {
                    val o = arr.getJSONObject(i)
                    dao.upsertWorkSession(
                        WorkSessionEntity(
                            id = o.optLong("id", 0),
                            dateMillis = o.getLong("dateMillis"),
                            durationMinutes = o.optInt("durationMinutes", 30),
                            category = runCatching { WorkCategory.valueOf(o.optString("category")) }.getOrDefault(WorkCategory.APPRENTISSAGE),
                            skillId = if (o.isNull("skillId")) null else o.optLong("skillId"),
                            taskId = if (o.isNull("taskId")) null else o.optLong("taskId"),
                            notes = o.optString("notes")
                        )
                    )
                    restoredCount++
                }
            }

            root.optJSONArray("weeklyReviews")?.let { arr ->
                for (i in 0 until arr.length()) {
                    val o = arr.getJSONObject(i)
                    dao.upsertWeeklyReview(
                        WeeklyReviewEntity(
                            id = o.optLong("id", 0),
                            weekLabel = o.getString("weekLabel"),
                            createdAtMillis = o.optLong("createdAtMillis", System.currentTimeMillis()),
                            highlights = o.optString("highlights"),
                            blockers = o.optString("blockers"),
                            nextWeekFocus = o.optString("nextWeekFocus"),
                            aiSummary = o.optString("aiSummary")
                        )
                    )
                    restoredCount++
                }
            }

            root.optJSONArray("aiConversations")?.let { arr ->
                for (i in 0 until arr.length()) {
                    val o = arr.getJSONObject(i)
                    dao.upsertAiConversation(
                        AiConversationEntity(
                            id = o.optLong("id", 0),
                            role = o.getString("role"),
                            content = o.getString("content"),
                            providerUsed = o.optString("providerUsed"),
                            proposedActionJson = o.optString("proposedActionJson"),
                            actionStatus = runCatching { AiActionStatus.valueOf(o.optString("actionStatus")) }.getOrDefault(AiActionStatus.NONE),
                            timestampMillis = o.optLong("timestampMillis", System.currentTimeMillis())
                        )
                    )
                    restoredCount++
                }
            }

            restoredCount
        }
    }
}
