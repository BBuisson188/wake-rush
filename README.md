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

Use both thumbs in landscape. Tap Pause, then Resume at the top right to continue. The controls list scrolls separately. Drag near the wheel to steer. Slide the throttle up or down and release to retain power. Hold REV at idle. Tap boost for five seconds of extra power, then allow ten seconds to recharge. The camera button switches views. The eye looks back while held. Open the question mark for keyboard and gamepad controls.

For offline use, add the game to the Home Screen in Safari and open it there online. Wait for **Offline Ready** in that app. Tap the indicator to check files and updates again before travelling. iPadOS can evict cached data. Reopen online if repair is needed.

Simulation runs at 60 fixed steps per second. Three.js renders procedural geometry, instanced trees, a reduced-resolution reflection and a dynamic wave mesh. Graphics resolution can decrease under sustained load. Gameplay runs entirely on the device. Font and renderer licenses are in public/licenses.txt.

## Lake Lanier Quick Race

Use the title screen arrows and swatches to preview three boats in six colors. Each combination has a fixed number. The question mark and pause menu both open Controls. Swap controls moves steering and the entire throttle cluster. Selection, steering, camera, assistance and sound settings persist on this device.

In Quick Race, select Easy, Normal or Hard. Push up the throttle during the countdown. Cross the start line and complete three laps of the 3.07 km course, passing the highlighted gates in order. Keep odd green C markers to port and even red C markers to starboard. A missed gate needs a forward crossing. Use Pause → Return to course to recover at the previous gate at idle. One five-second boost is available per race. Best laps and finish times are saved per hull and difficulty.

## Campaign and shared scores

Select **Campaign** to start or resume the five-event championship. Easy permits unlimited restarts, Normal permits one per campaign, and Hard locks the starting boat and disables restarts. Pause to take a break. Closing the app mid-event consumes a restart or retires the boat in sixth. A retirement still earns one championship point. The final podium is local. Sharing a campaign requires five timed finishes, each between one minute and 24 hours.

Open **Leaderboards** to pick a course or Campaign and a difficulty. Reads are public. Quick Race and individual campaign finishes count for course boards. The same player can have multiple entries. The game shows the last downloaded board when offline. Tap **Refresh** to fetch it again.

Qualifying finishes prompt for a public display name of up to 16 characters. The last entered name is editable each time. Use Guest for an unnamed result. No account or code is required. When offline, the game estimates qualification using the saved board and checks again on reconnect. Queued scores survive separately in local storage. A dot on Leaderboards means results are pending. Open the game online to sync. It retries on reconnect, foregrounding and periodically while open. Sync checks the latest top ten before writing and retries the same result UUID after an interruption. Device storage eviction can remove local saves.

The Cloudflare Worker is independent of Pages and is never required for play. The Worker accepts JSON submissions from the Pages origin with an optional name. Before deploying `cloudflare/worker.mjs` for the first time, check `PRAGMA table_info(wr_scores)` and run `cloudflare/add-names.sql` once if the name column is missing. Keep the DB binding and existing scores. Pages deploys only the game. Use the mocked Worker in the automated tests for all synthetic submissions.

## Cabo San Lucas

Select Cabo San Lucas at the top of the title screen, then Free Ride to try the waves. Run straight toward the arch at full throttle for the first jump. Ease off before a turn and line up before a crest. Steering is weaker in the air and a hard landing costs speed. Quick Race runs two 3.28 km laps through 15 gates per lap. Keep the yellow buoys on your left and orange on your right.

The simulator and shader both use the swell parameters in `src/ocean.ts`. The automated tests drive all three boats around the circuit, measure clearance and landing behavior, and verify that the route stays clear of rock. Browser checks cover switching between courses and restarting offline. These checks do not measure frame rates on a physical iPad.

## Updates

While connected, tap **Check for updates** on the title screen. Downloads are verified before switching builds. A running race or ride continues until you return to the menu. On versions before 0.3, tap the offline status to request a check. Verify the running build in the lower right and wait for **Offline Ready** before disconnecting.

## Bahamas and gate previews

Select **Bahamas** above the title. Free Ride uses the same cays and channels as the three-lap race. Each 4.15 km lap passes 22 gates. Both buoys carry the gate number, with blue on the left and pink on the right. Ease off as you approach Gate 6. Turn right around the lighthouse through Gate 7 and aim back along the other side of the island through Gate 8.

In Quick Race on courses with paired buoys, gold shows the gate to cross, including the distance to its center. A lighter blue marker fades in for the following gate. Watch the edges for directions to gates outside the camera view. If you miss a gate, follow the return arrow to approach it again. The course still requires a forward crossing. Use **Controls → Gate & turn hints** to hide the on-water labels.

The island mesh, shallow-water texture and collision checks share the footprint data in `src/exuma.ts`. The shader samples the depth texture and scales the Pacific swells to match the calmer racing surface. The complete 0.4 build occupies about 0.75 MB before transfer compression.

## Cape San Blas and Grand Canyon

**Cape San Blas** starts in St. Joseph Bay. Race through the cut into open Gulf swells, then around the sandy tip back to shelter. Each of the 16 turns has one lighted buoy on the inside. Follow the gold arrow above the current buoy and look for pale blue above the next one. Pass left of red and right of green. The distance counts down to the crossing, even on a wide line. Quick Race covers three 3.14 km laps.

**Grand Canyon** is an 8.17 km upstream run. Use the wide pools to pass. When **Rapids ahead** appears, straighten your bow along the narrow channel. The narrowest chutes have just 20 m of navigable water. Once aligned, release the wheel. The current steadies small heading errors but pushes harder against a broadside hull. Steer as needed for the exit turn. Canyon wall contacts bounce you back into the water and slow you according to the impact angle. Throttle and boost stay active. Follow the scrolling map to the finish. Progress appears as a percentage, and the game saves your best finish time.

Both routes use the geometry and wave parameters in `src/waters.ts`. Tests sample racing lanes, check buoy passing rules and compare the effects of different entry angles in all five rapids.
