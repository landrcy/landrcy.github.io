# SPARKGAP — 1912 Marconi Wireless & RDF Rescue Mystery

**Two Week AI Game Jam — Entry VI** · Live at `https://landrcy.github.io/sparkgap-radio/`

Take the midnight wireless watch at **Cape Race (MCE)** and **Sable Island (VCT)** on the Grand Banks of Newfoundland, April 1912. Tune drifting spark-gap carriers across 460–560 kHz, decode live Morse siphon-recorder tapes, find razor-sharp Bellini-Tosi radio nulls, expose false beacons, and triangulate sinking vessels on an Admiralty hydrographic chart.

## Historical & Technical Research
- **1912 Marconi 500 kHz Maritime Distress & CQD/SOS Transition:** In April 1912, Marconi wireless operators alternated between the British Marconi distress call `CQD` and the international `SOS` on 500 kHz using rotary spark-gap transmitters with a distinctive musical, buzzy harmonic carrier.
- **1907 Bellini-Tosi Radiogoniometer & Loop Null Direction Finding:** Loop direction finders exhibit a sharp signal **null** (`|sin(θ - bearing)|`) rather than a sharp peak. Swing the goniometer from both **Cape Race (MCE)** and **Sable Island (VCT)** until the signal drops below 12%, ink each bearing line onto the chart, and cross-fix the vessel's exact coordinates.
- **Procedural Web Audio Wireless Cabin:** Live bandpassed atmospheric QRN static that shifts color as you turn the brass tuning capacitor, rotary spark-gap Morse carrier modulated in real time by your Bellini-Tosi loop angle, brass spark-key interrogation (`QTH?`), mechanical chart-stamp clicks, and brass ship's bell chimes.

## Night Watches
1. **Watch I — CQD on 500 kHz:** First distress call on the Grand Banks.
2. **Watch II — Crossed Wires:** Separate routine merchant chatter from a true boiler explosion.
3. **Watch III — The Ghost Echo:** Cross-check Morse sector claims against true RDF fixes to expose a false wrecker beacon.
4. **Watch IV — Icefield Relay:** Filter automated ice buoys and standby ships beneath storm static.
5. **Watch V — Blackout on the Grand Banks:** Four signals, drifting dynamo carrier, and a smuggler decoy.
6. **Daily Storm Watch:** Seeded `YYYY-MM-DD` procedural North Atlantic mystery.

## Controls
- **Tuning Slider** or `A` / `D` (`←` / `→`) — Sweep brass tuning capacitor (`460–560 kHz`)
- **RDF Bearing Slider** or `W` / `S` (`↑` / `↓`) — Swing Bellini-Tosi loop antenna (`0°–359°`)
- **MCE / VCT buttons** or `Tab` — Switch coastal RDF station
- **INK BEARING** or `Enter` — Ink bearing line onto the Admiralty chart
- **BRASS KEY** or `Space` — Send `QTH?` interrogation spark pulse to boost faint carriers
- **Click Chart** — Place brass Rescue Pin & hit **DISPATCH RESCUE**
