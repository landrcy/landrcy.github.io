# SWITCHYARD — 1954 Swiss Alpine Pixel-Art Railway Dispatch

**Two Week AI Game Jam — Entry VIII** · Live at `https://landrcy.github.io/switchyard/`

Command a 1954 Swiss Alpine mechanical interlocking signal box in crisp `320×196` 16-bit pixel art. Throw track switches, hold red semaphores, and route Bernina Express passenger trains, Alpine mail cars, and heavy timber freights across 6 escalating mountain passes without collisions or misroutes.

## Research & Design Notes
- **Mechanical Railway Signal Box Interlocking:** Models authentic point locking (switches cannot be thrown while a train occupies the points), trackside red/green block semaphores, facing vs. trailing switch routing, and single-track passing sidings.
- **1950s Swiss RhB Bernina Express Pixel Art:** Rendered onto a crisp `320×196` offscreen pixel buffer (`image-rendering: pixelated`) featuring snow-capped Alpine peaks, turquoise glacier gorges, arched granite viaducts, mountain tunnels, spruce forests, color-coded chalet stations (`A Chur`, `B St. Moritz`, `C Davos`, `D Tirano`), articulated 3-car pixel trains, and winter snowfall.
- **Six Alpine Passes:** Filisur Siding, Albula Y-Junction, Landwasser Pass, Gotthard Twin Tunnels (X-Crossover), Grand Alpine Terminus, and Endless Winter Rush — with 3-Star mastery saved to `localStorage`.
- **Procedural Web Audio Signal Box:** Iron switch-lever *ka-clank*, locked-point rattle, 3-chime Swiss steam locomotive whistles, brass depot arrival bells, and warning horns.

## Controls
- **Click Switch / `1`–`6`** — Throw interlocking track points (`A` / `B`)
- **Click Semaphore / `Q` `W` `E` `R`** — Toggle trackside signal (`CLR` / `STOP`)
- **Click Any Train** — Toggle immediate emergency brake hold
- **`F`** — Toggle `1× / 2×` speed · **`Space`** — Pause/Resume · **`M`** — Mute/Unmute
