package io.github.hasanawas.taqwa.widget

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

/** What the app worked out for the coming weeks. src/lib/widget.ts writes it and explains each part. */
internal class Plan(json: JSONObject) {
  class Time(val at: Long, val day: Int, val prayer: Int, val name: String, val clock: String)
  class Prayer(val name: String, val clock: String, val prayed: Boolean)
  class Day(val date: String, val prayers: List<Prayer>)

  private val words = json.getJSONObject("words")
  val look: String = json.getString("look")
  val countdown: Boolean = json.getBoolean("countdown")
  val days = json.getJSONArray("days").map { days, i ->
    val day = days.getJSONObject(i)
    Day(day.getString("date"), day.getJSONArray("prayers").map { list, k ->
      val prayer = list.getJSONArray(k)
      Prayer(prayer.getString(0), prayer.getString(1), prayer.getInt(2) == 1)
    })
  }
  private val times = json.getJSONArray("times").map { times, i ->
    val time = times.getJSONArray(i)
    Time(time.getLong(0), time.getInt(1), time.getInt(2), time.getString(3), time.getString(4))
  }

  fun next(now: Long): Time? = times.firstOrNull { it.at > now }

  /** A sentence of the app, in the language of the app. */
  fun say(word: String, value: String = ""): String = words.getString(word).replace("{}", value)

  companion object {
    private fun <T> JSONArray.map(read: (JSONArray, Int) -> T): List<T> = List(length()) { read(this, it) }

    private fun store(context: Context) = context.getSharedPreferences("taqwa.widget", Context.MODE_PRIVATE)

    fun keep(context: Context, plan: String) = store(context).edit().putString("plan", plan).apply()

    /** The plan the app left here last, or null when there is none that this version can read. */
    fun kept(context: Context): Plan? = store(context).getString("plan", null)?.let {
      try {
        Plan(JSONObject(it))
      } catch (_: Exception) {
        null
      }
    }
  }
}
