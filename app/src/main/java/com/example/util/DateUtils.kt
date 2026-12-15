package com.example.util

import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale
import java.util.concurrent.TimeUnit

object DateUtils {
    private val localeFr = Locale.FRANCE

    fun dateMillis(year: Int, month1Based: Int, day: Int, hour: Int = 9, minute: Int = 0): Long {
        val cal = Calendar.getInstance()
        cal.set(year, month1Based - 1, day, hour, minute, 0)
        cal.set(Calendar.MILLISECOND, 0)
        return cal.timeInMillis
    }

    fun startOfDay(millis: Long = System.currentTimeMillis()): Long {
        val cal = Calendar.getInstance()
        cal.timeInMillis = millis
        cal.set(Calendar.HOUR_OF_DAY, 0)
        cal.set(Calendar.MINUTE, 0)
        cal.set(Calendar.SECOND, 0)
        cal.set(Calendar.MILLISECOND, 0)
        return cal.timeInMillis
    }

    fun endOfDay(millis: Long = System.currentTimeMillis()): Long {
        val cal = Calendar.getInstance()
        cal.timeInMillis = millis
        cal.set(Calendar.HOUR_OF_DAY, 23)
        cal.set(Calendar.MINUTE, 59)
        cal.set(Calendar.SECOND, 59)
        cal.set(Calendar.MILLISECOND, 999)
        return cal.timeInMillis
    }

    fun addDays(millis: Long, days: Int): Long {
        val cal = Calendar.getInstance()
        cal.timeInMillis = millis
        cal.add(Calendar.DAY_OF_YEAR, days)
        return cal.timeInMillis
    }

    fun startOfWeek(millis: Long = System.currentTimeMillis()): Long {
        val cal = Calendar.getInstance()
        cal.timeInMillis = millis
        cal.firstDayOfWeek = Calendar.MONDAY
        cal.set(Calendar.DAY_OF_WEEK, Calendar.MONDAY)
        return startOfDay(cal.timeInMillis)
    }

    fun daysUntilJune2027(nowMillis: Long = System.currentTimeMillis()): Int {
        val target = dateMillis(2027, 6, 1, 9, 0)
        val diff = target - startOfDay(nowMillis)
        return TimeUnit.MILLISECONDS.toDays(diff).toInt().coerceAtLeast(0)
    }

    fun formatShortDate(millis: Long): String {
        val fmt = SimpleDateFormat("dd MMM yyyy", localeFr)
        return fmt.format(Date(millis))
    }

    fun formatDayMonth(millis: Long): String {
        val fmt = SimpleDateFormat("EEE dd MMM", localeFr)
        return fmt.format(Date(millis)).replaceFirstChar { it.uppercase() }
    }

    fun formatTime(millis: Long): String {
        val fmt = SimpleDateFormat("HH:mm", localeFr)
        return fmt.format(Date(millis))
    }

    fun formatDateTime(millis: Long): String {
        val fmt = SimpleDateFormat("dd MMM · HH:mm", localeFr)
        return fmt.format(Date(millis))
    }

    fun formatMonthYear(millis: Long): String {
        val fmt = SimpleDateFormat("MMMM yyyy", localeFr)
        return fmt.format(Date(millis)).replaceFirstChar { it.uppercase() }
    }

    fun weekLabel(millis: Long = System.currentTimeMillis()): String {
        val cal = Calendar.getInstance()
        cal.timeInMillis = millis
        cal.firstDayOfWeek = Calendar.MONDAY
        val week = cal.get(Calendar.WEEK_OF_YEAR)
        val year = cal.get(Calendar.YEAR)
        return "S$week · $year"
    }

    fun isSameDay(a: Long, b: Long): Boolean {
        val ca = Calendar.getInstance().apply { timeInMillis = a }
        val cb = Calendar.getInstance().apply { timeInMillis = b }
        return ca.get(Calendar.YEAR) == cb.get(Calendar.YEAR) &&
            ca.get(Calendar.DAY_OF_YEAR) == cb.get(Calendar.DAY_OF_YEAR)
    }
}
