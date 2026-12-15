package com.example.ai

import com.example.data.model.TaskPriority
import com.example.data.model.WorkCategory
import kotlinx.coroutines.flow.Flow

sealed interface AiConnectionStatus {
    data object Idle : AiConnectionStatus
    data object Checking : AiConnectionStatus
    data class Connected(
        val providerLabel: String,
        val availableModels: List<String> = emptyList()
    ) : AiConnectionStatus
    data class Unavailable(val reason: String) : AiConnectionStatus
    data object CloudConsentRequired : AiConnectionStatus
}

data class ProposedTaskItem(
    val title: String,
    val description: String,
    val category: WorkCategory,
    val priority: TaskPriority,
    val estimatedMinutes: Int
)

sealed interface ProposedAiAction {
    data class CreateTasks(
        val summary: String,
        val tasks: List<ProposedTaskItem>
    ) : ProposedAiAction

    data class ReschedulePersonalTask(
        val taskId: Long,
        val taskTitle: String,
        val newDueMillis: Long,
        val reason: String
    ) : ProposedAiAction
}

interface AiProvider {
    val providerName: String
    suspend fun checkAvailability(): AiConnectionStatus
    fun streamChat(
        systemPrompt: String,
        history: List<Pair<String, String>>,
        userMessage: String
    ): Flow<String>
}
