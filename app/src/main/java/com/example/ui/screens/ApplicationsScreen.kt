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
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material.icons.filled.WorkOutline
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
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.data.model.ApplicationEntity
import com.example.data.model.ApplicationStatus
import com.example.data.model.InterviewEntity
import com.example.ui.components.NovaCard
import com.example.ui.components.NovaCompactPill
import com.example.ui.components.NovaEmptyState
import com.example.ui.components.NovaFilterPill
import com.example.ui.components.NovaInsetRow
import com.example.ui.components.NovaPillButton
import com.example.ui.components.NovaStatusChip
import com.example.ui.components.applicationStatusColor
import com.example.ui.components.novaInputColors
import com.example.ui.theme.LocalNovaColors
import com.example.ui.theme.tabularNumbers
import com.example.ui.viewmodel.RoadmapUiState
import com.example.ui.viewmodel.RoadmapViewModel
import com.example.util.DateUtils

private enum class TrackerViewMode(val label: String) {
    LISTE("Liste"), KANBAN("Kanban")
}

@Composable
fun ApplicationsScreen(
    state: RoadmapUiState,
    viewModel: RoadmapViewModel
) {
    val nova = LocalNovaColors.current
    var viewMode by remember { mutableStateOf(TrackerViewMode.LISTE) }
    var statusFilter by remember { mutableStateOf<ApplicationStatus?>(null) }
    var showCreateDialog by remember { mutableStateOf(false) }
    var addInterviewForApp by remember { mutableStateOf<ApplicationEntity?>(null) }
    val uriHandler = LocalUriHandler.current

    val filteredApps = remember(state.applications, statusFilter) {
        if (statusFilter == null) state.applications
        else state.applications.filter { it.status == statusFilter }
    }
    val followUpCount = remember(state.applications) {
        state.applications.count { it.status == ApplicationStatus.RELANCE_NECESSAIRE }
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
                    Text("Candidatures stage 2027", style = MaterialTheme.typography.displaySmall)
                    Text(
                        text = "${state.applications.size} candidature(s) · ${state.interviews.size} entretien(s) · $followUpCount relance(s)",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
                Spacer(Modifier.width(8.dp))
                NovaPillButton(
                    text = "Candidature",
                    icon = Icons.Filled.Add,
                    onClick = { showCreateDialog = true },
                    modifier = Modifier.testTag("applications_add_btn")
                )
            }
        }

        item {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(6.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Surface(
                    shape = CircleShape,
                    color = nova.cardSurface,
                    border = BorderStroke(1.dp, nova.cardBorder)
                ) {
                    Row(modifier = Modifier.padding(3.dp), horizontalArrangement = Arrangement.spacedBy(2.dp)) {
                        TrackerViewMode.entries.forEach { mode ->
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
                NovaFilterPill(
                    label = "Tous statuts",
                    selected = statusFilter == null,
                    onClick = { statusFilter = null }
                )
                ApplicationStatus.entries.forEach { st ->
                    NovaFilterPill(
                        label = st.label,
                        selected = statusFilter == st,
                        onClick = { statusFilter = if (statusFilter == st) null else st }
                    )
                }
            }
        }

        if (filteredApps.isEmpty()) {
            item {
                NovaEmptyState(
                    icon = Icons.Filled.WorkOutline,
                    title = "Aucune candidature enregistrée",
                    description = "Centralisez les entreprises visées en France pour juin 2027, vos relances et vos entretiens.",
                    actionLabel = "Ajouter une candidature",
                    onAction = { showCreateDialog = true }
                )
            }
        } else if (viewMode == TrackerViewMode.LISTE) {
            items(filteredApps, key = { it.id }) { app ->
                val appInterviews = state.interviews.filter { it.applicationId == app.id }
                NovaCard {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.Top
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            NovaStatusChip(
                                label = app.status.label,
                                tint = applicationStatusColor(app.status)
                            )
                            Spacer(Modifier.height(6.dp))
                            Text(
                                text = app.companyName,
                                style = MaterialTheme.typography.titleLarge.copy(fontWeight = FontWeight.Bold)
                            )
                            Text(
                                text = "${app.roleTitle} · ${app.location}${if (app.sector.isNotBlank()) " · ${app.sector}" else ""}",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        IconButton(
                            onClick = { viewModel.deleteApplication(app.id) },
                            modifier = Modifier.size(38.dp)
                        ) {
                            Icon(Icons.Filled.DeleteOutline, contentDescription = "Supprimer candidature", modifier = Modifier.size(18.dp))
                        }
                    }

                    if (app.contactInfo.isNotBlank() || app.documentsSummary.isNotBlank() || app.notes.isNotBlank()) {
                        Spacer(Modifier.height(8.dp))
                        NovaInsetRow {
                            Text(
                                text = "Contact : ${app.contactInfo.ifBlank { "Non renseigné" }} · Docs : ${app.documentsSummary}",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                            if (app.notes.isNotBlank()) {
                                Spacer(Modifier.height(2.dp))
                                Text(app.notes, style = MaterialTheme.typography.bodySmall)
                            }
                            app.followUpDateMillis?.let {
                                Spacer(Modifier.height(2.dp))
                                Text(
                                    text = "Relance prévue le ${DateUtils.formatShortDate(it)}",
                                    style = MaterialTheme.typography.labelSmall.tabularNumbers(),
                                    color = nova.warning
                                )
                            }
                        }
                    }

                    if (appInterviews.isNotEmpty()) {
                        Spacer(Modifier.height(8.dp))
                        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            appInterviews.forEach { iv ->
                                NovaInsetRow {
                                    Text(
                                        text = "Entretien ${iv.interviewType} (${DateUtils.formatDateTime(iv.scheduledMillis)}) : ${iv.title}",
                                        style = MaterialTheme.typography.bodySmall
                                    )
                                }
                            }
                        }
                    }

                    Spacer(Modifier.height(10.dp))
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        val nextStatus = when (app.status) {
                            ApplicationStatus.A_RECHERCHER -> ApplicationStatus.A_PREPARER
                            ApplicationStatus.A_PREPARER -> ApplicationStatus.CANDIDATURE_ENVOYEE
                            ApplicationStatus.CANDIDATURE_ENVOYEE -> ApplicationStatus.RELANCE_NECESSAIRE
                            ApplicationStatus.RELANCE_NECESSAIRE -> ApplicationStatus.ENTRETIEN_PREVU
                            ApplicationStatus.ENTRETIEN_PREVU -> ApplicationStatus.EN_ATTENTE
                            ApplicationStatus.EN_ATTENTE -> ApplicationStatus.ACCEPTEE
                            ApplicationStatus.ACCEPTEE -> ApplicationStatus.ACCEPTEE
                            ApplicationStatus.REFUSEE -> ApplicationStatus.REFUSEE
                        }
                        if (app.status != nextStatus) {
                            NovaCompactPill(
                                text = "Passer à : ${nextStatus.label}",
                                inverted = true,
                                onClick = { viewModel.updateApplicationStatus(app, nextStatus) }
                            )
                        }
                        NovaCompactPill(
                            text = "+ Entretien",
                            onClick = { addInterviewForApp = app }
                        )
                        if (app.offerUrl.isNotBlank()) {
                            NovaCompactPill(
                                text = "Offre",
                                onClick = { runCatching { uriHandler.openUri(app.offerUrl) } }
                            )
                        }
                    }
                }
            }
        } else {
            item {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    ApplicationStatus.entries.forEach { colStatus ->
                        val colApps = filteredApps.filter { it.status == colStatus }
                        NovaCard(
                            modifier = Modifier.width(250.dp),
                            containerColor = nova.insetSurface
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween
                            ) {
                                NovaStatusChip(colStatus.label, applicationStatusColor(colStatus))
                                Text(
                                    text = "${colApps.size}",
                                    style = MaterialTheme.typography.labelLarge.tabularNumbers()
                                )
                            }
                            Spacer(Modifier.height(8.dp))
                            if (colApps.isEmpty()) {
                                Text("Aucune", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            } else {
                                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                    colApps.forEach { app ->
                                        NovaCard(contentPadding = PaddingValues(12.dp)) {
                                            Text(app.companyName, style = MaterialTheme.typography.titleSmall)
                                            Text(app.roleTitle, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                            Text(app.location, style = MaterialTheme.typography.labelSmall)
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }

        item { Spacer(Modifier.height(16.dp)) }
    }

    if (showCreateDialog) {
        CreateApplicationDialog(
            onDismiss = { showCreateDialog = false },
            onSave = { app ->
                viewModel.saveApplication(app)
                showCreateDialog = false
            }
        )
    }

    addInterviewForApp?.let { app ->
        AddInterviewDialog(
            companyName = app.companyName,
            onDismiss = { addInterviewForApp = null },
            onSave = { title, type, daysAhead, notes ->
                viewModel.saveInterview(
                    InterviewEntity(
                        applicationId = app.id,
                        title = title,
                        scheduledMillis = DateUtils.addDays(System.currentTimeMillis(), daysAhead),
                        interviewType = type,
                        notes = notes
                    )
                )
                viewModel.updateApplicationStatus(app, ApplicationStatus.ENTRETIEN_PREVU)
                addInterviewForApp = null
            }
        )
    }
}

@Composable
private fun CreateApplicationDialog(
    onDismiss: () -> Unit,
    onSave: (ApplicationEntity) -> Unit
) {
    var company by remember { mutableStateOf("") }
    var role by remember { mutableStateOf("Stagiaire Développement / Backend") }
    var sector by remember { mutableStateOf("") }
    var location by remember { mutableStateOf("Paris / France") }
    var offerUrl by remember { mutableStateOf("") }
    var contact by remember { mutableStateOf("") }
    var notes by remember { mutableStateOf("") }
    var status by remember { mutableStateOf(ApplicationStatus.A_PREPARER) }

    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = LocalNovaColors.current.cardSurface,
        title = { Text("Nouvelle candidature 2027") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(value = company, onValueChange = { company = it }, label = { Text("Entreprise") }, singleLine = true, colors = novaInputColors(), shape = RoundedCornerShape(14.dp), modifier = Modifier.fillMaxWidth())
                OutlinedTextField(value = role, onValueChange = { role = it }, label = { Text("Poste visé") }, singleLine = true, colors = novaInputColors(), shape = RoundedCornerShape(14.dp), modifier = Modifier.fillMaxWidth())
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(value = sector, onValueChange = { sector = it }, label = { Text("Secteur") }, singleLine = true, colors = novaInputColors(), shape = RoundedCornerShape(14.dp), modifier = Modifier.weight(1f))
                    OutlinedTextField(value = location, onValueChange = { location = it }, label = { Text("Ville") }, singleLine = true, colors = novaInputColors(), shape = RoundedCornerShape(14.dp), modifier = Modifier.weight(1f))
                }
                OutlinedTextField(value = offerUrl, onValueChange = { offerUrl = it }, label = { Text("Lien vers l'offre") }, singleLine = true, colors = novaInputColors(), shape = RoundedCornerShape(14.dp), modifier = Modifier.fillMaxWidth())
                OutlinedTextField(value = contact, onValueChange = { contact = it }, label = { Text("Contact recruteur") }, singleLine = true, colors = novaInputColors(), shape = RoundedCornerShape(14.dp), modifier = Modifier.fillMaxWidth())
                OutlinedTextField(value = notes, onValueChange = { notes = it }, label = { Text("Notes") }, colors = novaInputColors(), shape = RoundedCornerShape(14.dp), modifier = Modifier.fillMaxWidth())
                Row(modifier = Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    listOf(
                        ApplicationStatus.A_RECHERCHER,
                        ApplicationStatus.A_PREPARER,
                        ApplicationStatus.CANDIDATURE_ENVOYEE
                    ).forEach { st ->
                        NovaFilterPill(label = st.label, selected = status == st, onClick = { status = st })
                    }
                }
            }
        },
        confirmButton = {
            TextButton(
                onClick = {
                    val now = System.currentTimeMillis()
                    onSave(
                        ApplicationEntity(
                            companyName = company.trim(),
                            sector = sector.trim(),
                            location = location.trim(),
                            roleTitle = role.trim(),
                            offerUrl = offerUrl.trim(),
                            appliedDateMillis = if (status == ApplicationStatus.CANDIDATURE_ENVOYEE) now else null,
                            contactInfo = contact.trim(),
                            status = status,
                            followUpDateMillis = if (status == ApplicationStatus.CANDIDATURE_ENVOYEE) DateUtils.addDays(now, 7) else null,
                            notes = notes.trim()
                        )
                    )
                },
                enabled = company.isNotBlank() && role.isNotBlank()
            ) { Text("Enregistrer") }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Annuler") } }
    )
}

@Composable
private fun AddInterviewDialog(
    companyName: String,
    onDismiss: () -> Unit,
    onSave: (String, String, Int, String) -> Unit
) {
    var title by remember { mutableStateOf("Entretien technique") }
    var type by remember { mutableStateOf("Technique") }
    var daysAhead by remember { mutableStateOf("3") }
    var notes by remember { mutableStateOf("") }

    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = LocalNovaColors.current.cardSurface,
        title = { Text("Planifier entretien · $companyName") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(value = title, onValueChange = { title = it }, label = { Text("Intitulé") }, singleLine = true, colors = novaInputColors(), shape = RoundedCornerShape(14.dp), modifier = Modifier.fillMaxWidth())
                OutlinedTextField(value = type, onValueChange = { type = it }, label = { Text("Type (RH / Technique / CTO)") }, singleLine = true, colors = novaInputColors(), shape = RoundedCornerShape(14.dp), modifier = Modifier.fillMaxWidth())
                OutlinedTextField(value = daysAhead, onValueChange = { daysAhead = it.filter { c -> c.isDigit() } }, label = { Text("Dans N jours") }, singleLine = true, colors = novaInputColors(), shape = RoundedCornerShape(14.dp), modifier = Modifier.fillMaxWidth())
                OutlinedTextField(value = notes, onValueChange = { notes = it }, label = { Text("Points à préparer") }, colors = novaInputColors(), shape = RoundedCornerShape(14.dp), modifier = Modifier.fillMaxWidth())
            }
        },
        confirmButton = {
            TextButton(
                onClick = { onSave(title.trim(), type.trim(), daysAhead.toIntOrNull() ?: 3, notes.trim()) },
                enabled = title.isNotBlank()
            ) { Text("Ajouter") }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Annuler") } }
    )
}
