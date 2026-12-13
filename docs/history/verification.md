# Verification archive

The cleanup removed 251 tracked report files from the current tree. The immutable pre-cleanup commit retains the original evidence. These results belong to earlier versions and do not certify a new installer.

| Scope | Files | Original records |
| --- | ---: | --- |
| Windows host and upgrades | 157 | [Host evidence](https://github.com/jaylooloomi/vibe-wallpaper/tree/209cd48/desktop-host/evidence) |
| Frontend and layouts | 94 | [Frontend evidence](https://github.com/jaylooloomi/vibe-wallpaper/tree/209cd48/implementation-p4_2_5/evidence) |

- [0.7.37 SDK and Windows checks](../vibe-platform.md) covers authoring, installation, desktop attachment and restoration.
- [Rust migration](../../desktop-host/docs/NATIVE-RUNTIME-INTEGRATION-PLAN.md) documents the boundary between native execution and development tools.
- [Layout coverage](../../frontend/docs/LAYOUT-REGRESSION.md) describes the viewport matrix and negative control.

New reports stay local in the two evidence directories. Publish only aggregated results without user paths, credentials or raw diagnostics.
