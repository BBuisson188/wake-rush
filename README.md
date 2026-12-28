# wake-rush
3D arcade powerboat racing game with offline iPad support.

## Development handoff
- [Master game design](GAME_DESIGN.md) — requirements, controls, courses, modes, offline play and acceptance criteria.
- [AGENTS.md](AGENTS.md) — permanent Codex Cloud development and automatic deployment rules.
- [Visual references](docs/VISUAL_REFERENCES.md) — credited real-world photographs and original illustrated concepts.
- [Live game (GitHub Pages)](https://bbuisson188.github.io/wake-rush/) — sole owner testing URL; check the game's actual build ID as development progresses.

## Cloud workflow

In the existing Codex Cloud checkout, use Node 24 and `npm ci`. Run `npm run dev` for development. Use `npm run lint && npm run build && npm test` for release checks. The Chromium browser test uses `CHROME_BIN` or the Cloud image's /usr/bin/chromium. Vite builds for Safari 17. Production builds generate the short commit ID, release notes and a digest list for the service worker. Rebuild after committing to check the release identity.

Start on current main. Push a verified owner commit to a fresh same-repository `codex/**` branch for automatic testing, fast-forward promotion, and dispatch of the main build. A divergent branch needs reconciliation and fresh tests. Only main publishes dist. The workflow waits for any legacy Pages branch publication before publishing the built artifact. GitHub Actions as the Pages source avoids the temporary exposure of unbuilt files during a legacy publication.

## Free Ride

Use both thumbs in landscape. Drag near the wheel to steer. Slide the throttle up or down and release to retain power. Hold REV at idle. Tap boost for five seconds of extra power, then allow ten seconds to recharge. The camera button switches views. The eye looks back while held. Open the question mark for keyboard and gamepad controls.

For offline use, add the game to the Home Screen in Safari and open it there online. Wait for **Offline Ready** in that app. Tap the indicator to check files and updates again before travelling. iPadOS can evict cached data. Reopen online if repair is needed.

Simulation runs at 60 fixed steps per second. Three.js renders procedural geometry, instanced trees, a reduced-resolution reflection and a dynamic wave mesh. Graphics resolution can decrease under sustained load. No external runtime services. Font and renderer licenses are in public/licenses.txt.

## Lake Lanier Quick Race

Use the title screen arrows and swatches to preview three boats in six colors. Each combination has a fixed number. The question mark and pause menu both open Controls. Swap controls moves steering and the entire throttle cluster. Selection, steering, camera, assistance and sound settings persist on this device.

In Quick Race, select Easy, Normal or Hard. Push up the throttle during the countdown. Cross the start line and complete three laps of the 3.07 km course, passing the highlighted gates in order. Keep odd green C markers to port and even red C markers to starboard. A missed gate needs a forward crossing. Use Pause → Return to course to recover at the previous gate at idle. One five-second boost is available per race. Best laps and finish times are saved per hull and difficulty.

## Cabo San Lucas

Select Cabo San Lucas at the top of the title screen, then Free Ride to try the waves. Run straight toward the arch at full throttle for the first jump. Ease off before a turn and line up before a crest. Steering is weaker in the air and a hard landing costs speed. Quick Race runs two 3.28 km laps through 15 gates per lap. Keep the yellow buoys on your left and orange on your right.

The simulator and shader both use the swell parameters in `src/ocean.ts`. The automated tests drive all three boats around the circuit, measure clearance and landing behavior, and verify that the route stays clear of rock. Browser checks cover switching between courses and restarting offline. These checks do not measure frame rates on a physical iPad.

## Updates

While connected, tap **Check for updates** on the title screen. Downloads are verified before switching builds. A running race or ride continues until you return to the menu. On versions before 0.3, tap the offline status to request a check. Verify the running build in the lower right and wait for **Offline Ready** before disconnecting.
