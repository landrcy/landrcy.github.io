# THERMAL — 1934 Alpine Sailplane Soaring

**Two Week AI Game Jam — Entry X** · Live at `https://landrcy.github.io/thermal/`

Pilot a zero-engine 1930s Wasserkuppe wood-and-linen sailplane across endless sunlit Alpine ridges and cumulus cloud streets. Exchange altitude for airspeed, listen to your authentic audio variometer climb inside warm thermal cores, skim windward mountain slopes for anabatic ridge lift, and thread golden Cloud Gates across shifting Morning, Noon, Alpenglow, and Twilight skies.

## Aerodynamic & Aesthetic Research
- **Zero-Engine Sailplane Energy Physics (`src/sim.js`):** Models authentic pitch-to-airspeed energy exchange (`E = mgh + ½mv²`), realistic glide polar sink, stall buffeting below 47 km/h, and thermal flaps (`Space`) that slow forward speed while boosting climb capture by 45% inside narrow thermal cores.
- **Cumulus Cloud Streets & Anabatic Ridge Lift (`src/world.js`):** Seeded (`Daily Wind YYYY-MM-DD` & `Free Soar`) procedural mountain valleys with shimmering thermal columns telegraphed by sculpted cumulus caps and spiraling Alpine swifts, plus real upslope anabatic ridge lift when hugging sunlit windward mountain slopes.
- **Authentic Sailplane Audio Variometer (`src/audio.js`):** Quiet during smooth gliding, emitting a musical chopped tone that climbs in pitch and cadence when rising in lift, layered over dynamic airspeed wind rush and F-major pentatonic ring wind-chimes.
- **1934 Vintage Alpine Aviation Travel Poster (`src/renderer.js`):** Gouache cerulean-to-alpenglow sky transitions, 3-layer parallax mountains, crimson-and-linen *Rhönadler* gull-wing sailplane with wingtip vapor ribbons, and a live analog brass variometer dial.

## Controls
- **`W` / `↑`** (or `PITCH UP`) — Pull nose up to zoom-climb
- **`S` / `↓`** (or `DIVE`) — Dive nose down to build airspeed
- **`SPACE`** (or `THERMAL FLAPS`) — Hold flaps inside a thermal to slow down and soak maximum height
- **`R`** — Relaunch · **`M`** — Toggle audio
