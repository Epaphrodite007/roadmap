package com.example.ui.screens

import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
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
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Download
import androidx.compose.material.icons.filled.Upload
import androidx.compose.material3.AlertDialog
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
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.example.ai.AiConnectionStatus
import com.example.data.model.AiProviderMode
import com.example.data.model.CalendarViewMode
import com.example.ui.components.NovaCard
import com.example.ui.components.NovaFilterPill
import com.example.ui.components.NovaPillButton
import com.example.ui.components.NovaSecondaryPillButton
import com.example.ui.components.NovaSectionHeader
import com.example.ui.components.novaInputColors
import com.example.ui.theme.LocalNovaColors
import com.example.ui.theme.ThemeMode
import com.example.ui.viewmodel.RoadmapUiState
import com.example.ui.viewmodel.RoadmapViewModel
import kotlinx.coroutines.launch

@Composable
fun SettingsScreen(
    state: RoadmapUiState,
    viewModel: RoadmapViewModel
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val aiStatus by viewModel.aiConnectionStatus.collectAsStateWithLifecycle()
    val nova = LocalNovaColors.current

    var profileName by remember(state.settings.profileName) { mutableStateOf(state.settings.profileName) }
    var targetRole by remember(state.settings.targetRole) { mutableStateOf(state.settings.targetRole) }
    var targetCity by remember(state.settings.targetCity) { mutableStateOf(state.settings.targetCity) }
    var epitechSlot by remember(state.settings.epitechMorningSlot) { mutableStateOf(state.settings.epitechMorningSlot) }
    var personalSlot by remember(state.settings.personalEveningSlot) { mutableStateOf(state.settings.personalEveningSlot) }
    var ollamaUrl by remember(state.settings.ollamaBaseUrl) { mutableStateOf(state.settings.ollamaBaseUrl) }
    var ollamaModel by remember(state.settings.ollamaModel) { mutableStateOf(state.settings.ollamaModel) }

    var showCloudConsentDialog by remember { mutableStateOf(false) }
    var showResetConfirmDialog by remember { mutableStateOf(false) }

    val exportLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.CreateDocument("application/json")
    ) { uri: Uri? ->
        if (uri != null) {
            scope.launch {
                runCatching {
                    val json = viewModel.exportBackupJson()
                    context.contentResolver.openOutputStream(uri)?.use { out ->
                        out.write(json.toByteArray(Charsets.UTF_8))
                    }
                }.onSuccess {
                    viewModel.showFeedback("Sauvegarde JSON exportée avec succès.")
                }.onFailure { err ->
                    viewModel.showFeedback("Erreur export : ${err.localizedMessage}")
                }
            }
        }
    }

    val importLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenDocument()
    ) { uri: Uri? ->
        if (uri != null) {
            scope.launch {
                runCatching {
                    context.contentResolver.openInputStream(uri)?.bufferedReader()?.use { it.readText() }
                        ?: throw IllegalStateException("Impossible de lire le fichier.")
                }.onSuccess { raw ->
                    viewModel.importBackupJson(raw)
                }.onFailure { err ->
                    viewModel.showFeedback("Erreur lecture : ${err.localizedMessage}")
                }
            }
        }
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(horizontal = 20.dp, vertical = 14.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            Column {
                Text("Paramètres & Sauvegarde", style = MaterialTheme.typography.displaySmall)
                Text(
                    text = "Apparence NOVA, profil local, rythme de travail, IA hybride et export JSON.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }

        // Theme Selector (segmented pill matching NOVA)
        item {
            NovaSectionHeader(title = "Apparence & Thème NOVA")
            Spacer(Modifier.height(8.dp))
            NovaCard {
                Text("Mode d'affichage", style = MaterialTheme.typography.titleSmall)
                Spacer(Modifier.height(10.dp))
                Surface(
                    shape = CircleShape,
                    color = nova.insetSurface,
                    border = BorderStroke(1.dp, nova.cardBorder)
                ) {
                    Row(
                        modifier = Modifier.padding(3.dp),
                        horizontalArrangement = Arrangement.spacedBy(4.dp)
                    ) {
                        listOf(
                            ThemeMode.SYSTEM to "Automatique",
                            ThemeMode.LIGHT to "Clair",
                            ThemeMode.DARK to "Sombre"
                        ).forEach { (mode, label) ->
                            val selected = state.settings.themeMode == mode
                            Surface(
                                onClick = { viewModel.updateSettings { it.copy(themeMode = mode) } },
                                shape = CircleShape,
                                color = if (selected) MaterialTheme.colorScheme.primary else nova.insetSurface,
                                modifier = Modifier.weight(1f)
                            ) {
                                Text(
                                    text = label,
                                    style = MaterialTheme.typography.labelMedium,
                                    color = if (selected) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurfaceVariant,
                                    textAlign = TextAlign.Center,
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(horizontal = 12.dp, vertical = 9.dp)
                                )
                            }
                        }
                    }
                }
            }
        }

        // Local Profile
        item {
            NovaSectionHeader(title = "Profil local & Objectif 2027")
            Spacer(Modifier.height(8.dp))
            NovaCard {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    OutlinedTextField(
                        value = profileName,
                        onValueChange = { profileName = it },
                        label = { Text("Nom / Profil local") },
                        singleLine = true,
                        colors = novaInputColors(),
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = targetRole,
                        onValueChange = { targetRole = it },
                        label = { Text("Poste de stage visé (Juin 2027)") },
                        singleLine = true,
                        colors = novaInputColors(),
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = targetCity,
                        onValueChange = { targetCity = it },
                        label = { Text("Zone géographique (France)") },
                        singleLine = true,
                        colors = novaInputColors(),
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier.fillMaxWidth()
                    )
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Text("Durée visée :", style = MaterialTheme.typography.bodySmall)
                        listOf(4, 5).forEach { months ->
                            NovaFilterPill(
                                label = "$months mois",
                                selected = state.settings.preferredDurationMonths == months,
                                onClick = { viewModel.updateSettings { it.copy(preferredDurationMonths = months) } }
                            )
                        }
                    }
                    NovaPillButton(
                        text = "Enregistrer profil",
                        onClick = {
                            viewModel.updateSettings {
                                it.copy(
                                    profileName = profileName.trim().ifBlank { "Candidat Epitech" },
                                    targetRole = targetRole.trim().ifBlank { "Stage Informatique" },
                                    targetCity = targetCity.trim().ifBlank { "France" }
                                )
                            }
                            viewModel.showFeedback("Profil local mis à jour.")
                        }
                    )
                }
            }
        }

        // Calendar & Work Schedule Preferences
        item {
            NovaSectionHeader(title = "Préférences Calendrier & Rythme")
            Spacer(Modifier.height(8.dp))
            NovaCard {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text("Vue par défaut", style = MaterialTheme.typography.titleSmall)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        CalendarViewMode.entries.forEach { mode ->
                            NovaFilterPill(
                                label = mode.label,
                                selected = state.settings.defaultCalendarView == mode,
                                onClick = { viewModel.updateSettings { it.copy(defaultCalendarView = mode) } }
                            )
                        }
                    }
                    OutlinedTextField(
                        value = epitechSlot,
                        onValueChange = { epitechSlot = it },
                        label = { Text("Créneau matinées Epitech") },
                        singleLine = true,
                        colors = novaInputColors(),
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = personalSlot,
                        onValueChange = { personalSlot = it },
                        label = { Text("Créneau personnel (soirée)") },
                        singleLine = true,
                        colors = novaInputColors(),
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier.fillMaxWidth()
                    )
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text("Rappels d'échéances", style = MaterialTheme.typography.bodyMedium)
                        Switch(
                            checked = state.settings.notificationsEnabled,
                            onCheckedChange = { enabled ->
                                viewModel.updateSettings { it.copy(notificationsEnabled = enabled) }
                            }
                        )
                    }
                    NovaSecondaryPillButton(
                        text = "Enregistrer créneaux",
                        onClick = {
                            viewModel.updateSettings {
                                it.copy(
                                    epitechMorningSlot = epitechSlot.trim(),
                                    personalEveningSlot = personalSlot.trim()
                                )
                            }
                            viewModel.showFeedback("Créneaux enregistrés.")
                        }
                    )
                }
            }
        }

        // Hybrid AI Settings
        item {
            NovaSectionHeader(title = "Intelligence Artificielle Hybride")
            Spacer(Modifier.height(8.dp))
            NovaCard {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text("Fournisseur actif", style = MaterialTheme.typography.titleSmall)
                    Row(
                        modifier = Modifier.horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        AiProviderMode.entries.forEach { mode ->
                            NovaFilterPill(
                                label = mode.label,
                                selected = state.settings.aiProviderMode == mode,
                                onClick = {
                                    if (mode == AiProviderMode.GEMINI_CLOUD && !state.settings.cloudAiConsentGranted) {
                                        showCloudConsentDialog = true
                                    } else {
                                        viewModel.updateSettings { it.copy(aiProviderMode = mode) }
                                    }
                                }
                            )
                        }
                    }

                    if (state.settings.aiProviderMode == AiProviderMode.OLLAMA_LOCAL) {
                        OutlinedTextField(
                            value = ollamaUrl,
                            onValueChange = { ollamaUrl = it },
                            label = { Text("URL serveur Ollama local") },
                            supportingText = { Text("Émulateur : http://10.0.2.2:11434 · Réseau local : http://192.168.x.x:11434") },
                            singleLine = true,
                            colors = novaInputColors(),
                            shape = RoundedCornerShape(14.dp),
                            modifier = Modifier.fillMaxWidth()
                        )
                        OutlinedTextField(
                            value = ollamaModel,
                            onValueChange = { ollamaModel = it },
                            label = { Text("Modèle Ollama choisi") },
                            placeholder = { Text("Ex: llama3.2, qwen2.5-coder, mistral") },
                            singleLine = true,
                            colors = novaInputColors(),
                            shape = RoundedCornerShape(14.dp),
                            modifier = Modifier.fillMaxWidth()
                        )

                        if (aiStatus is AiConnectionStatus.Connected) {
                            val models = (aiStatus as AiConnectionStatus.Connected).availableModels
                            if (models.isNotEmpty()) {
                                Text("Modèles détectés sur votre Ollama :", style = MaterialTheme.typography.labelMedium)
                                Row(
                                    modifier = Modifier.horizontalScroll(rememberScrollState()),
                                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                                ) {
                                    models.forEach { m ->
                                        NovaFilterPill(
                                            label = m,
                                            selected = ollamaModel == m,
                                            onClick = {
                                                ollamaModel = m
                                                viewModel.updateSettings { it.copy(ollamaModel = m) }
                                            }
                                        )
                                    }
                                }
                            }
                        } else if (aiStatus is AiConnectionStatus.Unavailable) {
                            Text(
                                text = (aiStatus as AiConnectionStatus.Unavailable).reason,
                                style = MaterialTheme.typography.bodySmall,
                                color = nova.warning
                            )
                        }

                        NovaPillButton(
                            text = "Enregistrer & Tester",
                            onClick = {
                                viewModel.updateSettings {
                                    it.copy(
                                        ollamaBaseUrl = ollamaUrl.trim(),
                                        ollamaModel = ollamaModel.trim()
                                    )
                                }
                                viewModel.checkAiAvailability()
                            }
                        )
                    } else {
                        Text(
                            text = if (state.settings.cloudAiConsentGranted) {
                                "Mode Gemini Cloud activé volontairement (Firebase AI Logic, sans clé API exposée). Vos données restent stockées localement ; seul le résumé contextuel est transmis lors d'une requête."
                            } else {
                                "En attente de consentement explicite."
                            },
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                        if (state.settings.cloudAiConsentGranted) {
                            TextButton(onClick = {
                                viewModel.updateSettings {
                                    it.copy(
                                        cloudAiConsentGranted = false,
                                        aiProviderMode = AiProviderMode.OLLAMA_LOCAL
                                    )
                                }
                            }) {
                                Text("Révoquer l'accès cloud et revenir à Ollama local")
                            }
                        }
                    }
                }
            }
        }

        // Local Backup & Restore
        item {
            NovaSectionHeader(
                title = "Sauvegarde & Restauration locale",
                subtitle = "Aucune synchronisation cloud automatique — transférez vos données par export/import JSON"
            )
            Spacer(Modifier.height(8.dp))
            NovaCard {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        NovaPillButton(
                            text = "Exporter JSON",
                            icon = Icons.Filled.Download,
                            onClick = { exportLauncher.launch("roadmap2027_backup.json") },
                            modifier = Modifier.weight(1f)
                        )
                        NovaSecondaryPillButton(
                            text = "Importer JSON",
                            icon = Icons.Filled.Upload,
                            onClick = { importLauncher.launch(arrayOf("application/json", "text/plain")) },
                            modifier = Modifier.weight(1f)
                        )
                    }
                    TextButton(onClick = { showResetConfirmDialog = true }) {
                        Text("Réinitialiser toutes les données locales", color = nova.danger)
                    }
                }
            }
        }

        item { Spacer(Modifier.height(16.dp)) }
    }

    if (showCloudConsentDialog) {
        AlertDialog(
            onDismissRequest = { showCloudConsentDialog = false },
            containerColor = nova.cardSurface,
            title = { Text("Activer le mode Cloud Gemini ?") },
            text = {
                Text(
                    "Par défaut, Roadmap 2027 garde tout en local avec Ollama. Si vous activez Gemini Cloud (Firebase AI Logic), seules vos questions et un résumé de vos tâches, compétences et échéances seront envoyés au service distant lors de vos requêtes. Votre base locale reste sur votre appareil."
                )
            },
            confirmButton = {
                TextButton(onClick = {
                    viewModel.updateSettings {
                        it.copy(
                            cloudAiConsentGranted = true,
                            aiProviderMode = AiProviderMode.GEMINI_CLOUD
                        )
                    }
                    showCloudConsentDialog = false
                }) { Text("Accepter et activer") }
            },
            dismissButton = {
                TextButton(onClick = { showCloudConsentDialog = false }) { Text("Rester en local") }
            }
        )
    }

    if (showResetConfirmDialog) {
        AlertDialog(
            onDismissRequest = { showResetConfirmDialog = false },
            containerColor = nova.cardSurface,
            title = { Text("Réinitialiser Roadmap 2027 ?") },
            text = {
                Text("Toutes vos tâches, projets, candidatures, sessions et progressions seront supprimés de l'appareil. Les 9 compétences de base seront restaurées à 0%.")
            },
            confirmButton = {
                TextButton(onClick = {
                    viewModel.resetAllData()
                    showResetConfirmDialog = false
                }) { Text("Confirmer", color = nova.danger) }
            },
            dismissButton = {
                TextButton(onClick = { showResetConfirmDialog = false }) { Text("Annuler") }
            }
        )
    }
}
