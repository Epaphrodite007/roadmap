package com.example.ui.screens

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.EditNote
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.data.model.TaskStatus
import com.example.ui.components.NovaCard
import com.example.ui.components.NovaInsetRow
import com.example.ui.components.NovaMetricTile
import com.example.ui.components.NovaPillButton
import com.example.ui.components.NovaProgressBar
import com.example.ui.components.NovaSectionHeader
import com.example.ui.components.NovaStatusChip
import com.example.ui.components.novaInputColors
import com.example.ui.theme.LocalNovaColors
import com.example.ui.theme.tabularNumbers
import com.example.ui.viewmodel.RoadmapUiState
import com.example.ui.viewmodel.RoadmapViewModel
import com.example.util.DateUtils
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

@Composable
fun AnalyticsScreen(
    state: RoadmapUiState,
    viewModel: RoadmapViewModel
) {
    val nova = LocalNovaColors.current
    val now = System.currentTimeMillis()
    var showReviewDialog by remember { mutableStateOf(false) }

    val completedTasks = remember(state.tasks) { state.tasks.count { it.status == TaskStatus.TERMINEE } }
    val overdueTasks = remember(state.tasks, now) {
        state.tasks.count {
            it.status != TaskStatus.TERMINEE && it.dueDateMillis != null && it.dueDateMillis < DateUtils.startOfDay(now)
        }
    }
    val projectAvg = remember(state.projects) {
        if (state.projects.isEmpty()) 0 else state.projects.map { it.progressPercent }.average().toInt()
    }

    val last7DaysData = remember(state.workSessions, now) {
        val dayFmt = SimpleDateFormat("EE", Locale.FRANCE)
        (6 downTo 0).map { daysAgo ->
            val dayMillis = DateUtils.startOfDay(DateUtils.addDays(now, -daysAgo))
            val mins = state.workSessions
                .filter { DateUtils.isSameDay(it.dateMillis, dayMillis) }
                .sumOf { it.durationMinutes }
            val label = dayFmt.format(Date(dayMillis)).take(2).uppercase()
            label to mins
        }
    }
    val weeklyMinutes = remember(last7DaysData) { last7DaysData.sumOf { it.second } }
    val activeDaysCount = remember(last7DaysData) { last7DaysData.count { it.second > 0 } }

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
                    Text("Analyses & Régularité", style = MaterialTheme.typography.displaySmall)
                    Text(
                        text = "Indicateurs basés exclusivement sur vos validations et sessions réelles.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
                NovaPillButton(
                    text = "Bilan hebdo",
                    icon = Icons.Filled.EditNote,
                    onClick = { showReviewDialog = true }
                )
            }
        }

        // NOVA KPI Strip (Card 1 inverted hero!)
        item {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    NovaMetricTile(
                        label = "Progression globale",
                        value = "${state.overallReadinessPercent} %",
                        supporting = "Cap juin 2027",
                        isHeroInverted = true,
                        modifier = Modifier.weight(1f)
                    )
                    NovaMetricTile(
                        label = "Temps cette semaine",
                        value = "${weeklyMinutes / 60}h${(weeklyMinutes % 60).toString().padStart(2, '0')}",
                        supporting = "Régularité : $activeDaysCount/7 j",
                        modifier = Modifier.weight(1f)
                    )
                }
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    NovaMetricTile(
                        label = "Tâches terminées",
                        value = "$completedTasks/${state.tasks.size}",
                        supporting = "$overdueTasks en retard",
                        accent = if (overdueTasks > 0) nova.danger else MaterialTheme.colorScheme.onSurface,
                        modifier = Modifier.weight(1f)
                    )
                    NovaMetricTile(
                        label = "Stage · Entretiens",
                        value = "${state.interviews.size}/${state.applications.size}",
                        supporting = "Projets moy. $projectAvg %",
                        modifier = Modifier.weight(1f)
                    )
                }
            }
        }

        // Minimal NOVA Monochrome Canvas Bar Chart
        item {
            NovaCard {
                Text("Temps consacré (7 derniers jours)", style = MaterialTheme.typography.titleLarge)
                Spacer(Modifier.height(4.dp))
                Text(
                    text = if (weeklyMinutes == 0) {
                        "Enregistrez des sessions de travail depuis Vue d'ensemble pour suivre votre régularité."
                    } else {
                        "Minutes cumulées par jour sur vos créneaux Epitech et personnels."
                    },
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Spacer(Modifier.height(14.dp))
                val barColor = MaterialTheme.colorScheme.primary
                val trackColor = nova.insetSurface
                val maxVal = (last7DaysData.maxOfOrNull { it.second } ?: 60).coerceAtLeast(60)

                Canvas(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(120.dp)
                ) {
                    val count = last7DaysData.size
                    val slotWidth = size.width / count
                    val barWidth = slotWidth * 0.44f
                    last7DaysData.forEachIndexed { index, (_, mins) ->
                        val left = index * slotWidth + (slotWidth - barWidth) / 2f
                        drawRoundRect(
                            color = trackColor,
                            topLeft = Offset(left, 0f),
                            size = Size(barWidth, size.height),
                            cornerRadius = CornerRadius(14f, 14f)
                        )
                        if (mins > 0) {
                            val ratio = mins.toFloat() / maxVal.toFloat()
                            val barHeight = (size.height * ratio).coerceAtLeast(10f)
                            drawRoundRect(
                                color = barColor,
                                topLeft = Offset(left, size.height - barHeight),
                                size = Size(barWidth, barHeight),
                                cornerRadius = CornerRadius(14f, 14f)
                            )
                        }
                    }
                }
                Spacer(Modifier.height(8.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    last7DaysData.forEach { (label, mins) ->
                        Column(
                            modifier = Modifier.weight(1f),
                            horizontalAlignment = Alignment.CenterHorizontally
                        ) {
                            Text(label, style = MaterialTheme.typography.labelSmall)
                            Text(
                                text = "${mins}m",
                                style = MaterialTheme.typography.labelSmall.tabularNumbers(),
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }
                }
            }
        }

        // Skill breakdown
        item {
            NovaCard {
                Text("Progression par compétence", style = MaterialTheme.typography.titleLarge)
                Text(
                    text = "Basée sur les exercices pratiques validés",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Spacer(Modifier.height(12.dp))
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    state.skills.forEach { skill ->
                        val pct = viewModel.repository.computeSkillProgressPercent(skill.id, state.modules)
                        NovaInsetRow {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text(skill.title, style = MaterialTheme.typography.titleSmall)
                                NovaStatusChip(
                                    label = "$pct %",
                                    tint = if (pct > 0) nova.success else MaterialTheme.colorScheme.onSurfaceVariant,
                                    bgColor = if (pct > 0) nova.successBg else nova.elevatedSurface
                                )
                            }
                            Spacer(Modifier.height(8.dp))
                            NovaProgressBar(progressPercent = pct)
                        }
                    }
                }
            }
        }

        item {
            NovaSectionHeader(
                title = "Bilans hebdomadaires",
                actionLabel = "Nouveau bilan",
                onActionClick = { showReviewDialog = true }
            )
        }
        if (state.weeklyReviews.isEmpty()) {
            item {
                NovaCard {
                    Text(
                        text = "Aucun bilan hebdomadaire enregistré. Prenez 5 minutes chaque fin de semaine pour noter vos acquis, blocages et priorités.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        } else {
            items(state.weeklyReviews, key = { it.id }) { rev ->
                NovaCard {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Text(rev.weekLabel, style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.Bold))
                        Text(DateUtils.formatShortDate(rev.createdAtMillis), style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    Spacer(Modifier.height(6.dp))
                    if (rev.highlights.isNotBlank()) {
                        Text("Acquis : ${rev.highlights}", style = MaterialTheme.typography.bodySmall)
                    }
                    if (rev.blockers.isNotBlank()) {
                        Text("Blocages : ${rev.blockers}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    if (rev.nextWeekFocus.isNotBlank()) {
                        Text("Cap semaine prochaine : ${rev.nextWeekFocus}", style = MaterialTheme.typography.bodySmall)
                    }
                }
            }
        }

        item { Spacer(Modifier.height(16.dp)) }
    }

    if (showReviewDialog) {
        WeeklyReviewDialog(
            onDismiss = { showReviewDialog = false },
            onSave = { highlights, blockers, nextFocus ->
                viewModel.saveWeeklyReview(highlights, blockers, nextFocus)
                showReviewDialog = false
            }
        )
    }
}

@Composable
private fun WeeklyReviewDialog(
    onDismiss: () -> Unit,
    onSave: (String, String, String) -> Unit
) {
    var highlights by remember { mutableStateOf("") }
    var blockers by remember { mutableStateOf("") }
    var nextFocus by remember { mutableStateOf("") }

    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = LocalNovaColors.current.cardSurface,
        title = { Text("Bilan · ${DateUtils.weekLabel()}") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(value = highlights, onValueChange = { highlights = it }, label = { Text("Points forts & exercices validés") }, colors = novaInputColors(), shape = RoundedCornerShape(14.dp), modifier = Modifier.fillMaxWidth())
                OutlinedTextField(value = blockers, onValueChange = { blockers = it }, label = { Text("Blocages / retards identifiés") }, colors = novaInputColors(), shape = RoundedCornerShape(14.dp), modifier = Modifier.fillMaxWidth())
                OutlinedTextField(value = nextFocus, onValueChange = { nextFocus = it }, label = { Text("Priorités de la semaine suivante") }, colors = novaInputColors(), shape = RoundedCornerShape(14.dp), modifier = Modifier.fillMaxWidth())
            }
        },
        confirmButton = {
            TextButton(
                onClick = { onSave(highlights, blockers, nextFocus) },
                enabled = highlights.isNotBlank() || nextFocus.isNotBlank()
            ) { Text("Enregistrer") }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Annuler") } }
    )
}
