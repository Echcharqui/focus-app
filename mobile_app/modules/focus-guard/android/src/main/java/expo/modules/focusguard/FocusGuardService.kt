package expo.modules.focusguard

import android.app.KeyguardManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.ServiceInfo
import android.graphics.Color
import android.graphics.PixelFormat
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast

class FocusGuardService : Service() {
  private val handler = Handler(Looper.getMainLooper())
  private val windows by lazy { getSystemService(WINDOW_SERVICE) as WindowManager }
  private val usage by lazy { getSystemService(UsageStatsManager::class.java) }
  private var deadline = 0L
  private var cursor = 0L
  private var earliestEvent = 0L
  private var foreground: Pair<String, String?>? = null
  private var blockedApps: Set<String> = emptySet()
  private var overlay: View? = null
  private val poll = Runnable { checkForeground() }
  private val screenOff = object : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
      foreground = null
      earliestEvent = System.currentTimeMillis()
      hideOverlay()
    }
  }

  override fun onCreate() {
    super.onCreate()
    val filter = IntentFilter(Intent.ACTION_SCREEN_OFF)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      registerReceiver(screenOff, filter, Context.RECEIVER_NOT_EXPORTED)
    } else {
      @Suppress("DEPRECATION")
      registerReceiver(screenOff, filter)
    }
  }

  override fun onBind(intent: Intent?) = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    if (intent?.action == STOP) {
      if (deadline != 0L) {
        getSharedPreferences(PREFERENCES, MODE_PRIVATE).edit().putLong(STOPPED_DEADLINE, deadline).apply()
      }
      stopSelf()
      return START_NOT_STICKY
    }

    val end = intent?.getLongExtra(DEADLINE, 0L) ?: 0L
    if (end <= System.currentTimeMillis() || wasStopped(this, end) || !GuardAccess.ready(this)) {
      stopSelf()
      return START_NOT_STICKY
    }

    showServiceNotification()
    if (end != deadline) {
      deadline = end
      val startedAt = intent?.getLongExtra(STARTED_AT, 0L) ?: 0L
      earliestEvent = startedAt
      cursor = maxOf(earliestEvent, System.currentTimeMillis() - POLL_INTERVAL_MS)
      foreground = null
      hideOverlay()
      val selected = intent?.getStringArrayListExtra(BLOCKLIST).orEmpty().toSet()
      blockedApps = GuardApps.launchable(this).map { it.id }.toSet().intersect(selected)
    }
    handler.removeCallbacks(poll)
    checkForeground()
    return START_NOT_STICKY
  }

  private fun checkForeground() {
    val now = System.currentTimeMillis()
    if (now >= deadline || !GuardAccess.ready(this)) {
      hideOverlay()
      stopSelf()
      return
    }

    if (getSystemService(PowerManager::class.java)?.isInteractive == true &&
      getSystemService(KeyguardManager::class.java)?.isKeyguardLocked == false) {
      readActivityEvents(now)
    } else {
      foreground = null
      earliestEvent = now
      cursor = now
    }

    if (foreground?.first?.let(blockedApps::contains) == true) showOverlay()
    else hideOverlay()
    handler.postDelayed(poll, minOf(POLL_INTERVAL_MS, deadline - now))
  }

  @Suppress("DEPRECATION")
  private fun readActivityEvents(now: Long) {
    // Retain a short overlap for events Android publishes after their recorded timestamp.
    // Replaying a full ordered batch leads to the same foreground activity.
    val events = runCatching { usage?.queryEvents(maxOf(earliestEvent, cursor).coerceAtMost(now), now) }.getOrNull()
    cursor = now - POLL_INTERVAL_MS
    if (events == null) {
      foreground = null
      return
    }

    val event = UsageEvents.Event()
    while (events.hasNextEvent()) {
      if (!events.getNextEvent(event)) break
      val app = event.packageName ?: continue
      val activity = app to event.className
      when (event.eventType) {
        UsageEvents.Event.MOVE_TO_FOREGROUND -> foreground = activity
        UsageEvents.Event.MOVE_TO_BACKGROUND -> if (foreground == activity) foreground = null
      }
    }
  }

  private fun showServiceNotification() {
    val notifications = getSystemService(NotificationManager::class.java)
    val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      notifications?.createNotificationChannel(NotificationChannel(
        CHANNEL, getString(R.string.focus_guard_label), NotificationManager.IMPORTANCE_LOW
      ))
      Notification.Builder(this, CHANNEL)
    } else {
      @Suppress("DEPRECATION")
      Notification.Builder(this)
    }
    val stop = PendingIntent.getService(
      this, 0, Intent(this, FocusGuardService::class.java).setAction(STOP), PendingIntent.FLAG_IMMUTABLE
    )
    val notification = builder
      .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
      .setContentTitle(getString(R.string.focus_guard_running))
      .setContentText(getString(R.string.focus_guard_monitoring))
      .setOngoing(true)
      .addAction(Notification.Action.Builder(null, getString(R.string.focus_guard_stop), stop).build())
      .build()

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
      startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE)
    } else {
      startForeground(NOTIFICATION_ID, notification)
    }
  }

  override fun onDestroy() {
    handler.removeCallbacks(poll)
    unregisterReceiver(screenOff)
    hideOverlay()
    super.onDestroy()
  }

  companion object {
    const val STARTED_AT = "started_at"
    const val DEADLINE = "deadline"
    const val BLOCKLIST = "blocklist"
    private const val STOP = "expo.modules.focusguard.STOP"
    private const val PREFERENCES = "focus_guard_session"
    private const val STOPPED_DEADLINE = "stopped_deadline"
    private const val CHANNEL = "deep-focus"
    private const val NOTIFICATION_ID = 4508
    private const val POLL_INTERVAL_MS = 500L

    fun wasStopped(context: Context, deadline: Long): Boolean =
      context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE).getLong(STOPPED_DEADLINE, 0) == deadline
  }

  private fun showOverlay() {
    if (overlay != null) return
    val padding = (resources.displayMetrics.density * 24).toInt()
    val panel = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      gravity = Gravity.CENTER
      setPadding(padding, padding, padding, padding)
      setBackgroundColor(Color.rgb(11, 16, 13))
      isClickable = true
    }
    panel.addView(TextView(this).apply {
      setText(R.string.focus_guard_block_title)
      setTextColor(Color.rgb(244, 248, 244))
      textSize = 26f
      gravity = Gravity.CENTER
    })
    panel.addView(TextView(this).apply {
      setText(R.string.focus_guard_block_body)
      setTextColor(Color.rgb(187, 201, 191))
      textSize = 16f
      gravity = Gravity.CENTER
      setPadding(0, padding / 2, 0, padding)
    })
    panel.addView(Button(this).apply {
      setText(R.string.focus_guard_return)
      setOnClickListener { openSproutFocus() }
    })

    val params = WindowManager.LayoutParams(
      WindowManager.LayoutParams.MATCH_PARENT,
      WindowManager.LayoutParams.MATCH_PARENT,
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
      } else {
        @Suppress("DEPRECATION")
        WindowManager.LayoutParams.TYPE_PHONE
      },
      WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE,
      PixelFormat.OPAQUE
    )
    if (runCatching { windows.addView(panel, params) }.isSuccess) overlay = panel
  }

  private fun hideOverlay() {
    val current = overlay ?: return
    overlay = null
    runCatching { windows.removeViewImmediate(current) }
  }

  private fun openSproutFocus() {
    val intent = packageManager.getLaunchIntentForPackage(packageName)
    if (intent == null || runCatching {
        startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP))
      }.isFailure) {
      Toast.makeText(this, R.string.focus_guard_return_failed, Toast.LENGTH_SHORT).show()
    }
  }
}
