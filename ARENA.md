# Arena field notes

## Integration audit

Classic maps use a pair of element-indexed starts and flags in src/levels/arenas.ts and src/sim.ts. src/simulation/arena.ts targets 1-i, src/draw.ts displays a pair, src/wire.ts packs two acknowledgements and src/server.ts admits two seats on /play. The main picker, input masks and victory dialogs also use Fire/Water indices. Story has its own progression and /quest protocol.

Leave all these paths and saved level numbers intact. Route Last Player Standing through /arena with stable numeric IDs, separate cosmetic and marker slots, a shared fixed-step simulation, and its own snapshot schema. First verify movement, scoring and rooms. Then build weapon, map and monster tests on the same simulation and exercise the integrated browser UI. Keep the local two-player variant running the same rules.

## Play

Choose **Arena → Create arena → Last player standing**. Copy the invite or give friends the eight-character code. Everyone picks a courier and readies up. The host starts when all seats are ready. You can pick the same courier. Your P number stays distinct. Classic Arena retains the original two-player rules and ten-character codes.

Competitive uses a fixed pickup order and timers. Party randomizes drops and enables traps and monsters. Change the preset first, then customize the player limit, 3/5/7/9 rounds, 45/60/90/120 seconds, stage rotation, weapon pool, tonics, hazards and ambushes. Rule changes clear ready checks. Switching maps or editing rules during a match is disabled. Use the results screen to rematch or return to the lobby.

| Action | Online or P1 | Local P2 | Standard controller |
| --- | --- | --- | --- |
| Move | A / D | Left / right | Left stick |
| Jump twice | Space or W | Up | A |
| Dash | F or left Shift | K | B |
| Aim and attack | Mouse and left button | Face target and hold Down | Right stick and RT |
| Collect | E | Right Shift | X |
| Reload | R or G | L | Y |
| Drop through | S | J | LB |
| Discard for pistol | Q | U | LT |
| Spectate next survivor | Tab or click | Shared view | RB |

The new same-screen mode assigns the first controller to P2. Keyboard defaults follow the existing binding slots. R, left Shift and U are shortcuts when unbound. Left click is reserved for Arena fire. In Settings, turn off Ambient motion to reduce particles and animation. Arena hit shake is opt-in. The new mode targets desktop keyboard/mouse and standard gamepads.

## Match and balance

One life at 100 HP. Three-second countdown. Simultaneous eliminations can draw. At timeout the ring closes until everyone outside takes damage, including the exact center once fully closed. One point per survivor win. After regulation only tied leaders play again. After three drawn tiebreaks compare player damage then eliminations, then share the win if still identical.

The server holds a disconnected seat for 15 seconds. Its fighter stops receiving inputs and stays vulnerable. Host ownership moves immediately. Offline players skip new rounds and cannot win the match while offline. An explicit exit releases the seat immediately. Late joins spectate until the next eligible round. Sessions are in memory and disappear on a server restart.

Tune src/arena/weapons.ts and src/arena/maps.ts. Time units are 60 Hz ticks. Projectiles sweep from the hand through the muzzle. Each pellet stops on its first collision. Melee hits every visible target in the arc once. Brass lifts block shots and carry riders, one-way ledges pass bullets, walls and crates stop both, crates break after 70 damage. Fighters pass through each other. Closest claimant wins a pickup, with rotating priority on exact ties. Tonics restore up to 25 HP. Guns auto-reload and return to pistol after exhausting reserves.

Fang lunges, Wisp dives and Golem strikes a radius. Portals warn for 66 ticks. Two enemies maximum, each active for up to 18 seconds. No new portals during overtime. Monsters award no points or loot. An environmental or monster elimination credits the last player who damaged the victim within four seconds. Hits on monsters count toward accuracy. Damage in the standings counts only player damage.

## Verification

Run npm test and npm run build, then npm start. With the server running, use the following commands from the project root. Set TEST_URL to override the default local port 4173. Browser tests use installed Chrome and virtual standard gamepads.

~~~sh
node --experimental-strip-types tests/battle-online.mjs
node tests/battle-browser.mjs
node --experimental-strip-types tests/battle-perf.mjs
node --experimental-strip-types tests/online.mjs
node tests/browser.mjs
node tests/story.mjs
~~~

The /arena server advances at 60 Hz and normally sends 30 snapshots per second plus immediate transition updates. Frames carry numeric IDs, input acknowledgements and an epoch. Inputs from previous phases are ignored. The browser replays pending movement after each correction, displays an immediate muzzle cue and interpolates remote entities with a 50 ms buffer. The server resolves all hits. No hitscan or client damage reports.

## Initial measurements

The production build, TypeScript checks and 108 automated tests passed. Two independent Chrome sessions exercised mouse aim, resizing, fullscreen, a virtual controller, reconnect and reduced motion. Five WebSocket clients each observed all five fighters jump and shoot. The checks also covered host transfer, late entry, stale packets, rematch and the original game modes.

On an Intel Core i5-4570 at 3.20 GHz, Node 22.13.1 took 0.15 ms median and 0.582 ms at the 95th percentile for a stressed room step with serialization on alternate ticks. Headless Chrome 159 at 1280×720 averaged 100 FPS over 300 measured frames after warmup. Median frame interval was 10 ms, p95 10.1 ms and maximum 10.3 ms. The isolated drawing benchmark uses five fighters, moving lifts, three pickups, two monsters, 96 shots and 40 effects. It excludes network, UI and full game-loop overhead.

On loopback with 35–65 ms simulated upstream delay, scheduled input to observed acknowledgement took 115 ms median and 129 ms p95 over 60 inputs. The measurement includes test scheduling, polling and server ticks. Four fighters plus a spectator averaged 991 bytes per snapshot in that sample. Check real internet connections and older laptop GPUs separately.

The point-blank test holds fire at 36 pixels against a stationary 100 HP target with no knockback. Seconds from first trigger to defeat include wind-up. Spread, cover, missed shots, recovery and approach time matter in a real match.

| Pistol | SMG | Shotgun | Sniper | Heavy axe | Burst rifle | Pickaxe | Spear |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1.98 | 1.45 | 1.70 | 1.68 | 2.13 | 2.10 | 1.65 | 2.32 |

For the first playtest, compare the SMG and melee at close range in five-player rooms, note any repeatable spawn advantage, and try the same match with ambushes off and on. The timing test alone cannot establish competitive balance.
