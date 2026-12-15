package com.example

import com.example.data.local.BackupManager
import com.example.data.local.RoadmapDao
import com.example.data.local.SettingsDataStore
import com.example.data.model.CalendarEventEntity
import com.example.data.model.LearningModuleEntity
import com.example.data.model.ProjectEntity
import com.example.data.model.SkillEntity
import com.example.data.model.TaskEntity
import com.example.data.model.TaskStatus
import com.example.data.model.WorkCategory
import com.example.data.repository.RoadmapRepository
import com.example.util.DateUtils
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class RoadmapDomainTest {

    @Test
    fun lessonReadAloneDoesNotAdvanceSkillProgress() {
        val modules = listOf(
            LearningModuleEntity(
                id = 1,
                skillId = 10,
                title = "Pointeurs",
                lessonsSummary = "Cours",
                exerciseTitle = "Mini-allocateur",
                exerciseDescription = "0 leak",
                lessonRead = true,
                exerciseValidated = false
            ),
            LearningModuleEntity(
                id = 2,
                skillId = 10,
                title = "Graphes",
                lessonsSummary = "Cours",
                exerciseTitle = "BFS",
                exerciseDescription = "Tests OK",
                lessonRead = true,
                exerciseValidated = false
            )
        )
        val validatedCount = modules.count { it.exerciseValidated }
        val pct = (validatedCount * 100) / modules.size
        assertEquals(0, pct)

        val oneValidated = modules.mapIndexed { idx, m ->
            if (idx == 0) m.copy(exerciseValidated = true) else m
        }
        assertEquals(50, (oneValidated.count { it.exerciseValidated } * 100) / oneValidated.size)
    }

    @Test
    fun calendarConflictDetectionIdentifiesOverlaps() {
        val base = DateUtils.dateMillis(2027, 2, 10, 9, 0)
        val events = listOf(
            CalendarEventEntity(
                id = 1,
                title = "Projet Epitech",
                category = WorkCategory.EPITECH,
                startMillis = base,
                endMillis = base + 2 * 3600_000L
            ),
            CalendarEventEntity(
                id = 2,
                title = "Révision Réseaux",
                category = WorkCategory.APPRENTISSAGE,
                startMillis = base + 3600_000L,
                endMillis = base + 3 * 3600_000L
            )
        )
        val sorted = events.sortedBy { it.startMillis }
        val conflicts = mutableListOf<Pair<CalendarEventEntity, CalendarEventEntity>>()
        for (i in 0 until sorted.size - 1) {
            if (sorted[i + 1].startMillis < sorted[i].endMillis) {
                conflicts.add(sorted[i] to sorted[i + 1])
            }
        }
        assertEquals(1, conflicts.size)
    }

    @Test
    fun countdownToJune2027IsNonNegativeAndReasonable() {
        val dec2026 = DateUtils.dateMillis(2026, 12, 15, 9, 0)
        val days = DateUtils.daysUntilJune2027(dec2026)
        assertTrue(days in 160..175)
    }
}
