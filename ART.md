# Original menu artwork

public/moon.png was generated with the built-in image generator.

Use case: stylized-concept. Make a lush original pixel-art video game title screen painting in wide landscape 16:9, full bleed, no text. Epic atmospheric side-view of a teal moonlit overgrown temple observatory in a flooded mountain valley. The left 47% is deliberately very dark midnight indigo empty in the shadow of an enormous foreground arch, with only subtle dangling vines and firefly specks for overlay of future UI. Strong detailed focal point on the right at x=73%, two charming small original magical masked ceramic couriers, seen from behind in three-quarter back view on a moss covered ruined platform looking out at the vast valley. One wears a burnt orange hood with little glowing pointed fiery ears and fluttering red scarf, one a turquoise blue hood with glowing droplet crest and blue scarf. Tiny chunky bodies, beautifully rim lit. Beyond them huge pale golden luminous crescent moon behind a ruined stepped temple tower with huge thin ornate golden concentric astronomical rings in the sky and falling waterfalls, turquoise luminous water reflections below. Tiny golden lanterns and warm embers among tropical vines. Painterly 32-bit pixel art indie platform game style, highly crafted clusters of sharp pixels, rich dramatic contrast with deep navy blue shadows. No typography, no letters or symbols or UI or border.

public/temple.png was created with the built-in image generator.

Use case: stylized-concept. A beautiful original hand-crafted pixel-art platformer BACKGROUND only, full bleed 16:9 wide. Interior of a vast ancient overgrown indigo stone cistern at midnight in a fantasy observatory. The viewer looks straight through an arcade of three gracefully pointed massive ruined stone arches covered in vines to a distant pale cyan glowing valley of waterfalls, a golden astrolabe in the central arch and temple silhouettes under a starry deep blue sky and crescent moon. Tiny warm golden lanterns hang from long chains, framing the edges, distant beams of misty light, tiny twinkling fireflies, reflective flooded floor very low at bottom. Very moody dark softly detailed navy blue and muted turquoise, restrained contrasts, designed for sprites to be overlaid. Layered depth, artisan 32-bit pixel art retro game with distinct chunky crisp pixel clusters. No ground platforms, no characters, absolutely no text, no interface elements, no borders.

public/realms.png was created with the built-in image generator.

Use case: stylized-concept. For an original indie fantasy pixel-art platformer, make a square-ish 8:9 two-background game art atlas. TWO finished different 16:9 landscape paintings stacked vertically, sharing exactly half the height each. Clean hard cut at middle horizontal line 50%, both full bleed to the edges with NO gutter or divider, no text. High quality 32-bit hand pixelled JRPG environment art, distinct chunky crisp pixel clusters. Moody atmospheric depth. Backgrounds only, no foreground platforms, HUD, characters, lettering or border. TOP HALF only: side-on view into the deep vast brass clockwork foundry inside ancient stone temple, distant silhouettes of huge gears with warm copper orange backlight, dark rust and navy archways and hanging chains and glowing molten metal streams far below, glowing airborne cinders, dark and magical. BOTTOM HALF only: side-on view above the purple cloud sea at night, luminous large pale lilac crescent moon over a floating group of impossible jagged dark mountain islands, spectacular ancient observatory towers and waterfalls suspended in a violet starry sky, with a few dark celestial brass astrolabe arcs framing outer edges and floating little lanterns. Both scenes are subdued dark stage backdrops for vivid sprites to be overlaid.

The three original instrumental tracks in public were made with Sound. Lantern Waltz is cistern.mp3, The Brass Engine is forge.mp3 and Rooftop Rally is race.mp3.

public/couriers.png was created with the built-in image generator.

Use case: stylized concept, game UI asset atlas. A polished 3 columns by 2 rows contact sheet filling a landscape 3:2 image. Exactly six equally sized SQUARE portraits in a perfect grid. Each head centered in its own cell and fully visible. Cells touch edge to edge with no gaps, no border at all. NO TEXT NO LETTERS NO UI. Gorgeous hand-crafted detailed pixel art expressive chibi fantasy temple spirit courier portraits for a high-end indie pixel platformer RPG. Bold chunky dark pixel outline, luminous creamy ceramic masks with big animated eyes, little cloaks and dramatically different personalities and expressions, colored rim light. Head and shoulders close-ups only, dark navy magical environments with scattered bright particles behind them, consistent coherent art direction. Top row three different FIRE CHARACTERS: top left playful winking orange fox-eared hood with a red scarf and a huge happy grin, top center fierce dark crimson armored knight, pale angry mask with little gold horns, bright gold eyes and furrowed eyebrows, top right smug sunny yellow and orange small wizard with huge purple brim hat, one big gold star and curved smiling eyes. Bottom row three different WATER CHARACTERS: bottom left cute teal rounded droplet hoodie with surprised shy round eyes and tiny 'o' mouth, bottom center mischievous dark cobalt nautical explorer with fins and one round golden monocle and a crooked grin, bottom right serene young frosty mint ice oracle wearing a spiky ice crystal crown, crescent eyes, two little dark blue markings on cheeks. These are original nonhuman ceramic little spirits. Warm and cool color schemes. Faces read clearly at thumbnail size. Keep each portrait central in its exact square.

public/eclipse.png was created with the built-in image generator.

Use case: stylized concept. A beautiful original 16:9 pixel art retro game arena BACKGROUND only, designed for an arcade laser duel in an ancient temple. No UI, no floor or side-scrolling platforms, no characters. Highly polished 32-bit pixel art scene of a futuristic floating temple stadium above a night ocean on a tropical planet at twilight. Camera looking straight ahead out of the stadium. Rich inky indigo negative space in center, distant jagged mountains and a huge magical eclipsed sun rimmed by coral-gold light, floating fragments of ancient temples and slender spires. Symmetrical outer edges, silhouettes of bold dark pillars and banners with stylized geometric patterns of light, warm orange and magenta neon left and electric cyan right. Tiny diamond particles, intense reflections on shallow water at bottom. Rich restrained palette and sharp handcrafted clusters of pixels. Deep atmospheric perspective, dark enough for glowing sprites. No text, no borders.

# Champions and Chronicle panels

The six in-game champions, the Chronicle panels and the profile showcases are drawn in code. No image was generated for them. src/heroes.ts draws the sprites, src/comic.ts composes panels from those sprites, the backdrops above and small props drawn in the same file. public/couriers.png is still used for the round portraits.

Rules the sprites follow, so new art can match them.

- Silhouette says who, colour says which element. Each champion keeps their shape after a swap and takes the base, shadow and light colours of the element they carry. Scarf, hat, metal and face colours never change.
- Side view, about 40 by 70 pixels at game size on the 1280 by 720 stage, feet on the origin, facing right and mirrored for left.
- One dark outline (#0a0f24, 2 pixels) around the whole figure and none inside it. Cream ceramic face, chunky flat clusters, three tones for each cloth.
- Every champion has one aura that reads at game size: sparks, cinders, orbiting suns, bubbles, a tide ribbon, falling snow.

# Optional painted profile art

A profile card can show a painted picture in place of the code-drawn champion. Save it under public/art and add its path to `painted` in src/lore.ts, for example `cinder:'/art/cinder.png'`. Generate Cinder first, judge it beside the others on the cards, then use that image as the reference for the other five so the set does not drift. Record each finished file here with its tool and prompt.

Shared blocks for every prompt.

ROLE/PURPOSE: profile card illustration for a champion of an original indie pixel-art platformer.
VIEW: full body, three-quarter front view, standing on a small ruined stone pedestal, centred, whole figure inside the frame with clear space above the head.
ART DIRECTION: hand-pixelled 32-bit look with crisp chunky pixel clusters, bold dark navy outline, luminous cream ceramic mask face, small chibi nonhuman temple spirit with a large head, rich cloth in three tones, gold trim, coloured rim light, dark navy night setting with soft glow behind the figure.
GAME-SCALE READ: the silhouette alone must identify the champion when the image is shrunk to 96 pixels tall.
TECHNICAL OUTPUT: portrait 4:5, 1200 by 1500, full bleed painted background, one figure.
LOCKS: same proportions, outline weight, face style and lighting as the approved Cinder image.
EXCLUDE: text, letters, logos, borders, user interface, extra characters, cropped limbs, signatures.

SUBJECT for each champion.

- Cinder, the Ember Fox: playful winking spirit in an orange fox-eared hood stitched with pale ember swirls, ear tips and bushy tail tip alight with small flames, very long red courier scarf streaming behind, gold tassels and a gold bell at the collar, a small brass lantern at the hip, sparks drifting up. Warm orange rim light, brass foundry behind.
- Vulcan, the Forge Knight: stern spirit in crimson layered forge armour edged in gold, a horned helm with a gold crest and a plume of living flame, pale mask with red war paint and glowing gold eyes, a core of molten brass on the chest, dark tattered cape, a heavy smith's hammer slung across the back, cinders rising from the shoulders. Furnace glow behind.
- Sol, the Sun Mage: smug smiling spirit in sun-gold robes hemmed with thin orbit lines, an enormous violet wide-brimmed hat with a bent tip, a gold band and one large gold star, a wooden staff topped with a caged sunbeam, three small suns orbiting the figure. Observatory and crescent moon behind.
- Ripple, the Tidal Sprite: shy wide-eyed spirit in a teal raindrop hood that curls at the tip, painted with pale tide swirls, an oversized cloak with sleeves that hide the hands and a foam-white scalloped hem, a pearl clasp at the collar, bubbles rising and ripples spreading from the feet. Lily pools behind.
- Marina, the Reef Corsair: grinning spirit in a storm-blue captain's coat with gold buttons and split swallow tails, a navy tricorn with gold trim pinned with a ship's wheel and a shell charm, pale blue reef fins for ears, a gold monocle on a chain, a leather cross-belt with an anchor buckle, a ribbon of living water coiling around the boots. Twilight sea behind.
- Glacier, the Frost Queen: serene spirit with closed smiling eyes in a tall crown of clear ice spires with a blue gem at the brow, a long veil of pale mint hair, a white gown with a mint frost hem cut in crystal points, a snowflake brooch, slow snow falling upward around her. High ice stair and violet sky behind.

