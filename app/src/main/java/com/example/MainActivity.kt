package com.example

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Apps
import androidx.compose.material.icons.filled.Contrast
import androidx.compose.material.icons.filled.NotificationsNone
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.NavigationRail
import androidx.compose.material3.NavigationRailItem
import androidx.compose.material3.NavigationRailItemDefaults
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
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
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.example.ai.configureAppCheck
import com.example.data.model.TaskEntity
import com.example.data.model.TaskPriority
import com.example.data.model.TaskStatus
import com.example.data.model.WorkCategory
import com.example.ui.components.NovaFilterPill
import com.example.ui.components.novaInputColors
import com.example.ui.navigation.RoadmapDestination
import com.example.ui.screens.AnalyticsScreen
import com.example.ui.screens.ApplicationsScreen
import com.example.ui.screens.AssistantScreen
import com.example.ui.screens.CalendarScreen
import com.example.ui.screens.DashboardScreen
import com.example.ui.screens.ProjectsScreen
import com.example.ui.screens.RoadmapScreen
import com.example.ui.screens.SettingsScreen
import com.example.ui.screens.TasksScreen
import com.example.ui.theme.LocalNovaColors
import com.example.ui.theme.Roadmap2027Theme
import com.example.ui.theme.ThemeMode
import com.example.ui.theme.tabularNumbers
import com.example.ui.viewmodel.RoadmapUiState
import com.example.ui.viewmodel.RoadmapViewModel
import com.example.util.DateUtils

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        // Step 1: Configure Firebase App Check with launch intent before any UI or ViewModel
        configureAppCheck(this, intent)

        enableEdgeToEdge()
        setContent {
            val viewModel: RoadmapViewModel = viewModel()
            val state by viewModel.uiState.collectAsStateWithLifecycle()

            Roadmap2027Theme(themeMode = state.settings.themeMode) {
                Roadmap2027App(viewModel = viewModel)
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun Roadmap2027App(viewModel: RoadmapViewModel) {
    val state by viewModel.uiState.collectAsStateWithLifecycle()
    val feedback by viewModel.feedbackMessage.collectAsStateWithLifecycle()
    val snackbarHostState = remember { SnackbarHostState() }
    val nova = LocalNovaColors.current

    val navController = rememberNavController()
    val backStackEntry by navController.currentBackStackEntryAsState()
    val currentRoute = backStackEntry?.destination?.route ?: RoadmapDestination.DASHBOARD.route
    val currentDestination = RoadmapDestination.entries.find { it.route == currentRoute }
        ?: RoadmapDestination.DASHBOARD

    var showMoreSheet by remember { mutableStateOf(false) }
    var showQuickAddDialog by remember { mutableStateOf(false) }
    var showRemindersDialog by remember { mutableStateOf(false) }

    val activeTaskCount = remember(state.tasks) {
        state.tasks.count { it.status != TaskStatus.TERMINEE }
    }
    val upcomingEventsCount = remember(state.events) {
        state.events.count { !it.isCompleted }
    }
    val remindersCount = remember(state.tasks, state.calendarConflicts) {
        val now = System.currentTimeMillis()
        val overdue = state.tasks.count {
            it.status != TaskStatus.TERMINEE && it.dueDateMillis != null && it.dueDateMillis < DateUtils.startOfDay(now)
        }
        overdue + state.calendarConflicts.size
    }

    val navigateTo: (RoadmapDestination) -> Unit = { dest ->
        if (currentRoute != dest.route) {
            navController.navigate(dest.route) {
                popUpTo(RoadmapDestination.DASHBOARD.route) { saveState = true }
                launchSingleTop = true
                restoreState = true
            }
        }
    }

    val cycleTheme: () -> Unit = {
        val next = when (state.settings.themeMode) {
            ThemeMode.DARK -> ThemeMode.LIGHT
            ThemeMode.LIGHT -> ThemeMode.DARK
            ThemeMode.SYSTEM -> if (nova.isDark) ThemeMode.LIGHT else ThemeMode.DARK
        }
        viewModel.updateSettings { it.copy(themeMode = next) }
    }

    LaunchedEffect(feedback) {
        feedback?.let { msg ->
            snackbarHostState.showSnackbar(msg)
            viewModel.clearFeedback()
        }
    }

    if (currentDestination != RoadmapDestination.DASHBOARD) {
        BackHandler {
            navigateTo(RoadmapDestination.DASHBOARD)
        }
    }

    BoxWithConstraints(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
    ) {
        val isExpandedDesktop = maxWidth >= 840.dp
        val isMediumTablet = maxWidth in 600.dp..839.dp

        Row(modifier = Modifier.fillMaxSize()) {
            if (isExpandedDesktop) {
                NovaSidebar(
                    current = currentDestination,
                    state = state,
                    activeTaskCount = activeTaskCount,
                    upcomingEventsCount = upcomingEventsCount,
                    onSelect = navigateTo
                )
            } else if (isMediumTablet) {
                NovaNavRail(
                    current = currentDestination,
                    onSelect = navigateTo
                )
            }

            Scaffold(
                modifier = Modifier.weight(1f),
                containerColor = MaterialTheme.colorScheme.background,
                snackbarHost = { SnackbarHost(snackbarHostState) },
                contentWindowInsets = WindowInsets(0, 0, 0, 0),
                topBar = {
                    NovaTopBreadcrumbBar(
                        current = currentDestination,
                        isWide = isExpandedDesktop || isMediumTablet,
                        remindersCount = remindersCount,
                        onToggleTheme = cycleTheme,
                        onOpenReminders = { showRemindersDialog = true },
                        onQuickAdd = { showQuickAddDialog = true }
                    )
                },
                bottomBar = {
                    if (!isExpandedDesktop && !isMediumTablet) {
                        NavigationBar(
                            containerColor = nova.sidebarBackground,
                            tonalElevation = 0.dp
                        ) {
                            RoadmapDestination.mobileBarItems.forEach { dest ->
                                val selected = currentDestination == dest
                                NavigationBarItem(
                                    selected = selected,
                                    onClick = { navigateTo(dest) },
                                    colors = NavigationBarItemDefaults.colors(
                                        indicatorColor = MaterialTheme.colorScheme.primary,
                                        selectedIconColor = MaterialTheme.colorScheme.onPrimary,
                                        selectedTextColor = MaterialTheme.colorScheme.onSurface,
                                        unselectedIconColor = MaterialTheme.colorScheme.onSurfaceVariant,
                                        unselectedTextColor = MaterialTheme.colorScheme.onSurfaceVariant
                                    ),
                                    icon = {
                                        Icon(
                                            imageVector = if (selected) dest.selectedIcon else dest.unselectedIcon,
                                            contentDescription = dest.label
                                        )
                                    },
                                    label = {
                                        Text(
                                            text = dest.shortLabel,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis
                                        )
                                    }
                                )
                            }
                            val isMoreActive = currentDestination !in RoadmapDestination.mobileBarItems
                            NavigationBarItem(
                                selected = isMoreActive,
                                onClick = { showMoreSheet = true },
                                colors = NavigationBarItemDefaults.colors(
                                    indicatorColor = MaterialTheme.colorScheme.primary,
                                    selectedIconColor = MaterialTheme.colorScheme.onPrimary,
                                    selectedTextColor = MaterialTheme.colorScheme.onSurface,
                                    unselectedIconColor = MaterialTheme.colorScheme.onSurfaceVariant,
                                    unselectedTextColor = MaterialTheme.colorScheme.onSurfaceVariant
                                ),
                                icon = {
                                    Icon(
                                        imageVector = Icons.Filled.Apps,
                                        contentDescription = "Plus de modules"
                                    )
                                },
                                label = { Text("Plus", maxLines = 1) }
                            )
                        }
                    }
                }
            ) { innerPadding ->
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(innerPadding),
                    contentAlignment = Alignment.TopCenter
                ) {
                    Box(
                        modifier = Modifier
                            .fillMaxSize()
                            .widthIn(max = 1140.dp)
                    ) {
                        NavHost(
                            navController = navController,
                            startDestination = RoadmapDestination.DASHBOARD.route
                        ) {
                            composable(RoadmapDestination.DASHBOARD.route) {
                                DashboardScreen(
                                    state = state,
                                    viewModel = viewModel,
                                    onNavigate = navigateTo,
                                    isWideLayout = isExpandedDesktop || isMediumTablet
                                )
                            }
                            composable(RoadmapDestination.CALENDAR.route) {
                                CalendarScreen(
                                    state = state,
                                    viewModel = viewModel,
                                    isWideLayout = isExpandedDesktop || isMediumTablet
                                )
                            }
                            composable(RoadmapDestination.TASKS.route) {
                                TasksScreen(
                                    state = state,
                                    viewModel = viewModel,
                                    isWideLayout = isExpandedDesktop || isMediumTablet
                                )
                            }
                            composable(RoadmapDestination.ROADMAP.route) {
                                RoadmapScreen(state = state, viewModel = viewModel)
                            }
                            composable(RoadmapDestination.PROJECTS.route) {
                                ProjectsScreen(state = state, viewModel = viewModel)
                            }
                            composable(RoadmapDestination.APPLICATIONS.route) {
                                ApplicationsScreen(state = state, viewModel = viewModel)
                            }
                            composable(RoadmapDestination.ANALYTICS.route) {
                                AnalyticsScreen(state = state, viewModel = viewModel)
                            }
                            composable(RoadmapDestination.ASSISTANT.route) {
                                AssistantScreen(
                                    state = state,
                                    viewModel = viewModel,
                                    onOpenSettings = { navigateTo(RoadmapDestination.SETTINGS) }
                                )
                            }
                            composable(RoadmapDestination.SETTINGS.route) {
                                SettingsScreen(state = state, viewModel = viewModel)
                            }
                        }
                    }
                }
            }
        }
    }

    if (showMoreSheet) {
        ModalBottomSheet(
            onDismissRequest = { showMoreSheet = false },
            containerColor = nova.cardSurface
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .navigationBarsPadding()
                    .padding(horizontal = 20.dp, vertical = 8.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Text("Espaces Roadmap 2027", style = MaterialTheme.typography.titleLarge)
                Spacer(Modifier.height(4.dp))
                listOf(
                    RoadmapDestination.PROJECTS,
                    RoadmapDestination.APPLICATIONS,
                    RoadmapDestination.ANALYTICS,
                    RoadmapDestination.ASSISTANT,
                    RoadmapDestination.SETTINGS
                ).forEach { dest ->
                    val selected = currentDestination == dest
                    Surface(
                        onClick = {
                            showMoreSheet = false
                            navigateTo(dest)
                        },
                        shape = RoundedCornerShape(14.dp),
                        color = if (selected) MaterialTheme.colorScheme.primary else nova.insetSurface,
                        border = if (selected) null else BorderStroke(1.dp, nova.cardBorder),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 16.dp, vertical = 14.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(
                                imageVector = if (selected) dest.selectedIcon else dest.unselectedIcon,
                                contentDescription = null,
                                tint = if (selected) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurface
                            )
                            Spacer(Modifier.width(14.dp))
                            Text(
                                text = dest.label,
                                style = MaterialTheme.typography.titleMedium,
                                color = if (selected) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurface
                            )
                        }
                    }
                }
                Spacer(Modifier.height(16.dp))
            }
        }
    }

    if (showQuickAddDialog) {
        QuickAddTaskModal(
            onDismiss = { showQuickAddDialog = false },
            onSave = { title, category, priority, mins ->
                val now = System.currentTimeMillis()
                viewModel.saveTask(
                    TaskEntity(
                        title = title,
                        category = category,
                        priority = priority,
                        startDateMillis = now,
                        dueDateMillis = DateUtils.endOfDay(now),
                        estimatedMinutes = mins,
                        isMovable = !category.isEpitechWork && priority != TaskPriority.URGENTE
                    )
                )
                showQuickAddDialog = false
            }
        )
    }

    if (showRemindersDialog) {
        RemindersDialog(
            state = state,
            onDismiss = { showRemindersDialog = false },
            onGoToTasks = {
                showRemindersDialog = false
                navigateTo(RoadmapDestination.TASKS)
            },
            onGoToCalendar = {
                showRemindersDialog = false
                navigateTo(RoadmapDestination.CALENDAR)
            }
        )
    }
}

@Composable
private fun NovaTopBreadcrumbBar(
    current: RoadmapDestination,
    isWide: Boolean,
    remindersCount: Int,
    onToggleTheme: () -> Unit,
    onOpenReminders: () -> Unit,
    onQuickAdd: () -> Unit
) {
    val nova = LocalNovaColors.current
    Surface(
        color = MaterialTheme.colorScheme.background
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .statusBarsPadding()
                .padding(horizontal = 20.dp, vertical = 12.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier.weight(1f)
            ) {
                Text(
                    text = "ROADMAP",
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Text(
                    text = "  /  ",
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.6f)
                )
                Text(
                    text = current.label,
                    style = MaterialTheme.typography.titleSmall,
                    color = MaterialTheme.colorScheme.onBackground,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }

            Row(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                if (isWide) {
                    Surface(
                        shape = CircleShape,
                        color = nova.insetSurface,
                        border = BorderStroke(1.dp, nova.cardBorder)
                    ) {
                        Text(
                            text = "${DateUtils.formatShortDate(System.currentTimeMillis())} · Stage 2027",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp)
                        )
                    }
                }

                // Theme Toggle Circle Button (matches NOVA's contrast icon button)
                Surface(
                    onClick = onToggleTheme,
                    shape = CircleShape,
                    color = nova.insetSurface,
                    border = BorderStroke(1.dp, nova.cardBorder),
                    modifier = Modifier
                        .size(38.dp)
                        .testTag("topbar_theme_toggle")
                ) {
                    Box(contentAlignment = Alignment.Center) {
                        Icon(
                            imageVector = Icons.Filled.Contrast,
                            contentDescription = "Basculer thème clair/sombre",
                            tint = MaterialTheme.colorScheme.onSurface,
                            modifier = Modifier.size(18.dp)
                        )
                    }
                }

                // Reminders Pill
                Surface(
                    onClick = onOpenReminders,
                    shape = CircleShape,
                    color = nova.insetSurface,
                    border = BorderStroke(1.dp, nova.cardBorder),
                    modifier = Modifier.testTag("topbar_reminders_btn")
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Filled.NotificationsNone,
                            contentDescription = "Rappels",
                            tint = MaterialTheme.colorScheme.onSurface,
                            modifier = Modifier.size(16.dp)
                        )
                        if (isWide) {
                            Text("Rappels", style = MaterialTheme.typography.labelMedium)
                        }
                        if (remindersCount > 0) {
                            Box(
                                modifier = Modifier
                                    .clip(CircleShape)
                                    .background(nova.elevatedSurface)
                                    .padding(horizontal = 6.dp, vertical = 1.dp)
                            ) {
                                Text(
                                    text = "$remindersCount",
                                    style = MaterialTheme.typography.labelSmall.tabularNumbers(),
                                    color = MaterialTheme.colorScheme.onSurface
                                )
                            }
                        }
                    }
                }

                // + Ajout rapide Inverted Pill Button
                Surface(
                    onClick = onQuickAdd,
                    shape = CircleShape,
                    color = MaterialTheme.colorScheme.primary,
                    modifier = Modifier.testTag("topbar_quick_add_btn")
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 14.dp, vertical = 8.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(4.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Filled.Add,
                            contentDescription = "Ajout rapide",
                            tint = MaterialTheme.colorScheme.onPrimary,
                            modifier = Modifier.size(16.dp)
                        )
                        Text(
                            text = if (isWide) "Ajout rapide" else "Ajout",
                            style = MaterialTheme.typography.labelMedium,
                            color = MaterialTheme.colorScheme.onPrimary
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun NovaSidebar(
    current: RoadmapDestination,
    state: RoadmapUiState,
    activeTaskCount: Int,
    upcomingEventsCount: Int,
    onSelect: (RoadmapDestination) -> Unit
) {
    val nova = LocalNovaColors.current
    val initials = remember(state.settings.profileName) {
        state.settings.profileName
            .split(" ")
            .filter { it.isNotBlank() }
            .take(2)
            .joinToString("") { it.first().uppercase() }
            .ifBlank { "R7" }
    }

    Surface(
        modifier = Modifier
            .width(248.dp)
            .fillMaxHeight(),
        color = nova.sidebarBackground,
        border = BorderStroke(1.dp, nova.cardBorder)
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .statusBarsPadding()
                .navigationBarsPadding()
                .padding(horizontal = 16.dp, vertical = 18.dp)
        ) {
            // NOVA-style Brand Header
            Row(
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier.padding(horizontal = 6.dp)
            ) {
                Surface(
                    shape = CircleShape,
                    color = nova.insetSurface,
                    border = BorderStroke(1.5.dp, MaterialTheme.colorScheme.onSurface),
                    modifier = Modifier.size(28.dp)
                ) {
                    Box(contentAlignment = Alignment.Center) {
                        Text(
                            text = "R",
                            style = MaterialTheme.typography.labelMedium.copy(fontWeight = FontWeight.Bold),
                            color = MaterialTheme.colorScheme.onSurface
                        )
                    }
                }
                Spacer(Modifier.width(10.dp))
                Text(
                    text = "ROADMAP",
                    style = MaterialTheme.typography.titleLarge.copy(fontWeight = FontWeight.Bold),
                    color = MaterialTheme.colorScheme.onSurface
                )
            }

            Spacer(Modifier.height(14.dp))

            // Quick Mode Toggle Pill (matching NOVA's "Perso | Pro / PME" switcher)
            Surface(
                shape = CircleShape,
                color = nova.insetSurface,
                border = BorderStroke(1.dp, nova.cardBorder),
                modifier = Modifier.fillMaxWidth()
            ) {
                Row(
                    modifier = Modifier.padding(3.dp),
                    horizontalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                    val isPrepActive = current in listOf(
                        RoadmapDestination.DASHBOARD,
                        RoadmapDestination.CALENDAR,
                        RoadmapDestination.TASKS,
                        RoadmapDestination.ROADMAP
                    )
                    Surface(
                        onClick = { onSelect(RoadmapDestination.DASHBOARD) },
                        shape = CircleShape,
                        color = if (isPrepActive) MaterialTheme.colorScheme.primary else nova.insetSurface,
                        modifier = Modifier.weight(1f)
                    ) {
                        Text(
                            text = "Prépa",
                            style = MaterialTheme.typography.labelMedium,
                            color = if (isPrepActive) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.padding(vertical = 8.dp, horizontal = 10.dp),
                            maxLines = 1
                        )
                    }
                    Surface(
                        onClick = { onSelect(RoadmapDestination.APPLICATIONS) },
                        shape = CircleShape,
                        color = if (!isPrepActive) MaterialTheme.colorScheme.primary else nova.insetSurface,
                        modifier = Modifier.weight(1f)
                    ) {
                        Text(
                            text = "Stage 2027",
                            style = MaterialTheme.typography.labelMedium,
                            color = if (!isPrepActive) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.padding(vertical = 8.dp, horizontal = 10.dp),
                            maxLines = 1
                        )
                    }
                }
            }

            Spacer(Modifier.height(18.dp))

            Column(
                modifier = Modifier.weight(1f),
                verticalArrangement = Arrangement.spacedBy(4.dp)
            ) {
                RoadmapDestination.mainSidebarItems.forEach { dest ->
                    val badgeCount = when (dest) {
                        RoadmapDestination.CALENDAR -> upcomingEventsCount
                        RoadmapDestination.TASKS -> activeTaskCount
                        RoadmapDestination.ROADMAP -> state.skills.size
                        RoadmapDestination.APPLICATIONS -> state.applications.size
                        else -> 0
                    }
                    SidebarNavItem(
                        dest = dest,
                        selected = current == dest,
                        badgeCount = badgeCount,
                        onClick = { onSelect(dest) }
                    )
                }
            }

            HorizontalDivider(color = nova.insetBorder)
            Spacer(Modifier.height(10.dp))

            RoadmapDestination.bottomSidebarItems.forEach { dest ->
                SidebarNavItem(
                    dest = dest,
                    selected = current == dest,
                    badgeCount = 0,
                    onClick = { onSelect(dest) }
                )
            }

            Spacer(Modifier.height(12.dp))

            // Local Profile Card at bottom of sidebar (like NOVA's bottom user pill)
            Surface(
                onClick = { onSelect(RoadmapDestination.SETTINGS) },
                shape = RoundedCornerShape(16.dp),
                color = nova.insetSurface,
                border = BorderStroke(1.dp, nova.cardBorder),
                modifier = Modifier.fillMaxWidth()
            ) {
                Row(
                    modifier = Modifier.padding(10.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Surface(
                        shape = CircleShape,
                        color = MaterialTheme.colorScheme.primary,
                        modifier = Modifier.size(34.dp)
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            Text(
                                text = initials,
                                style = MaterialTheme.typography.labelMedium.copy(fontWeight = FontWeight.Bold),
                                color = MaterialTheme.colorScheme.onPrimary
                            )
                        }
                    }
                    Spacer(Modifier.width(10.dp))
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = state.settings.profileName,
                            style = MaterialTheme.typography.labelLarge,
                            color = MaterialTheme.colorScheme.onSurface,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                        Text(
                            text = "Stage Juin 2027 · Local",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            maxLines = 1
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun SidebarNavItem(
    dest: RoadmapDestination,
    selected: Boolean,
    badgeCount: Int,
    onClick: () -> Unit
) {
    val nova = LocalNovaColors.current
    Surface(
        onClick = onClick,
        shape = CircleShape,
        color = if (selected) MaterialTheme.colorScheme.primary else nova.sidebarBackground,
        modifier = Modifier.fillMaxWidth()
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 14.dp, vertical = 11.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Icon(
                imageVector = if (selected) dest.selectedIcon else dest.unselectedIcon,
                contentDescription = dest.label,
                tint = if (selected) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.size(18.dp)
            )
            Spacer(Modifier.width(12.dp))
            Text(
                text = dest.label,
                style = MaterialTheme.typography.labelLarge,
                color = if (selected) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.weight(1f),
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
            if (badgeCount > 0) {
                Surface(
                    shape = CircleShape,
                    color = if (selected) MaterialTheme.colorScheme.onPrimary.copy(alpha = 0.14f) else nova.elevatedSurface
                ) {
                    Text(
                        text = "$badgeCount",
                        style = MaterialTheme.typography.labelSmall.tabularNumbers(),
                        color = if (selected) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurfaceVariant,
                        modifier = Modifier.padding(horizontal = 7.dp, vertical = 2.dp)
                    )
                }
            }
        }
    }
}

@Composable
private fun NovaNavRail(
    current: RoadmapDestination,
    onSelect: (RoadmapDestination) -> Unit
) {
    val nova = LocalNovaColors.current
    NavigationRail(
        containerColor = nova.sidebarBackground,
        modifier = Modifier
            .statusBarsPadding()
            .navigationBarsPadding()
    ) {
        Spacer(Modifier.height(8.dp))
        RoadmapDestination.entries.forEach { dest ->
            val selected = current == dest
            NavigationRailItem(
                selected = selected,
                onClick = { onSelect(dest) },
                colors = NavigationRailItemDefaults.colors(
                    indicatorColor = MaterialTheme.colorScheme.primary,
                    selectedIconColor = MaterialTheme.colorScheme.onPrimary,
                    selectedTextColor = MaterialTheme.colorScheme.onSurface,
                    unselectedIconColor = MaterialTheme.colorScheme.onSurfaceVariant,
                    unselectedTextColor = MaterialTheme.colorScheme.onSurfaceVariant
                ),
                icon = {
                    Icon(
                        imageVector = if (selected) dest.selectedIcon else dest.unselectedIcon,
                        contentDescription = dest.label
                    )
                },
                label = { Text(dest.shortLabel, maxLines = 1, overflow = TextOverflow.Ellipsis) }
            )
        }
    }
}

@Composable
private fun QuickAddTaskModal(
    onDismiss: () -> Unit,
    onSave: (String, WorkCategory, TaskPriority, Int) -> Unit
) {
    var title by remember { mutableStateOf("") }
    var category by remember { mutableStateOf(WorkCategory.APPRENTISSAGE) }
    var priority by remember { mutableStateOf(TaskPriority.NORMALE) }
    var minutesText by remember { mutableStateOf("45") }

    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = LocalNovaColors.current.cardSurface,
        title = { Text("Ajout rapide") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                OutlinedTextField(
                    value = title,
                    onValueChange = { title = it },
                    label = { Text("Intitulé de la tâche") },
                    singleLine = true,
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
                            onClick = { category = cat }
                        )
                    }
                }
                Row(
                    modifier = Modifier.horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    TaskPriority.entries.forEach { p ->
                        NovaFilterPill(
                            label = p.label,
                            selected = priority == p,
                            onClick = { priority = p }
                        )
                    }
                }
                OutlinedTextField(
                    value = minutesText,
                    onValueChange = { minutesText = it.filter { ch -> ch.isDigit() } },
                    label = { Text("Durée estimée (minutes)") },
                    singleLine = true,
                    colors = novaInputColors(),
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                )
            }
        },
        confirmButton = {
            TextButton(
                onClick = {
                    onSave(title.trim(), category, priority, (minutesText.toIntOrNull() ?: 45).coerceIn(5, 480))
                },
                enabled = title.isNotBlank()
            ) { Text("Ajouter") }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Annuler") } }
    )
}

@Composable
private fun RemindersDialog(
    state: RoadmapUiState,
    onDismiss: () -> Unit,
    onGoToTasks: () -> Unit,
    onGoToCalendar: () -> Unit
) {
    val now = System.currentTimeMillis()
    val overdue = state.tasks.filter {
        it.status != TaskStatus.TERMINEE && it.dueDateMillis != null && it.dueDateMillis < DateUtils.startOfDay(now)
    }

    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = LocalNovaColors.current.cardSurface,
        title = { Text("Rappels & Vigilance") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(
                    text = "${overdue.size} tâche(s) en retard · ${state.calendarConflicts.size} conflit(s) horaire(s).",
                    style = MaterialTheme.typography.bodyMedium
                )
                overdue.take(4).forEach { t ->
                    Text(
                        text = "• ${t.title}",
                        style = MaterialTheme.typography.bodySmall,
                        color = LocalNovaColors.current.danger
                    )
                }
            }
        },
        confirmButton = {
            TextButton(onClick = onGoToTasks) { Text("Voir tâches") }
        },
        dismissButton = {
            TextButton(onClick = onGoToCalendar) { Text("Planning") }
        }
    )
}
