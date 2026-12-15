package com.example.ui.screens

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.BorderStroke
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
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.ExpandLess
import androidx.compose.material.icons.filled.ExpandMore
import androidx.compose.material.icons.filled.Verified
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
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import com.example.data.model.LearningModuleEntity
import com.example.data.model.SkillEntity
import com.example.ui.components.NovaCard
import com.example.ui.components.NovaCompactPill
import com.example.ui.components.NovaInsetRow
import com.example.ui.components.NovaProgressBar
import com.example.ui.components.NovaStatusChip
import com.example.ui.components.novaInputColors
import com.example.ui.theme.LocalNovaColors
import com.example.ui.theme.tabularNumbers
import com.example.ui.viewmodel.RoadmapUiState
import com.example.ui.viewmodel.RoadmapViewModel

@Composable
fun RoadmapScreen(
    state: RoadmapUiState,
    viewModel: RoadmapViewModel
) {
    val nova = LocalNovaColors.current
    var expandedSkillId by remember { mutableStateOf<Long?>(state.skills.firstOrNull()?.id) }
    var addModuleForSkill by remember { mutableStateOf<SkillEntity?>(null) }

    val totalValidated = remember(state.modules) { state.modules.count { it.exerciseValidated } }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(horizontal = 20.dp, vertical = 14.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        // NOVA Page Header
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text("Roadmap d'apprentissage", style = MaterialTheme.typography.displaySmall)
                    Text(
                        text = "Compétences socles validées uniquement par exercices ou réalisations concrètes.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
                Spacer(Modifier.width(8.dp))
                Surface(
                    shape = CircleShape,
                    color = nova.cardSurface,
                    border = BorderStroke(1.dp, nova.cardBorder)
                ) {
                    Text(
                        text = "$totalValidated / ${state.modules.size} validés",
                        style = MaterialTheme.typography.labelSmall.tabularNumbers(),
                        modifier = Modifier.padding(horizontal = 14.dp, vertical = 8.dp)
                    )
                }
            }
        }

        items(state.skills, key = { it.id }) { skill ->
            val skillModules = state.modules.filter { it.skillId == skill.id }
            val progressPct = viewModel.repository.computeSkillProgressPercent(skill.id, state.modules)
            val isExpanded = expandedSkillId == skill.id

            NovaCard(
                onClick = { expandedSkillId = if (isExpanded) null else skill.id }
            ) {
                // Top Meta Line + Emerald % Pill (exact match to NOVA Screenshot 3!)
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "Compétence · Niveau ${skill.currentLevel}/${skill.targetLevel} · ${skillModules.count { it.exerciseValidated }}/${skillModules.size} exercices",
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        NovaStatusChip(
                            label = "$progressPct %",
                            tint = nova.success,
                            bgColor = nova.successBg
                        )
                        Icon(
                            imageVector = if (isExpanded) Icons.Filled.ExpandLess else Icons.Filled.ExpandMore,
                            contentDescription = "Déplier modules",
                            tint = MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.size(18.dp)
                        )
                    }
                }

                Spacer(Modifier.height(6.dp))
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    Text(
                        text = skill.title,
                        style = MaterialTheme.typography.titleLarge.copy(fontWeight = FontWeight.Bold)
                    )
                    if (progressPct == 100) {
                        Icon(
                            imageVector = Icons.Filled.Verified,
                            contentDescription = "Compétence acquise",
                            tint = nova.success,
                            modifier = Modifier.size(18.dp)
                        )
                    }
                }
                Spacer(Modifier.height(4.dp))
                Text(
                    text = skill.summary,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Spacer(Modifier.height(10.dp))
                NovaProgressBar(
                    progressPercent = progressPct,
                    color = MaterialTheme.colorScheme.primary
                )

                AnimatedVisibility(visible = isExpanded) {
                    Column(
                        modifier = Modifier.padding(top = 14.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Text(
                            text = "Critère : ${skill.validationCriteria}",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )

                        skillModules.forEach { mod ->
                            ModuleInsetItem(
                                module = mod,
                                onToggleLesson = { viewModel.toggleModuleLessonRead(mod) },
                                onToggleExercise = { viewModel.toggleModuleExerciseValidated(mod, skill) }
                            )
                        }

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.End
                        ) {
                            NovaCompactPill(
                                text = "+ Étape / Module",
                                onClick = { addModuleForSkill = skill }
                            )
                        }
                    }
                }
            }
        }

        item { Spacer(Modifier.height(16.dp)) }
    }

    addModuleForSkill?.let { skill ->
        AddModuleDialog(
            skillTitle = skill.title,
            onDismiss = { addModuleForSkill = null },
            onAdd = { modTitle, exTitle, exDesc ->
                viewModel.addCustomModule(skill.id, modTitle, exTitle, exDesc)
                addModuleForSkill = null
            }
        )
    }
}

@Composable
private fun ModuleInsetItem(
    module: LearningModuleEntity,
    onToggleLesson: () -> Unit,
    onToggleExercise: () -> Unit
) {
    val nova = LocalNovaColors.current
    NovaInsetRow(onClick = onToggleExercise) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.Top
        ) {
            IconButton(
                onClick = onToggleExercise,
                modifier = Modifier.size(34.dp)
            ) {
                Icon(
                    imageVector = if (module.exerciseValidated) Icons.Filled.CheckCircle else Icons.Outlined.Circle,
                    contentDescription = "Valider exercice",
                    tint = if (module.exerciseValidated) nova.success else MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.size(20.dp)
                )
            }
            Spacer(Modifier.width(8.dp))
            Column(modifier = Modifier.weight(1f)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Text(
                        text = module.title,
                        style = MaterialTheme.typography.titleSmall.copy(
                            textDecoration = if (module.exerciseValidated) TextDecoration.LineThrough else TextDecoration.None
                        ),
                        modifier = Modifier.weight(1f)
                    )
                    Text(
                        text = "${module.estimatedMinutes}m",
                        style = MaterialTheme.typography.labelSmall.tabularNumbers(),
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
                Spacer(Modifier.height(2.dp))
                Text(
                    text = "Exercice : ${module.exerciseTitle} — ${module.exerciseDescription}",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Spacer(Modifier.height(6.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Checkbox(checked = module.lessonRead, onCheckedChange = { onToggleLesson() })
                        Text("Leçon consultée", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    NovaStatusChip(
                        label = if (module.exerciseValidated) "Validé" else "À valider",
                        tint = if (module.exerciseValidated) nova.success else MaterialTheme.colorScheme.onSurfaceVariant,
                        bgColor = if (module.exerciseValidated) nova.successBg else nova.elevatedSurface
                    )
                }
            }
        }
    }
}

@Composable
private fun AddModuleDialog(
    skillTitle: String,
    onDismiss: () -> Unit,
    onAdd: (String, String, String) -> Unit
) {
    var modTitle by remember { mutableStateOf("") }
    var exTitle by remember { mutableStateOf("") }
    var exDesc by remember { mutableStateOf("") }

    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = LocalNovaColors.current.cardSurface,
        title = { Text("Ajouter un module · $skillTitle") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(
                    value = modTitle,
                    onValueChange = { modTitle = it },
                    label = { Text("Nom du module") },
                    singleLine = true,
                    colors = novaInputColors(),
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = exTitle,
                    onValueChange = { exTitle = it },
                    label = { Text("Exercice de validation") },
                    singleLine = true,
                    colors = novaInputColors(),
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = exDesc,
                    onValueChange = { exDesc = it },
                    label = { Text("Critère concret de réussite") },
                    colors = novaInputColors(),
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                )
            }
        },
        confirmButton = {
            TextButton(
                onClick = { onAdd(modTitle, exTitle, exDesc) },
                enabled = modTitle.isNotBlank() && exTitle.isNotBlank()
            ) { Text("Ajouter") }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Annuler") } }
    )
}
