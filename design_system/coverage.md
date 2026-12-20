# Focus App design coverage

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
- [ ] Valid custom value with Start enabled and keyboard open and dismissed examples.

## Stopwatch

- [x] Setup, including the 10-minute plant threshold and 120-minute stop limit.
- [x] Running stopwatch before the 10-minute goal with elapsed time, goal progress, and **Stop focus**. Stopping early opens the shared early-ended result after confirmation.
- [x] Running stopwatch once the 10-minute goal has been reached. Show the earned plant and make clear the stopwatch can continue.
- [x] Successful stopwatch result after the threshold and at the automatic limit using the shared result pattern.

## Garden, History, and Statistics

- [x] Empty Garden with a first-plant prompt and a **Start focus** action.
- [x] Garden plant details for the featured plant and both earlier entries, with session date, duration, tag, note state, and **Done**.
- [x] Empty History with a **Start focus** action.
- [ ] Representative History entries with long or missing tags and notes.
- [x] Day, week, month, and year views with a shared period selector, a disabled forward action on the current date range, and a previous-month example with no completed sessions.
- [ ] Date navigation examples for day, week, and year.
- [x] Keep **View history** reachable from session results alongside the proposed **View garden** shortcut.

## Navigation and editing

- [x] Drawer open with all four destinations, a current-route variant for each, and a close action.
- [x] Shared session tag picker draft with **No tag**, an existing selection, and the color choices. It opens from Focus setup, running, and result screens.
- [x] Filled session note editor with **Cancel** and **Save note** shown. It opens from successful results.
- [x] Open the shared tag picker from Garden plant details and the filled note editor from the featured plant.
- [ ] Finish tag creation, rename, color, validation, and saving states.
- [ ] Finish blank note, saving, retry, and editor return states from Garden.
- [ ] Check Android back and gesture behavior for navigation and editor dismissals.
- [ ] Session loading, load failure and retry, save failure and retry, and disabled actions while busy.

## Android Deep Focus and notifications

- [x] Deep Focus explanation with both permissions missing, local data disclosure, and buttons for the two Android settings.
- [x] Deep Focus enabled example with allowed and blocked apps, search field, and optional battery settings.
- [x] Deep Focus return example with Usage Access granted and the overlay permission still needed.
- [x] Deep Focus search with no matching apps and a clear-search action.
- [ ] Remaining Android settings handoffs and return states for checking access, declined access, and settings errors.
- [ ] Deep Focus disabled example and block and unblock interactions.
- [x] Starting with missing access, with **Cancel**, **Open setup**, and **Start without**.
- [x] Blocked-app return prompt and ongoing Android notification with a **Stop Deep Focus** action while the timer continues.
- [ ] Blocked-app return failure.
- [x] Android countdown completion notification with a link to the session result.
- [ ] Stopwatch-limit notification and notification permission outcomes. Record Android-owned dialogs as system surfaces and design the app entry and return states around them.

## Shared components and artwork

- [ ] Turn repeated colors, typography, spacing, and radii into Penpot tokens.
- [ ] Create reusable buttons and their pressed and disabled states, selectors, inputs, list rows, panels, progress, dialogs, and feedback messages.
- [ ] Check readable contrast, tap targets, long text, text scaling, and safe areas on representative boards.
- [ ] Review one original plant in 2.5D before producing the set. Keep a consistent view and lighting, and cover growing, completed, and ended-early artwork.
- [ ] Verify the main flows in View mode and export an editable Penpot backup after review.
