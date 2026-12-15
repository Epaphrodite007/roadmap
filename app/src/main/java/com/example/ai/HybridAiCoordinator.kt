package com.example.ai

import com.example.data.local.UserSettings
import com.example.data.model.AiProviderMode
import kotlinx.coroutines.flow.Flow

class HybridAiCoordinator(
    private val settingsProvider: () -> UserSettings
) {
    private val ollamaProvider = OllamaAiProvider(
        baseUrlProvider = { settingsProvider().ollamaBaseUrl },
        modelProvider = { settingsProvider().ollamaModel }
    )

    private val geminiProvider = FirebaseGeminiAiProvider(
        hasUserConsent = {
            val s = settingsProvider()
            s.aiProviderMode == AiProviderMode.GEMINI_CLOUD && s.cloudAiConsentGranted
        }
    )

    fun activeProvider(): AiProvider {
        return when (settingsProvider().aiProviderMode) {
            AiProviderMode.OLLAMA_LOCAL -> ollamaProvider
            AiProviderMode.GEMINI_CLOUD -> geminiProvider
        }
    }

    suspend fun checkStatus(): AiConnectionStatus {
        return activeProvider().checkAvailability()
    }

    fun streamAssistantResponse(
        contextSummary: String,
        history: List<Pair<String, String>>,
        userMessage: String
    ): Flow<String> {
        val systemPrompt = """
            Tu es l'assistant stratégique de Roadmap 2027 pour un étudiant Epitech préparant un stage informatique en France pour juin 2027 (durée 4 à 5 mois, fin au plus tard décembre 2027).
            Règles strictes :
            - Réponds en français, de manière claire, structurée, concise et actionnable.
            - Tiens compte des matinées Epitech (deadlines fermes) et des créneaux personnels en soirée.
            - Ne prétends jamais avoir modifié le calendrier ou supprimé des tâches : propose toujours des actions que l'utilisateur devra valider.
            - Appuie-toi uniquement sur le contexte réel ci-dessous sans inventer de données.

            Contexte actuel :
            $contextSummary
        """.trimIndent()

        return activeProvider().streamChat(
            systemPrompt = systemPrompt,
            history = history,
            userMessage = userMessage
        )
    }

    suspend fun proposeTaskBreakdown(
        goalText: String,
        contextSummary: String
    ): ProposedAiAction.CreateTasks? {
        val s = settingsProvider()
        return if (s.aiProviderMode == AiProviderMode.GEMINI_CLOUD && s.cloudAiConsentGranted) {
            geminiProvider.generateStructuredTaskBreakdown(goalText, contextSummary)
        } else {
            null
        }
    }
}
