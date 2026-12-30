// SWITCHYARD — 6 Mathematically Verified Swiss Alpine Railway Topologies (320x196 Pixel Grid)

export const PX_W = 320;
export const PX_H = 196;

export const STATION_STYLES = {
  A: { code: 'A', name: 'CHUR', color: '#d6362c', dark: '#8f1f19' },
  B: { code: 'B', name: 'MORITZ', color: '#2b72b8', dark: '#1a4978' },
  C: { code: 'C', name: 'DAVOS', color: '#d99a26', dark: '#946614' },
  D: { code: 'D', name: 'TIRANO', color: '#289e64', dark: '#18663f' },
};

// Build polyline lengths & sampled lookup for smooth pixel-accurate articulated train motion
export function compileLevel(def) {
  const nodesById = {};
  for (const n of def.nodes) nodesById[n.id] = { ...n };

  const edgesById = {};
  const edges = def.edges.map((e) => {
    const a = nodesById[e.from];
    const b = nodesById[e.to];
    const pts = [{ x: a.x, y: a.y }, ...(e.via || []), { x: b.x, y: b.y }];
    let len = 0;
    const cum = [0];
    for (let i = 1; i < pts.length; i++) {
      len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
      cum.push(len);
    }
    const compiled = { ...e, pts, cum, len };
    edgesById[e.id] = compiled;
    return compiled;
  });

  return {
    ...def,
    nodesById,
    edges,
    edgesById,
  };
}

export function sampleEdge(edge, dist) {
  const d = Math.max(0, Math.min(edge.len, dist));
  const pts = edge.pts;
  const cum = edge.cum;
  for (let i = 1; i < pts.length; i++) {
    if (d <= cum[i] || i === pts.length - 1) {
      const segLen = Math.max(0.001, cum[i] - cum[i - 1]);
      const t = (d - cum[i - 1]) / segLen;
      const x = pts[i - 1].x + (pts[i].x - pts[i - 1].x) * t;
      const y = pts[i - 1].y + (pts[i].y - pts[i - 1].y) * t;
      const ang = Math.atan2(pts[i].y - pts[i - 1].y, pts[i].x - pts[i - 1].x);
      return { x, y, ang };
    }
  }
  return { x: pts[0].x, y: pts[0].y, ang: 0 };
}

export const LEVELS = [
  // PASS I: FILISUR SIDING — Classic single-track passing loop
  {
    id: 'pass1',
    numeral: 'PASS I',
    name: 'FILISUR SIDING',
    subtitle: 'Passing Loop · 6 Trains',
    snow: false,
    endless: false,
    briefing: 'Route Eastbound trains (B) and Westbound trains (A) through opposite tracks of the Filisur passing loop. Use semaphores Q/W to hold a train when both tracks are busy.',
    river: [{ x: 248, y: 0 }, { x: 256, y: 65 }, { x: 244, y: 135 }, { x: 254, y: 196 }],
    viaducts: [{ x1: 238, x2: 268, y: 104 }],
    tunnels: [],
    nodes: [
      { id: 'A', type: 'station', x: 26, y: 104, exitEdge: 'e_w', exitDir: 1 },
      { id: 'S1', type: 'switch', label: 'S1', x: 92, y: 104, trunk: 'e_w', branches: ['e_top', 'e_bot'], initState: 0 },
      { id: 'S2', type: 'switch', label: 'S2', x: 224, y: 104, trunk: 'e_e', branches: ['e_top', 'e_bot'], initState: 1 },
      { id: 'B', type: 'station', x: 294, y: 104, exitEdge: 'e_e', exitDir: -1 },
    ],
    edges: [
      { id: 'e_w', from: 'A', to: 'S1' },
      { id: 'e_top', from: 'S1', to: 'S2', via: [{ x: 116, y: 74 }, { x: 200, y: 74 }] },
      { id: 'e_bot', from: 'S1', to: 'S2', via: [{ x: 116, y: 134 }, { x: 200, y: 134 }] },
      { id: 'e_e', from: 'S2', to: 'B' },
    ],
    signals: [
      { id: 'G1', label: 'G1', key: 'Q', edgeId: 'e_top', frac: 0.65, initRed: false },
      { id: 'G2', label: 'G2', key: 'W', edgeId: 'e_bot', frac: 0.35, initRed: false },
    ],
    schedule: [
      { time: 1.5, from: 'A', dest: 'B', kind: 'express' },
      { time: 5.5, from: 'B', dest: 'A', kind: 'freight' },
      { time: 14.0, from: 'A', dest: 'B', kind: 'mail' },
      { time: 16.5, from: 'B', dest: 'A', kind: 'express' },
      { time: 25.0, from: 'A', dest: 'B', kind: 'express' },
      { time: 27.0, from: 'B', dest: 'A', kind: 'freight' },
    ],
  },

  // PASS II: ALBULA Y-JUNCTION — Passing loop feeding a 3-station Alpine split
  {
    id: 'pass2',
    numeral: 'PASS II',
    name: 'ALBULA JUNCTION',
    subtitle: '3 Stations · 8 Trains',
    snow: false,
    endless: false,
    briefing: 'Match each train color/letter to its chalet station (A Chur, B St. Moritz, C Davos). Use S3 to split Eastbound trains between B and C.',
    river: [{ x: 184, y: 0 }, { x: 178, y: 80 }, { x: 188, y: 145 }, { x: 180, y: 196 }],
    viaducts: [{ x1: 168, x2: 198, y: 104 }],
    tunnels: [],
    nodes: [
      { id: 'A', type: 'station', x: 24, y: 104, exitEdge: 'e_a', exitDir: 1 },
      { id: 'S1', type: 'switch', label: 'S1', x: 74, y: 104, trunk: 'e_a', branches: ['e_lt', 'e_lb'], initState: 0 },
      { id: 'S2', type: 'switch', label: 'S2', x: 160, y: 104, trunk: 'e_mid', branches: ['e_lt', 'e_lb'], initState: 1 },
      { id: 'S3', type: 'switch', label: 'S3', x: 208, y: 104, trunk: 'e_mid', branches: ['e_b', 'e_c'], initState: 0 },
      { id: 'B', type: 'station', x: 294, y: 62, exitEdge: 'e_b', exitDir: -1 },
      { id: 'C', type: 'station', x: 294, y: 148, exitEdge: 'e_c', exitDir: -1 },
    ],
    edges: [
      { id: 'e_a', from: 'A', to: 'S1' },
      { id: 'e_lt', from: 'S1', to: 'S2', via: [{ x: 96, y: 74 }, { x: 138, y: 74 }] },
      { id: 'e_lb', from: 'S1', to: 'S2', via: [{ x: 96, y: 134 }, { x: 138, y: 134 }] },
      { id: 'e_mid', from: 'S2', to: 'S3' },
      { id: 'e_b', from: 'S3', to: 'B', via: [{ x: 240, y: 62 }] },
      { id: 'e_c', from: 'S3', to: 'C', via: [{ x: 240, y: 148 }] },
    ],
    signals: [
      { id: 'G1', label: 'G1', key: 'Q', edgeId: 'e_lt', frac: 0.65, initRed: false },
      { id: 'G2', label: 'G2', key: 'W', edgeId: 'e_lb', frac: 0.35, initRed: false },
      { id: 'G3', label: 'G3', key: 'E', edgeId: 'e_b', frac: 0.45, initRed: false },
    ],
    schedule: [
      { time: 1.5, from: 'A', dest: 'B', kind: 'express' },
      { time: 6.0, from: 'C', dest: 'A', kind: 'freight' },
      { time: 12.0, from: 'A', dest: 'C', kind: 'mail' },
      { time: 16.5, from: 'B', dest: 'A', kind: 'express' },
      { time: 23.0, from: 'A', dest: 'B', kind: 'freight' },
      { time: 25.5, from: 'C', dest: 'A', kind: 'express' },
      { time: 33.0, from: 'A', dest: 'C', kind: 'express' },
      { time: 36.0, from: 'B', dest: 'A', kind: 'mail' },
    ],
  },

  // PASS III: LANDWASSER CROSSING — 4 Stations West <-> East via central passing loop
  {
    id: 'pass3',
    numeral: 'PASS III',
    name: 'LANDWASSER PASS',
    subtitle: '4 Stations · 10 Trains',
    snow: false,
    endless: false,
    briefing: 'Four mountain depots share the Landwasser passing loop! Throw S1/S4 to direct arriving trains to A, B, C, or D, and use G1/G2 to stage opposing traffic.',
    river: [{ x: 160, y: 0 }, { x: 152, y: 75 }, { x: 166, y: 130 }, { x: 158, y: 196 }],
    viaducts: [{ x1: 142, x2: 178, y: 72 }, { x1: 142, x2: 178, y: 136 }],
    tunnels: [],
    nodes: [
      { id: 'A', type: 'station', x: 24, y: 62, exitEdge: 'e_a', exitDir: 1 },
      { id: 'C', type: 'station', x: 24, y: 148, exitEdge: 'e_c', exitDir: 1 },
      { id: 'S1', type: 'switch', label: 'S1', x: 84, y: 104, trunk: 'e_wn', branches: ['e_a', 'e_c'], initState: 0 },
      { id: 'S2', type: 'switch', label: 'S2', x: 118, y: 104, trunk: 'e_wn', branches: ['e_top', 'e_bot'], initState: 0 },
      { id: 'S3', type: 'switch', label: 'S3', x: 202, y: 104, trunk: 'e_en', branches: ['e_top', 'e_bot'], initState: 1 },
      { id: 'S4', type: 'switch', label: 'S4', x: 236, y: 104, trunk: 'e_en', branches: ['e_b', 'e_d'], initState: 0 },
      { id: 'B', type: 'station', x: 296, y: 62, exitEdge: 'e_b', exitDir: -1 },
      { id: 'D', type: 'station', x: 296, y: 148, exitEdge: 'e_d', exitDir: -1 },
    ],
    edges: [
      { id: 'e_a', from: 'A', to: 'S1', via: [{ x: 58, y: 62 }] },
      { id: 'e_c', from: 'C', to: 'S1', via: [{ x: 58, y: 148 }] },
      { id: 'e_wn', from: 'S1', to: 'S2' },
      { id: 'e_top', from: 'S2', to: 'S3', via: [{ x: 136, y: 72 }, { x: 184, y: 72 }] },
      { id: 'e_bot', from: 'S2', to: 'S3', via: [{ x: 136, y: 136 }, { x: 184, y: 136 }] },
      { id: 'e_en', from: 'S3', to: 'S4' },
      { id: 'e_b', from: 'S4', to: 'B', via: [{ x: 262, y: 62 }] },
      { id: 'e_d', from: 'S4', to: 'D', via: [{ x: 262, y: 148 }] },
    ],
    signals: [
      { id: 'G1', label: 'G1', key: 'Q', edgeId: 'e_top', frac: 0.65, initRed: false },
      { id: 'G2', label: 'G2', key: 'W', edgeId: 'e_bot', frac: 0.35, initRed: false },
      { id: 'G3', label: 'G3', key: 'E', edgeId: 'e_a', frac: 0.55, initRed: false },
      { id: 'G4', label: 'G4', key: 'R', edgeId: 'e_d', frac: 0.45, initRed: false },
    ],
    schedule: [
      { time: 1.5, from: 'A', dest: 'B', kind: 'express' },
      { time: 5.5, from: 'D', dest: 'C', kind: 'freight' },
      { time: 12.5, from: 'C', dest: 'B', kind: 'mail' },
      { time: 15.5, from: 'B', dest: 'A', kind: 'express' },
      { time: 22.5, from: 'A', dest: 'D', kind: 'express' },
      { time: 26.0, from: 'D', dest: 'A', kind: 'mail' },
      { time: 33.5, from: 'C', dest: 'D', kind: 'freight' },
      { time: 36.5, from: 'B', dest: 'C', kind: 'express' },
      { time: 43.0, from: 'A', dest: 'B', kind: 'express' },
      { time: 46.0, from: 'D', dest: 'C', kind: 'mail' },
    ],
  },

  // PASS IV: GOTTHARD TWIN TUNNELS — Parallel mainlines with central X-crossover diamond!
  {
    id: 'pass4',
    numeral: 'PASS IV',
    name: 'GOTTHARD TUNNELS',
    subtitle: 'X-Crossover · 12 Trains',
    snow: true,
    endless: false,
    briefing: 'Twin parallel granite tunnels linked by a central diamond crossover! Watch the center crossing closely when routing diagonal trains (A↔D and C↔B).',
    river: [],
    viaducts: [],
    tunnels: [{ x: 146, y: 66, w: 28 }, { x: 146, y: 142, w: 28 }],
    nodes: [
      { id: 'A', type: 'station', x: 24, y: 66, exitEdge: 'e_nw', exitDir: 1 },
      { id: 'C', type: 'station', x: 24, y: 142, exitEdge: 'e_sw', exitDir: 1 },
      { id: 'S1', type: 'switch', label: 'S1', x: 102, y: 66, trunk: 'e_nw', branches: ['e_ntun', 'e_d1'], initState: 0 },
      { id: 'S2', type: 'switch', label: 'S2', x: 218, y: 66, trunk: 'e_ne', branches: ['e_ntun', 'e_d2'], initState: 0 },
      { id: 'S3', type: 'switch', label: 'S3', x: 102, y: 142, trunk: 'e_sw', branches: ['e_stun', 'e_d2'], initState: 0 },
      { id: 'S4', type: 'switch', label: 'S4', x: 218, y: 142, trunk: 'e_se', branches: ['e_stun', 'e_d1'], initState: 0 },
      { id: 'B', type: 'station', x: 296, y: 66, exitEdge: 'e_ne', exitDir: -1 },
      { id: 'D', type: 'station', x: 296, y: 142, exitEdge: 'e_se', exitDir: -1 },
    ],
    edges: [
      { id: 'e_nw', from: 'A', to: 'S1' },
      { id: 'e_sw', from: 'C', to: 'S3' },
      { id: 'e_ntun', from: 'S1', to: 'S2' },
      { id: 'e_stun', from: 'S3', to: 'S4' },
      { id: 'e_d1', from: 'S1', to: 'S4' }, // Diagonal NW -> SE
      { id: 'e_d2', from: 'S3', to: 'S2' }, // Diagonal SW -> NE
      { id: 'e_ne', from: 'S2', to: 'B' },
      { id: 'e_se', from: 'S4', to: 'D' },
    ],
    signals: [
      { id: 'G1', label: 'G1', key: 'Q', edgeId: 'e_nw', frac: 0.65, initRed: false },
      { id: 'G2', label: 'G2', key: 'W', edgeId: 'e_sw', frac: 0.65, initRed: false },
      { id: 'G3', label: 'G3', key: 'E', edgeId: 'e_ne', frac: 0.35, initRed: false },
      { id: 'G4', label: 'G4', key: 'R', edgeId: 'e_se', frac: 0.35, initRed: false },
    ],
    schedule: [
      { time: 1.5, from: 'A', dest: 'B', kind: 'express' },
      { time: 3.5, from: 'C', dest: 'D', kind: 'freight' },
      { time: 10.0, from: 'A', dest: 'D', kind: 'mail' },
      { time: 12.5, from: 'B', dest: 'C', kind: 'express' },
      { time: 19.5, from: 'C', dest: 'B', kind: 'express' },
      { time: 22.0, from: 'D', dest: 'A', kind: 'freight' },
      { time: 29.0, from: 'A', dest: 'B', kind: 'express' },
      { time: 31.0, from: 'D', dest: 'C', kind: 'mail' },
      { time: 37.5, from: 'B', dest: 'A', kind: 'express' },
      { time: 39.5, from: 'C', dest: 'B', kind: 'mail' },
      { time: 45.5, from: 'A', dest: 'D', kind: 'express' },
      { time: 48.0, from: 'D', dest: 'A', kind: 'express' },
    ],
  },

  // PASS V: GRAND ALPINE TERMINUS — Master Interlocking Timetable (14 trains)
  {
    id: 'pass5',
    numeral: 'PASS V',
    name: 'GRAND TERMINUS',
    subtitle: 'Master Shift · 14 Trains',
    snow: true,
    endless: false,
    briefing: 'Peak winter holiday timetable! 14 mixed Bernina Expresses, Mail cars, and heavy Freights converge on the Grand Terminus crossover.',
    river: [{ x: 64, y: 0 }, { x: 68, y: 100 }, { x: 60, y: 196 }],
    viaducts: [{ x1: 52, x2: 78, y: 66 }, { x1: 52, x2: 78, y: 142 }],
    tunnels: [{ x: 146, y: 66, w: 28 }, { x: 146, y: 142, w: 28 }],
    nodes: [
      { id: 'A', type: 'station', x: 24, y: 66, exitEdge: 'e_nw', exitDir: 1 },
      { id: 'C', type: 'station', x: 24, y: 142, exitEdge: 'e_sw', exitDir: 1 },
      { id: 'S1', type: 'switch', label: 'S1', x: 102, y: 66, trunk: 'e_nw', branches: ['e_ntun', 'e_d1'], initState: 0 },
      { id: 'S2', type: 'switch', label: 'S2', x: 218, y: 66, trunk: 'e_ne', branches: ['e_ntun', 'e_d2'], initState: 0 },
      { id: 'S3', type: 'switch', label: 'S3', x: 102, y: 142, trunk: 'e_sw', branches: ['e_stun', 'e_d2'], initState: 0 },
      { id: 'S4', type: 'switch', label: 'S4', x: 218, y: 142, trunk: 'e_se', branches: ['e_stun', 'e_d1'], initState: 0 },
      { id: 'B', type: 'station', x: 296, y: 66, exitEdge: 'e_ne', exitDir: -1 },
      { id: 'D', type: 'station', x: 296, y: 142, exitEdge: 'e_se', exitDir: -1 },
    ],
    edges: [
      { id: 'e_nw', from: 'A', to: 'S1' },
      { id: 'e_sw', from: 'C', to: 'S3' },
      { id: 'e_ntun', from: 'S1', to: 'S2' },
      { id: 'e_stun', from: 'S3', to: 'S4' },
      { id: 'e_d1', from: 'S1', to: 'S4' },
      { id: 'e_d2', from: 'S3', to: 'S2' },
      { id: 'e_ne', from: 'S2', to: 'B' },
      { id: 'e_se', from: 'S4', to: 'D' },
    ],
    signals: [
      { id: 'G1', label: 'G1', key: 'Q', edgeId: 'e_nw', frac: 0.65, initRed: false },
      { id: 'G2', label: 'G2', key: 'W', edgeId: 'e_sw', frac: 0.65, initRed: false },
      { id: 'G3', label: 'G3', key: 'E', edgeId: 'e_ne', frac: 0.35, initRed: false },
      { id: 'G4', label: 'G4', key: 'R', edgeId: 'e_se', frac: 0.35, initRed: false },
    ],
    schedule: [
      { time: 1.5, from: 'A', dest: 'D', kind: 'express' },
      { time: 3.5, from: 'C', dest: 'B', kind: 'mail' },
      { time: 9.0, from: 'B', dest: 'A', kind: 'express' },
      { time: 11.5, from: 'D', dest: 'C', kind: 'freight' },
      { time: 17.5, from: 'A', dest: 'B', kind: 'express' },
      { time: 19.5, from: 'D', dest: 'A', kind: 'express' },
      { time: 25.5, from: 'C', dest: 'D', kind: 'freight' },
      { time: 28.0, from: 'B', dest: 'C', kind: 'mail' },
      { time: 33.5, from: 'A', dest: 'D', kind: 'express' },
      { time: 36.0, from: 'C', dest: 'B', kind: 'express' },
      { time: 41.5, from: 'B', dest: 'A', kind: 'mail' },
      { time: 44.0, from: 'D', dest: 'C', kind: 'express' },
      { time: 49.5, from: 'A', dest: 'B', kind: 'express' },
      { time: 51.5, from: 'D', dest: 'A', kind: 'express' },
    ],
  },

  // PASS VI: ENDLESS WINTER RUSH — Escalating snowy dispatch challenge
  {
    id: 'endless',
    numeral: 'ENDLESS',
    name: 'WINTER RUSH',
    subtitle: 'Infinite Snow Shift',
    snow: true,
    endless: true,
    briefing: 'Endless Alpine snowstorm rush hour! Dispatch as many trains as possible across the Landwasser passing loop before 3 safety incidents occur.',
    river: [{ x: 160, y: 0 }, { x: 152, y: 75 }, { x: 166, y: 130 }, { x: 158, y: 196 }],
    viaducts: [{ x1: 142, x2: 178, y: 72 }, { x1: 142, x2: 178, y: 136 }],
    tunnels: [],
    nodes: [
      { id: 'A', type: 'station', x: 24, y: 62, exitEdge: 'e_a', exitDir: 1 },
      { id: 'C', type: 'station', x: 24, y: 148, exitEdge: 'e_c', exitDir: 1 },
      { id: 'S1', type: 'switch', label: 'S1', x: 84, y: 104, trunk: 'e_wn', branches: ['e_a', 'e_c'], initState: 0 },
      { id: 'S2', type: 'switch', label: 'S2', x: 118, y: 104, trunk: 'e_wn', branches: ['e_top', 'e_bot'], initState: 0 },
      { id: 'S3', type: 'switch', label: 'S3', x: 202, y: 104, trunk: 'e_en', branches: ['e_top', 'e_bot'], initState: 1 },
      { id: 'S4', type: 'switch', label: 'S4', x: 236, y: 104, trunk: 'e_en', branches: ['e_b', 'e_d'], initState: 0 },
      { id: 'B', type: 'station', x: 296, y: 62, exitEdge: 'e_b', exitDir: -1 },
      { id: 'D', type: 'station', x: 296, y: 148, exitEdge: 'e_d', exitDir: -1 },
    ],
    edges: [
      { id: 'e_a', from: 'A', to: 'S1', via: [{ x: 58, y: 62 }] },
      { id: 'e_c', from: 'C', to: 'S1', via: [{ x: 58, y: 148 }] },
      { id: 'e_wn', from: 'S1', to: 'S2' },
      { id: 'e_top', from: 'S2', to: 'S3', via: [{ x: 136, y: 72 }, { x: 184, y: 72 }] },
      { id: 'e_bot', from: 'S2', to: 'S3', via: [{ x: 136, y: 136 }, { x: 184, y: 136 }] },
      { id: 'e_en', from: 'S3', to: 'S4' },
      { id: 'e_b', from: 'S4', to: 'B', via: [{ x: 262, y: 62 }] },
      { id: 'e_d', from: 'S4', to: 'D', via: [{ x: 262, y: 148 }] },
    ],
    signals: [
      { id: 'G1', label: 'G1', key: 'Q', edgeId: 'e_top', frac: 0.65, initRed: false },
      { id: 'G2', label: 'G2', key: 'W', edgeId: 'e_bot', frac: 0.35, initRed: false },
      { id: 'G3', label: 'G3', key: 'E', edgeId: 'e_a', frac: 0.55, initRed: false },
      { id: 'G4', label: 'G4', key: 'R', edgeId: 'e_d', frac: 0.45, initRed: false },
    ],
    schedule: [],
  },
];
