# ميثاق الرماد · Arabic in The Turning Tide

Choose **العربية** on the home screen, or use **Settings → Language** during a game. Choose **English** to return. English remains the default on a fresh installation. Each browser remembers its own preference in `tide-language`. The game can still switch for the current session when storage is unavailable.

## Editorial direction

The Arabic title comes from the truce in the prologue. Fire alone leaves ash, water alone leaves ice, and each courier agrees to carry the other’s power. The title gives the agreement a name in the Arabic telling. The English story, character relationships, stage order and ending stay intact.

The naming shortlist included ميثاق الرماد، عهد العنصرين، صدى الممالك، شعلة وموج، حكايا المدّ، نور الوادي، عهد المدّ، رسل النور، آخر منارة، بعد البخار، بين نار وماء، نداء القرن الأجوف، نبع وجمرة، حرّاس الشعلة، درب الرسل. The selected title was the owner’s preference. It is a creative working title. No trademark clearance was performed.

Use everyday Modern Standard Arabic. Write actions as short verbs, use the same noun on an item and its purchase screen, and let the characters each have a voice. Retain humour, uncertainty and pauses. Give the player enough time to read a sentence. Keep numerals consistent with the level codes and controller legends. Add vowel marks when they help distinguish a name or verb.

| Original | Arabic | Voice or usage |
| --- | --- | --- |
| Cinder | جذوة | A lively fox who takes a detour for fun |
| Vulcan | صوّان | A forge knight who speaks in short, firm phrases |
| Sol | سراج | A proud astronomer with a dry sense of humour |
| Ripple | غيث | A hesitant, brave water spirit |
| Marina | مرجانة | A captain with a sailor’s wit |
| Glacier | لُجين | A calm princess who sees possible futures |
| Pim | بيم | A travelling merchant who jokes about his prices |
| Old Tobin | العمّ توبين | The valley’s bell ringer |
| Morrath | موراث | The seventh champion |
| Ember Court / Tide Choir | بلاط الجمر / جوقة المدّ | The two peoples of the valley |
| Mount Hollowhorn / Rens | جبل القرن الأجوف / الرِّين | The mountain and its inhabitants in Story |
| Adventure / Race / Story / Arena | المغامرة / السباق / القصة / الحلبة | Main tabs |
| Chronicle / Settings | سجلّ الوادي / الإعدادات | Home and overlay navigation |

Two examples show the change in voice. Cinder says «لم أتأخر. سلكت الطريق الأمتع فحسب!» and Pim says «النقود لي، والنصال لكم. اتفقنا؟». The story gives context before longer speeches. Combat prompts use short instructions such as «اركض! المدّ خلفك».

## Where to work

- `src/i18n/{ui,chronicle,quest,levels,arena}.ts` contain the paired text. English strings are the source keys. Use `t(key)` for typed lookups, and `translate(source)` at existing English presentation boundaries. Add a complete entry for a sentence with punctuation. Keep the source and translation in the same change.
- `src/i18n/index.ts` handles fixed phrases, formatted counters and plurals. Exact entries take priority. Legacy composite labels use the longest known phrase at word boundaries. A missing phrase can surface in English. Add a direct entry or explicit formatter and a regression case whenever wording changes. The display cache is bounded. Equations keep their original Latin variables, signs and spacing.
- `src/i18n/dom.ts` updates document language, direction, title, install manifest, controls and accessible labels. It stores source strings on nodes in a weak map. While Arabic is active it observes newly rendered text, the title, alt text, placeholder and accessible name. Switching back restores the actual nodes so handlers and the running game survive. Use explicit option values and compare model values in logic. Keep user content in `nameTag` or a `translate="no"` element. Codes and physical keycaps stay isolated.
- `src/i18n/canvas.ts` provides matched text measurement, fill and stroke operations. Translate whole sentences before wrapping, keep grapheme clusters intact in the Chronicle and always restore direction and font. Only UI reading order changes. Movement, aiming, world coordinates, portraits, touch zones and progression retain their original meaning.
- `src/i18n/arabic.css` contains RTL rules and the text-based Arabic wordmark. The game packages **Aref Ruqaa** for the title, **Alexandria** for controls and combat text, and **Noto Naskh Arabic** for reading. WOFF2 files come from Fontsource packages. Their licenses are in `licenses/`. The service worker caches them and the catalog for offline use. The Arabic manifest is `public/ar.webmanifest`.
- Names entered by players retain their spelling and are isolated from interface translations. The existing game uses the six preset names as defaults. An exact preset name is treated as that hero. A code such as P1, a key such as Tab, a room ID and a timer must stay usable across clients. The protocol, physics and save keys have no language dependency.
- To add a third language, introduce another catalog implementing the same message type, a formatter and plural rules for its locale, its own direction and typography, then extend the selector and language persistence. Test one client per language in the same room.

## Verification

Build with `npm run build` and run `npm test`. The localization tests traverse the actual game data, including all six biographies and bonds, every Chronicle panel and line of dialogue, eight Story stages, items, hints, 16 Adventure chambers, seven races, four classic arenas, fifteen survival arenas and the combat catalog. Equations are tested for exact preservation. The tests also cover code isolation, Arabic combining marks and English switching.

With the built server running locally, set `TEST_URL` to its origin and optionally set `SHOTS` to a local review directory. Chrome and the repo’s Playwright dependency are required.

| Command | Purpose |
| --- | --- |
| `node tests/arabic.mjs` | Inspect Arabic UI, check Latin text against key and name exceptions, check overflow, shop, camp, ending, fullscreen and switching in a live bilingual Arena match |
| `node tests/languages.mjs` | Check mixed-language Adventure and Story, a marked Arabic name, movement across clients, offline reload, and 125% and 150% equivalent CSS viewports |
| `node --experimental-strip-types tests/battle-perf.mjs` | Compare the same isolated rendering workload with and without `TEST_LANGUAGE=ar` |
| `node tests/arena-solo.mjs` | Click through the Arena lobby, settings and a solo fight in both languages, and fail on Latin text in the Arabic one |
| `node tests/arena-screens.mjs` | The Arena lobby and a fight on ten kinds of screen in both languages. `PART=1/5` runs a fifth |
| `LANG_UI=ar node tests/arena-studio.mjs` | Pictures of every ability, weapon, hazard and announcement in Arabic |
| `node tests/arena-review.mjs` | Run the five-player client, reconnection and visual review of the first six maps with `TEST_LANGUAGE=ar`. This script starts its own server on 4377. |

The Arabic browser checks cover 1280×720, 1366×768, 1600×900, 1920×1080, 1024×768, 2560×1080, 390×844, 320×640 and 844×390. They use browser viewports and device scale emulation. The camp and ending checks advance the test state to exercise those screens directly. Screenshots and measurements are local. A physical phone, Safari, a public network test and independent Arabic copy review remain useful follow-ups.

### Local performance sample

Chrome 159, Core i5-4570, 1280×720. The stress scene contains five players, 96 shots, 40 effects, two monsters, moving lifts, four drops and a piston event. These figures are from 300 measured frames after warm-up on one computer. They measure drawing and frame delivery. Public ping depends on the route to the host.

| Metric | Original main | Arabic |
| --- | ---: | ---: |
| Average frames per second | 100.0 | 100.0 |
| Median / p95 / p99 frame time in ms | 10 / 10.1 / 10.2 | 10 / 10.1 / 10.2 |
| Longest frame in ms | 10.2 | 10.2 |
| Frames above 25 ms | 0 | 0 |
| Median / p95 drawing submission in ms | 2.2 / 2.5 | 2.5 / 3.3 |
| p99 / maximum drawing submission in ms | 3.0 / 3.3 | 3.7 / 4.1 |

A separate five-participant local Arena match sampled two sets of 400 frames at 1280×840. The Arabic run measured a 10 ms median, 10.1 ms p95 and no frames over 25 ms in either sample. The original run measured 10 ms median and 10.2 ms p95 with one late outlier over 25 ms. This is too little evidence to infer a speedup. The three Arabic font subsets total 165,728 bytes. The separate catalog is approximately 91 KB before transport compression. The game still works offline for local modes after initial installation.

## Reference notes

- [Ubisoft on the Arabic edition of Mirage](https://news.ubisoft.com/en-us/article/5iPUc1xBjryc0wwuKFcZIB) informed the decision to carry character voices through the whole story. [PlayStation’s Arabic Horizon pages](https://www.playstation.com/ar-ae/horizon/) were useful for short descriptive fantasy prose.
- [League of Legends in Arabic](https://www.leagueoflegends.com/ar-ae/how-to-play/) and [VALORANT’s Arabic explanation of a competitive format](https://playvalorant.com/ar-ae/news/game-updates/introducing-skirmish-ascension/) were references for short rules and action labels. All character dialogue and game text here were written for this project.
- For layout and mixed text, see [W3C Arabic layout requirements](https://www.w3.org/TR/alreq/), [Unicode bidirectional algorithm](https://unicode.org/reports/tr9/), [Canvas direction](https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/direction), [Intl.Segmenter](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Segmenter) and [Intl.PluralRules](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/PluralRules).
