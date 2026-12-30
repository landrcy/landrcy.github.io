// SPARKGAP — Authentic 1912 International Morse Code Timeline Engine

export const MORSE_TABLE = {
  A: '.-',    B: '-...',  C: '-.-.',  D: '-..',   E: '.',     F: '..-.',
  G: '--.',   H: '....',  I: '..',    J: '.---',  K: '-.-',   L: '.-..',
  M: '--',    N: '-.',    O: '---',   P: '.--.',  Q: '--.-',  R: '.-.',
  S: '...',   T: '-',     U: '..-',   V: '...-',  W: '.--',   X: '-..-',
  Y: '-.--',  Z: '--..',
  0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-',
  5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.',
  '/': '-..-.', '?': '..--..', '-': '-....-', '.': '.-.-.-',
};

export function encodeMorseDisplay(text) {
  return text
    .toUpperCase()
    .split('')
    .map((ch) => {
      if (ch === ' ') return '  /  ';
      const code = MORSE_TABLE[ch];
      return code ? code.replace(/\./g, '·').replace(/-/g, '—') : '';
    })
    .filter(Boolean)
    .join(' ');
}

// Precompile a repeating timed pulse schedule for live spark-gap audio & oscilloscope!
export function buildMorseTimeline(text, unitSec = 0.088) {
  const pulses = []; // { start, end, charIdx }
  const charTimes = []; // { time, char }
  let t = 0;
  const clean = text.toUpperCase();

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (ch === ' ') {
      charTimes.push({ time: t, char: ' ' });
      t += unitSec * 4;
      continue;
    }
    const code = MORSE_TABLE[ch];
    if (!code) continue;
    charTimes.push({ time: t, char: ch });
    for (let s = 0; s < code.length; s++) {
      const dur = code[s] === '-' ? unitSec * 3 : unitSec;
      pulses.push({ start: t, end: t + dur, charIdx: i });
      t += dur + unitSec;
    }
    t += unitSec * 2;
  }

  const totalDur = Math.max(2.0, t + unitSec * 12);
  return {
    text: clean,
    displayDots: encodeMorseDisplay(clean),
    pulses,
    charTimes,
    totalDur,
  };
}

export function sampleMorseTimeline(timeline, elapsedSec) {
  const t = ((elapsedSec % timeline.totalDur) + timeline.totalDur) % timeline.totalDur;
  let on = false;
  for (let i = 0; i < timeline.pulses.length; i++) {
    const p = timeline.pulses[i];
    if (t >= p.start && t <= p.end) {
      on = true;
      break;
    }
    if (p.start > t) break;
  }
  return { on, cycleTime: t, progress: t / timeline.totalDur };
}
