# The Turning Tide • Adventure, Race and Arena playtest

A desktop browser game for two players. Use **Adventure** for cooperative puzzles, **Race** for competitive courses or **Arena** for laser matches. Choose **Create room** for internet play, or **Same keyboard** for two players on one computer.

## The couriers and the Chronicle

The valley has six champions, three from the Ember Court and three from the Tide Choir. **Chronicle** on the main menu opens their story as a comic: a prologue about the Long Steam and the pact called the Turning, one chapter and one profile card for each champion, and an epilogue. The six portraits at the bottom right of the menu open a champion's card directly.

| Fire · Ember Court | Water · Tide Choir |
|---|---|
| Cinder, the Ember Fox | Ripple, the Tidal Sprite |
| Vulcan, the Forge Knight | Marina, the Reef Corsair |
| Sol, the Sun Mage | Glacier, the Frost Queen |

Press Right, Space or click to reveal the next panel, Left to go back and Escape to close. A press while a caption is typing completes it. The book reopens on the page you left, and pages you have read appear at once. **Play as** on a card makes that champion your courier. **Read their story** in the courier picker opens the chosen champion's chapter and returns to the picker.

Each champion has their own costume, movement details and aura in play. A courier keeps their shape after trading powers at a shrine and takes the colours of the element they now carry. The settings for ambient motion and contrast apply to the Chronicle as well.

## Technology & development

Built with TypeScript, Vite, a Node.js server, and WebSockets. The repository includes automated simulation tests and browser, online, and performance test scripts. See [Run on another computer](#run-on-another-computer) below for setup and build commands.

## Single player

Choose **Adventure → Single player**. Press Tab to switch couriers. Both use A/D, W and E. Leave one on a plate while moving the other. At paired shrines and drums, position both couriers and hold E. Both remain vulnerable. Solo uses the same local progress and times as shared keyboard play.

## Get into a room

1. On the host PC, use [local play](http://127.0.0.1:4173) for the shortest connection. With the workspace launcher, the copy button automatically uses the current public URL for your guest. Set the mode. Create a room, select a map, and choose **Change courier** to customize your codename and character.
2. Copy the invite link and send it to one friend. They open it and press **Join room**. The ten-character code also works on the same game site.
3. The host starts with Fire. The guest starts with Water. Both press **Ready up**. After a result both choose the next map, or the host selects a replay.
4. The link gives anyone who has it access to the game. The first person using your room invitation gets the second seat. Avoid sharing the code publicly.

**Refresh after upgrading** if you still see the old menu. A disconnected game pauses for up to 60 seconds. Refresh in the same tab to recover your seat. Rooms are stored in memory. Restarting the host server clears them. An idle lobby expires after ten minutes.

## Controls

| Action | Online / local Fire | Local Water |
|---|---|---|
| Move | A / D | Left / Right |
| Jump | W or Space | Up |
| Use a device or shoot in an arena | E | Down |
| Drop through an upper ledge | S | Right Shift |
| Dash with Gale sash | F | K |
| Jump again with Sky greaves | Press jump in midair | Press jump in midair |
| Protect with Prism ward | G | L |

Hold jump for more height. Both couriers can use platforms from below. Hold use on different shrines to exchange powers. Your controls and codename stay with your character. Click to ping, H opens the controls, R requests a fresh run and Escape opens the leave prompt. Both players must press R within five seconds online. A menu pauses same-keyboard play. Online play continues during menus.

### Adventure

Stand in your current element's arch together for half a second once the locks open. The orange triangle represents Fire and the blue circle represents Water. Wrong-element surfaces, violet spikes, creatures, machines and falls can reset both players. A swap creates a checkpoint. The clock keeps running after deaths. Manually restarting starts a new timed run.

Walk into a cart to push it. It has weight and rolls a short distance after release. Come to a stop on a powered lift. Mirrors with small diamond markings flip the corresponding lights in the shared panel. Light the entire panel. Golden seals are optional. Cyan keys are required where present. Red hazards can be blocked briefly with a ward. Violet spikes still hurt.

| Region | Maps | Reward |
|---|---|---|
| Sunken Gardens | 01–03 | Gale sash after 03 |
| Brass Foundry | 04–06 | Sky greaves after 06 |
| Moonspire | 07–09 | Prism ward after 09 |
| The Rift | 10–12 | Constellation trials |
| The Archives | 13–15 | Multi-room expeditions |

Complete milestone maps in order to earn permanent gear on this browser. If selecting a map ahead of your unlocks you get the required gear on loan for practice. A practice run shows the time and rank, and does not advance your inventory or record a personal best. All six character choices use the same physics.

### The Archives

The Reckoning, Spectral Divide and Midnight Convergence contain two, three and four linked rooms respectively. Both players must reach the exits together. A death sends you back to the current room's entrance. R restarts the entire expedition. The clock includes previous rooms and deaths.

For equation and color puzzles, tap Use at a dial to change its value. A and B refer to the marked stations. The color puzzles use additive light with written labels. The lock charges when both players occupy separate dials with a valid combination. At paired drums, hold Use together. In the later rooms, a glowing red floor slot gives a 0.8 second warning before blades rise. The timing is randomized for each run and synchronized by the server. A ward blocks the blades.

### Race

Copper Sprint, Relay Rush and Prism Circuit have independent matching lanes, their own devices and the same physics as Adventure. Each course gives both players the same kit. After the countdown the first to reach their finish wins. Ties on the same simulation tick are recorded as a draw. A fallen racer respawns in their own lane after 0.75 seconds. Their opponent keeps moving.

Skyrail Switchback, Furnace Run and Comet Vault take two laps. Eclipse Grand Prix takes three. The lap counters show completed laps in Fire and Water order. After a lap, your own keys and devices reset. You keep credit for completed laps if you fall.

### Arena

All four stages use directional aim assist. Face your rival and hold Use to fire. Dodge after a shot leaves the gun, dash behind purple cover, or block with a ward. Shooting cancels the ward. Three hits cause a knockout and a short respawn with temporary protection. Stage platforms are passable by lasers. Both players have the full movement kit.

| Stage | Format | Win condition |
|---|---|---|
| Solaris or Crossfire | Laser Duel | Score five knockouts |
| High Ground | Crown Control | Hold the gold zone alone for a total of 15 seconds |
| Starlight | Shard Rush | Collect seven glowing shards |

The higher score wins after two minutes. Equal scores give a draw. A simultaneous pickup counts for both players. Firing, hits, protection, respawns and results are decided by the server.

### Ranks and options

Each Adventure and Race map displays its Diamond and Gold time limits before starting. Longer clears earn Iron. The live rank shows what you could earn if you finished now. Times use the 60 Hz simulation clock. The winner's time determines a race grade. Best times, gear, codenames, visual options and audio settings are saved on this browser for the current site address. A new tunnel URL has separate browser storage. The speakers button mutes all audio. The settings button controls master, music and effects volume, nametags, contrast, ambient motion and the frame rate display.

## Reducing lag without a paid server

- On the hosting PC, use the local URL above. For other people use the public URL from the launcher. The browser stores records separately for each origin, so your progress on a public address will be separate from your local saves.
- Use Ethernet if available. Near the router, try 5 GHz Wi-Fi and pause large uploads or downloads on both connections. [EA's network troubleshooting guide](https://help.ea.com/en/articles/ea-sports-fc/troubleshoot-connection-issues/) covers these checks. Turn on **Settings → Show frame rate** to compare FPS with the online ping display. Turn off ambient motion if drawing is slow.
- Optional for regular private play with a trusted friend, [Tailscale Personal](https://tailscale.com/pricing) has a free personal plan. Both players would need access. [Tailscale Serve](https://tailscale.com/docs/features/tailscale-serve) can share a localhost service on the private network. Restrict access to the game, share its private address plus the room code, and compare your in-game latency. A [direct connection](https://tailscale.com/docs/reference/connection-types) can shorten the route, while a relayed one may offer little improvement. This option has not been installed or tested here.

The host's local connection and the public tunnel lead to the same room server. Hosting locally can therefore give the host a latency advantage in competitive games. For a closer comparison, both players can try the public link and compare displayed ping. No internet route guarantees a specific ping.

### Playtest measurements

| Metric | Earlier build | Current build |
|---|---:|---:|
| Median stationary Adventure 01 snapshot | 653 bytes | 125 bytes |
| Median / 95th percentile frame callback | 1.20 / 3.00 ms | 0.90 / 2.30 ms |
| Average frame rate | 58 FPS | 60 FPS |
| Median / 95th percentile local round trip | 0.41 / 0.70 ms | 0.51 / 0.88 ms |
| Median / 95th percentile public round trip | 126.25 / 129.51 ms | 126.61 / 151.37 ms |

The comparison uses the same PC, Chrome at 1280 × 800 with GPU acceleration disabled, a five-second sample on Adventure 08 and 32 WebSocket echoes per route. Frame callbacks measure the browser's game work, excluding later compositing. Packet sizes measure the game payload alone. Rooms with projectiles and additional devices send larger snapshots. The public round trip went from this host through the tunnel and back. The test shows no measurable public ping improvement and the slowest samples got worse. Remote friends will have their own routes.

With the redrawn champions, node tests/perf.mjs measured 0.60 / 1.20 ms frame callbacks at 60 FPS on Adventure 08 on 2026-12-25. That run was on a different day from the table, so read it as a check that drawing stays well inside the frame budget, not as a comparison.

Static scenery is drawn once per room. Regular play updates leave character profiles out of the wire format and pack physics fields into compact arrays. Clients immediately predict movement and their own shots. They replay unacknowledged input, smooth small corrections and adjust the other player's interpolation delay to recent arrival timing. The server skips stale snapshots under congestion.

## Windows test session

The host PC must stay awake and connected. **Stop playtest.cmd** ends the current game and public tunnel. **Start public playtest.cmd** displays an existing URL or launches a new temporary session. These launchers next to the project folder are for this workspace. They use the verified Cloudflare executable in the local work directory. They are separate from the portable source archive.

## Run on another computer

Use Node 22.13+ or Node 24 LTS. In the project directory run

```sh
npm ci
npm test
npm run build
npm start
```

Open http://127.0.0.1:4173. To share a temporary public link, install the official [Cloudflare Quick Tunnel](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/) tool and run this in another terminal.

```sh
cloudflared tunnel --url http://127.0.0.1:4173
```

In a portable setup, share the public URL with the room code or set PUBLIC_ORIGIN to your tunnel's HTTPS origin before starting Node. The automatic tunnel lookup uses the local Windows launcher.

Stop both foreground processes with Ctrl+C. For longer hosting use one always-on Node web service that forwards WebSockets at /play and preserves the Host header. Build with npm ci --include=dev && npm run build. Start with npm start. Set HOST to 0.0.0.0 on the hosting service, use its PORT and HTTPS and keep both seats on the same process. Health path /health. MAX_ROOMS defaults to 16.

## Project structure

- src/main.ts coordinates menus, game sessions and the animation loop. src/input.ts defines keyboard state and controls.
- src/ui/characters.ts handles the courier selection interface. src/lore.ts holds the champions and the Chronicle text, src/heroes.ts draws the six champions and src/comic.ts paints Chronicle panels.
- src/maps.ts registers maps in their saved ID order. src/levels/ holds reusable builders, campaign levels, races, expeditions and arenas.
- src/sim.ts coordinates the shared deterministic simulation. src/simulation/ contains the puzzle circuit and arena rules.
- src/draw.ts coordinates the Canvas scene. src/rendering/ contains shared drawing primitives, devices and the courier wrapper that places a champion from src/heroes.ts in the scene.
- src/server.ts manages authoritative rooms. src/wire.ts defines snapshot encoding.

The order in src/maps.ts is part of the save and multiplayer format. Keep existing map IDs stable when adding levels.

## Source and verification

- src/lore.ts holds the champions' profiles and every word and panel of the Chronicle. src/heroes.ts draws the six champions. src/comic.ts paints Chronicle panels and profile showcases from those sprites and the level backdrops. Open /tests/sheet.html on the Vite dev server (npx vite) for a check sheet of all six in both elements and every pose.
- src/maps.ts contains stage geometry, device connections, heroes and time limits. src/sim.ts is shared 60 Hz simulation code. src/wire.ts encodes compact game frames. src/server.ts handles rooms, credentials and 30 Hz authoritative state snapshots. src/main.ts manages controls, saves, sound, prediction, reconciliation and interpolation. src/draw.ts renders with Canvas 2D.
- npm test searches for movement timings along authored waypoints and replays the winning inputs for all courses. It also covers both race seats, ties, falls, collision, swap consent and gear. Arena tests cover fire, cover, wards, cooldowns, respawns, zone control, pickups and ties. The Archive routes were solved and replayed with four timing seeds (0, 337, 9517 and 65535). Tests check blade warning windows separately. These runs demonstrate solutions for the tested seeds. They cannot detect every possible softlock.
- Run node --experimental-strip-types tests/online.mjs against the started server. Run node tests/browser.mjs with Chrome installed for the browser flow, which also reads the Chronicle with the keyboard, checks that a held key turns one step, and that the book resumes. Set TEST_URL to another test origin without a trailing slash to exercise another instance. To run the optional local timed race replay, set REPLAYS to an existing writable directory before npm test and keep it set for node --experimental-strip-types tests/online.mjs. This timing-sensitive test is intended for loopback.
- This is a playtest. Long-distance latency, non-Chromium browsers and high room counts still need user testing. Browser records are casual saves. No global competitive leaderboard or cloud profiles are included.
- See ART.md for the generated art prompts and track credits. The bundled Orbitron, Space Grotesk and Outfit font licenses are in licenses.
- Run node tests/perf.mjs for a 32-sample WebSocket echo and packet benchmark plus five seconds of Chrome frame callbacks. Set NET_ONLY=1 to skip Chrome. Set GUEST_URL to a temporary public origin when running tests/browser.mjs to test a local-to-public laser match. The clipboard is stubbed for this test.
