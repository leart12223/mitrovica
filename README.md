# Mitrovice Massacre

A top-down zombie brawler set in suburban Mitrovice. One level, three waves, one bodybuilder.

Open `index.html` in a desktop or mobile browser. It's a single self-contained file: no build step and no dependencies (Google Fonts load if you're online, with fallbacks if not). All audio is synthesized at runtime.

## The game
- **Flamur Beqiri Xhojhj ibn Dian** fights through an explorable Balkan neighbourhood: terracotta-roofed houses, unfinished red-brick builds with rebar on the roof, apartment blocks, the Ibar bridge, a park, a town square with a fountain, the Burektore and the "Olympia" gym.
- **Sickle**: a 3-hit light combo (the third hit is a spin finisher), a chargeable heavy slam that breaks armour, a dash-slash out of a dodge roll, and parrying of projectiles.
- **Killstreaks** (kills without getting hit; each hit costs 3):
  - **8**: Tirana Kalashnikov, an automatic rifle.
  - **18**: FMJ Kalash upgrade. Armour-piercing rounds that go through up to 4 enemies, black-and-gold furniture, red tracers and a laser sight. If you're holding the Kalashnikov when you earn it, it upgrades in your hands.
  - **30**: Israeli/Somaliland carpet bomb. Mark a 800 px strip and three jets fly over it, dropping 18 bombs with screen shake.
- **Waves**:
  - **I. The Night Shift**: walkers and runners from two roads.
  - **II. Across the Bridge**: adds spitters and armoured brutes, from four directions including the Ibar bridge.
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
| Pause / mute | P or Esc / M | II |

## Dev flags
Add these to the URL for testing:
- `?start=w2`, `?start=w3`, `?start=boss`, `?start=qte`: jump to a stage.
- `?god`: no damage.
- `?streaks`: start with every killstreak.

All characters are fictional.
