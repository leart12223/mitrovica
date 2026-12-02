# Mitrovice Massacre

A top-down zombie brawler across real places in Kosovo: Mitrovica, Obiliq, Bregu i Diellit, Prishtina, the road to the coast, and Shëngjin.

Open `index.html` in a desktop or mobile browser. There's no build step: the maps, scripts and music sit next to it in `maps/`, `js/` and `music/`.

## Exploring
- **Real shops, restaurants and cafés.** Hundreds of them are on the maps with their real names and positions from OpenStreetMap (Hit Caffe, River Side, Route 66, Pasticeria Parisi, Royal Mall...). Each has a sign on its building and tables outside. Walk to a door and press **E** (or tap **HYR**) to go in; the action pauses while you shop.
- **What each kind of shop sells:**

  | Shop | Stock |
  |---|---|
  | Bakery | burek, pite, bakllava (sugar rush) |
  | Restaurant | qebapa, flija (+max health) |
  | Café | makiato (speed), çaj rusi (healing over time) |
  | Pharmacy | medkit, vitamins |
  | Clothes and shoes | patika (+speed), leather jacket (armour) |
  | Jeweller | gold chain (more Lek) |
  | Phone shop | Diaspora Strike, rifle refill |
  | Market | Kalashnikov, FMJ |
  | Barber | +max health |
  | Petrol station | the pilot's radio (carpet bomb) |
- **Lek (money).** Zombies drop coins. Real banks and ATMs pay out once per wave if you walk up to them. Lek and upgrades carry over between story chapters.
- **Discoveries.** Landmarks and sights (statues, museums, theatres, squares, parks, stations) show as **?** on the minimap. Finding one gives Lek and a quiet one-line note. War memorials are deliberately left out of this.
- **Supply drops.** Every wave, a diaspora parcel parachutes somewhere on the map, shown on the minimap and by an arrow. It holds Lek or a killstreak.

## Buildings
Every building has its own look (`js/buildings.js`). Where OpenStreetMap says what a building is, its levels, colour, roof shape or material, that is used; otherwise the type comes from the footprint and what's around it. Small footprints are family houses with tiled hip or gable roofs, metal roofs, or bare red brick with concrete slabs and rebar sticking out for the next floor. Long slabs are socialist or newer apartment blocks with glassed-in balconies, AC units and dishes. Buildings on main roads get shops on the ground floor. There are also glass and panel offices, corrugated sheds on industrial land, public buildings, unfinished concrete frames, ruins, and hotels in Shëngjin. Colours and details come from each building's own seed, and flat roofs carry water tanks, solar heaters, stair boxes and antennas.

## Waves
Every wave is a countdown. Survive until the clock hits zero and the rest of the wave collapses. Zombies keep coming the whole time, faster and in bigger numbers as the clock runs down, and heavier types show up more often near the end. Each wave lasts longer than the one before:
- **Story:** 45 s, 65 s, 85 s, then 105 s.
- **Wedding Night:** 50 s, then 15 s longer each wave.
- **Endless:** 40 s, then 10 s longer each wave, up to 2:30.

## Modes
- **Historia (story):** four chapters. Each has three or four waves and a boss.
  - **I. Nata e Parë (Mitrovica):** boss is the Bodybuilder. The finisher is the IDF jet QTE.
  - **II. Oxhaqet (Obiliq):** boss is Babarokka, the bogeyman of the Kosova A chimneys. He grabs you into his sack (mash to escape), throws burning coal, steps through shadows and fills the air with black smog.
  - **III. Gushti (Bregu i Diellit):** boss is Tribi, a diaspora dad from London who grew up at Banesat e Bardha. He breaks into buildings and comes out of the one next to you, throws Lidl bags, steals your killstreaks, calls his cousins, then gets in his UK-plated BMW.
  - **IV. Skënderbeu (Prishtina):** the Skanderbeg statue on the square comes alive. First he charges on horseback, then fights with sword combos and the Besa shockwave, then summons ghost Arbër soldiers.
  - **V. Shëngjini (road trip + Shëngjin):** a day at the sea with the family. First you drive the family Golf from Mitrovica to Shëngjin on the real road (below), then fight three waves on the beach and the Lungomare: sunburnt tourists, swimmers walking out of the sea and the corn seller throwing hot corn. Baba, Nana and Motra sit under their umbrella, comment, and Nana throws you a burek when you're hurt. Boss: the Pronari i Shezlongave, who owns every sunbed on the beach. He charges you ten euros (in Lek), throws beach umbrellas, jumps on you with a sunbed and calls his staff.

## The road trip
The road is the real one, from OSRM routing and OpenStreetMap (`maps/route.js`, built by `tools/route2js.py`): N-2 out of Mitrovica, R-102 through Skënderaj and Drenas, the R7 Ibrahim Rugova motorway past Suharekë and Prizren, the Vërmicë–Morinë border, the A1 Rruga e Kombit past Kukës with Lake Fierza and the Drin, the A1 toll booth (5 €), the 5.5 km Thirrë tunnel at Kalimash, then down through Rrëshen, Milot and Lezhë and along the SH32 to Shëngjin. Every curve is where it really is and the towns are at their real kilometres; the 241 km take about four minutes.
- **A / D** steer, **W / S** faster or slower, **Space** horn (touch: the stick and **BORI**).
- Overtake slow cars and trucks, mind oncoming traffic on two-lane roads, cows on Kosovo roads, potholes, and speed cameras (80 on normal roads, 130 / 110 on motorways: Baba warned you). Zombies wander onto the road and in the tunnel.
- You queue and get checked at the border while zombies come out of the queue, and pay the toll. The family talks the whole way.
- If the car breaks down you start again from the last town you passed.
- **Dasma (Wedding Night):** protect the tupan and çifteli band at a Mitrovica wedding for five waves. Every ~30 seconds the uncles start a Valle e Madhe that tramples zombies. If the band dies, the music stops and the wedding is over.
- **Pallati i Rinisë (Endless):** endless waves around Pallati i Rinisë dhe Sporteve in Prishtina, with a boss every fifth wave. Your best wave is saved.

## Very Kosovo things that happen
From wave II on, each wave has a good chance of one of these, a few seconds in:
- **Korriku (July):** the diaspora is home. Cars with German, Swiss, Swedish, Austrian and other plates pour down the real roads around you for about 40 seconds, honking. They flatten zombies, shove you out of the way, the uncles lean out to tell you you've got fat or ask when you're getting married, and now and then one throws you a Peja.
- **KEDS e ka qi instalimin e rrymës:** the transformer next to you blows and the whole city goes dark for 30 seconds. Street lamps go out, only a few shops with generators stay lit, your light shrinks and zombies move faster. A KEDS van drives around flattening zombies, and if it reaches you it bills you 20% of your Lek. Then the power flickers back, until tomorrow.

**Birra Peja:** sold in restaurants, cafés, markets, petrol stations and corner shops (12 Lek), thrown by the diaspora, and rarely dropped by zombies. +40 health, then 15 seconds tipsy: your aim drifts, you walk a little sideways, the camera sways, Flamur sings tallava and nearby zombies sway with him.

## Killstreaks (kills without getting hit)
1. **8: Tirana Kalashnikov**
2. **15: FMJ upgrade**
3. **22: Diaspora Strike.** A convoy of German, Swiss, British, Austrian and Swedish-plated cars drives down the nearest real road and runs everything over.
4. **30: Israeli/Somaliland carpet bomb.** Automatic: the jets hit the biggest crowd (or the boss).
5. **40: Legjenda.** Adem Jashari stands with Flamur for 20 seconds and covers him with his rifle.

## Enemies
Walkers, runners, riot brutes, spitters, bloaters, zombie taxis, influencers (they buff everything they film), municipal road workers (their cones slow you down), waiters throwing hot macchiato, shepherds and their flock, Tribi's cousins, coal-dust walkers from Kosova A, and Skanderbeg's ghost soldiers.

## Real maps
`tools/osm2map.py` converts OpenStreetMap extracts into `maps/*.js`: every building, road, bridge, river, park and landuse area at 4.5 px per metre, with roads drawn 35% wider than life so they read at game scale.
- **Landmarks:** Ura e Ibrit, Isa Boletini, the Bajram Pasha / Isa Beg mosque, the Miners' Monument, Aqua Park Mitrovica, Stadiumi Olimpik Adem Jashari, the Kosova A chimneys and cooling towers, Banesat e Bardha, Pallati i Rinisë, NEWBORN, Heroinat and the Skanderbeg statue.
- **Rivers:** they're real water, so the Ibër can only be crossed on its bridges.

To regenerate a map, download an extract from the OSM API (`https://api.openstreetmap.org/api/0.6/map?bbox=…`) and run `python3 tools/osm2map.py <folder with the .osm files>`.

## Voices and music
- **Voices:** Flamur speaks Gheg Albanian, with English subtitles, using the browser's text-to-speech (V toggles voices).
- **Music:** original arrangements in the style of traditional valle (Rugova, Tropoja, Kosovar wedding), synthesized by `tools/valle.py`. See `CREDITS.md`.

## Using your own music
Each file in `music/` plays at one point in the game. Replace a file with your own MP3 (keep the file name) and the game plays yours instead:
- `menu.mp3` and `story.mp3`: menu and story scenes
- `wave1.mp3`, `wave2.mp3` and `horde.mp3`: waves 1, 2 and the last wave
- `boss.mp3` and `finalboss.mp3`: bosses and Skanderbeg
- `wedding.mp3`: Wedding Night
- `endless.mp3`: Endless
- `victory.mp3`: victory screens

## Controls
| | Desktop | Touch |
|---|---|---|
| Move | WASD / arrows | left-side stick |
| Aim | mouse | auto-aim |
| Slash / fire | left click (or J) | SLASH / FIRE |
| Heavy (hold to charge) | right click (or K) | HEAVY |
| Dodge roll | Space / Shift | ROLL |
| Killstreaks | 1–5 | 1–5 buttons |
| Swap sickle ↔ rifle | Q | SWAP |
| Pause / mute / voices | P or Esc / M / V | II |
| Music volume / music on-off | − and + / N | |

## Interface
Quiet, ornamental HUD inspired by Hollow Knight, with Albanian details: health is a row of white plis caps (10 HP each), the killstreak vessel holds the double-headed eagle and fills red as your streak climbs, killstreaks are kilim diamonds, and every rule line has a red-and-bone diamond at its centre.

## Dev mode
Press **`** (backquote) or open with `?dev`. A panel lists every action; click it, or hold **Shift** and press the key.

**On a phone:** on the main menu, tap the red eagle above the title five times quickly. A green **DEV** button then appears at the top of the screen in game; tap it to open or close the panel and tap any row. "At cursor" actions happen just ahead of Flamur. The setting is remembered; turn it off from the bottom row of the panel, or tap the eagle five times again.

- **N** skip wave, **B** go to boss, **O** boss to 1 HP, **C** finish chapter, **K** kill every zombie
- **Y** spawn the selected enemy type at the cursor, **U** cycle the type
- **G** god mode, **H** full health, **L** +500 Lek, **J** every killstreak, **T** teleport to cursor, **R** reveal all discoveries, **X** unlock every chapter
- **Shift+1–4** jump to a chapter, **Shift+5** Wedding Night, **Shift+6** Endless; the panel's jump row also has chapter **V**
- On the road trip: **N** skip to Shëngjin, and a row to jump 30 km ahead
- **P** drink a Peja, **V** start Korriku, **E** KEDS power cut
- **[** and **]** halve or double game speed, **I** stats overlay (fps, zombies, particles, tiles), **F** collision and pathing view

## Dev flags
- `?mode=story&ch=0..3`, `?mode=wedding`, `?mode=endless`: jump straight in.
- `?start=w2` / `boss` / `qte`: start at a stage in story mode.
- `?all`: unlock every chapter.
- `?god`: no damage.
- `?streaks`: start with every killstreak.
- `?map=obiliq`: change the title-screen map.
- `?mode=story&ch=4&km=140`: start the road trip at a given kilometre.

All characters are fictional, apart from the historical and national figures: Isa Boletini (statue), Skanderbeg and Adem Jashari, who appears as an ally, with respect. Map data © OpenStreetMap contributors (ODbL).
