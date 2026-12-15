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
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material.icons.filled.FolderSpecial
import androidx.compose.material.icons.outlined.Circle
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import com.example.data.model.ProjectEntity
import com.example.data.model.ProjectStatus
import com.example.ui.components.NovaCard
import com.example.ui.components.NovaCompactPill
import com.example.ui.components.NovaEmptyState
import com.example.ui.components.NovaFilterPill
import com.example.ui.components.NovaInsetRow
import com.example.ui.components.NovaPillButton
import com.example.ui.components.NovaProgressBar
import com.example.ui.components.NovaStatusChip
import com.example.ui.components.novaInputColors
import com.example.ui.theme.LocalNovaColors
import com.example.ui.theme.tabularNumbers
import com.example.ui.viewmodel.RoadmapUiState
import com.example.ui.viewmodel.RoadmapViewModel

@Composable
fun ProjectsScreen(
    state: RoadmapUiState,
    viewModel: RoadmapViewModel
) {
    val nova = LocalNovaColors.current
    val domains = listOf("Tous", "Programmation / C", "Backend", "Linux", "Cybersécurité")
    var selectedDomain by remember { mutableStateOf("Tous") }
    var showCreateProjectDialog by remember { mutableStateOf(false) }
    val inlineMilestones = remember { mutableStateMapOf<Long, String>() }
    val uriHandler = LocalUriHandler.current

    val filteredProjects = remember(state.projects, selectedDomain) {
        if (selectedDomain == "Tous") state.projects
        else state.projects.filter { it.domainTag.equals(selectedDomain, ignoreCase = true) }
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
                    Text("Project Lab", style = MaterialTheme.typography.displaySmall)
                    Text(
                        text = "Portfolio technique démontrable (C, Backend, Linux, Cybersécurité).",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
                Spacer(Modifier.width(8.dp))
                NovaPillButton(
                    text = "Projet",
                    icon = Icons.Filled.Add,
                    onClick = { showCreateProjectDialog = true },
                    modifier = Modifier.testTag("projects_add_btn")
                )
            }
        }

        item {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                domains.forEach { domain ->
                    NovaFilterPill(
                        label = domain,
                        selected = selectedDomain == domain,
                        onClick = { selectedDomain = domain }
                    )
                }
            }
        }

        if (filteredProjects.isEmpty()) {
            item {
                NovaEmptyState(
                    icon = Icons.Filled.FolderSpecial,
                    title = "Aucun projet dans ce domaine",
                    description = "Créez un projet avec objectifs, technologies, jalons intermédiaires, livrables et lien GitHub.",
                    actionLabel = "Créer un projet",
                    onAction = { showCreateProjectDialog = true }
                )
            }
        } else {
            items(filteredProjects, key = { it.id }) { project ->
                val projectMilestones = state.milestones.filter { it.projectId == project.id }
                val linkedTasksCount = state.tasks.count { it.projectId == project.id }
                val draftMilestone = inlineMilestones[project.id].orEmpty()

                NovaCard {
                    // Top meta row matching NOVA Screenshot 3
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = "${project.domainTag} · ${project.status.label} · $linkedTasksCount tâche(s)",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            NovaStatusChip(
                                label = "${project.progressPercent} %",
                                tint = nova.success,
                                bgColor = nova.successBg
                            )
                            IconButton(
                                onClick = { viewModel.deleteProject(project.id) },
                                modifier = Modifier.size(34.dp)
                            ) {
                                Icon(
                                    imageVector = Icons.Filled.DeleteOutline,
                                    contentDescription = "Supprimer projet",
                                    tint = MaterialTheme.colorScheme.onSurfaceVariant,
                                    modifier = Modifier.size(18.dp)
                                )
                            }
                        }
                    }

                    Spacer(Modifier.height(4.dp))
                    Text(
                        text = project.name,
                        style = MaterialTheme.typography.titleLarge.copy(fontWeight = FontWeight.Bold)
                    )
                    if (project.description.isNotBlank()) {
                        Spacer(Modifier.height(2.dp))
                        Text(
                            text = project.description,
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    Spacer(Modifier.height(10.dp))
                    NovaProgressBar(progressPercent = project.progressPercent)

                    if (project.technologiesCsv.isNotBlank()) {
                        Spacer(Modifier.height(10.dp))
                        Row(
                            modifier = Modifier.horizontalScroll(rememberScrollState()),
                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            project.technologiesCsv.split(",").map { it.trim() }.filter { it.isNotBlank() }.forEach { tech ->
                                Surface(
                                    shape = CircleShape,
                                    color = nova.insetSurface,
                                    border = BorderStroke(1.dp, nova.cardBorder)
                                ) {
                                    Text(
                                        text = tech,
                                        style = MaterialTheme.typography.labelSmall.tabularNumbers(),
                                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                                    )
                                }
                            }
                        }
                    }

                    if (projectMilestones.isNotEmpty()) {
                        Spacer(Modifier.height(12.dp))
                        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            projectMilestones.forEach { ms ->
                                NovaInsetRow(onClick = { viewModel.toggleMilestone(ms, project) }) {
                                    Row(verticalAlignment = Alignment.CenterVertically) {
                                        Icon(
                                            imageVector = if (ms.isCompleted) Icons.Filled.CheckCircle else Icons.Outlined.Circle,
                                            contentDescription = null,
                                            tint = if (ms.isCompleted) nova.success else MaterialTheme.colorScheme.onSurfaceVariant,
                                            modifier = Modifier.size(18.dp)
                                        )
                                        Spacer(Modifier.width(10.dp))
                                        Text(
                                            text = ms.title,
                                            style = MaterialTheme.typography.bodySmall.copy(
                                                textDecoration = if (ms.isCompleted) TextDecoration.LineThrough else TextDecoration.None
                                            )
                                        )
                                    }
                                }
                            }
                        }
                    }

                    // Inline "+ Jalon" input row matching NOVA Screenshot 3!
                    Spacer(Modifier.height(12.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        OutlinedTextField(
                            value = draftMilestone,
                            onValueChange = { inlineMilestones[project.id] = it },
                            placeholder = { Text("Ajouter un jalon intermédiaire…") },
                            singleLine = true,
                            shape = CircleShape,
                            colors = novaInputColors(),
                            modifier = Modifier.weight(1f)
                        )
                        NovaCompactPill(
                            text = "+ Jalon",
                            onClick = {
                                if (draftMilestone.isNotBlank()) {
                                    viewModel.addMilestone(project, draftMilestone)
                                    inlineMilestones[project.id] = ""
                                }
                            }
                        )
                    }

                    if (project.deliverablesSummary.isNotBlank() || project.githubUrl.isNotBlank()) {
                        Spacer(Modifier.height(10.dp))
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = if (project.deliverablesSummary.isNotBlank()) "Livrables : ${project.deliverablesSummary}" else "",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                modifier = Modifier.weight(1f)
                            )
                            if (project.githubUrl.isNotBlank()) {
                                NovaCompactPill(
                                    text = "GitHub",
                                    onClick = { runCatching { uriHandler.openUri(project.githubUrl) } }
                                )
                            }
                        }
                    }
                }
            }
        }

        item { Spacer(Modifier.height(16.dp)) }
    }

    if (showCreateProjectDialog) {
        CreateProjectDialog(
            onDismiss = { showCreateProjectDialog = false },
            onSave = { project ->
                viewModel.saveProject(project)
                showCreateProjectDialog = false
            }
        )
    }
}

@Composable
private fun CreateProjectDialog(
    onDismiss: () -> Unit,
    onSave: (ProjectEntity) -> Unit
) {
    var name by remember { mutableStateOf("") }
    var description by remember { mutableStateOf("") }
    var objective by remember { mutableStateOf("") }
    var tech by remember { mutableStateOf("") }
    var deliverables by remember { mutableStateOf("") }
    var githubUrl by remember { mutableStateOf("") }
    var domainTag by remember { mutableStateOf("Backend") }
    val domains = listOf("Programmation / C", "Backend", "Linux", "Cybersécurité")

    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = LocalNovaColors.current.cardSurface,
        title = { Text("Nouveau projet portfolio") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Nom du projet") }, singleLine = true, colors = novaInputColors(), shape = RoundedCornerShape(14.dp), modifier = Modifier.fillMaxWidth())
                OutlinedTextField(value = description, onValueChange = { description = it }, label = { Text("Description") }, colors = novaInputColors(), shape = RoundedCornerShape(14.dp), modifier = Modifier.fillMaxWidth())
                OutlinedTextField(value = objective, onValueChange = { objective = it }, label = { Text("Objectif technique") }, colors = novaInputColors(), shape = RoundedCornerShape(14.dp), modifier = Modifier.fillMaxWidth())
                Row(modifier = Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    domains.forEach { d ->
                        NovaFilterPill(label = d, selected = domainTag == d, onClick = { domainTag = d })
                    }
                }
                OutlinedTextField(value = tech, onValueChange = { tech = it }, label = { Text("Technologies (ex: C, Docker, SQL)") }, singleLine = true, colors = novaInputColors(), shape = RoundedCornerShape(14.dp), modifier = Modifier.fillMaxWidth())
                OutlinedTextField(value = deliverables, onValueChange = { deliverables = it }, label = { Text("Livrables (ex: README, tests, démo)") }, singleLine = true, colors = novaInputColors(), shape = RoundedCornerShape(14.dp), modifier = Modifier.fillMaxWidth())
                OutlinedTextField(value = githubUrl, onValueChange = { githubUrl = it }, label = { Text("Lien GitHub (https://...)") }, singleLine = true, colors = novaInputColors(), shape = RoundedCornerShape(14.dp), modifier = Modifier.fillMaxWidth())
            }
        },
        confirmButton = {
            TextButton(
                onClick = {
                    onSave(
                        ProjectEntity(
                            name = name.trim(),
                            description = description.trim(),
                            objective = objective.trim(),
                            technologiesCsv = tech.trim(),
                            deliverablesSummary = deliverables.trim(),
                            githubUrl = githubUrl.trim(),
                            status = ProjectStatus.EN_COURS,
                            domainTag = domainTag
                        )
                    )
                },
                enabled = name.isNotBlank()
            ) { Text("Créer") }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Annuler") } }
    )
}
