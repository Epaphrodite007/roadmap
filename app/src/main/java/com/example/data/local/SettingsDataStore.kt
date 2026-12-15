package com.example.data.local

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.example.data.model.AiProviderMode
import com.example.data.model.CalendarViewMode
import com.example.ui.theme.ThemeMode
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

private val Context.dataStore: DataStore<Preferences> by preferencesDataStore(name = "roadmap2027_prefs")

data class UserSettings(
    val profileName: String = "Candidat Epitech",
    val targetRole: String = "Stage Développeur / Backend / Cybersécurité",
    val targetCity: String = "France",
    val preferredDurationMonths: Int = 5,
    val themeMode: ThemeMode = ThemeMode.SYSTEM,
    val defaultCalendarView: CalendarViewMode = CalendarViewMode.SEMAINE,
    val epitechMorningSlot: String = "09:00 – 12:30",
    val personalEveningSlot: String = "18:30 – 21:00",
    val notificationsEnabled: Boolean = true,
    val aiProviderMode: AiProviderMode = AiProviderMode.OLLAMA_LOCAL,
    val ollamaBaseUrl: String = "http://10.0.2.2:11434",
    val ollamaModel: String = "",
    val cloudAiConsentGranted: Boolean = false
)

class SettingsDataStore(private val context: Context) {
    private object Keys {
        val PROFILE_NAME = stringPreferencesKey("profile_name")
        val TARGET_ROLE = stringPreferencesKey("target_role")
        val TARGET_CITY = stringPreferencesKey("target_city")
        val PREFERRED_DURATION = intPreferencesKey("preferred_duration")
        val THEME_MODE = stringPreferencesKey("theme_mode")
        val CALENDAR_VIEW = stringPreferencesKey("calendar_view")
        val EPITECH_SLOT = stringPreferencesKey("epitech_slot")
        val PERSONAL_SLOT = stringPreferencesKey("personal_slot")
        val NOTIFICATIONS = booleanPreferencesKey("notifications_enabled")
        val AI_PROVIDER = stringPreferencesKey("ai_provider_mode")
        val OLLAMA_URL = stringPreferencesKey("ollama_base_url")
        val OLLAMA_MODEL = stringPreferencesKey("ollama_model")
        val CLOUD_CONSENT = booleanPreferencesKey("cloud_ai_consent")
    }

    val settingsFlow: Flow<UserSettings> = context.dataStore.data.map { prefs ->
        UserSettings(
            profileName = prefs[Keys.PROFILE_NAME] ?: "Candidat Epitech",
            targetRole = prefs[Keys.TARGET_ROLE] ?: "Stage Développeur / Backend / Cybersécurité",
            targetCity = prefs[Keys.TARGET_CITY] ?: "France",
            preferredDurationMonths = prefs[Keys.PREFERRED_DURATION] ?: 5,
            themeMode = runCatching {
                ThemeMode.valueOf(prefs[Keys.THEME_MODE] ?: ThemeMode.SYSTEM.name)
            }.getOrDefault(ThemeMode.SYSTEM),
            defaultCalendarView = runCatching {
                CalendarViewMode.valueOf(prefs[Keys.CALENDAR_VIEW] ?: CalendarViewMode.SEMAINE.name)
            }.getOrDefault(CalendarViewMode.SEMAINE),
            epitechMorningSlot = prefs[Keys.EPITECH_SLOT] ?: "09:00 – 12:30",
            personalEveningSlot = prefs[Keys.PERSONAL_SLOT] ?: "18:30 – 21:00",
            notificationsEnabled = prefs[Keys.NOTIFICATIONS] ?: true,
            aiProviderMode = runCatching {
                AiProviderMode.valueOf(prefs[Keys.AI_PROVIDER] ?: AiProviderMode.OLLAMA_LOCAL.name)
            }.getOrDefault(AiProviderMode.OLLAMA_LOCAL),
            ollamaBaseUrl = prefs[Keys.OLLAMA_URL] ?: "http://10.0.2.2:11434",
            ollamaModel = prefs[Keys.OLLAMA_MODEL] ?: "",
            cloudAiConsentGranted = prefs[Keys.CLOUD_CONSENT] ?: false
        )
    }

    suspend fun updateSettings(transform: (UserSettings) -> UserSettings) {
        context.dataStore.edit { prefs ->
            val current = UserSettings(
                profileName = prefs[Keys.PROFILE_NAME] ?: "Candidat Epitech",
                targetRole = prefs[Keys.TARGET_ROLE] ?: "Stage Développeur / Backend / Cybersécurité",
                targetCity = prefs[Keys.TARGET_CITY] ?: "France",
                preferredDurationMonths = prefs[Keys.PREFERRED_DURATION] ?: 5,
                themeMode = runCatching { ThemeMode.valueOf(prefs[Keys.THEME_MODE] ?: ThemeMode.SYSTEM.name) }.getOrDefault(ThemeMode.SYSTEM),
                defaultCalendarView = runCatching { CalendarViewMode.valueOf(prefs[Keys.CALENDAR_VIEW] ?: CalendarViewMode.SEMAINE.name) }.getOrDefault(CalendarViewMode.SEMAINE),
                epitechMorningSlot = prefs[Keys.EPITECH_SLOT] ?: "09:00 – 12:30",
                personalEveningSlot = prefs[Keys.PERSONAL_SLOT] ?: "18:30 – 21:00",
                notificationsEnabled = prefs[Keys.NOTIFICATIONS] ?: true,
                aiProviderMode = runCatching { AiProviderMode.valueOf(prefs[Keys.AI_PROVIDER] ?: AiProviderMode.OLLAMA_LOCAL.name) }.getOrDefault(AiProviderMode.OLLAMA_LOCAL),
                ollamaBaseUrl = prefs[Keys.OLLAMA_URL] ?: "http://10.0.2.2:11434",
                ollamaModel = prefs[Keys.OLLAMA_MODEL] ?: "",
                cloudAiConsentGranted = prefs[Keys.CLOUD_CONSENT] ?: false
            )
            val updated = transform(current)
            prefs[Keys.PROFILE_NAME] = updated.profileName
            prefs[Keys.TARGET_ROLE] = updated.targetRole
            prefs[Keys.TARGET_CITY] = updated.targetCity
            prefs[Keys.PREFERRED_DURATION] = updated.preferredDurationMonths.coerceIn(4, 6)
            prefs[Keys.THEME_MODE] = updated.themeMode.name
            prefs[Keys.CALENDAR_VIEW] = updated.defaultCalendarView.name
            prefs[Keys.EPITECH_SLOT] = updated.epitechMorningSlot
            prefs[Keys.PERSONAL_SLOT] = updated.personalEveningSlot
            prefs[Keys.NOTIFICATIONS] = updated.notificationsEnabled
            prefs[Keys.AI_PROVIDER] = updated.aiProviderMode.name
            prefs[Keys.OLLAMA_URL] = updated.ollamaBaseUrl
            prefs[Keys.OLLAMA_MODEL] = updated.ollamaModel
            prefs[Keys.CLOUD_CONSENT] = updated.cloudAiConsentGranted
        }
    }
}
