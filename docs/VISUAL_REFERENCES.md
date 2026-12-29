# Wake Rush — Visual Reference Guide
Reference photos below are linked directly to their verified Wikimedia Commons image URLs and source pages with credits. They are location and motion inspiration, not production textures or required network dependencies. If a thumbnail is blocked by GitHub's image proxy, the source page provides the photo. The original diagrams in images/ are committed to the repository and render independently of external image hosts. Build original geometry, materials, lighting and layouts from these concepts rather than copying a real racing venue or existing game. Keep this documentation outside the runtime bundle/offline cache.

## In-game controls and camera
![Original annotated landscape race HUD: floating half-wheel, persistent throttle, one boost, small turn warning](images/controls-hud.svg)

Use the scale/placement principle rather than treating this as an exact UI skin. The steering wheel is visual and extends below the lower edge; the underlying touch area is wide. Throttle stays where released and is adjusted smoothly. Boost is separate within right-thumb reach. Top-center turn arrow is small and relevant; position, lap, speed, timer and minimap do not obstruct water. Look behind/pause/camera controls can be small top-edge buttons; no obstructive text during play. 
Camera should feel close to the water behind the player's boat, with a stable horizon and readable gates. Smooth chase, subtle widening at speed, more noticeable but comfortable boost.

## Boat shapes and race motion
![Three original fictional boat shape studies for distinct silhouettes and handling](images/boat-silhouettes.svg)

- Deep-V: single pointed, tapered hull, pronounced V cross-section and recognizable cockpit; grounded balance.
- Catamaran: wide deck spanning two long parallel hulls with clear center tunnel, lower racing silhouette; long straight-line speed.
- Sprint: compact low-profile single-seat, small tightly angled tunnel hull and exposed outboard-like propulsion shape where appropriate; tight turns. Original designs, no branding.
- Reference [real offshore racing boats](https://commons.wikimedia.org/wiki/Category:Offshore_powerboat_racing), [P1 racing in Plymouth Sound](https://commons.wikimedia.org/wiki/File:P1_Powerboats_in_Plymouth_Sound_1.jpg), [offshore catamaran racing](https://commons.wikimedia.org/wiki/File:Class1_Oostende.jpg) and [Formula 1 powerboat turning at a buoy](https://commons.wikimedia.org/wiki/File:Formel1_Powerboat_Turnbuoy.jpg) for hull silhouette, lean, foam, spray and buoy scale. The linked pages give authors/licenses; not runtime assets.
- Surface should show believable ripples/crest patterns, directional wake V, spray and foam flowing from stern and turning hull. Scale appearance with speed and water state. Prioritize convincing movement and material detail over excessively complex meshes.

## Lake Lanier
![Lake Lanier at River Forks Park, wooded shoreline](https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ec/River_Forks_Park.jpg/960px-River_Forks_Park.jpg)

Photo: [River Forks Park.jpg](https://commons.wikimedia.org/wiki/File:River_Forks_Park.jpg), Mike Gonzalez (TheCoffee), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), unchanged image linked. 
Direction: blue-green freshwater, tree-clad shore, gentle ripples, docks and island silhouettes. Use dense-looking but instanced/low-detail vegetation and warm sun. Course shape should support wide straights and tight buoy turns.

## Cabo San Lucas
![Land's End rock formations at Cabo San Lucas](https://upload.wikimedia.org/wikipedia/commons/8/89/Cabo_San_Lucas_Rocks.jpg)

Photo: [Cabo San Lucas Rocks.jpg](https://commons.wikimedia.org/wiki/File:Cabo_San_Lucas_Rocks.jpg), The Jamoker, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/), unchanged image linked. 
Direction: El Arco and distinctive sculptural rock formations; deep blue, white spray, desert rock and big rolling swells. Emphasize rock silhouette, open-water jumps and visible shore boundaries. Additional [El Arco panoramic reference](https://commons.wikimedia.org/wiki/File:El_arco,_cabo_san_lucas.jpg).

## Bahamas
![Northern Exuma Islands, Bahamas](https://thumb.wikimedia.org/wikipedia/commons/thumb/7/75/Northern_Exuma_Islands_%28Bahamas%29_1.jpg/960px-Northern_Exuma_Islands_%28Bahamas%29_1.jpg)

Photo: [Northern Exuma Islands (Bahamas) 1.jpg](https://commons.wikimedia.org/wiki/File:Northern_Exuma_Islands_(Bahamas)_1.jpg), James St. John, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/), unchanged image linked.
Direction: shallow turquoise gradients into darker channels, white sandy beaches, palms, low tropical cays and bright sun. Convey depth with color and inexpensive shading. Show navigable channels; sandbar hazards should be readable and forgiving.

## Grand Canyon
![Lake Powell near Reflection Canyon with layered sandstone and narrow water](https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cf/Lake_Powell_near_Reflection_Canyon%2C_March_15%2C_2022._%28499cfdc3-26cc-44f3-8bce-945d1a1da65a%29.jpeg/500px-Lake_Powell_near_Reflection_Canyon%2C_March_15%2C_2022._%28499cfdc3-26cc-44f3-8bce-945d1a1da65a%29.jpeg)

Photo: [Lake Powell near Reflection Canyon, March 15, 2022](https://commons.wikimedia.org/wiki/File:Lake_Powell_near_Reflection_Canyon,_March_15,_2022._(499cfdc3-26cc-44f3-8bce-945d1a1da65a).jpeg), National Park Service, public domain in the United States (per source). Unchanged image linked. 
Direction: tall red sandstone, layered striation, deep natural shadows, winding corridors and wider passing areas. Grand Canyon is the game name; Lake Powell-style navigable water is visual inspiration; not an actual Grand Canyon speedboat course. One long point-to-point journey, no loops.

## Cape San Blas
![Aerial reference of St. Joseph Bay and the Gulf-facing sandy peninsula](https://upload.wikimedia.org/wikipedia/commons/b/bf/Saint_Joseph_Bay_Florida.jpg)

Photo: [Saint Joseph Bay Florida.jpg](https://commons.wikimedia.org/wiki/File:Saint_Joseph_Bay_Florida.jpg), USDA/FSA aerial orthophoto (uploader Cristellaria), [CC BY-SA 3.0 as listed on source page](https://creativecommons.org/licenses/by-sa/3.0/), unchanged image linked.
Direction: sandy peninsula separating sheltered bay and exposed Gulf. Make scenery recognizable but adapt land and water topology for a continuous legal circuit. Use the name **Cape San Blas**, never a fictional pun. About half calm bay and half large open-Gulf waves; 3 laps by default. Blend the wave zones gradually and keep the entire course on water.

For the entrance markers, see [USCG Light List Volume IV, January 2, 2025 web edition, via Landfall](https://github.com/mzthzw/landfall/tree/fff699133bad875a19b91c0b6fad583b7e5878c1/data). St. Joseph Bay Entrance Lighted Buoy 3 (LLNR 3035) flashes green every 4 seconds. Buoy 6 (LLNR 3050) flashes red every 2.5 seconds. The entrance range front light (LLNR 3025) uses a skeletal tower on piles. Only those descriptions informed the lights and tower. The floating drums, lattice silhouettes, scale, numbering and turn placements are original adaptations for visibility in the game.

## Layout studies
![Original route diagrams showing Lake Lanier buoy circuit, fictional Cape San Blas dual-zone loop and point-to-point canyon](images/course-concepts.svg)

All route sketches are planning diagrams only, not surveyed maps or exact asset layouts. The Cape has a fictional water connection at the base so boats can complete a circuit without crossing land. Codex should expand and tune the route and gate count to the actual game. Grand Canyon uses a long single direction, unlike circuit-based tracks. Keep course data scalable, gate arrows readable and recovery positions navigable.
