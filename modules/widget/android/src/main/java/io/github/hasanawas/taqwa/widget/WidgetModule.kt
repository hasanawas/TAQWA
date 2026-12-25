package io.github.hasanawas.taqwa.widget

import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.os.Build
import android.os.Bundle
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** The side of the widget that the app talks to, see src/native/widget.android.ts. */
class WidgetModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("TaqwaWidget")

    AsyncFunction("show") { plan: String ->
      Plan.keep(context, plan)
      Widgets.draw(context)
    }

    /** Whether the home screen lets an app offer its widget. Some do not. */
    Function("canAdd") {
      Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && AppWidgetManager.getInstance(context)?.isRequestPinAppWidgetSupported == true
    }

    /** Lets the phone ask the person whether to put the widget on the home screen. */
    AsyncFunction("add") { name: String ->
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return@AsyncFunction false
      val kind = Widgets.kind(name)
      val look = Bundle().apply { putParcelable(AppWidgetManager.EXTRA_APPWIDGET_PREVIEW, Widgets.sample(context, kind)) }
      AppWidgetManager.getInstance(context)?.requestPinAppWidget(ComponentName(context, kind), look, null) == true
    }
  }
}
