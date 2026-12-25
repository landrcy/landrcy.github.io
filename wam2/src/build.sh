#!/bin/sh
cd "$(dirname "$0")" && cat 1_core.js 2_art.js 3_data.js 4_battle.js 5_ui.js 6_admin.js 7_main.js > ../js/game.js && node --check ../js/game.js && echo built
