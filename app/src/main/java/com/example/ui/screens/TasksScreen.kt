package com.example.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.horizontalScroll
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
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.FactCheck
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.outlined.Circle
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Checkbox
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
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
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.data.model.SubTaskEntity
import com.example.data.model.TaskEntity
import com.example.data.model.TaskPriority
import com.example.data.model.TaskStatus
import com.example.data.model.WorkCategory
import com.example.ui.components.NovaCard
import com.example.ui.components.NovaCategoryBadge
import com.example.ui.components.NovaCompactPill
import com.example.ui.components.NovaEmptyState
import com.example.ui.components.NovaFilterPill
import com.example.ui.components.NovaInsetRow
import com.example.ui.components.NovaPillButton
import com.example.ui.components.NovaPriorityBadge
import com.example.ui.components.NovaStatusChip
import com.example.ui.components.novaInputColors
import com.example.ui.components.taskStatusColor
import com.example.ui.theme.LocalNovaColors
import com.example.ui.theme.tabularNumbers
import com.example.ui.viewmodel.RoadmapUiState
import com.example.ui.viewmodel.RoadmapViewModel
import com.example.util.DateUtils

private enum class TaskTabFilter(val label: String) {
    A_FAIRE("À faire"),
    EN_RETARD("En retard"),
    TERMINEES("Terminées")
}

private enum class TaskViewMode(val label: String) {
    LISTE("Liste"),
    KANBAN("Kanban")
}

private enum class TaskSortMode(val label: String) {
    PRIORITE("Priorité"),
    ECHEANCE("Échéance"),
    RECENT("Récent")
}

@Composable
fun TasksScreen(
    state: RoadmapUiState,
    viewModel: RoadmapViewModel,
    isWideLayout: Boolean = false
) {
    val nova = LocalNovaColors.current
    val now = System.currentTimeMillis()
    val startToday = DateUtils.startOfDay(now)

    var tabFilter by remember { mutableStateOf(TaskTabFilter.A_FAIRE) }
    var viewMode by remember { mutableStateOf(TaskViewMode.LISTE) }
    var searchQuery by remember { mutableStateOf("") }
    var categoryFilter by remember { mutableStateOf<WorkCategory?>(null) }
    var sortMode by remember { mutableStateOf(TaskSortMode.PRIORITE) }
    var selectedTaskForDetail by remember { mutableStateOf<TaskEntity?>(null) }

    // Inline NOVA creation form state
    var newTitle by remember { mutableStateOf("") }
    var newDaysOffset by remember { mutableStateOf("0") }
    var newEstMinutes by remember { mutableStateOf("45") }
    var newCategory by remember { mutableStateOf(WorkCategory.APPRENTISSAGE) }
    var newPriority by remember { mutableStateOf(TaskPriority.NORMALE) }
    var newMovable by remember { mutableStateOf(true) }
    var showMobileCreateDialog by remember { mutableStateOf(false) }

    val activeCount = remember(state.tasks) { state.tasks.count { it.status != TaskStatus.TERMINEE } }
    val overdueCount = remember(state.tasks, startToday) {
        state.tasks.count { it.status != TaskStatus.TERMINEE && it.dueDateMillis != null && it.dueDateMillis < startToday }
    }
    val completedCount = remember(state.tasks) { state.tasks.count { it.status == TaskStatus.TERMINEE } }
    val completionPct = remember(state.tasks, completedCount) {
        if (state.tasks.isEmpty()) 0 else ((completedCount * 100f) / state.tasks.size).toInt()
    }

    val filteredTasks = remember(state.tasks, tabFilter, viewMode, searchQuery, categoryFilter, sortMode, startToday) {
        state.tasks
            .filter { t ->
                val matchesTab = if (viewMode == TaskViewMode.KANBAN) {
                    true
                } else {
                    when (tabFilter) {
                        TaskTabFilter.A_FAIRE -> t.status != TaskStatus.TERMINEE
                        TaskTabFilter.EN_RETARD -> t.status != TaskStatus.TERMINEE && t.dueDateMillis != null && t.dueDateMillis < startToday
                        TaskTabFilter.TERMINEES -> t.status == TaskStatus.TERMINEE
                    }
                }
                val matchesCat = categoryFilter == null || t.category == categoryFilter
                val matchesSearch = searchQuery.isBlank() ||
                    t.title.contains(searchQuery, ignoreCase = true) ||
                    t.description.contains(searchQuery, ignoreCase = true)
                matchesTab && matchesCat && matchesSearch
            }
            .let { list ->
                when (sortMode) {
                    TaskSortMode.PRIORITE -> list.sortedByDescending { it.priority.weight }
                    TaskSortMode.ECHEANCE -> list.sortedBy { it.dueDateMillis ?: Long.MAX_VALUE }
                    TaskSortMode.RECENT -> list.sortedByDescending { it.createdAtMillis }
                }
            }
    }

    val creationFormCard: @Composable () -> Unit = {
        NovaCard {
            Text("Nouvelle tâche", style = MaterialTheme.typography.titleLarge)
            Text(
                text = "Planifier une action",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
            Spacer(Modifier.height(14.dp))

            Text("Intitulé", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
            Spacer(Modifier.height(6.dp))
            OutlinedTextField(
                value = newTitle,
                onValueChange = { newTitle = it },
                placeholder = { Text("Ex. Implémenter table de hachage") },
                singleLine = true,
                shape = CircleShape,
                colors = novaInputColors(),
                modifier = Modifier.fillMaxWidth()
            )
            Spacer(Modifier.height(10.dp))

            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Column(modifier = Modifier.weight(1f)) {
                    Text("Échéance (jours)", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Spacer(Modifier.height(6.dp))
                    OutlinedTextField(
                        value = newDaysOffset,
                        onValueChange = { newDaysOffset = it.filter { c -> c.isDigit() } },
                        singleLine = true,
                        shape = CircleShape,
                        colors = novaInputColors(),
                        modifier = Modifier.fillMaxWidth()
                    )
                }
                Column(modifier = Modifier.weight(1f)) {
                    Text("Durée (min)", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Spacer(Modifier.height(6.dp))
                    OutlinedTextField(
                        value = newEstMinutes,
                        onValueChange = { newEstMinutes = it.filter { c -> c.isDigit() } },
                        singleLine = true,
                        shape = CircleShape,
                        colors = novaInputColors(),
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            }
            Spacer(Modifier.height(10.dp))

            Text("Catégorie", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
            Spacer(Modifier.height(6.dp))
            Row(
                modifier = Modifier.horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                WorkCategory.entries.forEach { cat ->
                    val selected = newCategory == cat
                    Surface(
                        onClick = {
                            newCategory = cat
                            newMovable = !cat.isEpitechWork
                        },
                        shape = CircleShape,
                        color = if (selected) MaterialTheme.colorScheme.primary else nova.insetSurface,
                        border = BorderStroke(1.dp, nova.cardBorder)
                    ) {
                        Text(
                            text = cat.label.substringBefore(" "),
                            style = MaterialTheme.typography.labelSmall,
                            color = if (selected) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 7.dp)
                        )
                    }
                }
            }
            Spacer(Modifier.height(10.dp))

            Text("Priorité", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
            Spacer(Modifier.height(6.dp))
            Row(
                modifier = Modifier.horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                TaskPriority.entries.forEach { prio ->
                    val selected = newPriority == prio
                    Surface(
                        onClick = { newPriority = prio },
                        shape = CircleShape,
                        color = if (selected) MaterialTheme.colorScheme.primary else nova.insetSurface,
                        border = BorderStroke(1.dp, nova.cardBorder)
                    ) {
                        Text(
                            text = prio.label,
                            style = MaterialTheme.typography.labelSmall,
                            color = if (selected) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 7.dp)
                        )
                    }
                }
            }
            Spacer(Modifier.height(10.dp))

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = "Tâche personnelle déplaçable",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Switch(checked = newMovable, onCheckedChange = { newMovable = it })
            }
            Spacer(Modifier.height(12.dp))

            NovaPillButton(
                text = "+ Ajouter la tâche",
                enabled = newTitle.isNotBlank(),
                onClick = {
                    val offset = newDaysOffset.toIntOrNull() ?: 0
                    val est = (newEstMinutes.toIntOrNull() ?: 45).coerceIn(5, 600)
                    viewModel.saveTask(
                        TaskEntity(
                            title = newTitle.trim(),
                            category = newCategory,
                            priority = newPriority,
                            startDateMillis = now,
                            dueDateMillis = DateUtils.endOfDay(DateUtils.addDays(now, offset)),
                            estimatedMinutes = est,
                            isMovable = newMovable && newPriority != TaskPriority.URGENTE
                        )
                    )
                    newTitle = ""
                },
                modifier = Modifier
                    .fillMaxWidth()
                    .testTag("tasks_add_btn")
            )
        }
    }

    val taskBoardCard: @Composable () -> Unit = {
        NovaCard {
            // Segmented Tabs Bar matching NOVA Screenshot 2
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Surface(
                    shape = CircleShape,
                    color = nova.insetSurface,
                    border = BorderStroke(1.dp, nova.cardBorder)
                ) {
                    Row(modifier = Modifier.padding(3.dp), horizontalArrangement = Arrangement.spacedBy(2.dp)) {
                        listOf(
                            TaskTabFilter.A_FAIRE to "À faire ($activeCount)",
                            TaskTabFilter.EN_RETARD to "En retard ($overdueCount)",
                            TaskTabFilter.TERMINEES to "Terminées ($completedCount)"
                        ).forEach { (tab, label) ->
                            val selected = tabFilter == tab && viewMode == TaskViewMode.LISTE
                            Surface(
                                onClick = {
                                    viewMode = TaskViewMode.LISTE
                                    tabFilter = tab
                                },
                                shape = CircleShape,
                                color = if (selected) MaterialTheme.colorScheme.primary else nova.insetSurface
                            ) {
                                Text(
                                    text = label,
                                    style = MaterialTheme.typography.labelSmall,
                                    color = if (selected) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurfaceVariant,
                                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 7.dp),
                                    maxLines = 1
                                )
                            }
                        }
                    }
                }

                NovaCompactPill(
                    text = if (viewMode == TaskViewMode.LISTE) "Kanban" else "Liste",
                    onClick = {
                        viewMode = if (viewMode == TaskViewMode.LISTE) TaskViewMode.KANBAN else TaskViewMode.LISTE
                    }
                )
            }

            Spacer(Modifier.height(12.dp))

            // Search + Category / Sort pills
            OutlinedTextField(
                value = searchQuery,
                onValueChange = { searchQuery = it },
                placeholder = { Text("Rechercher une tâche…") },
                leadingIcon = { Icon(Icons.Filled.Search, contentDescription = null, modifier = Modifier.size(18.dp)) },
                singleLine = true,
                shape = CircleShape,
                colors = novaInputColors(),
                modifier = Modifier.fillMaxWidth()
            )
            Spacer(Modifier.height(8.dp))

            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                NovaFilterPill(
                    label = "Toutes",
                    selected = categoryFilter == null,
                    onClick = { categoryFilter = null }
                )
                WorkCategory.entries.forEach { cat ->
                    NovaFilterPill(
                        label = cat.label.substringBefore(" "),
                        selected = categoryFilter == cat,
                        onClick = { categoryFilter = if (categoryFilter == cat) null else cat }
                    )
                }
                TaskSortMode.entries.forEach { sort ->
                    NovaFilterPill(
                        label = "Tri: ${sort.label}",
                        selected = sortMode == sort,
                        onClick = { sortMode = sort }
                    )
                }
            }

            Spacer(Modifier.height(12.dp))

            if (filteredTasks.isEmpty()) {
                NovaEmptyState(
                    icon = Icons.AutoMirrored.Filled.FactCheck,
                    title = "Aucune tâche dans cette vue",
                    description = "Ajoutez une tâche avec catégorie, priorité et durée estimée."
                )
            } else if (viewMode == TaskViewMode.LISTE) {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    filteredTasks.forEach { task ->
                        val subs = state.subTasks.filter { it.taskId == task.id }
                        val isOverdue = task.status != TaskStatus.TERMINEE &&
                            task.dueDateMillis != null &&
                            task.dueDateMillis < startToday
                        NovaInsetRow(onClick = { selectedTaskForDetail = task }) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                IconButton(
                                    onClick = {
                                        val next = if (task.status == TaskStatus.TERMINEE) TaskStatus.A_FAIRE else TaskStatus.TERMINEE
                                        viewModel.updateTaskStatus(task, next)
                                    },
                                    modifier = Modifier.size(36.dp)
                                ) {
                                    Icon(
                                        imageVector = if (task.status == TaskStatus.TERMINEE) Icons.Filled.CheckCircle else Icons.Outlined.Circle,
                                        contentDescription = "Statut tâche",
                                        tint = if (task.status == TaskStatus.TERMINEE) nova.success else MaterialTheme.colorScheme.onSurfaceVariant,
                                        modifier = Modifier.size(20.dp)
                                    )
                                }
                                Spacer(Modifier.width(8.dp))
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(
                                        text = task.title,
                                        style = MaterialTheme.typography.titleSmall.copy(
                                            textDecoration = if (task.status == TaskStatus.TERMINEE) TextDecoration.LineThrough else TextDecoration.None
                                        ),
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                    val dueLabel = task.dueDateMillis?.let { DateUtils.formatDateTime(it) } ?: "Sans échéance"
                                    val subInfo = if (subs.isNotEmpty()) " · ${subs.count { it.isCompleted }}/${subs.size} sous-tâches" else ""
                                    Text(
                                        text = "$dueLabel · ${task.category.label}$subInfo",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                }
                                Spacer(Modifier.width(8.dp))
                                if (isOverdue) {
                                    NovaStatusChip("En retard", nova.danger, nova.dangerBg)
                                } else {
                                    NovaPriorityBadge(task.priority)
                                }
                                IconButton(
                                    onClick = { selectedTaskForDetail = task },
                                    modifier = Modifier.size(36.dp)
                                ) {
                                    Icon(Icons.Filled.Edit, contentDescription = "Détails", modifier = Modifier.size(16.dp))
                                }
                                IconButton(
                                    onClick = { viewModel.deleteTask(task.id) },
                                    modifier = Modifier.size(36.dp)
                                ) {
                                    Icon(Icons.Filled.DeleteOutline, contentDescription = "Supprimer", modifier = Modifier.size(17.dp))
                                }
                            }
                        }
                    }
                }
            } else {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    TaskStatus.entries.forEach { statusCol ->
                        val colTasks = filteredTasks.filter { it.status == statusCol }
                        Surface(
                            shape = RoundedCornerShape(16.dp),
                            color = nova.insetSurface,
                            border = BorderStroke(1.dp, nova.cardBorder),
                            modifier = Modifier.width(250.dp)
                        ) {
                            Column(modifier = Modifier.padding(12.dp)) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    NovaStatusChip(statusCol.label, taskStatusColor(statusCol))
                                    Text(
                                        text = "${colTasks.size}",
                                        style = MaterialTheme.typography.labelMedium.tabularNumbers()
                                    )
                                }
                                Spacer(Modifier.height(10.dp))
                                if (colTasks.isEmpty()) {
                                    Text("Aucune", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                } else {
                                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                        colTasks.forEach { task ->
                                            NovaCard(
                                                onClick = { selectedTaskForDetail = task },
                                                contentPadding = PaddingValues(12.dp)
                                            ) {
                                                Text(task.title, style = MaterialTheme.typography.titleSmall)
                                                Spacer(Modifier.height(6.dp))
                                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                                    NovaCategoryBadge(task.category)
                                                    NovaPriorityBadge(task.priority)
                                                }
                                                Spacer(Modifier.height(6.dp))
                                                val next = when (statusCol) {
                                                    TaskStatus.A_FAIRE -> TaskStatus.EN_COURS
                                                    TaskStatus.EN_COURS -> TaskStatus.EN_REVISION
                                                    TaskStatus.EN_REVISION -> TaskStatus.TERMINEE
                                                    TaskStatus.TERMINEE -> TaskStatus.A_FAIRE
                                                }
                                                TextButton(
                                                    onClick = { viewModel.updateTaskStatus(task, next) },
                                                    contentPadding = PaddingValues(0.dp)
                                                ) {
                                                    Text("-> ${next.label}", style = MaterialTheme.typography.labelSmall)
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(horizontal = 20.dp, vertical = 14.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        // NOVA Page Header
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text("Mes tâches", style = MaterialTheme.typography.displaySmall)
                    Text(
                        text = "Catégories, priorités et suivi des échéances Epitech & personnelles.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
                Spacer(Modifier.width(8.dp))
                if (isWideLayout) {
                    Surface(
                        shape = CircleShape,
                        color = nova.cardSurface,
                        border = BorderStroke(1.dp, nova.cardBorder)
                    ) {
                        Text(
                            text = "Progression : $completionPct %  ·  En retard : $overdueCount",
                            style = MaterialTheme.typography.labelSmall.tabularNumbers(),
                            modifier = Modifier.padding(horizontal = 14.dp, vertical = 8.dp)
                        )
                    }
                } else {
                    NovaCompactPill(
                        text = "+ Tâche",
                        inverted = true,
                        onClick = { showMobileCreateDialog = true }
                    )
                }
            }
        }

        item {
            if (isWideLayout) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(16.dp),
                    verticalAlignment = Alignment.Top
                ) {
                    Column(modifier = Modifier.weight(0.36f)) { creationFormCard() }
                    Column(modifier = Modifier.weight(0.64f)) { taskBoardCard() }
                }
            } else {
                taskBoardCard()
            }
        }

        item { Spacer(Modifier.height(16.dp)) }
    }

    if (showMobileCreateDialog) {
        AlertDialog(
            onDismissRequest = { showMobileCreateDialog = false },
            containerColor = nova.cardSurface,
            title = { Text("Nouvelle tâche") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = newTitle,
                        onValueChange = { newTitle = it },
                        label = { Text("Intitulé") },
                        singleLine = true,
                        colors = novaInputColors(),
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier.fillMaxWidth()
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(
                            value = newDaysOffset,
                            onValueChange = { newDaysOffset = it.filter { c -> c.isDigit() } },
                            label = { Text("Dans N jours") },
                            singleLine = true,
                            colors = novaInputColors(),
                            shape = RoundedCornerShape(14.dp),
                            modifier = Modifier.weight(1f)
                        )
                        OutlinedTextField(
                            value = newEstMinutes,
                            onValueChange = { newEstMinutes = it.filter { c -> c.isDigit() } },
                            label = { Text("Durée (min)") },
                            singleLine = true,
                            colors = novaInputColors(),
                            shape = RoundedCornerShape(14.dp),
                            modifier = Modifier.weight(1f)
                        )
                    }
                    Row(modifier = Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        WorkCategory.entries.forEach { cat ->
                            NovaFilterPill(label = cat.label.substringBefore(" "), selected = newCategory == cat, onClick = { newCategory = cat })
                        }
                    }
                    Row(modifier = Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        TaskPriority.entries.forEach { prio ->
                            NovaFilterPill(label = prio.label, selected = newPriority == prio, onClick = { newPriority = prio })
                        }
                    }
                }
            },
            confirmButton = {
                TextButton(
                    onClick = {
                        val offset = newDaysOffset.toIntOrNull() ?: 0
                        val est = (newEstMinutes.toIntOrNull() ?: 45).coerceIn(5, 600)
                        viewModel.saveTask(
                            TaskEntity(
                                title = newTitle.trim(),
                                category = newCategory,
                                priority = newPriority,
                                startDateMillis = now,
                                dueDateMillis = DateUtils.endOfDay(DateUtils.addDays(now, offset)),
                                estimatedMinutes = est,
                                isMovable = !newCategory.isEpitechWork && newPriority != TaskPriority.URGENTE
                            )
                        )
                        newTitle = ""
                        showMobileCreateDialog = false
                    },
                    enabled = newTitle.isNotBlank()
                ) { Text("Ajouter") }
            },
            dismissButton = { TextButton(onClick = { showMobileCreateDialog = false }) { Text("Annuler") } }
        )
    }

    selectedTaskForDetail?.let { currentTask ->
        val latest = state.tasks.find { it.id == currentTask.id } ?: currentTask
        val subs = state.subTasks.filter { it.taskId == latest.id }
        TaskDetailDialog(
            task = latest,
            subTasks = subs,
            onDismiss = { selectedTaskForDetail = null },
            onUpdateStatus = { viewModel.updateTaskStatus(latest, it) },
            onToggleSubTask = { viewModel.toggleSubTask(it) },
            onAddSubTask = { viewModel.addSubTask(latest.id, it) },
            onUpdateActualMinutes = { mins -> viewModel.saveTask(latest.copy(actualMinutes = mins)) }
        )
    }
}

@Composable
private fun TaskDetailDialog(
    task: TaskEntity,
    subTasks: List<SubTaskEntity>,
    onDismiss: () -> Unit,
    onUpdateStatus: (TaskStatus) -> Unit,
    onToggleSubTask: (SubTaskEntity) -> Unit,
    onAddSubTask: (String) -> Unit,
    onUpdateActualMinutes: (Int) -> Unit
) {
    var newSubTitle by remember { mutableStateOf("") }
    var actualMinText by remember(task.id) { mutableStateOf(task.actualMinutes.toString()) }

    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = LocalNovaColors.current.cardSurface,
        title = { Text(task.title) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                if (task.description.isNotBlank()) {
                    Text(task.description, style = MaterialTheme.typography.bodySmall)
                }
                Row(
                    modifier = Modifier.horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    TaskStatus.entries.forEach { st ->
                        NovaFilterPill(
                            label = st.label,
                            selected = task.status == st,
                            onClick = { onUpdateStatus(st) }
                        )
                    }
                }
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = actualMinText,
                        onValueChange = { actualMinText = it.filter { c -> c.isDigit() } },
                        label = { Text("Durée réelle (min)") },
                        singleLine = true,
                        colors = novaInputColors(),
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier.weight(1f)
                    )
                    TextButton(onClick = { actualMinText.toIntOrNull()?.let { onUpdateActualMinutes(it) } }) {
                        Text("OK")
                    }
                }
                Text("Sous-tâches", style = MaterialTheme.typography.titleSmall)
                subTasks.forEach { sub ->
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Checkbox(checked = sub.isCompleted, onCheckedChange = { onToggleSubTask(sub) })
                        Text(sub.title, style = MaterialTheme.typography.bodySmall)
                    }
                }
                Row(verticalAlignment = Alignment.CenterVertically) {
                    OutlinedTextField(
                        value = newSubTitle,
                        onValueChange = { newSubTitle = it },
                        placeholder = { Text("Ajouter une sous-tâche") },
                        singleLine = true,
                        colors = novaInputColors(),
                        shape = CircleShape,
                        modifier = Modifier.weight(1f)
                    )
                    IconButton(onClick = {
                        if (newSubTitle.isNotBlank()) {
                            onAddSubTask(newSubTitle)
                            newSubTitle = ""
                        }
                    }) {
                        Icon(Icons.Filled.Add, contentDescription = "Ajouter sous-tâche")
                    }
                }
            }
        },
        confirmButton = { TextButton(onClick = onDismiss) { Text("Fermer") } }
    )
}
