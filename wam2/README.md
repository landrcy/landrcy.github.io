# W.A.M.

A minimalist 1-color + black + white pixel tactical autobattler RPG inspired by *Three Goblets*. Plain HTML/CSS/JS, zero dependencies.

Play: https://landrcy.github.io/wam/

## Controls
- **Click/Tap an enemy** (or `Up/Down`, `W/S`, `1-4`): switch target priority mid-fight.
- **Space / P / Esc**: pause battle and click any enemy to inspect its modifier icons & boss phases.
- **K / U** (or click the **ULT** button): trigger your Class Specialization Ultimate when charged.
- **F** (or `1x / 2x` button): toggle battle speed.
- **Gear screen**: hold **S** or **Shift** + click a bag item to quick-smelt into the escalating Forge Bar.
- **M**: mute sound.
- **L** (or tap the `W.A.M.` header **5 times** on mobile/desktop): open the Dev/Admin panel.

## Build
Concatenate `src/*.js` into `js/game.js`:
```sh
sh src/build.sh
```
Add `?debug` to the URL to unlock all stages, Goblets, and Endless Abyss immediately.
