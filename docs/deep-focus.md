# Android Deep Focus

Deep Focus is an opt-in countdown and stopwatch feature. During a guarded session, a foreground service checks Android activity transitions against the block list and shows a return prompt over the selected launchable apps. Apps are allowed by default. Monitoring ends at the session deadline, when the user ends the session or stops Deep Focus from its notification, or when either required permission is revoked. Stopping monitoring from the notification leaves the timer running. Leaving Focus App never ends the session automatically.

## Reference behavior

Forest's Android guide describes a return prompt when a disallowed app opens. Its setup screen presents Usage Access, a floating window, battery optimization and notification access. Focus App uses activity resume and pause events for foreground detection and requests Usage Access plus overlay access for that flow.

- [Forest's Android Deep Focus guide](https://help.forestapp.cc/zh-CN/articles/12807960-深度专注模式介绍-安卓系统)

## Permissions and release

| Access | Purpose and scope |
| --- | --- |
| Usage Access | Checks which app resumed during an active Deep Focus session. Foreground events are processed in memory. App activity is never saved as history, logged or sent off device. The selected block list stays in local app storage. |
| Display over other apps | Shows the return prompt when a blocked app opens. The screen lock, launcher, system settings and default dialer remain reachable. |
| Foreground service, special use | Runs only alongside a user-started Deep Focus session. Android shows a service notification with a stop action when notification permission is granted. |
| Battery settings | The optional link opens Android's general settings. The app does not declare or request a direct Doze exemption. |

Setup explains Usage Access and overlay use before users affirmatively open either settings page. The app uses scoped launcher intent queries to populate the app picker. It does not use Accessibility, notification listener access or broad package visibility.

Before release, verify the disclosure on a real device, reflect the actual data handling in the privacy policy and Data safety answers, and submit the foreground-service declaration for the release bundle with the user-facing flow and a demonstration video. Google Play reviews the special-use justification.

- [Android UsageStatsManager](https://developer.android.com/reference/android/app/usage/UsageStatsManager) and [activity events](https://developer.android.com/reference/android/app/usage/UsageEvents.Event)
- [Android overlay permission](https://developer.android.com/reference/android/Manifest.permission#SYSTEM_ALERT_WINDOW) and [foreground service types](https://developer.android.com/develop/background-work/services/fgs/service-types#special-use)
- [Android Doze guidance](https://developer.android.com/training/monitoring-device-state/doze-standby#support_for_other_use_cases)
- [Google Play User Data](https://support.google.com/googleplay/android-developer/answer/10144311) and [foreground service declaration](https://support.google.com/googleplay/android-developer/answer/13392821)

## Device verification

1. Install a fresh Android development APK and open the app with Metro.
2. Grant each access separately, return to the app and verify that both are checked before enabling Deep Focus.
3. Search for Instagram and block it. Start a one-minute timer, press Home and open Calculator. Then open Instagram and verify the return prompt takes you back to the existing timer. Unblock Instagram and repeat.
4. Repeat with a notification pop-up, screen lock and unlock, early stop, timer expiry, permission revocation, and the notification stop action. Verify that the prompt is removed and the timer outcome follows the ordinary session rules.
5. Run a regular timer with both permissions denied. Confirm it still works.
