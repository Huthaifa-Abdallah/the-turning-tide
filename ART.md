# Original menu artwork

public/moon.png was generated with the built-in image generator.

Use case: stylized-concept. Make a lush original pixel-art video game title screen painting in wide landscape 16:9, full bleed, no text. Epic atmospheric side-view of a teal moonlit overgrown temple observatory in a flooded mountain valley. The left 47% is deliberately very dark midnight indigo empty in the shadow of an enormous foreground arch, with only subtle dangling vines and firefly specks for overlay of future UI. Strong detailed focal point on the right at x=73%, two charming small original magical masked ceramic couriers, seen from behind in three-quarter back view on a moss covered ruined platform looking out at the vast valley. One wears a burnt orange hood with little glowing pointed fiery ears and fluttering red scarf, one a turquoise blue hood with glowing droplet crest and blue scarf. Tiny chunky bodies, beautifully rim lit. Beyond them huge pale golden luminous crescent moon behind a ruined stepped temple tower with huge thin ornate golden concentric astronomical rings in the sky and falling waterfalls, turquoise luminous water reflections below. Tiny golden lanterns and warm embers among tropical vines. Painterly 32-bit pixel art indie platform game style, highly crafted clusters of sharp pixels, rich dramatic contrast with deep navy blue shadows. No typography, no letters or symbols or UI or border.

public/temple.png was created with the built-in image generator.

Use case: stylized-concept. A beautiful original hand-crafted pixel-art platformer BACKGROUND only, full bleed 16:9 wide. Interior of a vast ancient overgrown indigo stone cistern at midnight in a fantasy observatory. The viewer looks straight through an arcade of three gracefully pointed massive ruined stone arches covered in vines to a distant pale cyan glowing valley of waterfalls, a golden astrolabe in the central arch and temple silhouettes under a starry deep blue sky and crescent moon. Tiny warm golden lanterns hang from long chains, framing the edges, distant beams of misty light, tiny twinkling fireflies, reflective flooded floor very low at bottom. Very moody dark softly detailed navy blue and muted turquoise, restrained contrasts, designed for sprites to be overlaid. Layered depth, artisan 32-bit pixel art retro game with distinct chunky crisp pixel clusters. No ground platforms, no characters, absolutely no text, no interface elements, no borders.

public/realms.png was created with the built-in image generator.

Use case: stylized-concept. For an original indie fantasy pixel-art platformer, make a square-ish 8:9 two-background game art atlas. TWO finished different 16:9 landscape paintings stacked vertically, sharing exactly half the height each. Clean hard cut at middle horizontal line 50%, both full bleed to the edges with NO gutter or divider, no text. High quality 32-bit hand pixelled JRPG environment art, distinct chunky crisp pixel clusters. Moody atmospheric depth. Backgrounds only, no foreground platforms, HUD, characters, lettering or border. TOP HALF only: side-on view into the deep vast brass clockwork foundry inside ancient stone temple, distant silhouettes of huge gears with warm copper orange backlight, dark rust and navy archways and hanging chains and glowing molten metal streams far below, glowing airborne cinders, dark and magical. BOTTOM HALF only: side-on view above the purple cloud sea at night, luminous large pale lilac crescent moon over a floating group of impossible jagged dark mountain islands, spectacular ancient observatory towers and waterfalls suspended in a violet starry sky, with a few dark celestial brass astrolabe arcs framing outer edges and floating little lanterns. Both scenes are subdued dark stage backdrops for vivid sprites to be overlaid.

The three original instrumental tracks in public were made with Sound. Lantern Waltz is cistern.mp3, The Brass Engine is forge.mp3 and Rooftop Rally is race.mp3. Starting Line (sprint.wav), the Race tab loop on the home screen, is built from code by tools/race-menu-music.mjs.

public/couriers.png, the earlier sheet of round portraits made with the built-in image generator, was removed on 2026-12-30. The portraits are now cut from the champions' own sprites (see below).

Use case: stylized concept, game UI asset atlas. A polished 3 columns by 2 rows contact sheet filling a landscape 3:2 image. Exactly six equally sized SQUARE portraits in a perfect grid. Each head centered in its own cell and fully visible. Cells touch edge to edge with no gaps, no border at all. NO TEXT NO LETTERS NO UI. Gorgeous hand-crafted detailed pixel art expressive chibi fantasy temple spirit courier portraits for a high-end indie pixel platformer RPG. Bold chunky dark pixel outline, luminous creamy ceramic masks with big animated eyes, little cloaks and dramatically different personalities and expressions, colored rim light. Head and shoulders close-ups only, dark navy magical environments with scattered bright particles behind them, consistent coherent art direction. Top row three different FIRE CHARACTERS: top left playful winking orange fox-eared hood with a red scarf and a huge happy grin, top center fierce dark crimson armored knight, pale angry mask with little gold horns, bright gold eyes and furrowed eyebrows, top right smug sunny yellow and orange small wizard with huge purple brim hat, one big gold star and curved smiling eyes. Bottom row three different WATER CHARACTERS: bottom left cute teal rounded droplet hoodie with surprised shy round eyes and tiny 'o' mouth, bottom center mischievous dark cobalt nautical explorer with fins and one round golden monocle and a crooked grin, bottom right serene young frosty mint ice oracle wearing a spiky ice crystal crown, crescent eyes, two little dark blue markings on cheeks. These are original nonhuman ceramic little spirits. Warm and cool color schemes. Faces read clearly at thumbnail size. Keep each portrait central in its exact square.

public/eclipse.png was created with the built-in image generator.

Use case: stylized concept. A beautiful original 16:9 pixel art retro game arena BACKGROUND only, designed for an arcade laser duel in an ancient temple. No UI, no floor or side-scrolling platforms, no characters. Highly polished 32-bit pixel art scene of a futuristic floating temple stadium above a night ocean on a tropical planet at twilight. Camera looking straight ahead out of the stadium. Rich inky indigo negative space in center, distant jagged mountains and a huge magical eclipsed sun rimmed by coral-gold light, floating fragments of ancient temples and slender spires. Symmetrical outer edges, silhouettes of bold dark pillars and banners with stylized geometric patterns of light, warm orange and magenta neon left and electric cyan right. Tiny diamond particles, intense reflections on shallow water at bottom. Rich restrained palette and sharp handcrafted clusters of pixels. Deep atmospheric perspective, dark enough for glowing sprites. No text, no borders.

# Champions and Chronicle panels

The six in-game champions, the main screen line-up, the Chronicle panels and the profile showcases are drawn in code. No image was generated for them. src/heroes.ts draws the sprites, src/comic.ts composes panels from those sprites, the backdrops above and small props drawn in the same file.

The main screen's picture is painted by src/ui/crowd.ts from the same sprites: the forge half of public/realms.png on the left, public/temple.png on the right, a slanted seam between them, and the six champions crowded in front, each court stacked on its own side so the ones behind look over the shoulders of the ones in front. On an upright phone all six share one pile under the title. The same file paints the sheet of six heads and shoulders that every menu portrait uses. The earlier main screen painting, public/crossing.png, was removed on 2026-12-30.

Rules the sprites follow, so new art can match them.

- Silhouette says who, colour says which element. Each champion keeps their shape after a swap and takes the base, shadow and light colours of the element they carry. Scarf, hat, metal and face colours never change.
- Side view, about 40 by 70 pixels at game size on the 1280 by 720 stage, feet on the origin, facing right and mirrored for left.
- One dark outline (#0a0f24, 2 pixels) around the whole figure and none inside it. Cream ceramic face, chunky flat clusters, three tones for each cloth.
- Every champion has one aura that reads at game size: sparks, cinders, orbiting suns, bubbles, a tide ribbon, falling snow.

# Painted champion art

The main screen line-up, the profile cards and the courier picker can show a painted picture of each champion in place of the sprite drawn in code. No painted champion exists yet, so all three show the sprites.

One file per champion serves all three places: a full-body cut-out with a transparent background, saved as public/art/<id>.png and listed in `painted` in src/lore.ts, for example `cinder:'/art/cinder.png'`. The game stands the cut-out on the champion's pedestal and adds the glow, the backdrop and the motion itself, so none of those belong in the picture.

The target look is the valley painting on public/moon.png and its two couriers. Give that file to the image tool as the style reference for every picture. Generate Cinder and Ripple first, because they are the two couriers in that painting. Judge them in the line-up at game size, then pass both approved pictures as references for the other four so the set does not drift. Record each finished file here with its tool, model and prompt.

Shared blocks for every prompt.

ROLE/PURPOSE: character art for a champion of an original indie fantasy platformer, shown in a six-character line-up on the title screen and on a profile card.
VIEW: full body, three-quarter front view, standing, feet on the ground line, whole figure inside the frame with clear space on every side. Fire champions face slightly right. Water champions face slightly left.
ART DIRECTION: the same painterly high-detail pixel art as the reference painting: dense small pixel clusters, soft atmospheric shading, deep navy shadows, warm lantern highlights and a coloured rim light. Small squat temple-spirit courier about two heads tall with a large rounded hooded head. Inside the hood or helm the face is a dark shadowed mask with two large pale glowing oval eyes and no nose. Mood and personality come from the eye shape, the tilt of the head and the pose. Layered travelling clothes with stitched trim, a long scarf or cape with weight to it, a leather satchel and a small brass lantern.
GAME-SCALE READ: the silhouette alone must identify the champion when the picture is 300 pixels tall.
TECHNICAL OUTPUT: portrait 4:5, at least 1200 by 1500. One figure on a perfectly flat single-colour background with no floor, shadow or scenery, ready to be cut out. Use the tool's transparent background option when it has one.
LOCKS: same proportions, face style, pixel density, lighting and outline weight as the reference painting and the approved Cinder and Ripple pictures.
EXCLUDE: text, letters, logos, borders, user interface, scenery, extra characters, cropped limbs, signatures, anime or chibi faces, smooth vector shading.

SUBJECT for each champion.

- Cinder, the Ember Fox: the orange-hooded courier from the reference painting, seen from the front. A burnt-orange hood with two pointed fox ears tipped with small living flames, a very long red courier scarf with a pale woven pattern streaming to one side, a bushy tail with a burning tip, gold tassels and a small bell at the collar, a brass lantern at the hip. Bouncing on her toes, head tilted, one eye narrowed in a wink. Sparks drift up around her.
- Vulcan, the Forge Knight: broad and heavy. Crimson layered forge armour edged in gold, a horned helm with a gold crest and a plume of living flame, red war paint around stern narrowed glowing gold eyes, a core of molten brass glowing on the chest, a dark tattered cape, a heavy smith's hammer slung across the back. Feet planted, arms folded. Cinders rise from the shoulders.
- Sol, the Sun Mage: slender and smug. Sun-gold robes hemmed with thin orbit lines, an enormous violet wide-brimmed hat with a bent tip, a gold band and one large gold star, eyes curved into pleased crescents under the brim, a wooden staff topped with a caged sunbeam. Chin up, one hand raised as if explaining. Three small suns orbit the figure.
- Ripple, the Tidal Sprite: the teal-hooded courier from the reference painting, seen from the front. A teal raindrop hood that curls at the tip with a glowing droplet above it, pale tide swirls painted on the cloth, an oversized cloak with sleeves that hide the hands and a foam-white scalloped hem, a blue scarf, a pearl clasp at the collar. Shoulders hunched, eyes wide and round. Bubbles rise around him.
- Marina, the Reef Corsair: confident and rakish. A storm-blue captain's coat with gold buttons and split swallow tails, a navy tricorn with gold trim pinned with a small ship's wheel and a shell charm, pale blue reef fins at the sides of the head, a gold monocle on a chain over one eye, the other eye narrowed in a grin, a leather cross-belt with an anchor buckle. One hand on the hip. A ribbon of living water coils around the boots.
- Glacier, the Frost Princess: tall and calm. A crown of clear ice spires with a blue gem at the brow, a long veil of pale mint hair, a white gown with a mint frost hem cut in crystal points, a snowflake brooch, eyes closed into two serene curved lines. Hands folded. Slow snow drifts upward around her.

The portraits are painted from the sprites by `paintFaces` in src/ui/crowd.ts. Once the six cut-outs are approved, paint that three by two sheet from the cut-outs instead so the portraits match.

# Story mode creatures and props

The creatures of Story mode are no longer pictures. Since 2026-12-31 every one of them, Morrath included, is drawn part by part in code in src/quest/beasts.ts, so that each part can move on its own (see Animation below). They keep the designs described here. The ten creature pictures (ren, wisp, brute, howler, warden, beggle, gnasher, bloom, imp, bat) and pad.png were removed from public/quest; their sources are still in art-src/higgsfield, and `node tools/sprites.mjs` would write them again, though the game no longer loads them. morrath.png and seventh.png stay, for the Chronicle.

The trader, the villagers and the traps in Story mode are painted sprites generated with Higgsfield on 2026-12-26 (model Nano Banana 2, `nano_banana_flash`, six generations at 1.5 credits each, plus one item sheet with Z Image). The originals are in art-src/higgsfield. `node tools/sprites.mjs` removes their flat green background, cuts each sheet into cells and writes public/quest/<name>.png. src/quest/draw.ts draws them and falls back to shapes drawn in code when a picture is missing.

| Source file | Reference given | Cut into |
|---|---|---|
| rens-sheet.png | champions-ref.png | bat only. Its skull-masked Rens were replaced on the same day; the bat is now a cave hazard |
| foes2-sheet.png | champions-ref.png | ren, wisp, brute, howler, warden, beggle, gnasher, bloom, imp |
| items-sheet.png (model Z Image, 0.15 credits, no reference) | none | item-tonic, item-edge, item-quick, item-flame, item-mend, item-ward |
| blades-icon.png (model Z Image, 0.15 credits) | none | item-storm, the Blade storm spell |
| morrath.png | rens-sheet.png | morrath |
| seventh.png | champions-ref.png | seventh (Morrath as the seventh champion, used in the Chronicle) |
| folk-sheet.png | champions-ref.png | pim, stall, tobin, folk, cage, crate |
| traps-sheet.png | champions-ref.png | spikes, blade, rune, well, heart, pad |

champions-ref.png is the six champion sprites drawn by the game itself, side by side, so the generated art follows their outline weight and proportions.

Every prompt used the same frame: a grid of separate items, each centred in its own cell, on one flat pure green background (#00FF00) with no shadows, in exactly the chunky pixel-art style of the reference, side view facing right, no text. The subject lines were:

- Rens (second sheet, no skulls or bones): pieces torn from a fallen hero. Each is an empty torn hero's hood and cloak in faded navy with tarnished gold trim, nothing inside but violet-black shadow and one large glowing eye shaped like a teardrop with a streak of light running down from it, and a hole torn through the chest. Standard, wisp (a scrap of scarf around a ball of shadow), brute (shoulders made of broken lantern cages), howler (a glowing spiral mouth and a broken lantern) and warden (a dented gold shield with a sun crest).
- Creatures that are not Rens: the Beggle, a round grey puffball scavenger with dragonfly wings, glowing antennae, a greedy grin and a coin in its paws; the Gnasher, a boulder of rock plates with an underbite of stone teeth; the Thornbloom, a meat-eating flower with a glowing throat; the Cinder imp, a coal creature with a flame for hair and a coal bomb.
- Morrath, the Hollow King: far larger, uglier and bloodier than the Rens. A bloated, hunched, legless giant of torn shadow flesh. A cracked skull mask with one half broken away to raw flesh and a burning pink eye, a crown of five crooked bleeding horns, stitched wounds, a glowing heart behind broken ribs, red claws. Around his neck the torn, blood-stained hood and scarf of a champion in faded gold and navy, and a broken brass lantern.
- The seventh champion: Morrath before he fell. A tall gold and navy hood and long scarf, a brass lantern, a thin gold circlet, narrowed eyes and a cold smile, a first curl of violet shadow magic in one raised hand.
- Pim the Peddler with a pack twice his size, his cart stall with a navy and gold canopy, Old Tobin with his bell, two valley villagers, an iron cage and a wooden crate.
- Floor spikes, a pendulum axe blade on a chain, a carved rune stone, a stone well, a heart crystal and a spring pad.

The Ren captain is the brute in the king's colours with a crown of horn. Gates, fire vents, falling stones, levers, coins, shots, trampolines and the stones that can be pushed are drawn in code. So is the whole of the first stage by moonlight (src/quest/scenery.ts): the sky, stars, moon, clouds, Mount Hollowhorn, two ranges of hills with the valley's bell tower and lit windows, the soil and turf of the road, and grass, flowers, bushes, mushrooms and trees placed by a fixed rule so they never move between frames. The far layers are drawn once at a quarter of their size and shown with hard pixels.

# Animation

Nothing is a stored frame. Every frame of every champion and creature is drawn again in code from what it is doing at that moment.

- Champions (src/heroes.ts): a breath at rest, a lean and bounce on the run, a stretch in the air. Story mode adds a squash on landing, a tucked roll with two fading copies behind it, a lunge with each blow and a flinch when a heart is lost (src/quest/draw.ts). Each holds a close-range weapon (src/quest/fighter.ts). The sprite is drawn without its own tool and near arm, and a sleeve, a cuff and a closed fist are drawn round the handle instead, so the weapon is seen to be gripped. It is carried at rest, pumps with the run, and goes through a whole blow: a fast strike that leaves a bright streak from where the edge began, then the way back to the carry. The knives cut from each hand in turn and from both for the third blow, the hammer comes over the head in two hands and bursts on the ground, the staff thrusts, sweeps and flares, the wand flicks a ribbon of water, and the cutlass cuts down, back up, and wide. Pushing or pulling a stone puts both hands on it. In the dark the water champions hold a candle in the other hand.
- Particles (src/quest/fx.ts): drawn in code, no picture files. Each stage has its own weather behind the champions: fireflies and pale moths, falling leaves, thin rain, embers, wind, cave dust and drips, ash ahead of the Tide, snow at the peak. Blows, the second jump, abilities, arrivals, doors, coins and fires throw their own. One budget of 300 covers all of it: weather thins out when foes are on the screen and stops when the budget runs short. Turning off Ambient motion in Settings removes the weather and cuts the rest to a third.
- Creatures (src/quest/beasts.ts): each is built from parts with their own motion and painted twice, in ink and then in colour, like the champions. A Ren's hood turns and its eye follows its target and narrows red; it pulls its arms back to wind up, throws them forward in the lunge and hangs spent after it, with a torn hem and a scarf that stream behind. The wisp whips a tail of beads, the howler lifts its lantern as its spiral face spins up, the warden braces, rushes behind and then drops its shield, the brute's lanterns swing and its fists come down, the Beggle beats two pairs of wings and sweeps them back to dive, the Gnasher's jaw works until it curls into a rolling stone, the Thornbloom splits into two jaws of petal, the imp lifts a coal with a spitting fuse and throws it, and the worm gathers, rears and snaps. Morrath has a jaw that drops when he spits shadow, arms that rise for the blow that shakes the ground, cross behind his shield and hang when the bell has rung, a heart that beats faster as he weakens, a lantern on a chain and a hem that drips. A beaten creature flashes white, thins and lifts away. All of them breathe, and a rush leaves two fading copies.

Replacing this with drawn frames would need a sheet per action for each character (about thirty frames for a champion).

## Asset packs and libraries

Three CC0 packs by Kenney (www.kenney.nl) were added on 2026-12-26. The full record is in licenses/Kenney.txt.

| Pack | Used for | In the game as |
|---|---|---|
| Input Prompts 1.5A | Key and controller glyphs in the control hints and help | src/ui/glyphs.ts, built by tools/glyphs.py |
| Interface Sounds 1.0 | Eight menu sounds | public/ui/*.wav, built by tools/sounds.mjs |
| Fantasy UI Borders 1.0 | Gold frame around champion portraits | public/ui/frame.png, built by tools/frame.mjs |

Kenney's UI Pack was reviewed and left out: its bright rounded buttons do not match the game's dark fire-and-water interface. Glyphs keep the pack's shapes. White areas take the colour of the text around them, so a hint shows in its courier's colour, and the coloured Xbox and PlayStation face buttons keep their own colours.

Sound effects during play are not files. src/audio.ts builds them from ZzFX parameter lists, one per cue (jump, hurt, swap, dash, ward, seal, device and the win notes). To change a cue, edit its list; the ZzFX designer at https://killedbyapixel.github.io/ZzFX/ plays a list as you edit it.

The app icons in public/icon-*.png are rendered from the crest in public/crest.svg by tools/icons.mjs.

# The opening scene

The scene that opens a climb (script in src/quest/film.ts, pictures in src/quest/intro.ts) is drawn in code and is meant to look like a film, not like the game: seven pictures with the champions and creatures three to four times their size on the road, backdrops painted for each picture, a slow push in, dark corners, film bars, the words under the picture and a plate that shows what a click will do. The champions are the game's own sprites and the Rens and Morrath come from src/quest/beasts.ts; Morrath on the ridge is that drawing turned to a black shape with two lit eyes.
