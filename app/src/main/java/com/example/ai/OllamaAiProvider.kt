package com.example.ai

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.flowOn
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.io.BufferedReader
import java.io.InputStreamReader
import java.util.concurrent.TimeUnit

class OllamaAiProvider(
    private val baseUrlProvider: () -> String,
    private val modelProvider: () -> String
) : AiProvider {

    override val providerName: String = "Ollama (Local)"

    private val probeClient = OkHttpClient.Builder()
        .connectTimeout(4, TimeUnit.SECONDS)
        .readTimeout(5, TimeUnit.SECONDS)
        .build()

    private val chatClient = OkHttpClient.Builder()
        .connectTimeout(6, TimeUnit.SECONDS)
        .readTimeout(60, TimeUnit.SECONDS)
        .writeTimeout(15, TimeUnit.SECONDS)
        .build()

    private fun normalizedUrl(): String = baseUrlProvider().trim().trimEnd('/')

    override suspend fun checkAvailability(): AiConnectionStatus = withContext(Dispatchers.IO) {
        val url = normalizedUrl()
        if (url.isBlank()) {
            return@withContext AiConnectionStatus.Unavailable("URL Ollama non configurée.")
        }
        try {
            val request = Request.Builder()
                .url("$url/api/tags")
                .get()
                .build()
            probeClient.newCall(request).execute().use { response ->
                if (!response.isSuccessful) {
                    return@withContext AiConnectionStatus.Unavailable(
                        "Serveur Ollama joignable mais erreur HTTP ${response.code}."
                    )
                }
                val body = response.body?.string().orEmpty()
                val json = JSONObject(body)
                val modelsArr = json.optJSONArray("models") ?: JSONArray()
                val models = buildList {
                    for (i in 0 until modelsArr.length()) {
                        val name = modelsArr.optJSONObject(i)?.optString("name").orEmpty()
                        if (name.isNotBlank()) add(name)
                    }
                }
                if (models.isEmpty()) {
                    AiConnectionStatus.Unavailable(
                        "Ollama actif sur $url, mais aucun modèle n'est installé (ex: ollama pull llama3.2)."
                    )
                } else {
                    AiConnectionStatus.Connected(
                        providerLabel = "Ollama local ($url)",
                        availableModels = models
                    )
                }
            }
        } catch (e: Exception) {
            AiConnectionStatus.Unavailable(
                "Ollama hors ligne sur $url (${e.localizedMessage ?: "connexion impossible"})."
            )
        }
    }

    override fun streamChat(
        systemPrompt: String,
        history: List<Pair<String, String>>,
        userMessage: String
    ): Flow<String> = flow {
        val url = normalizedUrl()
        val model = modelProvider().trim()
        if (url.isBlank()) {
            throw IllegalStateException("URL Ollama non configurée dans les paramètres.")
        }
        if (model.isBlank()) {
            throw IllegalStateException(
                "Aucun modèle Ollama sélectionné. Vérifiez la connexion et choisissez un modèle installé dans Paramètres."
            )
        }

        val messages = JSONArray().apply {
            put(JSONObject().put("role", "system").put("content", systemPrompt))
            history.takeLast(10).forEach { (role, text) ->
                put(JSONObject().put("role", role).put("content", text))
            }
            put(JSONObject().put("role", "user").put("content", userMessage))
        }

        val payload = JSONObject()
            .put("model", model)
            .put("stream", true)
            .put("messages", messages)
            .toString()

        val request = Request.Builder()
            .url("$url/api/chat")
            .post(payload.toRequestBody("application/json; charset=utf-8".toMediaType()))
            .build()

        val accumulated = StringBuilder()
        chatClient.newCall(request).execute().use { response ->
            if (!response.isSuccessful) {
                val errBody = response.body?.string().orEmpty()
                throw IllegalStateException("Erreur Ollama HTTP ${response.code}: $errBody")
            }
            val stream = response.body?.byteStream()
                ?: throw IllegalStateException("Réponse vide du serveur Ollama.")

            BufferedReader(InputStreamReader(stream)).use { reader ->
                var line = reader.readLine()
                while (line != null) {
                    if (line.isNotBlank()) {
                        val obj = JSONObject(line)
                        val chunk = obj.optJSONObject("message")?.optString("content").orEmpty()
                        if (chunk.isNotEmpty()) {
                            accumulated.append(chunk)
                            emit(accumulated.toString())
                        }
                        if (obj.optBoolean("done", false)) break
                    }
                    line = reader.readLine()
                }
            }
        }
        if (accumulated.isBlank()) {
            throw IllegalStateException("Le modèle local '$model' n'a retourné aucun texte.")
        }
    }.flowOn(Dispatchers.IO)
}
