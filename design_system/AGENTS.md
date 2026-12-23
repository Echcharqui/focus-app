# Sprout Focus design context

## Scope

Work in the [live design system](https://design.penpot.app/?screen=workspace&team-id=abd6e11f-0a53-80b6-8009-1dedc058b2ab&file-id=abd6e11f-0a53-80b6-8009-1defd1179fe6&page-id=abd6e11f-0a53-80b6-8009-1defd1179fe7) file. Connect the live file through Penpot MCP and verify its name and page before editing. The first board is **Focus · Timer setup**. Implement app changes separately under `mobile_app/` when requested.

## Git ownership

- The design agent owns commits and pushes for `design_system/`. Stage only design-system paths and review the staged diff before committing.
- The mobile app agent owns `mobile_app/` and its Git changes. Coordinate shared repository files and changes that span both folders with the mobile app agent.
- Before pushing, review every outgoing commit so the push contains only design-system work.

## Approved direction

- Use warm cream `#FAF5EC` for the screen, apricot `#F0D4BC` for the timer card, and plum `#573748` for the primary action and countdown. The current draft uses DM Sans for controls and DM Serif Display for the Focus heading.
- Keep the sprout at its approved size. The timer sits in the upper left of the card, and the plant sits below and to the right. The current draft uses the app's existing sprout.
- Give the timer and plant a purpose in the setup view. The approved copy is **Your next session** and **Finish this session to grow your garden.**
- Use the Forest references for soft lighting, depth, and where the viewer's eye goes. Create original screen layouts and artwork for Sprout Focus.
- The user approved the previous prototype batch, including custom duration, the stopwatch goal and result states, the drawer and session editor drafts, and the Deep Focus permission and search examples.

## Current prototype

- **Focus · Timer setup** is the approved starting screen. Its **Start focus** button opens **Focus · Timer running** in Penpot View mode.
- **Focus · Timer running** is approved. It shows the remaining time, session progress, a tag row, and the consequence of ending early. The time values are a sample state for the prototype.
- **Focus · Session complete** is approved. It shows the focused time, the existing finished plant, and the Garden reward. `New session` returns to setup.
- **Garden · Plant journal** is ready for review. The newest plant gets a featured card and earlier plants are grouped by date. The same example session connects the completion board and the featured plant.
- **History · Session timeline** is ready for review. A daily total leads into dated entries that show the tag, duration, and result. The sample Work session also shows an existing note.
- **Statistics · Weekly focus** is ready for review. A daily chart explains the weekly total, highlights today, and keeps the tag breakdown separate. The Garden, History, and Statistics boards use a shared set of example sessions.
- **Focus · Session ended early** and both early-stop confirmations are ready for review. Keep focusing closes the dialog and the stop action shows the shared early-ended result.
- **Focus · Stopwatch setup** and **Focus · Stopwatch running** show setup and progress before the ten-minute plant goal. The goal-reached and successful stopwatch examples have their own boards.
- **Deep Focus · Permissions** and **Deep Focus · App block list** are ready for review. In View mode select Next from Permissions to see the granted example. Android settings are handled by the system.
- **Focus · Custom duration** shows invalid entry and disabled Start. **Focus · Stopwatch goal reached** leads to the 12:34 success example. The 120-minute automatic result has its own board. Successful results include **View history**.
- **Navigation · Drawer** has a current-route variant for each of the four main screens. **Editing · Session tag** and **Editing · Session note** show the initial shared editor designs. Creation, rename, and save feedback remain open.
- **Deep Focus · One permission left** shows the return from Android with Usage Access already granted. The block list demonstrates a search with no matches and clearing the query in View mode.
- **Garden · First plant**, the three Garden plant detail boards, and **History · No sessions** are ready for review. Both first-use screens link to Focus. Each Garden journal entry opens its own details, and **Done** returns to the journal. Tags and the featured plant's filled note open the shared editors. Saving and editor return paths remain open.
- **Statistics · Day**, **Statistics · Month**, **Statistics · Year**, and **Statistics · No completed sessions** are ready for review. The period tabs work alongside the existing weekly board. In Month, go back from December to the empty November example, then forward to December.
- The four Android examples are ready for review. They show the missing-access alert, the blocked-app return prompt, the ongoing Deep Focus notification, and the countdown completion notification. The prototype's **Stop Deep Focus** action shows the running timer to illustrate that the session continues. These boards are review examples of Android surfaces.
- **Focus · Custom duration valid** and **Focus · Custom duration keyboard dismissed** are ready for review. Tap the 25-minute preset from the invalid example, dismiss the number pad, and start a countdown.
- The Garden note drafts show a blank editor, a failed save that preserves the draft, and the updated plant detail after retry. The prototype returns to plant detail after editing. The duplicate tag name draft opens from **Edit** on Work in the shared tag picker.
- **History · Tag and note examples** covers long and missing values. In Statistics, use the previous and next arrows on Day, Week, and Year to review both ends of each range.
- Tag editor examples show valid names and color choices, the selected tag after creation, a duplicate-name error, and disabled actions while saving. The note saving board keeps the Garden draft visible. Pending boards show the transient state for review.
- The session recovery examples show loading, retry after a load failure, and retry after a completed countdown fails to save. The countdown stays at zero until the session saves and its reward can be shown.
- Deep Focus examples show access checking, access still off, failure to open settings, turning the feature off with the block list retained, blocking and unblocking, and the toast Android shows when Sprout Focus cannot reopen from a blocked app.
- The Android notification examples include the stopwatch limit and the system permission prompt. Both permission choices lead to the running timer in the prototype. The stopwatch-limit notification leads to its own result board.
- The Android Settings handoff drafts cover Usage Access, display over other apps, and the optional battery setting. The switches in the prototype combine granting access and returning to Sprout Focus. Android Back without changes returns to the app, which checks permissions when it becomes active.
- Back closes the open drawer before navigating through drawer history. In Garden, Back closes an idle editor to plant details first, then returns to the journal. A saving note keeps the editor open. Confirm these paths on a phone with Android gestures.
- **Components · Controls** and **Components · Content and feedback** contain 13 reusable components. The live file has an active Foundations set with 30 tokens. The review backup and standalone JSON both include the set. Use 48 dp as the app touch target. The large-text drafts demonstrate wrapping in Focus and Garden, and the compact drawer and Statistics controls need Android checks.
- The design handoff contains 81 boards. The prototype models both permission orders, keeps the current app-list state when clearing search, and shows the correct duration in the stopwatch result note editors. The Android implementation checks remain in the coverage checklist.

## Work in reviewable steps

- Keep Penpot text and controls editable. Promote repeated controls and values to components and tokens once their design is agreed.
- Check [design coverage](coverage.md) when starting a screen and update it when the draft is in Penpot. Use the same checklist for dialogs, empty states, and failure cases.
- Use the existing plant artwork through design review and Android implementation. The 2.5D artwork is on standby until the redesign works on Android. Test one plant before producing the set, with the artwork scheduled before AdMob integration and publishing.
- Use transparent renders for the app if the plant artwork needs a three-dimensional look. Blender is a candidate for reusable models. A render test on this machine is still open.
- Update this file when a decision is approved. Record the decision, its scope, and any open question. Export a dated native Penpot backup after a review milestone and keep it under `penpot/`.
