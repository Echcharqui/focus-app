# Focus App · Design system

Edit the [Focus App Design System file in Penpot](https://design.penpot.app/?screen=workspace&team-id=abd6e11f-0a53-80b6-8009-1dedc058b2ab&file-id=abd6e11f-0a53-80b6-8009-1defd1179fe6&page-id=abd6e11f-0a53-80b6-8009-1defd1179fe7). Read [AGENTS.md](AGENTS.md) for the approved direction and use the [coverage checklist](coverage.md) to track screens and states.

## Editable backups

Save dated native `.penpot` exports in `penpot/` after design review. If the file uses shared libraries, include or embed the library assets when exporting. To restore a backup, use **Import files** in a Penpot project and select the `.penpot` file. [Penpot export and import guide](https://help.penpot.app/user-guide/export-import/export-import-files/)

The [December 21, 2026 handoff backup](penpot/focus-app-design-system-2026-12-21-handoff.penpot) contains 81 boards, 13 reusable components, and the active Foundations token set. The [December 20 review backup](penpot/focus-app-design-system-2026-12-20-review.penpot) preserves the 73-board review milestone. Earlier backups preserve the [original timer prototype](penpot/focus-app-design-system-2026-12-19.penpot) and the [38-board draft](penpot/focus-app-design-system-2026-12-20.penpot).

## Design tokens

The [Foundations JSON](tokens/foundations.json) contains the Penpot values for the palette, fonts, spacing, radii, and touch target size. To load it into another Penpot file, use **Tokens → Tools → Import**. The active token set is also included in the review backup.

In [the Penpot prototype](https://design.penpot.app/?screen=viewer&file-id=abd6e11f-0a53-80b6-8009-1defd1179fe6&page-id=abd6e11f-0a53-80b6-8009-1defd1179fe7&section=interactions), **Start focus** opens the running timer. Use **Next** to see the completion example, then **New session** to return to setup.

## Assets and references

- Keep editable artwork source files in `assets/`. App-ready images belong in [the mobile app assets folder](../mobile_app/assets/).
- Keep third-party reference screenshots in the ignored `references/local/` directory. Use the references to discuss composition, lighting, and depth.
