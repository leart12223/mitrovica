# Mitrovice Massacre

A top-down zombie brawler set in Mitrovica. One level, three waves, one bodybuilder.

Open `index.html` in a desktop or mobile browser. It's a single self-contained file: no build step and no dependencies (Google Fonts load if you're online, with fallbacks if not). All audio is synthesized at runtime.

## The game
- **The map is Mitrovica, north to south, scaled down.** It's laid out from memory of the city, so the arrangement is real but the distances and details aren't survey-accurate:
  - The Miners' Monument on the hill, with the Trepça chimney.
  - North Mitrovica's apartment blocks.
  - The Ibër with three bridges, including Ura e Ibrit.
  - Sheshi with Isa Boletini's statue, rows of Albanian flags, the fountain and the Burektore.
  - The mosque and its minaret.
  - The paved boulevard.
  - Aquapark Mitrovica with its slides.
  - Stadiumi Olimpik Adem Jashari.
  - The Sitnica joining the Ibër in the east.
  
  The HUD names the district you're standing in.
- **Flamur Beqiri Xhojhj ibn Dian speaks Gheg Albanian**, with English subtitles. The voice uses the browser's text-to-speech: an Albanian voice if the device has one, otherwise an Italian voice, which reads Albanian spelling most closely. Press V to toggle voices.
- **Albanian folk music, synthesized live**: çifteli (Karplus–Strong pluck with drone and tremolo), tupan, zurna and def. The waves are valle in 7/8, the boss fight is in 9/8, and the victory is a 2/4 celebration.
- **Sickle**: a 3-hit light combo (the third hit is a spin finisher), a chargeable heavy slam that breaks armour, a dash-slash out of a dodge roll, and parrying of projectiles.
- **Killstreaks** (kills without getting hit; each hit costs 3):
  - **8**: Tirana Kalashnikov, an automatic rifle.
  - **18**: FMJ Kalash upgrade. Armour-piercing rounds that go through up to 4 enemies, black-and-gold furniture, red tracers and a laser sight. If you're holding the Kalashnikov when you earn it, it upgrades in your hands.
  - **30**: Israeli/Somaliland carpet bomb. Mark a 800 px strip and three jets fly over it, dropping 18 bombs with screen shake.
- **Waves**:
  - **I. The Night Shift**: walkers and runners from the southern roads and the west quay.
  - **II. The Riverbanks**: adds spitters and armoured brutes, from both banks of the Ibër.
  - **III. The Horde**: adds exploding bloaters, spawns from six points, and sends horde surges every ~17 s.
- **The Bodybuilder** (boss) wears a Fendi leather jacket, skinny jeans, tattoos and gold-soled trainers. He has three phases:
  - **Bulking**: shoulder charges (he gets stunned if he hits a wall), a leap with a ground-pound shockwave, and dumbbell throws.
  - **Cutting**: adds a protein-shake barrage that leaves slowing puddles, a flex pose where he takes 85% less damage, and summons "gym bros".
  - **Roid Rage**: triple charges, double ground-pounds, and he throws a Zastava at you.
- **Finale**: an interactive QTE with IDF jets. You paint the target with a laser while he struggles, enter the release codes, time three bomb releases, then mash to get clear. Any failure lets him get back up with 22% HP, and you have to knock him down again. A successful run gets a slow-motion mega explosion, a ragdoll launch, a jacket fluttering down from the sky, a rank (S/A/B/C) and the victory screen.

## Controls
| | Desktop | Touch |
|---|---|---|
| Move | WASD / arrows | left-side stick |
| Aim | mouse | auto-aim |
| Slash / fire | left click (or J) | SLASH / FIRE |
| Heavy (hold to charge) | right click (or K) | HEAVY |
| Dodge roll | Space / Shift | ROLL |
| Killstreaks | 1 / 2 / 3 | 1 / 2 / 3 buttons |
| Swap sickle ↔ rifle | Q | SWAP |
| Pause / mute / voices | P or Esc / M / V | II |

## Dev flags
Add these to the URL for testing:
- `?start=w2`, `?start=w3`, `?start=boss`, `?start=qte`: jump to a stage.
- `?god`: no damage.
- `?streaks`: start with every killstreak.

All characters are fictional.
