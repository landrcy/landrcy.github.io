/* ==========================================================================
   offline/pack-rhythm.js — 5 Handcrafted Rhythm, Timing & Reflex Games
   6. Rhythm Tiles Pro    7. Skyline Stack        8. Slice Storm
   9. Orbital Pulse      10. Prism Ascent
   ========================================================================== */

(() => {
  const reg = (id, meta) => window.ArcEngine.register(id, meta);

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function lerpColor(hexA, hexB, t) {
    const a = parseInt(hexA.slice(1), 16);
    const b = parseInt(hexB.slice(1), 16);
    const r = Math.round(lerp((a >> 16) & 255, (b >> 16) & 255, t));
    const g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, t));
    const bl = Math.round(lerp(a & 255, b & 255, t));
    return `rgb(${r},${g},${bl})`;
  }
  function distToSegment(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1, dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 0.0001) return Math.hypot(px - x1, py - y1);
    const t = clamp(((px - x1) * dx + (py - y1) * dy) / lenSq, 0, 1);
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  /* ========================================================================
     6. RHYTHM TILES PRO — Web Audio Clock-Synced 4-Lane Rhythm Studio
     ======================================================================== */
  reg('offline-rhythm-tiles', {
    title: 'Rhythm Tiles Pro',
    sub: '5 multi-track songs · holds & fever',
    group: 'rhythm',
    accent: '#38bdf8',
    surface: 'dark',
    mount(api) {
      const cv = api.createCanvas();
      const { canvas, ctx } = cv;
      const juice = api.juice;

      const save = api.loadSave({ bests: {}, ranks: {} });

      // 5 original multi-track songs with 16-step bar patterns (bass, chords, lead, drums)
      const SONGS = [
        {
          id: 'midnight-rhodes',
          name: 'Midnight Rhodes',
          bpm: 96,
          bars: 16,
          leadPatch: 'rhodes',
          chordPatch: 'rhodes',
          accent: '#38bdf8',
          accent2: '#f59e0b',
          laneCols: ['#38bdf8', '#818cf8', '#f59e0b', '#34d399'],
          bgTop: '#070b18',
          bgBot: '#13162b',
          // 4-bar jazz ii-V-I-vi cycle repeated with variations
          chords: [
            [50, 57, 60, 64], // Dm9
            [55, 59, 62, 65], // G7
            [48, 55, 59, 64], // Cmaj7
            [57, 60, 64, 67], // Am7
          ],
          bass: [
            [38, 0, 0, 0, 0, 0, 45, 0, 38, 0, 0, 0, 43, 0, 41, 0],
            [43, 0, 0, 0, 0, 0, 47, 0, 43, 0, 0, 0, 41, 0, 40, 0],
            [36, 0, 0, 0, 0, 0, 43, 0, 36, 0, 0, 0, 40, 0, 43, 0],
            [45, 0, 0, 0, 0, 0, 48, 0, 45, 0, 0, 0, 43, 0, 40, 0],
          ],
          melodyA: [
            [69, 0, 0, 72, 0, 0, 76, 0, 74, 0, 72, 0, 69, 0, 0, 0],
            [71, 0, 0, 74, 0, 0, 79, 0, 77, 0, 74, 0, 71, 0, 67, 0],
            [72, 0, 67, 0, 76, 0, 0, 79, 76, 0, 72, 0, 74, 0, 0, 0],
            [76, 0, 72, 0, 69, 0, 72, 0, 74, 0, 72, 0, 69, 0, 67, 0],
          ],
          melodyB: [
            [76, 0, 74, 0, 72, 0, 69, 72, 76, 0, 79, 0, 76, 0, 74, 0],
            [79, 0, 77, 0, 74, 0, 71, 74, 77, 0, 74, 0, 71, 0, 69, 0],
            [79, 0, 76, 0, 72, 0, 74, 76, 79, 0, 84, 0, 79, 0, 76, 0],
            [81, 0, 79, 0, 76, 0, 72, 74, 76, 0, 72, 0, 69, 0, 0, 0],
          ],
          drums: {
            kick:  [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0],
            snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
            hat:   [1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 0],
          },
        },
        {
          id: 'neon-skyline',
          name: 'Neon Skyline',
          bpm: 118,
          bars: 20,
          leadPatch: 'synth',
          chordPatch: 'synth',
          accent: '#f472b6',
          accent2: '#22d3ee',
          laneCols: ['#22d3ee', '#f472b6', '#c084fc', '#38bdf8'],
          bgTop: '#0b0618',
          bgBot: '#1f0b2e',
          chords: [
            [45, 52, 57, 60], // Am
            [41, 48, 53, 57], // F
            [48, 55, 60, 64], // C
            [43, 50, 55, 59], // G
          ],
          bass: [
            [33, 33, 45, 33, 33, 33, 45, 33, 33, 33, 45, 33, 33, 45, 43, 40],
            [29, 29, 41, 29, 29, 29, 41, 29, 29, 29, 41, 29, 29, 41, 40, 36],
            [36, 36, 48, 36, 36, 36, 48, 36, 36, 36, 48, 36, 36, 48, 47, 43],
            [31, 31, 43, 31, 31, 31, 43, 31, 31, 31, 43, 31, 31, 43, 41, 38],
          ],
          melodyA: [
            [69, 0, 72, 0, 76, 0, 72, 0, 79, 0, 76, 0, 72, 0, 74, 0],
            [72, 0, 69, 0, 65, 0, 69, 0, 72, 0, 76, 0, 72, 0, 0, 0],
            [76, 0, 72, 0, 67, 0, 72, 0, 76, 0, 79, 0, 84, 0, 79, 0],
            [74, 0, 71, 0, 67, 0, 71, 0, 74, 0, 79, 0, 76, 0, 74, 0],
          ],
          melodyB: [
            [81, 0, 79, 76, 79, 0, 76, 72, 76, 0, 72, 69, 72, 0, 76, 0],
            [77, 0, 76, 72, 77, 0, 76, 72, 81, 0, 79, 77, 76, 0, 72, 0],
            [84, 0, 79, 76, 84, 0, 79, 76, 86, 0, 84, 79, 76, 0, 72, 0],
            [79, 0, 74, 71, 79, 0, 74, 71, 83, 0, 79, 74, 76, 0, 74, 0],
          ],
          drums: {
            kick:  [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
            snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
            hat:   [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1],
          },
        },
        {
          id: 'sakura-chimes',
          name: 'Sakura Chimes',
          bpm: 108,
          bars: 18,
          leadPatch: 'marimba',
          chordPatch: 'celesta',
          accent: '#fb7185',
          accent2: '#fde047',
          laneCols: ['#fb7185', '#f9a8d4', '#fde047', '#38bdf8'],
          bgTop: '#160912',
          bgBot: '#291122',
          // Pentatonic / Hirajoshi-inspired luminous chords (D major pentatonic)
          chords: [
            [50, 57, 62, 66],
            [47, 54, 59, 62],
            [43, 50, 55, 59],
            [45, 52, 57, 61],
          ],
          bass: [
            [38, 0, 0, 38, 0, 0, 45, 0, 38, 0, 0, 0, 45, 0, 42, 0],
            [35, 0, 0, 35, 0, 0, 42, 0, 35, 0, 0, 0, 42, 0, 38, 0],
            [31, 0, 0, 31, 0, 0, 38, 0, 31, 0, 0, 0, 38, 0, 35, 0],
            [33, 0, 0, 33, 0, 0, 40, 0, 33, 0, 0, 0, 40, 0, 37, 0],
          ],
          melodyA: [
            [74, 0, 76, 0, 78, 0, 81, 0, 78, 0, 76, 0, 74, 0, 69, 0],
            [71, 0, 74, 0, 78, 0, 74, 0, 76, 0, 74, 0, 71, 0, 0, 0],
            [67, 0, 71, 0, 74, 0, 78, 0, 74, 0, 71, 0, 69, 0, 67, 0],
            [69, 0, 73, 0, 76, 0, 81, 0, 78, 0, 76, 0, 73, 0, 0, 0],
          ],
          melodyB: [
            [86, 0, 81, 78, 76, 0, 78, 81, 86, 0, 83, 81, 78, 0, 76, 0],
            [83, 0, 78, 74, 71, 0, 74, 78, 81, 0, 78, 74, 71, 0, 69, 0],
            [79, 0, 74, 71, 67, 0, 71, 74, 79, 0, 78, 74, 71, 0, 74, 0],
            [81, 0, 76, 73, 69, 0, 73, 76, 81, 0, 85, 81, 76, 0, 74, 0],
          ],
          drums: {
            kick:  [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0],
            snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
            hat:   [1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0],
          },
        },
        {
          id: 'cyber-drift',
          name: 'Cyber Drift',
          bpm: 132,
          bars: 20,
          leadPatch: 'chip',
          chordPatch: 'synth',
          accent: '#a3e635',
          accent2: '#a855f7',
          laneCols: ['#a3e635', '#22d3ee', '#a855f7', '#f43f5e'],
          bgTop: '#060c0f',
          bgBot: '#131d19',
          chords: [
            [52, 55, 59, 64], // Em
            [48, 52, 55, 60], // C
            [50, 54, 57, 62], // D
            [47, 51, 54, 59], // B7
          ],
          bass: [
            [40, 0, 40, 47, 40, 0, 43, 40, 40, 0, 40, 47, 40, 43, 47, 43],
            [36, 0, 36, 43, 36, 0, 40, 36, 36, 0, 36, 43, 36, 40, 43, 40],
            [38, 0, 38, 45, 38, 0, 42, 38, 38, 0, 38, 45, 38, 42, 45, 42],
            [35, 0, 35, 42, 35, 0, 39, 35, 35, 0, 35, 42, 35, 39, 42, 47],
          ],
          melodyA: [
            [76, 79, 83, 0, 79, 76, 74, 0, 76, 79, 83, 86, 83, 0, 79, 0],
            [72, 76, 79, 0, 76, 72, 71, 0, 72, 76, 79, 84, 79, 0, 76, 0],
            [74, 78, 81, 0, 78, 74, 72, 0, 74, 78, 81, 86, 81, 0, 78, 0],
            [71, 75, 78, 0, 83, 78, 75, 0, 78, 83, 87, 0, 83, 0, 78, 0],
          ],
          melodyB: [
            [88, 83, 79, 76, 88, 83, 79, 76, 86, 83, 79, 74, 83, 0, 79, 76],
            [84, 79, 76, 72, 84, 79, 76, 72, 83, 79, 76, 71, 79, 0, 76, 72],
            [86, 81, 78, 74, 86, 81, 78, 74, 88, 86, 81, 78, 81, 0, 78, 74],
            [83, 78, 75, 71, 87, 83, 78, 75, 91, 87, 83, 78, 83, 78, 75, 0],
          ],
          drums: {
            kick:  [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0],
            snare: [0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0],
            hat:   [1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1],
          },
        },
        {
          id: 'hypernova',
          name: 'Hypernova',
          bpm: 148,
          bars: 22,
          leadPatch: 'synth',
          chordPatch: 'celesta',
          accent: '#f97316',
          accent2: '#facc15',
          laneCols: ['#f97316', '#facc15', '#f43f5e', '#38bdf8'],
          bgTop: '#140608',
          bgBot: '#290d0b',
          chords: [
            [50, 53, 57, 62], // Dm
            [46, 50, 53, 58], // Bb
            [48, 52, 55, 60], // C
            [45, 49, 52, 57], // A
          ],
          bass: [
            [38, 38, 50, 38, 38, 50, 38, 45, 38, 38, 50, 38, 45, 41, 40, 38],
            [34, 34, 46, 34, 34, 46, 34, 41, 34, 34, 46, 34, 41, 38, 36, 34],
            [36, 36, 48, 36, 36, 48, 36, 43, 36, 36, 48, 36, 43, 40, 38, 36],
            [33, 33, 45, 33, 33, 45, 33, 40, 33, 33, 45, 33, 49, 45, 40, 37],
          ],
          melodyA: [
            [74, 77, 81, 86, 81, 77, 74, 77, 81, 86, 89, 86, 81, 77, 74, 0],
            [70, 74, 77, 82, 77, 74, 70, 74, 77, 82, 86, 82, 77, 74, 70, 0],
            [72, 76, 79, 84, 79, 76, 72, 76, 79, 84, 88, 84, 79, 76, 72, 0],
            [69, 73, 76, 81, 76, 73, 69, 73, 76, 81, 85, 81, 76, 73, 69, 0],
          ],
          melodyB: [
            [86, 85, 86, 81, 77, 81, 86, 89, 88, 86, 84, 81, 86, 81, 77, 74],
            [82, 81, 82, 77, 74, 77, 82, 86, 84, 82, 81, 77, 82, 77, 74, 70],
            [84, 83, 84, 79, 76, 79, 84, 88, 86, 84, 83, 79, 84, 79, 76, 72],
            [85, 81, 76, 81, 85, 88, 85, 81, 93, 88, 85, 81, 88, 85, 81, 76],
          ],
          drums: {
            kick:  [1, 0, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 1, 0, 1, 0],
            snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
            hat:   [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
          },
        },
      ];

      const DIFFS = [
        { id: 'normal', label: 'Normal', speed: 460, density: 0, holdChance: 0.24, chordChance: 0.0 },
        { id: 'hard',   label: 'Hard',   speed: 575, density: 1, holdChance: 0.28, chordChance: 0.18 },
        { id: 'expert', label: 'Expert', speed: 700, density: 2, holdChance: 0.22, chordChance: 0.30 },
      ];

      let songIdx = 0;
      let diffIdx = 0;

      // Chart & runtime state
      let phase = 'ready'; // 'ready' | 'playing' | 'results'
      let chart = [];
      let totalSteps = 0;
      let songDuration = 0;
      let stepDur = 0;
      let nextStepToSchedule = 0;
      let songTime = 0;
      let audioStartAnchor = null;
      let lastPerf = 0;

      let score = 0;
      let combo = 0;
      let maxCombo = 0;
      let counts = { marv: 0, perf: 0, great: 0, miss: 0 };
      let laneFlashes = [0, 0, 0, 0];
      let laneHeld = [false, false, false, false];
      let beatPulse = 0;
      let feverGlow = 0;
      let judgeBanner = { text: '', col: '#fff', scale: 1, alpha: 0, sub: '' };
      let eqBars = new Array(16).fill(0.15);

      const activePointers = new Map(); // pointerId -> lane
      const activeKeys = new Map();     // key -> lane
      let resultsBtns = { replay: null, next: null };

      // Deterministic pseudo-random per song/diff for fair repeatable charts
      function makeRng(seed) {
        let s = seed >>> 0;
        return () => {
          s = (s * 1664525 + 1013904223) >>> 0;
          return s / 4294967296;
        };
      }

      function buildChart(song, diff) {
        stepDur = 60 / song.bpm / 4; // 16th note duration in seconds
        totalSteps = song.bars * 16;
        const leadIn = 1.6; // seconds before bar 0 beat 0
        songDuration = leadIn + totalSteps * stepDur + 1.5;

        const notes = [];
        const rng = makeRng((songIdx + 1) * 9973 + (diffIdx + 1) * 313);
        const laneBusyUntil = [-1, -1, -1, -1];
        let prevLane = 1;

        for (let bar = 0; bar < song.bars; bar++) {
          const phrase = bar % 4;
          const useB = (bar >= 8 && bar < 16) || bar >= 18;
          const mel = (useB ? song.melodyB : song.melodyA)[phrase];

          for (let st = 0; st < 16; st++) {
            const globalStep = bar * 16 + st;
            const t = leadIn + globalStep * stepDur;
            const midi = mel[st];

            // Filter by difficulty
            let shouldPlace = false;
            if (diff.density === 0) {
              // Normal: quarter notes + prominent 8th melody hits
              if (st % 4 === 0 && (midi > 0 || st === 0)) shouldPlace = true;
              else if (st % 2 === 0 && midi > 0 && rng() < 0.58) shouldPlace = true;
            } else if (diff.density === 1) {
              // Hard: all 8th melody notes + occasional 16th pickups
              if (st % 2 === 0 && midi > 0) shouldPlace = true;
              else if (st % 4 === 0) shouldPlace = true;
              else if (midi > 0 && rng() < 0.42) shouldPlace = true;
            } else {
              // Expert: rich 16th streams & tight grooves
              if (midi > 0) shouldPlace = true;
              else if (st % 4 === 0) shouldPlace = true;
              else if (st % 2 === 0 && rng() < 0.35) shouldPlace = true;
            }

            if (!shouldPlace) continue;

            // Map MIDI pitch organically to lane 0..3 with flow smoothing
            let lane;
            if (midi > 0) {
              const norm = clamp((midi - 66) / 20, 0, 0.999);
              lane = Math.floor(norm * 4);
              if (lane === prevLane && diff.density < 2 && rng() < 0.65) {
                lane = (lane + (rng() < 0.5 ? 1 : 3)) % 4;
              }
            } else {
              lane = (prevLane + 1 + Math.floor(rng() * 3)) % 4;
            }

            // Avoid overlapping a lane still holding a ribbon
            if (globalStep <= laneBusyUntil[lane]) {
              let alt = -1;
              for (let k = 1; k <= 3; k++) {
                const c = (lane + k) % 4;
                if (globalStep > laneBusyUntil[c]) { alt = c; break; }
              }
              if (alt === -1) continue;
              lane = alt;
            }

            // Determine if this note can be a Hold Note
            let holdSteps = 0;
            if (st % 4 === 0 && globalStep + 4 < totalSteps && rng() < diff.holdChance) {
              // Check next steps in melody; allow 3-6 steps hold
              holdSteps = (st === 0 || st === 8) ? (rng() < 0.5 ? 4 : 6) : 3;
              if (globalStep + holdSteps >= totalSteps) holdSteps = 0;
            }

            const noteMidi = midi || song.chords[phrase][lane % song.chords[phrase].length];
            notes.push({
              lane,
              time: t,
              endTime: holdSteps > 0 ? t + holdSteps * stepDur : t,
              isHold: holdSteps > 0,
              midi: noteMidi,
              hit: false,
              holding: false,
              holdCompleted: false,
              holdBroken: false,
              missed: false,
              lastTickT: t,
            });
            laneBusyUntil[lane] = globalStep + Math.max(1, holdSteps + 1);
            prevLane = lane;

            // Occasional chord double on strong beats in Hard/Expert
            if (!holdSteps && st % 4 === 0 && diff.chordChance > 0 && rng() < diff.chordChance) {
              const other = (lane + 2) % 4;
              if (globalStep > laneBusyUntil[other]) {
                notes.push({
                  lane: other,
                  time: t,
                  endTime: t,
                  isHold: false,
                  midi: song.chords[phrase][other % song.chords[phrase].length],
                  hit: false,
                  holding: false,
                  holdCompleted: false,
                  holdBroken: false,
                  missed: false,
                  lastTickT: t,
                });
                laneBusyUntil[other] = globalStep + 1;
              }
            }
          }
        }
        return notes;
      }

      function scheduleBackingStep(stepIdx, whenAudio) {
        const song = SONGS[songIdx];
        const bar = Math.floor(stepIdx / 16);
        const st = stepIdx % 16;
        const phrase = bar % 4;
        const useB = (bar >= 8 && bar < 16) || bar >= 18;

        // 808 Drums
        if (song.drums.kick[st]) api.sfx.drum('kick', whenAudio, 0.24);
        if (song.drums.snare[st]) api.sfx.drum('snare', whenAudio, 0.21);
        if (song.drums.hat[st]) api.sfx.drum('hat', whenAudio, st % 4 === 2 ? 0.16 : 0.11);

        // Bassline
        const bassMidi = song.bass[phrase][st];
        if (bassMidi > 0) {
          api.sfx.playInstrument(bassMidi, {
            patch: 'bass',
            when: whenAudio,
            dur: stepDur * 1.8,
            vol: 0.17,
            pan: 0,
          });
        }

        // Lush Chord Pads on beat 1 (and syncopated beat 3.5 in section B)
        if (st === 0 || (useB && st === 10)) {
          const chord = song.chords[phrase];
          chord.forEach((m, idx) => {
            api.sfx.playInstrument(m, {
              patch: song.chordPatch,
              when: whenAudio + idx * 0.014,
              dur: stepDur * (st === 0 ? 7.5 : 5.0),
              vol: 0.085,
              pan: (idx / (chord.length - 1) - 0.5) * 0.65,
            });
          });
        }

        // Subtle melodic guide tone so the song always sounds complete and musical
        const mel = (useB ? song.melodyB : song.melodyA)[phrase][st];
        if (mel > 0) {
          api.sfx.playInstrument(mel, {
            patch: song.leadPatch,
            when: whenAudio,
            dur: stepDur * 2.2,
            vol: 0.075,
            pan: ((st % 4) / 3 - 0.5) * 0.3,
          });
        }

        // Visual beat reactivity
        if (st % 4 === 0) {
          beatPulse = 1;
          for (let i = 0; i < eqBars.length; i++) {
            eqBars[i] = Math.max(eqBars[i], 0.35 + Math.random() * 0.65);
          }
        } else if (st % 2 === 0) {
          for (let i = 0; i < eqBars.length; i += 2) {
            eqBars[i] = Math.max(eqBars[i], 0.25 + Math.random() * 0.4);
          }
        }
      }

      function resetToReady(autoStart = false) {
        const song = SONGS[songIdx];
        const diff = DIFFS[diffIdx];
        chart = buildChart(song, diff);
        nextStepToSchedule = 0;
        songTime = 0;
        audioStartAnchor = null;
        score = 0;
        combo = 0;
        maxCombo = 0;
        counts = { marv: 0, perf: 0, great: 0, miss: 0 };
        laneFlashes = [0, 0, 0, 0];
        laneHeld = [false, false, false, false];
        activePointers.clear();
        activeKeys.clear();
        beatPulse = 0;
        feverGlow = 0;
        judgeBanner.alpha = 0;
        phase = autoStart ? 'playing' : 'ready';
        if (autoStart) {
          const ac = api.sfx.getContext();
          audioStartAnchor = ac && ac.state === 'running' ? ac.currentTime : null;
        }
        api.setScore(0, '0');
      }

      function startSong() {
        const ac = api.sfx.getContext();
        phase = 'playing';
        songTime = 0;
        nextStepToSchedule = 0;
        audioStartAnchor = ac && ac.state === 'running' ? ac.currentTime : null;
        lastPerf = performance.now();
        api.sfx.click();
      }

      function getAccuracy() {
        const total = counts.marv + counts.perf + counts.great + counts.miss;
        if (!total) return 100;
        const pts = counts.marv * 100 + counts.perf * 90 + counts.great * 60;
        return pts / total;
      }

      function getRank(acc) {
        if (acc >= 95 && counts.miss <= 1) return 'S';
        if (acc >= 88) return 'A';
        if (acc >= 75) return 'B';
        return 'C';
      }

      function getMultiplier() {
        if (combo >= 20) return 4;
        if (combo >= 12) return 3;
        if (combo >= 5) return 2;
        return 1;
      }

      function setJudge(text, col, sub = '') {
        judgeBanner = { text, col, scale: 1.38, alpha: 1, sub };
      }

      function registerMiss(lane, x) {
        combo = 0;
        counts.miss++;
        setJudge('MISS', '#f43f5e', '');
        juice.shake(4, 0.84);
        juice.flash('#f43f5e', 0.1);
        if (x != null) juice.popup(x, cv.h * 0.76, 'MISS', '#f43f5e', 15);
      }

      function handleLaneDown(lane) {
        const song = SONGS[songIdx];
        laneFlashes[lane] = 1;
        laneHeld[lane] = true;

        if (phase === 'ready') {
          startSong();
          return;
        }
        if (phase !== 'playing') return;

        const laneW = cv.w / 4;
        const lx = (lane + 0.5) * laneW;
        const hitY = cv.h * 0.80;
        const pan = (lane / 3 - 0.5) * 1.1;

        // Find closest unhit note in this lane within hit window
        let best = null;
        let bestDelta = Infinity;
        for (const n of chart) {
          if (n.lane !== lane || n.hit || n.missed) continue;
          const d = Math.abs(n.time - songTime);
          if (d < bestDelta) {
            bestDelta = d;
            best = n;
          }
        }

        if (best && bestDelta <= 0.145) {
          best.hit = true;
          combo++;
          if (combo > maxCombo) maxCombo = combo;
          const mult = getMultiplier();
          let basePts = 100;
          let label = 'GREAT';
          let col = '#facc15';

          if (bestDelta <= 0.045) {
            counts.marv++;
            basePts = 300;
            label = 'MARVELOUS';
            col = '#38bdf8';
            juice.burst(lx, hitY, [song.laneCols[lane], '#ffffff', '#fde047'], 16, { speed: 5.2, grav: 0.08, size: 4.2 });
          } else if (bestDelta <= 0.085) {
            counts.perf++;
            basePts = 200;
            label = 'PERFECT';
            col = '#34d399';
            juice.burst(lx, hitY, [song.laneCols[lane], '#ffffff'], 11, { speed: 4.4, grav: 0.1, size: 3.6 });
          } else {
            counts.great++;
            basePts = 100;
            label = 'GREAT';
            col = '#facc15';
            juice.burst(lx, hitY, song.laneCols[lane], 7, { speed: 3.5, grav: 0.12, size: 3 });
          }

          if (best.isHold) {
            best.holding = true;
            best.lastTickT = songTime;
          }

          score += basePts * mult;
          api.setScore(score, `${score.toLocaleString()}`);
          setJudge(label, col, combo >= 20 ? `FEVER 4x · ${combo} COMBO` : combo > 2 ? `${combo} COMBO` : '');

          // Play crisp expressive instrument accent on hit
          api.sfx.playInstrument(best.midi, {
            patch: song.leadPatch,
            dur: best.isHold ? Math.min(1.1, best.endTime - best.time + 0.25) : 0.34,
            vol: 0.21,
            pan,
          });
          if (combo === 20) {
            juice.flash('#fde047', 0.22);
            juice.shake(5, 0.85);
            juice.popup(cv.w / 2, cv.h * 0.45, 'FEVER 4x OVERDRIVE!', '#fde047', 22);
            api.sfx.fanfare(0);
          }
          api.sfx.haptic(6);
        } else {
          // Gentle dry tap sound if tapping empty space
          api.sfx.woodClack(1.15 + lane * 0.08, pan);
        }
      }

      function handleLaneUp(lane) {
        // Check if another pointer or key is still holding this lane
        let stillHeld = false;
        for (const l of activePointers.values()) if (l === lane) stillHeld = true;
        for (const l of activeKeys.values()) if (l === lane) stillHeld = true;
        laneHeld[lane] = stillHeld;
        if (stillHeld || phase !== 'playing') return;

        const laneW = cv.w / 4;
        const lx = (lane + 0.5) * laneW;
        const hitY = cv.h * 0.80;

        for (const n of chart) {
          if (n.lane === lane && n.holding && !n.holdCompleted && !n.holdBroken) {
            const rem = n.endTime - songTime;
            if (rem <= 0.16) {
              n.holding = false;
              n.holdCompleted = true;
              const mult = getMultiplier();
              score += 150 * mult;
              api.setScore(score, `${score.toLocaleString()}`);
              juice.burst(lx, hitY, ['#fde047', '#ffffff'], 12, { speed: 4.8, grav: 0.06, size: 3.5 });
              juice.popup(lx, hitY - 26, 'RELEASE!', '#fde047', 14);
            } else {
              n.holding = false;
              n.holdBroken = true;
              combo = 0;
              juice.popup(lx, hitY - 24, 'HOLD DROP', '#fb7185', 13);
            }
          }
        }
      }

      function finishSong() {
        phase = 'results';
        const acc = getAccuracy();
        const rank = getRank(acc);
        const key = `${SONGS[songIdx].id}_${DIFFS[diffIdx].id}`;
        if (!save.bests) save.bests = {};
        if (!save.ranks) save.ranks = {};
        if (score > (save.bests[key] || 0)) save.bests[key] = score;
        const rankOrder = { C: 1, B: 2, A: 3, S: 4 };
        if ((rankOrder[rank] || 0) > (rankOrder[save.ranks[key]] || 0)) save.ranks[key] = rank;
        api.writeSave(save);
        api.setScore(score, `${rank} · ${score.toLocaleString()}`);
        api.sfx.fanfare(rank === 'S' ? 2 : rank === 'A' ? 1 : 0);
        juice.flash(SONGS[songIdx].accent, 0.22);
      }

      function onPointerDown(e) {
        const r = canvas.getBoundingClientRect();
        const x = e.clientX - r.left;
        const y = e.clientY - r.top;

        if (phase === 'results') {
          if (resultsBtns.replay && x >= resultsBtns.replay.x && x <= resultsBtns.replay.x + resultsBtns.replay.w && y >= resultsBtns.replay.y && y <= resultsBtns.replay.y + resultsBtns.replay.h) {
            api.sfx.click();
            resetToReady(true);
            return;
          }
          if (resultsBtns.next && x >= resultsBtns.next.x && x <= resultsBtns.next.x + resultsBtns.next.w && y >= resultsBtns.next.y && y <= resultsBtns.next.y + resultsBtns.next.h) {
            api.sfx.click();
            songIdx = (songIdx + 1) % SONGS.length;
            syncControls();
            resetToReady(true);
            return;
          }
          return;
        }

        const lane = clamp(Math.floor((x / r.width) * 4), 0, 3);
        activePointers.set(e.pointerId, lane);
        handleLaneDown(lane);
      }

      function onPointerUp(e) {
        if (!activePointers.has(e.pointerId)) return;
        const lane = activePointers.get(e.pointerId);
        activePointers.delete(e.pointerId);
        handleLaneUp(lane);
      }

      const KEY_MAP = { d: 0, f: 1, j: 2, k: 3, D: 0, F: 1, J: 2, K: 3, ArrowLeft: 0, ArrowDown: 1, ArrowUp: 2, ArrowRight: 3 };
      function onKeyDown(e) {
        if (e.repeat) return;
        if (e.key === ' ' && phase === 'ready') { startSong(); return; }
        const lane = KEY_MAP[e.key];
        if (lane == null) return;
        activeKeys.set(e.key, lane);
        handleLaneDown(lane);
      }
      function onKeyUp(e) {
        if (!activeKeys.has(e.key)) return;
        const lane = activeKeys.get(e.key);
        activeKeys.delete(e.key);
        handleLaneUp(lane);
      }

      canvas.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('pointercancel', onPointerUp);
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);

      function syncControls() {
        const items = SONGS.map((s, i) => ({
          label: s.name,
          color: s.accent,
          active: i === songIdx,
          radioGroup: 'rt-song',
          onClick: () => { songIdx = i; resetToReady(false); },
        }));
        items.push({ sep: true });
        DIFFS.forEach((d, i) => {
          items.push({
            label: d.label,
            active: i === diffIdx,
            radioGroup: 'rt-diff',
            onClick: () => { diffIdx = i; resetToReady(false); },
          });
        });
        api.setControls(items);
      }

      syncControls();
      api.onReset(() => resetToReady(false));
      resetToReady(false);

      let raf = 0;
      lastPerf = performance.now();

      function frame(now) {
        const dtMs = Math.min(50, now - lastPerf);
        const dt = dtMs / 1000;
        lastPerf = now;
        juice.step(dtMs);

        const song = SONGS[songIdx];
        const diff = DIFFS[diffIdx];
        const w = cv.w, h = cv.h;
        const laneW = w / 4;
        const hitY = h * 0.80;
        const scrollPxPerSec = diff.speed * clamp(h / 660, 0.78, 1.28);
        const leadIn = 1.6;

        // Advance song clock & Web Audio lookahead scheduler
        if (phase === 'playing') {
          const ac = api.sfx.getContext();
          if (ac && ac.state === 'running') {
            if (audioStartAnchor === null) {
              audioStartAnchor = ac.currentTime - songTime;
            }
            songTime = Math.max(0, ac.currentTime - audioStartAnchor);

            // Lookahead schedule 140ms into the future for rock-solid Web Audio timing
            const lookahead = 0.14;
            while (nextStepToSchedule < totalSteps) {
              const stepSongTime = leadIn + nextStepToSchedule * stepDur;
              if (stepSongTime <= songTime + lookahead) {
                const whenAudio = Math.max(ac.currentTime, audioStartAnchor + stepSongTime);
                scheduleBackingStep(nextStepToSchedule, whenAudio);
                nextStepToSchedule++;
              } else {
                break;
              }
            }
          } else {
            // Muted fallback clock
            audioStartAnchor = null;
            songTime += dt;
            while (nextStepToSchedule < totalSteps) {
              const stepSongTime = leadIn + nextStepToSchedule * stepDur;
              if (stepSongTime <= songTime) {
                if (nextStepToSchedule % 4 === 0) beatPulse = 1;
                nextStepToSchedule++;
              } else {
                break;
              }
            }
          }

          // Update notes (misses & active hold ticks)
          for (const n of chart) {
            if (!n.hit && !n.missed && songTime - n.time > 0.155) {
              n.missed = true;
              registerMiss(n.lane, (n.lane + 0.5) * laneW);
            }
            if (n.holding && !n.holdCompleted && !n.holdBroken) {
              const lx = (n.lane + 0.5) * laneW;
              // Award tick bonuses every 8th note while holding
              if (songTime - n.lastTickT >= stepDur * 2) {
                n.lastTickT += stepDur * 2;
                const mult = getMultiplier();
                score += 40 * mult;
                combo++;
                if (combo > maxCombo) maxCombo = combo;
                api.setScore(score, `${score.toLocaleString()}`);
                juice.burst(lx, hitY, [song.laneCols[n.lane], '#ffffff'], 4, { speed: 3.4, grav: -0.05, size: 2.8 });
              }
              if (songTime >= n.endTime) {
                n.holding = false;
                n.holdCompleted = true;
                const mult = getMultiplier();
                score += 120 * mult;
                api.setScore(score, `${score.toLocaleString()}`);
                juice.burst(lx, hitY, ['#fde047', '#ffffff'], 10, { speed: 4.5, grav: 0.05, size: 3.4 });
              }
            }
          }

          if (songTime >= songDuration) {
            finishSong();
          }
        }

        const isFever = combo >= 20;
        feverGlow += ((isFever ? 1 : 0) - feverGlow) * 0.1;
        beatPulse *= 0.88;

        // --- RENDER ---
        ctx.save();
        juice.applyCamera(ctx);

        // Rich stage background gradient
        const bg = ctx.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, song.bgTop);
        bg.addColorStop(1, song.bgBot);
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // Ambient radial beat glow behind hit line
        const rg = ctx.createRadialGradient(w / 2, hitY, 10, w / 2, hitY, w * 0.72);
        rg.addColorStop(0, isFever ? `rgba(250,204,21,${0.16 + beatPulse * 0.12})` : `${song.accent}22`);
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = rg;
        ctx.fillRect(0, 0, w, h);

        // Background equalizer visualizer bars at bottom
        const eqW = w / eqBars.length;
        for (let i = 0; i < eqBars.length; i++) {
          eqBars[i] = Math.max(0.06, eqBars[i] * 0.92);
          const bh = eqBars[i] * (h * 0.14);
          ctx.fillStyle = isFever ? 'rgba(250,204,21,0.16)' : `${song.accent}1f`;
          ctx.fillRect(i * eqW + 2, h - bh, eqW - 4, bh);
        }

        // Scrolling beat measure grid lines synced to BPM
        if (phase === 'playing') {
          const beatDur = 60 / song.bpm;
          const firstBeat = Math.floor((songTime - leadIn - 0.5) / beatDur);
          for (let b = Math.max(0, firstBeat); b < firstBeat + 14; b++) {
            const bt = leadIn + b * beatDur;
            const by = hitY - (bt - songTime) * scrollPxPerSec;
            if (by < -10 || by > h + 10) continue;
            const isBar = b % 4 === 0;
            ctx.strokeStyle = isBar
              ? (isFever ? 'rgba(250,204,21,0.28)' : 'rgba(255,255,255,0.18)')
              : 'rgba(255,255,255,0.06)';
            ctx.lineWidth = isBar ? 1.5 : 1;
            ctx.beginPath();
            ctx.moveTo(0, by);
            ctx.lineTo(w, by);
            ctx.stroke();
          }
        }

        // Lane dividers, active beams, & Fever overdrive borders
        for (let i = 0; i < 4; i++) {
          const lx = i * laneW;
          const lCol = song.laneCols[i];
          if (laneHeld[i]) laneFlashes[i] = Math.max(laneFlashes[i], 0.55);
          if (laneFlashes[i] > 0.01) {
            const beam = ctx.createLinearGradient(0, hitY - 220, 0, h);
            beam.addColorStop(0, 'rgba(255,255,255,0)');
            beam.addColorStop(0.75, `${lCol}38`);
            beam.addColorStop(1, `${lCol}66`);
            ctx.fillStyle = beam;
            ctx.fillRect(lx, hitY - 220, laneW, h - hitY + 220);
            laneFlashes[i] *= 0.85;
          }
          if (i > 0) {
            ctx.strokeStyle = isFever ? `rgba(250,204,21,${0.18 + beatPulse * 0.2})` : 'rgba(255,255,255,0.09)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(lx, 0);
            ctx.lineTo(lx, h);
            ctx.stroke();
          }
        }

        // Fever overdrive glowing vertical edge strips
        if (feverGlow > 0.02) {
          ctx.save();
          ctx.globalAlpha = feverGlow * (0.55 + beatPulse * 0.45);
          const edgeG = ctx.createLinearGradient(0, 0, 0, h);
          edgeG.addColorStop(0, '#38bdf8');
          edgeG.addColorStop(0.5, '#fde047');
          edgeG.addColorStop(1, '#f472b6');
          ctx.fillStyle = edgeG;
          ctx.fillRect(0, 0, 4, h);
          ctx.fillRect(w - 4, 0, 4, h);
          ctx.restore();
        }

        // Receptor hit zone strip + glowing lane pads
        ctx.fillStyle = 'rgba(255,255,255,0.04)';
        ctx.fillRect(0, hitY - 22, w, 44);
        ctx.strokeStyle = isFever ? '#fde047' : song.accent;
        ctx.lineWidth = 2 + beatPulse * 1.5;
        ctx.beginPath();
        ctx.moveTo(0, hitY);
        ctx.lineTo(w, hitY);
        ctx.stroke();

        const keyHints = ['D', 'F', 'J', 'K'];
        for (let i = 0; i < 4; i++) {
          const rx = i * laneW + 8;
          const rw = laneW - 16;
          const pressed = laneHeld[i] || laneFlashes[i] > 0.25;
          ctx.save();
          ctx.fillStyle = pressed ? `${song.laneCols[i]}55` : 'rgba(255,255,255,0.06)';
          ctx.strokeStyle = pressed ? '#ffffff' : `${song.laneCols[i]}99`;
          ctx.lineWidth = pressed ? 2.5 : 1.5;
          ctx.beginPath();
          ctx.roundRect(rx, hitY - 14, rw, 28, 9);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.34)';
          ctx.font = '700 11px -apple-system, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(keyHints[i], rx + rw / 2, hitY + 34);
          ctx.restore();
        }

        // Render Notes & Sustained Hold Ribbons
        if (phase === 'playing') {
          for (const n of chart) {
            if ((n.hit && !n.isHold) || n.holdCompleted) continue;
            const headY = hitY - (n.time - songTime) * scrollPxPerSec;
            const tailY = hitY - (n.endTime - songTime) * scrollPxPerSec;

            if (tailY > h + 40 && headY > h + 40) continue;
            if (headY < -80 && tailY < -80) continue;

            const lCol = n.missed || n.holdBroken ? '#64748b' : song.laneCols[n.lane];
            const nx = n.lane * laneW + 10;
            const nw = laneW - 20;

            if (n.isHold) {
              const clampedHeadY = n.holding ? Math.min(headY, hitY) : headY;
              const ribbonH = Math.max(8, clampedHeadY - tailY);
              const rx = nx + nw * 0.2;
              const rw = nw * 0.6;

              // Outer glowing ribbon body
              const rg2 = ctx.createLinearGradient(rx, tailY, rx + rw, tailY);
              rg2.addColorStop(0, `${lCol}66`);
              rg2.addColorStop(0.5, n.holding ? '#ffffffdd' : `${lCol}cc`);
              rg2.addColorStop(1, `${lCol}66`);
              ctx.fillStyle = rg2;
              ctx.beginPath();
              ctx.roundRect(rx, tailY, rw, ribbonH, 8);
              ctx.fill();

              // Bright center energy spine
              ctx.fillStyle = n.holding ? '#fde047' : 'rgba(255,255,255,0.72)';
              ctx.fillRect(rx + rw * 0.42, tailY + 4, rw * 0.16, Math.max(0, ribbonH - 8));

              // Tail cap
              ctx.fillStyle = '#ffffff';
              ctx.beginPath();
              ctx.roundRect(rx - 2, tailY - 4, rw + 4, 8, 4);
              ctx.fill();

              // Head cap (sticks at hitY while actively held)
              const capY = clampedHeadY - 12;
              ctx.fillStyle = n.holding ? '#fde047' : lCol;
              ctx.beginPath();
              ctx.roundRect(nx, capY, nw, 24, 9);
              ctx.fill();
              ctx.strokeStyle = '#ffffff';
              ctx.lineWidth = 2;
              ctx.stroke();
            } else {
              // Crisp neon tap tile
              const nh = 26;
              const ny = headY - nh / 2;
              const tg = ctx.createLinearGradient(nx, ny, nx, ny + nh);
              tg.addColorStop(0, '#ffffff');
              tg.addColorStop(0.32, lCol);
              tg.addColorStop(1, `${lCol}bb`);
              ctx.fillStyle = tg;
              ctx.beginPath();
              ctx.roundRect(nx, ny, nw, nh, 9);
              ctx.fill();
              ctx.strokeStyle = 'rgba(255,255,255,0.7)';
              ctx.lineWidth = 1.5;
              ctx.stroke();
            }
          }
        }

        // Top HUD: Progress Bar, Accuracy %, Multiplier, Combo
        if (phase === 'playing') {
          const prog = clamp(songTime / songDuration, 0, 1);
          ctx.fillStyle = 'rgba(255,255,255,0.1)';
          ctx.fillRect(0, 0, w, 4);
          ctx.fillStyle = isFever ? '#fde047' : song.accent;
          ctx.fillRect(0, 0, w * prog, 4);

          const acc = getAccuracy();
          ctx.textAlign = 'left';
          ctx.fillStyle = 'rgba(255,255,255,0.85)';
          ctx.font = '700 13px -apple-system, sans-serif';
          ctx.fillText(`${acc.toFixed(1)}% ACC`, 14, 24);
          ctx.fillStyle = 'rgba(255,255,255,0.5)';
          ctx.font = '600 11px -apple-system, sans-serif';
          ctx.fillText(`${song.name} · ${diff.label} · ${song.bpm} BPM`, 14, 40);

          const mult = getMultiplier();
          ctx.textAlign = 'right';
          ctx.fillStyle = mult === 4 ? '#fde047' : mult >= 2 ? song.accent : 'rgba(255,255,255,0.75)';
          ctx.font = '800 15px -apple-system, sans-serif';
          ctx.fillText(mult === 4 ? 'FEVER 4x' : `${mult}x`, w - 14, 25);

          // Center floating combo
          if (combo >= 3) {
            ctx.save();
            ctx.textAlign = 'center';
            ctx.fillStyle = isFever ? '#fde047' : 'rgba(255,255,255,0.92)';
            ctx.font = `900 ${Math.min(48, 34 + beatPulse * 8)}px -apple-system, sans-serif`;
            ctx.fillText(String(combo), w / 2, h * 0.25);
            ctx.font = '700 11px -apple-system, sans-serif';
            ctx.fillStyle = isFever ? '#fde047' : 'rgba(255,255,255,0.55)';
            ctx.fillText(isFever ? 'OVERDRIVE COMBO' : 'COMBO', w / 2, h * 0.25 + 22);
            ctx.restore();
          }

          // Judgment popup banner
          if (judgeBanner.alpha > 0.02) {
            ctx.save();
            ctx.globalAlpha = judgeBanner.alpha;
            ctx.translate(w / 2, hitY - 72);
            ctx.scale(judgeBanner.scale, judgeBanner.scale);
            ctx.textAlign = 'center';
            ctx.font = '900 22px -apple-system, sans-serif';
            ctx.lineWidth = 4;
            ctx.strokeStyle = 'rgba(0,0,0,0.65)';
            ctx.strokeText(judgeBanner.text, 0, 0);
            ctx.fillStyle = judgeBanner.col;
            ctx.fillText(judgeBanner.text, 0, 0);
            if (judgeBanner.sub) {
              ctx.font = '700 11px -apple-system, sans-serif';
              ctx.fillStyle = 'rgba(255,255,255,0.8)';
              ctx.fillText(judgeBanner.sub, 0, 20);
            }
            ctx.restore();
            judgeBanner.scale += (1 - judgeBanner.scale) * 0.24;
            judgeBanner.alpha *= 0.945;
          }
        }

        // Juice FX (particles, popups, flash)
        juice.drawFX(ctx, w, h);
        ctx.restore();

        // Ready Overlay
        if (phase === 'ready') {
          ctx.fillStyle = 'rgba(6,8,18,0.68)';
          ctx.fillRect(0, 0, w, h);

          const key = `${song.id}_${diff.id}`;
          const bestSc = save.bests?.[key] || 0;
          const bestRk = save.ranks?.[key] || '';

          ctx.textAlign = 'center';
          ctx.fillStyle = song.accent;
          ctx.font = '800 12px -apple-system, sans-serif';
          ctx.fillText(`${song.bpm} BPM  ·  ${diff.label.toUpperCase()}`, w / 2, h * 0.37);

          ctx.fillStyle = '#ffffff';
          ctx.font = '900 30px -apple-system, sans-serif';
          ctx.fillText(song.name, w / 2, h * 0.44);

          if (bestSc > 0) {
            ctx.fillStyle = '#fde047';
            ctx.font = '700 13px -apple-system, sans-serif';
            ctx.fillText(`BEST ${bestSc.toLocaleString()}  ${bestRk ? '· RANK ' + bestRk : ''}`, w / 2, h * 0.50);
          }

          // Pulsing start pill
          const pw = 196, ph = 46;
          const px = (w - pw) / 2, py = h * 0.56;
          ctx.fillStyle = song.accent;
          ctx.beginPath();
          ctx.roundRect(px, py, pw, ph, 23);
          ctx.fill();
          ctx.fillStyle = '#070b18';
          ctx.font = '800 15px -apple-system, sans-serif';
          ctx.fillText('TAP ANY LANE TO PLAY', w / 2, py + 28);

          ctx.fillStyle = 'rgba(255,255,255,0.52)';
          ctx.font = '500 12px -apple-system, sans-serif';
          ctx.fillText('Multi-touch 4 lanes · Hold glowing ribbons · Keys D F J K', w / 2, py + 72);
        }

        // Results Card Overlay
        if (phase === 'results') {
          ctx.fillStyle = 'rgba(5,7,16,0.84)';
          ctx.fillRect(0, 0, w, h);

          const acc = getAccuracy();
          const rank = getRank(acc);
          const rankCol = rank === 'S' ? '#fde047' : rank === 'A' ? '#38bdf8' : rank === 'B' ? '#34d399' : '#f472b6';

          const cw = Math.min(w - 32, 340);
          const ch = 350;
          const cx0 = (w - cw) / 2;
          const cy0 = Math.max(18, (h - ch) / 2);

          ctx.fillStyle = 'rgba(18,22,38,0.96)';
          ctx.strokeStyle = `${rankCol}88`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(cx0, cy0, cw, ch, 22);
          ctx.fill();
          ctx.stroke();

          ctx.textAlign = 'center';
          ctx.fillStyle = 'rgba(255,255,255,0.6)';
          ctx.font = '700 11px -apple-system, sans-serif';
          ctx.fillText(`${song.name.toUpperCase()}  ·  ${diff.label.toUpperCase()}`, w / 2, cy0 + 28);

          // Glowing Rank Emblem
          ctx.save();
          ctx.shadowColor = rankCol;
          ctx.shadowBlur = 24;
          ctx.fillStyle = rankCol;
          ctx.font = '900 72px -apple-system, sans-serif';
          ctx.fillText(rank, w / 2, cy0 + 104);
          ctx.restore();

          ctx.fillStyle = '#ffffff';
          ctx.font = '800 26px -apple-system, sans-serif';
          ctx.fillText(score.toLocaleString(), w / 2, cy0 + 144);

          // Stats Grid
          const rowY = cy0 + 178;
          ctx.font = '700 13px -apple-system, sans-serif';
          ctx.fillStyle = '#38bdf8';
          ctx.fillText(`ACC ${acc.toFixed(1)}%`, cx0 + cw * 0.28, rowY);
          ctx.fillStyle = '#fde047';
          ctx.fillText(`MAX COMBO ${maxCombo}`, cx0 + cw * 0.72, rowY);

          // Judgment breakdown
          const by = cy0 + 216;
          const cols = [
            { lbl: 'MARV', val: counts.marv, col: '#38bdf8' },
            { lbl: 'PERF', val: counts.perf, col: '#34d399' },
            { lbl: 'GREAT', val: counts.great, col: '#facc15' },
            { lbl: 'MISS', val: counts.miss, col: '#f43f5e' },
          ];
          cols.forEach((c, idx) => {
            const bx = cx0 + (cw / 4) * (idx + 0.5);
            ctx.fillStyle = c.col;
            ctx.font = '800 17px -apple-system, sans-serif';
            ctx.fillText(String(c.val), bx, by);
            ctx.fillStyle = 'rgba(255,255,255,0.5)';
            ctx.font = '700 10px -apple-system, sans-serif';
            ctx.fillText(c.lbl, bx, by + 16);
          });

          // Replay & Next Track buttons
          const btnY = cy0 + ch - 64;
          const btnW = (cw - 42) / 2;
          const btnH = 44;
          const rBtn = { x: cx0 + 16, y: btnY, w: btnW, h: btnH };
          const nBtn = { x: cx0 + 26 + btnW, y: btnY, w: btnW, h: btnH };
          resultsBtns = { replay: rBtn, next: nBtn };

          ctx.fillStyle = 'rgba(255,255,255,0.12)';
          ctx.beginPath();
          ctx.roundRect(rBtn.x, rBtn.y, rBtn.w, rBtn.h, 14);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.font = '700 14px -apple-system, sans-serif';
          ctx.fillText('Replay', rBtn.x + rBtn.w / 2, rBtn.y + 27);

          ctx.fillStyle = song.accent;
          ctx.beginPath();
          ctx.roundRect(nBtn.x, nBtn.y, nBtn.w, nBtn.h, 14);
          ctx.fill();
          ctx.fillStyle = '#070b18';
          ctx.font = '800 14px -apple-system, sans-serif';
          ctx.fillText('Next Track →', nBtn.x + nBtn.w / 2, nBtn.y + 27);
        }

        raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);

      return () => {
        cancelAnimationFrame(raf);
        canvas.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerUp);
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        cv.destroy();
      };
    },
  });

  /* ========================================================================
     7. SKYLINE STACK — True 2.5D Isometric Tower & Altitude Biomes
     ======================================================================== */
  reg('offline-stack', {
    title: 'Skyline Stack',
    sub: '2.5D isometric blocks & sky biomes',
    group: 'rhythm',
    accent: '#fb7185',
    surface: 'dark',
    mount(api) {
      const cv = api.createCanvas();
      const { canvas, ctx } = cv;
      const juice = api.juice;
      const save = api.loadSave({ bestClassic: 0, bestWind: 0 });

      const START_SIZE = 132;
      const LAYER_H = 22;
      const ISO_X = 0.866; // cos(30°)
      const ISO_Y = 0.48;  // isometric depth tilt

      let mode = 'classic'; // 'classic' | 'wind'
      let stack = [];
      let debris = [];
      let shockwaves = [];
      let active = null;
      let score = 0;
      let perfectStreak = 0;
      let over = false;
      let camLayer = 0;
      let baseHue = 18;
      let windPhase = 0;
      let windStrength = 0;

      // Ambient sky stars, clouds, city skyline & ground trees
      const stars = Array.from({ length: 84 }, () => ({
        x: Math.random(),
        y: Math.random() * 0.88,
        r: 0.7 + Math.random() * 1.7,
        tw: Math.random() * Math.PI * 2,
      }));
      const clouds = Array.from({ length: 12 }, (_, i) => ({
        x: Math.random(),
        y: 0.1 + (i / 12) * 0.68,
        w: 64 + Math.random() * 88,
        h: 18 + Math.random() * 14,
        spd: 0.006 + Math.random() * 0.012,
        layer: i % 2,
      }));
      const skyline = Array.from({ length: 16 }, (_, i) => ({
        x: i / 16 + (Math.random() - 0.5) * 0.02,
        w: 0.048 + Math.random() * 0.042,
        h: 70 + Math.random() * 130,
        lit: Math.random() > 0.35,
        seed: Math.floor(Math.random() * 999),
      }));
      const trees = Array.from({ length: 14 }, (_, i) => ({
        x: (i + 0.5) / 14 + (Math.random() - 0.5) * 0.04,
        s: 0.7 + Math.random() * 0.65,
      }));
      let shootingStar = null;
      let zoneIdx = 0;
      let zoneBanner = null; // { name, altM, life }

      // 7 Altitude Levels: Ground -> City -> Clouds -> Sunset -> Stratosphere -> Aurora Orbit -> Deep Space
      const BIOMES = [
        { alt: 0,  top: '#38bdf8', mid: '#7dd3fc', bot: '#dcfce7', name: 'Ground & Meadow',    darkText: false },
        { alt: 8,  top: '#1d4ed8', mid: '#38bdf8', bot: '#bae6fd', name: 'City Skyline',       darkText: false },
        { alt: 17, top: '#1e40af', mid: '#60a5fa', bot: '#e0f2fe', name: 'Cloud Layer',        darkText: false },
        { alt: 27, top: '#1f1638', mid: '#8e3b5a', bot: '#f59e6c', name: 'Golden Sunset',      darkText: false },
        { alt: 37, top: '#0c1030', mid: '#2d1b54', bot: '#6d28d9', name: 'Stratosphere',       darkText: false },
        { alt: 49, top: '#040a1a', mid: '#0b253c', bot: '#115e59', name: 'Aurora Orbit',       darkText: false },
        { alt: 63, top: '#02030a', mid: '#070b1e', bot: '#151236', name: 'Deep Space',         darkText: false },
      ];

      function getZoneIndex(alt) {
        let idx = 0;
        for (let i = 0; i < BIOMES.length; i++) {
          if (alt >= BIOMES[i].alt) idx = i;
        }
        return idx;
      }

      function getBiomeColors(alt) {
        let a = BIOMES[0], b = BIOMES[BIOMES.length - 1], t = 0;
        for (let i = 0; i < BIOMES.length - 1; i++) {
          if (alt >= BIOMES[i].alt && alt <= BIOMES[i + 1].alt) {
            a = BIOMES[i];
            b = BIOMES[i + 1];
            t = (alt - a.alt) / (b.alt - a.alt);
            break;
          }
        }
        if (alt >= BIOMES[BIOMES.length - 1].alt) {
          a = b = BIOMES[BIOMES.length - 1];
          t = 0;
        }
        const curIdx = getZoneIndex(alt);
        return {
          top: lerpColor(a.top, b.top, t),
          mid: lerpColor(a.mid, b.mid, t),
          bot: lerpColor(a.bot, b.bot, t),
          name: BIOMES[curIdx].name,
          idx: curIdx,
        };
      }

      function isoPoint(x, z, layerOffset, cx, baseY) {
        return {
          x: cx + (x - z) * ISO_X,
          y: baseY + (x + z) * ISO_Y - layerOffset * LAYER_H,
        };
      }

      // Render a true 2.5D isometric extruded prism with shaded top, lit left, dark right & glowing highlight edge
      function drawIsoBlock(x, z, w, d, layerOffset, thickness, hue, cx, baseY, alpha = 1, glowEdge = false) {
        const p00 = isoPoint(x, z, layerOffset, cx, baseY);             // back corner
        const p10 = isoPoint(x + w, z, layerOffset, cx, baseY);         // right corner
        const p11 = isoPoint(x + w, z + d, layerOffset, cx, baseY);     // front corner
        const p01 = isoPoint(x, z + d, layerOffset, cx, baseY);         // left corner

        const hPx = thickness;
        ctx.save();
        ctx.globalAlpha = alpha;

        // Left face (front-left: p01 -> p11)
        const leftG = ctx.createLinearGradient(p01.x, p01.y, p11.x, p11.y + hPx);
        leftG.addColorStop(0, `hsl(${hue}, 76%, 54%)`);
        leftG.addColorStop(1, `hsl(${hue}, 72%, 40%)`);
        ctx.fillStyle = leftG;
        ctx.beginPath();
        ctx.moveTo(p01.x, p01.y);
        ctx.lineTo(p11.x, p11.y);
        ctx.lineTo(p11.x, p11.y + hPx);
        ctx.lineTo(p01.x, p01.y + hPx);
        ctx.closePath();
        ctx.fill();

        // Right face (front-right: p11 -> p10) — deeper shaded side
        const rightG = ctx.createLinearGradient(p11.x, p11.y, p10.x, p10.y + hPx);
        rightG.addColorStop(0, `hsl(${hue}, 74%, 38%)`);
        rightG.addColorStop(1, `hsl(${hue}, 70%, 24%)`);
        ctx.fillStyle = rightG;
        ctx.beginPath();
        ctx.moveTo(p11.x, p11.y);
        ctx.lineTo(p10.x, p10.y);
        ctx.lineTo(p10.x, p10.y + hPx);
        ctx.lineTo(p11.x, p11.y + hPx);
        ctx.closePath();
        ctx.fill();

        // Top diamond face — brightest surface with subtle specular sheen
        const topG = ctx.createLinearGradient(p00.x, p00.y, p11.x, p11.y);
        topG.addColorStop(0, `hsl(${hue}, 86%, 72%)`);
        topG.addColorStop(1, `hsl(${hue}, 80%, 58%)`);
        ctx.fillStyle = topG;
        ctx.beginPath();
        ctx.moveTo(p00.x, p00.y);
        ctx.lineTo(p10.x, p10.y);
        ctx.lineTo(p11.x, p11.y);
        ctx.lineTo(p01.x, p01.y);
        ctx.closePath();
        ctx.fill();

        // Crisp glowing front crest highlight edge
        ctx.strokeStyle = glowEdge ? 'rgba(255,255,255,0.88)' : 'rgba(255,255,255,0.42)';
        ctx.lineWidth = glowEdge ? 2.2 : 1.1;
        ctx.beginPath();
        ctx.moveTo(p01.x, p01.y);
        ctx.lineTo(p11.x, p11.y);
        ctx.lineTo(p10.x, p10.y);
        ctx.stroke();

        // Subtle vertical ridge highlight at front corner
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(p11.x, p11.y);
        ctx.lineTo(p11.x, p11.y + hPx);
        ctx.stroke();

        ctx.restore();
      }

      function spawnActive() {
        const top = stack[stack.length - 1];
        const nextLayer = stack.length;
        const axis = nextLayer % 2 === 1 ? 'x' : 'z';
        const hue = (baseHue + nextLayer * 11) % 360;
        const baseSpd = Math.min(220, 102 + score * 2.1);
        const swing = START_SIZE * 1.18;
        const dir = (nextLayer % 4 < 2) ? 1 : -1;

        active = {
          x: axis === 'x' ? top.x - dir * swing : top.x,
          z: axis === 'z' ? top.z - dir * swing : top.z,
          w: top.w,
          d: top.d,
          layer: nextLayer,
          axis,
          dir,
          speed: baseSpd,
          minPos: (axis === 'x' ? top.x : top.z) - swing,
          maxPos: (axis === 'x' ? top.x : top.z) + swing,
          hue,
        };
      }

      function reset() {
        score = 0;
        perfectStreak = 0;
        over = false;
        debris = [];
        shockwaves = [];
        camLayer = 0;
        zoneIdx = 0;
        zoneBanner = null;
        baseHue = (Math.floor(Math.random() * 360) + 12) % 360;
        stack = [{
          x: -START_SIZE / 2,
          z: -START_SIZE / 2,
          w: START_SIZE,
          d: START_SIZE,
          layer: 0,
          hue: baseHue,
        }];
        spawnActive();
        api.setScore(0, '0');
      }

      // Concert rosewood marimba scale (C major pentatonic across 2.5 octaves)
      const MARIMBA_SCALE = [55, 57, 60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86, 88, 91];

      function playMarimbaPlace(layer, pan = 0) {
        const now = api.sfx.now();
        const note = MARIMBA_SCALE[layer % 10];
        api.sfx.playInstrument(note, { patch: 'marimba', when: now, dur: 0.34, vol: 0.22, pan });
        // Subtle warm octave-down resonator body
        api.sfx.playInstrument(note - 12, { patch: 'marimba', when: now, dur: 0.24, vol: 0.09, pan: pan * 0.4 });
      }

      function playPerfectChord(streak) {
        const root = MARIMBA_SCALE[Math.min(MARIMBA_SCALE.length - 1, 2 + (streak - 1))];
        const now = api.sfx.now();
        api.sfx.playInstrument(root, { patch: 'marimba', when: now, dur: 0.44, vol: 0.24, pan: -0.18 });
        api.sfx.playInstrument(root + 7, { patch: 'marimba', when: now + 0.032, dur: 0.46, vol: 0.16, pan: 0.22 });
        if (streak >= 4) {
          api.sfx.playInstrument(root + 12, { patch: 'celesta', when: now + 0.068, dur: 0.52, vol: 0.14, pan: 0 });
        }
      }

      function playZoneFanfare() {
        const now = api.sfx.now();
        [67, 72, 76, 79].forEach((m, i) => {
          api.sfx.playInstrument(m, { patch: 'marimba', when: now + i * 0.065, dur: 0.42, vol: 0.17, pan: (i - 1.5) * 0.18 });
        });
      }

      function playMarimbaFail() {
        const now = api.sfx.now();
        [60, 55, 48].forEach((m, i) => {
          api.sfx.playInstrument(m, { patch: 'marimba', when: now + i * 0.095, dur: 0.42, vol: 0.2, pan: 0 });
        });
        api.sfx.haptic(20);
      }

      function drop() {
        if (over) { reset(); return; }
        if (!active) return;

        const top = stack[stack.length - 1];
        const axis = active.axis;
        const pos = axis === 'x' ? active.x : active.z;
        const topPos = axis === 'x' ? top.x : top.z;
        const size = axis === 'x' ? active.w : active.d;
        const diff = pos - topPos;
        const perfectTol = score < 10 ? 9.0 : 7.0;

        const cx = cv.w / 2;
        const baseY = cv.h * 0.66;
        const layerOff = active.layer - camLayer;
        const centerPt = isoPoint(top.x + top.w / 2, top.z + top.d / 2, layerOff, cx, baseY);

        if (Math.abs(diff) <= perfectTol) {
          // PERFECT SNAP!
          let nx = top.x, nz = top.z, nw = top.w, nd = top.d;
          perfectStreak++;
          let expanded = false;

          // At 5+ Perfect Streak, expand the slab wider with golden particles!
          if (perfectStreak >= 5) {
            const grow = 12;
            if (axis === 'x' && nw < START_SIZE) {
              const actual = Math.min(grow, START_SIZE - nw);
              nx -= actual / 2;
              nw += actual;
              expanded = true;
            } else if (axis === 'z' && nd < START_SIZE) {
              const actual = Math.min(grow, START_SIZE - nd);
              nz -= actual / 2;
              nd += actual;
              expanded = true;
            } else if (nw < START_SIZE || nd < START_SIZE) {
              const gx = Math.min(8, START_SIZE - nw);
              const gz = Math.min(8, START_SIZE - nd);
              nx -= gx / 2; nw += gx;
              nz -= gz / 2; nd += gz;
              expanded = true;
            }
          }

          stack.push({ x: nx, z: nz, w: nw, d: nd, layer: active.layer, hue: active.hue });
          shockwaves.push({ x: nx, z: nz, w: nw, d: nd, layer: active.layer, life: 1, gold: perfectStreak >= 5 });
          score++;
          playPerfectChord(perfectStreak);
          api.sfx.haptic(10);

          if (expanded) {
            juice.burst(centerPt.x, centerPt.y, ['#fde047', '#ffffff', '#f59e0b'], 22, { speed: 5.4, grav: 0.08, size: 4.2 });
            juice.popup(centerPt.x, centerPt.y - 26, `EXPANDED! ${perfectStreak}x`, '#fde047', 19);
            juice.flash('#fde047', 0.14);
          } else {
            juice.burst(centerPt.x, centerPt.y, ['#ffffff', `hsl(${active.hue},90%,75%)`], 10, { speed: 4.0, grav: 0.09, size: 3.2 });
            juice.popup(centerPt.x, centerPt.y - 22, perfectStreak > 1 ? `PERFECT x${perfectStreak}` : 'PERFECT!', '#ffffff', 16);
          }
          juice.shake(2.5, 0.82);
        } else {
          const overlapStart = Math.max(pos, topPos);
          const overlapEnd = Math.min(pos + size, topPos + size);
          const overlap = overlapEnd - overlapStart;

          if (overlap <= 4) {
            // Missed completely — whole active block tumbles off
            const fallPt = isoPoint(active.x + active.w / 2, active.z + active.d / 2, layerOff, cx, baseY);
            debris.push({
              sx: fallPt.x,
              sy: fallPt.y,
              w: active.w,
              d: active.d,
              hue: active.hue,
              vx: (axis === 'x' ? 1 : -1) * Math.sign(diff || 1) * 2.4,
              vy: -1.5,
              rot: 0,
              vrot: (axis === 'x' ? 1 : -1) * Math.sign(diff || 1) * 0.09,
              alpha: 1,
            });
            active = null;
            over = true;
            if (mode === 'classic' && score > save.bestClassic) { save.bestClassic = score; api.writeSave(save); }
            if (mode === 'wind' && score > save.bestWind) { save.bestWind = score; api.writeSave(save); }
            juice.shake(9, 0.86);
            juice.flash('#f43f5e', 0.18);
            playMarimbaFail();
            api.setScore(score, `Height ${score}`);
            return;
          }

          perfectStreak = 0;
          const cutSize = size - overlap;
          const cutStart = diff > 0 ? overlapEnd : pos;

          // Spawn rotating tumbling isometric overhang debris
          const cutX = axis === 'x' ? cutStart : active.x;
          const cutZ = axis === 'z' ? cutStart : active.z;
          const cutW = axis === 'x' ? cutSize : active.w;
          const cutD = axis === 'z' ? cutSize : active.d;
          const debPt = isoPoint(cutX + cutW / 2, cutZ + cutD / 2, layerOff, cx, baseY);
          const pushSign = (axis === 'x' ? 1 : -1) * Math.sign(diff);

          debris.push({
            sx: debPt.x,
            sy: debPt.y,
            w: cutW,
            d: cutD,
            hue: active.hue,
            vx: pushSign * (2.1 + Math.random() * 1.4),
            vy: -1.8,
            rot: 0,
            vrot: pushSign * (0.065 + Math.random() * 0.055),
            alpha: 1,
          });

          const newX = axis === 'x' ? overlapStart : active.x;
          const newZ = axis === 'z' ? overlapStart : active.z;
          const newW = axis === 'x' ? overlap : active.w;
          const newD = axis === 'z' ? overlap : active.d;
          stack.push({ x: newX, z: newZ, w: newW, d: newD, layer: active.layer, hue: active.hue });

          score++;
          playMarimbaPlace(score, clamp(pushSign * 0.32, -0.65, 0.65));
          juice.burst(debPt.x, debPt.y, `hsl(${active.hue},85%,68%)`, 8, { speed: 3.4, grav: 0.18, size: 3 });
        }

        // Check if we crossed into a new altitude zone!
        const nextZone = getZoneIndex(score);
        if (nextZone > zoneIdx) {
          zoneIdx = nextZone;
          zoneBanner = { name: BIOMES[zoneIdx].name, altM: score * 10, life: 1 };
          playZoneFanfare();
        }

        if (mode === 'classic' && score > save.bestClassic) { save.bestClassic = score; api.writeSave(save); }
        if (mode === 'wind' && score > save.bestWind) { save.bestWind = score; api.writeSave(save); }
        api.setScore(score, String(score));
        spawnActive();
      }

      function onKeyDown(e) {
        if (e.repeat) return;
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          drop();
        }
      }

      canvas.addEventListener('pointerdown', drop);
      window.addEventListener('keydown', onKeyDown);

      api.setControls([
        {
          label: 'Classic',
          color: '#fb7185',
          active: true,
          radioGroup: 'stack-mode',
          onClick: () => { mode = 'classic'; reset(); },
        },
        {
          label: 'Wind Drift',
          color: '#38bdf8',
          active: false,
          radioGroup: 'stack-mode',
          onClick: () => { mode = 'wind'; reset(); },
        },
      ]);
      api.onReset(reset);
      reset();

      let raf = 0;
      let lastT = performance.now();

      function frame(now) {
        const dtMs = Math.min(50, now - lastT);
        const dt = dtMs / 1000;
        lastT = now;
        juice.step(dtMs);

        const w = cv.w, h = cv.h;
        const cx = w / 2;
        const baseY = h * 0.66;

        // Smooth camera ascent
        const targetCam = Math.max(0, stack.length - 5);
        camLayer += (targetCam - camLayer) * 0.1;

        // Wind drift subtle acceleration
        windPhase += dt * 1.9;
        windStrength = mode === 'wind' ? Math.sin(windPhase) * 0.42 : 0;

        if (!over && active) {
          const effSpeed = active.speed * (1 + windStrength * active.dir);
          if (active.axis === 'x') {
            active.x += active.dir * effSpeed * dt;
            if (active.dir > 0 && active.x >= active.maxPos) { active.x = active.maxPos; active.dir = -1; }
            else if (active.dir < 0 && active.x <= active.minPos) { active.x = active.minPos; active.dir = 1; }
          } else {
            active.z += active.dir * effSpeed * dt;
            if (active.dir > 0 && active.z >= active.maxPos) { active.z = active.maxPos; active.dir = -1; }
            else if (active.dir < 0 && active.z <= active.minPos) { active.z = active.minPos; active.dir = 1; }
          }
        }

        // --- RENDER DYNAMIC ALTITUDE SKY BIOME ---
        ctx.save();
        juice.applyCamera(ctx);

        const biome = getBiomeColors(camLayer);
        const sky = ctx.createLinearGradient(0, 0, 0, h);
        sky.addColorStop(0, biome.top);
        sky.addColorStop(0.55, biome.mid);
        sky.addColorStop(1, biome.bot);
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, h);

        // --- LEVEL 7: Deep Space Cosmic Nebula & Shooting Stars (alt 48+) ---
        const spaceAlpha = clamp((camLayer - 48) / 16, 0, 1);
        if (spaceAlpha > 0.02) {
          ctx.save();
          ctx.globalAlpha = spaceAlpha * 0.42;
          const neb1 = ctx.createRadialGradient(w * 0.25, h * 0.3, 12, w * 0.25, h * 0.3, w * 0.55);
          neb1.addColorStop(0, '#7c3aed');
          neb1.addColorStop(0.5, '#1e1b4b');
          neb1.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = neb1;
          ctx.fillRect(0, 0, w, h);

          const neb2 = ctx.createRadialGradient(w * 0.82, h * 0.55, 10, w * 0.82, h * 0.55, w * 0.48);
          neb2.addColorStop(0, '#ec4899');
          neb2.addColorStop(0.55, '#312e81');
          neb2.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = neb2;
          ctx.fillRect(0, 0, w, h);
          ctx.restore();

          // Occasional shooting star in deep space
          if (!shootingStar && Math.random() < dt * 0.28) {
            shootingStar = { x: w * (0.15 + Math.random() * 0.7), y: h * (0.08 + Math.random() * 0.3), vx: 320, vy: 110, life: 1 };
          }
          if (shootingStar) {
            shootingStar.x += shootingStar.vx * dt;
            shootingStar.y += shootingStar.vy * dt;
            shootingStar.life -= dt * 1.6;
            if (shootingStar.life <= 0) {
              shootingStar = null;
            } else {
              ctx.save();
              ctx.strokeStyle = `rgba(255,255,255,${shootingStar.life * spaceAlpha * 0.9})`;
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.moveTo(shootingStar.x, shootingStar.y);
              ctx.lineTo(shootingStar.x - 42, shootingStar.y - 14);
              ctx.stroke();
              ctx.restore();
            }
          }
        }

        // --- LEVEL 5+: Twinkling Stars & Crescent Moon (alt 30+) ---
        const starAlpha = clamp((camLayer - 30) / 14, 0, 1);
        if (starAlpha > 0.01) {
          for (const st of stars) {
            const tw = 0.45 + 0.55 * Math.sin(now * 0.0022 + st.tw);
            ctx.fillStyle = `rgba(255,255,255,${starAlpha * tw * 0.88})`;
            ctx.beginPath();
            ctx.arc(st.x * w, (st.y * h + camLayer * 1.4) % h, st.r, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Crescent Moon in Stratosphere / Aurora (alt 32..60)
        const moonAlpha = clamp(1 - Math.abs(camLayer - 44) / 16, 0, 1);
        if (moonAlpha > 0.02) {
          ctx.save();
          ctx.globalAlpha = moonAlpha * 0.85;
          const mx = w * 0.2, my = h * 0.2;
          ctx.fillStyle = '#fef9c3';
          ctx.beginPath();
          ctx.arc(mx, my, 20, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = biome.top;
          ctx.beginPath();
          ctx.arc(mx + 8, my - 4, 18, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // --- LEVEL 6: Aurora Borealis & Orbital Satellite (alt 42..68) ---
        const auroraAlpha = clamp(1 - Math.abs(camLayer - 54) / 14, 0, 1);
        if (auroraAlpha > 0.02) {
          ctx.save();
          ctx.globalAlpha = auroraAlpha * 0.36;
          for (let band = 0; band < 2; band++) {
            const ag = ctx.createLinearGradient(0, h * 0.08, 0, h * 0.44);
            ag.addColorStop(0, 'rgba(52,211,153,0)');
            ag.addColorStop(0.5, band === 0 ? '#34d399' : '#a78bfa');
            ag.addColorStop(1, 'rgba(52,211,153,0)');
            ctx.fillStyle = ag;
            ctx.beginPath();
            ctx.moveTo(0, h * 0.46);
            for (let x = 0; x <= w; x += 24) {
              const wave = Math.sin(x * 0.012 + now * 0.0011 + band * 2.2) * 28 + Math.cos(x * 0.006 - now * 0.0007) * 16;
              ctx.lineTo(x, h * (0.2 + band * 0.06) + wave);
            }
            ctx.lineTo(w, h * 0.46);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        }

        // Distant Ringed Saturn Planet in Deep Space (alt 56+)
        const planetAlpha = clamp((camLayer - 54) / 12, 0, 1);
        if (planetAlpha > 0.02) {
          ctx.save();
          ctx.globalAlpha = planetAlpha * 0.82;
          const px = w * 0.78, py = h * 0.22;
          const pg = ctx.createRadialGradient(px - 8, py - 8, 4, px, py, 30);
          pg.addColorStop(0, '#c4b5fd');
          pg.addColorStop(1, '#312e81');
          ctx.fillStyle = pg;
          ctx.beginPath();
          ctx.arc(px, py, 27, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(253,224,71,0.62)';
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.ellipse(px, py, 48, 12, -0.28, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // --- LEVEL 4: Golden Sunset Sun Disk (alt 22..38) ---
        const sunsetAlpha = clamp(1 - Math.abs(camLayer - 30) / 10, 0, 1);
        if (sunsetAlpha > 0.02) {
          ctx.save();
          ctx.globalAlpha = sunsetAlpha * 0.85;
          const sx = w * 0.5, sy = h * 0.72 + (camLayer - 30) * 6;
          const sg = ctx.createRadialGradient(sx, sy, 8, sx, sy, 96);
          sg.addColorStop(0, '#fef08a');
          sg.addColorStop(0.38, '#fb923c');
          sg.addColorStop(1, 'rgba(251,146,60,0)');
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.arc(sx, sy, 96, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // --- LEVEL 3: Fluffy Parallax Cumulus Clouds (alt 0..38, richest in Cloud Layer 14..28) ---
        const cloudVis = camLayer < 14
          ? 0.36
          : camLayer <= 28
            ? 0.78
            : clamp(0.78 * (1 - (camLayer - 28) / 12), 0, 0.78);
        if (cloudVis > 0.02) {
          const isSunset = camLayer > 24;
          const cloudFill = isSunset
            ? `rgba(254,215,170,${cloudVis * 0.75})`
            : `rgba(255,255,255,${cloudVis})`;
          for (const c of clouds) {
            c.x = (c.x + c.spd * dt * (mode === 'wind' ? 2.6 : 1)) % 1.3;
            const cxp = (c.x - 0.15) * w;
            const cyp = c.y * h + (camLayer - 18) * (c.layer === 0 ? 5.5 : 8.5);
            if (cyp < -60 || cyp > h + 80) continue;
            ctx.fillStyle = cloudFill;
            ctx.beginPath();
            ctx.roundRect(cxp, cyp, c.w, c.h, c.h * 0.5);
            ctx.arc(cxp + c.w * 0.3, cyp, c.h * 0.62, 0, Math.PI * 2);
            ctx.arc(cxp + c.w * 0.62, cyp - c.h * 0.12, c.h * 0.74, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // --- LEVEL 2: Parallax City Skyline (alt 0..22, scrolls down as you rise) ---
        const cityOffset = (camLayer - 5) * 14;
        if (cityOffset < h * 0.65) {
          const cityBaseY = h + 20 + Math.max(0, cityOffset);
          const cityAlpha = clamp(1 - (camLayer - 13) / 9, 0, 0.9);
          if (cityAlpha > 0.02) {
            ctx.save();
            ctx.globalAlpha = cityAlpha;
            for (const b of skyline) {
              const bx = b.x * w;
              const bw = b.w * w;
              const by = cityBaseY - b.h;
              ctx.fillStyle = camLayer > 10 ? '#1e293b' : '#334155';
              ctx.fillRect(bx, by, bw, b.h + 40);
              if (b.lit) {
                ctx.fillStyle = 'rgba(254, 240, 138, 0.55)';
                const cols = Math.max(2, Math.floor(bw / 9));
                for (let wy = by + 10; wy < cityBaseY - 12; wy += 13) {
                  for (let wx = 0; wx < cols; wx++) {
                    if (((b.seed + wy + wx * 7) % 3) !== 0) {
                      ctx.fillRect(bx + 4 + wx * 8, wy, 4, 6);
                    }
                  }
                }
              }
            }
            ctx.restore();
          }
        }

        // --- LEVEL 1: Ground & Meadow Hills + Pine Trees (alt 0..10, anchored under tower base!) ---
        const groundY = baseY + 110 + camLayer * LAYER_H * 0.92;
        if (groundY < h + 140) {
          ctx.save();
          // Rolling distant hills
          ctx.fillStyle = '#4ade80';
          ctx.beginPath();
          ctx.moveTo(0, h + 40);
          for (let x = 0; x <= w; x += 24) {
            const hy = groundY - 26 + Math.sin(x * 0.011) * 18 + Math.cos(x * 0.005) * 10;
            ctx.lineTo(x, hy);
          }
          ctx.lineTo(w, h + 40);
          ctx.closePath();
          ctx.fill();

          // Foreground rich meadow turf
          const turf = ctx.createLinearGradient(0, groundY - 10, 0, h + 40);
          turf.addColorStop(0, '#22c55e');
          turf.addColorStop(1, '#15803d');
          ctx.fillStyle = turf;
          ctx.fillRect(0, groundY - 8, w, h - groundY + 60);

          // Little stylized pine trees along the meadow horizon
          for (const tr of trees) {
            const tx = tr.x * w;
            const ty = groundY - 8;
            const th = 22 * tr.s;
            ctx.fillStyle = '#14532d';
            ctx.beginPath();
            ctx.moveTo(tx, ty - th);
            ctx.lineTo(tx - 9 * tr.s, ty);
            ctx.lineTo(tx + 9 * tr.s, ty);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        }

        // Wind drift gust streaks
        if (mode === 'wind') {
          ctx.save();
          ctx.strokeStyle = 'rgba(186,230,253,0.18)';
          ctx.lineWidth = 1.5;
          for (let i = 0; i < 6; i++) {
            const wy = ((i * 113 + now * 0.02) % h);
            const wx = ((now * (0.18 + windStrength * 0.12) + i * 197) % (w + 120)) - 60;
            ctx.beginPath();
            ctx.moveTo(wx, wy);
            ctx.lineTo(wx + 42 * (windStrength >= 0 ? 1 : -1), wy);
            ctx.stroke();
          }
          ctx.restore();
        }

        // Deep foundational monument pedestal under layer 0
        if (stack.length > 0) {
          const b0 = stack[0];
          drawIsoBlock(b0.x, b0.z, b0.w, b0.d, 0 - camLayer, 280, b0.hue, cx, baseY, 0.96, false);
        }

        // Render stacked isometric blocks (only visible window for crisp 60fps)
        const minLayer = Math.max(0, Math.floor(camLayer) - 10);
        for (let i = minLayer; i < stack.length; i++) {
          const b = stack[i];
          drawIsoBlock(b.x, b.z, b.w, b.d, b.layer - camLayer, LAYER_H, b.hue, cx, baseY, 1, i === stack.length - 1);
        }

        // Radiating isometric diamond shockwave rings on Perfect snaps
        for (let i = shockwaves.length - 1; i >= 0; i--) {
          const sw = shockwaves[i];
          sw.life -= dt * 2.2;
          if (sw.life <= 0) { shockwaves.splice(i, 1); continue; }
          const pad = (1 - sw.life) * 34;
          const lo = sw.layer - camLayer;
          const q0 = isoPoint(sw.x - pad, sw.z - pad, lo, cx, baseY);
          const q1 = isoPoint(sw.x + sw.w + pad, sw.z - pad, lo, cx, baseY);
          const q2 = isoPoint(sw.x + sw.w + pad, sw.z + sw.d + pad, lo, cx, baseY);
          const q3 = isoPoint(sw.x - pad, sw.z + sw.d + pad, lo, cx, baseY);
          ctx.save();
          ctx.strokeStyle = sw.gold ? `rgba(253,224,71,${sw.life})` : `rgba(255,255,255,${sw.life * 0.9})`;
          ctx.lineWidth = sw.gold ? 3.5 : 2.2;
          ctx.beginPath();
          ctx.moveTo(q0.x, q0.y);
          ctx.lineTo(q1.x, q1.y);
          ctx.lineTo(q2.x, q2.y);
          ctx.lineTo(q3.x, q3.y);
          ctx.closePath();
          ctx.stroke();
          ctx.restore();
        }

        // Render active sliding isometric slab
        if (!over && active) {
          drawIsoBlock(active.x, active.z, active.w, active.d, active.layer - camLayer, LAYER_H, active.hue, cx, baseY, 1, true);
        }

        // Render rotating tumbling sliced overhangs (frame-rate independent!)
        const debStep = dt * 60;
        for (let i = debris.length - 1; i >= 0; i--) {
          const d = debris[i];
          d.vy += 0.42 * debStep;
          d.sx += d.vx * debStep;
          d.sy += d.vy * debStep;
          d.rot += d.vrot * debStep;
          d.alpha -= 0.012 * debStep;
          if (d.sy > h + 160 || d.alpha <= 0) { debris.splice(i, 1); continue; }
          ctx.save();
          ctx.translate(d.sx, d.sy);
          ctx.rotate(d.rot);
          drawIsoBlock(-d.w / 2, -d.d / 2, d.w, d.d, 0, LAYER_H, d.hue, 0, 0, d.alpha, false);
          ctx.restore();
        }

        // HUD: Giant clean score + Altitude meter & Biome badge + Perfect Streak meter
        ctx.save();
        ctx.textAlign = 'center';
        ctx.shadowColor = 'rgba(0,0,0,0.38)';
        ctx.shadowBlur = 10;
        ctx.shadowOffsetY = 2;
        ctx.fillStyle = 'rgba(255,255,255,0.97)';
        ctx.font = '900 58px -apple-system, sans-serif';
        ctx.fillText(String(score), cx, 70);

        ctx.shadowBlur = 6;
        ctx.fillStyle = 'rgba(255,255,255,0.88)';
        ctx.font = '800 11.5px -apple-system, sans-serif';
        ctx.fillText(`${score * 10}m  ·  ${biome.name.toUpperCase()}${mode === 'wind' ? '  ·  WIND' : ''}`, cx, 92);
        ctx.restore();

        if (perfectStreak > 0 && !over) {
          const pips = Math.min(5, perfectStreak);
          const pillW = 128;
          ctx.fillStyle = 'rgba(0,0,0,0.34)';
          ctx.beginPath();
          ctx.roundRect(cx - pillW / 2, 102, pillW, 22, 11);
          ctx.fill();
          ctx.fillStyle = perfectStreak >= 5 ? '#fde047' : '#ffffff';
          ctx.font = '800 11px -apple-system, sans-serif';
          ctx.fillText(perfectStreak >= 5 ? `★ EXPAND STREAK ${perfectStreak}x` : `STREAK ${'●'.repeat(pips)}${'○'.repeat(5 - pips)}`, cx, 117);
        }

        // Altitude Zone Level-Up Banner
        if (zoneBanner) {
          zoneBanner.life -= dt * 0.55;
          if (zoneBanner.life <= 0) {
            zoneBanner = null;
          } else {
            const a = clamp(zoneBanner.life * 2.2, 0, 1);
            const yOff = (1 - Math.min(1, zoneBanner.life * 3)) * 8;
            ctx.save();
            ctx.globalAlpha = a;
            ctx.fillStyle = 'rgba(10,14,26,0.72)';
            ctx.beginPath();
            ctx.roundRect(cx - 118, 130 - yOff, 236, 28, 14);
            ctx.fill();
            ctx.strokeStyle = 'rgba(253,224,71,0.55)';
            ctx.lineWidth = 1.2;
            ctx.stroke();
            ctx.fillStyle = '#fde047';
            ctx.font = '800 11.5px -apple-system, sans-serif';
            ctx.fillText(`↑ ${zoneBanner.name.toUpperCase()}  ·  ${zoneBanner.altM}m`, cx, 148 - yOff);
            ctx.restore();
          }
        }

        juice.drawFX(ctx, w, h);
        ctx.restore();

        if (over) {
          ctx.fillStyle = 'rgba(6,8,16,0.72)';
          ctx.fillRect(0, 0, w, h);
          const bestVal = mode === 'wind' ? save.bestWind : save.bestClassic;
          ctx.textAlign = 'center';
          ctx.fillStyle = '#ffffff';
          ctx.font = '900 36px -apple-system, sans-serif';
          ctx.fillText(`Altitude ${score}`, cx, h / 2 - 22);
          ctx.fillStyle = '#fde047';
          ctx.font = '700 14px -apple-system, sans-serif';
          ctx.fillText(`${biome.name}  ·  Best ${bestVal}`, cx, h / 2 + 8);
          ctx.fillStyle = 'rgba(255,255,255,0.75)';
          ctx.font = '600 15px -apple-system, sans-serif';
          ctx.fillText('Tap anywhere to build again', cx, h / 2 + 44);
        }

        raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);

      return () => {
        cancelAnimationFrame(raf);
        canvas.removeEventListener('pointerdown', drop);
        window.removeEventListener('keydown', onKeyDown);
        cv.destroy();
      };
    },
  });

  /* ========================================================================
     8. SLICE STORM — Dojo Katana Slicer, Special Fruits & Unlockable Blades
     ======================================================================== */
  reg('offline-slice', {
    title: 'Slice Storm',
    sub: 'Dojo katana · slow-mo & blades',
    group: 'rhythm',
    accent: '#22d3ee',
    surface: 'dark',
    mount(api) {
      const cv = api.createCanvas();
      const { canvas, ctx } = cv;
      const juice = api.juice;

      const save = api.loadSave({
        totalSlices: 0,
        blade: 'steel',
        bestArcade: 0,
        bestZen: 0,
      });

      const BLADES = [
        { id: 'steel',  label: 'Steel',  unlock: 0,   perk: 'Balanced · 10% Crit',      core: '#ffffff', edge: '#cbd5e1', glow: '#94a3b8', dot: '#e2e8f0' },
        { id: 'plasma', label: 'Plasma', unlock: 30,  perk: 'Wide Arc · Chain Zap',     core: '#e0f2fe', edge: '#22d3ee', glow: '#06b6d4', dot: '#22d3ee' },
        { id: 'sakura', label: 'Sakura', unlock: 80,  perk: '+1.5s Slow-Mo · Floaty',   core: '#fff1f2', edge: '#fb7185', glow: '#f472b6', dot: '#f472b6' },
        { id: 'solar',  label: 'Solar',  unlock: 150, perk: 'Scorch Blitz +2 · 18% Crit', core: '#fef9c3', edge: '#f97316', glow: '#ef4444', dot: '#f97316' },
      ];

      let mode = 'arcade'; // 'arcade' | 'zen'
      let targets = [];
      let halves = [];
      let splatters = [];
      let trail = [];
      let petals = [];
      let score = 0;
      let lives = 3;
      let zenTimer = 60;
      let slowMoTimer = 0;
      let feverTimer = 0;
      let over = false;
      let spawnT = 0.45;
      let swiping = false;
      let lastPt = null;

      // Blitz combo accumulator
      let blitzCount = 0;
      let blitzTimer = 0;
      let blitzX = 0;
      let blitzY = 0;

      // Frenzy Pomegranate state
      let frenzyOrb = null;

      function currentBlade() {
        return BLADES.find((b) => b.id === save.blade) || BLADES[0];
      }

      function addSplatter(x, y, col, r) {
        const blobs = [];
        for (let i = 0; i < 6; i++) {
          const a = Math.random() * Math.PI * 2;
          const dist = r * (0.4 + Math.random() * 1.15);
          blobs.push({ ox: Math.cos(a) * dist, oy: Math.sin(a) * dist, rad: 4 + Math.random() * 9 });
        }
        splatters.push({ x, y, col, r: r * 0.72, blobs, alpha: 0.44 });
        if (splatters.length > 26) splatters.shift();
      }

      function reset() {
        targets = [];
        halves = [];
        splatters = [];
        trail = [];
        petals = [];
        frenzyOrb = null;
        score = 0;
        lives = 3;
        zenTimer = 60;
        slowMoTimer = 0;
        feverTimer = 0;
        over = false;
        spawnT = 0.35;
        blitzCount = 0;
        blitzTimer = 0;
        api.setScore(0, '0');
      }

      function spawnWave() {
        const difficulty = mode === 'zen' ? Math.min(1, (60 - zenTimer) / 55) : Math.min(1, score / 140);
        // Gentle opening: 1-2 fruits early, ramping smoothly up to 4-5 later (and juicy bursts during Golden Fever!)
        const minCount = feverTimer > 0 ? 3 : (score < 8 ? 1 : 2);
        const maxExtra = feverTimer > 0 ? 2 : (score < 8 ? 1 : Math.floor(1 + difficulty * 2.5));
        const count = minCount + Math.floor(Math.random() * (maxExtra + 1));

        const blade = currentBlade();
        const grav = blade.id === 'sakura' ? 0.175 : 0.195;
        let bombsInWave = 0;
        const usedX = [];

        for (let i = 0; i < count; i++) {
          const roll = Math.random();
          let kind = 'watermelon';
          // Fair bombs: never before score 12, never during Fever, max 1 per wave, well-separated from fruits
          if (mode === 'arcade' && feverTimer <= 0 && score >= 12 && bombsInWave === 0 && roll < 0.08 + difficulty * 0.06) {
            kind = 'bomb';
            bombsInWave++;
          } else if (mode === 'arcade' && lives < 3 && roll > 0.94) {
            kind = 'heart';
          } else if (roll > 0.92 && feverTimer <= 0.5 && score >= 10) {
            kind = 'starfruit';
          } else if (roll > 0.90 && !frenzyOrb && score >= 8) {
            kind = 'pomegranate';
          } else if (roll > 0.83 && slowMoTimer <= 0.5) {
            kind = 'ice';
          } else if (roll > 0.72) {
            kind = 'dragonfruit';
          } else if (roll > 0.38) {
            kind = 'lime';
          }

          // Space objects out horizontally so bombs never spawn overlapping a fruit
          let x = 56 + Math.random() * Math.max(40, cv.w - 112);
          for (let tries = 0; tries < 6; tries++) {
            const tooClose = usedX.some((ux) => Math.abs(ux - x) < (kind === 'bomb' ? 84 : 46));
            if (!tooClose) break;
            x = 56 + Math.random() * Math.max(40, cv.w - 112);
          }
          usedX.push(x);

          const vx = ((cv.w / 2 - x) / Math.max(220, cv.w)) * (2.4 + Math.random() * 1.8) + (Math.random() - 0.5) * 0.9;
          const peakH = cv.h * (0.60 + Math.random() * 0.20);
          const vy = -Math.sqrt(2 * grav * peakH);

          const radiusMap = { watermelon: 32, dragonfruit: 28, lime: 25, ice: 27, pomegranate: 29, starfruit: 28, heart: 26, bomb: 24 };
          const juiceMap = { watermelon: '#ef4444', dragonfruit: '#f472b6', lime: '#84cc16', ice: '#38bdf8', pomegranate: '#be123c', starfruit: '#facc15', heart: '#fb7185', bomb: '#f97316' };

          targets.push({
            kind,
            x,
            y: cv.h + 36 + i * 24,
            vx,
            vy,
            grav,
            r: radiusMap[kind],
            juiceCol: juiceMap[kind],
            rot: Math.random() * Math.PI * 2,
            vrot: (Math.random() - 0.5) * 0.08,
            sliced: false,
            sparkT: Math.random() * 10,
          });
        }
      }

      function flushBlitz() {
        if (blitzCount >= 3) {
          const blade = currentBlade();
          const solarBonus = blade.id === 'solar' ? 2 : 0;
          const feverMult = feverTimer > 0 ? 2 : 1;
          const bonus = (blitzCount * 2 + solarBonus) * feverMult;
          score += bonus;
          api.setScore(score, String(score));
          juice.hitstop(45);
          juice.shake(7.5, 0.85);
          juice.flash('#fde047', 0.16);
          juice.popup(clamp(blitzX, 74, cv.w - 74), clamp(blitzY - 18, 60, cv.h - 80), `${blitzCount}x BLITZ! +${bonus}`, '#fde047', 22);
          api.sfx.fanfare(0);
        }
        blitzCount = 0;
        blitzTimer = 0;
      }

      function sliceFruitTarget(t, slashAngle, speed, isChain) {
        t.sliced = true;
        const blade = currentBlade();
        const pan = clamp((t.x / cv.w) * 1.6 - 0.8, -0.8, 0.8);
        const feverMult = feverTimer > 0 ? 2 : 1;

        if (t.kind === 'pomegranate') {
          frenzyOrb = {
            x: clamp(t.x, 70, cv.w - 70),
            y: clamp(t.y, 90, cv.h * 0.56),
            r: 38,
            timer: 2.5,
            hits: 1,
            hitCooldown: 0.065,
            scale: 1.28,
          };
          score += 2 * feverMult;
          save.totalSlices++;
          api.setScore(score, String(score));
          api.sfx.katanaSlash(4, pan);
          juice.popup(frenzyOrb.x, frenzyOrb.y - 44, 'FRENZY! SLASH FAST!', '#fb7185', 19);
          juice.flash('#fb7185', 0.16);
          return;
        }

        if (t.kind === 'starfruit') {
          feverTimer = 5.5;
          score += 4;
          save.totalSlices++;
          api.setScore(score, String(score));
          api.sfx.fanfare(0);
          juice.flash('#fde047', 0.24);
          juice.burst(t.x, t.y, ['#fde047', '#f59e0b', '#ffffff'], 24, { speed: 6, grav: 0.1, size: 4.5 });
          juice.popup(t.x, t.y - 24, 'GOLDEN FEVER 2x!', '#fde047', 20);
          addSplatter(t.x, t.y, '#facc15', t.r);
          return;
        }

        if (t.kind === 'heart') {
          lives = Math.min(3, lives + 1);
          score += 2;
          save.totalSlices++;
          api.setScore(score, String(score));
          api.sfx.playInstrument(81, { patch: 'celesta', dur: 0.55, vol: 0.2, pan });
          juice.flash('#fb7185', 0.18);
          juice.burst(t.x, t.y, ['#fb7185', '#fda4af', '#ffffff'], 18, { speed: 5, grav: 0.08, size: 4 });
          juice.popup(t.x, t.y - 24, '+1 LIFE ♥', '#fda4af', 19);
          addSplatter(t.x, t.y, '#fb7185', t.r);
          return;
        }

        // Regular / Special Fruit Slice + Critical Slice chance!
        const critChance = blade.id === 'solar' ? 0.18 : 0.10;
        const isCrit = !isChain && speed > 18 && Math.random() < critChance;
        const basePts = t.kind === 'dragonfruit' ? 3 : 1;
        const pts = (basePts + (isCrit ? 4 : 0)) * feverMult;
        score += pts;
        save.totalSlices++;
        blitzCount++;
        blitzTimer = 0.22;
        blitzX = t.x;
        blitzY = t.y;

        if (t.kind === 'ice') {
          slowMoTimer = blade.id === 'sakura' ? 5.8 : 4.3;
          juice.flash('#38bdf8', 0.25);
          juice.popup(t.x, t.y - 24, 'BULLET-TIME!', '#7dd3fc', 20);
          api.sfx.playInstrument(84, { patch: 'celesta', dur: 0.7, vol: 0.22, pan });
          api.sfx.playInstrument(79, { patch: 'celesta', when: api.sfx.now() + 0.06, dur: 0.7, vol: 0.18, pan });
        } else if (isCrit) {
          juice.popup(t.x, t.y - 24, `CRIT! +${pts}`, '#fde047', 19);
          juice.flash('#fde047', 0.12);
        } else if (t.kind === 'dragonfruit') {
          juice.popup(t.x, t.y - 22, `+${pts} GOLDEN!`, '#fde047', 17);
        } else if (isChain) {
          juice.popup(t.x, t.y - 18, `ZAP! +${pts}`, '#22d3ee', 15);
        }

        api.sfx.katanaSlash(blitzCount, pan);
        api.setScore(score, String(score));
        addSplatter(t.x, t.y, t.juiceCol, t.r);
        juice.burst(t.x, t.y, [t.juiceCol, '#ffffff'], 14, { speed: 5.0, grav: 0.16, size: 3.8 });

        const nx = -Math.sin(slashAngle);
        const ny = Math.cos(slashAngle);
        halves.push(
          { x: t.x, y: t.y, vx: t.vx + nx * 2.6, vy: t.vy + ny * 2.6 - 1.0, r: t.r, kind: t.kind, side: -1, rot: slashAngle, vrot: -0.09 },
          { x: t.x, y: t.y, vx: t.vx - nx * 2.6, vy: t.vy - ny * 2.6 - 1.0, r: t.r, kind: t.kind, side: 1, rot: slashAngle, vrot: 0.09 }
        );

        // Plasma Blade Passive: chain-lightning to 1 nearby unsliced fruit (never hits bombs!)
        if (!isChain && blade.id === 'plasma') {
          for (const other of targets) {
            if (!other.sliced && other.kind !== 'bomb' && Math.hypot(other.x - t.x, other.y - t.y) < 125) {
              sliceFruitTarget(other, slashAngle, 0, true);
              break;
            }
          }
        }
      }

      function sliceSegment(x1, y1, x2, y2) {
        if (over) return;
        const blade = currentBlade();
        const slashAngle = Math.atan2(y2 - y1, x2 - x1);
        const speed = Math.hypot(x2 - x1, y2 - y1);
        const reachBonus = blade.id === 'plasma' ? 22 : 14;

        // Check active Frenzy Pomegranate first (multi-slice hits!)
        if (frenzyOrb) {
          const d = distToSegment(frenzyOrb.x, frenzyOrb.y, x1, y1, x2, y2);
          if (d < frenzyOrb.r + 18 && frenzyOrb.hitCooldown <= 0 && speed > 3) {
            frenzyOrb.hitCooldown = 0.06;
            frenzyOrb.hits++;
            frenzyOrb.scale = 1.24;
            score += feverTimer > 0 ? 4 : 2;
            save.totalSlices++;
            api.setScore(score, String(score));
            const pan = clamp((frenzyOrb.x / cv.w) * 1.6 - 0.8, -0.8, 0.8);
            api.sfx.katanaSlash(frenzyOrb.hits, pan);
            juice.burst(frenzyOrb.x, frenzyOrb.y, ['#fb7185', '#be123c', '#fde047'], 10, { speed: 5.5, grav: 0.14, size: 3.6 });
            juice.shake(3.2, 0.82);
            juice.popup(frenzyOrb.x + (Math.random() - 0.5) * 40, frenzyOrb.y - 34, `FRENZY ${frenzyOrb.hits}!`, '#fda4af', 17);
            addSplatter(frenzyOrb.x + (Math.random() - 0.5) * 30, frenzyOrb.y + (Math.random() - 0.5) * 30, '#be123c', 22);
          }
        }

        for (const t of targets) {
          if (t.sliced) continue;
          const d = distToSegment(t.x, t.y, x1, y1, x2, y2);
          // Forgiving tighter bomb hitbox (0.72x radius) vs generous fruit hitbox (r + reachBonus)!
          const hitRadius = t.kind === 'bomb' ? t.r * 0.72 : t.r + reachBonus;
          if (d < hitRadius) {
            if (t.kind === 'bomb') {
              t.sliced = true;
              lives--;
              blitzCount = 0;
              juice.hitstop(75);
              juice.shake(14, 0.86);
              juice.flash('#f97316', 0.42);
              juice.burst(t.x, t.y, ['#f97316', '#fde047', '#ef4444', '#ffffff'], 34, { speed: 7.2, grav: 0.12, size: 5.2 });
              api.sfx.explosion(true);
              if (lives <= 0) {
                over = true;
                saveProgress();
              } else {
                juice.popup(t.x, t.y - 24, 'BOMB! -1 LIFE', '#f87171', 19);
                // Knock away other active bombs so a single swipe never double-hits
                for (const b of targets) {
                  if (b.kind === 'bomb') b.sliced = true;
                }
              }
              return;
            }
            sliceFruitTarget(t, slashAngle, speed, false);
          }
        }
      }

      function saveProgress() {
        if (mode === 'arcade' && score > save.bestArcade) save.bestArcade = score;
        if (mode === 'zen' && score > save.bestZen) save.bestZen = score;
        api.writeSave(save);
        syncControls();
      }

      function drawTarget(t, now) {
        ctx.save();
        ctx.translate(t.x, t.y);
        ctx.rotate(t.rot);

        // Soft dojo drop shadow
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.beginPath();
        ctx.arc(4, 7, t.r, 0, Math.PI * 2);
        ctx.fill();

        if (t.kind === 'watermelon') {
          ctx.fillStyle = '#15803d';
          ctx.beginPath(); ctx.arc(0, 0, t.r, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#052e16'; ctx.lineWidth = 3.5;
          for (let s = -2; s <= 2; s++) {
            ctx.beginPath();
            ctx.ellipse(s * 8, 0, 5, t.r * 0.9, 0, -Math.PI * 0.45, Math.PI * 0.45);
            ctx.stroke();
          }
          ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(0, 0, t.r - 1, 0, Math.PI * 2); ctx.stroke();
        } else if (t.kind === 'dragonfruit') {
          ctx.shadowColor = '#facc15'; ctx.shadowBlur = 16;
          const dg = ctx.createRadialGradient(-6, -6, 3, 0, 0, t.r);
          dg.addColorStop(0, '#fde047');
          dg.addColorStop(0.55, '#ec4899');
          dg.addColorStop(1, '#9d174d');
          ctx.fillStyle = dg;
          ctx.beginPath(); ctx.arc(0, 0, t.r, 0, Math.PI * 2); ctx.fill();
          ctx.shadowBlur = 0;
          ctx.fillStyle = '#a3e635';
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            ctx.beginPath();
            ctx.arc(Math.cos(a) * (t.r - 2), Math.sin(a) * (t.r - 2), 4.5, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (t.kind === 'starfruit') {
          ctx.shadowColor = '#fde047'; ctx.shadowBlur = 20;
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          for (let i = 0; i < 10; i++) {
            const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
            const rr = i % 2 === 0 ? t.r + 3 : t.r * 0.52;
            if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
            else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
          }
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = '#fef9c3'; ctx.lineWidth = 2; ctx.stroke();
          ctx.shadowBlur = 0;
        } else if (t.kind === 'heart') {
          ctx.shadowColor = '#fb7185'; ctx.shadowBlur = 16;
          ctx.fillStyle = '#f43f5e';
          ctx.beginPath();
          ctx.moveTo(0, t.r * 0.72);
          ctx.bezierCurveTo(-t.r * 1.15, t.r * 0.1, -t.r * 0.95, -t.r * 0.95, 0, -t.r * 0.35);
          ctx.bezierCurveTo(t.r * 0.95, -t.r * 0.95, t.r * 1.15, t.r * 0.1, 0, t.r * 0.72);
          ctx.fill();
          ctx.strokeStyle = '#ffe4e6'; ctx.lineWidth = 2; ctx.stroke();
          ctx.shadowBlur = 0;
        } else if (t.kind === 'lime') {
          ctx.fillStyle = '#4d7c0f';
          ctx.beginPath(); ctx.arc(0, 0, t.r, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#bef264';
          ctx.beginPath(); ctx.arc(0, 0, t.r - 3, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#84cc16';
          ctx.beginPath(); ctx.arc(0, 0, t.r - 6, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#ecfccb'; ctx.lineWidth = 1.6;
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * (t.r - 6), Math.sin(a) * (t.r - 6)); ctx.stroke();
          }
        } else if (t.kind === 'ice') {
          ctx.shadowColor = '#38bdf8'; ctx.shadowBlur = 18;
          ctx.fillStyle = '#bae6fd';
          ctx.beginPath();
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            const rr = i % 2 === 0 ? t.r + 3 : t.r * 0.72;
            if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
            else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
          }
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
          ctx.shadowBlur = 0;
        } else if (t.kind === 'pomegranate') {
          ctx.shadowColor = '#f43f5e'; ctx.shadowBlur = 18;
          const pg = ctx.createRadialGradient(-7, -7, 3, 0, 0, t.r);
          pg.addColorStop(0, '#fb7185');
          pg.addColorStop(0.6, '#be123c');
          pg.addColorStop(1, '#4c0519');
          ctx.fillStyle = pg;
          ctx.beginPath(); ctx.arc(0, 0, t.r, 0, Math.PI * 2); ctx.fill();
          ctx.shadowBlur = 0;
          ctx.fillStyle = '#fda4af';
          ctx.beginPath();
          ctx.moveTo(-8, -t.r + 3); ctx.lineTo(-5, -t.r - 7); ctx.lineTo(0, -t.r - 2); ctx.lineTo(5, -t.r - 7); ctx.lineTo(8, -t.r + 3);
          ctx.closePath(); ctx.fill();
        } else if (t.kind === 'bomb') {
          const bg = ctx.createRadialGradient(-7, -7, 3, 0, 0, t.r);
          bg.addColorStop(0, '#475569');
          bg.addColorStop(0.65, '#1e293b');
          bg.addColorStop(1, '#090d16');
          ctx.fillStyle = bg;
          ctx.beginPath(); ctx.arc(0, 0, t.r, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2.6; ctx.stroke();

          ctx.strokeStyle = '#f87171'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(-8, -8); ctx.lineTo(8, 8); ctx.moveTo(8, -8); ctx.lineTo(-8, 8); ctx.stroke();

          ctx.strokeStyle = '#d6d3d1'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(0, -t.r); ctx.quadraticCurveTo(8, -t.r - 10, 14, -t.r - 13); ctx.stroke();
          const pulse = 5 + Math.sin(now * 0.04 + t.sparkT) * 3;
          ctx.fillStyle = '#fde047';
          ctx.beginPath(); ctx.arc(15, -t.r - 14, pulse, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#f97316';
          ctx.beginPath(); ctx.arc(15 + (Math.random() - 0.5) * 10, -t.r - 14 + (Math.random() - 0.5) * 10, 2.5, 0, Math.PI * 2); ctx.fill();
        }

        if (t.kind !== 'bomb' && t.kind !== 'ice' && t.kind !== 'starfruit' && t.kind !== 'heart') {
          ctx.fillStyle = 'rgba(255,255,255,0.32)';
          ctx.beginPath();
          ctx.ellipse(-t.r * 0.32, -t.r * 0.34, t.r * 0.28, t.r * 0.16, -0.6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      function drawHalf(h) {
        ctx.save();
        ctx.translate(h.x, h.y);
        ctx.rotate(h.rot);
        ctx.beginPath();
        ctx.arc(0, 0, h.r, h.side < 0 ? 0 : Math.PI, h.side < 0 ? Math.PI : Math.PI * 2);
        ctx.closePath();

        if (h.kind === 'watermelon') {
          ctx.fillStyle = '#15803d'; ctx.fill();
          ctx.save(); ctx.clip();
          ctx.fillStyle = '#ecfccb';
          ctx.beginPath(); ctx.arc(0, 0, h.r - 3, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ef4444';
          ctx.beginPath(); ctx.arc(0, 0, h.r - 6, 0, Math.PI * 2); ctx.fill();
          // Black seeds
          ctx.fillStyle = '#0f172a';
          for (let s = -2; s <= 2; s++) {
            ctx.beginPath();
            ctx.ellipse(s * 7, h.side < 0 ? 11 : -11, 2, 3.5, 0, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        } else if (h.kind === 'dragonfruit') {
          ctx.fillStyle = '#db2777'; ctx.fill();
          ctx.save(); ctx.clip();
          ctx.fillStyle = '#fdf2f8';
          ctx.beginPath(); ctx.arc(0, 0, h.r - 4, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#1e293b';
          for (let i = 0; i < 6; i++) {
            ctx.beginPath(); ctx.arc((i - 2.5) * 6, h.side < 0 ? 8 : -8, 1.5, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
        } else if (h.kind === 'lime') {
          ctx.fillStyle = '#65a30d'; ctx.fill();
          ctx.save(); ctx.clip();
          ctx.fillStyle = '#bef264';
          ctx.beginPath(); ctx.arc(0, 0, h.r - 3, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        } else {
          ctx.fillStyle = h.kind === 'ice' ? '#7dd3fc' : '#be123c';
          ctx.fill();
        }
        ctx.restore();
      }

      function pt(e) {
        const r = canvas.getBoundingClientRect();
        return { x: e.clientX - r.left, y: e.clientY - r.top };
      }

      function onDown(e) {
        if (over) { reset(); return; }
        swiping = true;
        const p = pt(e);
        lastPt = p;
        trail = [{ x: p.x, y: p.y, life: 1 }];
        sliceSegment(p.x, p.y, p.x + 1, p.y + 1);
      }

      function onMove(e) {
        if (!swiping) return;
        const p = pt(e);
        const blade = currentBlade();
        if (lastPt) {
          sliceSegment(lastPt.x, lastPt.y, p.x, p.y);
          // Blade trail particle VFX
          if (blade.id === 'sakura' && Math.random() < 0.45) {
            petals.push({ x: p.x, y: p.y, vx: (Math.random() - 0.5) * 2.4, vy: 0.8 + Math.random() * 1.4, rot: Math.random() * 6, life: 1, col: '#fda4af' });
          } else if (blade.id === 'solar' && Math.random() < 0.55) {
            petals.push({ x: p.x, y: p.y, vx: (Math.random() - 0.5) * 3, vy: -1.5 - Math.random() * 2, rot: 0, life: 1, col: Math.random() < 0.5 ? '#fde047' : '#f97316', ember: true });
          } else if (blade.id === 'plasma' && Math.random() < 0.45) {
            petals.push({ x: p.x, y: p.y, vx: (Math.random() - 0.5) * 4, vy: (Math.random() - 0.5) * 4, rot: 0, life: 0.8, col: '#22d3ee', ember: true });
          }
        }
        lastPt = p;
        trail.push({ x: p.x, y: p.y, life: 1 });
        if (trail.length > 20) trail.shift();
      }

      function onUp() {
        swiping = false;
        lastPt = null;
      }

      canvas.addEventListener('pointerdown', onDown);
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);

      function syncControls() {
        const items = [
          { label: 'Arcade', color: '#f43f5e', active: mode === 'arcade', radioGroup: 'sl-mode', onClick: () => { mode = 'arcade'; reset(); } },
          { label: 'Zen 60s', color: '#34d399', active: mode === 'zen', radioGroup: 'sl-mode', onClick: () => { mode = 'zen'; reset(); } },
          { sep: true },
        ];
        BLADES.forEach((b) => {
          const unlocked = save.totalSlices >= b.unlock;
          items.push({
            label: unlocked ? b.label : `${b.label} (${b.unlock})`,
            color: unlocked ? b.dot : '#475569',
            active: save.blade === b.id,
            onClick: () => {
              if (!unlocked) {
                juice.popup(cv.w / 2, cv.h * 0.45, `Slice ${b.unlock - save.totalSlices} more to unlock ${b.label}!`, '#fde047', 15);
                return;
              }
              save.blade = b.id;
              api.writeSave(save);
              syncControls();
            },
          });
        });
        api.setControls(items);
      }

      syncControls();
      api.onReset(reset);
      reset();

      let raf = 0;
      let lastT = performance.now();

      function frame(now) {
        const dtMs = Math.min(50, now - lastT);
        const dt = dtMs / 1000;
        const step60 = dt * 60;
        lastT = now;
        const frozen = juice.step(dtMs);

        const w = cv.w, h = cv.h;
        const timeScale = slowMoTimer > 0 ? 0.44 : 1.0;

        if (!over && !frozen) {
          if (slowMoTimer > 0) slowMoTimer = Math.max(0, slowMoTimer - dt);
          if (feverTimer > 0) feverTimer = Math.max(0, feverTimer - dt);
          if (blitzTimer > 0) {
            blitzTimer -= dt;
            if (blitzTimer <= 0) flushBlitz();
          }

          if (mode === 'zen') {
            zenTimer -= dt;
            if (zenTimer <= 0) {
              zenTimer = 0;
              over = true;
              api.sfx.fanfare(1);
              saveProgress();
            }
          }

          // Frenzy Pomegranate timer
          if (frenzyOrb) {
            frenzyOrb.timer -= dt;
            frenzyOrb.hitCooldown = Math.max(0, frenzyOrb.hitCooldown - dt);
            frenzyOrb.scale += (1 - frenzyOrb.scale) * Math.min(1, 0.2 * step60);
            if (frenzyOrb.timer <= 0) {
              juice.burst(frenzyOrb.x, frenzyOrb.y, ['#fb7185', '#fde047', '#ffffff'], 32, { speed: 7, grav: 0.14, size: 4.8 });
              juice.shake(9, 0.85);
              juice.flash('#fb7185', 0.22);
              juice.popup(frenzyOrb.x, frenzyOrb.y, `BURST! +${frenzyOrb.hits}`, '#fde047', 22);
              score += frenzyOrb.hits;
              api.setScore(score, String(score));
              api.sfx.explosion(false);
              frenzyOrb = null;
            }
          }

          spawnT -= dt * timeScale;
          if (spawnT <= 0 && !frenzyOrb) {
            spawnWave();
            spawnT = feverTimer > 0 ? 0.62 : Math.max(0.88, 1.64 - score * 0.005);
          }

          for (let i = targets.length - 1; i >= 0; i--) {
            const t = targets[i];
            t.vy += (t.grav || 0.195) * timeScale * step60;
            t.x += t.vx * timeScale * step60;
            t.y += t.vy * timeScale * step60;
            t.rot += t.vrot * timeScale * step60;
            if (t.sliced) { targets.splice(i, 1); continue; }
            if (t.y > h + 65 && t.vy > 0) {
              const isBonus = t.kind === 'bomb' || t.kind === 'ice' || t.kind === 'pomegranate' || t.kind === 'starfruit' || t.kind === 'heart';
              if (mode === 'arcade' && !isBonus) {
                lives--;
                juice.shake(7, 0.85);
                juice.flash('#ef4444', 0.2);
                juice.popup(clamp(t.x, 50, w - 50), h - 36, 'MISSED!', '#f87171', 16);
                api.sfx.fail();
                if (lives <= 0) {
                  over = true;
                  saveProgress();
                }
              }
              targets.splice(i, 1);
            }
          }
        }

        // --- RENDER WARM DARK DOJO WOOD BACKDROP ---
        ctx.save();
        juice.applyCamera(ctx);

        const woodBg = ctx.createLinearGradient(0, 0, 0, h);
        woodBg.addColorStop(0, '#241811');
        woodBg.addColorStop(0.5, '#19100b');
        woodBg.addColorStop(1, '#120b08');
        ctx.fillStyle = woodBg;
        ctx.fillRect(0, 0, w, h);

        // Procedural dojo wood planks
        const plankH = 68;
        ctx.strokeStyle = 'rgba(0,0,0,0.34)';
        ctx.lineWidth = 2;
        for (let y = plankH; y < h; y += plankH) {
          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
          ctx.strokeStyle = 'rgba(255,215,175,0.035)';
          ctx.beginPath(); ctx.moveTo(0, y + 2); ctx.lineTo(w, y + 2); ctx.stroke();
          ctx.strokeStyle = 'rgba(0,0,0,0.34)';
        }

        // Warm dojo center lantern vignette
        const vig = ctx.createRadialGradient(w / 2, h * 0.45, 30, w / 2, h * 0.45, Math.max(w, h) * 0.72);
        vig.addColorStop(0, feverTimer > 0 ? 'rgba(250,204,21,0.16)' : 'rgba(251,191,36,0.08)');
        vig.addColorStop(1, 'rgba(0,0,0,0.45)');
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, w, h);

        // Translucent fading juice splatter stains on the dojo wood
        for (let i = splatters.length - 1; i >= 0; i--) {
          const sp = splatters[i];
          sp.alpha -= dt * 0.065;
          if (sp.alpha <= 0.01) { splatters.splice(i, 1); continue; }
          ctx.save();
          ctx.globalAlpha = sp.alpha;
          ctx.fillStyle = sp.col;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
          for (const b of sp.blobs) {
            ctx.moveTo(sp.x + b.ox + b.rad, sp.y + b.oy);
            ctx.arc(sp.x + b.ox, sp.y + b.oy, b.rad, 0, Math.PI * 2);
          }
          ctx.fill();
          ctx.restore();
        }

        // Golden Fever vignette overlay
        if (feverTimer > 0) {
          const fv = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.28, w / 2, h / 2, Math.max(w, h) * 0.74);
          fv.addColorStop(0, 'rgba(250,204,21,0)');
          fv.addColorStop(1, `rgba(250,204,21,${Math.min(0.24, feverTimer * 0.09)})`);
          ctx.fillStyle = fv;
          ctx.fillRect(0, 0, w, h);
        }

        // Frosty Bullet-Time slow-mo overlay
        if (slowMoTimer > 0) {
          const frost = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.max(w, h) * 0.7);
          frost.addColorStop(0, 'rgba(56,189,248,0)');
          frost.addColorStop(1, `rgba(56,189,248,${Math.min(0.28, slowMoTimer * 0.14)})`);
          ctx.fillStyle = frost;
          ctx.fillRect(0, 0, w, h);
        }

        // Active targets
        for (const t of targets) drawTarget(t, now);

        // Frenzy Pomegranate center lock
        if (frenzyOrb) {
          ctx.save();
          ctx.translate(frenzyOrb.x, frenzyOrb.y);
          ctx.scale(frenzyOrb.scale, frenzyOrb.scale);
          ctx.strokeStyle = '#fda4af';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(0, 0, frenzyOrb.r + 12, -Math.PI / 2, -Math.PI / 2 + (frenzyOrb.timer / 2.5) * Math.PI * 2);
          ctx.stroke();
          drawTarget({ x: 0, y: 0, r: frenzyOrb.r, kind: 'pomegranate', rot: now * 0.004, sparkT: 0 }, now);
          ctx.restore();
        }

        // Sliced flying halves
        for (let i = halves.length - 1; i >= 0; i--) {
          const hf = halves[i];
          if (!frozen) {
            hf.vy += 0.26 * timeScale * step60;
            hf.x += hf.vx * timeScale * step60;
            hf.y += hf.vy * timeScale * step60;
            hf.rot += hf.vrot * timeScale * step60;
          }
          drawHalf(hf);
          if (hf.y > h + 70) halves.splice(i, 1);
        }

        // Blade special particles (petals / embers / plasma sparks)
        for (let i = petals.length - 1; i >= 0; i--) {
          const p = petals[i];
          p.x += p.vx * step60;
          p.y += p.vy * step60;
          p.rot += 0.12 * step60;
          p.life -= 0.035 * step60;
          if (p.life <= 0) { petals.splice(i, 1); continue; }
          ctx.save();
          ctx.globalAlpha = p.life;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.col;
          if (p.ember) {
            ctx.beginPath(); ctx.arc(0, 0, 3 * p.life, 0, Math.PI * 2); ctx.fill();
          } else {
            ctx.beginPath(); ctx.ellipse(0, 0, 5.5, 3, 0, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
        }

        // Glowing tapered Katana blade trail
        const blade = currentBlade();
        for (let i = trail.length - 1; i >= 0; i--) {
          trail[i].life -= 0.085 * step60;
          if (trail[i].life <= 0) trail.splice(i, 1);
        }
        if (trail.length > 1) {
          ctx.save();
          ctx.lineCap = 'round';
          ctx.shadowColor = blade.glow;
          ctx.shadowBlur = 14;
          for (let i = 1; i < trail.length; i++) {
            const lf = trail[i].life;
            ctx.strokeStyle = blade.edge;
            ctx.globalAlpha = lf * 0.9;
            ctx.lineWidth = lf * 11;
            ctx.beginPath();
            ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
            ctx.lineTo(trail[i].x, trail[i].y);
            ctx.stroke();

            ctx.strokeStyle = blade.core;
            ctx.globalAlpha = lf;
            ctx.lineWidth = lf * 4.5;
            ctx.beginPath();
            ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
            ctx.lineTo(trail[i].x, trail[i].y);
            ctx.stroke();
          }
          ctx.restore();
        }

        // Top HUD
        ctx.textAlign = 'left';
        if (mode === 'arcade') {
          ctx.font = '800 18px -apple-system, sans-serif';
          for (let i = 0; i < 3; i++) {
            ctx.fillStyle = i < lives ? '#f43f5e' : 'rgba(255,255,255,0.2)';
            ctx.fillText('♥', 16 + i * 22, 30);
          }
        } else {
          ctx.fillStyle = zenTimer <= 10 ? '#f43f5e' : '#34d399';
          ctx.font = '800 18px -apple-system, sans-serif';
          ctx.fillText(`${Math.ceil(zenTimer)}s`, 16, 30);
        }

        ctx.textAlign = 'right';
        ctx.fillStyle = 'rgba(255,255,255,0.58)';
        ctx.font = '700 11px -apple-system, sans-serif';
        ctx.fillText(`${blade.label.toUpperCase()} · ${blade.perk}`, w - 14, 24);
        let hudY = 40;
        if (feverTimer > 0) {
          ctx.fillStyle = '#fde047';
          ctx.fillText(`FEVER 2x · ${feverTimer.toFixed(1)}s`, w - 14, hudY);
          hudY += 15;
        }
        if (slowMoTimer > 0) {
          ctx.fillStyle = '#7dd3fc';
          ctx.fillText(`SLOW-MO ${slowMoTimer.toFixed(1)}s`, w - 14, hudY);
        }

        juice.drawFX(ctx, w, h);
        ctx.restore();

        if (over) {
          ctx.fillStyle = 'rgba(12,8,6,0.8)';
          ctx.fillRect(0, 0, w, h);
          const bestVal = mode === 'zen' ? save.bestZen : save.bestArcade;
          ctx.textAlign = 'center';
          ctx.fillStyle = '#ffffff';
          ctx.font = '900 36px -apple-system, sans-serif';
          ctx.fillText(`Score ${score}`, w / 2, h / 2 - 20);
          ctx.fillStyle = '#fde047';
          ctx.font = '700 14px -apple-system, sans-serif';
          ctx.fillText(`${mode === 'zen' ? 'Zen 60s' : 'Arcade'} Best ${bestVal}  ·  ${save.totalSlices} Total Slices`, w / 2, h / 2 + 10);
          ctx.fillStyle = 'rgba(255,255,255,0.72)';
          ctx.font = '600 15px -apple-system, sans-serif';
          ctx.fillText('Tap anywhere to slice again', w / 2, h / 2 + 44);
        }

        raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);

      return () => {
        cancelAnimationFrame(raf);
        canvas.removeEventListener('pointerdown', onDown);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        cv.destroy();
      };
    },
  });

  /* ========================================================================
     9. ORBITAL PULSE — Multi-Ring Cosmic Observatory Timing Game
     ======================================================================== */
  reg('offline-orbit', {
    title: 'Orbital Pulse',
    sub: '3-ring orbits, gates & fever warp',
    group: 'rhythm',
    accent: '#facc15',
    surface: 'dark',
    mount(api) {
      const cv = api.createCanvas();
      const { canvas, ctx } = cv;
      const juice = api.juice;
      const save = api.loadSave({ bests: {} });

      const CHAPTERS = [
        { id: 'chill',     label: 'Chill',     baseSpd: 1.65, span: 0.76, drift: 0.0,  accent: '#38bdf8', glow: '#0ea5e9' },
        { id: 'pulse',     label: 'Pulse',     baseSpd: 2.15, span: 0.64, drift: 0.18, accent: '#facc15', glow: '#f59e0b' },
        { id: 'supernova', label: 'Supernova', baseSpd: 2.65, span: 0.54, drift: 0.40, accent: '#f43f5e', glow: '#fb923c' },
      ];

      // Ambient 4-chord evolving progression (Cmaj9 -> Am9 -> Fmaj9 -> G13)
      const PROGRESSION = [
        [60, 64, 67, 71, 74],
        [57, 60, 64, 67, 71],
        [53, 57, 60, 64, 67],
        [55, 59, 62, 65, 69],
      ];

      let chapIdx = 0;
      let angle = 0;
      let dir = 1;
      let ringIdx = 1; // 0 = Inner, 1 = Middle, 2 = Outer
      let visualRing = 1;
      let speed = 1.65;
      let score = 0;
      let streak = 0;
      let shields = 1; // Start with 1 Orbital Shield; recharge +1 every 5 streak (max 2)
      let shieldCharge = 0;
      let over = false;
      let pulsarPulse = 0;
      let cometTrail = [];
      let stardust = [];

      // Active target: type 'lock' | 'twin' | 'transfer'
      let target = null;

      const bgStars = Array.from({ length: 76 }, () => ({
        a: Math.random() * Math.PI * 2,
        d: 0.18 + Math.random() * 0.92,
        r: 0.7 + Math.random() * 1.5,
        tw: Math.random() * Math.PI * 2,
      }));

      function normA(a) {
        return ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      }
      function angDiff(a, b) {
        let d = (a - b + Math.PI * 3) % (Math.PI * 2) - Math.PI;
        return Math.abs(d);
      }

      function spawnStardust(forRing) {
        stardust = [];
        for (let i = 0; i < 4; i++) {
          const r = Math.floor(Math.random() * 3);
          stardust.push({
            ring: i === 0 ? forRing : r,
            angle: Math.random() * Math.PI * 2,
            collected: false,
            pulse: Math.random() * 6,
          });
        }
      }

      function spawnNextTarget() {
        const ch = CHAPTERS[chapIdx];
        const feverMult = streak >= 8 ? 1.12 : 1.0;
        speed = Math.min(3.9, (ch.baseSpd + score * 0.015) * feverMult);
        const span = Math.max(0.38, ch.span - score * 0.0024);

        const roll = Math.random();
        const ahead = 1.45 + Math.random() * 2.0;
        const a1 = normA(angle + dir * ahead);

        if (score >= 4 && roll < 0.28) {
          // Orbit Transfer Gate to an adjacent ring
          const choices = ringIdx === 0 ? [1] : ringIdx === 2 ? [1] : [0, 2];
          const destRing = choices[Math.floor(Math.random() * choices.length)];
          target = {
            type: 'transfer',
            angle: a1,
            span: span * 1.12,
            destRing,
            drift: 0,
          };
        } else if (score >= 3 && roll < 0.54) {
          // Twin Pulse Nodes (hit node 1, then quick sequential node 2!)
          const gap = 0.74 + Math.random() * 0.34;
          target = {
            type: 'twin',
            angle: a1,
            angle2: normA(a1 + dir * gap),
            span: span * 0.96,
            stage: 0, // 0 = first node, 1 = second node
            drift: ch.drift * 0.35,
          };
        } else {
          // Classic Golden Lock Arc
          target = {
            type: 'lock',
            angle: a1,
            span,
            drift: score >= 6 ? ch.drift * (Math.random() < 0.5 ? 1 : -1) : 0,
          };
        }
      }

      function playHarmonicLock(isTransfer, isPerfect) {
        const chord = PROGRESSION[Math.floor(streak / 3) % PROGRESSION.length];
        const noteIdx = streak % chord.length;
        const octBoost = streak >= 10 ? 12 : 0;
        const m = chord[noteIdx] + octBoost;
        const now = api.sfx.now();
        api.sfx.playInstrument(m, { patch: isTransfer ? 'celesta' : 'rhodes', when: now, dur: 0.46, vol: 0.19, pan: Math.cos(angle) * 0.5 });
        if (isPerfect || isTransfer) {
          api.sfx.playInstrument(chord[(noteIdx + 2) % chord.length] + 12, { patch: 'celesta', when: now + 0.04, dur: 0.52, vol: 0.13, pan: -Math.cos(angle) * 0.4 });
        }
      }

      function reset() {
        angle = 0;
        dir = 1;
        ringIdx = 1;
        visualRing = 1;
        score = 0;
        streak = 0;
        shields = 1;
        shieldCharge = 0;
        over = false;
        pulsarPulse = 0;
        cometTrail = [];
        spawnStardust(1);
        spawnNextTarget();
        api.setScore(0, '0');
      }

      function getRingRadii() {
        const base = Math.min(cv.w, cv.h) * 0.41;
        return [base * 0.50, base * 0.75, base * 1.0];
      }

      function tap() {
        if (over) { reset(); return; }
        if (!target) return;

        const cx = cv.w / 2, cy = cv.h / 2;
        const radii = getRingRadii();
        const curR = radii[ringIdx];
        const px = cx + Math.cos(angle) * curR;
        const py = cy + Math.sin(angle) * curR;
        const ch = CHAPTERS[chapIdx];
        const mult = streak >= 8 ? 2 : 1;

        const targetA = (target.type === 'twin' && target.stage === 1) ? target.angle2 : target.angle;
        const diff = angDiff(angle, targetA);

        if (diff <= target.span * 0.62) {
          const isPerfect = diff <= target.span * 0.26;
          pulsarPulse = 1;
          streak++;
          if (shields < 2) {
            shieldCharge++;
            if (shieldCharge >= 5) {
              shieldCharge = 0;
              shields++;
              juice.popup(cx, cy - radii[0] - 12, 'SHIELD CHARGED ◈', '#38bdf8', 15);
            }
          }

          if (target.type === 'twin' && target.stage === 0) {
            // Hit first of Twin Pulse Nodes — keep same direction for quick follow-up!
            target.stage = 1;
            score += 2 * mult;
            playHarmonicLock(false, isPerfect);
            juice.burst(px, py, ['#38bdf8', '#ffffff'], 12, { speed: 4.5, grav: 0, size: 3.4 });
            juice.popup(px, py - 18, 'PULSE 1/2', '#7dd3fc', 14);
            api.setScore(score, String(score));
            api.sfx.haptic(8);
            return;
          }

          if (target.type === 'transfer') {
            ringIdx = target.destRing;
            score += 3 * mult;
            playHarmonicLock(true, true);
            juice.burst(px, py, ['#c084fc', '#38bdf8', '#ffffff'], 18, { speed: 5.5, grav: 0, size: 4 });
            juice.popup(px, py - 20, `ORBIT SHIFT! +${3 * mult}`, '#c084fc', 16);
            juice.shake(3.5, 0.84);
            spawnStardust(ringIdx);
          } else if (target.type === 'twin') {
            dir *= -1;
            score += 4 * mult;
            playHarmonicLock(false, true);
            juice.burst(px, py, ['#fde047', '#38bdf8', '#ffffff'], 20, { speed: 5.6, grav: 0, size: 4.2 });
            juice.popup(px, py - 20, `TWIN LOCK! +${4 * mult}`, '#fde047', 17);
            juice.shake(4, 0.84);
          } else {
            dir *= -1;
            const pts = (isPerfect ? 2 : 1) * mult;
            score += pts;
            playHarmonicLock(false, isPerfect);
            juice.burst(px, py, [ch.accent, '#ffffff'], isPerfect ? 16 : 10, { speed: 4.8, grav: 0, size: 3.6 });
            if (isPerfect) juice.popup(px, py - 18, `PERFECT +${pts}`, '#fde047', 15);
            juice.shake(isPerfect ? 3 : 1.5, 0.82);
          }

          if (streak === 8) {
            juice.flash('#fde047', 0.16);
            juice.popup(cx, cy - radii[2] - 18, 'FEVER WARP 2x!', '#fde047', 19);
            api.sfx.fanfare(0);
          }

          if (score > (save.bests[ch.id] || 0)) {
            save.bests[ch.id] = score;
            api.writeSave(save);
          }
          api.setScore(score, String(score));
          api.sfx.haptic(8);
          spawnNextTarget();
        } else if (shields > 0) {
          // Orbital Shield absorbs the miss!
          shields--;
          streak = 0;
          shieldCharge = 0;
          pulsarPulse = 1;
          juice.shake(6, 0.85);
          juice.flash('#38bdf8', 0.22);
          juice.burst(px, py, ['#38bdf8', '#bae6fd', '#ffffff'], 20, { speed: 5.2, grav: 0, size: 3.8 });
          juice.popup(px, py - 20, 'SHIELD SAVED!', '#38bdf8', 16);
          api.sfx.playInstrument(52, { patch: 'celesta', dur: 0.35, vol: 0.16 });
          api.sfx.haptic(14);
          spawnNextTarget();
        } else {
          // Missed the lock arc with no shield left
          over = true;
          juice.shake(10, 0.85);
          juice.flash('#f43f5e', 0.25);
          juice.burst(px, py, ['#f43f5e', '#fde047', '#ffffff'], 24, { speed: 5.8, grav: 0, size: 4 });
          api.sfx.fail();
        }
      }

      function onKeyDown(e) {
        if (e.repeat) return;
        if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); tap(); }
      }

      canvas.addEventListener('pointerdown', tap);
      window.addEventListener('keydown', onKeyDown);

      api.setControls(
        CHAPTERS.map((ch, i) => ({
          label: ch.label,
          color: ch.accent,
          active: i === 0,
          radioGroup: 'orb-chap',
          onClick: () => { chapIdx = i; reset(); },
        }))
      );
      api.onReset(reset);
      reset();

      let raf = 0;
      let lastT = performance.now();

      function frame(now) {
        const dtMs = Math.min(50, now - lastT);
        const dt = dtMs / 1000;
        const step60 = dt * 60;
        lastT = now;
        juice.step(dtMs);

        const w = cv.w, h = cv.h;
        const cx = w / 2, cy = h / 2;
        const radii = getRingRadii();
        const ch = CHAPTERS[chapIdx];
        const isFever = streak >= 8;

        if (!over) {
          // Keep linear velocity balanced across inner/outer rings
          const ringScale = ringIdx === 0 ? 1.12 : ringIdx === 2 ? 0.90 : 1.0;
          angle = normA(angle + dir * speed * ringScale * dt);
          visualRing += (ringIdx - visualRing) * Math.min(1, 0.18 * step60);

          if (target && target.drift) {
            target.angle = normA(target.angle + target.drift * dt);
            if (target.angle2 != null) target.angle2 = normA(target.angle2 + target.drift * dt);
          }

          // Collect stardust orbs along active ring
          for (const sd of stardust) {
            if (sd.collected || sd.ring !== ringIdx) continue;
            if (angDiff(angle, sd.angle) < 0.18) {
              sd.collected = true;
              score += isFever ? 2 : 1;
              api.setScore(score, String(score));
              const sx = cx + Math.cos(sd.angle) * radii[sd.ring];
              const sy = cy + Math.sin(sd.angle) * radii[sd.ring];
              juice.burst(sx, sy, ['#fde047', '#ffffff'], 8, { speed: 3.2, grav: 0, size: 2.6 });
              api.sfx.playInstrument(84 + Math.floor(Math.random() * 5), { patch: 'celesta', dur: 0.22, vol: 0.11, pan: Math.cos(sd.angle) * 0.5 });
            }
          }
        }

        const curR = lerp(radii[Math.floor(visualRing)], radii[Math.min(2, Math.ceil(visualRing))], visualRing - Math.floor(visualRing));
        const px = cx + Math.cos(angle) * curR;
        const py = cy + Math.sin(angle) * curR;

        if (!over) {
          cometTrail.push({ x: px, y: py, life: 1 });
          if (cometTrail.length > 22) cometTrail.shift();
        }
        pulsarPulse *= Math.pow(0.9, step60);

        // --- RENDER DEEP COSMIC OBSERVATORY ---
        ctx.save();
        juice.applyCamera(ctx);

        const bg = ctx.createRadialGradient(cx, cy, 12, cx, cy, Math.max(w, h) * 0.78);
        bg.addColorStop(0, isFever ? '#1b1438' : '#0f1632');
        bg.addColorStop(0.55, '#070a18');
        bg.addColorStop(1, '#03040a');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // Background stars (stretch into warp streaks during Fever Warp!)
        for (const st of bgStars) {
          const sx = cx + Math.cos(st.a) * st.d * Math.max(w, h) * 0.65;
          const sy = cy + Math.sin(st.a) * st.d * Math.max(w, h) * 0.65;
          const tw = 0.4 + 0.6 * Math.sin(now * 0.002 + st.tw);
          if (isFever) {
            st.d += dt * 0.45;
            if (st.d > 1.15) st.d = 0.14;
            ctx.strokeStyle = `rgba(253,224,71,${tw * 0.45})`;
            ctx.lineWidth = st.r;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(sx - Math.cos(st.a) * 16, sy - Math.sin(st.a) * 16);
            ctx.stroke();
          } else {
            ctx.fillStyle = `rgba(255,255,255,${tw * 0.65})`;
            ctx.beginPath();
            ctx.arc(sx, sy, st.r, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Observatory astrolabe degree ticks
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(now * 0.00008);
        ctx.strokeStyle = 'rgba(255,255,255,0.06)';
        ctx.lineWidth = 1;
        const outerTickR = radii[2] + 16;
        for (let i = 0; i < 36; i++) {
          const a = (i / 36) * Math.PI * 2;
          const len = i % 3 === 0 ? 10 : 5;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * outerTickR, Math.sin(a) * outerTickR);
          ctx.lineTo(Math.cos(a) * (outerTickR + len), Math.sin(a) * (outerTickR + len));
          ctx.stroke();
        }
        ctx.restore();

        // Draw 3 concentric orbital tracks
        radii.forEach((r, idx) => {
          const isCur = idx === ringIdx;
          ctx.strokeStyle = isCur
            ? (isFever ? 'rgba(253,224,71,0.34)' : `${ch.accent}44`)
            : 'rgba(255,255,255,0.1)';
          ctx.lineWidth = isCur ? 3.5 : 1.5;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.stroke();
        });

        // Floating Stardust Orbs
        for (const sd of stardust) {
          if (sd.collected) continue;
          const sr = radii[sd.ring];
          const sx = cx + Math.cos(sd.angle) * sr;
          const sy = cy + Math.sin(sd.angle) * sr;
          const pulse = 3.5 + Math.sin(now * 0.006 + sd.pulse) * 1.2;
          ctx.fillStyle = sd.ring === ringIdx ? '#fde047' : 'rgba(253,224,71,0.35)';
          ctx.beginPath();
          ctx.arc(sx, sy, pulse, 0, Math.PI * 2);
          ctx.fill();
        }

        // Draw Active Target (Golden Lock Arc / Twin Pulse Nodes / Orbit Transfer Gate)
        if (target) {
          const tr = radii[ringIdx];
          if (target.type === 'transfer') {
            const destR = radii[target.destRing];
            // Glowing transfer portal tether between current & destination ring
            ctx.save();
            ctx.strokeStyle = '#c084fc';
            ctx.lineWidth = 4;
            ctx.setLineDash([5, 5]);
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(target.angle) * tr, cy + Math.sin(target.angle) * tr);
            ctx.lineTo(cx + Math.cos(target.angle) * destR, cy + Math.sin(target.angle) * destR);
            ctx.stroke();
            ctx.setLineDash([]);

            ctx.shadowColor = '#c084fc'; ctx.shadowBlur = 16;
            ctx.strokeStyle = '#e879f9';
            ctx.lineWidth = 11;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.arc(cx, cy, tr, target.angle - target.span / 2, target.angle + target.span / 2);
            ctx.stroke();

            // Destination marker ring
            ctx.fillStyle = '#c084fc';
            ctx.beginPath();
            ctx.arc(cx + Math.cos(target.angle) * destR, cy + Math.sin(target.angle) * destR, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          } else if (target.type === 'twin') {
            ctx.save();
            // Subtle beam connecting the twin nodes along shortest arc
            let twinDelta = (target.angle2 - target.angle + Math.PI * 3) % (Math.PI * 2) - Math.PI;
            ctx.strokeStyle = 'rgba(56,189,248,0.38)';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(cx, cy, tr, target.angle, target.angle + twinDelta, twinDelta < 0);
            ctx.stroke();

            // Node 1 (dimmed once hit)
            if (target.stage === 0) {
              ctx.shadowColor = '#38bdf8'; ctx.shadowBlur = 16;
              ctx.strokeStyle = '#38bdf8';
              ctx.lineWidth = 11; ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.arc(cx, cy, tr, target.angle - target.span / 2, target.angle + target.span / 2);
              ctx.stroke();
            }
            // Node 2 (brightens on stage 1)
            ctx.shadowColor = target.stage === 1 ? '#fde047' : '#38bdf8';
            ctx.shadowBlur = target.stage === 1 ? 20 : 8;
            ctx.strokeStyle = target.stage === 1 ? '#fde047' : 'rgba(56,189,248,0.55)';
            ctx.lineWidth = target.stage === 1 ? 12 : 8;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.arc(cx, cy, tr, target.angle2 - target.span / 2, target.angle2 + target.span / 2);
            ctx.stroke();
            ctx.restore();
          } else {
            // Classic Rotating Golden Lock Arc
            ctx.save();
            ctx.shadowColor = ch.accent;
            ctx.shadowBlur = 18;
            ctx.strokeStyle = ch.accent;
            ctx.lineWidth = 11;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.arc(cx, cy, tr, target.angle - target.span / 2, target.angle + target.span / 2);
            ctx.stroke();

            // Inner white perfect sweet-spot mark
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(cx, cy, tr, target.angle - target.span * 0.16, target.angle + target.span * 0.16);
            ctx.stroke();
            ctx.restore();
          }
        }

        // Comet glowing tail
        for (let i = 0; i < cometTrail.length; i++) {
          const ct = cometTrail[i];
          ct.life *= Math.pow(0.89, step60);
          const frac = i / cometTrail.length;
          ctx.fillStyle = isFever ? `rgba(253,224,71,${frac * 0.65})` : `rgba(255,255,255,${frac * 0.5})`;
          ctx.beginPath();
          ctx.arc(ct.x, ct.y, 2 + frac * 7, 0, Math.PI * 2);
          ctx.fill();
        }

        // Comet head + Orbital Shield ring
        ctx.save();
        if (shields > 0) {
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(px, py, 14.5 + Math.sin(now * 0.01) * 1.5, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.shadowColor = isFever ? '#fde047' : '#ffffff';
        ctx.shadowBlur = 18;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(px, py, 9.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Central pulsing Observatory Core + Score
        const coreR = radii[0] * 0.58 + pulsarPulse * 9;
        const cg = ctx.createRadialGradient(cx, cy, 4, cx, cy, coreR);
        cg.addColorStop(0, isFever ? 'rgba(253,224,71,0.34)' : `${ch.accent}33`);
        cg.addColorStop(1, 'rgba(15,23,42,0.72)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = isFever ? '#fde047' : `${ch.accent}88`;
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 32px -apple-system, sans-serif';
        ctx.fillText(String(score), cx, cy - 5);
        ctx.font = '700 10px -apple-system, sans-serif';
        ctx.fillStyle = isFever ? '#fde047' : 'rgba(255,255,255,0.56)';
        ctx.fillText(isFever ? 'WARP 2x' : `${streak}x STREAK`, cx, cy + 15);
        ctx.fillStyle = '#38bdf8';
        ctx.font = '800 11px -apple-system, sans-serif';
        ctx.fillText(shields > 0 ? '◈'.repeat(shields) : `${shieldCharge}/5 ◈`, cx, cy + 29);

        // Top subtle target prompt
        ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = 'rgba(255,255,255,0.58)';
        ctx.font = '700 11px -apple-system, sans-serif';
        const hint = target?.type === 'transfer' ? 'TAP AT GATE TO SHIFT ORBIT'
          : target?.type === 'twin' ? 'TWIN PULSE · DOUBLE TAP'
          : `${ch.label.toUpperCase()} CHAPTER · TAP IN ARC`;
        ctx.fillText(hint, cx, 28);

        juice.drawFX(ctx, w, h);
        ctx.restore();

        if (over) {
          ctx.fillStyle = 'rgba(4,6,14,0.76)';
          ctx.fillRect(0, 0, w, h);
          ctx.textAlign = 'center';
          ctx.fillStyle = '#ffffff';
          ctx.font = '900 34px -apple-system, sans-serif';
          ctx.fillText(`Score ${score}`, cx, cy - 16);
          ctx.fillStyle = ch.accent;
          ctx.font = '700 14px -apple-system, sans-serif';
          ctx.fillText(`${ch.label} Best ${save.bests[ch.id] || score}`, cx, cy + 12);
          ctx.fillStyle = 'rgba(255,255,255,0.72)';
          ctx.font = '600 15px -apple-system, sans-serif';
          ctx.fillText('Tap anywhere to orbit again', cx, cy + 44);
        }

        raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);

      return () => {
        cancelAnimationFrame(raf);
        canvas.removeEventListener('pointerdown', tap);
        window.removeEventListener('keydown', onKeyDown);
        cv.destroy();
      };
    },
  });

  /* ========================================================================
     10. PRISM ASCENT — 5 Obstacle Archetypes, Powerups & Unlockable Trails
     ======================================================================== */
  reg('offline-color-dash', {
    title: 'Prism Ascent',
    sub: '5 prism obstacles · shields & trails',
    group: 'rhythm',
    accent: '#c084fc',
    surface: 'dark',
    mount(api) {
      const cv = api.createCanvas();
      const { canvas, ctx } = cv;
      const juice = api.juice;

      const save = api.loadSave({
        stars: 0,
        trail: 'comet',
        best: 0,
      });

      const PALETTE = ['#38bdf8', '#f43f5e', '#facc15', '#a855f7'];
      const ZONES = [
        { name: 'NEBULA DRIFT',  top: '#060714', mid: '#0e0a20', bot: '#160d29', accent: '#38bdf8' },
        { name: 'SOLAR CORONA',  top: '#18090c', mid: '#261015', bot: '#1d1208', accent: '#fb923c' },
        { name: 'PRISM RIFT',    top: '#06151c', mid: '#0c1f2e', bot: '#120d2a', accent: '#22d3ee' },
        { name: 'EVENT HORIZON', top: '#14061a', mid: '#22092e', bot: '#090716', accent: '#e879f9' },
        { name: 'ASTRAL APEX',   top: '#161306', mid: '#211907', bot: '#110a1f', accent: '#facc15' },
      ];
      const TRAILS = [
        { id: 'comet',   label: 'Comet',   unlock: 0,  dot: '#38bdf8' },
        { id: 'rainbow', label: 'Rainbow', unlock: 10, dot: '#f472b6' },
        { id: 'plasma',  label: 'Plasma',  unlock: 25, dot: '#22d3ee' },
        { id: 'gold',    label: 'Gold',    unlock: 45, dot: '#facc15' },
      ];

      let orb = null;
      let camY = 0;
      let obstacles = [];
      let switchers = [];
      let collectibles = []; // type: 'star' | 'shield' | 'feather' | 'magnet'
      let trailPts = [];
      let score = 0;
      let clearedCount = 0;
      let flowCombo = 0;
      let flowTimer = 0;
      let zoneIdx = 0;
      let runStars = 0;
      let started = false;
      let over = false;
      let shieldTimer = 0;
      let featherTimer = 0;
      let magnetTimer = 0;
      let nextSpawnY = 0;
      let obstacleCount = 0;

      // 3-layer parallax starfield
      const parallaxStars = Array.from({ length: 84 }, () => ({
        x: Math.random(),
        y: Math.random() * 1400,
        depth: 0.18 + Math.random() * 0.65,
        r: 0.7 + Math.random() * 1.5,
      }));

      function spawnObstacleAt(y) {
        const idx = obstacleCount++;
        // Smooth progressive onboarding: rings first -> slider & diamond -> cross -> spacious harmonic doubleRing
        let type = 'ring';
        if (idx < 3) {
          type = 'ring';
        } else if (idx < 6) {
          type = ['ring', 'slider', 'diamond'][idx % 3];
        } else if (idx < 9) {
          type = ['ring', 'slider', 'diamond', 'cross'][idx % 4];
        } else {
          type = ['ring', 'slider', 'diamond', 'cross', 'doubleRing'][idx % 5];
        }
        const spdBase = (0.78 + Math.min(0.95, idx * 0.025)) * (idx % 2 === 0 ? 1 : -1);

        if (type === 'ring') {
          obstacles.push({ type, y, r: 82, thick: 12, angle: Math.random() * Math.PI * 2, speed: spdBase, passed: false });
        } else if (type === 'doubleRing') {
          // Spacious 32px clearance between outer and inner rings + harmonic half-speed counter-rotation
          obstacles.push({
            type,
            y,
            rOuter: 94,
            rInner: 62,
            thick: 10,
            angle: 0,
            angle2: 0,
            speed: spdBase * 0.78,
            speed2: -spdBase * 0.39,
            passed: false,
          });
        } else if (type === 'slider') {
          obstacles.push({
            type,
            y,
            thick: 13,
            offset: Math.random() * 320,
            speed: (74 + Math.min(72, idx * 2.8)) * (idx % 2 === 0 ? 1 : -1),
            passed: false,
          });
        } else if (type === 'cross') {
          const side = idx % 2 === 0 ? -1 : 1;
          obstacles.push({
            type,
            y,
            offsetX: side * 52,
            armLen: 68,
            thick: 12,
            angle: Math.random() * Math.PI * 2,
            speed: spdBase * 0.92,
            passed: false,
          });
        } else {
          // Gentle Pulsing Diamond Chamber
          obstacles.push({
            type: 'diamond',
            y,
            baseR: 84,
            thick: 12,
            angle: Math.PI / 4,
            speed: spdBase * 0.82,
            pulsePhase: Math.random() * Math.PI * 2,
            passed: false,
          });
        }

        // Collectible Prism Star inside or just above obstacle
        collectibles.push({
          type: 'star',
          y: type === 'slider' ? y - 46 : y,
          taken: false,
          bob: Math.random() * Math.PI * 2,
        });

        // Color switcher + rotating Shield / Slow-Mo Feather / Magnet Star powerup between obstacles
        const midY = y - 160;
        if (idx % 3 === 1) {
          const pTypes = ['shield', 'feather', 'magnet'];
          collectibles.push({
            type: pTypes[Math.floor(idx / 3) % pTypes.length],
            y: midY + 48,
            taken: false,
            bob: Math.random() * Math.PI * 2,
          });
        }
        switchers.push({ y: midY, taken: false, rot: 0 });
      }

      function reset() {
        const startY = cv.h * 0.72;
        orb = {
          y: startY,
          vy: 0,
          r: 12,
          colorIdx: Math.floor(Math.random() * 4),
          squash: 1,
        };
        camY = 0;
        obstacles = [];
        switchers = [];
        collectibles = [];
        trailPts = [];
        score = 0;
        clearedCount = 0;
        flowCombo = 0;
        flowTimer = 0;
        zoneIdx = 0;
        runStars = 0;
        started = false;
        over = false;
        shieldTimer = 0;
        featherTimer = 0;
        magnetTimer = 0;
        obstacleCount = 0;
        nextSpawnY = startY - 230;
        for (let i = 0; i < 6; i++) {
          spawnObstacleAt(nextSpawnY);
          nextSpawnY -= 320;
        }
        api.setScore(0, '0');
      }

      function hop() {
        if (over) { reset(); return; }
        started = true;
        orb.vy = -7.2;
        orb.squash = 1.3;
        const m = 60 + orb.colorIdx * 4;
        api.sfx.playInstrument(m, { patch: 'marimba', dur: 0.16, vol: 0.14 });
        juice.burst(cv.w / 2, orb.y - camY + 8, PALETTE[orb.colorIdx], 5, { speed: 2.4, grav: 0.12, size: 2.5, angle: Math.PI / 2, spread: 1.2 });
      }

      function triggerDeath() {
        if (over) return;
        over = true;
        if (score > save.best) save.best = score;
        api.writeSave(save);
        syncControls();
        const cx = cv.w / 2;
        const sy = orb.y - camY;
        juice.hitstop(65);
        juice.shake(11, 0.86);
        juice.flash('#ffffff', 0.32);
        juice.burst(cx, sy, [PALETTE[orb.colorIdx], '#ffffff', '#fde047', '#f43f5e'], 36, { speed: 7.2, grav: 0.18, size: 4.6, shape: 'rect' });
        api.sfx.explosion(false);
        api.setScore(score, `Score ${score}`);
      }

      function segmentColorAtAngle(a) {
        const norm = ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        return Math.floor(norm / (Math.PI / 2)) % 4;
      }

      // Forgiving ±0.14 rad seam grace so brushing a boundary by 1px never unfairly kills the player
      function angleMatchesColor(a, colorIdx, grace = 0.14) {
        return (
          segmentColorAtAngle(a) === colorIdx ||
          segmentColorAtAngle(a - grace) === colorIdx ||
          segmentColorAtAngle(a + grace) === colorIdx
        );
      }

      function checkObstacleCollision(ob, cx) {
        if (shieldTimer > 0) return false;
        const oy = orb.y;
        const or = orb.r - 4; // Forgiving inner core hurtbox

        if (ob.type === 'ring') {
          const dy = oy - ob.y;
          const dist = Math.abs(dy);
          if (Math.abs(dist - ob.r) < ob.thick * 0.48 + or) {
            const hitAngle = dy >= 0 ? Math.PI / 2 : Math.PI * 1.5;
            if (!angleMatchesColor(hitAngle - ob.angle, orb.colorIdx)) return true;
          }
        } else if (ob.type === 'doubleRing') {
          const dy = oy - ob.y;
          const dist = Math.abs(dy);
          const hitAngle = dy >= 0 ? Math.PI / 2 : Math.PI * 1.5;
          if (Math.abs(dist - ob.rOuter) < ob.thick * 0.48 + or) {
            if (!angleMatchesColor(hitAngle - ob.angle, orb.colorIdx)) return true;
          }
          if (Math.abs(dist - ob.rInner) < ob.thick * 0.48 + or) {
            if (!angleMatchesColor(hitAngle - ob.angle2, orb.colorIdx)) return true;
          }
        } else if (ob.type === 'slider') {
          if (Math.abs(oy - ob.y) < ob.thick * 0.48 + or) {
            const segW = Math.max(88, cv.w / 4);
            const cycle = segW * 4;
            const seamPx = 10;
            const checkX = (px) => Math.floor((((px - ob.offset) % cycle) + cycle) % cycle / segW) % 4;
            if (
              checkX(cx) !== orb.colorIdx &&
              checkX(cx - seamPx) !== orb.colorIdx &&
              checkX(cx + seamPx) !== orb.colorIdx
            ) return true;
          }
        } else if (ob.type === 'cross') {
          const ox = cx + ob.offsetX;
          for (let k = 0; k < 4; k++) {
            const a = ob.angle + k * (Math.PI / 2);
            const x2 = ox + Math.cos(a) * ob.armLen;
            const y2 = ob.y + Math.sin(a) * ob.armLen;
            if (distToSegment(cx, oy, ox, ob.y, x2, y2) < ob.thick * 0.45 + or) {
              if (k !== orb.colorIdx) return true;
            }
          }
        } else if (ob.type === 'diamond') {
          const rNow = ob.baseR + Math.sin(ob.pulsePhase) * 9;
          const pts = [];
          for (let k = 0; k < 4; k++) {
            const a = ob.angle + k * (Math.PI / 2);
            pts.push({ x: cx + Math.cos(a) * rNow, y: ob.y + Math.sin(a) * rNow });
          }
          let hitWrong = false;
          let hitRight = false;
          for (let k = 0; k < 4; k++) {
            const p1 = pts[k], p2 = pts[(k + 1) % 4];
            if (distToSegment(cx, oy, p1.x, p1.y, p2.x, p2.y) < ob.thick * 0.46 + or) {
              if (k === orb.colorIdx) hitRight = true;
              else hitWrong = true;
            }
          }
          if (hitWrong && !hitRight) return true;
        }
        return false;
      }

      function onKeyDown(e) {
        if (e.repeat) return;
        if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
          e.preventDefault();
          hop();
        }
      }

      canvas.addEventListener('pointerdown', hop);
      window.addEventListener('keydown', onKeyDown);

      function syncControls() {
        api.setControls(
          TRAILS.map((tr) => {
            const unlocked = save.stars >= tr.unlock;
            return {
              label: unlocked ? tr.label : `${tr.label} (${tr.unlock}★)`,
              color: unlocked ? tr.dot : '#475569',
              active: save.trail === tr.id,
              onClick: () => {
                if (!unlocked) {
                  juice.popup(cv.w / 2, cv.h * 0.45, `Collect ${tr.unlock - save.stars} more ★ for ${tr.label}!`, '#fde047', 15);
                  return;
                }
                save.trail = tr.id;
                api.writeSave(save);
                syncControls();
              },
            };
          })
        );
      }

      syncControls();
      api.onReset(reset);
      reset();

      let raf = 0;
      let lastT = performance.now();

      function frame(now) {
        const dtMs = Math.min(50, now - lastT);
        const dt = dtMs / 1000;
        const step60 = dt * 60;
        lastT = now;
        const frozen = juice.step(dtMs);

        const w = cv.w, h = cv.h;
        const cx = w / 2;
        const obTimeScale = featherTimer > 0 ? 0.5 : 1.0;

        if (!over && !frozen) {
          if (shieldTimer > 0) shieldTimer = Math.max(0, shieldTimer - dt);
          if (featherTimer > 0) featherTimer = Math.max(0, featherTimer - dt);
          if (magnetTimer > 0) magnetTimer = Math.max(0, magnetTimer - dt);
          if (flowTimer > 0) {
            flowTimer -= dt;
            if (flowTimer <= 0) flowCombo = 0;
          }

          if (started) {
            // 120Hz ProMotion frame-rate-independent gravity & motion
            orb.vy = Math.min(10.5, orb.vy + 0.27 * step60);
            orb.y += orb.vy * step60;
            orb.squash += (1 - orb.squash) * Math.min(1, 0.18 * step60);

            // Camera smoothly follows orb upward
            const desiredCam = orb.y - h * 0.56;
            if (desiredCam < camY) camY += (desiredCam - camY) * Math.min(1, 0.16 * step60);

            // Safety bounce before clearing obstacle #1 so waiting for ring alignment never kills you
            if (clearedCount === 0 && orb.y - camY > h - 34 && orb.vy > 0) {
              orb.y = camY + h - 34;
              orb.vy = -6.6;
              orb.squash = 1.25;
              juice.burst(cx, h - 24, PALETTE[orb.colorIdx], 6, { speed: 2.2, grav: 0.1, size: 2.5 });
            } else if (orb.y - camY > h + 30) {
              triggerDeath();
            }

            // Spawn ahead infinitely
            while (nextSpawnY > camY - 560) {
              spawnObstacleAt(nextSpawnY);
              nextSpawnY -= 320;
            }
          }

          // Animate obstacles & check collisions
          for (let i = obstacles.length - 1; i >= 0; i--) {
            const ob = obstacles[i];
            if (ob.type === 'ring' || ob.type === 'cross') {
              ob.angle += ob.speed * dt * obTimeScale;
            } else if (ob.type === 'doubleRing') {
              ob.angle += ob.speed * dt * obTimeScale;
              ob.angle2 += ob.speed2 * dt * obTimeScale;
            } else if (ob.type === 'slider') {
              ob.offset += ob.speed * dt * obTimeScale;
            } else if (ob.type === 'diamond') {
              ob.angle += ob.speed * dt * obTimeScale;
              ob.pulsePhase += dt * 2.5 * obTimeScale;
            }

            if (!ob.passed && orb.y < ob.y - 26) {
              ob.passed = true;
              clearedCount++;
              flowCombo = Math.min(4, flowTimer > 0 ? flowCombo + 1 : 1);
              flowTimer = 5.2;
              const pts = flowCombo;
              score += pts;
              if (flowCombo >= 2) {
                juice.popup(cx + 44, orb.y - camY - 12, `FLOW x${flowCombo}! +${pts}`, '#fde047', 14);
              }
              const nextZone = Math.min(ZONES.length - 1, Math.floor(clearedCount / 10));
              if (nextZone > zoneIdx) {
                zoneIdx = nextZone;
                const z = ZONES[zoneIdx];
                juice.flash(z.accent, 0.18);
                juice.popup(cx, h * 0.34, `ZONE ${zoneIdx + 1}: ${z.name}`, z.accent, 19);
                api.sfx.fanfare(0);
              }
              api.setScore(score, String(score));
            }

            if (started && checkObstacleCollision(ob, cx)) {
              triggerDeath();
              break;
            }

            if (ob.y - camY > h + 180) obstacles.splice(i, 1);
          }

          // Color switchers
          for (let i = switchers.length - 1; i >= 0; i--) {
            const sw = switchers[i];
            sw.rot += dt * 2.8;
            if (!sw.taken && Math.abs(orb.y - sw.y) < 26) {
              sw.taken = true;
              let nextC = Math.floor(Math.random() * 4);
              if (nextC === orb.colorIdx) nextC = (nextC + 1) % 4;
              orb.colorIdx = nextC;
              api.sfx.playInstrument(72 + nextC * 3, { patch: 'celesta', dur: 0.34, vol: 0.16 });
              juice.burst(cx, sw.y - camY, PALETTE, 14, { speed: 4.2, grav: 0, size: 3.5 });
            }
            if (sw.y - camY > h + 120) switchers.splice(i, 1);
          }

          // Stars & Powerups (with Magnet Star pull!)
          for (let i = collectibles.length - 1; i >= 0; i--) {
            const c = collectibles[i];
            c.bob += dt * 4;
            if (!c.taken && magnetTimer > 0 && Math.abs(orb.y - c.y) < 165) {
              c.y += (orb.y - c.y) * Math.min(1, 0.18 * step60);
            }
            if (!c.taken && Math.abs(orb.y - c.y) < 28) {
              c.taken = true;
              const sy = c.y - camY;
              if (c.type === 'star') {
                runStars++;
                save.stars++;
                const starPts = 2 * Math.max(1, flowCombo);
                score += starPts;
                api.writeSave(save);
                api.setScore(score, String(score));
                api.sfx.playInstrument(79 + (runStars % 5) * 2, { patch: 'celesta', dur: 0.32, vol: 0.17 });
                juice.burst(cx, sy, ['#fde047', '#ffffff'], 12, { speed: 4.5, grav: 0.05, size: 3.4 });
                juice.popup(cx, sy - 18, `+1 ★ (+${starPts})`, '#fde047', 16);
                syncControls();
              } else if (c.type === 'shield') {
                shieldTimer = 5.0;
                api.sfx.fanfare(0);
                juice.flash('#c084fc', 0.18);
                juice.burst(cx, sy, PALETTE, 20, { speed: 5.5, grav: 0, size: 4 });
                juice.popup(cx, sy - 20, 'RAINBOW SHIELD 5s!', '#fde047', 18);
              } else if (c.type === 'feather') {
                featherTimer = 5.0;
                api.sfx.playInstrument(86, { patch: 'celesta', dur: 0.55, vol: 0.18 });
                juice.flash('#38bdf8', 0.15);
                juice.burst(cx, sy, ['#7dd3fc', '#ffffff'], 16, { speed: 4.2, grav: 0.03, size: 3.5 });
                juice.popup(cx, sy - 20, 'SLOW-MO FEATHER 5s!', '#7dd3fc', 17);
              } else if (c.type === 'magnet') {
                magnetTimer = 6.0;
                api.sfx.playInstrument(81, { patch: 'celesta', dur: 0.45, vol: 0.18 });
                juice.flash('#f472b6', 0.16);
                juice.burst(cx, sy, ['#f472b6', '#fde047', '#ffffff'], 16, { speed: 4.6, grav: 0, size: 3.6 });
                juice.popup(cx, sy - 20, 'STAR MAGNET 6s!', '#f472b6', 17);
              }
            }
            if (c.y - camY > h + 120) collectibles.splice(i, 1);
          }

          // Record orb trail points
          trailPts.push({ x: cx, y: orb.y, col: PALETTE[orb.colorIdx], life: 1, hue: (now * 0.28) % 360 });
          if (trailPts.length > 22) trailPts.shift();
          for (const tp of trailPts) tp.life *= Math.pow(0.92, step60);
        }

        // --- RENDER DYNAMIC COSMIC ZONE STARLIGHT VOID ---
        ctx.save();
        juice.applyCamera(ctx);

        const zone = ZONES[zoneIdx];
        const bg = ctx.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, zone.top);
        bg.addColorStop(0.55, zone.mid);
        bg.addColorStop(1, zone.bot);
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // 3-layer parallax starfield
        for (const st of parallaxStars) {
          const sx = st.x * w;
          const sy = (((st.y - camY * st.depth) % (h + 40)) + (h + 40)) % (h + 40) - 20;
          ctx.fillStyle = `rgba(255,255,255,${0.25 + st.depth * 0.65})`;
          ctx.beginPath();
          ctx.arc(sx, sy, st.r, 0, Math.PI * 2);
          ctx.fill();
        }

        // Subtle center guide shimmer
        const guideG = ctx.createLinearGradient(cx - 2, 0, cx + 2, 0);
        guideG.addColorStop(0, 'rgba(255,255,255,0)');
        guideG.addColorStop(0.5, 'rgba(255,255,255,0.035)');
        guideG.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = guideG;
        ctx.fillRect(cx - 24, 0, 48, h);

        // Draw Obstacles
        for (const ob of obstacles) {
          const sy = ob.y - camY;
          if (sy < -140 || sy > h + 140) continue;

          if (ob.type === 'ring') {
            ctx.lineWidth = ob.thick;
            ctx.lineCap = 'butt';
            for (let k = 0; k < 4; k++) {
              ctx.strokeStyle = PALETTE[k];
              ctx.beginPath();
              ctx.arc(cx, sy, ob.r, ob.angle + k * (Math.PI / 2), ob.angle + (k + 1) * (Math.PI / 2));
              ctx.stroke();
            }
          } else if (ob.type === 'doubleRing') {
            ctx.lineWidth = ob.thick;
            for (let k = 0; k < 4; k++) {
              ctx.strokeStyle = PALETTE[k];
              ctx.beginPath();
              ctx.arc(cx, sy, ob.rOuter, ob.angle + k * (Math.PI / 2), ob.angle + (k + 1) * (Math.PI / 2));
              ctx.stroke();
              ctx.beginPath();
              ctx.arc(cx, sy, ob.rInner, ob.angle2 + k * (Math.PI / 2), ob.angle2 + (k + 1) * (Math.PI / 2));
              ctx.stroke();
            }
          } else if (ob.type === 'slider') {
            const segW = Math.max(88, w / 4);
            const cycle = segW * 4;
            const startOff = ((ob.offset % cycle) + cycle) % cycle - cycle;
            for (let x = startOff; x < w + segW; x += segW) {
              const idx = ((Math.round((x - ob.offset) / segW) % 4) + 4) % 4;
              ctx.fillStyle = PALETTE[idx];
              ctx.beginPath();
              ctx.roundRect(x + 2, sy - ob.thick / 2, segW - 4, ob.thick, 6);
              ctx.fill();
            }
          } else if (ob.type === 'cross') {
            const ox = cx + ob.offsetX;
            ctx.lineWidth = ob.thick;
            ctx.lineCap = 'round';
            for (let k = 0; k < 4; k++) {
              const a = ob.angle + k * (Math.PI / 2);
              ctx.strokeStyle = PALETTE[k];
              ctx.beginPath();
              ctx.moveTo(ox, sy);
              ctx.lineTo(ox + Math.cos(a) * ob.armLen, sy + Math.sin(a) * ob.armLen);
              ctx.stroke();
            }
            ctx.fillStyle = '#0f172a';
            ctx.beginPath(); ctx.arc(ox, sy, 8, 0, Math.PI * 2); ctx.fill();
          } else if (ob.type === 'diamond') {
            const rNow = ob.baseR + Math.sin(ob.pulsePhase) * 9;
            const pts = [];
            for (let k = 0; k < 4; k++) {
              const a = ob.angle + k * (Math.PI / 2);
              pts.push({ x: cx + Math.cos(a) * rNow, y: sy + Math.sin(a) * rNow });
            }
            ctx.lineWidth = ob.thick;
            ctx.lineCap = 'round';
            for (let k = 0; k < 4; k++) {
              const p1 = pts[k], p2 = pts[(k + 1) % 4];
              ctx.strokeStyle = PALETTE[k];
              ctx.beginPath();
              ctx.moveTo(p1.x, p1.y);
              ctx.lineTo(p2.x, p2.y);
              ctx.stroke();
            }
          }
        }

        // Color Switcher Prisms
        for (const sw of switchers) {
          if (sw.taken) continue;
          const sy = sw.y - camY;
          if (sy < -40 || sy > h + 40) continue;
          ctx.save();
          ctx.translate(cx, sy);
          ctx.rotate(sw.rot);
          for (let k = 0; k < 4; k++) {
            ctx.fillStyle = PALETTE[k];
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.arc(0, 0, 14, k * (Math.PI / 2), (k + 1) * (Math.PI / 2));
            ctx.closePath();
            ctx.fill();
          }
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        }

        // Collectible Prism Stars & Powerups (Shield / Slow-Mo Feather / Star Magnet)
        for (const c of collectibles) {
          if (c.taken) continue;
          const sy = c.y - camY + Math.sin(c.bob) * 4;
          if (sy < -40 || sy > h + 40) continue;
          ctx.save();
          ctx.translate(cx, sy);
          if (c.type === 'star') {
            ctx.shadowColor = '#fde047'; ctx.shadowBlur = 12;
            ctx.fillStyle = '#fde047';
            ctx.beginPath();
            for (let i = 0; i < 10; i++) {
              const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
              const rr = i % 2 === 0 ? 11 : 5;
              if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
              else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
            }
            ctx.closePath(); ctx.fill();
          } else if (c.type === 'shield') {
            ctx.shadowColor = '#c084fc'; ctx.shadowBlur = 14;
            ctx.strokeStyle = `hsl(${(now * 0.25) % 360}, 95%, 68%)`;
            ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.font = '800 13px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('◈', 0, 1);
          } else if (c.type === 'magnet') {
            ctx.shadowColor = '#f472b6'; ctx.shadowBlur = 14;
            ctx.strokeStyle = '#f472b6'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.arc(0, -1, 10, Math.PI, 0); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(-10, -1); ctx.lineTo(-10, 8); ctx.moveTo(10, -1); ctx.lineTo(10, 8); ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(-12, 5, 4, 4); ctx.fillRect(8, 5, 4, 4);
          } else {
            ctx.shadowColor = '#38bdf8'; ctx.shadowBlur = 14;
            ctx.fillStyle = '#bae6fd';
            ctx.beginPath();
            ctx.ellipse(0, 0, 6, 13, 0.45, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(-5, 9); ctx.lineTo(5, -9); ctx.stroke();
          }
          ctx.restore();
        }

        // Draw Unlockable Trail Style
        if (!over && trailPts.length > 1) {
          for (let i = 0; i < trailPts.length; i++) {
            const tp = trailPts[i];
            const frac = i / trailPts.length;
            const sy = tp.y - camY;
            ctx.save();
            if (save.trail === 'rainbow') {
              ctx.fillStyle = `hsla(${(tp.hue + i * 16) % 360}, 95%, 65%, ${frac * 0.72})`;
              ctx.beginPath(); ctx.arc(tp.x, sy, 3 + frac * 9, 0, Math.PI * 2); ctx.fill();
            } else if (save.trail === 'plasma') {
              ctx.strokeStyle = `rgba(34,211,238,${frac * 0.75})`;
              ctx.lineWidth = 2;
              ctx.beginPath(); ctx.arc(tp.x + Math.sin(i * 1.4 + now * 0.02) * 5, sy, 2 + frac * 7, 0, Math.PI * 2); ctx.stroke();
            } else if (save.trail === 'gold') {
              ctx.fillStyle = `rgba(253,224,71,${frac * 0.8})`;
              ctx.beginPath(); ctx.arc(tp.x + (Math.random() - 0.5) * 4, sy, 2 + frac * 8, 0, Math.PI * 2); ctx.fill();
            } else {
              ctx.fillStyle = tp.col;
              ctx.globalAlpha = frac * 0.55;
              ctx.beginPath(); ctx.arc(tp.x, sy, 2 + frac * 8.5, 0, Math.PI * 2); ctx.fill();
            }
            ctx.restore();
          }
        }

        // Draw Player Prism Orb
        if (!over) {
          const sy = orb.y - camY;
          ctx.save();
          ctx.translate(cx, sy);
          ctx.scale(2 - orb.squash, orb.squash);

          if (magnetTimer > 0) {
            ctx.strokeStyle = 'rgba(244,114,182,0.55)';
            ctx.lineWidth = 2;
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.arc(0, 0, orb.r + 14 + Math.sin(now * 0.015) * 3, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
          }

          if (shieldTimer > 0) {
            ctx.strokeStyle = `hsl(${(now * 0.4) % 360}, 95%, 68%)`;
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.arc(0, 0, orb.r + 7 + Math.sin(now * 0.02) * 2, 0, Math.PI * 2);
            ctx.stroke();
          }

          const orbCol = shieldTimer > 0 ? `hsl(${(now * 0.35) % 360}, 95%, 68%)` : PALETTE[orb.colorIdx];
          ctx.shadowColor = orbCol;
          ctx.shadowBlur = 16;
          ctx.fillStyle = orbCol;
          ctx.beginPath();
          ctx.arc(0, 0, orb.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.62)';
          ctx.beginPath();
          ctx.arc(-3.5, -3.5, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Top HUD
        ctx.textAlign = 'left';
        ctx.fillStyle = '#fde047';
        ctx.font = '800 14px -apple-system, sans-serif';
        ctx.fillText(`★ ${save.stars}`, 14, 28);
        ctx.fillStyle = zone.accent;
        ctx.font = '700 10px -apple-system, sans-serif';
        ctx.fillText(zone.name, 14, 44);
        if (flowCombo >= 2) {
          ctx.fillStyle = '#fde047';
          ctx.fillText(`FLOW x${flowCombo}`, 14, 58);
        }

        if (shieldTimer > 0 || featherTimer > 0 || magnetTimer > 0) {
          ctx.textAlign = 'right';
          ctx.font = '800 12px -apple-system, sans-serif';
          let py = 28;
          if (shieldTimer > 0) {
            ctx.fillStyle = '#fde047';
            ctx.fillText(`SHIELD ${shieldTimer.toFixed(1)}s`, w - 14, py);
            py += 16;
          }
          if (featherTimer > 0) {
            ctx.fillStyle = '#7dd3fc';
            ctx.fillText(`SLOW-MO ${featherTimer.toFixed(1)}s`, w - 14, py);
            py += 16;
          }
          if (magnetTimer > 0) {
            ctx.fillStyle = '#f472b6';
            ctx.fillText(`MAGNET ${magnetTimer.toFixed(1)}s`, w - 14, py);
          }
        }

        if (!started && !over) {
          ctx.textAlign = 'center';
          ctx.fillStyle = 'rgba(255,255,255,0.85)';
          ctx.font = '700 15px -apple-system, sans-serif';
          ctx.fillText('Tap to Ascend through Matching Color', cx, h * 0.85);
        }

        juice.drawFX(ctx, w, h);
        ctx.restore();

        if (over) {
          ctx.fillStyle = 'rgba(6,7,18,0.78)';
          ctx.fillRect(0, 0, w, h);
          ctx.textAlign = 'center';
          ctx.fillStyle = '#ffffff';
          ctx.font = '900 36px -apple-system, sans-serif';
          ctx.fillText(`Score ${score}`, cx, h / 2 - 22);
          ctx.fillStyle = '#fde047';
          ctx.font = '700 14px -apple-system, sans-serif';
          ctx.fillText(`Best ${save.best}  ·  ${zone.name}  ·  +${runStars} ★`, cx, h / 2 + 10);
          ctx.fillStyle = 'rgba(255,255,255,0.75)';
          ctx.font = '600 15px -apple-system, sans-serif';
          ctx.fillText('Tap anywhere to ascend again', cx, h / 2 + 46);
        }

        raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);

      return () => {
        cancelAnimationFrame(raf);
        canvas.removeEventListener('pointerdown', hop);
        window.removeEventListener('keydown', onKeyDown);
        cv.destroy();
      };
    },
  });
})();
