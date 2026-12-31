# Arena field notes

## Play

Choose **Arena → Create arena → Last player standing**. Copy the invite or give friends the eight-character code. Everyone picks a courier and readies up. The host starts when all seats are ready. You can pick the same courier. Your P number stays distinct. Classic Arena retains the original two-player rules and ten-character codes.

Competitive uses a fixed pickup order and timers. Party randomizes drops and enables abilities, traps, monsters, map events and bonuses. Change the preset first, then customize the player limit, 3/5/7/9 rounds, 45/60/90/120 seconds, stage rotation, weapon pool, abilities, tonics, bonuses, map events, hazards and ambushes. Rule changes clear ready checks. Switching maps or editing rules during a match is disabled. Use the results screen to rematch or return to the lobby.

| Action | Online or P1 | Local P2 | Standard controller |
| --- | --- | --- | --- |
| Move | A / D | Left / right | Left stick |
| Jump twice | Space or W | Up | A |
| Dash | F or left Shift | K | B |
| Aim and attack | Mouse and left button | Face target and hold Down | Right stick and RT |
| Collect | E | Right Shift | X |
| Reload | R or G | L | Y |
| Drop through | S | J | LB |
| Throw weapon, back to pistol | Q | U | LT |
| Courier ability | Right click or C | I | RB |
| Spectate next survivor | Tab or click | Shared view | RB when out |

**Play alone.** Choose **Arena → Same keyboard → Play alone with bots**. Add one to four bots and give each its own level: Easy, Normal, Hard, Expert or Training dummy. When you are out, the rest of the round plays faster. Online, the host can fill empty seats with bots. A person who joins a full lobby takes the last bot's seat. Bots never keep an empty room or the next round running.

Same-screen play assigns the first controller to P2. Keyboard defaults follow the existing binding slots. R, left Shift and U are shortcuts when unbound. Left click is reserved for Arena fire. Settings includes Reduced Arena effects, Ambient motion, High contrast and Show codenames. Arena hit shake is on unless the system asks for reduced motion. Settings turns it off. Last Player Standing targets desktop keyboard/mouse and standard gamepads.

## Match and balance

Each player has one life and 150 HP. Tonics restore up to 30 HP. Win the most rounds. Simultaneous eliminations can draw. Timeout closes a damaging ring until even its center is unsafe. Only tied leaders play tiebreaks. Three drawn tiebreaks settle by damage, then eliminations, then shared victory.

**Stay in the room.** A lost connection reserves a private seat for 40 seconds. The fighter stops receiving inputs but remains vulnerable. Timers keep running. In a duel the next round waits for recovery or expiry. Larger matches continue while at least two remain online. Offline fighters skip new rounds. A connected player takes over the host controls when necessary. Use Reconnect on the original browser, or open the invitation there. Moving a seat to another tab closes its previous connection. The public invitation only carries the room code. Explicit leave releases a seat immediately. After expiry, join the same code as a fresh fighter and watch until the next eligible round. A host can return from standings to the waiting lobby. Empty rooms last about a minute. Rooms live in server memory and a restart ends them.

**Choose your timing.** The pistol has a real magazine with unlimited reserves. Shoot accurately on the run. The SMG spreads under sustained fire. The shotgun favors close range. The sniper locks its aim for the last four ticks of its nine-tick charge. Sidestep the thin red line. Sweep a crowd with the axe, step forward and break crates with the pickaxe, or push an enemy farther away with the spear tip. Lifts, walls and crates intercept fire. Aqua ledges let shots through. Each swing can hit each exposed opponent once.

All pickups use the same six or seven anchors per map. Watch the beam for one second, then press Collect. The nearest eligible claimant wins. Exact ties rotate. Moving onto a pad too early can redirect its arrival. A duel has up to two regular drops and a full room has up to four. Unclaimed drops rotate after 18 seconds including preview. Competitive rotates pads and weapons in order. Party shuffles them on the server. Healing, bonuses, hazards, map events and ambushes have their own switches.

| Temporary benefit | Duration | Rule |
| --- | --- | --- |
| Weapon | 12 seconds | Replaces the previous weapon. Discard, expiry or an empty reserve and magazine restore the pistol. |
| Tideguard | 6 seconds | Absorbs 25 damage. Excess damage reaches HP. Pits and overtime bypass it. |
| Gale Feather | 8 seconds | One extra jump after the double jump. |
| Forge Spark | 7 seconds | One extra dash after at least 16 ticks. Walls still stop you. |

One bonus at a time. A different bonus replaces it. Death and round resets clear all temporary benefits. The server resolves each live tick in this order.

1. Update event geometry, expire timers, process discard and move fighters.
2. Resolve pickup presses. Preserve the pistol's magazine and remaining reload while stowed. A new weapon inherits recovery and has at least eight ticks of equip delay.
3. Advance attacks, reloads and projectiles. Only an active melee swing, committed sniper shot or ongoing burst finishes past expiry. Already fired shots remain in flight. Recovery overlaps reload, and a tap in the last six ticks can queue a shot.
4. Resolve traps, monsters, damage and round outcomes. The last attacker keeps knockout credit for four seconds.

**Use the whole weapon.** Shots push the shooter back. Aim a shotgun or sniper down in midair for extra height. A standing fighter is never lifted. The first half of a melee swing sends a shot back at whoever fired it, if the shot arrives from the front. Throwing a weapon deals 15 damage and staggers for 16 ticks. The staggered fighter cannot act. Corners forgive an overlap of up to six pixels.

**Pick a courier for the ability.** Abilities are on in Party and off in Competitive. The host can switch them. Every courier shares the same body, speed and HP.

| Courier | Ability | Cooldown | Effect |
| --- | --- | --- | --- |
| Cinder | Ember Dash | 7 s | Dash and leave burning embers. They need a moment to light and never burn their owner. |
| Vulcan | Forge Slam | 8 s | Leap, then crash down. Hits grounded fighters nearby and breaks crates. |
| Sol | Sunburst | 8 s | Send a slow orb. Press again to set it off after a short fuse. It pushes Sol without damage. |
| Ripple | Slow Tide | 10 s | Place a bubble that slows other fighters' shots. |
| Marina | Grapple | 5 s | Pull toward the platform or pickup you aim at. Jump to let go. |
| Glacier | Ice Step | 8 s | Raise an ice block. It stops shots, then melts. |

**Dodge the warning.** Fang marks a lane for 0.45 s. Wisp commits to a dive after 0.58 s. Golem gives 0.75 s to jump clear of its ground slam. Get your feet at least 30 pixels above it or leave the marked area. Punish the recovery. Portals warn for 66 ticks. At most two creatures can be active, each for up to 18 seconds. No new portals in overtime. Monster hits count toward accuracy. Only player damage counts in the standings.

Map events preview for 1.4 seconds and last up to six seconds. Look for the Courtyard bell steps, alternating Brassworks pistons, the Aqueduct spillway, Moonspire prism lift, Rift supply drop and falling Hall masonry. Occupied cover is skipped. No new events start in overtime.

**Four stages have their own rules.**

| Stage | What is different |
| --- | --- |
| The Crumbling Bastion | 22 loose crates in four towers. Push them, stand on them, shoot the lowest one away. A crate that lands on a fighter hurts by its speed, up to 45. Leaning on one never hurts. |
| The Crimson Abyss | Two platforms on three chains each and a drop between them. They tilt up to about seven degrees under weight. One pickup floats over the drop and can be reached and left again. In Party a gale blows after its warning. |
| The Shattered Glacier | Slippery ground, and ice that cracks where it is hit and then breaks. A broken wall takes its ledge along. The floor always stays. Everything returns next round. |
| The Solar Executioner | A cannon rests 3.2 s, charges 1.1 s, warns 0.5 s, burns 1.4 s and cools 1.3 s. The marked lane is exactly the lane that burns. A dashed line shows where a moving beam will end. About half a second inside it is deadly. Overtime shortens the rest, never the warning. |

**Settings → Arena view** holds five crosshair presets with size, gap, outline, colour, opacity, centre dot, hit marker and adaptive contrast. It also has particle density, fighter outlines, health above fighters, colour-blind safe colours and flashes. Everything is saved on the device.

## Editing and measurement

- `src/arena/balance.ts` holds HP, item durations, shield values, cooldowns and event windows. Set `power` in ticks, normally 10–15 seconds times 60. `weapons.ts` holds damage, ranges, intervals and magazines. `strike.ts` owns the blade geometry shared by the simulation and renderer.
- `maps.ts`, `moments.ts`, `drops.ts` and `encounters.ts` define terrain, event schedules, safe pads and AI. `power.ts` holds the six abilities.
- `rigid.ts` moves crates and hanging platforms, `shape.ts` holds the geometry of turned blocks, `laser.ts` the cannon and `bot.ts` the computer fighters. All four run in the shared simulation.
- `palette.ts` holds every colour by meaning, the theme of each stage and the Arena view settings. `crosshair.ts` and `options.ts` use it.
- `vistas.ts` paints the four new backdrops and their weather. `props.ts` draws crates, ice, chains and the cannon.
- `src/compose.ts` contains the four stage pieces as notes and turns them into samples. `src/score.ts` plays them as three layers: calm, fight, and the last two fighters or overtime. The samples are computed in a worker, so there is no audio file to download.
- `rig.ts` poses the jointed fighters, `figure.ts` and `gear.ts` draw them with the outline passes in `pen.ts`. `show.ts` keeps everything that exists only on screen, such as particles, lights, hit stop, falling fighters and the camera. None of it can change the simulation. `scenery.ts`, `creatures.ts`, `draw.ts` and `hud.ts` draw the rest.
- `room.ts`, `wire.ts`, `client.ts` and `controls.ts` handle connections, snapshots, reconciliation and input. `predict.ts` runs the server's own rules for the local fighter in a private copy of the arena, so shots, recoil and abilities answer at once. Damage always comes from the server. Protocol v4 requires old clients to refresh. Simulation runs at 60 Hz with approximately 30 snapshots per second.

### Reproducible checks

Run `npm test`, `npm run build` and `npm start`. Use a second terminal from the repository root with the built server running. Set TEST_URL to override port 4173. The Chrome tests use Playwright and virtual gamepads.

~~~sh
node --experimental-strip-types tests/battle-online.mjs
node tests/battle-browser.mjs
node --experimental-strip-types tests/battle-match.mjs
node --experimental-strip-types tests/battle-lifecycle.mjs
node --experimental-strip-types tests/battle-perf.mjs
node --experimental-strip-types tests/battle-balance.mjs
node --experimental-strip-types tests/online.mjs
node tests/browser.mjs
node tests/story.mjs
node tests/arena-review.mjs
node tests/arena-replay.mjs
node tests/arena-solo.mjs
node tests/arena-maps.mjs
node --experimental-strip-types tests/arena-bots.mjs
node --experimental-strip-types tests/arena-jump.mjs
~~~

`arena-solo` clicks through solo play, bots and Arena view in both languages. `arena-maps` lets bots fight on every stage and saves pictures. Set MAPS, AT, BOTS, or VISION=protanopia to simulate colour blindness. `arena-bots` needs no server and plays two people and three bots in one room. `arena-jump` measures how the jump key feels. MAP=6 makes `battle-perf` measure another stage. WAV=folder with `npm test` saves the four pieces as sound files.

The lifecycle test runs a separate loopback server with an accelerated clock. The review script launches its own built server on port 4377. The replay tool builds its own development page. Add `--practice` to open the playable frame inspector. Select scenarios with 1–6, step with the arrow keys and toggle geometry with D. These controls are absent from the shipped client. `node tests/arena-poses.mjs` draws pose sheets for every courier and weapon. Screenshots go to `../../arena-review/after` by default. Set SHOTS to change the location. The comparison gallery uses a sibling `before` folder when available.

### Weapon measurements

Time from trigger to defeat in seconds with perfect fire at 36 px and no displacement. The baseline is a0664c9 at 100 HP. Updated values use 150 HP. Gap is measured from the last shot of an empty magazine to the first shot of the next, including recovery and charge. Wind and gap use ticks.

| Weapon | Before | After | Wind | Gap | 40 px sustained DPS |
| --- | ---: | ---: | ---: | ---: | ---: |
| Pistol | 1.98 | 2.33 | 0 | 36 | 56 |
| SMG | 1.45 | 2.00 | 0 | 49 | 56 |
| Shotgun | 1.70 | 1.40 | 0 | 57 | 90 |
| Sniper | 1.68 | 1.45 | 9 | 78 | 60 |
| Heavy axe | 2.13 | 1.72 | 13 | — | 84 |
| Burst rifle | 2.10 | 2.20 | 0 | 51 | 61 |
| Pickaxe | 1.65 | 1.33 | 8 | — | 85 |
| Spear | 2.32 | 1.50 | 6 | — | 84 |

The balance script also tracks a stationary, moving and evasive target at 40, 250 and 700 px. Over ten seconds at 250 px the moving-target pistol hit rate was 40%, SMG 43%, sniper 100% and burst 39%. Against faster evasive motion at that distance the sniper dropped to 38%. At 700 px it fell to 0% against the fastest motion. These runs track without leading the target and hold the starting range constant. The output includes the fraction of time spent charging, striking or reloading. That measure excludes recovery. Movement stays available while firing. Aim locks and the pickaxe step are deliberate commitments.

### Automated playtest and performance

Production build, type checking and 177 checks passed. One of them replays up to 240 ticks of random input for each courier and weapon through the server step and the browser prediction and requires equal results. The browser and socket suites exercised two to five independent seats, a complete five-player match and rematch, same-screen play, virtual controller, focus loss, zoom, fullscreen, high contrast, reduced effects, spectator entry, lobby return, host migration, simultaneous reconnect, overtime and token expiry. Three leave/rejoin cycles used the same invite, including a host departure. Adventure, Race, Classic Arena and Story were checked separately. Frame inspection for pickaxe, spear and sniper at simulated 60, 100 and 144 Hz placed the first visible hit within 7 ms across the samples.

Measurements on an Intel Core i5-4570 at 3.20 GHz, Node 22.13.1 and Chrome 159.0.8154.113 in headless mode. All values are milliseconds. Frame intervals use requestAnimationFrame timestamps. Draw submission measures CPU time spent issuing Canvas commands. The server benchmark measures a step with serialization on alternate ticks after warmup.

| Run | Median | p95 | p99 | Worst | Over 25 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Five-player client at start | 10 | 10.1 | 10.2 | 10.2 | 0 |
| Five-player Party later | 10 | 10.1 | 10.2 | 10.2 | 0 |
| Isolated render, 300 frames | 10 | 10.1 | 10.1 | 10.2 | 0 |
| Draw submission | 2.2 | 2.9 | 3.3 | 4.0 | 0 |
| Server step | 0.255 | 0.405 | 0.638 | 1.03 | 0 |

The full loop ran in a 1280×840 browser with one client and four scripted peers in Brassworks. The isolated 1280×720 stress scene adds 96 projectiles, 40 effects, two monsters, lifts, four pickups and a piston event. Draw submission was 1.5 ms before the jointed fighters, lights and camera. The canvas renders at the display's own resolution up to 1.75 times and steps down when frames run slow. These short samples cannot rule out stutter on other hardware.

For four fighters plus a spectator, the mean snapshot is 904 bytes, excluding WebSocket framing. Observed loopback echo median / p95 was 0.80 / 1.37 ms. With 35–65 ms of simulated upstream delay, scheduled input to observed acknowledgement took 111 / 131 ms median / p95. That includes test scheduling, polling and server ticks. None of these measurements estimates a friend's internet ping.

Later stress runs on the same machine, with every crate and platform awake and all ice cracked. Draw submission and server step in milliseconds, median / p95 / worst.

| Stage | Draw | Server step | FPS |
| --- | ---: | ---: | ---: |
| Brassworks | 2.2 / 2.7 / 4.1 | 0.21 / 0.36 / 1.44 | 100 |
| The Crumbling Bastion | 2.0 / 2.3 / 2.9 | 0.52 / 0.60 / 1.08 | 100 |
| The Crimson Abyss | 2.2 / 2.5 / 3.0 | 0.20 / 0.34 / 1.09 | 100 |
| The Shattered Glacier | 2.1 / 2.5 / 3.1 | 0.24 / 0.38 / 2.74 | 100 |
| The Solar Executioner | 2.1 / 2.4 / 2.9 | 0.21 / 0.34 / 2.04 | 100 |

A Bastion snapshot with many moving crates is about 2.6 KB, 2.9 KB at most. Sleeping crates that never moved cost nothing.

## Why it is built this way

**Jumping.** Two causes made jumps feel late or lost. A press during a dash was ignored, and a press before landing was remembered for only 83 ms.

| Measured with `arena-jump` | Before | After |
| --- | ---: | ---: |
| Jump pressed 1 / 3 / 5 / 7 ticks into a dash | lost / 83 / 50 / 17 ms | 0 ms |
| Earliest remembered press before landing | 83 ms | 117 ms |
| Full turn on the ground / in the air | 100 / 200 ms | 83 / 150 ms |
| Full jump height | 151 px | 151 px |

A jump now ends a dash, gravity is lower near the peak while the key is held, and leaving a moving platform keeps its speed. Celeste's designer describes the same [forgiveness rules](https://maddymakesgames.com/articles/celeste_and_forgiveness/).

**Crates.** `rigid.ts` is a small solver with [sequential impulses and warm starting](https://box2d.org/files/ErinCatto_SequentialImpulses_GDC2006.pdf), the method behind Box2D. Each contact remembers its push for the next tick, which is what keeps a tower of seven still. [Rapier](https://www.npmjs.com/package/@dimforge/rapier2d-compat) adds several megabytes and its normal build does not promise equal results on every platform. Our prediction needs the same rules in Node and in the browser. A custom solver is the right size for boxes of one shape. Use a library if stages ever need joints, circles or hundreds of bodies.

**Network.** Bodies at rest send no speed, as [Glenn Fiedler recommends](https://gafferongames.com/post/state_synchronization/). The cannon sends nothing at all, because its whole cycle is a function of the round clock.

**Bots.** They act through the same buttons as people and see the fight late: a [perfect reaction feels unfair](https://hackaday.com/2016/08/16/creating-unbeatable-videogame-ai), and [weak recovery](https://www.ssbwiki.com/AI_flaw) is the usual weakness of platform fighters. Before a jump they run the real movement code a short way ahead and choose a landing. Levels differ in delay, aim error and turning speed, never in damage or HP.

**Readability.** Light is drawn at 40% of its former strength, at most ten lights exist at once and backdrops are darker than anything a fighter can touch. Weapons sit in a ring and gifts in a square, so [shape repeats what colour says](https://gameaccessibilityguidelines.com/ensure-no-essential-information-is-conveyed-by-a-fixed-colour-alone/). The safe fighter colours follow the idea of [Okabe and Ito](https://jfly.uni-koeln.de/color).

**Music.** Each piece has three loops of equal length that start on the same sample, so layers can enter and leave without losing the beat. A first version used an offline Web Audio graph and needed 16 to 25 seconds per piece. Computing only the samples where a note sounds takes about two seconds in a worker.

**Next human playtest.** Play one three-round Competitive match and one Party match with the same friends. Can everyone recognize their own marker during a pileup? Is there time to dodge each creature on a real connection? How do the four stage pieces sound? They were checked by measurement for level, tuning and clean loops, and nobody has judged them by ear yet. Does taking a spear, pickaxe or sniper feel worth leaving cover? Record the map, number of players, weapon and round time for unfair spawns or stalls. Automated play cannot decide competitive balance.
