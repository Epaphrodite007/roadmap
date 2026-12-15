package com.example.ui.navigation

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.FactCheck
import androidx.compose.material.icons.automirrored.outlined.FactCheck
import androidx.compose.material.icons.filled.Analytics
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.CalendarMonth
import androidx.compose.material.icons.filled.Dashboard
import androidx.compose.material.icons.filled.FolderSpecial
import androidx.compose.material.icons.filled.Route
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.WorkOutline
import androidx.compose.material.icons.outlined.Analytics
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material.icons.outlined.CalendarMonth
import androidx.compose.material.icons.outlined.Dashboard
import androidx.compose.material.icons.outlined.FolderSpecial
import androidx.compose.material.icons.outlined.Route
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material.icons.outlined.WorkOutline
import androidx.compose.ui.graphics.vector.ImageVector

enum class RoadmapDestination(
    val route: String,
    val label: String,
    val shortLabel: String,
    val selectedIcon: ImageVector,
    val unselectedIcon: ImageVector,
    val isPrimaryBottomNav: Boolean = false,
    val isBottomSidebarUtility: Boolean = false
) {
    DASHBOARD(
        route = "dashboard",
        label = "Vue d'ensemble",
        shortLabel = "Accueil",
        selectedIcon = Icons.Filled.Dashboard,
        unselectedIcon = Icons.Outlined.Dashboard,
        isPrimaryBottomNav = true
    ),
    CALENDAR(
        route = "calendar",
        label = "Mon planning",
        shortLabel = "Planning",
        selectedIcon = Icons.Filled.CalendarMonth,
        unselectedIcon = Icons.Outlined.CalendarMonth,
        isPrimaryBottomNav = true
    ),
    TASKS(
        route = "tasks",
        label = "Mes tâches",
        shortLabel = "Tâches",
        selectedIcon = Icons.AutoMirrored.Filled.FactCheck,
        unselectedIcon = Icons.AutoMirrored.Outlined.FactCheck,
        isPrimaryBottomNav = true
    ),
    ROADMAP(
        route = "roadmap",
        label = "Roadmap",
        shortLabel = "Roadmap",
        selectedIcon = Icons.Filled.Route,
        unselectedIcon = Icons.Outlined.Route,
        isPrimaryBottomNav = true
    ),
    PROJECTS(
        route = "projects",
        label = "Project Lab",
        shortLabel = "Projets",
        selectedIcon = Icons.Filled.FolderSpecial,
        unselectedIcon = Icons.Outlined.FolderSpecial
    ),
    APPLICATIONS(
        route = "applications",
        label = "Candidatures",
        shortLabel = "Stage",
        selectedIcon = Icons.Filled.WorkOutline,
        unselectedIcon = Icons.Outlined.WorkOutline
    ),
    ANALYTICS(
        route = "analytics",
        label = "Analyses",
        shortLabel = "Analyses",
        selectedIcon = Icons.Filled.Analytics,
        unselectedIcon = Icons.Outlined.Analytics
    ),
    ASSISTANT(
        route = "assistant",
        label = "Assistant IA",
        shortLabel = "Assistant",
        selectedIcon = Icons.Filled.AutoAwesome,
        unselectedIcon = Icons.Outlined.AutoAwesome
    ),
    SETTINGS(
        route = "settings",
        label = "Paramètres",
        shortLabel = "Réglages",
        selectedIcon = Icons.Filled.Settings,
        unselectedIcon = Icons.Outlined.Settings,
        isBottomSidebarUtility = true
    );

    companion object {
        val mainSidebarItems = entries.filter { !it.isBottomSidebarUtility }
        val bottomSidebarItems = entries.filter { it.isBottomSidebarUtility }
        val mobileBarItems = entries.filter { it.isPrimaryBottomNav }
    }
}
