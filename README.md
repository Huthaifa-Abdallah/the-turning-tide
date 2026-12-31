# The Turning Tide • Adventure, Race and Arena playtest

A desktop browser game for two players. Use **Adventure** for cooperative puzzles, **Race** for competitive courses or **Arena** for laser matches. Choose **Create room** for internet play, or **Same keyboard** for two players on one computer.

## The couriers and the Chronicle

The valley has six champions, three from the Ember Court and three from the Tide Choir. The main screen shows all six crowded together, the Ember Court on the left and the Tide Choir on the right, with their portraits in a row under the menu. Point at one for a line about them, or select one to open their profile card. **Chronicle** on the main screen opens their story as a comic: a prologue about the Long Steam and the pact called the Turning, one chapter and one profile card for each champion, and an epilogue. The six portraits at the bottom right of the menu open a champion's card directly.

| Fire · Ember Court | Water · Tide Choir |
|---|---|
| Cinder, the Ember Fox | Ripple, the Tidal Sprite |
| Vulcan, the Forge Knight | Marina, the Reef Corsair |
| Sol, the Sun Mage | Glacier, the Frost Princess |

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
| Champion's ability (Story mode) | Q | J |

Hold jump for more height. Both couriers can use platforms from below. Hold use on different shrines to exchange powers. Your controls and codename stay with your character. Click to ping, H opens the controls, R requests a fresh run and Escape opens the leave prompt. Both players must press R within five seconds online. A menu pauses same-keyboard play. Online play continues during menus.

These are the defaults. **Settings → Controls** (also reachable from the help screen, H) lets each player change every key. Choose a slot, then press the key or mouse button you want there. Each action holds up to two. A key already in use swaps places with the one it replaces, and the screen says so. Left, middle, right and the two side mouse buttons can be bound and work while the pointer is on the game. Escape, H, Tab and the F keys stay with the game. Bindings are kept on this device, and every key shown in the game follows them. Alone or online, both players' sets work for the one player.

## Story mode: The Road to Hollowhorn

The Rens have taken Princess Glacier up Mount Hollowhorn. Rens are hollow hoods with a single weeping eye: pieces torn from Morrath, who was once the seventh champion. He wanted to rule, left the other six to learn the magic that feeds on pain, and it changed him into the Hollow King. He wants Glacier's blood so his kind can breed faster. The other five champions climb eight stages to bring her home.

**One night.** Rens and their king burn in sunlight, so whatever Morrath wants with Glacier he must do before dawn, and the whole climb happens in a single night. Every stage carries its hour beside its name, from midnight on the Quiet Road to dawn at the Crown. Over the last fight the sky pales and the sun comes up, and when Morrath falls its light burns him away.

**The opening scene.** A new climb from stage 1 begins with the night she was taken. It is a scene to watch, not to play, in large pictures of its own that look nothing like the road: the street outside Ripple's house, his room by candlelight, the doorway as the lamps go out, the fight, the chase, the ridge, the bell. It plays by itself once champions are chosen and the climb is begun; there is no separate button for it.

- Glacier goes to sit with Ripple, who has a fever, while Vulcan keeps watch. When she comes out the lamps die, Rens rise all round her and take her. Vulcan fights the biggest of them and beats it, but the others carry her off, and on the ridge he sees whose shadow is waiting. He runs back, rings the bell, and the champions set out.
- Every line types itself out and then waits. A click finishes the line; the next click goes on. Nothing is rushed.
- At some moments a click does something: knock on the door, cool Ripple's brow, raise the hammer, dodge the big one's rush before the ring closes, strike three times, finish it with fast clicks, run, ring the bell. A missed dodge is a blow taken, and the scene goes on.
- A click is a mouse click or a tap on the picture, or the attack or jump key.
- **The leader clicks.** With more than one player, the first player on one device, or the one who created the party online, clicks the scene on. Everyone else watches the same thing at the same moment and is told the leader is clicking.
- Holding the use key (S, Right Shift or LB) for one second lets the leader skip it. If the leader does nothing at all, lines move on by themselves after a while, so a party is never stuck.
- Vulcan saw her taken and called the others together, so he is never the champion who turns on the party. If he is not one of those who climb, he says the big one broke his arm and sends them on.

After the scene, Morrath is seen on the road itself carrying her off to the right before anyone can move, and the mission is stamped across the screen. Jump or attack skips that part.

Choose **Story** on the main screen, then one of the four buttons.

| Button | What it starts |
|---|---|
| Create party | An online room for up to five players. Share the eight-letter code or the invite link. |
| Join party | Enter a code from a host. |
| Single player | One champion on this device. |
| Same keyboard | Two champions on one keyboard, or keyboard and controllers. |

Each player picks one of Cinder, Vulcan, Sol, Ripple and Marina. Glacier cannot be picked. Every champion fights up close, and none of them throws anything. They differ in speed, reach and weight, and each has one ability of their own. The ability costs nothing and comes back on a timer, shown as a dial beside the champion's hearts. Its key is Q (J for the second player, RB or LT on a controller).

| Champion | Weapon | How it fights | Ability | Ready again after |
|---|---|---|---|---|
| Cinder | Ember knives | Very fast, short reach, light cuts. | **Cinder dash.** A burning dash, on the ground or in the air. Nothing can touch her and everything in the way is cut. | 8 s |
| Vulcan | Forge hammer | Slow, heavy blows that throw foes back. | **Forge quake.** Foes near him are thrown, dazed and left open, shields and shells too. It also strikes stones, dart boards and barricades near him. | 14 s |
| Sol | Sun staff | The longest reach: its flare lands past a blade. | **Sun shield.** A dome of light for five seconds. Nothing hurts Sol or a friend inside it, and shots go out on its skin. | 20 s |
| Ripple | Tide wand | Quick taps that slow whatever they touch. | **Still water.** Every foe near her freezes for three seconds and their shots fall out of the air. | 16 s |
| Marina | Reef cutlass | A steady sword, medium speed and reach. | **Riptide.** Foes near her are dragged to her blade and left dazed. | 13 s |

Bosses are dazed for a third as long, and Morrath not at all. A fall still costs a heart inside Sol's dome.

### The eight stages

The road climbs a mountain, and each stage is a different shape of climb. Some are one long slope. Some turn back on themselves: the road reaches a shaft, climbs it on ledges or a lift, and leaves from the top the other way, on a shelf above the one you just walked. Every champion can jump a second time in the air, and the climbs are built for it: ledges are more than one jump apart.

| Stage | Shape | Trial |
|---|---|---|
| 1 The Quiet Road | One rising slope | Ruins, steps, spikes, a first bluff to learn the second jump on, a barricade, a cliff, ledges that fall away. |
| 2 Lantern Woods | Doubles back once | Below: sliding islands, a well and an ambush. Above: a hard climb past a blade for the key to a locked door. |
| 3 The Weeping Mill | Three floors, one above the other | A plate on a pillar for each player (up to three). A lift to the second floor, a shaft with a bat to the third. Old Tobin is freed at the top: he is the only one the party saves. |
| 4 Brass Foothills | One long stair of rock | Dart boards that slide on rails, the high ones a second jump up. A lift up the last face. |
| 5 The Broken Bridge | Across the gorge and up its far side | Gaps too wide for any jump: climb to a post and throw a rope across. A lever at the top of a falling climb. |
| 6 The Deep Cave | Down, then up through three galleries | The one stage under the mountain: a low roof, bats, falling stones, crystals to light, and a friend who turns. |
| 7 The Long Run | One long rising road | The Hollow Tide follows from the first step. It is slower than a clear run and never stops. If it reaches anyone, the stage starts again. A fall never hands you to it: it gives back a little ground. |
| 8 The Crown of Hollowhorn | Winds round the peak three times | A hard climb, Morrath's last guard at the second turn, then Morrath at the top. |

Foes hold the road all the way up, not only inside the locked fights: guards on a stretch of road, and ambushes that rise on both sides once you are among them. Every stage except the Deep Cave and the Long Run also has one **horde**: wide ground with two ledges to fight from and a heart on one of them, where the waves come in a crowd and the next one arrives before the last is quite beaten. The height the party has reached is shown in metres at the top right, with a gauge of the stage.

### Creatures

A foe only hurts you with an attack, and every attack warns first. Bumping into one costs nothing, except Morrath himself.

| What you see | What it means |
|---|---|
| Red mark, a closing ring and arrows | An attack is coming. The arrows show the path of a rush, and it lands when the ring closes. |
| Pale steel arc, "Blocked" | The blow was turned aside and you are pushed back. Try another side or another moment. |
| Gold stars, "Weak spot!" | The foe is open. Blows land half as hard again, and twice as hard on Morrath. |
| Pink ring, "Interrupted!" | A heavy third blow broke the attack of a Ren, wisp, howler or imp. |
| Red screen edge and a note under your hearts | You lost a heart. The edge shows the side it came from, the note says what did it and how to avoid it. |

| Creature | Strength | Weakness |
|---|---|---|
| Ren | Leans back, then lunges in a straight line. | Stands dazed after a lunge. |
| Ren wisp | Small, fast, comes in swarms and darts. | Stops dead before each dart. |
| Ren brute | Charges, ends with a wave along the ground to jump, and breaks into wisps. | Dazed after the charge. |
| Ren howler | Throws shadow and blinks away when cornered. | Open just after each throw. |
| Ren warden | The shield stops everything from the front. It plants its feet, rushes, then drops its guard. | Its back, and the moment after the rush. |
| Beggle | Dives for your coins, takes four and flees. Kill it to get them back. | Open during the dive. |
| Gnasher | Rock with teeth. Nothing cracks it while it rolls. | Dizzy when it stops. |
| Thornbloom | Shut petals turn every blow. | Open after it spits three thorns. |
| Cinder imp | Lobs coals that leave the ground burning. | Empty-handed after a throw. |
| Hollow worm | The first creature on the road. It inches close, rears up and snaps. | Lies flat after the snap. |

Some creatures guard a stretch of road without locking the party in. Every third blow in a row lands harder.

### The first stage and what it teaches

The Quiet Road is the meadows by moonlight: grass, flowers and trees that bend as champions walk through, fireflies, lit windows in the valley behind and Mount Hollowhorn ahead under its ring of dark cloud. It is the easiest stage, and it is not a straight line.

- **Worms.** The first creatures are worms in the grass. Whoever reaches them first says so.
- **A stone to push.** A wall is too high for two jumps. Walk into the stone to slide it to the wall, then climb from its top.
- **A fork.** The road parts into a low way with worms and a barricade and a high way of grass islands with coins and a heart. They join again. Lantern Woods, the Brass Foothills and the Crown have forks too.
- **A trampoline.** One bounce carries a champion up a cliff no jump can reach.
- **A tunnel.** Inside it is dark. Cinder, Vulcan and Sol burn brightly enough to see by. Ripple and Marina light a candle. Both lights reach the same distance and the dangers are the same for everyone. Foes, coins and the things to use glow a little.
- **A stone to pull.** In the tunnel a stone stands against a door and a plate waits for its weight. It cannot be pushed, so hold the use key (S, Right Shift or LB) and walk away from it to drag it onto the plate.
- **Back over the top.** A shaft leads up into daylight and the road returns over the hill to the camp.

### Rules

- **Jumping.** One jump from the ground and one more in the air. Hold jump for more height.
- **Long falls.** Falling a long way costs a heart and sets the champion back on the last safe ground they stood on. Safe ground is solid rock with room on both sides: never the brink of a pit, a ledge, an island or the edge of a trap.
- **Hearts.** Each champion has five. A hit, a trap or a long fall costs one. At zero the champion falls, says a last line and a friend answers. At the next camp the fallen stand again with three hearts and everyone else gains one. If all fall, the party wakes at the last camp.
- **Coins.** A coin picked up by anyone goes into every purse. The foes that more players add carry no coins, so a party of five earns about what a solo player does.
- **Pim the Peddler.** His stall looks the same on every stage. Press the drop key next to it (S, Right Shift or LB) to open his wares: a heart tonic, a sharper weapon, faster attacks or one of four spells (Flame ring, Mending light, Stone ward and Blade storm, all cast at close range). A champion holds one spell at a time and casts it with Ward.
- **More players, harder road.** Each extra player adds about a third more foes, 40% more health on every foe and 65% more on the bosses. The Weeping Mill needs a plate held for each player.
- **Between medium and hard.** Foes grow tougher by three fifths of what the party's weapons have gained, so a sharper edge, quicker hands or a spell always helps and never makes the road easy. On top of that the mountain presses harder after a stage that cost few hearts, with tougher and faster foes and more of them in each wave, and eases when a champion falls or the party has to start a stage again. Three marks beside the stage name show it: one for medium, three for hard. The camp screen names the danger ahead.
- **Camps.** The camp at the end of a stage shows the road map and is the checkpoint. The map is drawn from the stages themselves as one road up the mountain: each stage begins where the last ended, and every turn, fork, side cave and tunnel on it is one the party walks. Each stage has a numbered station with a short name (Road, Woods, Mill, Forge, Bridge, Cave, Run, Crown) in the colour of its ground. The road already climbed is ember, and the party's colours stand at the station ahead. On the road, every stage after the first starts beside the burnt-out fire of the camp before it. A local climb is saved at each camp and can be continued from the Story menu.

- **Choosing a stage.** The screen where champions are chosen has a row named **Start at** with the eight stages. Pick any of them and the climb begins there; stage 1 is chosen by default. A party that starts above the valley carries 30 coins each for every stage it skipped, to spend at Pim's stall, and past the Weeping Mill Old Tobin counts as freed. Stages cleared on this device carry an ember tick. In an online party the host chooses the stage and everyone else is told. A new local climb takes the place of the saved one at its first camp.

Adding `?stage=5` (any number from 1 to 8) to the address chooses that stage in advance and lets tests read the running game.

### Controllers

Any controller the browser reports with the standard layout works. On one keyboard the first controller plays Fire and the second plays Water, and a player without one keeps their keys. In single player and online, any connected controller is yours. The control hints under the level switch between key, Xbox-style and PlayStation glyphs to match what each player last used.

| Action | Xbox layout | PlayStation layout |
|---|---|---|
| Move | Left stick or d-pad | Left stick or d-pad |
| Jump | A, or d-pad up | Cross, or d-pad up |
| Use a device or shoot | X or right trigger | Square or R2 |
| Dash | B | Circle |
| Ward | Y | Triangle |
| Drop through an upper ledge | LB or d-pad down | L1 or d-pad down |
| Switch courier in single player | RB | R1 |
| Restart | View | Create |
| Leave or resume | Menu | Options |

In menus and the Chronicle the stick or d-pad moves between controls, the bottom button confirms and the right button goes back. Left and right turn Chronicle pages, change a map choice and move a volume slider. Codenames and room codes still need a keyboard.

### Phones and tablets

On a touch screen the game shows its own controls during play: drag anywhere on the left half of the screen to move, and use the buttons on the right to jump, use, dash, ward, drop and switch courier. Only the buttons the current map needs are shown. Touch controls drive one courier, so use Single player or an online room on a phone. Hold the phone sideways for the largest view.

### Install and play offline

The game can be installed from the browser's install or Add to Home Screen option, and then opens full screen without browser controls. After the first visit, single player, same-keyboard play and the Chronicle work without a connection. Music is stored the first time each track plays. Online rooms always need the server.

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

- src/main.ts coordinates menus, game sessions and the animation loop. src/input.ts turns keys, mouse buttons, controllers and touch into the same action bits, and holds the key bindings players can change.
- src/quest holds Story mode: story.ts the champions' weapons and abilities, the trader's goods, the eight stages and every line; world.ts builds a stage as one or more legs of road stacked up the mountain, with its forks, tunnels, trampolines and stones; sim.ts is the rules; draw.ts paints it; beasts.ts draws every creature part by part; fighter.ts draws a champion with the weapon in hand; scenery.ts draws the moonlit sky, soil and plants of the first stage; film.ts is the script of the opening scene and intro.ts paints it; atlas.ts draws the road map from the stages; fx.ts is the weather and other particles; client.ts runs the screens; room.ts is the server room for up to five.
- src/audio.ts holds the mix: music cross-fades through Howler, effects are built from code with ZzFX and menu sounds are short clips.
- src/ui/glyphs.ts holds the key and button drawings, src/ui/touch.ts the on-screen controls and src/ui/motion.ts the menu motion and results confetti.
- vite.config.ts makes the build installable and able to load offline. tools/ holds the scripts that rebuild the glyphs, menu sounds, portrait frame and app icons from their sources.
- src/theme.css is the look of every menu, window and bar, loaded last: near-black surfaces shared by fire (top left, and the button that goes forward) and water (bottom right, and the other choice), with headings in Grenze capitals. src/ui/wordmark.ts draws the title in the same face.
- src/ui/crowd.ts paints the main screen's picture and the menu portraits from the champions' sprites.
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
- See ART.md for the generated art prompts, the asset packs and track credits. The bundled font licences, the libraries' licences and the Kenney pack record are in licenses.
- npm test also covers the controller mapping and stick deadzone. The browser test drives a virtual controller through play and menus and checks the touch controls on a phone-sized screen. A new build can show the previous art for one load, because art is stored for offline play; reload once after changing a picture.
- Run node tests/perf.mjs for a 32-sample WebSocket echo and packet benchmark plus five seconds of Chrome frame callbacks. Set NET_ONLY=1 to skip Chrome. Set GUEST_URL to a temporary public origin when running tests/browser.mjs to test a local-to-public laser match. The clipboard is stubbed for this test.
