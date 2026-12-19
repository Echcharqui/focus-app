# Focus App design context

## Scope

Work in the [Focus App Design System](https://design.penpot.app/?screen=workspace&team-id=abd6e11f-0a53-80b6-8009-1dedc058b2ab&file-id=abd6e11f-0a53-80b6-8009-1defd1179fe6&page-id=abd6e11f-0a53-80b6-8009-1defd1179fe7) file. Connect the live file through Penpot MCP and verify its name and page before editing. The first board is **Focus · Timer setup**. Implement app changes separately under `mobile_app/` when requested.

## Git ownership

- The design agent owns commits and pushes for `design_system/`. Stage only design-system paths and review the staged diff before committing.
- The mobile app agent owns `mobile_app/` and its Git changes. Coordinate shared repository files and changes that span both folders with the mobile app agent.
- Before pushing, review every outgoing commit so the push contains only design-system work.

## Approved direction

- Use warm cream `#FAF5EC` for the screen, apricot `#F0D4BC` for the timer card, and plum `#573748` for the primary action and countdown. The current draft uses DM Sans for controls and DM Serif Display for the Focus heading.
- Keep the sprout at its approved size. The timer sits in the upper left of the card, and the plant sits below and to the right. The current draft uses the app's existing sprout.
- Give the timer and plant a purpose in the setup view. The approved copy is **Your next session** and **Finish this session to grow your garden.**
- Use the Forest references for soft lighting, depth, and where the viewer's eye goes. Create original screen layouts and artwork for Focus App.

## Current prototype

- **Focus · Timer setup** is the approved starting screen. Its **Start focus** button opens **Focus · Timer running** in Penpot View mode.
- **Focus · Timer running** is approved. It shows the remaining time, session progress, a tag row, and the consequence of ending early. The time values are a sample state for the prototype.
- **Focus · Session complete** is approved. It shows the focused time, the existing finished plant, and the Garden reward. `New session` returns to setup. `View garden` is the proposed primary action and will need a Garden board as its destination.

## Work in reviewable steps

- Keep Penpot text and controls editable. Promote repeated controls and values to components and tokens once their design is agreed.
- Review timer setup before expanding to the running and completed states. Confirm the plant artwork direction before making a full set for Garden.
- Use transparent renders for the app if the plant artwork needs a three-dimensional look. Blender is a candidate for reusable models. A render test on this machine is still open.
- Update this file when a decision is approved. Record the decision, its scope, and any open question. Export a dated native Penpot backup after a review milestone and keep it under `penpot/`.
