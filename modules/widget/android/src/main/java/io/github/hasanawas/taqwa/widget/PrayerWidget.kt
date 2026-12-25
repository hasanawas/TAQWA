package io.github.hasanawas.taqwa.widget

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.res.Configuration
import android.graphics.Paint
import android.os.Build
import android.os.SystemClock
import android.util.SizeF
import android.util.TypedValue
import android.view.View
import android.widget.RemoteViews
import kotlin.math.max
import kotlin.math.min

/**
 * The widgets on the home screen. Whatever the phone reports (a new widget, another size, a prayer time that
 * came in, a clock that was changed, a restart), the answer is the same: draw them again.
 */
abstract class PrayerWidget : AppWidgetProvider() {
  override fun onReceive(context: Context, intent: Intent) = Widgets.draw(context)
}

/** Begins as a small window with the next prayer. */
class NextWidget : PrayerWidget()

/** Begins as a wide panel with the five prayers. */
class DayWidget : PrayerWidget()

internal object Widgets {
  private const val REQUEST = 1447
  private const val LATE = 10 * 60_000L
  private const val WIDE = 220f

  fun kind(name: String): Class<out PrayerWidget> = if (name == "day") DayWidget::class.java else NextWidget::class.java

  fun draw(context: Context) {
    val manager = AppWidgetManager.getInstance(context) ?: return
    val alarms = context.getSystemService(AlarmManager::class.java)
    val again = PendingIntent.getBroadcast(context, REQUEST, Intent(context, NextWidget::class.java), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    val widgets = listOf(NextWidget::class.java, DayWidget::class.java).flatMap { kind ->
      manager.getAppWidgetIds(ComponentName(context, kind)).map { it to kind }
    }
    val plan = Plan.kept(context)
    val next = plan?.next(System.currentTimeMillis())
    val exact = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarms.canScheduleExactAlarms()
    for ((id, kind) in widgets) manager.updateAppWidget(id, picture(context, manager, id, kind, plan, next, exact))

    // Nobody looks at a phone that is off, so this alarm does not wake it.
    when {
      widgets.isEmpty() || next == null -> alarms.cancel(again)
      exact -> alarms.setExact(AlarmManager.RTC, next.at, again)
      else -> alarms.setWindow(AlarmManager.RTC, next.at, LATE, again)
    }
  }

  /** A widget as it would look now, for the question whether to add it. */
  fun sample(context: Context, kind: Class<out PrayerWidget>): RemoteViews {
    val plan = Plan.kept(context)
    return picture(context, usual(kind), plan, plan?.next(System.currentTimeMillis()), true)
  }

  private fun usual(kind: Class<out PrayerWidget>) = if (kind == DayWidget::class.java) SizeF(320f, 140f) else SizeF(150f, 160f)

  private fun picture(context: Context, manager: AppWidgetManager, id: Int, kind: Class<out PrayerWidget>, plan: Plan?, next: Plan.Time?, exact: Boolean): RemoteViews {
    val options = manager.getAppWidgetOptions(id)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      // One picture for each size the widget has, such as upright and on its side. The phone picks the right one.
      @Suppress("DEPRECATION")
      val sizes = options.getParcelableArrayList<SizeF>(AppWidgetManager.OPTION_APPWIDGET_SIZES)?.distinct()?.take(16)
      if (!sizes.isNullOrEmpty()) return RemoteViews(sizes.associateWith { picture(context, it, plan, next, exact) })
    }
    val upright = context.resources.configuration.orientation != Configuration.ORIENTATION_LANDSCAPE
    val width = options.getInt(if (upright) AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH else AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH)
    val height = options.getInt(if (upright) AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT else AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT)
    val size = if (width > 0 && height > 0) SizeF(width.toFloat(), height.toFloat()) else usual(kind)
    return picture(context, size, plan, next, exact)
  }

  private fun picture(context: Context, size: SizeF, plan: Plan?, next: Plan.Time?, exact: Boolean): RemoteViews {
    val wide = size.width >= WIDE
    val views = RemoteViews(
      context.packageName,
      when (plan?.look) {
        "phone" -> if (wide) R.layout.widget_panel_phone else R.layout.widget_window_phone
        "clear" -> if (wide) R.layout.widget_panel_clear else R.layout.widget_window_clear
        else -> if (wide) R.layout.widget_panel_emerald else R.layout.widget_window_emerald
      },
    )
    context.packageManager.getLaunchIntentForPackage(context.packageName)?.let {
      views.setOnClickPendingIntent(android.R.id.background, PendingIntent.getActivity(context, REQUEST, it, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
    }
    if (plan == null || next == null) {
      // No place was chosen yet, or the app was not opened for weeks.
      val open = plan?.say("open") ?: context.getString(R.string.widget_open)
      views.show(count = false, head = true, row = false)
      views.text(R.id.name, open, if (wide) 17f else fit(open, size.width * 0.7f, 17f))
      views.setTextViewText(R.id.clock, "")
      views.setTextViewText(R.id.at, "")
      return views
    }

    // Without exact times this picture may stay a little longer than it should, and a countdown would run past its end.
    val count = plan.countdown && exact
    val left = next.at - System.currentTimeMillis()
    val name = if (count) plan.say("left", next.name) else next.name
    val big = if (!count) next.clock else if (left >= 10 * 3600_000L) "00:00:00" else "0:00:00" // as wide as the countdown can get
    val today = plan.days[next.day]
    val bigId = if (count) R.id.left else R.id.clock
    val head = !wide || size.height >= 122
    views.show(count, head, row = true)
    views.setChronometer(R.id.left, SystemClock.elapsedRealtime() + left, null, count)
    views.setChronometerCountDown(R.id.left, true)
    views.setTextViewText(R.id.clock, big)

    if (!wide) {
      // The window is narrow at the top, where its arch closes.
      val at = if (count) plan.say("at", next.clock) else today.date
      views.text(R.id.name, name, fit(name, size.width * 0.68f, size.height * 0.105f))
      views.size(bigId, fit(big, size.width * 0.78f, size.height * 0.2f))
      views.text(R.id.at, at, fit(at, size.width * 0.8f, size.height * 0.095f))
      return views
    }

    val doors = size.height >= 84
    val grow = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && head) min(size.height / 142, size.width / 320).coerceIn(1f, 1.7f) else 1f
    views.text(R.id.name, name, 15 * grow)
    views.size(bigId, 21 * grow)
    views.text(R.id.at, today.date, 14 * grow)

    val room = (size.width - 16) / 5 - 6
    val nameSize = today.prayers.minOf { fit(it.name, room, 13 * grow) }
    val clockSize = today.prayers.minOf { fit(it.clock, room, 16 * grow) }
    today.prayers.forEachIndexed { i, prayer ->
      val here = i == next.prayer
      views.text(NAMES[i], prayer.name, nameSize)
      views.text(CLOCKS[i], prayer.clock, clockSize)
      views.setInt(PRAYERS[i], "setBackgroundResource", if (here) R.drawable.widget_here else 0)
      views.setViewVisibility(DOORS[i], if (doors) View.VISIBLE else View.GONE)
      views.setImageViewResource(DOORS[i], if (prayer.prayed) R.drawable.widget_door_lit else if (here) R.drawable.widget_door_next else R.drawable.widget_door)
      views.setContentDescription(DOORS[i], if (prayer.prayed) plan.say("prayed") else null)
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        views.setViewLayoutWidth(DOORS[i], 21 * grow, TypedValue.COMPLEX_UNIT_DIP)
        views.setViewLayoutHeight(DOORS[i], 26 * grow, TypedValue.COMPLEX_UNIT_DIP)
      }
    }
    return views
  }

  /**
   * What can be seen. The phone may draw a picture over the one before it, and that one then keeps everything
   * that is not said again. So whatever can differ between two pictures has to be said in both.
   */
  private fun RemoteViews.show(count: Boolean, head: Boolean, row: Boolean) {
    for ((id, seen) in listOf(R.id.left to count, R.id.clock to !count, R.id.head to head, R.id.row to row)) {
      setViewVisibility(id, if (seen) View.VISIBLE else View.GONE)
    }
  }

  private fun RemoteViews.text(id: Int, text: String, size: Float) {
    setTextViewText(id, text)
    size(id, size)
  }

  private fun RemoteViews.size(id: Int, size: Float) = setTextViewTextSize(id, TypedValue.COMPLEX_UNIT_DIP, size)

  /** The largest text size, up to `most`, at which a text fits the width. */
  private fun fit(text: String, width: Float, most: Float): Float =
    min(most, width * 100 / max(1f, Paint().apply { textSize = 100f; isFakeBoldText = true }.measureText(text)))

  private val PRAYERS = intArrayOf(R.id.prayer0, R.id.prayer1, R.id.prayer2, R.id.prayer3, R.id.prayer4)
  private val DOORS = intArrayOf(R.id.door0, R.id.door1, R.id.door2, R.id.door3, R.id.door4)
  private val NAMES = intArrayOf(R.id.name0, R.id.name1, R.id.name2, R.id.name3, R.id.name4)
  private val CLOCKS = intArrayOf(R.id.time0, R.id.time1, R.id.time2, R.id.time3, R.id.time4)
}
