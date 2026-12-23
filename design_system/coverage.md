# Sprout Focus design coverage

Track the user-visible states in the Android app here. A checked item has an editable Penpot draft. Review status and design decisions live in [AGENTS.md](AGENTS.md).

## Main screens and countdown

- [x] Focus countdown setup with duration presets, tag, and Deep Focus entry points.
- [x] Running countdown with remaining time, progress, tag, and **End session**.
- [x] Successful completion with focused time, plant reward, and session actions.
- [x] Populated Garden with a featured plant and earlier entries.
- [x] Populated History with completed and early-ended sessions.
- [x] Populated Statistics week with daily focus time and a tag breakdown.
- [x] Early-ended result with focused time, withered plant, tag, and links back to setup and History.
- [x] End countdown and stop stopwatch early confirmations, with options to keep focusing or end the session.
- [x] Custom duration entry with the number pad, an invalid example, clear range guidance, and a disabled Start button.
- [x] Valid custom duration with **Start focus** enabled, with the number pad shown and dismissed.

## Stopwatch

- [x] Setup, including the 10-minute plant threshold and 120-minute stop limit.
- [x] Running stopwatch before the 10-minute goal with elapsed time, goal progress, and **Stop focus**. Stopping early opens the shared early-ended result after confirmation.
- [x] Running stopwatch once the 10-minute goal has been reached. Show the earned plant and make clear the stopwatch can continue.
- [x] Successful stopwatch result after the threshold and at the automatic limit using the shared result pattern.

## Garden, History, and Statistics

- [x] Empty Garden with a first-plant prompt and a **Start focus** action.
- [x] Garden plant details for the featured plant and both earlier entries, with session date, duration, tag, note state, and **Done**.
- [x] Empty History with a **Start focus** action.
- [x] History entries with long or missing tags and notes.
- [x] Day, week, month, and year views with a shared period selector, a disabled forward action on the current date range, and a previous-month example with no completed sessions.
- [x] Date navigation examples for day, week, and year, with links back to the current date range.
- [x] Keep **View history** reachable from session results alongside the proposed **View garden** shortcut.

## Navigation and editing

- [x] Drawer open with all four destinations, a current-route variant for each, and a close action.
- [x] Shared session tag picker draft with **No tag**, an existing selection, and the color choices. It opens from Focus setup, running, and result screens.
- [x] Filled session note editor with **Cancel** and **Save note** shown. It opens from successful results.
- [x] Open the shared tag picker from Garden plant details and the filled note editor from the featured plant.
- [x] Tag creation, rename, color selection, duplicate-name validation, and disabled controls while saving.
- [x] Blank Garden note, cancel back to plant details, and a failed save that preserves the draft and can be retried.
- [x] Show the note save in progress and its disabled actions.
- [x] Session loading, load failure and retry, and saving a completed session after a failed first attempt.

## Android Deep Focus and notifications

- [x] Deep Focus explanation with both permissions missing, local data disclosure, and buttons for the two Android settings.
- [x] Deep Focus enabled example with allowed and blocked apps, search field, and optional battery settings.
- [x] Deep Focus return example with Usage Access granted and the overlay permission still needed.
- [x] Deep Focus search with no matching apps and a clear-search action.
- [x] App-side Android access checks, return with access still off, and failure opening Android settings.
- [x] Usage Access, overlay, and optional battery settings handoff drafts, with links to the app's return states.
- [x] Deep Focus off with the block list retained, and blocking and unblocking an app.
- [x] Starting with missing access, with **Cancel**, **Open setup**, and **Start without**.
- [x] Blocked-app return prompt and ongoing Android notification with a **Stop Deep Focus** action while the timer continues.
- [x] Blocked-app return failure with Android's fallback message.
- [x] Android countdown completion notification with a link to the session result.
- [x] Android stopwatch-limit notification with its result destination, and notification permission choices that return to the running timer.

## Shared components and artwork

- [x] Add and activate Penpot tokens for colors, typography, spacing, and radii. Apply tokens to representative controls and timer layers.
- [x] Create reusable buttons and their pressed and disabled states, selectors, inputs, list rows, panels, progress, dialogs, and feedback messages.
- [x] Review palette contrast and draft large-text Focus and Garden layouts with 48-unit touch targets.
- [x] Test the early-end countdown flow in View mode and verify the editable backup includes the screens, components, and tokens.
- [x] Review the primary flows in View mode. Tested custom duration, stopwatch start and results, Garden note recovery, History navigation, Statistics date changes, and the overlay-first Deep Focus handoff. Checked the saved routes and timed transitions in the handoff backup.

## Android implementation checks

- [ ] Check Android Back and gestures on a device for navigation and editor dismissals. The expected behavior is recorded in AGENTS.md.
- [ ] Verify the settings handoffs and return states on Android.
- [ ] Check accessibility on Android with font scaling, narrow layouts, safe areas, TalkBack, and touch targets. Review compact drawer and Statistics controls against the 48-unit target.

## On standby

- 2.5D plant artwork is on standby. Resume after the redesign works on Android and before AdMob integration. Test one plant before producing the growing, completed, and ended-early artwork.
