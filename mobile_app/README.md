# Sprout Focus · Mobile app

Sprout Focus is an Android productivity app that turns focus sessions into a garden. Run a countdown or stopwatch, grow a plant when you finish, and see how your focus time changes over time.

## Features

- **Focus** — Set a custom countdown or use the stopwatch. Add tags and notes to your sessions.
- **Garden** — Browse plants earned from completed sessions.
- **History and Statistics** — Review past sessions and see focus time by period or tag.
- **Deep Focus** — Choose apps to block during a session. If you open a selected app, Sprout Focus displays a prompt to return to your timer.

## Run on Android

Use Node.js 24 LTS (24.3 or later), npm, and an Android device or emulator. Sprout Focus uses a custom Kotlin module and runs in an [Expo development build](https://docs.expo.dev/develop/development-builds/introduction/).

From the Git repository root, enter the app directory and install the project dependencies.

```bash
cd mobile_app
npm ci
```

Run Expo, EAS, and npm commands from `mobile_app/`.

**If the development build is already installed**, start Metro:

```bash
npx expo start --dev-client
```

Scan the terminal QR code with your Android phone or press `a` in Expo CLI to open a connected Android device or emulator.

**If you need a development build**, use one of these options:

- With the [Android SDK and a JDK](https://docs.expo.dev/guides/local-app-development/) installed, run `npx expo run:android --device` to build and install locally.
- With access to the configured Expo project, run `npx eas-cli@latest build --platform android --profile development`, then install the APK from the build page.

Rebuild the APK after changing native dependencies, Android configuration, or the Kotlin module. This includes the addition of Keyboard Controller for the app’s text and numeric forms. TypeScript changes load through Metro.

## Android Deep Focus

Deep Focus is optional. A native Android foreground service checks which app is active during a guarded session and shows a return prompt only for apps on your block list.

| Android access | Purpose |
| --- | --- |
| Usage Access | Detects the active app during a guarded session. App activity is processed in memory. The selected block list stays on the device. |
| Display over other apps | Shows the return prompt over a selected app. Other apps remain usable. |
| Foreground service | Runs the monitoring while Deep Focus is active. Its notification provides a stop action when notifications are allowed. |

Monitoring ends when the session finishes, when either required permission is revoked, or when you stop Deep Focus from its notification. The notification action stops monitoring and leaves the timer running.

## Architecture

`index.ts` registers the app. The React Navigation drawer in `App.tsx` opens the four screens. They share the session state and actions provided by `useSessions`.

```mermaid
---
config:
  flowchart:
    useMaxWidth: false
    nodeSpacing: 14
    rankSpacing: 20
    padding: 8
---
flowchart TD
    App["index.ts → App.tsx"] --> Screens["Focus · Garden · History · Statistics"]
    Screens <--> Sessions["useSessions"]
    Sessions --> Storage["Local storage"]
    Sessions --> Reminders["Reminders"]
    Sessions --> Guard["Android Deep Focus"]
```

<details>
<summary>Project file map</summary>

```mermaid
---
config:
  flowchart:
    useMaxWidth: false
    nodeSpacing: 5
    rankSpacing: 16
    padding: 5
---
flowchart LR
    Root["Sprout Focus"] --- Entry["index.ts · App.tsx"]
    Root --- Screens["src/screens/"]
    Root --- UI["src/components/"]
    Root --- Focus["src/features/focus/"]
    Root --- Guard["modules/focus-guard/"]
    Root --- Assets["assets/"]
    Entry -.- Start["Startup and navigation"]
    Screens -.- Views["Screen UI"]
    UI -.- Shared["Shared UI and styles"]
    Focus -.- Sessions["Sessions, storage, reminders"]
    Guard -.- Deep["Android Deep Focus"]
    Assets -.- Art["Icons and plant art"]
    classDef group stroke:#B42332,stroke-width:2px;
    classDef note fill:none,stroke:none;
    class Entry,Screens,UI,Focus,Guard,Assets group;
    class Start,Views,Shared,Sessions,Deep,Art note;
```

</details>

## Unit tests

Run `npm test` to check countdown and stopwatch behavior, tag and note edits, timer input, and statistics. The tests run in Node and need no device or emulator.

## License

[MIT](../LICENSE)
