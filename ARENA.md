# Arena field notes

Rules, numbers and how to change them, for Arena 4.0. Every duration in the code is in ticks. 60 ticks are one second.

## Play

Choose **Arena → Create arena → Last player standing**. Copy the invite or give friends the eight-character code. Everyone picks a courier and an ability and readies up. The host starts when all seats are ready. Two people can pick the same courier. P numbers stay distinct. Classic Arena keeps the original two-player rules and ten-character codes.

Competitive has abilities, weapon drops, tonics and mystery boxes. Party adds traps, monsters, map events and bonuses. Change the preset first, then the player limit, 3/5/7/9 rounds, 45/60/90/120 seconds, stage, weapon pool and every switch. Rule changes clear ready checks. Rules cannot change during a match.

| Action | Online or P1 | Local P2 | Standard controller |
| --- | --- | --- | --- |
| Move | A / D | Left / right | Left stick |
| Jump twice | Space or W | Up | A |
| Dash | F or left Shift | K | B |
| Aim and attack | Mouse and left button | Face target and hold Down | Right stick and RT |
| Collect, open a box | E | Right Shift | X |
| Reload | R or G | L | Y |
| Drop through | S | J | LB |
| Throw weapon, back to pistol | Q | U | LT |
| Ability | Right click or C | I | RB |
| Spectate next survivor | Tab or click | Shared view | RB when out |

**Play alone.** Choose **Arena → Same keyboard → Play alone with bots**. Add one to four bots and give each its own level: Easy, Normal, Hard, Expert or Training dummy. When you are out, the rest of the round plays faster. Online, the host can fill empty seats with bots. A person who joins a full lobby takes the last bot's seat. Bots never keep an empty room running.

**Practice range.** On the same screen. Any weapon, ability, map and number of targets, with endless ammunition, short cooldowns, damage numbers per second and the real hit areas if you want to see them. Press P to change it. It is local only and no online room can use it.

Same-screen play assigns the first controller to P2.

### Phones and tablets

| Action | Touch |
|---|---|
| Move, jump, drop through | Left thumb anywhere on the left side: slide, push up, pull down |
| Aim and fire | Right stick: slide it. A short tap fires at the nearest opponent in sight |
| Jump, Dash, Ability, Reload, Throw | Buttons around the right stick |
| Abilities with a direction | Pull the button and let go. A tap picks a direction |
| Weapons and healing | Empty hands collect by themselves. Collect swaps a weapon or opens a Mystery Box |
| Spectate next survivor | Tap the picture |

A shot that misses an opponent by less than 9 degrees is turned towards them. Opponents who are hidden by an ability are never pointed at. All of this happens in `aim.ts` before the command is sent, so the server and the protocol treat a phone like any other player. Two people can share one tablet: each one has the arrows and buttons of one side, and the aim is automatic.

## Match

Each player has one life per round and 150 HP. Win the most rounds. When time runs out a ring closes until even its center is unsafe.

**A tie for first place is always played out.** Only the tied players enter, two to five of them. They start on separate places with full health, the pistol and a ready ability. Everybody else watches. The winner of that round is the champion. If nobody survives it, it is played again. After 6 rounds without a survivor the order is damage, then eliminations, then less damage taken. There is never a shared title. A player who loses the connection during a tie keeps the seat for 40 seconds like in any round.

**Stay in the room.** A lost connection reserves a private seat for 40 seconds. The fighter stops receiving inputs but remains vulnerable. Timers keep running. In a duel the next round waits for recovery or expiry. Larger matches continue while at least two remain online. Offline fighters skip new rounds. A connected player takes over the host controls when necessary. Use Reconnect on the original browser, or open the invitation there. Moving a seat to another tab closes its previous connection. The public invitation only carries the room code. Explicit leave releases a seat immediately. After expiry, join the same code as a fresh fighter and watch until the next eligible round. A host can return from standings to the waiting lobby. Empty rooms last about a minute. Rooms live in server memory and a restart ends them.

## Abilities

Everybody brings one of eleven. Each champion has a signature ability and the lobby lets you take any other. They share one cooldown of 15 seconds, counted from the moment of use. A press that cannot work costs nothing.

| Ability | Lasts | What it does | How to beat it |
| --- | ---: | --- | --- |
| Aegis Shield | 7 s | Halves every blow. Its owner hits for 20% less. | Knockback still works. Push them off the edge or wait. |
| Ricochet Orb | 2.6 s | Flies, bounces up to three times and explodes for up to 94. | Watch the bounce. A melee swing sends it back. |
| Phantom Double | 4 s | Leaves a double that looks around and takes small steps, and hides the owner. The owner cannot attack, collect or be hurt. | The double never shoots or jumps. It has the owner's health and bursts when that is gone. |
| Singularity | 5 s | A black hole at the crosshair. Pulls fighters, shots, crates and grenades. | The pull ends at 200 px. Dash away from the middle, or shoot its owner. |
| Frost Construct | 5 s | Aimed down it is a platform, aimed sideways a wall. 90 strength. | Anything breaks it. Pickaxe and railgun need one hit. |
| Overcharge | 4 s | Runs 45% faster, shoots 70% faster, reloads 35% faster. Takes 10% more. | It is loud and glows. Keep away for four seconds. |
| Prism Railgun | 7 s | Three piercing shots of 38 that bounce up to four times. The path is drawn before the shot. | Leave the thin line. The charge takes a quarter of a second. |
| Ember Dash, Forge Slam, Slow Tide, Grapple | | The older movement and area abilities. | |

An opponent's client is never told where a hidden fighter is. The server sends each player a private snapshot with the double in the owner's place (`disguise` in `interact.ts`), so a modified client cannot show it.

### What happens when two things meet

All of these rules are in `src/arena/interact.ts` and nowhere else.

| Together | Result |
| --- | --- |
| Shield and any blow | Half, never less than 1. Falling is not a blow and always counts. |
| Shield and Overcharge damage | The factors multiply: 1.1 × 0.5. |
| Phantom and damage | None reaches the hidden fighter. A fall still does. |
| Phantom and Singularity | Both the hidden fighter and the double are pulled. |
| Two slows | The stronger one counts. They never add up. Nobody drops below 60% speed. |
| Two Singularities | Their pulls add up, but never above the pull of one at full strength. |
| Singularity and its owner | 35% of the pull. |
| Singularity and shots | Shots bend and never get faster. The core swallows bullets, sets off rockets and holds grenades until their fuse ends. |
| Singularity and Frost Construct | Ice does not move and blocks nothing of the pull. |
| Explosion and ice | A wall covers whoever stands behind it once, then usually breaks. |
| Railgun and ice | The beam bounces off the ice, and the ice breaks. |
| Overcharge and Minigun | 30% faster fire, not 70%. The barrels are at their limit. |
| Melee swing and projectile | The first half of a swing sends it back. Rockets, orbs and snowballs too. |

## Weapons and supplies

Nothing waits on the floor when a round starts. Everybody has the pistol. The first weapon falls after 7 seconds, then another every 5 to 8 seconds. Place and weapon come from the match's own seed, so the server and every screen agree and a round can be replayed. A ring on the ground marks where it will land. Catch it in the air or press Collect on the ground. The last two weapons are four times less likely than others. Seven things can lie around. The oldest goes first, or after 15 seconds.

**Mystery Boxes** come down at 20 and at 30 seconds, and only then. Press Collect next to one and it opens at once. 45% a strong weapon, 35% a heal of 57 HP, 20% an explosion of up to 48 that also hits whoever stands near it. What is inside is drawn when it opens, so nothing can know it before.

| Temporary benefit | Duration | Rule |
| --- | --- | --- |
| Weapon | 12 seconds | Replaces the previous weapon. Discard, expiry or empty magazines bring back the pistol. |
| Tonic | | Heals up to 30 HP. |
| Tideguard | 6 seconds | Absorbs 25 damage. Pits and overtime go through it. |
| Gale Feather | 8 seconds | One extra jump after the double jump. |
| Forge Spark | 7 seconds | One extra dash after at least 16 ticks. |

### Weapon table

From `tests/battle-balance.mjs` on a flat floor, and from 500 matches between five Hard bots on the five new stages (1,733 rounds, 6,470 eliminations, 3,838 pickups).

- **DPS** is sustained damage with reloads against a target that stands still at 120 px (melee 70, Grenade Launcher 760). **Best second** is the most damage inside any second.
- **Kill** is the time to 150 damage at 120 / 320 / 760 px. A dash means out of reach, or out of ammunition before the end.
- **Moving** is the hit rate at 320 px against a target that never stops jumping, without leading the shot. Melee is measured in reach. Rockets are aimed at the floor below the target.
- **Ice / push** is what a hit takes from a wall of ice, and how hard it moves a crate. Explosions use their own values: 90% of their damage to everything breakable in reach.
- **Per pickup** is eliminations divided by pickups.

| Weapon | Damage | Shots per min | DPS | Best second | Kill, s | Moving % | Reach | Speed | Magazine | Reload, s | Knockback | Ice / push | Pickups % | Eliminations % | Per pickup |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Pistol | 10 | 257 | 39 | 50 | 3.70 / 3.85 / 4.18 | 43 | 850 | 22 | 14 | 0.60 | 2 | 10 / 1.1 | — | 44.1 | — |
| SMG | 6 | 720 | 59 | 72 | 2.07 / 3.26 / — | 44 | 670 | 20 | 30 | 0.82 | 1 | 5 / 0.55 | 10.0 | 3.2 | 0.54 |
| Shotgun | 8 × 8 | 86 | 45 | 64 | 2.88 / — / — | 13 | 342 | 18 | 5 | 0.95 | 1 | 7 / 0.95 | 11.1 | 5.0 | 0.76 |
| Sniper | 75 | 41 | 63 | 75 | 1.48 / 1.55 / 1.68 | 50 | 1520 | 54 | 4 | 1.05 | 7 | 68 / 6.5 | 8.3 | 3.8 | 0.77 |
| Heavy axe | 60 | 62 | 83 | 120 | 1.78 / — / — | 100 | 100 | — | — | — | 8 | 78 / 7.5 | 8.5 | 4.4 | 0.88 |
| Burst rifle | 12 × 3 | 109 | 60 | 72 | 2.27 / 2.40 / 2.70 | 47 | 900 | 24 | 18 | 0.85 | 2 | 10 / 0.9 | 10.1 | 3.7 | 0.62 |
| Pickaxe | 50 | 82 | 87 | 100 | 1.35 / — / — | 100 | 104 | — | — | — | 5 | 115 / 2.6 | 8.8 | 5.1 | 0.98 |
| Spear | 38 | 106 | 84 | 114 | 1.52 / — / — | 100 | 165 | — | — | — | 4 | 32 / 7 | 8.6 | 4.3 | 0.85 |
| RPG | 84 | 120 | 75 | 80 | 1.48 / 1.72 / 2.20 | 100 | 1500 | 15 | 1 | 1.40 | 12 | 0 / 0 | 5.1 | 1.8 | 0.60 |
| Snake Bow | 24 | 113 | 104 | 144 | 2.00 / 2.27 / 5.55 | 44 | 1100 | 15 | 3 | 0.90 | 3 | 6 / 1 | 8.2 | 2.8 | 0.58 |
| Snowball Gun | 16 | 240 | 51 | 64 | 2.88 / 3.08 / 3.64 | 45 | 760 | 17 | 6 | 0.80 | 3 | 5 / 1.3 | 8.8 | 1.7 | 0.33 |
| Grenade Launcher | 86 | 113 | 91 | 172 | — / 3.78 / 2.05 | 67 | 2000 | 14.5 | 2 | 1.20 | 15 | 0 / 0 | 6.1 | 1.3 | 0.34 |
| Minigun | 4 | 1200 | 76 | 80 | 2.13 / 2.31 / — | 50 | 760 | 24 | 80 | 1.50 | 0.7 | 7 / 0.7 | 6.3 | 2.6 | 0.68 |
| Prism Railgun | 38 | 64 | 69 | 76 | — / — / — | 100 | 2400 | 90 | 3 | — | 6 | 90 / 6 | — | 4.7 | — |

The Ricochet Orb had 3.4% of the eliminations, the stages 7.1% and the Singularity 0.8%.

What this says:

- The pistol is the slowest way to win a duel and still has the most eliminations, because everybody has it all the time. It went from 14 to 10 damage in two steps. At 14 picking up a weapon was not worth the walk.
- Melee wins at arm's length and nowhere else. That was already so in 3.0.
- The RPG needs a reload after every rocket and hurts its owner for 40%. The Grenade Launcher is the strongest in its best second and the hardest to use: bots get 0.34 eliminations out of one. Expect more from people.
- The Snowball Gun is a support weapon. 30% slower for 1.75 seconds is worth more than its damage.

Pairs that could have been too strong, from `tests/arena-combos.mjs`:

| Pair | Measured | Decision |
| --- | --- | --- |
| Minigun and Overcharge | 2.13 s to a kill alone, 1.73 s together | Fire rate limited to +30%. Left at that. |
| RPG and Singularity | One rocket hits two of three spread targets instead of one | Left. It takes an ability and a rare weapon, and everyone can dash out. |
| Grenade Launcher and Frost Construct | 0 damage behind the wall, 23 without it. The wall drops from 90 to 13 | Left. One wall is worth one grenade. |
| Snake Bow and Snowball Gun | 70% speed with both, the same as with snow alone | Slows do not add up. |
| Prism Railgun in The Hourglass | 46% of blind shots touch somebody, 42% in Brassworks, 21% in Abyssal Gap | Damage lowered from 44 to 38. It won 32% of rounds there, the highest of any ability on any stage. Watch this one. |

Rounds won by the fighters who brought each ability, over all 500 matches. 20% is even between five: Shield 29, Prism 27, Phantom 25, Orb 19, Frost 18, Overcharge 15, Singularity 14. Bots get little out of Overcharge and Singularity, which reward planning. Look at people before changing these two.

## The fifteen stages

Ten are from before. The Crumbling Bastion has 22 loose crates, The Crimson Abyss hangs on chains, The Shattered Glacier breaks and is slippery, and The Solar Executioner has a cannon that rests 3.2 s, charges 1.1 s, warns 0.5 s, burns 1.4 s and cools 1.3 s. New in 4.0:

| Stage | Its rule | Numbers |
| --- | --- | --- |
| Volcano Core | Every 6 s lava bursts from one of three vents. The vent glows for 1 s first. | 60 damage and a throw upwards. Lava at the bottom does the same. |
| Laser Trap | Every 5 s a beam crosses one of four floors. A lamp and a thin line show which for 1 s. | Deadly for 0.43 s. 11 px to each side. |
| Abyssal Gap | Five small platforms and nothing below. | A fall is a defeat. |
| The Hourglass | Slopes that lead everybody to the middle. Shots and orbs bounce off the real angle. | 20° slopes, no hazard. |
| Vertical Arena | Four floors in a zigzag. The floor is a burning grid. | 60 damage and a throw upwards. |

Hazards are functions of the round clock (`trapAt` in `traps.ts`). Nothing about them is sent over the network and they can never differ between two screens.

Checked by `tests/arena-validate.ts` for every one of the new stages and for two to five fighters: nobody starts in a wall, over a drop, in a hazard or near somebody else (closest pair 210 to 431 px). Every surface can be reached from every start. All of 400 drops per stage can be reached. There is a way out of every eruption (141 of 141) and beam (556 of 556) during its warning. 98 to 100% of hard blows can be recovered from.

Simulated with final values, 100 matches per stage:

| Stage | Median round | Slowest tenth | Ended by the stage | Tie-breakers | Wins by start, lowest to highest |
| --- | ---: | ---: | ---: | ---: | ---: |
| Volcano Core | 21 s | 29 s | 3% | 46% | 13 to 29% |
| Laser Trap | 19 s | 27 s | 19% | 36% | 15 to 35% |
| Abyssal Gap | 17 s | 25 s | 14% | 49% | 19 to 24% |
| The Hourglass | 21 s | 28 s | 0% | 52% | 11 to 34% |
| Vertical Arena | 19 s | 26 s | 0% | 48% | 12 to 29% |

Every one of the 500 matches ended with one champion. Tie-breakers are this common because these were matches of three rounds with five equal bots. Starting places are dealt by the match's seed, so an uneven place is shared over a match.

## What you see and hear

- **Hits.** Hit stop, a flash, sparks in the direction of the blow, a push of the camera and a number. All of it scales with the damage and lives in `show.ts`, `impact.ts` and `light.ts`. None of it is known to the simulation, and the match never waits for it: only the picture of the two fighters holds for a few frames.
- **Health** above every fighter in six pieces, with a white part that shows what was just lost, and the same in the top bar. Names and bars move apart when fighters stand close.
- **Defeats** look different for explosions, blades, ice, beams, falls and black holes.
- **Music.** Fifteen stage pieces, one for deciding rounds and one for the champion, all written for this game as notes in `src/pieces.ts` and computed in the browser. There is no audio file, no sample and no licence to keep. Each has three layers of equal length that start on the same sample. The ground plays during the countdown, drums and tune join for the fight, and the third layer grows as fighters fall. Loops last 23 to 34 seconds, the peak is 0.90 for all, and the three layers together differ by less than 5 dB between pieces. These are measurements. Nobody has judged the music by ear yet.

**Settings → Arena view** holds the crosshair, particle density, effects quality (Low, Medium, High, Ultra, Automatic), outlines, health bars and numbers, colour-blind safe colours and flashes. Automatic lowers the effects after one second of slow frames and raises them after ten fast ones. Quality never touches warnings, hit areas or anything a fighter stands on. Settings also holds reduced effects, shake, contrast, and the volume of music and effects.

Automatic and Low can also reduce the internal canvas to 960×540 during sustained frame drops. Medium, High and Ultra retain at least 1280×720. The canvas still fills the viewport. After eight seconds of stable pacing the renderer can try a higher resolution again. Low and Medium reuse a composite of the scenery between updates. This never includes bullets, fighters, hazard warnings or the reticle.

## Changing things

Simulation files must not use `Math.random`, the wall clock or the screen. The server and the browser run the same code and have to agree. Use `s.t` and the match's own dice.

**Add a weapon.** One line in `weapons.ts` (`arm(...)`), a number in `push` there, one each in `chip`, `punch` and `weight` in `balance.ts`, and its index in `pools`. A weapon with an ordinary shot needs nothing else. For a new kind of projectile add a `mode` and handle it in `projectiles` in `combat.ts`. Then a picture in `gear.ts`, a tip in `lobby.ts`, how a bot should aim in `bot.ts`, and the Arabic in `src/i18n/arena.ts`. The localization test fails until the last one is done.

**Add an ability.** A number and its values in `balance.ts` (`spell`), a line in `abilities` and a case in `invoke` in `power.ts`. If it meets damage, speed or shots, the rule goes into `interact.ts`. Something that stays in the world is a `Zone`. Drawing is in `magic.ts`, its symbol in `hud.ts`, when a bot uses it in `useful` in `bot.ts`.

**Add a stage.** An entry in `stages` in `maps.ts` with blocks, seven starts and a tint. A backdrop in `backdrops.ts` and a piece in `pieces.ts` and `tracks.ts`. Then run `node --experimental-strip-types tests/arena-validate.ts 15` and read what it says, and play it with `MAPS=15 MATCHES=100 node --experimental-strip-types tests/arena-sim.mjs`.

**Add or change a hazard.** Times and damage are at the top of `traps.ts`. Write a new one as a function of map, tick and round in `trapAt`, its damage in `traps`, and its answer in `risky` so bots and the validator know it. Draw it in `perils.ts`. Keep a warning of at least one second.

**Change drops and boxes.** `supply`, `weight` and `special` in `balance.ts`. The three box rewards are percentages and add up to 100.

**Change bots.** `bot.ts`. Levels differ in delay, aim error and turning speed, never in damage or HP. Bots press the same buttons as people. Only one of them plans its route in a tick and the others wait up to three, so five bots do not think at the same moment.

**Write music.** A sheet in `pieces.ts` has a tempo, a number of bars and a function that writes notes to layers 0, 1 and 2. Lines of notes are text. The instruments are in `synth.ts`. `WAV=folder npm test` saves every piece as a sound file.

**Translate.** See LOCALIZATION.md.

| File | What is in it |
| --- | --- |
| `balance.ts`, `weapons.ts` | Every number |
| `model.ts`, `sim.ts`, `move.ts` | The match, a tick, movement |
| `combat.ts`, `blast.ts`, `strike.ts` | Shots, explosions, blades |
| `power.ts`, `interact.ts` | Abilities, and what happens between them |
| `drops.ts`, `traps.ts`, `moments.ts`, `encounters.ts`, `laser.ts` | Supplies, hazards, events, monsters, the cannon |
| `rigid.ts`, `shape.ts` | Crates and platforms, geometry of turned blocks |
| `room.ts`, `wire.ts`, `client.ts`, `predict.ts`, `controls.ts` | Rooms, protocol v5, prediction, input |
| `bot.ts`, `practice.ts` | Computer fighters, the practice range |
| `show.ts`, `impact.ts`, `light.ts`, `calls.ts`, `quality.ts` | Everything that exists only on screen |
| `draw.ts`, `hud.ts`, `bars.ts`, `magic.ts`, `perils.ts`, `props.ts`, `scenery.ts`, `backdrops.ts`, `vistas.ts`, `figure.ts`, `gear.ts`, `rig.ts` | Drawing |
| `aim.ts`, `thumbs.ts` | Touch: what a thumb aims at and collects, and the buttons |
| `suits.ts`, `wear.ts`, `emblems.ts` | Outfit colours, clothes, drawn emblems |
| `lobby.ts`, `options.ts`, `crosshair.ts`, `palette.ts` | Lobby, guide, results, settings, colours |

A tick runs in this order: moving geometry and hazards, timers and throws, movement and abilities, pickups, attacks and projectiles, zones and traps, monsters, damage, end of round. The last attacker keeps credit for four seconds.

## Checks

`npm test` runs 261 tests in about a minute. Then `npm run build`, `npm start` and, in a second terminal:

~~~sh
node --experimental-strip-types tests/arena-validate.ts        # Is every stage safe and reachable
node --experimental-strip-types tests/arena-sim.mjs            # Whole matches between bots: MAPS MATCHES FIGHTERS LEVEL KITS
node --experimental-strip-types tests/battle-balance.mjs       # The weapon table
node --experimental-strip-types tests/arena-combos.mjs         # Pairs that could be too strong
node --expose-gc --experimental-strip-types tests/arena-stress.mjs  # The heaviest moments: SCENES PART ROOT SOAK
node tests/arena-studio.mjs                                    # A picture of every ability, weapon, hazard and defeat
node tests/arena-screens.mjs                                   # Ten kinds of screen in two languages: PART=1/5
node --experimental-strip-types tests/arena-maps.mjs           # Bots on all stages: MAPS AT BOTS VISION
node tests/arena-solo.mjs                                      # Lobby, solo play and settings in two languages
PART=1/4 node tests/windows.mjs                               # Every window on every kind of screen, a quarter at a time
node tests/battle-browser.mjs                                  # Two browsers, mouse, controller, fullscreen
node --experimental-strip-types tests/battle-online.mjs        # Five clients, late inputs, reconnects
node --experimental-strip-types tests/battle-match.mjs         # A whole online match
node --experimental-strip-types tests/battle-lifecycle.mjs     # Seats, host change, expiry
node --experimental-strip-types tests/arena-bots.mjs           # Two people and three bots in one room
node --experimental-strip-types tests/battle-perf.mjs          # The old benchmark, to compare versions
node tests/arena-online-perf.mjs                              # Foreground Chrome player plus WebSocket peers
node --experimental-strip-types tests/arena-jump.mjs           # How the jump key feels
node tests/arena-review.mjs
node tests/arena-replay.mjs
node --experimental-strip-types tests/online.mjs
node tests/browser.mjs
node tests/story.mjs
node tests/phone.mjs                                           # All modes by touch on seven screens: PART=fingers or layout
~~~

TEST_URL is the server, by default port 4173. SHOTS is a folder for pictures. The lifecycle and bot tests start their own server.

**Profiling.** `node --cpu-prof --experimental-strip-types tests/arena-sim.mjs` writes a profile that Chrome's developer tools open. In the game, Settings shows the frame rate.

### Online frame pacing

Start a production build locally and point TEST_URL at it. Run the same command against both builds with the same window size and browser settings. Keep other demanding programs closed. For example, in PowerShell:

~~~powershell
$env:TEST_URL = 'http://127.0.0.1:4173'
$env:SOFTWARE = '1'
$env:DELAY = '100'
node tests/arena-online-perf.mjs
~~~

One Arabic Chrome client holds fire. Other seats are scripted WebSocket clients jumping, firing and using abilities. All Party match options are checked, particles are set to 100 and quality is Automatic. The default cases are two and five players in Brassworks and five in The Crumbling Bastion. Each sample lasts ten seconds after warmup. Random match events and machine load can vary, so repeat the runs.

SOFTWARE disables GPU acceleration in the test browser. Unset it for normal Chrome. DELAY adds milliseconds to incoming game messages after kickoff. The snapshot count measures arrivals before the artificial delay. CPU sets a Chrome slowdown factor. CASES accepts pairs such as `5:1,5:6`. WIDTH defaults to 1920. MS sets sample duration.

FPS measures animation callbacks. p95 and p99 are frame intervals in milliseconds, over25 counts intervals longer than 25 ms, pixels gives the final internal width, and Chrome task and script times are milliseconds per frame. These tests do not measure monitor presentations or the latency of a public deployment.

#### Online comparison against fc019cf

Local server and headless Chrome, Arabic UI, 1920×1080 viewport, ten seconds per case. Values are individual runs except the CPU row, which averages two runs per version in old/new/new/old order. Treat these as measurements on one machine. Chrome's default and GPU-disabled runs had different frame-rate ceilings.

| Players and map | Chrome configuration | FPS before → after | p95 interval in ms before → after |
| --- | --- | ---: | ---: |
| 2 Brassworks | GPU disabled, +100 ms | 37.5 → 60.0 | 33.4 → 16.8 |
| 5 Brassworks | GPU disabled, +100 ms | 30.9 → 59.0 | 50.0 → 16.8 |
| 5 Crumbling Bastion | GPU disabled, +100 ms | 54.5 → 58.0 | 33.3 → 16.8 |
| 5 Brassworks | GPU disabled | 23.8 → 59.3 | 66.7 → 16.8 |
| 5 Brassworks | Default | 96.5 → 100.0 | 10.1 → 10.1 |
| 5 Brassworks | 6× CPU slowdown, +100 ms | 23.0 → 28.1 | 60.1 → 50.1 |

The five-player software-rendered Brassworks run with added delay ended at 1120×630 internally, down from 1280×720. Frames over 25 ms fell from 273 of 310 to 9 of 591. Both versions received about 30 snapshots per second. The CPU stress case still misses the 16.7 ms frame budget.

### Measurements

Intel Core i5-4570 at 3.20 GHz, 8 GB, Node 22.13.1, Chrome 159 without a window at 1280×720. All times in milliseconds. This screen refreshes about 95 to 100 times a second, so the frame rate cannot be higher here. Other computers will differ.

The same scene in 3.0 and 4.0: four Expert bots and a person, with everything they fire. Median / p95 / p99 / worst.

| Stage | Version | Bots thinking | Simulation | Snapshots per player |
| --- | --- | ---: | ---: | ---: |
| Brassworks | 3.0 | 0.12 / 0.72 / 2.71 / 5.30 | 0.05 / 0.10 / 0.27 / 0.76 | 59 KB/s |
| | 4.0 | 0.22 / 1.05 / 3.57 / 4.94 | 0.06 / 0.14 / 0.39 / 1.64 | 65 KB/s |
| The Crumbling Bastion | 3.0 | 0.31 / 2.32 / 4.24 / 8.49 | 0.09 / 0.28 / 0.51 / 1.40 | 73 KB/s |
| | 4.0 | 0.72 / 2.62 / 6.81 / 12.0 | 0.12 / 0.39 / 0.74 / 3.61 | 74 KB/s |
| The Shattered Glacier | 3.0 | 0.25 / 1.40 / 2.11 / 8.10 | 0.04 / 0.07 / 0.11 / 0.36 | 58 KB/s |
| | 4.0 | 0.67 / 1.48 / 1.98 / 5.67 | 0.06 / 0.11 / 0.22 / 0.74 | 64 KB/s |
| The Solar Executioner | 3.0 | 0.24 / 1.77 / 2.55 / 5.73 | 0.04 / 0.06 / 0.11 / 0.45 | 58 KB/s |
| | 4.0 | 0.58 / 1.79 / 3.48 / 5.99 | 0.06 / 0.11 / 0.15 / 0.75 | 63 KB/s |

4.0 costs the server more, mostly in the bots, which have more to think about. A room of people only does not pay for that. A tick has 16.7 ms. The heaviest new scene, five black holes, sends 91 KB/s to each player.

| Browser, ten of the heaviest scenes | 3.0 | 4.0 |
| --- | ---: | ---: |
| Frames per second | 91.6 to 94.5 | 92.4 to 95.4 |
| Frame, median / p99 | 10.2 to 10.9 / 11.2 | 10.2 to 10.9 / 11.2 |
| Drawing, median | 2.1 to 2.4 | 2.0 to 3.3 |
| Drawing, p99 | 3.7 to 4.6 | 3.6 to 6.6 |
| Memory of the page | 5.3 to 5.9 MB | 6.3 to 7.3 MB |

Ten scenes ran in 4.0, among them five Miniguns with Overcharge, five black holes, and grenades with orbs. 3.0 has only the four scenes that exist in it. One frame in the first scene took 121 ms while the page warmed up. No other took more than 25.

30 minutes of matches on all stages without a pause: memory settles at 12 MB after 15 minutes and stays there, with 2,651 collections that took 1.1 seconds in all.

Input: the jump key lifts a fighter in the same tick, also during a dash. With 35 to 65 ms of added delay a server confirms an input after 114 ms at the median and 135 ms at p95. The client shows its own fighter at once and does not wait for that.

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

**Fast shots.** Every projectile is traced along its whole path in a tick, against blocks that move and turn, so a fast one cannot pass through a thin ledge. [Erin Catto describes the problem](https://box2d.org/files/ErinCatto_ContinuousCollision_GDC2013.pdf).

**Hit stop.** Fighting games stop both fighters at the moment of a hit, and longer for a stronger one: [Hitlag](https://ssbwiki.com/Hitlag), [Masahiro Sakurai on hit stop](https://sourcegaming.info/2015/11/11/thoughts-on-hitstop-sakurais-famitsu-column-vol-490-1/). Here only the picture stops. Stopping the match would punish three others for a hit between two.

**Random weapons, short rounds.** Reviews of Stick Fight praise that every round is different and quickly over, and complain about weapons nobody can answer ([Steam](https://store.steampowered.com/app/674940), [a review](https://talesfrombacklog.blogspot.com.au/2018/01/stick-fight-review.html)). So drops are random but shown in advance, and everything has an answer.

**Network.** Bodies at rest send no speed, as [Glenn Fiedler recommends](https://gafferongames.com/post/state_synchronization/). Hazards and the cannon send nothing, because they follow from the clock.

**Bots** see the fight late: a [perfect reaction feels unfair](https://hackaday.com/2016/08/16/creating-unbeatable-videogame-ai). Before a jump they run the real movement code a short way ahead and choose a landing.

**Readability.** Backdrops are darker than anything a fighter can touch and are painted once, as [MDN suggests for canvas](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API/Tutorial/Optimizing_canvas). Weapons sit in a ring, gifts in a square and boxes in their own shape, so [shape repeats what colour says](https://gameaccessibilityguidelines.com/ensure-no-essential-information-is-conveyed-by-a-fixed-colour-alone/). The safe fighter colours follow [Okabe and Ito](https://jfly.uni-koeln.de/color).

**Music in layers** follows what others call [vertical layering](https://www.gamedeveloper.com/game-platforms/pure-vertical-layering-for-game-music-composers-from-spyder-to-sackboy-gdc-2021-). In a competitive game it should [follow the match without telling secrets](https://gamedeveloper.com/audio/adaptive-music-in-competitive-games), so it reacts to the number of fighters left and never to somebody who is hidden.

**Folders.** A folder per subject was considered. The arena keeps one flat folder with a file per subject, because that is what it had and every file already has one purpose. Rules that were spread out before, such as what happens between abilities, are in one file now.

**Next human playtest.** Play one Competitive and one Party match with the same friends. Is a weapon worth the walk? Do Overcharge and Singularity win more in the hands of people than of bots? Is the Prism Railgun too strong in The Hourglass? How does the music sound? Automated play cannot answer these.
