package expo.modules.focusguard

import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.provider.Settings
import android.telecom.TelecomManager

internal data class GuardApp(val id: String, val label: String)

internal object GuardApps {
  fun launchable(context: Context): List<GuardApp> {
    val manager = context.packageManager
    val launcher = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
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
}
