package com.example.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp

@Immutable
data class NovaExtendedColors(
    val isDark: Boolean,
    val sidebarBackground: Color,
    val cardSurface: Color,
    val insetSurface: Color,
    val elevatedSurface: Color,
    val cardBorder: Color,
    val insetBorder: Color,
    val heroCardBackground: Color,
    val heroCardContent: Color,
    val heroCardSubtle: Color,
    val success: Color,
    val successBg: Color,
    val warning: Color,
    val warningBg: Color,
    val danger: Color,
    val dangerBg: Color,
    val epitechColor: Color,
    val learningColor: Color,
    val projectColor: Color,
    val applicationColor: Color,
    val interviewColor: Color,
    val personalColor: Color
)

val LocalNovaColors = staticCompositionLocalOf {
    NovaExtendedColors(
        isDark = true,
        sidebarBackground = NovaDarkSidebar,
        cardSurface = NovaDarkCard,
        insetSurface = NovaDarkInset,
        elevatedSurface = NovaDarkElevated,
        cardBorder = NovaDarkBorder,
        insetBorder = NovaDarkBorderSubtle,
        heroCardBackground = NovaPureWhite,
        heroCardContent = NovaCharcoalInk,
        heroCardSubtle = NovaLightTextSecondary,
        success = NovaSuccessDark,
        successBg = NovaSuccessBgDark,
        warning = NovaWarningDark,
        warningBg = NovaWarningBgDark,
        danger = NovaDangerDark,
        dangerBg = NovaDangerBgDark,
        epitechColor = CatEpitechDark,
        learningColor = CatLearningDark,
        projectColor = CatProjectDark,
        applicationColor = CatApplicationDark,
        interviewColor = CatInterviewDark,
        personalColor = CatPersonalDark
    )
}

private val LightNovaExtended = NovaExtendedColors(
    isDark = false,
    sidebarBackground = NovaLightSidebar,
    cardSurface = NovaLightCard,
    insetSurface = NovaLightInset,
    elevatedSurface = NovaLightElevated,
    cardBorder = NovaLightBorder,
    insetBorder = NovaLightBorderSubtle,
    heroCardBackground = NovaCharcoalSurface,
    heroCardContent = NovaPureWhite,
    heroCardSubtle = Color(0xFFB4BCC8),
    success = NovaSuccessLight,
    successBg = NovaSuccessBgLight,
    warning = NovaWarningLight,
    warningBg = NovaWarningBgLight,
    danger = NovaDangerLight,
    dangerBg = NovaDangerBgLight,
    epitechColor = CatEpitechLight,
    learningColor = CatLearningLight,
    projectColor = CatProjectLight,
    applicationColor = CatApplicationLight,
    interviewColor = CatInterviewLight,
    personalColor = CatPersonalLight
)

private val DarkNovaExtended = NovaExtendedColors(
    isDark = true,
    sidebarBackground = NovaDarkSidebar,
    cardSurface = NovaDarkCard,
    insetSurface = NovaDarkInset,
    elevatedSurface = NovaDarkElevated,
    cardBorder = NovaDarkBorder,
    insetBorder = NovaDarkBorderSubtle,
    heroCardBackground = NovaPureWhite,
    heroCardContent = NovaCharcoalInk,
    heroCardSubtle = NovaLightTextSecondary,
    success = NovaSuccessDark,
    successBg = NovaSuccessBgDark,
    warning = NovaWarningDark,
    warningBg = NovaWarningBgDark,
    danger = NovaDangerDark,
    dangerBg = NovaDangerBgDark,
    epitechColor = CatEpitechDark,
    learningColor = CatLearningDark,
    projectColor = CatProjectDark,
    applicationColor = CatApplicationDark,
    interviewColor = CatInterviewDark,
    personalColor = CatPersonalDark
)

// Primary = crisp white pill in dark mode, charcoal pill in light mode (true NOVA contrast!)
private val NovaDarkColorScheme = darkColorScheme(
    primary = NovaPureWhite,
    onPrimary = NovaCharcoalInk,
    primaryContainer = NovaPureWhite,
    onPrimaryContainer = NovaCharcoalInk,
    secondary = NovaDarkElevated,
    onSecondary = NovaDarkTextPrimary,
    secondaryContainer = NovaDarkElevated,
    onSecondaryContainer = NovaDarkTextPrimary,
    tertiary = NovaDarkTextSecondary,
    onTertiary = NovaCharcoalInk,
    background = NovaDarkCanvas,
    onBackground = NovaDarkTextPrimary,
    surface = NovaDarkCard,
    onSurface = NovaDarkTextPrimary,
    surfaceVariant = NovaDarkElevated,
    onSurfaceVariant = NovaDarkTextSecondary,
    surfaceContainerLowest = NovaDarkCanvas,
    surfaceContainerLow = NovaDarkInset,
    surfaceContainer = NovaDarkInset,
    surfaceContainerHigh = NovaDarkElevated,
    outline = NovaDarkBorder,
    outlineVariant = NovaDarkBorderSubtle,
    error = NovaDangerDark,
    onError = NovaCharcoalInk
)

private val NovaLightColorScheme = lightColorScheme(
    primary = NovaCharcoalInk,
    onPrimary = NovaPureWhite,
    primaryContainer = NovaCharcoalInk,
    onPrimaryContainer = NovaPureWhite,
    secondary = NovaLightElevated,
    onSecondary = NovaLightTextPrimary,
    secondaryContainer = NovaLightElevated,
    onSecondaryContainer = NovaLightTextPrimary,
    tertiary = NovaLightTextSecondary,
    onTertiary = NovaPureWhite,
    background = NovaLightCanvas,
    onBackground = NovaLightTextPrimary,
    surface = NovaLightCard,
    onSurface = NovaLightTextPrimary,
    surfaceVariant = NovaLightElevated,
    onSurfaceVariant = NovaLightTextSecondary,
    surfaceContainerLowest = NovaPureWhite,
    surfaceContainerLow = NovaLightInset,
    surfaceContainer = NovaLightInset,
    surfaceContainerHigh = NovaLightElevated,
    outline = NovaLightBorder,
    outlineVariant = NovaLightBorderSubtle,
    error = NovaDangerLight,
    onError = NovaPureWhite
)

val NovaShapes = Shapes(
    extraSmall = RoundedCornerShape(10.dp),
    small = RoundedCornerShape(14.dp),
    medium = RoundedCornerShape(18.dp),
    large = RoundedCornerShape(22.dp),
    extraLarge = RoundedCornerShape(28.dp)
)

enum class ThemeMode {
    SYSTEM, LIGHT, DARK
}

@Composable
fun Roadmap2027Theme(
    themeMode: ThemeMode = ThemeMode.SYSTEM,
    content: @Composable () -> Unit
) {
    val darkTheme = when (themeMode) {
        ThemeMode.SYSTEM -> isSystemInDarkTheme()
        ThemeMode.LIGHT -> false
        ThemeMode.DARK -> true
    }

    val colorScheme = if (darkTheme) NovaDarkColorScheme else NovaLightColorScheme
    val extendedColors = if (darkTheme) DarkNovaExtended else LightNovaExtended

    CompositionLocalProvider(LocalNovaColors provides extendedColors) {
        MaterialTheme(
            colorScheme = colorScheme,
            typography = NovaTypography,
            shapes = NovaShapes,
            content = content
        )
    }
}
