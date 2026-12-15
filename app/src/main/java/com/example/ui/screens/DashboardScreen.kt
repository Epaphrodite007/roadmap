package com.example.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.outlined.Circle
import androidx.compose.material.icons.outlined.Flag
import androidx.compose.material.icons.outlined.Timer
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Checkbox
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.data.model.GoalEntity
import com.example.data.model.TaskEntity
import com.example.data.model.TaskPriority
import com.example.data.model.TaskStatus
import com.example.data.model.WorkCategory
import com.example.ui.components.NovaCard
import com.example.ui.components.NovaCompactPill
import com.example.ui.components.NovaInsetRow
import com.example.ui.components.NovaMetricTile
import com.example.ui.components.NovaPillButton
import com.example.ui.components.NovaProgressBar
import com.example.ui.components.NovaStatusChip
import com.example.ui.components.novaInputColors
import com.example.ui.navigation.RoadmapDestination
import com.example.ui.theme.LocalNovaColors
import com.example.ui.theme.tabularNumbers
import com.example.ui.viewmodel.RoadmapUiState
import com.example.ui.viewmodel.RoadmapViewModel
import com.example.util.DateUtils

@Composable
fun DashboardScreen(
    state: RoadmapUiState,
    viewModel: RoadmapViewModel,
    onNavigate: (RoadmapDestination) -> Unit,
    isWideLayout: Boolean
) {
    val now = System.currentTimeMillis()
    val todayEnd = DateUtils.endOfDay(now)
    val nova = LocalNovaColors.current

    val overdueTasks = remember(state.tasks, now) {
        state.tasks.filter {
            it.status != TaskStatus.TERMINEE &&
                it.dueDateMillis != null &&
                it.dueDateMillis < DateUtils.startOfDay(now)
        }
    }
    val activeTasks = remember(state.tasks) {
        state.tasks.filter { it.status != TaskStatus.TERMINEE }
            .sortedByDescending { it.priority.weight }
    }
    val upcomingEvents = remember(state.events, now) {
        val nextWeek = DateUtils.addDays(todayEnd, 7)
        state.events.filter { !it.isCompleted && it.startMillis in DateUtils.startOfDay(now)..nextWeek }
    }
    val validatedModulesCount = remember(state.modules) {
        state.modules.count { it.exerciseValidated }
    }
    val weeklyGoals = remember(state.goals) {
        state.goals.filter { it.isWeeklyFocus || !it.isCompleted }.take(4)
    }

    var inlineTaskTitle by remember { mutableStateOf("") }
    var showNewGoalDialog by remember { mutableStateOf(false) }
    var showLogSessionDialog by remember { mutableStateOf(false) }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(horizontal = 20.dp, vertical = 14.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        // NOVA Greeting Header Row
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = DateUtils.formatDayMonth(now),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Spacer(Modifier.height(2.dp))
                    Text(
                        text = "Bonjour, ${state.settings.profileName}",
                        style = MaterialTheme.typography.displaySmall,
                        color = MaterialTheme.colorScheme.onBackground,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                    Spacer(Modifier.height(4.dp))
                    Text(
                        text = "${upcomingEvents.size} échéance(s) à venir, ${activeTasks.size} tâche(s) active(s) et J-${state.daysToJune2027} avant juin 2027.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
                Spacer(Modifier.width(12.dp))
                NovaCompactPill(
                    text = "Préparer ma journée",
                    inverted = true,
                    onClick = { showLogSessionDialog = true },
                    modifier = Modifier.testTag("dashboard_log_session_btn")
                )
            }
        }

        // NOVA 4-Card KPI Strip (Card 1 is the signature inverted contrast card!)
        item {
            if (isWideLayout) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    NovaMetricTile(
                        label = "Préparation 2027",
                        value = "${state.overallReadinessPercent} %",
                        supporting = "$validatedModulesCount/${state.modules.size} exercices · J-${state.daysToJune2027}",
                        isHeroInverted = true,
                        modifier = Modifier.weight(1f)
                    )
                    NovaMetricTile(
                        label = "Planning (7j)",
                        value = "${upcomingEvents.size}",
                        supporting = "${state.calendarConflicts.size} conflit(s) détecté(s)",
                        modifier = Modifier.weight(1f)
                    )
                    NovaMetricTile(
                        label = "Tâches actives",
                        value = "${activeTasks.size}",
                        supporting = "${overdueTasks.size} en retard",
                        accent = if (overdueTasks.isNotEmpty()) nova.danger else MaterialTheme.colorScheme.onSurface,
                        modifier = Modifier.weight(1f)
                    )
                    NovaMetricTile(
                        label = "Candidatures",
                        value = "${state.applications.size}",
                        supporting = "${state.interviews.size} entretien(s) · ${state.projects.size} projets",
                        modifier = Modifier.weight(1f)
                    )
                }
            } else {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        NovaMetricTile(
                            label = "Préparation 2027",
                            value = "${state.overallReadinessPercent} %",
                            supporting = "$validatedModulesCount/${state.modules.size} exercices",
                            isHeroInverted = true,
                            modifier = Modifier.weight(1f)
                        )
                        NovaMetricTile(
                            label = "Planning (7j)",
                            value = "${upcomingEvents.size}",
                            supporting = "J-${state.daysToJune2027} stage",
                            modifier = Modifier.weight(1f)
                        )
                    }
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        NovaMetricTile(
                            label = "Tâches actives",
                            value = "${activeTasks.size}",
                            supporting = "${overdueTasks.size} en retard",
                            accent = if (overdueTasks.isNotEmpty()) nova.danger else MaterialTheme.colorScheme.onSurface,
                            modifier = Modifier.weight(1f)
                        )
                        NovaMetricTile(
                            label = "Candidatures",
                            value = "${state.applications.size}",
                            supporting = "${state.interviews.size} entretien(s)",
                            modifier = Modifier.weight(1f)
                        )
                    }
                }
            }
        }

        // Main NOVA 2-Column Workspace (wide) or Stacked (mobile)
        item {
            val leftColumnContent: @Composable () -> Unit = {
                Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
                    // Card A: Suggestions d'organisation (Question 3: Qu'est-ce qui risque de me retarder ?)
                    NovaCard {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = "Suggestions d'organisation",
                                    style = MaterialTheme.typography.titleLarge
                                )
                                Text(
                                    text = "Actions détectées sur votre préparation",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                            NovaCompactPill(
                                text = "Assistant complet",
                                onClick = { onNavigate(RoadmapDestination.ASSISTANT) }
                            )
                        }

                        Spacer(Modifier.height(14.dp))

                        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            if (state.calendarConflicts.isNotEmpty()) {
                                val firstConflict = state.calendarConflicts.first()
                                NovaInsetRow {
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Column(modifier = Modifier.weight(1f)) {
                                            Text(
                                                text = "Conflit horaire : ${firstConflict.first.title} / ${firstConflict.second.title}",
                                                style = MaterialTheme.typography.titleSmall,
                                                maxLines = 2,
                                                overflow = TextOverflow.Ellipsis
                                            )
                                            Text(
                                                text = "Chevauchement à ${DateUtils.formatTime(firstConflict.second.startMillis)}",
                                                style = MaterialTheme.typography.bodySmall,
                                                color = MaterialTheme.colorScheme.onSurfaceVariant
                                            )
                                        }
                                        Spacer(Modifier.width(10.dp))
                                        NovaCompactPill(
                                            text = "Ajuster",
                                            inverted = true,
                                            onClick = { onNavigate(RoadmapDestination.CALENDAR) }
                                        )
                                    }
                                }
                            }

                            if (overdueTasks.isNotEmpty()) {
                                NovaInsetRow {
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Column(modifier = Modifier.weight(1f)) {
                                            Text(
                                                text = "${overdueTasks.size} tâche(s) en retard",
                                                style = MaterialTheme.typography.titleSmall
                                            )
                                            Text(
                                                text = "Rééquilibrer proprement les créneaux personnels",
                                                style = MaterialTheme.typography.bodySmall,
                                                color = MaterialTheme.colorScheme.onSurfaceVariant
                                            )
                                        }
                                        Spacer(Modifier.width(10.dp))
                                        NovaCompactPill(
                                            text = "Replanifier",
                                            onClick = {
                                                viewModel.proposeReorganizeOverloadLocally()
                                                onNavigate(RoadmapDestination.ASSISTANT)
                                            }
                                        )
                                    }
                                }
                            }

                            NovaInsetRow {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(
                                            text = if (validatedModulesCount == 0) {
                                                "Démarrer par un exercice socle"
                                            } else {
                                                "$validatedModulesCount exercice(s) validé(s) sur ${state.modules.size}"
                                            },
                                            style = MaterialTheme.typography.titleSmall
                                        )
                                        Text(
                                            text = "Matin Epitech (${state.settings.epitechMorningSlot}) · Soir Perso (${state.settings.personalEveningSlot})",
                                            style = MaterialTheme.typography.bodySmall,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant
                                        )
                                    }
                                    Spacer(Modifier.width(10.dp))
                                    NovaCompactPill(
                                        text = "Roadmap",
                                        onClick = { onNavigate(RoadmapDestination.ROADMAP) }
                                    )
                                }
                            }
                        }
                    }

                    // Card B: Tâches prioritaires (with NOVA's signature inline quick-add input bar!)
                    NovaCard {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text("Tâches prioritaires", style = MaterialTheme.typography.titleLarge)
                                Text(
                                    text = "Cochez vos actions au fil de la journée",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                            NovaCompactPill(
                                text = "Tout voir",
                                onClick = { onNavigate(RoadmapDestination.TASKS) }
                            )
                        }

                        Spacer(Modifier.height(14.dp))

                        if (activeTasks.isEmpty()) {
                            NovaInsetRow {
                                Text(
                                    text = "Aucune tâche active. Saisissez une action ci-dessous pour démarrer votre journée.",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                        } else {
                            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                activeTasks.take(4).forEach { task ->
                                    NovaTaskQuickRow(
                                        task = task,
                                        isOverdue = task.dueDateMillis != null &&
                                            task.dueDateMillis < DateUtils.startOfDay(now),
                                        onToggleDone = {
                                            viewModel.updateTaskStatus(task, TaskStatus.TERMINEE)
                                        }
                                    )
                                }
                            }
                        }

                        Spacer(Modifier.height(12.dp))

                        // Inline quick-add row matching NOVA screenshot 1 bottom bar
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            OutlinedTextField(
                                value = inlineTaskTitle,
                                onValueChange = { inlineTaskTitle = it },
                                placeholder = {
                                    Text(
                                        "Ajouter rapidement une tâche pour aujourd'hui…",
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                },
                                singleLine = true,
                                shape = CircleShape,
                                colors = novaInputColors(),
                                modifier = Modifier.weight(1f)
                            )
                            NovaPillButton(
                                text = "Ajouter",
                                enabled = inlineTaskTitle.isNotBlank(),
                                onClick = {
                                    val title = inlineTaskTitle.trim()
                                    if (title.isNotBlank()) {
                                        viewModel.saveTask(
                                            TaskEntity(
                                                title = title,
                                                category = WorkCategory.APPRENTISSAGE,
                                                priority = TaskPriority.NORMALE,
                                                startDateMillis = now,
                                                dueDateMillis = todayEnd,
                                                estimatedMinutes = 45
                                            )
                                        )
                                        inlineTaskTitle = ""
                                    }
                                },
                                modifier = Modifier.testTag("dashboard_inline_add_task_btn")
                            )
                        }
                    }
                }
            }

            val rightColumnContent: @Composable () -> Unit = {
                Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
                    // Card C: Assistant NOVA preview card
                    NovaCard {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text("Assistant Roadmap", style = MaterialTheme.typography.titleLarge)
                                Text(
                                    text = state.settings.aiProviderMode.label,
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                            NovaCompactPill(
                                text = "Plein écran",
                                onClick = { onNavigate(RoadmapDestination.ASSISTANT) },
                                modifier = Modifier.testTag("dashboard_ai_btn")
                            )
                        }
                        Spacer(Modifier.height(12.dp))
                        val latestMsg = state.aiMessages.lastOrNull()?.content ?: (
                            "Bonjour ${state.settings.profileName}. Vous avez ${activeTasks.size} tâche(s) active(s) et " +
                                "${validatedModulesCount}/${state.modules.size} exercices validés. Demandez-moi un plan ou une révision."
                            )
                        NovaInsetRow {
                            Text(
                                text = "ASSISTANT · MAINTENANT",
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                            Spacer(Modifier.height(4.dp))
                            Text(
                                text = latestMsg,
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurface,
                                maxLines = 4,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                        Spacer(Modifier.height(10.dp))
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            NovaCompactPill(
                                text = "+ Session focus",
                                onClick = { showLogSessionDialog = true }
                            )
                            NovaCompactPill(
                                text = "Analyses",
                                onClick = { onNavigate(RoadmapDestination.ANALYTICS) }
                            )
                        }
                    }

                    // Card D: Objectifs & Projets
                    NovaCard {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text("Objectifs & Projets", style = MaterialTheme.typography.titleLarge)
                                Text(
                                    text = "Cap préparatoire 2027",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                            NovaCompactPill(
                                text = "+ Objectif",
                                onClick = { showNewGoalDialog = true }
                            )
                        }
                        Spacer(Modifier.height(12.dp))
                        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            weeklyGoals.forEach { goal ->
                                NovaInsetRow(onClick = { viewModel.toggleGoalCompleted(goal) }) {
                                    Row(verticalAlignment = Alignment.CenterVertically) {
                                        Icon(
                                            imageVector = if (goal.isCompleted) Icons.Filled.CheckCircle else Icons.Outlined.Flag,
                                            contentDescription = null,
                                            tint = if (goal.isCompleted) nova.success else MaterialTheme.colorScheme.onSurfaceVariant,
                                            modifier = Modifier.size(18.dp)
                                        )
                                        Spacer(Modifier.width(10.dp))
                                        Column(modifier = Modifier.weight(1f)) {
                                            Text(
                                                text = goal.title,
                                                style = MaterialTheme.typography.titleSmall.copy(
                                                    textDecoration = if (goal.isCompleted) TextDecoration.LineThrough else TextDecoration.None
                                                ),
                                                maxLines = 1,
                                                overflow = TextOverflow.Ellipsis
                                            )
                                            if (goal.periodLabel.isNotBlank()) {
                                                Text(
                                                    text = "${goal.periodLabel} · ${DateUtils.formatShortDate(goal.targetDateMillis)}",
                                                    style = MaterialTheme.typography.labelSmall,
                                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                                )
                                            }
                                        }
                                    }
                                }
                            }
                            if (state.projects.isNotEmpty()) {
                                val topProject = state.projects.first()
                                NovaInsetRow(onClick = { onNavigate(RoadmapDestination.PROJECTS) }) {
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.SpaceBetween
                                    ) {
                                        Text(
                                            text = "Projet · ${topProject.name}",
                                            style = MaterialTheme.typography.titleSmall,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis,
                                            modifier = Modifier.weight(1f)
                                        )
                                        Text(
                                            text = "${topProject.progressPercent} %",
                                            style = MaterialTheme.typography.labelSmall.tabularNumbers(),
                                            color = nova.success
                                        )
                                    }
                                    Spacer(Modifier.height(6.dp))
                                    NovaProgressBar(progressPercent = topProject.progressPercent)
                                }
                            }
                        }
                    }
                }
            }

            if (isWideLayout) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(16.dp),
                    verticalAlignment = Alignment.Top
                ) {
                    Column(modifier = Modifier.weight(0.60f)) { leftColumnContent() }
                    Column(modifier = Modifier.weight(0.40f)) { rightColumnContent() }
                }
            } else {
                Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
                    leftColumnContent()
                    rightColumnContent()
                }
            }
        }

        item { Spacer(Modifier.height(16.dp)) }
    }

    if (showNewGoalDialog) {
        NewGoalDialog(
            onDismiss = { showNewGoalDialog = false },
            onConfirm = { title, desc, weekly ->
                viewModel.saveGoal(
                    GoalEntity(
                        title = title,
                        description = desc,
                        targetDateMillis = DateUtils.dateMillis(2027, 5, 15),
                        periodLabel = if (weekly) DateUtils.weekLabel() else "Cap 2027",
                        isWeeklyFocus = weekly
                    )
                )
                showNewGoalDialog = false
            }
        )
    }

    if (showLogSessionDialog) {
        LogSessionDialog(
            onDismiss = { showLogSessionDialog = false },
            onConfirm = { mins, cat, notes ->
                viewModel.logWorkSession(mins, cat, notes)
                showLogSessionDialog = false
            }
        )
    }
}

@Composable
private fun NovaTaskQuickRow(
    task: TaskEntity,
    isOverdue: Boolean,
    onToggleDone: () -> Unit
) {
    val nova = LocalNovaColors.current
    NovaInsetRow(onClick = onToggleDone) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically
        ) {
            IconButton(
                onClick = onToggleDone,
                modifier = Modifier.size(36.dp)
            ) {
                Icon(
                    imageVector = if (task.status == TaskStatus.TERMINEE) Icons.Filled.CheckCircle else Icons.Outlined.Circle,
                    contentDescription = "Cocher tâche",
                    tint = if (task.status == TaskStatus.TERMINEE) nova.success else MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.size(20.dp)
                )
            }
            Spacer(Modifier.width(8.dp))
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = task.title,
                    style = MaterialTheme.typography.titleSmall,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                val dueStr = task.dueDateMillis?.let { DateUtils.formatDateTime(it) } ?: "Sans échéance"
                Text(
                    text = "$dueStr · ${task.category.label}",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }
            Spacer(Modifier.width(8.dp))
            if (isOverdue) {
                NovaStatusChip(
                    label = "En retard",
                    tint = nova.danger,
                    bgColor = nova.dangerBg
                )
            } else {
                NovaStatusChip(
                    label = if (task.priority == TaskPriority.NORMALE) "Standard" else task.priority.label,
                    tint = MaterialTheme.colorScheme.onSurfaceVariant,
                    bgColor = nova.elevatedSurface
                )
            }
        }
    }
}

@Composable
private fun NewGoalDialog(
    onDismiss: () -> Unit,
    onConfirm: (String, String, Boolean) -> Unit
) {
    var title by remember { mutableStateOf("") }
    var desc by remember { mutableStateOf("") }
    var weekly by remember { mutableStateOf(true) }

    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = LocalNovaColors.current.cardSurface,
        title = { Text("Nouvel objectif") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                OutlinedTextField(
                    value = title,
                    onValueChange = { title = it },
                    label = { Text("Titre de l'objectif") },
                    singleLine = true,
                    colors = novaInputColors(),
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = desc,
                    onValueChange = { desc = it },
                    label = { Text("Critère de réussite") },
                    colors = novaInputColors(),
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                )
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Checkbox(checked = weekly, onCheckedChange = { weekly = it })
                    Text("Objectif prioritaire de la semaine", style = MaterialTheme.typography.bodySmall)
                }
            }
        },
        confirmButton = {
            TextButton(
                onClick = { if (title.isNotBlank()) onConfirm(title.trim(), desc.trim(), weekly) },
                enabled = title.isNotBlank()
            ) { Text("Créer") }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Annuler") } }
    )
}

@Composable
private fun LogSessionDialog(
    onDismiss: () -> Unit,
    onConfirm: (Int, WorkCategory, String) -> Unit
) {
    var minutesText by remember { mutableStateOf("60") }
    var selectedCategory by remember { mutableStateOf(WorkCategory.APPRENTISSAGE) }
    var notes by remember { mutableStateOf("") }

    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = LocalNovaColors.current.cardSurface,
        title = {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Outlined.Timer, contentDescription = null)
                Spacer(Modifier.width(8.dp))
                Text("Enregistrer une session")
            }
        },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                OutlinedTextField(
                    value = minutesText,
                    onValueChange = { minutesText = it.filter { ch -> ch.isDigit() } },
                    label = { Text("Durée (minutes)") },
                    singleLine = true,
                    colors = novaInputColors(),
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                )
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    listOf(WorkCategory.EPITECH, WorkCategory.APPRENTISSAGE, WorkCategory.PROJETS).forEach { cat ->
                        Surface(
                            onClick = { selectedCategory = cat },
                            shape = CircleShape,
                            color = if (selectedCategory == cat) {
                                MaterialTheme.colorScheme.primary
                            } else {
                                LocalNovaColors.current.insetSurface
                            }
                        ) {
                            Text(
                                text = cat.label.substringBefore(" "),
                                style = MaterialTheme.typography.labelSmall,
                                color = if (selectedCategory == cat) {
                                    MaterialTheme.colorScheme.onPrimary
                                } else {
                                    MaterialTheme.colorScheme.onSurfaceVariant
                                },
                                modifier = Modifier.padding(horizontal = 12.dp, vertical = 7.dp)
                            )
                        }
                    }
                }
                OutlinedTextField(
                    value = notes,
                    onValueChange = { notes = it },
                    label = { Text("Ce que vous avez accompli") },
                    colors = novaInputColors(),
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                )
            }
        },
        confirmButton = {
            val mins = minutesText.toIntOrNull() ?: 0
            TextButton(
                onClick = { if (mins > 0) onConfirm(mins, selectedCategory, notes) },
                enabled = mins > 0
            ) { Text("Valider") }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Annuler") } }
    )
}
