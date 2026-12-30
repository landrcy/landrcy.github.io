// SPARKGAP — 1912 Grand Banks Night Watches (5 Handcrafted Mysteries + Daily Storm Watch)

export const CHART_W = 1000;
export const CHART_H = 660;

export const STATIONS = {
  MCE: {
    id: 'MCE',
    name: 'MCE CAPE RACE',
    short: 'Cape Race (MCE)',
    x: 635,
    y: 118,
    color: '#b83a2d',
  },
  VCT: {
    id: 'VCT',
    name: 'VCT SABLE ISLAND',
    short: 'Sable Island (VCT)',
    x: 168,
    y: 368,
    color: '#1d4f8a',
  },
};

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function todayDateStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function hashStr(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export const HANDCRAFTED_WATCHES = [
  {
    id: 'w1',
    numeral: 'WATCH I',
    title: 'CQD ON 500 kHz',
    subtitle: 'First Watch · Fog on the Grand Banks',
    qrn: 0.25,
    briefing: 'A freighter has struck pack ice on the international 500 kHz calling band. Lock her signal, find the Bellini-Tosi null from MCE and VCT, and pin the intersection.',
    icebergs: [
      { x: 540, y: 390 }, { x: 660, y: 420 }, { x: 470, y: 465 },
    ],
    ships: [
      {
        callsign: 'MGY',
        name: 'SS ALBATROSS',
        freq: 500.0,
        pitch: 640,
        strength: 1.0,
        drift: 0,
        x: 565,
        y: 418,
        role: 'distress',
        message: 'CQD SOS DE MGY SS ALBATROSS STRUCK PACK ICE TAKING WATER ENGINE DEAD',
      },
    ],
  },
  {
    id: 'w2',
    numeral: 'WATCH II',
    title: 'CROSSED WIRES',
    subtitle: 'Two Vessels · Separate Routine from Distress',
    qrn: 0.36,
    briefing: 'Two steamers are transmitting across the marine band. Decode both Morse tapes to determine which vessel truly requires rescue, then triangulate her bearings.',
    icebergs: [
      { x: 420, y: 310 }, { x: 710, y: 350 }, { x: 605, y: 495 }, { x: 760, y: 460 },
    ],
    ships: [
      {
        callsign: 'MKA',
        name: 'SS BOREALIS',
        freq: 484.0,
        pitch: 560,
        strength: 0.95,
        drift: 0,
        x: 455,
        y: 332,
        role: 'routine',
        message: 'CQ DE MKA SS BOREALIS ALL WELL STEAMING 14 KTS WESTWARD CLEAR SEAS',
      },
      {
        callsign: 'MCR',
        name: 'SS CORMORANT',
        freq: 518.5,
        pitch: 710,
        strength: 0.88,
        drift: 0,
        x: 724,
        y: 446,
        role: 'distress',
        message: 'SOS CQD DE MCR SS CORMORANT BOILER EXPLOSION LISTING PORT NEED AID',
      },
    ],
  },
  {
    id: 'w3',
    numeral: 'WATCH III',
    title: 'THE GHOST ECHO',
    subtitle: 'Expose a False Beacon in the Storm',
    qrn: 0.5,
    briefing: 'Two stations are sending CQD! One is a hoax beacon whose claimed sector contradicts its true RDF fix. Tap the Brass Key (SPACE) to boost faint distant replies.',
    icebergs: [
      { x: 520, y: 265 }, { x: 645, y: 505 }, { x: 795, y: 390 }, { x: 410, y: 515 },
    ],
    ships: [
      {
        callsign: 'MVX',
        name: 'SS VESPER',
        freq: 496.0,
        pitch: 590,
        strength: 1.0,
        drift: 0,
        x: 505,
        y: 238, // Actually far NORTH near shoals, contradicting its SOUTH claim!
        role: 'hoax',
        message: 'CQD DE MVX SS VESPER SINKING IN FAR SOUTHERN BANK SEND SALVAGE TUG',
      },
      {
        callsign: 'MHL',
        name: 'RMS HALCYON',
        freq: 534.0,
        pitch: 750,
        strength: 0.62,
        drift: 0,
        x: 692,
        y: 512,
        role: 'distress',
        message: 'SOS DE MHL RMS HALCYON TRUE DISTRESS SOUTHERN ICE LANE RUDDER LOST',
      },
    ],
  },
  {
    id: 'w4',
    numeral: 'WATCH IV',
    title: 'ICEFIELD RELAY',
    subtitle: 'Three Signals · Automated Buoy & Drifting Liner',
    qrn: 0.62,
    briefing: 'An automated ice-drift beacon and a standby cruiser clutter the spectrum while a damaged liner fades beneath storm static. Isolate the true distress call.',
    icebergs: [
      { x: 375, y: 420 }, { x: 560, y: 315 }, { x: 745, y: 330 }, { x: 825, y: 490 }, { x: 590, y: 545 },
    ],
    ships: [
      {
        callsign: 'ICE4',
        name: 'DRIFT BUOY 4',
        freq: 474.0,
        pitch: 495,
        strength: 0.9,
        drift: 0,
        x: 410,
        y: 445,
        role: 'buoy',
        message: 'AUTO BEACON ICE4 PACK ICE DRIFTING SOUTH 2 KTS NO CREW ABOARD',
      },
      {
        callsign: 'MDN',
        name: 'SS DREADNOUGHT',
        freq: 508.0,
        pitch: 625,
        strength: 0.95,
        drift: 0,
        x: 538,
        y: 310,
        role: 'routine',
        message: 'CQ DE MDN SS DREADNOUGHT STANDING BY FOR RESCUE ORDERS QTH CLEAR',
      },
      {
        callsign: 'MMR',
        name: 'SS MARINER',
        freq: 542.5,
        pitch: 790,
        strength: 0.66,
        drift: 0.6,
        x: 786,
        y: 365,
        role: 'distress',
        message: 'CQD SOS DE MMR SS MARINER HULL CRUSHED BY BERG EASTERN SHELF WATER RISING',
      },
    ],
  },
  {
    id: 'w5',
    numeral: 'WATCH V',
    title: 'BLACKOUT ON THE BANKS',
    subtitle: 'Final Watch · Drifting Carrier & Smuggler Decoy',
    qrn: 0.72,
    briefing: 'Gale static, four overlapping transmitters, and a smuggler decoy faking CQD from the western shallows. Triangulate the genuine passenger liner before her dynamo dies.',
    icebergs: [
      { x: 340, y: 310 }, { x: 495, y: 485 }, { x: 640, y: 350 }, { x: 790, y: 425 }, { x: 695, y: 545 },
    ],
    ships: [
      {
        callsign: 'MSX',
        name: 'SS CORSAIR',
        freq: 489.5,
        pitch: 540,
        strength: 0.95,
        drift: 0,
        x: 815,
        y: 280, // Claims WEST near Sable, actually far EAST!
        role: 'hoax',
        message: 'CQD DE MSX SS CORSAIR AGROUND WEST NEAR SABLE SHOALS SEND CUTTER',
      },
      {
        callsign: 'MTP',
        name: 'SS TRITON',
        freq: 512.0,
        pitch: 660,
        strength: 0.92,
        drift: 0,
        x: 430,
        y: 345,
        role: 'routine',
        message: 'DE MTP SS TRITON MAIL RUN TO HALIFAX BAROMETER FALLING ALL SAFE',
      },
      {
        callsign: 'MCL',
        name: 'RMS CALEDONIA',
        freq: 526.5,
        pitch: 735,
        strength: 0.64,
        drift: 1.1,
        x: 618,
        y: 518,
        role: 'distress',
        message: 'CQD SOS DE MCL RMS CALEDONIA DYNAMO FAILING SOUTHERN DEEP 400 SOULS',
      },
      {
        callsign: 'ICE9',
        name: 'DRIFT BUOY 9',
        freq: 551.0,
        pitch: 470,
        strength: 0.82,
        drift: 0,
        x: 755,
        y: 465,
        role: 'buoy',
        message: 'AUTO BEACON ICE9 HEAVY GROWLERS REPORTED EAST GRAND BANKS',
      },
    ],
  },
];

export function buildDailyWatch() {
  const dateStr = todayDateStr();
  const rng = mulberry32(hashStr(`SPARKGAP-DAILY-${dateStr}`));

  const distressNames = ['RMS VALKYRIE', 'SS OLYMPIA', 'SS NORTHERN STAR', 'RMS HESPERIA'];
  const routineNames = ['SS MERCATOR', 'SS CELTIC', 'SS BRITANNIA', 'SS VERMONT'];
  const hoaxNames = ['SS PHANTOM', 'SS KESTREL', 'SS SIREN', 'SS RAVEN'];

  const f1 = Math.round((472 + rng() * 20) * 2) / 2;
  const f2 = Math.round((502 + rng() * 20) * 2) / 2;
  const f3 = Math.round((532 + rng() * 20) * 2) / 2;

  const dX = Math.round(450 + rng() * 340);
  const dY = Math.round(330 + rng() * 210);
  const dQuad = dY > 430 ? 'SOUTHERN' : 'CENTRAL';

  const rX = Math.round(370 + rng() * 380);
  const rY = Math.round(250 + rng() * 260);

  // Hoax sits far north/east while claiming opposite quadrant!
  const hX = Math.round(690 + rng() * 140);
  const hY = Math.round(230 + rng() * 90);

  const icebergs = [];
  for (let i = 0; i < 5; i++) {
    icebergs.push({
      x: Math.round(340 + rng() * 500),
      y: Math.round(250 + rng() * 300),
    });
  }

  return {
    id: 'daily',
    numeral: `DAILY ${dateStr}`,
    title: 'DAILY STORM WATCH',
    subtitle: 'Seeded North Atlantic Mystery',
    qrn: 0.55,
    briefing: `Daily seeded watch (${dateStr}): one genuine distressed liner, one routine steamer, and one false beacon whose claimed location contradicts its RDF bearings.`,
    icebergs,
    ships: [
      {
        callsign: 'MDY',
        name: distressNames[Math.floor(rng() * distressNames.length)],
        freq: f2,
        pitch: 720,
        strength: 0.72,
        drift: 0.7,
        x: dX,
        y: dY,
        role: 'distress',
        message: `CQD SOS DE MDY ${distressNames[0]} FLOODING IN ${dQuad} BANKS NEED IMMEDIATE AID`,
      },
      {
        callsign: 'MRT',
        name: routineNames[Math.floor(rng() * routineNames.length)],
        freq: f1,
        pitch: 580,
        strength: 0.92,
        drift: 0,
        x: rX,
        y: rY,
        role: 'routine',
        message: `CQ DE MRT CARGO RUN NORMAL HEAVY SWELL ALL CREW SAFE`,
      },
      {
        callsign: 'MHX',
        name: hoaxNames[Math.floor(rng() * hoaxNames.length)],
        freq: f3,
        pitch: 640,
        strength: 0.95,
        drift: 0,
        x: hX,
        y: hY,
        role: 'hoax',
        message: `CQD DE MHX AGROUND IN FAR SOUTHWEST SHOALS SEND TUG IMMEDIATELY`,
      },
    ],
  };
}

export function getAllWatches() {
  return [...HANDCRAFTED_WATCHES, buildDailyWatch()];
}
