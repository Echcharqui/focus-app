package expo.modules.focusguard

import android.app.AppOpsManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import android.os.Process
import android.provider.Settings
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

internal object GuardAccess {
  @Suppress("DEPRECATION")
  fun usage(context: Context): Boolean =
    context.getSystemService(AppOpsManager::class.java)?.checkOpNoThrow(
      AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), context.packageName
    ) == AppOpsManager.MODE_ALLOWED

  fun overlay(context: Context): Boolean = Settings.canDrawOverlays(context)

  fun ready(context: Context): Boolean = usage(context) && overlay(context)
}

class FocusGuardModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("FocusGuard")

    AsyncFunction("isEnabled") { GuardAccess.ready(context()) }

    AsyncFunction("getAccess") {
      val context = context()
      mapOf(
        "usage" to GuardAccess.usage(context),
        "overlay" to GuardAccess.overlay(context),
        "batteryUnrestricted" to (
          context.getSystemService(PowerManager::class.java)
            ?.isIgnoringBatteryOptimizations(context.packageName) == true
        )
      )
    }

    AsyncFunction("openSettings") { access: String ->
      val context = context()
      val intent = when (access) {
        "usage" -> Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS)
        "overlay" -> Intent(
          Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
          Uri.fromParts("package", context.packageName, null)
        )
        "battery" -> Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)
        else -> error("Unsupported Deep Focus setting")
      }
      context.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }

    AsyncFunction("listApps") {
      GuardApps.launchable(context()).map { mapOf("id" to it.id, "label" to it.label) }
    }

    AsyncFunction("getAppIcon") { packageName: String ->
      GuardApps.icon(context(), packageName)
    }

    AsyncFunction("setBlockedSession") { startedAt: Double?, deadline: Double?, blockedPackages: List<String> ->
      val context = context()
      val service = Intent(context, FocusGuardService::class.java)
      val end = deadline?.toLong()
      if (startedAt == null || end == null || end <= System.currentTimeMillis()) {
        context.stopService(service)
      } else if (GuardAccess.ready(context) && !FocusGuardService.wasStopped(context, end)) {
        service.putExtra(FocusGuardService.STARTED_AT, startedAt.toLong())
        service.putExtra(FocusGuardService.DEADLINE, end)
        service.putStringArrayListExtra(FocusGuardService.BLOCKLIST, ArrayList(blockedPackages))
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) context.startForegroundService(service)
        else context.startService(service)
      }
    }.runOnQueue(Queues.MAIN)
  }

  private fun context(): Context = checkNotNull(appContext.reactContext)
}
