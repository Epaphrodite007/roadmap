package com.example.ui.components

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextFieldColors
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.data.model.ApplicationStatus
import com.example.data.model.TaskPriority
import com.example.data.model.TaskStatus
import com.example.data.model.WorkCategory
import com.example.ui.theme.LocalNovaColors
import com.example.ui.theme.tabularNumbers

/**
 * Primary NOVA card container with soft 18dp corners and fine hairline border.
 */
@Composable
fun NovaCard(
    modifier: Modifier = Modifier,
    onClick: (() -> Unit)? = null,
    containerColor: Color = LocalNovaColors.current.cardSurface,
    borderColor: Color = LocalNovaColors.current.cardBorder,
    contentPadding: PaddingValues = PaddingValues(18.dp),
    content: @Composable ColumnScope.() -> Unit
) {
    val shape = MaterialTheme.shapes.medium
    if (onClick != null) {
        Surface(
            onClick = onClick,
            modifier = modifier,
            shape = shape,
            color = containerColor,
            border = BorderStroke(1.dp, borderColor),
            tonalElevation = 0.dp
        ) {
            Column(modifier = Modifier.padding(contentPadding), content = content)
        }
    } else {
        Surface(
            modifier = modifier,
            shape = shape,
            color = containerColor,
            border = BorderStroke(1.dp, borderColor),
            tonalElevation = 0.dp
        ) {
            Column(modifier = Modifier.padding(contentPadding), content = content)
        }
    }
}

/**
 * Nested dark/inset row inside a NovaCard (matches NOVA's task rows, suggestion rows, and step rows).
 */
@Composable
fun NovaInsetRow(
    modifier: Modifier = Modifier,
    onClick: (() -> Unit)? = null,
    borderColor: Color = LocalNovaColors.current.insetBorder,
    contentPadding: PaddingValues = PaddingValues(horizontal = 14.dp, vertical = 12.dp),
    content: @Composable ColumnScope.() -> Unit
) {
    val nova = LocalNovaColors.current
    val shape = RoundedCornerShape(14.dp)
    if (onClick != null) {
        Surface(
            onClick = onClick,
            modifier = modifier.fillMaxWidth(),
            shape = shape,
            color = nova.insetSurface,
            border = BorderStroke(1.dp, borderColor)
        ) {
            Column(modifier = Modifier.padding(contentPadding), content = content)
        }
    } else {
        Surface(
            modifier = modifier.fillMaxWidth(),
            shape = shape,
            color = nova.insetSurface,
            border = BorderStroke(1.dp, borderColor)
        ) {
            Column(modifier = Modifier.padding(contentPadding), content = content)
        }
    }
}

@Composable
fun NovaSectionHeader(
    title: String,
    subtitle: String? = null,
    actionLabel: String? = null,
    onActionClick: (() -> Unit)? = null,
    modifier: Modifier = Modifier
) {
    val nova = LocalNovaColors.current
    Row(
        modifier = modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Column(modifier = Modifier.weight(1f)) {
            Text(
                text = title,
                style = MaterialTheme.typography.titleLarge,
                color = MaterialTheme.colorScheme.onBackground,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
            if (!subtitle.isNullOrBlank()) {
                Spacer(Modifier.height(2.dp))
                Text(
                    text = subtitle,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis
                )
            }
        }
        if (actionLabel != null && onActionClick != null) {
            Spacer(Modifier.width(8.dp))
            Surface(
                onClick = onActionClick,
                shape = CircleShape,
                color = nova.insetSurface,
                border = BorderStroke(1.dp, nova.cardBorder)
            ) {
                Text(
                    text = actionLabel,
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.onSurface,
                    modifier = Modifier.padding(horizontal = 14.dp, vertical = 8.dp)
                )
            }
        }
    }
}

/**
 * High-contrast NOVA primary pill button (solid white in dark mode, solid charcoal in light mode).
 */
@Composable
fun NovaPillButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    icon: ImageVector? = null,
    enabled: Boolean = true
) {
    Button(
        onClick = onClick,
        enabled = enabled,
        modifier = modifier.height(48.dp),
        shape = CircleShape,
        colors = ButtonDefaults.buttonColors(
            containerColor = MaterialTheme.colorScheme.primary,
            contentColor = MaterialTheme.colorScheme.onPrimary,
            disabledContainerColor = MaterialTheme.colorScheme.surfaceVariant,
            disabledContentColor = MaterialTheme.colorScheme.onSurfaceVariant
        ),
        contentPadding = PaddingValues(horizontal = 18.dp, vertical = 10.dp)
    ) {
        if (icon != null) {
            Icon(
                imageVector = icon,
                contentDescription = null,
                modifier = Modifier.size(17.dp)
            )
            Spacer(Modifier.width(7.dp))
        }
        Text(
            text = text,
            style = MaterialTheme.typography.labelLarge,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis
        )
    }
}

/**
 * NOVA secondary dark/slate pill button (e.g., "Tout voir", "Replanifier", "Assistant complet").
 */
@Composable
fun NovaSecondaryPillButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    icon: ImageVector? = null,
    enabled: Boolean = true
) {
    val nova = LocalNovaColors.current
    OutlinedButton(
        onClick = onClick,
        enabled = enabled,
        modifier = modifier.height(48.dp),
        shape = CircleShape,
        colors = ButtonDefaults.outlinedButtonColors(
            containerColor = nova.insetSurface,
            contentColor = MaterialTheme.colorScheme.onSurface
        ),
        border = BorderStroke(1.dp, nova.cardBorder),
        contentPadding = PaddingValues(horizontal = 16.dp, vertical = 10.dp)
    ) {
        if (icon != null) {
            Icon(
                imageVector = icon,
                contentDescription = null,
                modifier = Modifier.size(17.dp)
            )
            Spacer(Modifier.width(7.dp))
        }
        Text(
            text = text,
            style = MaterialTheme.typography.labelLarge,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis
        )
    }
}

/**
 * Compact NOVA action pill (for inline card actions like "Tout voir", "Replanifier", "Décaler").
 */
@Composable
fun NovaCompactPill(
    text: String,
    onClick: () -> Unit,
    inverted: Boolean = false,
    modifier: Modifier = Modifier
) {
    val nova = LocalNovaColors.current
    Surface(
        onClick = onClick,
        modifier = modifier,
        shape = CircleShape,
        color = if (inverted) MaterialTheme.colorScheme.primary else nova.insetSurface,
        border = if (inverted) null else BorderStroke(1.dp, nova.cardBorder)
    ) {
        Text(
            text = text,
            style = MaterialTheme.typography.labelMedium,
            color = if (inverted) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurface,
            modifier = Modifier.padding(horizontal = 14.dp, vertical = 8.dp),
            maxLines = 1
        )
    }
}

/**
 * NOVA-styled pill selector chip replacing generic Material FilterChip.
 */
@Composable
fun NovaFilterPill(
    label: String,
    selected: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    val nova = LocalNovaColors.current
    Surface(
        onClick = onClick,
        modifier = modifier,
        shape = CircleShape,
        color = if (selected) MaterialTheme.colorScheme.primary else nova.insetSurface,
        border = if (selected) null else BorderStroke(1.dp, nova.cardBorder)
    ) {
        Text(
            text = label,
            style = MaterialTheme.typography.labelSmall,
            color = if (selected) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.padding(horizontal = 13.dp, vertical = 8.dp),
            maxLines = 1
        )
    }
}

@Composable
fun novaInputColors(): TextFieldColors {
    val nova = LocalNovaColors.current
    return OutlinedTextFieldDefaults.colors(
        focusedContainerColor = nova.insetSurface,
        unfocusedContainerColor = nova.insetSurface,
        focusedBorderColor = MaterialTheme.colorScheme.onSurfaceVariant,
        unfocusedBorderColor = nova.cardBorder,
        focusedTextColor = MaterialTheme.colorScheme.onSurface,
        unfocusedTextColor = MaterialTheme.colorScheme.onSurface,
        focusedLabelColor = MaterialTheme.colorScheme.onSurfaceVariant,
        unfocusedLabelColor = MaterialTheme.colorScheme.onSurfaceVariant
    )
}

@Composable
fun categoryColor(category: WorkCategory): Color {
    val nova = LocalNovaColors.current
    return when (category) {
        WorkCategory.EPITECH -> nova.epitechColor
        WorkCategory.APPRENTISSAGE -> nova.learningColor
        WorkCategory.PROJETS -> nova.projectColor
        WorkCategory.CANDIDATURES -> nova.applicationColor
        WorkCategory.ENTRETIENS -> nova.interviewColor
        WorkCategory.PERSONNEL -> nova.personalColor
    }
}

@Composable
fun NovaCategoryBadge(
    category: WorkCategory,
    modifier: Modifier = Modifier
) {
    val nova = LocalNovaColors.current
    val tint = categoryColor(category)
    Surface(
        modifier = modifier,
        shape = CircleShape,
        color = nova.elevatedSurface.copy(alpha = 0.7f),
        border = BorderStroke(1.dp, nova.cardBorder)
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Box(
                modifier = Modifier
                    .size(6.dp)
                    .clip(CircleShape)
                    .background(tint)
            )
            Spacer(Modifier.width(6.dp))
            Text(
                text = category.label,
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                maxLines = 1
            )
        }
    }
}

@Composable
fun NovaPriorityBadge(priority: TaskPriority, modifier: Modifier = Modifier) {
    val nova = LocalNovaColors.current
    val (tint, bg) = when (priority) {
        TaskPriority.BASSE -> MaterialTheme.colorScheme.onSurfaceVariant to nova.elevatedSurface.copy(alpha = 0.6f)
        TaskPriority.NORMALE -> MaterialTheme.colorScheme.onSurface to nova.elevatedSurface
        TaskPriority.HAUTE -> nova.warning to nova.warningBg
        TaskPriority.URGENTE -> nova.danger to nova.dangerBg
    }
    Surface(
        modifier = modifier,
        shape = CircleShape,
        color = bg,
        border = BorderStroke(1.dp, tint.copy(alpha = 0.28f))
    ) {
        Text(
            text = priority.label,
            style = MaterialTheme.typography.labelSmall,
            color = tint,
            modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
        )
    }
}

@Composable
fun NovaStatusChip(
    label: String,
    tint: Color,
    bgColor: Color = tint.copy(alpha = 0.14f),
    modifier: Modifier = Modifier
) {
    Surface(
        modifier = modifier,
        shape = CircleShape,
        color = bgColor,
        border = BorderStroke(1.dp, tint.copy(alpha = 0.25f))
    ) {
        Text(
            text = label,
            style = MaterialTheme.typography.labelSmall.tabularNumbers(),
            color = tint,
            modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp),
            maxLines = 1
        )
    }
}

@Composable
fun taskStatusColor(status: TaskStatus): Color {
    val nova = LocalNovaColors.current
    return when (status) {
        TaskStatus.A_FAIRE -> MaterialTheme.colorScheme.onSurfaceVariant
        TaskStatus.EN_COURS -> MaterialTheme.colorScheme.onSurface
        TaskStatus.EN_REVISION -> nova.warning
        TaskStatus.TERMINEE -> nova.success
    }
}

@Composable
fun applicationStatusColor(status: ApplicationStatus): Color {
    val nova = LocalNovaColors.current
    return when (status) {
        ApplicationStatus.A_RECHERCHER -> MaterialTheme.colorScheme.onSurfaceVariant
        ApplicationStatus.A_PREPARER -> nova.projectColor
        ApplicationStatus.CANDIDATURE_ENVOYEE -> MaterialTheme.colorScheme.onSurface
        ApplicationStatus.RELANCE_NECESSAIRE -> nova.warning
        ApplicationStatus.ENTRETIEN_PREVU -> nova.learningColor
        ApplicationStatus.EN_ATTENTE -> MaterialTheme.colorScheme.onSurfaceVariant
        ApplicationStatus.ACCEPTEE -> nova.success
        ApplicationStatus.REFUSEE -> nova.danger
    }
}

@Composable
fun NovaProgressBar(
    progressPercent: Int,
    modifier: Modifier = Modifier,
    color: Color = MaterialTheme.colorScheme.primary
) {
    val nova = LocalNovaColors.current
    val animatedProgress by animateFloatAsState(
        targetValue = (progressPercent.coerceIn(0, 100) / 100f),
        animationSpec = tween(durationMillis = 350),
        label = "nova_progress"
    )
    LinearProgressIndicator(
        progress = { animatedProgress },
        modifier = modifier
            .fillMaxWidth()
            .height(6.dp)
            .clip(CircleShape),
        color = color,
        trackColor = nova.elevatedSurface,
        strokeCap = StrokeCap.Round
    )
}

/**
 * NOVA KPI Metric Card — supports inverted Hero Card mode (pure white in dark mode, charcoal in light mode)
 * exactly matching NOVA's "Progression du jour 43 %" card.
 */
@Composable
fun NovaMetricTile(
    label: String,
    value: String,
    supporting: String? = null,
    isHeroInverted: Boolean = false,
    accent: Color = MaterialTheme.colorScheme.onSurface,
    modifier: Modifier = Modifier
) {
    val nova = LocalNovaColors.current
    val containerColor = if (isHeroInverted) nova.heroCardBackground else nova.cardSurface
    val titleColor = if (isHeroInverted) nova.heroCardSubtle else MaterialTheme.colorScheme.onSurfaceVariant
    val valueColor = if (isHeroInverted) nova.heroCardContent else accent
    val borderColor = if (isHeroInverted) nova.heroCardBackground else nova.cardBorder

    NovaCard(
        modifier = modifier,
        containerColor = containerColor,
        borderColor = borderColor,
        contentPadding = PaddingValues(18.dp)
    ) {
        Text(
            text = label,
            style = MaterialTheme.typography.labelMedium,
            color = titleColor,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis
        )
        Spacer(Modifier.height(8.dp))
        Text(
            text = value,
            style = MaterialTheme.typography.headlineLarge.tabularNumbers().copy(
                fontWeight = FontWeight.Bold
            ),
            color = valueColor,
            maxLines = 1
        )
        if (!supporting.isNullOrBlank()) {
            Spacer(Modifier.height(6.dp))
            Text(
                text = supporting,
                style = MaterialTheme.typography.bodySmall,
                color = titleColor,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
        }
    }
}

@Composable
fun NovaEmptyState(
    icon: ImageVector,
    title: String,
    description: String,
    actionLabel: String? = null,
    onAction: (() -> Unit)? = null,
    modifier: Modifier = Modifier
) {
    val nova = LocalNovaColors.current
    NovaCard(
        modifier = modifier.fillMaxWidth(),
        contentPadding = PaddingValues(24.dp)
    ) {
        Column(
            modifier = Modifier.fillMaxWidth(),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Surface(
                shape = CircleShape,
                color = nova.elevatedSurface,
                border = BorderStroke(1.dp, nova.cardBorder),
                modifier = Modifier.size(48.dp)
            ) {
                Box(contentAlignment = Alignment.Center) {
                    Icon(
                        imageVector = icon,
                        contentDescription = null,
                        tint = MaterialTheme.colorScheme.onSurface,
                        modifier = Modifier.size(22.dp)
                    )
                }
            }
            Spacer(Modifier.height(12.dp))
            Text(
                text = title,
                style = MaterialTheme.typography.titleMedium,
                color = MaterialTheme.colorScheme.onSurface,
                textAlign = TextAlign.Center
            )
            Spacer(Modifier.height(4.dp))
            Text(
                text = description,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                textAlign = TextAlign.Center
            )
            if (actionLabel != null && onAction != null) {
                Spacer(Modifier.height(16.dp))
                NovaPillButton(text = actionLabel, onClick = onAction)
            }
        }
    }
}
