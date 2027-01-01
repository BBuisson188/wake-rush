# Wake Rush — Master Game Design
**Revision:** 2026-12-27 · **Status:** approved concept / implementation starting

This is the product brief for Codex. Read [AGENTS.md](AGENTS.md) for standing engineering and automatic deployment instructions; see [Visual Reference Guide](docs/VISUAL_REFERENCES.md) for art direction, location photos and annotated diagrams. Latest owner instructions supersede earlier proposals. The game is original: do not clone an existing game's levels, models, art, audio, UI or branding.

## 1. Product vision and priorities

Wake Rush is a single-player, landscape, third-person 3D arcade powerboat racing game inspired by the family's new remote-control speedboat. It should feel fast, joyful, physical and accessible to a child but rewarding to practice for adults. Realistic-looking boats, scenery, water and sound; forgiving arcade physics rather than a naval simulator. The player should enjoy simply driving in Free Ride even before racing exists. The main testing and playing platform is an older sixth-generation iPad (A10 Fusion, 2 GB device RAM, iPadOS 17.7.11/Safari); newer iPads, iPhones and desktop browsers are secondary. The family may play on a plane with no Wi-Fi. A complete offline game, not a cloud-streamed game, is required. No accounts, ads, subscriptions, paid hosting, monetization or compulsory network connection. An optional Cloudflare leaderboard shares anonymous results across devices. Everything unlocked at launch. No fuel consumption, currency, upgrades or grind. No multiplayer for initial release.

**Priorities in order:** enjoyable driving and robust controls; reliable older iPad and offline launch; fair and understandable racing; visual realism within the performance budget; breadth and polish. Build a genuinely enjoyable playable vertical slice first, then expand with composable systems. Codex owns architecture, design implementation, research, original content creation, tuning, testing and sensible decisions about unspecified details. Don't repeatedly ask the owner for minor tuning choices; explain meaningful assumptions and make them easy to change.

## 2. Race loop

- One player plus five AI boats (six racers total) in Quick Race and Championship. Stationary six-boat grid, 3–2–1–GO countdown. Equal rules, boost and recovery for AI. Easy, Normal, Hard difficulty.
- Standard races last about 2–4 minutes (tunable by layout, scale, lap count and boat speed). Start, finish, ordered buoy gates, then results, rematch or main menu. Boats race through paired visible buoys; allow choice of line across open water rather than an invisible road. Gates must be passed in order and in the correct direction. Use swept crossing tests to avoid skipping gates at high speed. Missed gates/wrong way: show friendly guidance; no shortcut or lap credit.
- Ongoing position based on legitimate ordered progress and distance along the course, not straight-line distance to finish. Finish order resolves ties consistently. HUD shows position (e.g. 2/6), lap (or point-to-point progress), speed (MPH default), elapsed time and optional minimap. Keep water/boats visible; no giant UI overlay. Display finished results and best records. Pause freezes player, AI, timers, boost and simulation waves; restart immediately resets race.
- AI should have varied personalities (aggressive, conservative, rough-water specialist), believable throttle management, legal gate passage, overtaking, collisions/recovery and imperfect choices. Avoid obvious rubber-banding/teleporting; easy difficulty is forgiving, not broken. AI uses its one boost strategically. Favor deterministic reproducible testing; allow variance between races.
- Course authoring should support both circuits and point-to-point; common spline/route/checkpoint metadata for AI, timing, recovery, navigation, minimap and scenery placement.

![Conceptual buoy gates and circuit](docs/images/course-concepts.svg)

## 3. Boats and customization

Three distinct unbranded fictional designs; realistic hull shapes, texture-based detail, low to moderate polygon count. Every boat available on every course from the beginning. Differ only by meaningful gameplay traits, not arbitrary visual skins. Simple visible driver/cockpit where appropriate (not expensive character animation). Select exterior color and race number; competitors have clearly distinguishable paint. Suggested stats are relative tuning targets, not real-world claims.

| Boat | Speed | Handling | Rough water | Character |
|---|---|---|---|---|
| Deep-V Speedboat | High (8/10) | Good (8/10) | Excellent (8.5/10) | Balanced, predictable acceleration, V-hull, reliable in waves. Default beginner-friendly choice. |
| Racing Catamaran | Highest (10/10) | Moderate (6/10) | Moderate (6.5/10) | Twin hull, long fast straightaways, more demanding in tight turns and big waves. |
| Sprint Racer | Moderate (7/10) | Highest (10/10) | Lower (4/10) | Small lightweight single-seat tunnel-style race boat, agile tight corners, more disturbed by large swells. |

Tune acceleration, power, drag, lateral grip/drift, turn response, stability, weight, buoyancy and airborne behavior independently; balance so no boat wins everywhere. No real manufacturers' logos or exact model copies required. See silhouette art and photo inspiration in the visual guide.

## 4. Course roster — five launch locations

All are original fictional navigable routes inspired by real locations rather than geographically exact maps. Maintain the correct display names below. Course scenery must convey a distinct place and its driving challenge. Provide sightlines to gates and enough space for six boats; test all three hulls on each. Gate layout, scale, exact lap duration, route direction and landscape are delegated to Codex.

| Course | Difficulty (suggested) | Race format | Default conditions | Key challenge |
|---|---|---|---|---|
| Lake Lanier | Beginner | 3 laps | Sunny summer | Speed, cornering, wooded island/dock avoidance |
| Cabo San Lucas | Advanced | 2 laps | Sunny, substantial ocean swell | Wave jumps, speed, landings around rocky formations |
| Bahamas | Technical | 3 laps | Sunny brilliant turquoise water | Tight corners, sandbars, lighthouse hairpin |
| Grand Canyon | Expert | One long point-to-point race, **no laps** | Bright sun and dramatic shadows | Technical steering in weaving canyon corridors |
| Cape San Blas | Intermediate/advanced | 3 laps (tunable to 2 if needed) | Sunny, mixed calm and rough water | Choose boat and throttle for two very different water environments |

### Lake Lanier — Georgia, USA

Freshwater, natural deep blue-green lake, gentle ripples and small wakes, heavily wooded shorelines and islands, docks, occasional lake houses and safe shore boundaries. Rolling turns around islands and buoy gates, broad straights, warm summer afternoon lighting; best learning course. Have a few tighter turns and wakes but no major ocean swells/jump focus. Reference: [Lake Lanier photographs](docs/VISUAL_REFERENCES.md#lake-lanier).

### Cabo San Lucas — Baja California Sur, Mexico

Dramatic rugged desert headlands inspired by Land's End and El Arco (recognizable natural rock arch), deep-blue ocean, sweeping high-speed turns around landmark rock shapes and big rolling waves. Intentionally encourage jumps and smooth landings. Wide open water plus navigable turns around rocks; avoid collision-prone narrow choke points right under the arch unless tested. Coastline, rugged cliffs, rocky spires and arch form the landmark silhouette. Reference: [Cabo San Lucas photographs](docs/VISUAL_REFERENCES.md#cabo-san-lucas).

### Bahamas

Exuma-like tropical islands, translucent-looking turquoise shallow water and deeper blue channels, white sand beaches, palms, sandbars, sun, scattered cays. Narrow passages lead into fast straights; visible shallow hazards with forgiving recovery. Moderate waves and occasional jumps. Brightest course; expensive transparency/caustics optional, approximate efficiently. Reference: [Bahamas photographs](docs/VISUAL_REFERENCES.md#bahamas).

### Grand Canyon

A fictional waterway evoking Grand Canyon red-orange layered rock, tall dramatic sandstone canyon walls and Lake Powell-style navigable water. One extended start-to-finish course: do not loop, backtrack or count laps. Weave up through many turns, blind corners, varied cliff shapes and narrowing/widening passages; include passing areas. Wide, relatively calm passing pools funnel into rough rapids. An angled entry exposes the hull to a sideways push and yaw. Reward lining up before the whitewater. Strong depth, shade and layered cliff textures, readable directional navigation before obscured turns. The course is inspired by real geology, not a claim that the actual Grand Canyon is a speedboat venue. Reference: [Grand Canyon / Lake Powell photographs](docs/VISUAL_REFERENCES.md#grand-canyon).

### Cape San Blas — Florida, USA

Use **Cape San Blas** (the real spelling), never Cape Sand Blast. Race through a fictional circuit inspired by St. Joseph Bay, the cape/peninsula and Gulf of Mexico. Roughly half each lap on the calm, sheltered bay side with high-speed sections; leave the bay through a fictional navigable cut, race in exposed open Gulf water with rolling waves and jumps, then round the sandy tip back into the bay. Place one large lighted buoy on the inside of each turn. **Do not require crossing land** to close the loop; use geography compressed or adapted for a continuous racing circuit. Smooth wave-amplitude transitions, not abrupt discontinuities; the physics, surface appearance and AI must all respect local water zones. White dunes, coastal vegetation, beaches, sea-blue/turquoise water, contrasting rough foam outside and calm bay inside. Default 3 laps; 2 acceptable if timing/playtesting warrants. Reference: [Cape San Blas photographs and course sketch](docs/VISUAL_REFERENCES.md#cape-san-blas).

## 5. Driving, water and collisions

The boat must not behave like a car pasted on flat blue ground. Model arcade boating with inexpensive mathematics, not full fluid simulation.
- Persistent forward momentum, gradual acceleration/deceleration based on engine power, inertia, steer response that changes with speed, lateral slip and banking/roll in turns. Throttle is power, not a direct speed setpoint. Low throttle before a hairpin or swell may yield better lap times.
- Water surface and boat buoyancy use consistent wave functions. Boats bob, pitch, roll, crest and become airborne when fast enough; gravity and water contact create readable jumps, limited airborne steering/landing influence and forgiving landing response. Hard landings cost speed. Do not fake jumps solely in camera visuals.
- Lake ripples, ocean swells, wind and zone-dependent waves. Wake/spray/foam are visible and scale with speed and turns. Other boats' wakes mildly disturb a crossing hull; approximate locally, not a global solver. Use quality-scalable visual effects.
- **Light contact** with boat or buoy: forgiving bounce/slowdown. Hard landing: temporary speed loss. No permanent damage, damage meter, repair or waiting. Collisions must not trap a boat forever.
- **Major crash** (capsize, driving onto land, leaving the river at either end or getting stuck): immediate automatic reposition to nearby safe, legal course location, upright and aligned to route, no extra progress, at zero actual speed and throttle idle. No artificial delay, countdown or added time penalty. Elapsed race time naturally continues; restart from rest is the penalty. Recover to a previously reachable safe position, not ahead of the missed gate. Avoid overlapping racers and repeated reset loops; short collision suppression if necessary. Same rule for AI. In Free Ride find nearby valid water. Do not replenish boost on recovery.
- Low-speed reverse is useful in Free Ride; use a deliberate input rather than accidentally reversing when slowing down. Codex chooses a sensible neutral/low-speed reverse UX.
- Smooth fixed/substepped simulation with frame-rate independent physics; recovery, timers and inputs consistent at 30/60 FPS. Cap long tab-resume deltas and pause cleanly on backgrounding.

## 6. Strategic boost — required

One boost per racer per **race**, not per lap. The player chooses when to use it; no refill from buoys or crashes. Same allowance in competitive races for AI. Starter tuning: approximately 5 seconds, up to ~35% higher top speed, strong acceleration; tune for balance. Boost activates at most once, normal steering remains possible but sharper turns/landings are harder at high speed. Camera pulls back/widens a little, engine pitch/intensity and wake/spray increase. Indicate active time and then clearly dim the used button. Restore normal handling/power after boost ends, retain physically believable momentum. No boosts or damage pickups. Time Trial has one per timed run; Free Ride has reusable boost with a short cooldown (tune). Race restart/new race naturally replenishes. A crash mid-boost ends boost without refund.

## 7. Input and camera

![Touchscreen HUD and navigation concept](docs/images/controls-hud.svg)

Landscape touchscreen is the main input. Keep Resume visible at the top of every paused view while longer lists scroll independently. Suppress double-tap zoom without interfering with simultaneous steering and throttle. Touch targets generous for sixth-gen iPad; use safe areas, prevent page scrolling/zoom/callouts during races; true multi-touch so both thumbs work simultaneously. Handle pointer capture, release, cancellation, orientation change, pause and lost focus without stuck steering or ghost boost.

**Left hand — animated half-wheel steering:** visible top half of a steering wheel near lower left, wider invisible touch zone. Touch anywhere in zone establishes a temporary neutral origin (floating joystick-style); relative horizontal drag yields analog left/right steering with configurable deadzone and sensitivity, saturating at max. No need to drag exactly on wheel. Wheel rotates proportionally as visual feedback; release auto-centers steering, not boat momentum. Smooth response without lag.

**Right hand — persistent marine throttle:** vertical lever lower right; push forward for more power, pull back for less, continuously variable 0–100%; thumb release preserves lever position and power until changed. Throttle starts/resets at zero before race/recovery and remains deliberate. Fully forward full power, bottom idle; provide simple safe reverse control at low speed. Do not abruptly jump a lever when first touching away from its current position unless chosen/tested as an explicit alternate control. Boost button near inner side of throttle, easily pressed independently; one-use state visible. Optional auto-accelerate and conventional hold-to-accelerate alternate for younger players/traditional racing preference; preserve persistent throttle as the default.

**Gamepad** (if detected by browser's Gamepad API): left stick steering; right trigger increases persistent throttle, left trigger decreases it; release retains value. A/Cross boost; Y/Triangle camera; shoulder look behind; Start/Options pause. Conventional hold-to-accelerate alternate. Support standard mapped controllers, adjustable deadzone, optional vibration where supported; gracefully fall back to touch and do not promise older PS3 compatibility. Support keyboard on desktop (sensible arrow/WASD or equivalent and boost/pause/camera keys); show bindings. Input state must never carry a stuck key/trigger when disconnected.

**Camera:** default close third-person chase, far elevated chase as second required camera; both smoothly follow hull heading/position, damp roll/pitch, don't harshly shake with waves or clip through canyon/land. Show horizon and upcoming gates. Speed-sensitive FOV/distance with restrained boost effect, optional reduced-motion comfort. Look-behind control. Cockpit and elevated/stationary RC camera for Free Ride are optional later if resources allow; prioritize good chase cameras. Menus and orientation prompts must be usable before entering full-screen/landscape; avoid relying on orientation locking support.

## 8. Smart navigation HUD

Small semi-transparent indicator near **top center**, never a large obstructive overlay. Function 1: proactive route-turn warning, with a compact arrow and remaining route distance (e.g. 800 m), shapes for straight where useful, slight left/right, ordinary left/right, sharp/hairpin/U-turn. Derive turn severity and along-route distance from course geometry / authored metadata; not the live heading arrow to a buoy. Scale warning onset by current speed and severity (higher speed/sharper bend -> earlier warning), fade or hide on irrelevant straights. White ahead, amber approaching, red imminent; shape + distance always communicate independent of color. Tune lookahead, hysteresis and readability on actual screen; no flickering or rapid switching.

Function 2: checkpoint guidance when approaching required gate or off course/missed checkpoint/wrong-way. Highlight next gate subtly (buoy color, direction marker), use distinct return-to-gate bearing arrow if necessary. Normal turn warning resumes when on route. Avoid conflicting simultaneous arrows; prioritize off-course recovery. Navigation settings: Smart default, Always On, Off. Separate minimap and checkpoint highlighting toggles, MPH/KM/H and meters/feet. Ensure gates remain visually clear without help and essential race status stays legible. Especially valuable in canyon blind corners and rough ocean waves.

## 9. Modes, records and UI

- **Quick Race:** choose one of five tracks, one of three boats with color/number, difficulty and conditions; six boats; results / rematch / course/boat select / menu.
- **Time Trial:** solo timed practice, best lap and race per course/boat (and distinguish active rules/conditions as appropriate); optional local ghost replay of previous best without collisions. Point-to-point best time for Grand Canyon. Also track highest recorded speed.
- **Campaign (Championship):** Lake Lanier, Cape San Blas, Cabo San Lucas, Bahamas and Grand Canyon. Score 10/6/4/3/2/1 for places 1–6 using the race order when the player finishes. Break local ties by wins, second places and latest finish. Save standings between rounds. Show the final podium and player ranking. AI keep their hulls and colors. Easy allows unlimited restarts, Normal allows one per season, Hard locks the boat and has no restarts. Exiting mid-race consumes a restart if available. Retirement earns sixth and counts toward the local championship.
- **Leaderboards:** a public top ten for each course and the campaign, separately on Easy, Normal and Hard. Course boards include timed race finishes, ranked by place then milliseconds. A campaign needs five valid times. Rank by points, wins, second places then total milliseconds. Earlier accepted ties stay ahead. Prompt for an editable public display name or Guest before submitting a qualifying result. Remember the last name on this device and keep the chosen name with each queued score. Combine final-round and campaign prompts. No credentials required. Read cached boards offline and queue scores independently of the game cache.
- **Free Ride:** explore water, jump waves and just drive without racing pressure. Reusable boost after cooldown; optional opponents only if useful and not intrusive. No checkpoint/lap obligation. Pause, exit and restart.
- Large touchscreen-friendly menu: Wake Rush title, four mode buttons, Garage (boat/color/number preview), Settings; persistent build identification, Offline Ready and Check for Updates/What's New. Keep out decorative filler. A scenic title background; no user account.
- Settings: music/SFX sliders/mute; graphics Auto/Low/Medium/High; navigation assistance, minimap, checkpoint highlights; units, steering sensitivity, auto-throttle/control variant, reduced camera motion if implemented; accessible readable contrast. Save settings, records and championship using versioned local storage/IndexedDB as appropriate; survive safe upgrades. Race replay and multiplayer explicitly later/out-of-scope, no stunt scoring initially.
- Selectable weather/lighting per course: Sunny, Sunset, Overcast, Stormy. Course defaults above; storms can increase wave heights and affect handling, but preserve course personality (Cape bay remains comparatively calmer than Gulf). Make variations inexpensive and test playability; optional high-detail effects.

## 10. Art and sound

Realistic-looking textures and silhouettes on lightweight original geometry; not cartoonish, and not photorealism at the expense of frame rate. Aim for believable sunlight, hull materials, water color/reflections, readable orange/bright buoys, foamy wakes, spray, environmental silhouettes; procedural/instanced props, shared materials, baked lighting and textures, LOD and skyboxes where useful. Keep draw calls and asset sizes controlled. No real logos, third-party game asset copying or dependent hotlinks; use original creations or properly licensed assets with credits. Visual references are inspiration only, not assumed production textures; do not copy photo backgrounds into track without rights. [Visual reference guide](docs/VISUAL_REFERENCES.md) includes location images, appearance and sketches.

Sound is crucial: distinct engine tones with throttle/RPM and speed response; revs during air time, water slaps, splash on landing and crash, wind increasing with speed, directional nearby engines with efficient source limits, countdown/finish cues, optional original/licensed music (menu/race separately controllable), independent volume/mute. All game audio included offline, never streams. Use appropriate licensed or original synthesized effects; initialize Web Audio from user gesture and handle Safari audio/background/interruption gracefully. Avoid annoying continuous clipping or overly loud boost. Music is optional; no protected tracks or melodies.

## 11. Browser technical constraints / offline

- Codex selects technical architecture. Lightweight Three.js/WebGL is a sensible candidate; not mandatory. Static browser build hosted on GitHub Pages under /wake-rush/, HTTPS; no WebGPU-only features or server-side routing. A build can use Node/tooling in cloud, but no Node runtime for player. Use relative/base-path-correct URLs for scripts, worker, icons, textures, manifest, audio and routes.
- Target stable **30 FPS** on 6th-generation iPad, ~60 on newer devices where feasible. Start with a lightweight playable build and measure early. 2 GB device RAM is total system memory, not a JS allowance. Avoid high-resolution assets and excessive allocations. Optimize water, terrain, scene visibility, shadows, reflections, particle pools, device pixel ratio, draw calls, texture compression with supported fallbacks, memory disposal. Auto quality scales on device capability and measured frame time with stable thresholds; manually selectable. Gracefully handle WebGL context loss and unsupported features. Do not turn off gameplay-critical gates, physics or AI for appearance. Avoid stalling on shader compile and asset load during a race.
- **Complete offline PWA:** installable via Safari Add to Home Screen where supported. Service worker caches app shell, all essential runtime and all available boats/courses/audio/textures/levels/fonts; Cache Storage + local save store. Target initial complete download ideally under 50 MB (a budget, not permission to omit content). No external CDN, analytics, login, runtime image fetches or telemetry. Only optional score sync uses an external API. No assumption that leaving an open browser tab suffices. Precache/warm and verify a versioned manifest with progress and retry; only show Offline Ready after all assets for that installed release verified. If offline before setup, show clear explanation instead of silent failure.
- Airplane-mode cold-launch matters: after one successful online download, close Safari/Home Screen app, turn on airplane mode, reopen and play every installed mode/track/boat; even after OS restart where storage retained. Test installed PWA separately from Safari tab. iPadOS can evict web storage; do not promise permanent cache retention. Verify readiness before a trip; show missing data and repair when online.
- Online update: discover fresh release automatically and via button; do not activate during a race. Download and validate complete new version first, keep existing working version until safe swap, prompt or apply at menu, preserve saved settings and records, display current actual build version + notes. Avoid stale HTML/new chunk mixes; maintain cache coherence across updates/failed download. Never require owner to clear Safari's cache. Build identifier derived from deployed commit or equivalent (semver + short SHA); show on actual loaded game and include distinct release notes. Keep local saves independent of asset cache.

## 12. Phased delivery (owner wants playable live URL at every meaningful checkpoint)

1. **Foundation + playable slice:** static build + Pages CI deployment, PWA skeleton, version identity, one boat on Lake Lanier, water, camera and touch inputs; Free Ride early. Do not spend time on deployment-only throwaway demos. Produce something the family can actually drive; publish as soon as tested. 
2. **Racing:** buoy gates, ordered progress, six racers, AI, countdown, lap/finish results, position, boost and crash recovery. Smart navigation and minimap. Tune boat feel.
3. **Content:** three boat types, five distinctive courses including mixed water Cape San Blas and no-lap Grand Canyon, waves/jumps/wakes, scenery, setup options. Expand incrementally; deploy each coherent completed change, not one huge unreleased batch.
4. **Modes/polish:** Time Trial + records/ghost, Championship save/resume, Free Ride, Garage, settings, selectable weather, audio and comfort, results.
5. **Device polish:** continuous optimization throughout; complete offline content, cache update/failure testing, real iPad physical profiling and airplane-mode test, compatibility fixes. 
6. Further enhancements only after core works: cockpit/RC camera, replay, optional multiplayer or additional content. Don't spend early time on complex systems that do not improve driving.

## 13. Acceptance checklist

- [ ] First playable: on live Pages URL load, accelerate from a stop, steer with relative left half-wheel, release to center, right lever persists; simultaneously steer and change throttle; close/far chase, responsive speed and boat/water motion.
- [ ] Six racers: stationary start countdown, ordered gates and laps (point-to-point Grand Canyon), accurate position and timing, AI difficulty and varied behavior, wrong-way/missed gate and no shortcut exploits. All opponents and player have exactly one boost; boosts don't refill per lap or crash. 
- [ ] Light collisions and hard landings slow the boat. Canyon banks deflect it and reduce speed according to the impact angle. Capsizing and beaching trigger an instant reset at idle without a time penalty or extra progress.
- [ ] All five correct names, course-specific landscape, expected formats, contrasting local wave behavior on Cape San Blas, clear cliff/arch/hazard boundaries, appropriate wave jumping on Cabo. Boating feel and AI tested on every combination.
- [ ] HUD compact smart turn warning (shape + distance + speed-sensitive timing), correct turn/waypoint distinction, toggle controls, optional minimap/highlight. 
- [ ] All three boats visibly distinct, differentiated handling, colors/numbers, all unlocked. All four modes accessible; championship scores/resume, records and settings survive reload and update.
- [ ] Touch, keyboard, supported gamepad tested; background/pause/disconnect cancellation and multi-touch. Target 30 FPS on physical older iPad, verified long play without out-of-memory/context loss; browser emulation only preliminary evidence.
- [ ] All gameplay available offline once preloaded; installed PWA and Safari tested with network disabled, closed and reopened. Test failed update/partial cache and save persistence; accurate offline readiness. Reference documentation images not runtime assets.
- [ ] GitHub Actions green builds and fully automatic publish from completed, tested changes, with live actual version matching deployed commit and change notes. Owner never downloads/builds locally or approves routine merges. Unverified setup conditions reported truthfully (see AGENTS.md).
- [ ] Final report identifies what was tested automatically vs physically on iPad, known limitations and the next milestone. No pretend device or deployment validation.

## Lake Lanier implementation decisions · 0.2

- Three 3.07 km laps with 15 pairs of numbered C daymarks. Each location will have its own marker design. Lanier uses green odd numbers to port, red even numbers to starboard, and a damped swing on contact. Impacts slow and deflect the hull.
- Each of the three hulls has six paint options with a unique number per hull and paint combination. Every grid uses six different colors. Both Free Ride and Quick Race support swapping the steering and throttle sides.

## Cabo San Lucas implementation decisions · 0.3

- Free Ride and Quick Race share a course selector. Cabo opens first on upgrade. Subsequent launches restore the last course. Records are independent per course, boat and difficulty.
- Two 3.28 km laps pass through a wide arch on the first straight. Fifteen gates use large, floating yellow port and orange starboard buoys. The route gives the full field room to jump and land between the pillars.
- Three intersecting Pacific swells drive the visible mesh, buoy heights and boat motion. The hull follows the moving surface at low speed. At speed it can carry its upward velocity over a crest. Gravity brings it down, and impact speed relative to the water controls splash and speed loss. A jumping boat loses turning authority and can clear another hull. Lake Lanier retains its calm-water handling.

## Bahamas implementation decisions · 0.4

- Exuma is a technical circuit with 22 gates per 4.15 km lap, three laps and a 180-degree clockwise hairpin around a striped lighthouse at gates 6–8. Most openings are 70 m across, with an 86 m start. Paired blue and pink buoys share the gate number.
- White sand, palms and turquoise shallows indicate the cays. Swell amplitude is 39% of Cabo's so steering and throttle timing matter more than airtime.
- Every course previews two gates in Quick Race. The required gate is gold with distance. The following gate fades in pale blue, with an edge indicator outside the camera view. The minimap shows both. Crossing in order still determines progress. Recovery takes priority after a miss, and previews stop at the final finish.
- First launch defaults to Bahamas. Existing players keep their previous course selection.

## Cape San Blas and Grand Canyon implementation decisions · 0.5

- Both courses support Free Ride and Quick Race. A fresh game opens on Cape San Blas. Saved course selections carry over.
- Cape San Blas has three 3.14 km laps and 16 single lighted buoys. Leave green odd numbers to port and red even numbers to starboard. The gold target shows a safe line. The timing line extends 48 m toward the inside buoy and 144 m to the outside. The bay has 5.5% of Cabo's swell amplitude, rising smoothly to full height in the Gulf.
- Grand Canyon runs 8.17 km upstream through 45 stations including the start and finish. Five whitewater sections narrow to openings as tight as 42 m between the buoys. The current slows upstream travel, catches angled bows and turns them farther across the flow. The HUD tracks distance as a percentage and scrolls the map with the boat. Only finish times count for records.

## Navigation and whitewater changes · 0.6

- As of 0.6.1, Cape San Blas keeps the signs in two steady rows above the water. They follow the lights horizontally. A compact translucent arrow and mark number preview the next pass above the gold sign. The large arrow and text show the passing side. Red means pass left, green means pass right. Distance measures the remaining approach to the crossing plane. A missed crossing still gets a recovery arrow. Paired gates elsewhere keep their centered targets.
- Grand Canyon retains its sharp bends and wide passing pools. The five chutes narrow to 32, 26, 20, 24 and 20 metres of usable water, matching the buoy spacing. Short breaking crests rock the hull while the prop stays in the water. Eddies change the heading of even a well-aligned boat. Angled entries amplify the lateral push and bow rotation.

## Grand Canyon contact · 0.7.1

Canyon side walls deflect the boat back into the water. A scrape costs less speed than a head-on hit. Preserve throttle, active boost and checkpoint progress. Apply the same collision rules to AI boats and Free Ride. Only the ends of the river use automatic boundary recovery. Return to course remains available from Pause during a race.

## Grand Canyon handling · 0.7.2

All hulls should clear each chute from a straight, centered entry with the wheel released. Small deviations settle while angled approaches still expose the hull to stronger sideways force and rotation. Eddies continue to rock the boat and slow upstream travel. AI pilots steer using the visible course and boat state without sampling the eddy force ahead of the physics step. Gate spacing and wall contact rules stay unchanged.
