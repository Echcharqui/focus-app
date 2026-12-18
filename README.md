# Focus App

Focus App is an Android productivity app built with Expo and React Native. Start a countdown or stopwatch, grow a plant as you focus, and review your sessions over time.

## Features

- **Focus** — Run a countdown or stopwatch, tag a session, and add a note.
- **Garden** — Browse the plants from your completed sessions.
- **History and statistics** — Review past sessions and see how much time you've spent focusing over different periods.
- **Deep Focus** — Choose which apps to block during a session. Focus App shows a return prompt when you open one of them. See [Android Deep Focus](docs/deep-focus.md) for setup and permissions.

## Getting started

Install Git, npm, and Node.js 22 (22.13 or later) or 24 (24.3 or later). You'll need an Android device or emulator to run the app.

```bash
git clone https://github.com/Echcharqui/focus-app.git
cd focus-app
npm ci
```

### Run on Android

Deep Focus uses a custom native module, so use an [Expo development build](https://docs.expo.dev/develop/development-builds/introduction/) to run it.

1. Install an Android development APK for this project. If you have access to its Expo project, you can create one with the configured [EAS build profile](eas.json).

   ```bash
   npx eas-cli@latest login
   npx eas-cli@latest build --platform android --profile development
   ```

   With a [local Android development environment](https://docs.expo.dev/guides/local-app-development/), you can also build and install it with `npm run android`.

2. Start Metro from the project directory.

   ```bash
   npx expo start --dev-client
   ```

3. Open the installed Focus App development build and connect to the Metro server. Rebuild the APK after changing the Kotlin module or native app configuration.

## Project structure

| Path | Purpose |
| --- | --- |
| [App.tsx](App.tsx) | Root component and drawer navigation |
| [src/screens/](src/screens/) | Focus, Garden, History, and Statistics screens |
| [src/features/focus/](src/features/focus/) | Session logic, on-device storage, and reminders |
| [modules/focus-guard/](modules/focus-guard/) | Android Expo module for Deep Focus |
| [assets/](assets/) | App icons and plant artwork |
| [docs/deep-focus.md](docs/deep-focus.md) | Deep Focus behavior, permissions, and device verification |

<details>
<summary>How session data flows</summary>

```mermaid
flowchart TD
    Screens["Focus, Garden, History, Statistics"] <-->|"State and actions"| Sessions["useSessions"]
    Sessions --> Rules["Session rules"]
    Sessions <--> Storage["On-device storage"]
    Sessions --> Reminders["Local notifications"]
    Sessions --> Guard["Deep Focus · Android"]
```

</details>

<details>
<summary>How the source is organized</summary>

```mermaid
flowchart TD
    Entry["index.ts"] --> App["App.tsx"]
    App --> Screens["src/screens/"]
    Screens --> UI["src/components/"]
    Screens --> Focus["src/features/focus/"]
    Focus --> Guard["modules/focus-guard/"]
```

</details>

## Contributing

Report bugs or suggest improvements through [GitHub Issues](https://github.com/Echcharqui/focus-app/issues). For a bug, include steps to reproduce, what you expected, and your Android version.

Run lint and type checking before opening a pull request.

```bash
npx expo lint
npx tsc --noEmit
```

## License

[MIT](LICENSE)
