package com.example.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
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
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.DeleteSweep
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.example.ai.AiConnectionStatus
import com.example.ai.ProposedAiAction
import com.example.data.model.AiProviderMode
import com.example.ui.components.NovaCard
import com.example.ui.components.NovaCompactPill
import com.example.ui.components.NovaInsetRow
import com.example.ui.components.NovaPillButton
import com.example.ui.components.NovaSecondaryPillButton
import com.example.ui.components.NovaStatusChip
import com.example.ui.components.novaInputColors
import com.example.ui.theme.LocalNovaColors
import com.example.ui.viewmodel.AiUiState
import com.example.ui.viewmodel.RoadmapUiState
import com.example.ui.viewmodel.RoadmapViewModel
import com.example.util.DateUtils

@Composable
fun AssistantScreen(
    state: RoadmapUiState,
    viewModel: RoadmapViewModel,
    onOpenSettings: () -> Unit
) {
    val connectionStatus by viewModel.aiConnectionStatus.collectAsStateWithLifecycle()
    val aiUiState by viewModel.aiUiState.collectAsStateWithLifecycle()
    val pendingProposal by viewModel.pendingProposal.collectAsStateWithLifecycle()
    val nova = LocalNovaColors.current

    var inputText by remember { mutableStateOf("") }
    var showBreakdownDialog by remember { mutableStateOf(false) }

    LaunchedEffect(
        state.settings.aiProviderMode,
        state.settings.ollamaBaseUrl,
        state.settings.ollamaModel,
        state.settings.cloudAiConsentGranted
    ) {
        viewModel.checkAiAvailability()
    }

    Column(modifier = Modifier.fillMaxSize()) {
        LazyColumn(
            modifier = Modifier.weight(1f),
            contentPadding = PaddingValues(horizontal = 20.dp, vertical = 14.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            item {
                NovaCard {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                Icon(
                                    imageVector = Icons.Filled.AutoAwesome,
                                    contentDescription = null,
                                    tint = MaterialTheme.colorScheme.onSurface,
                                    modifier = Modifier.size(18.dp)
                                )
                                Text("Assistant IA Hybride", style = MaterialTheme.typography.titleLarge)
                            }
                            Spacer(Modifier.height(2.dp))
                            Text(
                                text = "Mode actif : ${state.settings.aiProviderMode.label}",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        Row {
                            IconButton(onClick = { viewModel.checkAiAvailability() }) {
                                Icon(Icons.Filled.Refresh, contentDescription = "Tester connexion IA")
                            }
                            IconButton(onClick = onOpenSettings) {
                                Icon(Icons.Filled.Settings, contentDescription = "Paramètres IA")
                            }
                            IconButton(onClick = { viewModel.clearAiConversation() }) {
                                Icon(Icons.Filled.DeleteSweep, contentDescription = "Vider conversation")
                            }
                        }
                    }

                    Spacer(Modifier.height(10.dp))
                    when (val status = connectionStatus) {
                        is AiConnectionStatus.Idle, AiConnectionStatus.Checking -> {
                            NovaStatusChip("Vérification de la connexion…", MaterialTheme.colorScheme.onSurfaceVariant, nova.elevatedSurface)
                        }
                        is AiConnectionStatus.Connected -> {
                            val modelHint = if (state.settings.aiProviderMode == AiProviderMode.OLLAMA_LOCAL) {
                                " · Modèle : ${state.settings.ollamaModel.ifBlank { "Non sélectionné (${status.availableModels.size} dispo)" }}"
                            } else ""
                            NovaStatusChip("Connecté : ${status.providerLabel}$modelHint", nova.success, nova.successBg)
                        }
                        is AiConnectionStatus.Unavailable -> {
                            NovaStatusChip("Indisponible", nova.warning, nova.warningBg)
                            Spacer(Modifier.height(6.dp))
                            Text(status.reason, style = MaterialTheme.typography.bodySmall, color = nova.warning)
                        }
                        AiConnectionStatus.CloudConsentRequired -> {
                            NovaStatusChip("Consentement Cloud requis", nova.warning, nova.warningBg)
                            Spacer(Modifier.height(6.dp))
                            Text(
                                text = "Aucune donnée n'est envoyée sans votre accord explicite. Activez le consentement dans Paramètres ou utilisez Ollama local.",
                                style = MaterialTheme.typography.bodySmall
                            )
                            Spacer(Modifier.height(8.dp))
                            NovaCompactPill(
                                text = "Configurer dans Paramètres",
                                onClick = onOpenSettings
                            )
                        }
                    }

                    Spacer(Modifier.height(10.dp))
                    NovaInsetRow {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(
                                imageVector = Icons.Filled.Shield,
                                contentDescription = null,
                                tint = MaterialTheme.colorScheme.onSurfaceVariant,
                                modifier = Modifier.size(14.dp)
                            )
                            Spacer(Modifier.width(8.dp))
                            Text(
                                text = "Garde-fou actif : l'IA propose des actions mais ne modifie jamais vos échéances ni vos tâches sans validation.",
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }
                }
            }

            // Quick Strategy Pills
            item {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    val quickPrompts = listOf(
                        "Programme perso" to "Propose un programme hebdomadaire d'apprentissage adapté à mes compétences les plus faibles pour le stage juin 2027.",
                        "Analyser retards" to "Analyse mes tâches en retard, mes conflits de calendrier et recommande les 3 actions prioritaires aujourd'hui.",
                        "Bilan hebdo" to "Fais un bilan synthétique de ma progression actuelle et propose 3 priorités pour la semaine prochaine.",
                        "Entretien tech" to "Prépare-moi 5 questions d'entretien technique (C, Linux, Réseaux, Backend, Cybersécurité) avec critères de réussite.",
                        "Exercices" to "Propose 2 exercices concrets et vérifiables pour faire progresser mes compétences prioritaires."
                    )
                    quickPrompts.forEach { (label, prompt) ->
                        NovaCompactPill(text = label, onClick = { viewModel.sendAiMessage(prompt) })
                    }
                    NovaCompactPill(
                        text = "Décomposer objectif",
                        inverted = true,
                        onClick = { showBreakdownDialog = true }
                    )
                    NovaCompactPill(
                        text = "Rééquilibrer surcharge",
                        inverted = true,
                        onClick = { viewModel.proposeReorganizeOverloadLocally() }
                    )
                }
            }

            pendingProposal?.let { proposal ->
                item {
                    NovaCard(borderColor = MaterialTheme.colorScheme.primary) {
                        Text(
                            text = "Proposition à valider (aucune modification appliquée)",
                            style = MaterialTheme.typography.titleSmall
                        )
                        Spacer(Modifier.height(6.dp))
                        NovaInsetRow {
                            when (proposal) {
                                is ProposedAiAction.CreateTasks -> {
                                    Text(proposal.summary, style = MaterialTheme.typography.bodySmall)
                                    Spacer(Modifier.height(6.dp))
                                    proposal.tasks.forEach { t ->
                                        Text(
                                            text = "• ${t.title} (${t.category.label}, ${t.estimatedMinutes}m)",
                                            style = MaterialTheme.typography.bodySmall
                                        )
                                    }
                                }
                                is ProposedAiAction.ReschedulePersonalTask -> {
                                    Text(proposal.reason, style = MaterialTheme.typography.bodySmall)
                                    Spacer(Modifier.height(4.dp))
                                    Text(
                                        text = "Tâche : ${proposal.taskTitle} -> Nouvelle date : ${DateUtils.formatShortDate(proposal.newDueMillis)}",
                                        style = MaterialTheme.typography.labelMedium
                                    )
                                }
                            }
                        }
                        Spacer(Modifier.height(10.dp))
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            NovaPillButton(
                                text = "Valider et appliquer",
                                icon = Icons.Filled.Check,
                                onClick = { viewModel.approvePendingProposal() },
                                modifier = Modifier.weight(1f)
                            )
                            NovaSecondaryPillButton(
                                text = "Ignorer",
                                onClick = { viewModel.dismissPendingProposal() },
                                modifier = Modifier.weight(1f)
                            )
                        }
                    }
                }
            }

            when (val ui = aiUiState) {
                is AiUiState.Loading -> {
                    item {
                        NovaCard {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                CircularProgressIndicator(modifier = Modifier.size(18.dp), strokeWidth = 2.dp)
                                Spacer(Modifier.width(10.dp))
                                Text("Génération en cours…", style = MaterialTheme.typography.bodySmall)
                            }
                        }
                    }
                }
                is AiUiState.Streaming -> {
                    item {
                        NovaCard(borderColor = MaterialTheme.colorScheme.onSurfaceVariant) {
                            Text("Assistant · En direct", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            Spacer(Modifier.height(4.dp))
                            Text(ui.text, style = MaterialTheme.typography.bodyMedium)
                        }
                    }
                }
                is AiUiState.Error -> {
                    item {
                        NovaCard(borderColor = nova.danger) {
                            Text("Erreur IA", style = MaterialTheme.typography.titleSmall, color = nova.danger)
                            Spacer(Modifier.height(4.dp))
                            Text(ui.message, style = MaterialTheme.typography.bodySmall)
                        }
                    }
                }
                else -> {}
            }

            if (state.aiMessages.isEmpty() && aiUiState is AiUiState.Idle) {
                item {
                    NovaCard {
                        Text(
                            text = "Posez une question sur votre préparation 2027 ou utilisez un raccourci ci-dessus (analyse de retards, exercices, entretien technique, découpage d'objectif).",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
            } else {
                items(state.aiMessages, key = { it.id }) { msg ->
                    val isUser = msg.role == "user"
                    NovaCard(
                        containerColor = if (isUser) nova.elevatedSurface else nova.cardSurface
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Text(
                                text = if (isUser) "Vous" else "Assistant · ${msg.providerUsed}",
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                            Text(
                                text = DateUtils.formatTime(msg.timestampMillis),
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        Spacer(Modifier.height(4.dp))
                        Text(msg.content, style = MaterialTheme.typography.bodyMedium)
                    }
                }
            }
        }

        // NOVA Input Footer
        Surface(
            color = nova.cardSurface,
            border = BorderStroke(1.dp, nova.cardBorder)
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp, vertical = 10.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                OutlinedTextField(
                    value = inputText,
                    onValueChange = { inputText = it },
                    placeholder = { Text("Demander un plan, un exercice, une analyse…") },
                    singleLine = false,
                    maxLines = 3,
                    shape = RoundedCornerShape(22.dp),
                    colors = novaInputColors(),
                    modifier = Modifier.weight(1f)
                )
                Surface(
                    onClick = {
                        if (inputText.isNotBlank() && aiUiState !is AiUiState.Loading) {
                            val text = inputText
                            inputText = ""
                            viewModel.sendAiMessage(text)
                        }
                    },
                    shape = CircleShape,
                    color = MaterialTheme.colorScheme.primary,
                    modifier = Modifier
                        .size(48.dp)
                        .testTag("ai_send_btn")
                ) {
                    Box(contentAlignment = Alignment.Center) {
                        Icon(
                            imageVector = Icons.AutoMirrored.Filled.Send,
                            contentDescription = "Envoyer à l'assistant IA",
                            tint = MaterialTheme.colorScheme.onPrimary
                        )
                    }
                }
            }
        }
    }

    if (showBreakdownDialog) {
        var goalPrompt by remember { mutableStateOf("") }
        AlertDialog(
            onDismissRequest = { showBreakdownDialog = false },
            containerColor = nova.cardSurface,
            title = { Text("Décomposer un objectif en tâches") },
            text = {
                OutlinedTextField(
                    value = goalPrompt,
                    onValueChange = { goalPrompt = it },
                    label = { Text("Ex: Maîtriser Docker et déployer mon API") },
                    colors = novaInputColors(),
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                )
            },
            confirmButton = {
                TextButton(
                    onClick = {
                        viewModel.requestGoalBreakdownProposal(goalPrompt)
                        showBreakdownDialog = false
                    },
                    enabled = goalPrompt.isNotBlank()
                ) { Text("Proposer") }
            },
            dismissButton = { TextButton(onClick = { showBreakdownDialog = false }) { Text("Annuler") } }
        )
    }
}
