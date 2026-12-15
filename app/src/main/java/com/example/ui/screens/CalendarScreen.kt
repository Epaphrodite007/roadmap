package com.example.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowLeft
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowRight
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.CalendarMonth
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.NotificationsActive
import androidx.compose.material.icons.outlined.Circle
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
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.data.model.CalendarEventEntity
import com.example.data.model.CalendarViewMode
import com.example.data.model.TaskEntity
import com.example.data.model.TaskStatus
import com.example.data.model.WorkCategory
import com.example.ui.components.NovaCard
import com.example.ui.components.NovaCategoryBadge
import com.example.ui.components.NovaCompactPill
import com.example.ui.components.NovaEmptyState
import com.example.ui.components.NovaFilterPill
import com.example.ui.components.NovaInsetRow
import com.example.ui.components.NovaPillButton
import com.example.ui.components.categoryColor
import com.example.ui.components.novaInputColors
import com.example.ui.theme.LocalNovaColors
import com.example.ui.theme.tabularNumbers
import com.example.ui.viewmodel.RoadmapUiState
import com.example.ui.viewmodel.RoadmapViewModel
import com.example.util.DateUtils
import java.util.Calendar

@Composable
fun CalendarScreen(
    state: RoadmapUiState,
    viewModel: RoadmapViewModel,
    isWideLayout: Boolean = false
) {
    val nova = LocalNovaColors.current
    var viewMode by remember(state.settings.defaultCalendarView) {
        mutableStateOf(state.settings.defaultCalendarView)
    }
    var selectedDateMillis by remember { mutableLongStateOf(DateUtils.startOfDay()) }
    var selectedCategoryFilter by remember { mutableStateOf<WorkCategory?>(null) }
    var showCompleted by remember { mutableStateOf(true) }
    var showCreateEventDialog by remember { mutableStateOf(false) }

    val filteredEvents = remember(state.events, selectedCategoryFilter, showCompleted) {
        state.events.filter { ev ->
            (selectedCategoryFilter == null || ev.category == selectedCategoryFilter) &&
                (showCompleted || !ev.isCompleted)
        }
    }

    val filteredDatedTasks = remember(state.tasks, selectedCategoryFilter, showCompleted) {
        state.tasks.filter { t ->
            t.dueDateMillis != null &&
                (selectedCategoryFilter == null || t.category == selectedCategoryFilter) &&
                (showCompleted || t.status != TaskStatus.TERMINEE)
        }
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(horizontal = 20.dp, vertical = 14.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text("Mon planning", style = MaterialTheme.typography.displaySmall)
                    Text(
                        text = "${DateUtils.formatMonthYear(selectedDateMillis)} · Matin Epitech (${state.settings.epitechMorningSlot}) · Soir Perso (${state.settings.personalEveningSlot})",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
                Spacer(Modifier.width(8.dp))
                NovaPillButton(
                    text = "Événement",
                    icon = Icons.Filled.Add,
                    onClick = { showCreateEventDialog = true },
                    modifier = Modifier.testTag("calendar_add_event_btn")
                )
            }
        }

        // Segmented view mode + date navigation
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Surface(
                    shape = CircleShape,
                    color = nova.cardSurface,
                    border = BorderStroke(1.dp, nova.cardBorder)
                ) {
                    Row(modifier = Modifier.padding(3.dp), horizontalArrangement = Arrangement.spacedBy(2.dp)) {
                        CalendarViewMode.entries.forEach { mode ->
                            val selected = viewMode == mode
                            Surface(
                                onClick = { viewMode = mode },
                                shape = CircleShape,
                                color = if (selected) MaterialTheme.colorScheme.primary else nova.cardSurface
                            ) {
                                Text(
                                    text = mode.label,
                                    style = MaterialTheme.typography.labelSmall,
                                    color = if (selected) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurfaceVariant,
                                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 7.dp)
                                )
                            }
                        }
                    }
                }

                Row(verticalAlignment = Alignment.CenterVertically) {
                    IconButton(onClick = {
                        val step = when (viewMode) {
                            CalendarViewMode.JOUR -> -1
                            CalendarViewMode.SEMAINE -> -7
                            CalendarViewMode.MOIS -> -30
                        }
                        selectedDateMillis = DateUtils.addDays(selectedDateMillis, step)
                    }) {
                        Icon(Icons.AutoMirrored.Filled.KeyboardArrowLeft, contentDescription = "Précédent")
                    }
                    NovaCompactPill(
                        text = "Aujourd'hui",
                        onClick = { selectedDateMillis = DateUtils.startOfDay() }
                    )
                    IconButton(onClick = {
                        val step = when (viewMode) {
                            CalendarViewMode.JOUR -> 1
                            CalendarViewMode.SEMAINE -> 7
                            CalendarViewMode.MOIS -> 30
                        }
                        selectedDateMillis = DateUtils.addDays(selectedDateMillis, step)
                    }) {
                        Icon(Icons.AutoMirrored.Filled.KeyboardArrowRight, contentDescription = "Suivant")
                    }
                }
            }
        }

        item {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                NovaFilterPill(
                    label = "Toutes",
                    selected = selectedCategoryFilter == null,
                    onClick = { selectedCategoryFilter = null }
                )
                WorkCategory.entries.forEach { cat ->
                    NovaFilterPill(
                        label = cat.label.substringBefore(" "),
                        selected = selectedCategoryFilter == cat,
                        onClick = { selectedCategoryFilter = if (selectedCategoryFilter == cat) null else cat }
                    )
                }
                NovaFilterPill(
                    label = "Terminées",
                    selected = showCompleted,
                    onClick = { showCompleted = !showCompleted }
                )
            }
        }

        item {
            when (viewMode) {
                CalendarViewMode.JOUR -> {
                    NovaCard {
                        Text(
                            text = DateUtils.formatDayMonth(selectedDateMillis),
                            style = MaterialTheme.typography.titleLarge
                        )
                        Spacer(Modifier.height(4.dp))
                        Text(
                            text = "Matinées Epitech (${state.settings.epitechMorningSlot}) · Créneaux perso (${state.settings.personalEveningSlot})",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
                CalendarViewMode.SEMAINE -> {
                    val weekStart = DateUtils.startOfWeek(selectedDateMillis)
                    NovaCard(contentPadding = PaddingValues(12.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            for (i in 0 until 7) {
                                val dayMillis = DateUtils.addDays(weekStart, i)
                                val isSelected = DateUtils.isSameDay(dayMillis, selectedDateMillis)
                                val dayEventsCount = filteredEvents.count { DateUtils.isSameDay(it.startMillis, dayMillis) } +
                                    filteredDatedTasks.count { DateUtils.isSameDay(it.dueDateMillis!!, dayMillis) }
                                val cal = Calendar.getInstance().apply { timeInMillis = dayMillis }
                                val dayNum = cal.get(Calendar.DAY_OF_MONTH)
                                val dayShort = listOf("L", "M", "M", "J", "V", "S", "D")[i]

                                Surface(
                                    onClick = { selectedDateMillis = dayMillis },
                                    shape = RoundedCornerShape(14.dp),
                                    color = if (isSelected) MaterialTheme.colorScheme.primary else nova.insetSurface,
                                    modifier = Modifier
                                        .weight(1f)
                                        .padding(horizontal = 2.dp)
                                ) {
                                    Column(
                                        modifier = Modifier.padding(vertical = 10.dp),
                                        horizontalAlignment = Alignment.CenterHorizontally
                                    ) {
                                        Text(
                                            text = dayShort,
                                            style = MaterialTheme.typography.labelSmall,
                                            color = if (isSelected) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurfaceVariant
                                        )
                                        Spacer(Modifier.height(4.dp))
                                        Text(
                                            text = "$dayNum",
                                            style = MaterialTheme.typography.titleSmall.tabularNumbers(),
                                            color = if (isSelected) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurface
                                        )
                                        Spacer(Modifier.height(4.dp))
                                        Box(
                                            modifier = Modifier
                                                .size(5.dp)
                                                .clip(CircleShape)
                                                .background(
                                                    when {
                                                        dayEventsCount > 0 && isSelected -> MaterialTheme.colorScheme.onPrimary
                                                        dayEventsCount > 0 -> MaterialTheme.colorScheme.onSurface
                                                        else -> nova.insetSurface.copy(alpha = 0f)
                                                    }
                                                )
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
                CalendarViewMode.MOIS -> {
                    MonthGridCard(
                        anchorMillis = selectedDateMillis,
                        selectedDateMillis = selectedDateMillis,
                        events = filteredEvents,
                        tasks = filteredDatedTasks,
                        onSelectDay = { selectedDateMillis = it }
                    )
                }
            }
        }

        val dayEvents = filteredEvents.filter { DateUtils.isSameDay(it.startMillis, selectedDateMillis) }
        val dayTasks = filteredDatedTasks.filter { DateUtils.isSameDay(it.dueDateMillis!!, selectedDateMillis) }

        item {
            Text(
                text = "Programme du ${DateUtils.formatDayMonth(selectedDateMillis)} (${dayEvents.size + dayTasks.size})",
                style = MaterialTheme.typography.titleMedium
            )
        }

        if (dayEvents.isEmpty() && dayTasks.isEmpty()) {
            item {
                NovaEmptyState(
                    icon = Icons.Filled.CalendarMonth,
                    title = "Journée libre",
                    description = "Ajoutez un créneau Epitech, une session personnelle ou une échéance de candidature.",
                    actionLabel = "Planifier",
                    onAction = { showCreateEventDialog = true }
                )
            }
        } else {
            items(dayEvents, key = { "ev_${it.id}" }) { event ->
                CalendarEventCard(
                    event = event,
                    onToggleComplete = { viewModel.toggleEventCompleted(event) },
                    onShiftDays = { delta -> viewModel.shiftEventByDays(event, delta) },
                    onDelete = { viewModel.deleteEvent(event.id) }
                )
            }
            items(dayTasks, key = { "cal_task_${it.id}" }) { task ->
                CalendarTaskCard(
                    task = task,
                    onToggleComplete = {
                        viewModel.updateTaskStatus(
                            task,
                            if (task.status == TaskStatus.TERMINEE) TaskStatus.A_FAIRE else TaskStatus.TERMINEE
                        )
                    }
                )
            }
        }

        item { Spacer(Modifier.height(16.dp)) }
    }

    if (showCreateEventDialog) {
        CreateEventDialog(
            initialDayMillis = selectedDateMillis,
            onDismiss = { showCreateEventDialog = false },
            onSave = { title, desc, category, startHour, durationMin, isHardDeadline, reminderMin ->
                val cal = Calendar.getInstance().apply {
                    timeInMillis = selectedDateMillis
                    set(Calendar.HOUR_OF_DAY, startHour)
                    set(Calendar.MINUTE, 0)
                    set(Calendar.SECOND, 0)
                }
                val start = cal.timeInMillis
                val end = start + durationMin * 60_000L
                viewModel.saveEvent(
                    CalendarEventEntity(
                        title = title,
                        description = desc,
                        category = category,
                        startMillis = start,
                        endMillis = end,
                        isHardDeadline = isHardDeadline,
                        reminderMinutesBefore = reminderMin
                    )
                )
                showCreateEventDialog = false
            }
        )
    }
}

@Composable
private fun MonthGridCard(
    anchorMillis: Long,
    selectedDateMillis: Long,
    events: List<CalendarEventEntity>,
    tasks: List<TaskEntity>,
    onSelectDay: (Long) -> Unit
) {
    val nova = LocalNovaColors.current
    val cal = Calendar.getInstance().apply {
        timeInMillis = anchorMillis
        set(Calendar.DAY_OF_MONTH, 1)
    }
    val daysInMonth = cal.getActualMaximum(Calendar.DAY_OF_MONTH)
    val firstDayOfWeek = ((cal.get(Calendar.DAY_OF_WEEK) + 5) % 7)
    val totalCells = firstDayOfWeek + daysInMonth
    val rows = (totalCells + 6) / 7

    NovaCard(contentPadding = PaddingValues(12.dp)) {
        Row(modifier = Modifier.fillMaxWidth()) {
            listOf("Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim").forEach { d ->
                Text(
                    text = d,
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    textAlign = TextAlign.Center,
                    modifier = Modifier.weight(1f)
                )
            }
        }
        Spacer(Modifier.height(6.dp))
        for (r in 0 until rows) {
            Row(modifier = Modifier.fillMaxWidth()) {
                for (c in 0 until 7) {
                    val idx = r * 7 + c
                    val dayNum = idx - firstDayOfWeek + 1
                    if (dayNum in 1..daysInMonth) {
                        val dayCal = Calendar.getInstance().apply {
                            timeInMillis = anchorMillis
                            set(Calendar.DAY_OF_MONTH, dayNum)
                        }
                        val dayMillis = DateUtils.startOfDay(dayCal.timeInMillis)
                        val isSelected = DateUtils.isSameDay(dayMillis, selectedDateMillis)
                        val hasItems = events.any { DateUtils.isSameDay(it.startMillis, dayMillis) } ||
                            tasks.any { DateUtils.isSameDay(it.dueDateMillis!!, dayMillis) }

                        Box(
                            modifier = Modifier
                                .weight(1f)
                                .aspectRatio(1.15f)
                                .padding(2.dp)
                                .clip(RoundedCornerShape(10.dp))
                                .background(
                                    if (isSelected) MaterialTheme.colorScheme.primary else nova.insetSurface
                                )
                                .clickable { onSelectDay(dayMillis) },
                            contentAlignment = Alignment.Center
                        ) {
                            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                Text(
                                    text = "$dayNum",
                                    style = MaterialTheme.typography.labelMedium.tabularNumbers(),
                                    color = if (isSelected) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurface
                                )
                                if (hasItems) {
                                    Box(
                                        modifier = Modifier
                                            .size(5.dp)
                                            .clip(CircleShape)
                                            .background(
                                                if (isSelected) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurface
                                            )
                                    )
                                }
                            }
                        }
                    } else {
                        Spacer(Modifier.weight(1f))
                    }
                }
            }
        }
    }
}

@Composable
private fun CalendarEventCard(
    event: CalendarEventEntity,
    onToggleComplete: () -> Unit,
    onShiftDays: (Int) -> Unit,
    onDelete: () -> Unit
) {
    val nova = LocalNovaColors.current
    val catColor = categoryColor(event.category)
    NovaInsetRow {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically
        ) {
            IconButton(onClick = onToggleComplete, modifier = Modifier.size(38.dp)) {
                Icon(
                    imageVector = if (event.isCompleted) Icons.Filled.CheckCircle else Icons.Outlined.Circle,
                    contentDescription = "Terminer événement",
                    tint = if (event.isCompleted) nova.success else catColor,
                    modifier = Modifier.size(20.dp)
                )
            }
            Spacer(Modifier.width(8.dp))
            Column(modifier = Modifier.weight(1f)) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    Text(
                        text = "${DateUtils.formatTime(event.startMillis)} – ${DateUtils.formatTime(event.endMillis)}",
                        style = MaterialTheme.typography.labelSmall.tabularNumbers(),
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    if (event.isHardDeadline) {
                        Icon(
                            imageVector = Icons.Filled.Lock,
                            contentDescription = "Échéance ferme",
                            tint = nova.warning,
                            modifier = Modifier.size(13.dp)
                        )
                    }
                    if (event.reminderMinutesBefore > 0) {
                        Icon(
                            imageVector = Icons.Filled.NotificationsActive,
                            contentDescription = "Rappel",
                            tint = MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.size(13.dp)
                        )
                    }
                }
                Text(
                    text = event.title,
                    style = MaterialTheme.typography.titleSmall.copy(
                        textDecoration = if (event.isCompleted) TextDecoration.LineThrough else TextDecoration.None
                    ),
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis
                )
                if (event.description.isNotBlank()) {
                    Text(
                        text = event.description,
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
                Spacer(Modifier.height(6.dp))
                Row(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    NovaCategoryBadge(category = event.category)
                    if (!event.isHardDeadline) {
                        NovaCompactPill(text = "-1j", onClick = { onShiftDays(-1) })
                        NovaCompactPill(text = "+1j", onClick = { onShiftDays(1) })
                    }
                }
            }
            IconButton(onClick = onDelete, modifier = Modifier.size(38.dp)) {
                Icon(
                    imageVector = Icons.Filled.DeleteOutline,
                    contentDescription = "Supprimer événement",
                    tint = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.size(18.dp)
                )
            }
        }
    }
}

@Composable
private fun CalendarTaskCard(
    task: TaskEntity,
    onToggleComplete: () -> Unit
) {
    val nova = LocalNovaColors.current
    NovaInsetRow(onClick = onToggleComplete) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            IconButton(onClick = onToggleComplete, modifier = Modifier.size(38.dp)) {
                Icon(
                    imageVector = if (task.status == TaskStatus.TERMINEE) Icons.Filled.CheckCircle else Icons.Outlined.Circle,
                    contentDescription = "Basculer statut tâche",
                    tint = if (task.status == TaskStatus.TERMINEE) nova.success else MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.size(20.dp)
                )
            }
            Spacer(Modifier.width(8.dp))
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = "Échéance · ${task.title}",
                    style = MaterialTheme.typography.titleSmall
                )
                Spacer(Modifier.height(4.dp))
                NovaCategoryBadge(category = task.category)
            }
        }
    }
}

@Composable
private fun CreateEventDialog(
    initialDayMillis: Long,
    onDismiss: () -> Unit,
    onSave: (String, String, WorkCategory, Int, Int, Boolean, Int) -> Unit
) {
    var title by remember { mutableStateOf("") }
    var description by remember { mutableStateOf("") }
    var category by remember { mutableStateOf(WorkCategory.EPITECH) }
    var startHourText by remember { mutableStateOf("9") }
    var durationText by remember { mutableStateOf("90") }
    var isHardDeadline by remember { mutableStateOf(false) }

    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = LocalNovaColors.current.cardSurface,
        title = { Text("Planifier le ${DateUtils.formatDayMonth(initialDayMillis)}") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(
                    value = title,
                    onValueChange = { title = it },
                    label = { Text("Titre") },
                    singleLine = true,
                    colors = novaInputColors(),
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = description,
                    onValueChange = { description = it },
                    label = { Text("Notes / Salle / Lien") },
                    colors = novaInputColors(),
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                )
                Row(
                    modifier = Modifier.horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    WorkCategory.entries.forEach { cat ->
                        NovaFilterPill(
                            label = cat.label.substringBefore(" "),
                            selected = category == cat,
                            onClick = {
                                category = cat
                                startHourText = if (cat.isEpitechWork) "9" else "18"
                            }
                        )
                    }
                }
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = startHourText,
                        onValueChange = { startHourText = it.filter { c -> c.isDigit() } },
                        label = { Text("Heure (0-23)") },
                        singleLine = true,
                        colors = novaInputColors(),
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier.weight(1f)
                    )
                    OutlinedTextField(
                        value = durationText,
                        onValueChange = { durationText = it.filter { c -> c.isDigit() } },
                        label = { Text("Durée (min)") },
                        singleLine = true,
                        colors = novaInputColors(),
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier.weight(1f)
                    )
                }
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Checkbox(checked = isHardDeadline, onCheckedChange = { isHardDeadline = it })
                    Text("Échéance ferme (verrouillée contre le déplacement)", style = MaterialTheme.typography.bodySmall)
                }
            }
        },
        confirmButton = {
            TextButton(
                onClick = {
                    val hour = (startHourText.toIntOrNull() ?: 9).coerceIn(0, 23)
                    val dur = (durationText.toIntOrNull() ?: 60).coerceIn(15, 480)
                    onSave(title.trim(), description.trim(), category, hour, dur, isHardDeadline, 30)
                },
                enabled = title.isNotBlank()
            ) { Text("Ajouter") }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Annuler") } }
    )
}
