package com.example.ai

import android.util.Log
import com.example.data.model.TaskPriority
import com.example.data.model.WorkCategory
import com.google.firebase.Firebase
import com.google.firebase.ai.GenerativeModel
import com.google.firebase.ai.ai
import com.google.firebase.ai.type.Content
import com.google.firebase.ai.type.QuotaExceededException
import com.google.firebase.ai.type.RequestTimeoutException
import com.google.firebase.ai.type.Schema
import com.google.firebase.ai.type.ServerException
import com.google.firebase.ai.type.ThinkingLevel
import com.google.firebase.ai.type.content
import com.google.firebase.ai.type.generationConfig
import com.google.firebase.ai.type.thinkingConfig
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.TimeoutCancellationException
import kotlinx.coroutines.currentCoroutineContext
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.withTimeout
import org.json.JSONObject

private const val TAG = "FirebaseGeminiAi"
private const val PRIMARY_TIMEOUT_MS = 25_000L
private const val FALLBACK_TIMEOUT_MS = 35_000L

private val TRANSIENT_HTTP_STATUS_REGEX = Regex("\\b(?:429|503|504)\\b")
private val NON_TRANSIENT_HTTP_STATUS_REGEX = Regex("\\b(?:400|401|403)\\b")
private val TRANSIENT_SERVER_ERROR_PHRASES = listOf(
    "unavailable",
    "overloaded",
    "high demand",
    "resource exhausted",
    "resource_exhausted",
    "quota",
    "rate limit",
    "too many requests",
    "deadline exceeded",
)

class FirebaseGeminiAiProvider(
    private val hasUserConsent: () -> Boolean
) : AiProvider {

    override val providerName: String = "Gemini Cloud (Firebase AI)"

    private fun buildModel(
        modelName: String,
        level: ThinkingLevel,
        systemPrompt: String? = null
    ): GenerativeModel = Firebase.ai.generativeModel(
        modelName = modelName,
        generationConfig = generationConfig {
            thinkingConfig = thinkingConfig {
                thinkingLevel = level
            }
        },
        systemInstruction = systemPrompt?.let { content { text(it) } }
    )

    private val taskPlanSchema = Schema.obj(
        properties = mapOf(
            "summary" to Schema.string(description = "Résumé de la proposition en français"),
            "tasks" to Schema.array(
                items = Schema.obj(
                    properties = mapOf(
                        "title" to Schema.string(description = "Titre court de la tâche"),
                        "description" to Schema.string(description = "Description concrète"),
                        "category" to Schema.enumeration(
                            values = WorkCategory.entries.map { it.name },
                            description = "Catégorie de travail"
                        ),
                        "priority" to Schema.enumeration(
                            values = TaskPriority.entries.map { it.name },
                            description = "Priorité"
                        ),
                        "estimatedMinutes" to Schema.integer(description = "Durée estimée en minutes")
                    )
                ),
                description = "Liste des sous-tâches proposées à valider par l'utilisateur"
            )
        )
    )

    private fun buildTaskPlanModel(
        modelName: String,
        level: ThinkingLevel
    ): GenerativeModel = Firebase.ai.generativeModel(
        modelName = modelName,
        generationConfig = generationConfig {
            responseMimeType = "application/json"
            responseSchema = taskPlanSchema
            maxOutputTokens = 4096
            thinkingConfig = thinkingConfig {
                thinkingLevel = level
            }
        }
    )

    private val primaryTaskPlanModel by lazy {
        buildTaskPlanModel("gemini-4-hydrogen", ThinkingLevel.LOW)
    }

    private val fallbackTaskPlanModel by lazy {
        buildTaskPlanModel("gemini-3.5-flash-lite", ThinkingLevel.MINIMAL)
    }

    private val primaryProbeModel by lazy {
        buildModel("gemini-3.5-flash-lite", ThinkingLevel.MINIMAL)
    }

    override suspend fun checkAvailability(): AiConnectionStatus {
        if (!hasUserConsent()) {
            return AiConnectionStatus.CloudConsentRequired
        }
        // Verify model handle can be initialized cleanly without transmitting user data
        return runCatching {
            primaryProbeModel
            AiConnectionStatus.Connected(
                providerLabel = "Gemini Cloud (gemini-4-hydrogen)",
                availableModels = listOf("gemini-4-hydrogen", "gemini-3.5-flash-lite")
            )
        }.getOrElse { e ->
            Log.e(TAG, "Gemini initialization error", e)
            AiConnectionStatus.Unavailable(e.localizedMessage ?: "Firebase AI indisponible")
        }
    }

    private fun isTransientAiFailure(e: Exception): Boolean {
        if (e is RequestTimeoutException || e is QuotaExceededException) {
            return true
        }
        if (e is ServerException) {
            val message = e.message.orEmpty().lowercase()
            if ("app check" in message || NON_TRANSIENT_HTTP_STATUS_REGEX.containsMatchIn(message)) {
                return false
            }
            return TRANSIENT_HTTP_STATUS_REGEX.containsMatchIn(message) ||
                TRANSIENT_SERVER_ERROR_PHRASES.any { phrase -> phrase in message }
        }
        return false
    }

    private suspend fun <T> runWithFallback(
        primary: GenerativeModel,
        fallback: GenerativeModel,
        block: suspend (GenerativeModel) -> T
    ): T {
        try {
            return withTimeout(PRIMARY_TIMEOUT_MS) { block(primary) }
        } catch (e: TimeoutCancellationException) {
            currentCoroutineContext().ensureActive()
            Log.w(TAG, "Primary Gemini model timed out after ${PRIMARY_TIMEOUT_MS}ms; falling back", e)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            if (!isTransientAiFailure(e)) throw e
            Log.w(TAG, "Primary Gemini model hit transient failure; falling back", e)
        }
        return withTimeout(FALLBACK_TIMEOUT_MS) { block(fallback) }
    }

    override fun streamChat(
        systemPrompt: String,
        history: List<Pair<String, String>>,
        userMessage: String
    ): Flow<String> = flow {
        if (!hasUserConsent()) {
            throw IllegalStateException(
                "Le mode Cloud Gemini nécessite votre autorisation explicite dans les paramètres IA."
            )
        }
        val primary = buildModel("gemini-4-hydrogen", ThinkingLevel.LOW, systemPrompt)
        val fallback = buildModel("gemini-3.5-flash-lite", ThinkingLevel.MINIMAL, systemPrompt)

        val chatHistory: List<Content> = history.takeLast(10).map { (role, text) ->
            val mappedRole = if (role == "assistant") "model" else "user"
            content(mappedRole) { text(text) }
        }

        val accumulated = StringBuilder()
        runWithFallback(primary, fallback) { model ->
            accumulated.clear()
            val chat = model.startChat(history = chatHistory)
            chat.sendMessageStream(userMessage).collect { chunk ->
                val delta = chunk.text
                if (!delta.isNullOrEmpty()) {
                    accumulated.append(delta)
                    emit(accumulated.toString())
                }
            }
            accumulated.toString()
        }
        if (accumulated.isBlank()) {
            throw IllegalStateException("Gemini a retourné une réponse vide.")
        }
    }

    suspend fun generateStructuredTaskBreakdown(
        goalPrompt: String,
        contextSummary: String
    ): ProposedAiAction.CreateTasks {
        if (!hasUserConsent()) {
            throw IllegalStateException(
                "Le mode Cloud Gemini nécessite votre autorisation explicite dans les paramètres IA."
            )
        }
        val prompt = """
            Contexte utilisateur Roadmap 2027 (stage informatique juin 2027) :
            $contextSummary
            
            Décompose l'objectif suivant en 3 à 5 tâches concrètes et réalistes pour ce planning :
            "$goalPrompt"
        """.trimIndent()

        val rawJson = runWithFallback(primaryTaskPlanModel, fallbackTaskPlanModel) { model ->
            val buffer = StringBuilder()
            model.generateContentStream(prompt).collect { chunk ->
                buffer.append(chunk.text.orEmpty())
            }
            buffer.toString()
        }

        if (rawJson.isBlank()) {
            throw IllegalStateException("Réponse structurée vide.")
        }
        val json = JSONObject(rawJson)
        val summary = json.optString("summary", "Proposition de découpage en tâches")
        val tasksArr = json.getJSONArray("tasks")
        val items = buildList {
            for (i in 0 until tasksArr.length()) {
                val obj = tasksArr.getJSONObject(i)
                add(
                    ProposedTaskItem(
                        title = obj.getString("title"),
                        description = obj.optString("description"),
                        category = runCatching { WorkCategory.valueOf(obj.getString("category")) }
                            .getOrDefault(WorkCategory.APPRENTISSAGE),
                        priority = runCatching { TaskPriority.valueOf(obj.getString("priority")) }
                            .getOrDefault(TaskPriority.NORMALE),
                        estimatedMinutes = obj.optInt("estimatedMinutes", 45).coerceIn(15, 240)
                    )
                )
            }
        }
        return ProposedAiAction.CreateTasks(summary = summary, tasks = items)
    }
}
