package expo.modules.focusguard

import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Canvas
import android.provider.Settings
import android.telecom.TelecomManager
import android.util.Base64
import java.io.ByteArrayOutputStream
import kotlin.math.roundToInt

internal data class GuardApp(val id: String, val label: String)

internal object GuardApps {
  fun launchable(context: Context): List<GuardApp> {
    val manager = context.packageManager
    val launcher = launcherIntent()
    val home = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME)
    val exempt = mutableSetOf(context.packageName, "android", "com.android.systemui", "com.android.phone")
    exempt += manager.queryIntentActivities(home, PackageManager.MATCH_DEFAULT_ONLY)
      .map { it.activityInfo.packageName }
    manager.resolveActivity(Intent(Settings.ACTION_SETTINGS), 0)?.activityInfo?.packageName?.let { exempt += it }
    context.getSystemService(TelecomManager::class.java)?.defaultDialerPackage?.let { exempt += it }

    return manager.queryIntentActivities(launcher, 0)
      .map { GuardApp(it.activityInfo.packageName, it.loadLabel(manager).toString()) }
      .filterNot { it.id in exempt }
      .distinctBy { it.id }
      .sortedBy { it.label.lowercase() }
  }

  fun icon(context: Context, packageName: String): String? {
    val manager = context.packageManager
    val launcher = launcherIntent().setPackage(packageName)
    val activity = manager.queryIntentActivities(launcher, 0).firstOrNull() ?: return null
    val drawable = activity.loadIcon(manager)
    val size = (32 * context.resources.displayMetrics.density).roundToInt().coerceIn(32, 128)
    val bitmap = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)

    try {
      val width = drawable.intrinsicWidth
      val height = drawable.intrinsicHeight
      val scale = size.toFloat() / maxOf(width, height, 1)
      val iconWidth = if (width > 0 && height > 0) (width * scale).roundToInt().coerceAtLeast(1) else size
      val iconHeight = if (width > 0 && height > 0) (height * scale).roundToInt().coerceAtLeast(1) else size
      val left = (size - iconWidth) / 2
      val top = (size - iconHeight) / 2
      drawable.setBounds(left, top, left + iconWidth, top + iconHeight)
      drawable.draw(Canvas(bitmap))

      return ByteArrayOutputStream().use { output ->
        if (!bitmap.compress(Bitmap.CompressFormat.PNG, 100, output)) return null
        "data:image/png;base64," + Base64.encodeToString(output.toByteArray(), Base64.NO_WRAP)
      }
    } finally {
      bitmap.recycle()
    }
  }

  private fun launcherIntent(): Intent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
}
