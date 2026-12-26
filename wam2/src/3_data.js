// ================= W.A.M. 2.0 — Classes, Specs, Trade-Off Skill Webs, Gear, Goblets & Stages =================

const ORDER = ['warrior', 'archer', 'mage'];
const SPEC_LV = 8;    // Permanent Tier-1 Class Evolution
const SPEC2_LV = 14;  // Permanent Tier-2 Branching Ascension (2 branches per Tier-1!)
const INV_MAX = 24;

// ---------- Classes ----------
const CLS = {
  warrior: {
    id: 'warrior', n: 'Warrior', col: '#ff5260',
    hp: 105, dmg: 14, aps: 1.15, arm: 10, crit: 8,
    defArch: 'sword',
    archs: ['sword', 'axe', 'twin'],
    specs: ['paladin', 'berserker', 'blademaster'],
    desc: 'Sturdy melee fighter. Swords block, Axes cleave, Twin Blades shred.',
  },
  archer: {
    id: 'archer', n: 'Archer', col: '#5ee87a',
    hp: 84, dmg: 13, aps: 1.32, arm: 6, crit: 14,
    defArch: 'shortbow',
    archs: ['shortbow', 'crossbow', 'chakram'],
    specs: ['ranger', 'deadeye', 'tempest'],
    desc: 'Lethal precision ranged hero. Bows volley, Crossbows pierce, Chakrams bounce.',
  },
  mage: {
    id: 'mage', n: 'Mage', col: '#68a8ff',
    hp: 80, dmg: 16, aps: 1.05, arm: 5, crit: 9,
    defArch: 'wand',
    archs: ['wand', 'staff', 'tome'],
    specs: ['pyro', 'cryo', 'chrono'],
    desc: 'Arcane tactician. Wands charge Ult fast, Staves blast AoE, Tomes burn & chill.',
  },
};

// ---------- 3 Weapon Archetypes per Class ----------
const ARCHS = {
  // Warrior
  sword:    { n: 'Sword',       cls: 'warrior', dmgM: 1.00, spdM: 1.00, critB: 0,  block: 0.14, desc: 'Balanced. 14% chance to block 45% dmg.' },
  axe:      { n: 'Greataxe',    cls: 'warrior', dmgM: 1.38, spdM: 0.72, critB: 0,  cleave: 0.38, desc: 'Heavy & slow. Cleaves all foes for 38%.' },
  twin:     { n: 'Twin Blades', cls: 'warrior', dmgM: 0.68, spdM: 1.48, critB: 10, bleed: 0.30, desc: 'Rapid strikes. +10% crit & applies Bleed.' },
  // Archer
  shortbow: { n: 'Shortbow',    cls: 'archer',  dmgM: 0.82, spdM: 1.24, critB: 4,  volley: 0.28, desc: 'Fast draw. 28% chance for extra arrow.' },
  crossbow: { n: 'Crossbow',    cls: 'archer',  dmgM: 1.44, spdM: 0.70, critB: 12, pierce: 0.55, desc: 'Heavy bolts. +12% crit, ignores 55% Shield.' },
  chakram:  { n: 'Chakram',     cls: 'archer',  dmgM: 0.88, spdM: 1.12, critB: 4,  bounce: 0.55, desc: 'Curved blade. Bounces to 1 other foe (55%).' },
  // Mage
  wand:     { n: 'Wand',        cls: 'mage',    dmgM: 0.80, spdM: 1.28, critB: 8,  ultGain: 0.40, desc: 'Quick bolts. +8% crit & +40% Ult charge.' },
  staff:    { n: 'Staff',       cls: 'mage',    dmgM: 1.26, spdM: 0.78, critB: 0,  splash: 0.48, desc: 'Arcane orbs. Splashes all foes for 48%.' },
  tome:     { n: 'Grimoire',    cls: 'mage',    dmgM: 0.92, spdM: 1.02, critB: 2,  burn: 0.35, chill: 0.22, desc: 'Cursed pages. Burns (35%) & Chills (-22%).' },
};

// ---------- 9 Tier-1 Class Evolutions (Unlock Lv 8, PERMANENT LOCK!) ----------
const SPECS = {
  // Warrior
  paladin: {
    id: 'paladin', cls: 'warrior', n: 'Paladin', col: '#ffd659',
    branches: ['sunbreaker', 'bastion'],
    passive: '+25% Armor, +20% HP, reflect 25% dmg taken.',
    ultName: 'SOLAR AEGIS', ultDesc: '4s barrier (-75% dmg), heal 25% HP & blast all foes.',
    hpM: 1.20, armM: 1.25, thorns: 0.25,
  },
  berserker: {
    id: 'berserker', cls: 'warrior', n: 'Berserker', col: '#ff5260',
    branches: ['bloodreaver', 'worldbreaker'],
    passive: 'Gain up to +60% DMG & +35% SPD as HP drops.',
    ultName: 'BLOOD FRENZY', ultDesc: '5s +75% SPD, +35% lifesteal & cleave all foes.',
    rage: 1,
  },
  blademaster: {
    id: 'blademaster', cls: 'warrior', n: 'Blademaster', col: '#e8e8ff',
    branches: ['phantom', 'ronin'],
    passive: '+14% Crit. Attacks have 30% chance to echo for 70%.',
    ultName: 'THOUSAND CUTS', ultDesc: 'Instant 8-hit crit barrage on target + heavy bleed.',
    critB: 14, echo: 0.30,
  },
  // Archer
  ranger: {
    id: 'ranger', cls: 'archer', n: 'Ranger', col: '#5ee87a',
    branches: ['packlord', 'blightstalk'],
    passive: 'Spirit Wolf strikes your target every 1.4s for 75% DMG.',
    ultName: 'PACK STAMPEDE', ultDesc: 'Spectral wolves slam all foes & stun them 2.2s.',
    wolf: 1,
  },
  deadeye: {
    id: 'deadeye', cls: 'archer', n: 'Deadeye', col: '#ff9642',
    branches: ['voidsniper', 'galemark'],
    passive: '+12% Crit, +55% Crit DMG. Crits ignore enemy Shields.',
    ultName: 'TRUE SHOT', ultDesc: 'Piercing shot: executes foes <35% HP, huge boss dmg.',
    critB: 12, critDmgB: 0.55, critPierce: 1,
  },
  tempest: {
    id: 'tempest', cls: 'archer', n: 'Tempest', col: '#4ce8ff',
    branches: ['thunderlord', 'frostgale'],
    passive: 'Every 4th shot chains lightning to all foes for 85%.',
    ultName: 'STORMCALL', ultDesc: '5s hyper speed: every shot chains lightning & chills.',
    chain4: 0.85,
  },
  // Mage
  pyro: {
    id: 'pyro', cls: 'mage', n: 'Pyromancer', col: '#ff7040',
    branches: ['cinderlord', 'hellwarlock'],
    passive: 'Hits ignite targets; burning foes explode on death (65%).',
    ultName: 'SUPERNOVA', ultDesc: 'Detonate all burns for 2.5x + massive AoE blast.',
    burnB: 0.30, ignitePop: 0.65,
  },
  cryo: {
    id: 'cryo', cls: 'mage', n: 'Cryomancer', col: '#78e6ff',
    branches: ['glacial', 'rimeweaver'],
    passive: 'Hits chill foes (-28% spd); every 5th hit freezes 1.6s.',
    ultName: 'ABSOLUTE ZERO', ultDesc: 'Freeze ALL foes & bosses 3s + shatter for 2.4x dmg.',
    chillB: 0.28, freeze5: 1.6,
  },
  chrono: {
    id: 'chrono', cls: 'mage', n: 'Chronomancer', col: '#c898ff',
    branches: ['paradox', 'astral'],
    passive: '+30% Ult charge & 22% chance to double-cast spells.',
    ultName: 'TIME WARP', ultDesc: '5s 2x Attack Speed, double-casts & foes slowed 60%.',
    ultGainB: 0.30, echo: 0.22,
  },
};

// ---------- 18 Tier-2 Branching Ascensions (Unlock Lv 14, 2 per Tier-1, PERMANENT LOCK!) ----------
const SPECS2 = {
  // Paladin branches
  sunbreaker: {
    id: 'sunbreaker', parent: 'paladin', cls: 'warrior', n: 'Sunbreaker', col: '#ffe066',
    passive: '+25% DMG & attacks smite all foes for 28% holy AoE. Ult blasts 2x!',
    ultName: 'SOLAR CATACLYSM',
    fx: { dmgM: 1.25, splashB: 0.28, ultPow: 0.85 },
  },
  bastion: {
    id: 'bastion', parent: 'paladin', cls: 'warrior', n: 'Bastion Saint', col: '#fff2b0',
    passive: '+30% HP, +40% ARM, +35% Reflect & Solar Aegis grants 2.8s Invuln!',
    ultName: 'IMMORTAL AEGIS',
    fx: { hpM: 1.30, armM: 1.40, thornsB: 0.35, ascBastion: 1 },
  },
  // Berserker branches
  bloodreaver: {
    id: 'bloodreaver', parent: 'berserker', cls: 'warrior', n: 'Bloodreaver', col: '#ff3058',
    passive: '+10% Lifesteal, +45% Bleed & Blood Frenzy lasts 7s!',
    ultName: 'CRIMSON RAMPAGE',
    fx: { steal: 0.10, bleedB: 0.45, ascBlood: 1 },
  },
  worldbreaker: {
    id: 'worldbreaker', parent: 'berserker', cls: 'warrior', n: 'Worldbreaker', col: '#ff7040',
    passive: '+35% DMG, pierce 60% Shields & Blood Frenzy auto-crits every hit!',
    ultName: 'WORLD SHATTER',
    fx: { dmgM: 1.35, pierce: 0.60, ascWorld: 1 },
  },
  // Blademaster branches
  phantom: {
    id: 'phantom', parent: 'blademaster', cls: 'warrior', n: 'Phantom Duelist', col: '#a8d8ff',
    passive: '+22% Dodge, +22% Echo chance & Thousand Cuts strikes 12 times!',
    ultName: 'PHANTOM BLUR',
    fx: { dodgeB: 0.22, echoB: 0.22, ascPhantom: 1 },
  },
  ronin: {
    id: 'ronin', parent: 'blademaster', cls: 'warrior', n: 'Crimson Ronin', col: '#ff5278',
    passive: '+16% Crit, +65% Crit DMG & Thousand Cuts inflicts 2x Bleed!',
    ultName: 'CRIMSON SEVER',
    fx: { critB: 16, critDmgB: 0.65, bleedM: 0.80, ascRonin: 1 },
  },
  // Ranger branches
  packlord: {
    id: 'packlord', parent: 'ranger', cls: 'archer', n: 'Alpha Packlord', col: '#78ff96',
    passive: 'Twin Spirit Wolves strike every 0.95s & Pack Stampede stuns 3.2s!',
    ultName: 'ALPHA STAMPEDE',
    fx: { ascPack: 1, dmgM: 1.15 },
  },
  blightstalk: {
    id: 'blightstalk', parent: 'ranger', cls: 'archer', n: 'Blight Stalker', col: '#9eff3b',
    passive: 'Wolf & shots apply Venom (+40% DMG vs poisoned/statused foes)!',
    ultName: 'PLAGUE HUNT',
    fx: { venomHit: 0.40, statusDmg: 0.40, dotM: 0.45 },
  },
  // Deadeye branches
  voidsniper: {
    id: 'voidsniper', parent: 'deadeye', cls: 'archer', n: 'Void Sniper', col: '#ffb84d',
    passive: '+90% Crit DMG & True Shot executes <45% and deals 6x boss DMG!',
    ultName: 'OBLIVION SHOT',
    fx: { critDmgB: 0.90, ascVoidSnipe: 1 },
  },
  galemark: {
    id: 'galemark', parent: 'deadeye', cls: 'archer', n: 'Gale Marksman', col: '#66f0ff',
    passive: '+32% ATK SPD, +30% Volley & True Shot pierces ALL enemies!',
    ultName: 'GALE BARRAGE',
    fx: { spdM: 1.32, volleyB: 0.30, ascGale: 1 },
  },
  // Tempest branches
  thunderlord: {
    id: 'thunderlord', parent: 'tempest', cls: 'archer', n: 'Thunderlord', col: '#5ce8ff',
    passive: 'Chain lightning procs every 2nd shot (+30% DMG) & Stormcall 7s!',
    ultName: 'THUNDER REIGN',
    fx: { dmgM: 1.25, ascThunder: 1 },
  },
  frostgale: {
    id: 'frostgale', parent: 'tempest', cls: 'archer', n: 'Frostgale', col: '#b0f4ff',
    passive: 'Shots Chill -35% & Stormcall Freezes ALL foes 2.5s on cast!',
    ultName: 'BLIZZARD STORM',
    fx: { chillB: 0.35, statusDmg: 0.30, ascFrostgale: 1 },
  },
  // Pyromancer branches
  cinderlord: {
    id: 'cinderlord', parent: 'pyro', cls: 'mage', n: 'Cinder Sovereign', col: '#ff5228',
    passive: '+75% Burn DMG, +50% death blast & Supernova detonates for 3.6x!',
    ultName: 'CATACLYSM NOVA',
    fx: { dotM: 0.75, ignitePop: 0.50, ultPow: 0.65 },
  },
  hellwarlock: {
    id: 'hellwarlock', parent: 'pyro', cls: 'mage', n: 'Hellfire Warlock', col: '#ff4080',
    passive: '+12% Spell Steal vs burning foes & Supernova heals 28% Max HP!',
    ultName: 'SOUL INFERNO',
    fx: { statusSteal: 0.12, ultHeal: 0.28, hpM: 1.20 },
  },
  // Cryomancer branches
  glacial: {
    id: 'glacial', parent: 'cryo', cls: 'mage', n: 'Glacial Monarch', col: '#a0f0ff',
    passive: 'Every 3rd cast Freezes 2s & Absolute Zero freezes 4.2s (3.2x)!',
    ultName: 'ETERNAL WINTER',
    fx: { ascGlacial: 1, ultPow: 0.45 },
  },
  rimeweaver: {
    id: 'rimeweaver', parent: 'cryo', cls: 'mage', n: 'Rime Weaver', col: '#68b8ff',
    passive: '+45% DMG vs Chilled/Frozen & start every wave w/ 35% Frost Shield!',
    ultName: 'SHATTERING RIME',
    fx: { statusDmg: 0.45, waveShield: 0.35 },
  },
  // Chronomancer branches
  paradox: {
    id: 'paradox', parent: 'chrono', cls: 'mage', n: 'Paradox Weaver', col: '#d8a8ff',
    passive: '+25% Double-Cast, +45% Ult Charge & Time Warp lasts 7s!',
    ultName: 'INFINITE LOOP',
    fx: { echoB: 0.25, ultGainB: 0.45, ascParadox: 1 },
  },
  astral: {
    id: 'astral', parent: 'chrono', cls: 'mage', n: 'Astral Reaver', col: '#ff96e8',
    passive: '+25% DMG, +16% Crit & Time Warp blasts all foes + slows 75%!',
    ultName: 'ASTRAL COLLAPSE',
    fx: { dmgM: 1.25, critB: 16, ascAstral: 1 },
  },
};

// ---------- Level-Up Stat Points (1/level after Lv1, Free Respec) ----------
const STAT_DEFS = [
  { k: 'vig', n: 'Vigor',     short: 'HP',   desc: '+10% Max HP per pt',  col: '#5ee87a' },
  { k: 'mig', n: 'Might',     short: 'DMG',  desc: '+8% Damage per pt',   col: '#ff5260' },
  { k: 'grd', n: 'Guard',     short: 'ARM',  desc: '+7 Armor per pt',     col: '#68a8ff' },
  { k: 'hst', n: 'Haste',     short: 'SPD',  desc: '+5.5% Atk Spd / pt',  col: '#ffd659' },
  { k: 'prc', n: 'Precision', short: 'CRIT', desc: '+3% Crit, +8% CD',    col: '#c898ff' },
];

// ---------- Three Goblets-Style 5x6 Orthogonal Icon Skill Tree (30 Nodes per Class, 6 Tiers!) ----------
// Grid coordinates: col 0..4, row 0..5. Scroll smoothly across 6 deep tiers!
const SHARED_NODES = [
  // Row 0 (Tier 1: Origin + Forge/Goblet)
  { id: 'root',        col: 2, row: 0, root: true, ic: 'sk_origin',     tag: 'ORIGIN',
    n: 'Hero Crest',       up: 'Branch outward & deep through 6 tiers to unlock abilities!', down: '' },
  { id: 'forge_luck',  col: 0, row: 0, req: ['c1'], ic: 'sk_forge_luck', tag: 'FORGE',
    n: 'Master Smelter',   up: '+35% Rare/Mythic luck & Forge charges 25% faster.', down: '' },
  { id: 'gob_spark',   col: 4, row: 0, req: ['c2'], ic: 'sk_gob_spark',  tag: 'GOBLET',
    n: 'Chalice Surge',    up: 'Any Goblet trigger blasts all foes (180%) + 0.8s stun.', down: '' },

  // Row 1 (Tier 2: Center Sunder + Right Aegis)
  { id: 'shield_brk',  col: 2, row: 1, req: ['root'], ic: 'sk_shield_brk', tag: 'ABILITY',
    n: 'Sunder Strike',    up: 'Every 4th hit deals 2.5x vs Barriers & pierces 75% Shield.', down: '' },
  { id: 'ward_wave',   col: 4, row: 1, req: ['gob_spark', 'c5'], ic: 'sk_ward_wave', tag: 'ABILITY',
    n: 'Runic Aegis',      up: 'Start each wave w/ 30% HP Barrier + purge Slow/Poison <50%.', down: '-14% Base Max HP',
    fx: { waveShield: 0.30, purge50: 1, hpM: 0.86 } },

  // Row 2 (Tier 3: Relics, Execution, Anti-Heal, Goblet Refill)
  { id: 'relic_amp',   col: 0, row: 2, req: ['c3'], ic: 'sk_relic_amp',  tag: 'FORGE',
    n: 'Relic Resonance',  up: 'Each equipped Unique gives +12% All Stats; Infuse -30% cost.', down: '',
    fx: { relicAmp: 0.12, infuseDisc: 0.30 } },
  { id: 'exec_fin',    col: 1, row: 2, req: ['c4', 'shield_brk'], ic: 'sk_exec_fin', tag: 'ABILITY',
    n: 'Reaper\'s Toll',   up: 'Execute foes <22% HP (+35% boss <30%) + kill +25% SPD 2s.', down: '-12% DMG vs foes >75% HP',
    fx: { exec: 0.22, killHaste: 1, openPen: -0.12 } },
  { id: 'anti_heal',   col: 2, row: 2, req: ['shield_brk'], ic: 'sk_anti_heal', tag: 'ABILITY',
    n: 'Cursed Brand',     up: 'Hits brand foes 4s: -80% Enemy Healing & +20% DMG taken.', down: 'Take +10% more damage',
    fx: { antiHeal: 0.80, brandAmp: 0.20, takenM: 1.10 } },
  { id: 'gob_refill',  col: 4, row: 2, req: ['ward_wave'], ic: 'sk_gob_refill', tag: 'GOBLET',
    n: 'Fourth Draught',   up: 'Refill Goblet Slot 1 on Boss waves & every 2nd Abyss wave!', down: '-10% Base Max HP',
    fx: { gobRefill: 1, hpM: 0.90 } },

  // Row 3 (Tier 4: Forge Mastery, Soul Harvest, Vanguard, Goblet Echo)
  { id: 'mythic_forge',col: 0, row: 3, req: ['relic_amp'], ic: 'sk_mythic_forge', tag: 'FORGE',
    n: 'Mythic Anvil',     up: 'Smelting grants +35% Scrap & Forge rolls +1 bonus Rarity luck.', down: '' },
  { id: 'soul_harv',   col: 1, row: 3, req: ['exec_fin'], ic: 'sk_soul_harv', tag: 'ABILITY',
    n: 'Soul Harvester',   up: 'Every kill restores 8% Max HP & grants +12% Ult charge!', down: '',
    fx: { killHeal: 0.08, killUlt: 0.12 } },
  { id: 'vanguard',    col: 2, row: 3, req: ['anti_heal'], ic: 'sk_vanguard', tag: 'ABILITY',
    n: 'Vanguard Crest',   up: 'Take -25% DMG for first 4s each wave & start w/ +18% Ult.', down: '',
    fx: { vanguard4: 1, startUlt: 0.18 } },
  { id: 'gob_echo',    col: 4, row: 3, req: ['gob_refill'], ic: 'sk_gob_echo', tag: 'GOBLET',
    n: 'Chalice Echo',     up: 'All Goblet buffs last +2.5s longer & trigger +8% earlier!', down: '',
    fx: { gobDur: 2.5, gobEarly: 0.08 } },

  // Row 4 (Tier 5: Grandmaster Synergies & Heavy Trade-Offs)
  { id: 'blood_rite',  col: 0, row: 4, req: ['mythic_forge'], ic: 'sk_blood_rite', tag: 'ABILITY',
    n: 'Blood Rite',       up: 'Crits heal 3% HP & stack +6% Fury DMG (max +36% per wave).', down: '-18% Armor',
    fx: { critFury: 0.06, critHeal: 0.03, armM: 0.82 } },
  { id: 'ult_over',    col: 1, row: 4, req: ['soul_harv'], ic: 'sk_ult_over', tag: 'ABILITY',
    n: 'Overdrive Core',   up: 'Crits +8% Ult charge; Ult resets attack & +40% power.', down: '-12% Basic Attack DMG',
    fx: { critUlt: 0.08, ultReset: 1, ultPow: 0.40, dmgM: 0.88 } },
  { id: 'glass_key',   col: 2, row: 4, req: ['vanguard'], ic: 'sk_glass_key', tag: 'ABILITY',
    n: 'Glass Overlord',   up: '+55% DMG, +18% Crit, +40% Ability Power & DoTs can Crit!', down: '-32% Max HP & -30% Armor',
    fx: { dmgM: 1.55, critB: 18, procPow: 0.40, dotCrit: 1, hpM: 0.68, armM: 0.70 } },
  { id: 'tempo',       col: 3, row: 4, req: ['c9'], ic: 'sk_tempo', tag: 'ABILITY',
    n: 'Momentum',         up: 'Every 3s in a wave grants +9% SPD & +8% DMG (max 5 stacks).', down: '-10% opening DMG',
    fx: { tempo: 1, openPen: -0.10 } },
  { id: 'second_w',    col: 4, row: 4, req: ['gob_echo'], ic: 'sk_second_w', tag: 'ABILITY',
    n: 'Phoenix Pact',     up: 'Revive once/stage at 40% HP + 2.2s Freeze + shockwave!', down: '-18% Base Max HP',
    fx: { revive: 1, hpM: 0.82 } },

  // Row 5 (Tier 6: 3 Shared Gold-Crowned Mythic Capstones!)
  { id: 'godslayer',   col: 1, row: 5, key: true, req: ['ult_over'], ic: 'sk_godslayer', tag: 'KEYSTONE',
    n: 'Godslayer',        up: '+45% Boss/Elite DMG; every 5th hit deals +4% foe Max HP!', down: '-15% DMG vs normal mobs',
    fx: { bossDmg: 0.45, hpShred5: 0.04, mobPen: -0.15 } },
  { id: 'abyss_sov',   col: 2, row: 5, key: true, req: ['glass_key'], ic: 'sk_abyss_sov', tag: 'KEYSTONE',
    n: 'Abyss Sovereign',  up: 'Halve Abyss Heal Curse & Armor Shred; +25% All Stats in Abyss!', down: 'Take +12% more damage',
    fx: { abyssSov: 1, takenM: 1.12 } },
  { id: 'eternal_gob', col: 4, row: 5, key: true, req: ['second_w'], ic: 'sk_eternal_gob', tag: 'KEYSTONE',
    n: 'Eternal Chalice',  up: 'Refill ALL 3 Goblets on final wave & active Goblets +25% DMG!', down: '-22% Base Max HP',
    fx: { eternalGob: 1, hpM: 0.78 } },
];

// 9 Unique Class Ability, Mastery & Apex Keystone Nodes per Class (ids c1..c9)
const CLASS_NODES = {
  warrior: [
    { id: 'c1', col: 1, row: 0, req: ['root'], ic: 'sk_w_whirl', tag: 'ABILITY',
      n: 'Whirlwind',        up: 'Every 4th attack spins & slashes ALL foes for 115% DMG.', down: '',
      fx: { whirl4: 1.15 } },
    { id: 'c2', col: 3, row: 0, req: ['root'], ic: 'sk_w_shout', tag: 'ABILITY',
      n: 'War Cry',          up: 'Start every wave with +40% ATK SPD & +25% DMG for 4s.', down: '',
      fx: { warCry: 4.0 } },
    { id: 'c3', col: 0, row: 1, req: ['forge_luck', 'c4'], ic: 'sk_w_leap', tag: 'ABILITY',
      n: 'Execution Leap',   up: 'Kills trigger an instant free Leap Strike (140% DMG).', down: '',
      fx: { killLeap: 1.40 } },
    { id: 'c4', col: 1, row: 1, req: ['c1'], ic: 'sk_w_bash', tag: 'ABILITY',
      n: 'Shield Bash',      up: 'Every 5th attack slams target for 130% DMG + 1.4s Stun.', down: '',
      fx: { bash5: 1.30 } },
    { id: 'c5', col: 3, row: 1, req: ['c2'], ic: 'sk_w_riposte', tag: 'ABILITY',
      n: 'Counter Riposte',  up: '45% chance on hit/block to Riposte 110% (auto-crit on Block).', down: '',
      fx: { riposte: 1.10 } },
    { id: 'c6', col: 3, row: 2, req: ['c5', 'shield_brk'], ic: 'sk_w_blood', tag: 'ABILITY',
      n: 'Bloodlust',        up: 'Hits inflict 45% Bleed/3s & +8% Lifesteal below 55% HP.', down: 'Goblet heals cut by 35%',
      fx: { bleedB: 0.45, lowSteal: 0.08, gobHealM: 0.65 } },
    { id: 'c9', col: 3, row: 3, req: ['c6'], ic: 'sk_w_master', tag: 'MASTERY',
      n: 'Battle Mastery',   up: '+14% Block, +20% Cleave, +10% Crit & +20% Ability Power!', down: '',
      fx: { blockB: 0.14, splashB: 0.20, critB: 10, procPow: 0.20 } },
    { id: 'c7', col: 0, row: 5, key: true, req: ['blood_rite'], ic: 'sk_w_berserk', tag: 'KEYSTONE',
      n: 'Deathblade Avatar',up: 'All hits cleave 35%, 28% Double-Strike & Bleeds explode!', down: 'Take +18% more damage',
      fx: { splashB: 0.35, echoB: 0.28, bleedPop: 0.85, takenM: 1.18 } },
    { id: 'c8', col: 3, row: 5, key: true, req: ['tempo'], ic: 'sk_w_titan', tag: 'KEYSTONE',
      n: 'Titan Juggernaut', up: '+45% HP, +35% ARM; every 3rd hit taken triggers 150% Slam!', down: '-22% Attack Speed',
      fx: { hpM: 1.45, armM: 1.35, slam3: 1.50, spdM: 0.78 } },
  ],
  archer: [
    { id: 'c1', col: 1, row: 0, req: ['root'], ic: 'sk_a_volley', tag: 'ABILITY',
      n: 'Split Volley',     up: 'Every 3rd shot fires a 3-arrow fan hitting 3 foes (85% each).', down: '',
      fx: { fan3: 0.85 } },
    { id: 'c2', col: 3, row: 0, req: ['root'], ic: 'sk_a_venom', tag: 'ABILITY',
      n: 'Venom Arrows',     up: 'Shots apply stacking 35% Venom/3s & cut healing by 35%.', down: '',
      fx: { venomHit: 0.35 } },
    { id: 'c3', col: 0, row: 1, req: ['forge_luck', 'c4'], ic: 'sk_a_rico', tag: 'ABILITY',
      n: 'Ricochet Shot',    up: 'Arrows bounce to a 2nd enemy for 65% DMG (stacks w/ Chakram).', down: '',
      fx: { rico: 0.65 } },
    { id: 'c4', col: 1, row: 1, req: ['c1'], ic: 'sk_a_trap', tag: 'ABILITY',
      n: 'Frost Snare',      up: 'Wave start snaps a Trap on front foe: 2s Freeze & -30% SPD 5s.', down: '',
      fx: { snareTrap: 2.0 } },
    { id: 'c5', col: 3, row: 1, req: ['c2'], ic: 'sk_a_shadow', tag: 'ABILITY',
      n: 'Shadowstep',       up: '+22% Dodge; dodging fires a guaranteed-Crit Counter (140%).', down: '-25% Armor',
      fx: { dodgeB: 0.22, dodgeShot: 1.40, armM: 0.75 } },
    { id: 'c6', col: 3, row: 2, req: ['c5', 'shield_brk'], ic: 'sk_a_mark', tag: 'ABILITY',
      n: 'Hunter\'s Mark',   up: '+11% DMG per consecutive hit on same foe (max +77%).', down: 'Switching targets resets stack',
      fx: { focusStack: 0.11 } },
    { id: 'c9', col: 3, row: 3, req: ['c6'], ic: 'sk_a_master', tag: 'MASTERY',
      n: 'Hunt Mastery',     up: '+20% ATK SPD & every 5th shot is a guaranteed Crit!', down: '',
      fx: { spdM: 1.20, crit5: 1 } },
    { id: 'c7', col: 0, row: 5, key: true, req: ['blood_rite'], ic: 'sk_a_rain', tag: 'KEYSTONE',
      n: 'Rain of Arrows',   up: 'Every 6th shot showers ALL foes 3x (60% each) + Venom!', down: '-15% Attack Speed',
      fx: { rain6: 0.60, spdM: 0.85 } },
    { id: 'c8', col: 3, row: 5, key: true, req: ['tempo'], ic: 'sk_a_snipe', tag: 'KEYSTONE',
      n: 'Deadeye Execution',up: '+85% Crit DMG; Crits pierce 100% Shields & stun 0.35s!', down: '-22% Attack Speed',
      fx: { critDmgB: 0.85, critPierce: 1, critStun: 0.35, spdM: 0.78 } },
  ],
  mage: [
    { id: 'c1', col: 1, row: 0, req: ['root'], ic: 'sk_m_chain', tag: 'ABILITY',
      n: 'Chain Lightning',  up: 'Every 3rd cast arcs Lightning across 3 foes for 95% DMG.', down: '',
      fx: { chain3: 0.95 } },
    { id: 'c2', col: 3, row: 0, req: ['root'], ic: 'sk_m_ignite', tag: 'ABILITY',
      n: 'Living Bomb',      up: 'Spells Burn (40%); burning foes explode on death (95% AoE).', down: '',
      fx: { burnB: 0.40, ignitePop: 0.95 } },
    { id: 'c3', col: 0, row: 1, req: ['forge_luck', 'c4'], ic: 'sk_m_meteor', tag: 'ABILITY',
      n: 'Starfall Meteor',  up: 'Every 5th cast drops a Meteor (210% + 70% AoE splash)!', down: 'Costs 2% HP per Meteor',
      fx: { meteor5: 2.10, meteorCost: 0.02 } },
    { id: 'c4', col: 1, row: 1, req: ['c1'], ic: 'sk_m_nova', tag: 'ABILITY',
      n: 'Frost Nova',       up: 'Wave start & every 7s: Freeze all foes 1.1s & Chill -30%.', down: '',
      fx: { frostNova: 7.0 } },
    { id: 'c5', col: 3, row: 1, req: ['c2'], ic: 'sk_m_siphon', tag: 'ABILITY',
      n: 'Soul Siphon',      up: '+10% Spell Steal & +35% DMG vs Chilled/Burning foes.', down: '-12% DMG vs clean foes',
      fx: { statusSteal: 0.10, statusDmg: 0.35, cleanPen: -0.12 } },
    { id: 'c6', col: 3, row: 2, req: ['c5', 'shield_brk'], ic: 'sk_m_echo', tag: 'ABILITY',
      n: 'Arcane Echo',      up: '30% chance any spell Double-Casts (charges procs faster!).', down: '-15% Cast Speed',
      fx: { echoB: 0.30, spdM: 0.85 } },
    { id: 'c9', col: 3, row: 3, req: ['c6'], ic: 'sk_m_master', tag: 'MASTERY',
      n: 'Arcane Mastery',   up: '+25% Ability Power, +25% Ult Charge & +20% DoT DMG!', down: '',
      fx: { procPow: 0.25, ultGainB: 0.25, dotM: 0.20 } },
    { id: 'c7', col: 0, row: 5, key: true, req: ['blood_rite'], ic: 'sk_m_arch', tag: 'KEYSTONE',
      n: 'Void Singularity', up: 'Every 4th cast strips enemy Barrier & +40% Magic Vuln 3s!', down: '-20% Base Max HP',
      fx: { sing4: 0.40, hpM: 0.80 } },
    { id: 'c8', col: 3, row: 5, key: true, req: ['tempo'], ic: 'sk_m_lich', tag: 'KEYSTONE',
      n: 'Frostfire Conduit',up: 'All spells Burn & Chill; Frost Nova & Chain proc 2x faster!', down: 'Goblet heals cut by 45%',
      fx: { burnB: 0.25, chillB: 0.25, conduit2x: 1, gobHealM: 0.55 } },
  ],
};

function getSkillWeb(cls) {
  return [...SHARED_NODES, ...(CLASS_NODES[cls] || [])];
}
function hasSkill(s, id) { return !!(s && s.skills && s.skills[id]); }
function pruneSkills(s) {
  if (!s || !s.skills) return;
  const valid = new Set(getSkillWeb(s.cls).map(n => n.id));
  for (const k of Object.keys(s.skills)) if (!valid.has(k)) delete s.skills[k];
}
function canTakeNode(s, node) {
  if (node.root) return false;
  if (s.skills[node.id]) return false;
  if (skillPointsLeft(s) <= 0) return false;
  return node.req.some(r => r === 'root' || s.skills[r]);
}
function canRefundNode(s, node) {
  if (node.root || !s.skills[node.id]) return false;
  // Ensure remaining taken nodes stay connected to root
  const web = getSkillWeb(s.cls);
  const owned = new Set(Object.keys(s.skills).filter(k => s.skills[k] && k !== node.id));
  const seen = new Set(['root']);
  const q = ['root'];
  while (q.length) {
    const cur = q.shift();
    for (const n of web) {
      if (owned.has(n.id) && !seen.has(n.id) && n.req && n.req.includes(cur)) {
        seen.add(n.id); q.push(n.id);
      }
    }
  }
  for (const id of owned) if (!seen.has(id)) return false;
  return true;
}

// ---------- Gear, Rarities & 18 Named Uniques ----------
const SLOTS = ['weapon', 'helm', 'armor', 'boots', 'ring', 'charm'];
const SLOT_NAME = { weapon: 'Weapon', helm: 'Helm', armor: 'Armor', boots: 'Boots', ring: 'Ring', charm: 'Charm' };
const RAR = [
  { n: 'Plain',   c: '#a8a8b4', mult: 1.00, extra: 0, smeltVal: 1 },
  { n: 'Blue',    c: '#5ca8ff', mult: 1.16, extra: 1, smeltVal: 2 },
  { n: 'Green',   c: '#5ee87a', mult: 1.34, extra: 1, smeltVal: 4 },
  { n: 'Red',     c: '#ff5260', mult: 1.54, extra: 2, smeltVal: 7 },
  { n: 'Ancient', c: '#ffa840', mult: 1.78, extra: 2, smeltVal: 11 },
  { n: 'Mythic',  c: '#ffffff', mult: 2.06, extra: 3, smeltVal: 16 },
];
const MAT_NAMES = ['Iron', 'Ash', 'Steel', 'Obsidian', 'Void'];
const STAT_LABEL = { dmg: 'DMG', hp: 'HP', arm: 'ARM', crit: '% CRIT', spd: '% SPD', steal: '% STEAL' };

// 18 Build-Defining Named Uniques (6 per class across slots!)
const UNIQUES = {
  warrior: [
    { u: 'emberfang',   slot: 'weapon', arch: 'sword', n: 'Emberfang',     desc: 'Swings ignite all foes (35% Burn).',       fx: { burnB: 0.35 } },
    { u: 'worldcleaver',slot: 'weapon', arch: 'axe',   n: 'Worldcleaver',  desc: 'Cleave +30% wider & +20% Crit DMG.',       fx: { splashB: 0.30, critDmgB: 0.20 } },
    { u: 'bloodfangs',  slot: 'weapon', arch: 'twin',  n: 'Bloodfangs',    desc: '+10% Lifesteal & Bleed ticks 50% harder.', fx: { steal: 0.10, bleedM: 0.50 } },
    { u: 'aegisplate',  slot: 'armor',                 n: 'Aegis Plate',   desc: 'Block the first 2 hits every wave.',       fx: { waveBlock: 2 } },
    { u: 'thorncrown',  slot: 'helm',                  n: 'Crown of Thorns',desc: 'Reflect 40% dmg & +15% Max HP.',          fx: { thornsB: 0.40, hpM: 1.15 } },
    { u: 'warheart',    slot: 'charm',                 n: 'Warheart',      desc: '+35% Ult charge & heal 10% on Ult.',       fx: { ultGainB: 0.35, ultHeal: 0.10 } },
  ],
  archer: [
    { u: 'starbow',     slot: 'weapon', arch: 'shortbow', n: 'Starbow',    desc: 'Volley +30% & arrows chain 20% splash.',   fx: { volleyB: 0.30, splashB: 0.20 } },
    { u: 'godpiercer',  slot: 'weapon', arch: 'crossbow', n: 'Godpiercer', desc: 'Ignore 100% Shields & +35% Boss DMG.',     fx: { pierce: 1.0, bossDmg: 0.35 } },
    { u: 'voiddisc',    slot: 'weapon', arch: 'chakram',  n: 'Void Disc',  desc: 'Bounces hit 2 extra foes & apply Slow.',   fx: { extraBounce: 1, chillB: 0.20 } },
    { u: 'foxhood',     slot: 'helm',                     n: 'Fox Hood',   desc: '+15% Dodge & +15% Attack Speed.',          fx: { dodgeB: 0.15, spdM: 1.15 } },
    { u: 'hawkring',    slot: 'ring',                     n: 'Hawk Signet',desc: '+12% Crit & crits deal +40% DMG.',         fx: { critB: 12, critDmgB: 0.40 } },
    { u: 'packhorn',    slot: 'charm',                    n: 'Pack Horn',  desc: '+30% DMG while below 75% HP.',             fx: { low75Dmg: 0.30 } },
  ],
  mage: [
    { u: 'echowand',    slot: 'weapon', arch: 'wand',  n: 'Echo Wand',     desc: '25% double-cast & +25% Ult charge.',       fx: { echoB: 0.25, ultGainB: 0.25 } },
    { u: 'ruinstaff',   slot: 'weapon', arch: 'staff', n: 'Staff of Ruin', desc: 'Splash +35% & crits stun target 0.4s.',    fx: { splashB: 0.35, critStun: 0.4 } },
    { u: 'frosttome',   slot: 'weapon', arch: 'tome',  n: 'Frost Codex',   desc: 'Chill +20% stronger & +30% vs Chilled.',   fx: { chillB: 0.20, statusDmg: 0.30 } },
    { u: 'starhat',     slot: 'helm',                  n: 'Hat of Stars',  desc: '+20% Ult power & start waves at 25% Ult.', fx: { ultPow: 0.20, startUlt: 0.25 } },
    { u: 'voidmantle',  slot: 'armor',                 n: 'Void Mantle',   desc: 'Start each wave with 25% HP Shield.',      fx: { waveShield: 0.25 } },
    { u: 'emberorb',    slot: 'charm',                 n: 'Ember Heart',   desc: 'Burns & Bleeds deal +50% damage.',         fx: { dotM: 0.50 } },
  ],
};

function makeStarterWeapon(cls) {
  const C = CLS[cls];
  const arch = C.defArch;
  return {
    id: save ? save.nextId++ : 1,
    slot: 'weapon', cls, arch, rar: 0, ilvl: 1,
    name: 'Iron ' + ARCHS[arch].n,
    mods: { dmg: 4 },
  };
}

function statRoll(st, ilvl, rar) {
  const g = Math.pow(1.15, ilvl - 1) * RAR[rar].mult;
  switch (st) {
    case 'dmg':   return Math.max(2, Math.round(4.2 * g));
    case 'hp':    return Math.max(8, Math.round(17 * g));
    case 'arm':   return Math.max(2, Math.round(3.8 * g));
    case 'crit':  return Math.min(16, 2 + Math.round(rar * 1.8) + Math.floor(ilvl / 5));
    case 'spd':   return Math.min(24, 3 + Math.round(rar * 2.5) + Math.floor(ilvl / 4));
    case 'steal': return Math.min(8, 2 + rar + Math.floor(ilvl / 7));
  }
  return 1;
}

function rollRarity(minR = 0, bonus = 0) {
  const luck = (typeof save !== 'undefined' ? ((hasSkill(save, 'forge_luck') ? 0.35 : 0) + (hasSkill(save, 'mythic_forge') ? 0.40 : 0)) : 0);
  const base = [48, 28, 14, 6, 3, 1];
  const w = base.map((v, i) => i < minR ? 0 : v * (1 + (bonus + luck) * i));
  let tot = w.reduce((a, b) => a + b, 0);
  let r = Math.random() * tot;
  for (let i = 0; i < w.length; i++) { r -= w[i]; if (r <= 0) return i; }
  return minR;
}

const SLOT_EXTRAS = {
  weapon: ['dmg', 'spd', 'crit', 'steal'],
  helm:   ['hp', 'arm', 'crit', 'spd'],
  armor:  ['hp', 'arm', 'steal'],
  boots:  ['spd', 'hp', 'arm'],
  ring:   ['dmg', 'crit', 'spd', 'steal'],
  charm:  ['dmg', 'hp', 'crit', 'arm'],
};

function makeItem(ilvl, cls, opts = {}) {
  cls = cls || (save && save.cls) || 'warrior';
  const slot = opts.slot || pick(SLOTS);
  const rar = opts.forceRar != null ? opts.forceRar : rollRarity(opts.minR || 0, opts.bonus || 0);
  const it = { id: save ? save.nextId++ : Math.floor(Math.random() * 1e6), slot, cls, rar, ilvl: Math.max(1, ilvl), mods: {} };

  // Chance for a Named Unique on Ancient/Mythic (or forced)
  const uPool = UNIQUES[cls].filter(u => u.slot === slot);
  if (opts.forceUnique || (rar >= 4 && uPool.length && Math.random() < (rar === 5 ? 0.55 : 0.35))) {
    const U = opts.forceUnique && uPool.length ? pick(uPool) : pick(uPool.length ? uPool : UNIQUES[cls]);
    it.slot = U.slot;
    it.u = U.u;
    it.uDesc = U.desc;
    it.fx = Object.assign({}, U.fx);
    it.rar = Math.max(4, rar);
    if (U.arch) it.arch = U.arch;
    it.name = U.n;
  } else {
    if (it.slot === 'weapon') it.arch = opts.arch || pick(CLS[cls].archs);
    const mat = MAT_NAMES[clamp(Math.floor((ilvl - 1) / 3), 0, MAT_NAMES.length - 1)];
    const baseN = it.slot === 'weapon' ? ARCHS[it.arch].n : SLOT_NAME[it.slot];
    it.name = mat + ' ' + baseN;
  }

  // Primary stat (cleanly scaled)
  const main = { weapon: 'dmg', helm: 'hp', armor: 'hp', boots: 'spd', ring: 'crit', charm: 'dmg' }[it.slot];
  it.mods[main] = it.slot === 'helm' ? Math.round(statRoll('hp', ilvl, it.rar) * 0.65)
                : it.slot === 'charm' ? Math.round(statRoll('dmg', ilvl, it.rar) * 0.65)
                : statRoll(main, ilvl, it.rar);
  if (it.slot === 'armor' || it.slot === 'helm' || it.slot === 'boots') {
    it.mods.arm = Math.max(1, Math.round(statRoll('arm', ilvl, it.rar) * (it.slot === 'armor' ? 1.15 : 0.55)));
  }
  const ex = RAR[it.rar].extra;
  for (let i = 0; i < ex; i++) {
    const st = pick(SLOT_EXTRAS[it.slot]);
    it.mods[st] = (it.mods[st] || 0) + Math.max(1, Math.round(statRoll(st, ilvl, Math.max(0, it.rar - 1)) * 0.7));
  }
  return it;
}

function itemPower(it) {
  if (!it) return 0;
  const m = it.mods || {};
  return Math.round(
    (m.dmg || 0) * 3.2 + (m.hp || 0) * 0.55 + (m.arm || 0) * 2.0 +
    (m.crit || 0) * 3.5 + (m.spd || 0) * 2.5 + (m.steal || 0) * 5.0 +
    (it.u ? 35 * Math.pow(1.12, it.ilvl - 1) : 0)
  );
}
function modStrings(it) {
  return Object.entries(it.mods || {}).map(([k, v]) => '+' + v + (STAT_LABEL[k][0] === '%' ? '' : ' ') + STAT_LABEL[k]);
}

// Infuse a locked Unique up to target level
function infuseCost(it) {
  const base = 10 + it.ilvl * 4;
  return (typeof save !== 'undefined' && hasSkill(save, 'relic_amp')) ? Math.max(4, Math.round(base * 0.70)) : base;
}
function infuseItem(it, targetLvl) {
  const oldLvl = it.ilvl;
  if (targetLvl <= oldLvl) return false;
  const ratio = Math.pow(1.15, targetLvl - oldLvl);
  for (const k of ['dmg', 'hp', 'arm']) {
    if (it.mods[k]) it.mods[k] = Math.max(it.mods[k] + 1, Math.round(it.mods[k] * ratio));
  }
  it.ilvl = targetLvl;
  return true;
}

// Escalating Smelter Bar (Three Goblets style! Speeds up 25% with Master Smelter)
function smeltNeed(tier) {
  const base = 8 + tier * 6;
  return (typeof save !== 'undefined' && hasSkill(save, 'forge_luck')) ? Math.max(4, Math.round(base * 0.75)) : base;
}

// ---------- Customizable 3-Goblet Loadout (3 Core + 4 Secret) ----------
const GOBLETS = {
  blue:   { id: 'blue',   n: 'Blue Goblet',   col: '#5ca8ff', src: 'Clear Act I',  desc: '+35% DMG for 5s.' },
  green:  { id: 'green',  n: 'Green Goblet',  col: '#5ee87a', src: 'Clear Act II', desc: '+50% SPD & cleanse (4s).' },
  red:    { id: 'red',    n: 'Red Goblet',    col: '#ff5260', src: 'Clear Act III',desc: 'Heal 35% HP over 3s.' },
  venom:  { id: 'venom',  n: 'Venom Goblet',  col: '#9eff3b', src: 'Secret S-1',   desc: 'Poison all foes 18% HP.' },
  frenzy: { id: 'frenzy', n: 'Frenzy Goblet', col: '#ff9642', src: 'Secret S-2',   desc: '100% Crit 3.5s (+20% dmg).' },
  vamp:   { id: 'vamp',   n: 'Blood Goblet',  col: '#ff3870', src: 'Secret S-3',   desc: '+35% Lifesteal for 5s.' },
  aegis:  { id: 'aegis',  n: 'Aegis Goblet',  col: '#78f0ff', src: 'Secret S-4',   desc: 'Invuln 2.5s & +40% Ult.' },
};
const GOBLET_ORDER = ['blue', 'green', 'red', 'venom', 'frenzy', 'vamp', 'aegis'];
const GOBLET_TH = [0.75, 0.50, 0.25];

// ---------- 12 Readable Enemy Modifiers (Pause to Inspect!) ----------
const MODS = {
  shield: { n: 'Shielder', col: '#4ce8ff', ic: 'mod_shield', desc: 'Other foes take 65% less dmg. Kill FIRST!' },
  heal:   { n: 'Healer',   col: '#62f078', ic: 'mod_heal',   desc: 'Heals all allies 5% HP/sec. High priority!' },
  slow:   { n: 'Slowing',  col: '#f5b841', ic: 'mod_slow',   desc: 'Cuts your Atk Spd by 30% (max 1 stack).' },
  poison: { n: 'Venomous', col: '#9eff3b', ic: 'mod_poison', desc: 'Drains 3.2% of your HP/sec (ignores armor).' },
  power:  { n: 'Brutal',   col: '#ff4a5a', ic: 'mod_power',  desc: 'Deals 2.0x damage on every hit!' },
  split:  { n: 'Splitter', col: '#ff8a3b', ic: 'mod_split',  desc: 'Splits into 2 mini-foes on death. Kill LAST!' },
  twin:   { n: 'Twin',     col: '#ffe055', ic: 'mod_twin',   desc: 'Revives at 45% HP in 1.1s if Twin lives. Finish together!' },
  link:   { n: 'Linked',   col: '#c078ff', ic: 'mod_link',   desc: 'Invincible until all non-linked allies die.' },
  thorns: { n: 'Thorns',   col: '#ff6ea8', ic: 'mod_thorns', desc: 'Reflects 18% of hit damage back at you.' },
  drain:  { n: 'Drainer',  col: '#40ffd0', ic: 'mod_drain',  desc: 'Lifesteals on hit & drains 8% Ult charge.' },
  enrage: { n: 'Enraged',  col: '#ff3040', ic: 'mod_enrage', desc: 'Below 40% HP: +55% speed & +45% dmg!' },
  summon: { n: 'Summoner', col: '#a86cff', ic: 'mod_summon', desc: 'Summons an ally every 4.5s until killed!' },
};

// ---------- 33 Regular Enemies & 5 Crisp Hand-Crafted Pixel Bosses ----------
const FOES = {
  // Act I
  slime:     { n: 'Slime',       spr: 'slime',     col: '#5ee87a', hp: 1.00, dmg: 0.85, per: 2.0,  sc: 3 },
  minislime: { n: 'Ooze',        spr: 'minislime', col: '#8cff70', hp: 0.45, dmg: 0.55, per: 1.7,  sc: 3 },
  bat:       { n: 'Bat',         spr: 'bat',       col: '#b878ff', hp: 0.65, dmg: 0.65, per: 1.25, sc: 3, fly: 1 },
  beetle:    { n: 'Iron Beetle', spr: 'beetle',    col: '#78d6a8', hp: 1.30, dmg: 0.85, per: 2.2,  sc: 3 },
  wasp:      { n: 'Thorn Wasp',  spr: 'wasp',      col: '#e8e050', hp: 0.60, dmg: 0.90, per: 1.2,  sc: 3, fly: 1 },
  goblin:    { n: 'Goblin',      spr: 'goblin',    col: '#e8a840', hp: 1.05, dmg: 1.00, per: 1.75, sc: 3 },
  hobgob:    { n: 'Hobgoblin',   spr: 'hobgob',    col: '#f0823c', hp: 1.45, dmg: 1.15, per: 2.1,  sc: 3 },
  boar:      { n: 'Tusk Boar',   spr: 'boar',      col: '#d49a6a', hp: 1.20, dmg: 1.15, per: 1.8,  sc: 3 },
  shroom:    { n: 'Sporecap',    spr: 'shroom',    col: '#3cd6b8', hp: 1.15, dmg: 0.90, per: 2.1,  sc: 3 },
  puffball:  { n: 'Spore Puff',  spr: 'puffball',  col: '#9eff3b', hp: 0.75, dmg: 0.80, per: 1.5,  sc: 3, fly: 1 },
  // Act II
  wolf:      { n: 'Ash Wolf',    spr: 'wolf',      col: '#f07c3e', hp: 0.85, dmg: 1.10, per: 1.2,  sc: 3 },
  imp:       { n: 'Cinder Imp',  spr: 'imp',       col: '#ff6440', hp: 0.80, dmg: 1.05, per: 1.4,  sc: 3 },
  spider:    { n: 'Ash Weaver',  spr: 'spider',    col: '#d078ff', hp: 0.90, dmg: 1.00, per: 1.45, sc: 3 },
  crow:      { n: 'Carrion Crow',spr: 'crow',      col: '#98a8c8', hp: 0.70, dmg: 0.95, per: 1.15, sc: 3, fly: 1 },
  totem:     { n: 'Totem',       spr: 'totem',     col: '#e8cc46', hp: 1.35, dmg: 0.95, per: 2.2,  sc: 3 },
  thornling: { n: 'Thornling',   spr: 'thornling', col: '#e86252', hp: 1.15, dmg: 0.95, per: 1.85, sc: 3 },
  golem:     { n: 'Moss Golem',  spr: 'golem',     col: '#78c870', hp: 1.65, dmg: 1.25, per: 2.5,  sc: 3 },
  viper:     { n: 'Root Viper',  spr: 'viper',     col: '#8cf058', hp: 0.85, dmg: 1.15, per: 1.35, sc: 3 },
  // Act III
  skel:      { n: 'Skeleton',    spr: 'skel',      col: '#d8e4f0', hp: 0.95, dmg: 1.05, per: 1.65, sc: 3, revive: 1 },
  necro:     { n: 'Necromancer', spr: 'necro',     col: '#5ab8e8', hp: 1.10, dmg: 0.90, per: 2.3,  sc: 3 },
  wraith:    { n: 'Wraith',      spr: 'wraith',    col: '#78f0ff', hp: 0.85, dmg: 1.15, per: 1.6,  sc: 3, fly: 1 },
  knight:    { n: 'Dread Guard', spr: 'knight',    col: '#7c7ce8', hp: 1.45, dmg: 1.20, per: 2.0,  sc: 3 },
  gargoyle:  { n: 'Gargoyle',    spr: 'gargoyle',  col: '#9aa8b8', hp: 1.40, dmg: 1.10, per: 1.9,  sc: 3, fly: 1 },
  reaper:    { n: 'Chain Reaper',spr: 'reaper',    col: '#c870ff', hp: 1.10, dmg: 1.35, per: 1.75, sc: 3 },
  mimic:     { n: 'Iron Mimic',  spr: 'mimic',     col: '#ffd659', hp: 1.50, dmg: 1.30, per: 1.9,  sc: 3 },
  vampire:   { n: 'Blood Lord',  spr: 'vampire',   col: '#ff3858', hp: 1.25, dmg: 1.25, per: 1.55, sc: 3 },
  // Act IV
  shade:     { n: 'Void Shade',  spr: 'shade',     col: '#a86cff', hp: 0.90, dmg: 1.10, per: 1.3,  sc: 3, fly: 1 },
  eye:       { n: 'Void Eye',    spr: 'eye',       col: '#e068d8', hp: 1.05, dmg: 1.00, per: 1.9,  sc: 3, fly: 1 },
  horror:    { n: 'Mirror Husk', spr: 'horror',    col: '#ff6ea8', hp: 1.20, dmg: 1.15, per: 1.7,  sc: 3 },
  stalker:   { n: 'Phase Stalker',spr:'stalker',   col: '#78f0ff', hp: 0.95, dmg: 1.30, per: 1.25, sc: 3 },
  obelisk:   { n: 'Void Obelisk',spr: 'obelisk',   col: '#b898ff', hp: 1.60, dmg: 1.05, per: 2.3,  sc: 3, fly: 1 },
  seraph:    { n: 'Fallen Seraph',spr:'seraph',    col: '#f0e0ff', hp: 1.30, dmg: 1.30, per: 1.6,  sc: 3, fly: 1 },
  wyrm:      { n: 'Abyss Wyrm',  spr: 'wyrm',      col: '#ff52a8', hp: 1.55, dmg: 1.35, per: 1.8,  sc: 3 },

  // Bosses (36x30 iconic pixel silhouettes drawn crisp 2x inside the arena!)
  boss_grak: {
    n: 'Warchief Grak', spr: 'boss_grak', col: '#ffb040', acc: '#ff5260',
    hp: 5.2, dmg: 1.38, per: 1.85, sc: 2, boss: 1,
    bossDesc: 'At 55% HP: calls a Shield Guard & Enrages!',
  },
  boss_alpha: {
    n: 'Silver Alpha', spr: 'boss_alpha', col: '#d4e0f0', acc: '#ff5260',
    hp: 5.4, dmg: 1.45, per: 1.30, sc: 2, boss: 1,
    bossDesc: 'Summons Twin Wolves at 60% HP!',
  },
  boss_blight: {
    n: 'Elder Blightroot', spr: 'boss_blight', col: '#ff6e52', acc: '#9eff3b',
    hp: 6.4, dmg: 1.48, per: 1.95, sc: 2, boss: 1,
    bossDesc: 'Spawns Healing Saplings & cycles Thorns Bark.',
  },
  boss_dread: {
    n: 'The Dread Knight', spr: 'boss_dread', col: '#ff4a60', acc: '#ffd659',
    hp: 7.6, dmg: 1.56, per: 1.70, sc: 2, boss: 1,
    bossDesc: 'Raises Breakable Barrier + summons Twin Squires.',
  },
  boss_mirror: {
    n: 'Your Reflection', spr: 'boss_mirror', col: '#b474ff', acc: '#ffffff',
    hp: 8.8, dmg: 1.65, per: 1.55, sc: 2, boss: 1,
    bossDesc: '3-phase duel: Shield/Heal Echoes + Stance Shifts!',
  },
};

// ---------- 4 Acts (14 Main Stages) + 4 Branching Secret Dungeons + Endless Abyss ----------
// Wave entries: 'foe' or ['foe', 'mod1', 'mod2']
const ACTS = [
  { id: 0, roman: 'I',   n: 'Shattered Meadow', col: '#5ee87a' },
  { id: 1, roman: 'II',  n: 'Ash Woods',        col: '#f08a42' },
  { id: 2, roman: 'III', n: 'Black Keep',       col: '#68a8ff' },
  { id: 3, roman: 'IV',  n: 'The Glass Void',   col: '#c078ff' },
];

const STAGES = [
  // ---- ACT I ----
  { id: '1-1', act: 0, lvl: 1, n: 'Slime Hollow',   hue: '#52d669', motif: 'meadow', x: 36, y: 170, req: [],
    note: 'Intro waves. Click foes to switch targets.',
    waves: [
      ['slime', 'slime'],
      ['slime', 'bat', 'beetle'],
      ['beetle', ['slime', 'power'], 'wasp'],
    ] },
  { id: '1-2', act: 0, lvl: 2, n: 'Bramble Path',   hue: '#9ad94c', motif: 'bramble', x: 84, y: 122, req: ['1-1'],
    note: '5-wave swarm! Kill Splitters LAST.',
    waves: [
      ['wasp', 'bat', 'wasp'],
      ['boar', ['slime', 'split']],
      ['goblin', 'wasp', 'beetle'],
      [['slime', 'split'], 'boar'],
      ['wasp', ['hobgob', 'power'], ['slime', 'split']],
    ] },
  { id: '1-3', act: 0, lvl: 3, n: 'Goblin Stockade', hue: '#e8a840', motif: 'stockade', x: 132, y: 170, req: ['1-2'],
    boss: true, goblet: 'blue',
    note: 'Shield & Healer goblins + Warchief Grak!',
    waves: [
      ['goblin', ['beetle', 'shield']],
      ['hobgob', ['goblin', 'heal'], 'boar'],
      [['hobgob', 'shield'], ['boar', 'power'], 'goblin'],
      ['boss_grak'],
    ] },
  { id: 'S-1', act: 0, lvl: 4, n: 'Spore Caverns',  hue: '#3cd6b8', motif: 'cavern', x: 84, y: 66, req: ['1-3'],
    secret: true, goblet: 'venom',
    note: 'SECRET: 2 intense Summoner + Poison waves!',
    waves: [
      [['puffball', 'poison'], ['shroom', 'summon']],
      [['puffball', 'poison'], ['shroom', 'summon'], ['beetle', 'shield']],
    ] },

  // ---- ACT II ----
  { id: '2-1', act: 1, lvl: 4, n: 'Cinder Grove',   hue: '#f07c3e', motif: 'cinder', x: 174, y: 120, req: ['1-3'],
    note: 'Cinder Imps, Ash Weavers & Enraging Wolves.',
    waves: [
      ['imp', ['viper', 'poison'], 'wolf'],
      [['wolf', 'enrage'], 'imp', ['crow', 'enrage']],
      [['spider', 'poison'], ['imp', 'power'], 'crow'],
      [['golem', 'shield'], ['wolf', 'enrage'], ['viper', 'poison']],
    ] },
  { id: '2-2', act: 1, lvl: 5, n: 'Twin Totems',    hue: '#e8cc46', motif: 'totem', x: 214, y: 176, req: ['2-1'],
    note: 'Tactical Puzzle: Twin revivers & Linked idols!',
    waves: [
      [['totem', 'twin'], ['totem', 'twin']],
      ['spider', ['totem', 'link'], 'crow'],
      [['totem', 'twin'], ['totem', 'twin'], ['shroom', 'heal']],
    ] },
  { id: '2-3', act: 1, lvl: 6, n: 'Hollow Canopy',  hue: '#e86252', motif: 'canopy', x: 256, y: 120, req: ['2-2'],
    note: '6-wave endurance! Watch out for Thorns & Slow.',
    waves: [
      ['thornling', 'crow', 'spider'],
      [['thornling', 'thorns'], ['spider', 'slow']],
      ['viper', ['golem', 'thorns'], 'imp'],
      [['shroom', 'heal'], ['thornling', 'thorns'], 'viper'],
      [['wolf', 'enrage'], ['spider', 'slow'], ['golem', 'thorns']],
      [['totem', 'link'], ['thornling', 'thorns'], ['viper', 'poison']],
    ] },
  { id: '2-4', act: 1, lvl: 7, n: 'Heart of Rot',   hue: '#d9534f', motif: 'rot', x: 298, y: 172, req: ['2-3'],
    boss: true, goblet: 'green',
    note: 'Boss: Elder Blightroot spawns Healers & Thorns.',
    waves: [
      [['golem', 'thorns'], ['shroom', 'heal']],
      [['viper', 'enrage'], ['puffball', 'poison'], ['totem', 'shield']],
      ['boss_blight'],
    ] },
  { id: 'S-2', act: 1, lvl: 8, n: 'Silver Wolf Den', hue: '#c4d4e8', motif: 'wolfden', x: 214, y: 230, req: ['2-4'],
    secret: true, boss: true, goblet: 'frenzy',
    note: 'SECRET: 6 relentless pack waves + Silver Alpha!',
    waves: [
      ['wolf', 'crow'],
      ['wolf', 'wolf', 'crow'],
      [['wolf', 'enrage'], 'boar', ['wolf', 'enrage']],
      [['wolf', 'power'], ['spider', 'slow']],
      [['wolf', 'twin'], ['wolf', 'twin']],
      ['boss_alpha'],
    ] },

  // ---- ACT III ----
  { id: '3-1', act: 2, lvl: 8, n: 'Bone Ramparts',  hue: '#7a9ec9', motif: 'rampart', x: 64, y: 218, req: ['2-4'],
    note: '5 waves of Skeletons, Gargoyles & Wraiths.',
    waves: [
      ['skel', 'gargoyle', 'skel'],
      ['skel', ['gargoyle', 'shield'], 'skel'],
      [['skel', 'slow'], 'wraith', 'reaper'],
      [['gargoyle', 'shield'], ['reaper', 'power'], ['skel', 'heal']],
      ['mimic', ['wraith', 'drain'], ['gargoyle', 'shield']],
    ] },
  { id: '3-2', act: 2, lvl: 9, n: 'Bell Tower',     hue: '#5ab8e8', motif: 'belltower', x: 118, y: 256, req: ['3-1'],
    note: '2 intense Summoner waves! Rush the Necromancers!',
    waves: [
      [['necro', 'summon'], 'gargoyle', ['necro', 'summon']],
      [['necro', 'summon'], ['knight', 'shield'], ['necro', 'summon']],
    ] },
  { id: '3-3', act: 2, lvl: 10, n: 'Hall of Chains', hue: '#7c7ce8', motif: 'chains', x: 170, y: 218, req: ['3-2'],
    note: 'Linked Dread Guards, Reapers & Iron Mimics.',
    waves: [
      [['knight', 'link'], 'reaper', 'skel'],
      [['wraith', 'drain'], ['mimic', 'thorns'], ['reaper', 'drain']],
      [['gargoyle', 'shield'], ['reaper', 'power'], ['necro', 'heal']],
      [['knight', 'link'], ['vampire', 'drain'], ['skel', 'slow']],
    ] },
  { id: '3-4', act: 2, lvl: 11, n: 'Iron Throne',   hue: '#e84858', motif: 'throne', x: 258, y: 256, req: ['3-3'],
    boss: true, goblet: 'red',
    note: 'Boss: The Dread Knight - Barrier + Twin Squires!',
    waves: [
      [['knight', 'shield'], ['vampire', 'drain']],
      [['reaper', 'power'], ['necro', 'heal'], 'gargoyle'],
      ['boss_dread'],
    ] },
  { id: 'S-3', act: 2, lvl: 12, n: 'Blood Vault',   hue: '#ff3850', motif: 'vault', x: 118, y: 298, req: ['3-4'],
    secret: true, goblet: 'vamp',
    note: 'SECRET: 3 brutal elite waves! Drops Blood Goblet.',
    waves: [
      [['vampire', 'power'], ['wraith', 'drain'], ['mimic', 'thorns']],
      [['necro', 'summon'], ['knight', 'shield'], ['vampire', 'drain']],
      [['vampire', 'twin'], ['vampire', 'twin'], ['reaper', 'heal']],
    ] },

  // ---- ACT IV ----
  { id: '4-1', act: 3, lvl: 12, n: 'Fracture Edge', hue: '#a86cff', motif: 'fracture', x: 298, y: 222, req: ['3-4'],
    note: 'Phase Stalkers, Void Obelisks & Shades.',
    waves: [
      ['shade', 'eye', 'stalker'],
      [['eye', 'drain'], ['stalker', 'enrage'], 'obelisk'],
      [['eye', 'slow'], ['stalker', 'power'], ['obelisk', 'shield']],
      [['shade', 'split'], ['eye', 'drain'], 'stalker'],
      [['obelisk', 'shield'], ['seraph', 'heal'], ['stalker', 'enrage']],
    ] },
  { id: '4-2', act: 3, lvl: 13, n: 'Mirror Maze',   hue: '#e068d8', motif: 'labyrinth', x: 326, y: 126, req: ['4-1'],
    note: 'Twin Seraphs, Split Horrors & Abyss Wyrms.',
    waves: [
      [['seraph', 'twin'], ['seraph', 'twin'], ['eye', 'slow']],
      [['horror', 'split'], ['obelisk', 'shield'], ['wyrm', 'thorns']],
      [['wyrm', 'link'], ['stalker', 'power'], ['seraph', 'heal']],
      [['horror', 'twin'], ['horror', 'twin'], ['wyrm', 'drain']],
    ] },
  { id: '4-3', act: 3, lvl: 14, n: 'The Reflection', hue: '#d8c8ff', motif: 'mirror', x: 318, y: 66, req: ['4-2'],
    boss: true,
    note: 'FINAL BOSS: Your Reflection (3 tactical phases!).',
    waves: [
      [['obelisk', 'shield'], ['wyrm', 'drain'], ['seraph', 'enrage']],
      ['boss_mirror'],
    ] },
  { id: 'S-4', act: 3, lvl: 15, n: 'Abyssal Crucible', hue: '#78f0ff', motif: 'abyss', x: 248, y: 66, req: ['4-3'],
    secret: true, boss: true, goblet: 'aegis',
    note: 'SECRET BOSS RUSH: 3 Empowered Bosses! Drops Aegis Goblet.',
    waves: [
      ['boss_grak'],
      ['boss_blight'],
      ['boss_dread'],
    ] },
];

const STAGE_BY = {};
STAGES.forEach(s => STAGE_BY[s.id] = s);

function stageOpen(id) {
  if (id === 'endless') return !!save.cleared['4-3'];
  const st = STAGE_BY[id];
  if (!st) return false;
  return st.req.every(r => save.cleared[r]);
}

function bestStageLvl() {
  let m = 1;
  for (const st of STAGES) if (save.cleared[st.id]) m = Math.max(m, st.lvl + 1);
  return Math.max(m, save.lvl);
}

// ---------- XP, Stat Points & Skill Points ----------
const xpNeed = lvl => Math.round(32 * Math.pow(1.30, lvl - 1));
function statPointsTotal(s) { return Math.max(0, s.lvl - 1); }
function statPointsSpent(s) { return Object.values(s.stats).reduce((a, b) => a + b, 0); }
function statPointsLeft(s) { return Math.max(0, statPointsTotal(s) - statPointsSpent(s)); }

function bonusSkillPts(s) {
  let b = 0;
  for (const st of STAGES) if ((st.boss || st.secret) && s.cleared[st.id]) b++;
  return b;
}
function skillPointsTotal(s) {
  // Slower, more meaningful pacing: 1 SP at Lv 2, then +1 every 3 levels (Lv 5, 8, 11, 14...) + Boss/Secret clears
  const fromLvl = s.lvl >= 2 ? 1 + Math.floor((s.lvl - 2) / 3) : 0;
  return fromLvl + bonusSkillPts(s);
}
function skillPointsSpent(s) {
  pruneSkills(s);
  return Object.keys(s.skills).filter(k => s.skills[k]).length;
}
function skillPointsLeft(s) { return Math.max(0, skillPointsTotal(s) - skillPointsSpent(s)); }
function smeltScrapMult() { return (typeof save !== 'undefined' && hasSkill(save, 'mythic_forge')) ? 1.35 : 1; }
function activeSpecName(s) {
  if (s.spec2 && SPECS2[s.spec2]) return SPECS2[s.spec2].n;
  if (s.spec && SPECS[s.spec]) return SPECS[s.spec].n;
  return CLS[s.cls].n;
}

// ---------- Unified Balanced Stat Calculation ----------
function armorDR(arm, refLvl = 1, abyssFloor = 0, abyssSov = 0) {
  const denom = Math.max(1, arm + 52 * Math.pow(1.15, Math.max(0, refLvl - 1)));
  let dr = clamp(arm / denom, 0, 0.62);
  if (abyssFloor > 0) {
    const shred = abyssSov ? 0.0075 : 0.015;
    dr *= Math.max(abyssSov ? 0.72 : 0.55, 1 - abyssFloor * shred);
  }
  return dr;
}

function calcStats(s, refLvl, abyssFloor = 0) {
  pruneSkills(s);
  const C = CLS[s.cls];
  const sp = s.spec && SPECS[s.spec] ? SPECS[s.spec] : null;
  const sp2 = s.spec2 && SPECS2[s.spec2] ? SPECS2[s.spec2] : null;
  const w = s.gear.weapon;
  const arch = ARCHS[(w && w.arch) || C.defArch];
  const L = s.lvl;
  const grow = Math.pow(1.13, L - 1);

  let hp = C.hp * grow;
  let dmg = C.dmg * grow;
  let arm = C.arm + (L - 1) * 2.2;
  let aps = C.aps;
  let crit = C.crit;
  let critDmg = 1.65;
  let steal = 0;

  // Gear flat & % bonuses + unique effects
  const fx = {};
  const addFx = obj => {
    if (!obj) return;
    for (const [k, v] of Object.entries(obj)) {
      if (k.endsWith('M') && k !== 'dotM' && k !== 'bleedM') fx[k] = (fx[k] || 1) * v;
      else fx[k] = (fx[k] || 0) + v;
    }
  };
  let gearSpd = 0, uniqueCnt = 0;
  for (const sl of SLOTS) {
    const it = s.gear[sl];
    if (!it) continue;
    if (it.u) uniqueCnt++;
    const m = it.mods || {};
    hp += m.hp || 0;
    dmg += m.dmg || 0;
    arm += m.arm || 0;
    crit += m.crit || 0;
    gearSpd += m.spd || 0;
    steal += (m.steal || 0) / 100;
    if (it.fx) addFx(it.fx);
  }

  // Stat point investments (balanced multiplicative scaling)
  const st = s.stats;
  hp *= 1 + st.vig * 0.10;
  dmg *= 1 + st.mig * 0.08;
  arm += st.grd * 7;
  const spdBonus = 1 + st.hst * 0.055 + gearSpd / 100;
  crit += st.prc * 3.0;
  critDmg += st.prc * 0.08;

  // Tier-1 & Tier-2 Permanent Evolution passives
  if (sp) addFx(sp);
  if (sp2 && sp2.fx) addFx(sp2.fx);

  // Three Goblets-style 30-Node Icon Skill Tree unlocks
  const web = getSkillWeb(s.cls);
  for (const n of web) if (s.skills[n.id] && n.fx) addFx(n.fx);

  // Relic Resonance (+12% per Unique) & Abyss Sovereign (+25% All Stats in Endless Abyss)
  const relicMult = 1 + (fx.relicAmp || 0) * uniqueCnt;
  const abMult = (abyssFloor > 0 && fx.abyssSov) ? 1.25 : 1;

  // Apply archetype & combined multipliers
  hp *= (fx.hpM || 1) * relicMult * abMult;
  dmg *= arch.dmgM * (fx.dmgM || 1) * relicMult * abMult;
  arm *= (fx.armM || 1) * relicMult * abMult;
  aps = aps * arch.spdM * spdBonus * (fx.spdM || 1);
  crit = clamp(crit + (arch.critB || 0) + (fx.critB || 0), 0, 92);
  critDmg = Math.max(1.2, critDmg + (fx.critDmgB || 0));
  steal += fx.steal || 0;

  const out = {
    hp: Math.max(20, Math.round(hp)),
    dmg: Math.max(2, Math.round(dmg * 10) / 10),
    aps: clamp(aps, 0.35, 5.5),
    arm: Math.max(0, Math.round(arm)),
    dr: armorDR(Math.max(0, Math.round(arm)), refLvl || L, abyssFloor, fx.abyssSov || 0),
    crit: Math.round(crit * 10) / 10,
    critDmg,
    steal,
    arch,
    spec: sp,
    spec2: sp2,
    uniqueCnt,
    // Combat keywords combined cleanly
    block: clamp((arch.block || 0) + (fx.blockB || 0), 0, 0.62),
    dodge: clamp(fx.dodgeB || 0, 0, 0.52),
    cleave: (arch.cleave || 0) + (arch.splash || 0) + (fx.splashB || 0),
    bounce: (arch.bounce || 0),
    extraBounce: fx.extraBounce || 0,
    volley: clamp((arch.volley || 0) + (fx.volleyB || 0), 0, 0.85),
    pierce: clamp((arch.pierce || 0) + (fx.pierce || 0), 0, 1.0),
    bleed: (arch.bleed || 0) + (fx.bleedB || 0),
    burn: (arch.burn || 0) + (fx.burnB || 0),
    chill: clamp((arch.chill || 0) + (fx.chillB || 0), 0, 0.55),
    thorns: (fx.thorns || 0) + (fx.thornsB || 0),
    echo: clamp((fx.echo || 0) + (fx.echoB || 0), 0, 0.78),
    ultGain: 1 + (arch.ultGain || 0) + (fx.ultGainB || 0),
    ultPow: 1 + (fx.ultPow || 0),
    ultHeal: fx.ultHeal || 0,
    startUlt: fx.startUlt || 0,
    takenM: fx.takenM || 1,
    exec: fx.exec || 0,
    openPen: fx.openPen || 0,
    purge50: fx.purge50 || 0,
    gobHealM: fx.gobHealM || 1,
    gobDur: fx.gobDur || 0,
    gobEarly: fx.gobEarly || 0,
    revive: fx.revive || 0,
    antiHeal: fx.antiHeal || 0,
    brandAmp: fx.brandAmp || 0,
    focusStack: fx.focusStack || 0,
    waveShield: fx.waveShield || 0,
    waveBlock: fx.waveBlock || 0,
    statusDmg: fx.statusDmg || 0,
    cleanPen: fx.cleanPen || 0,
    bossDmg: fx.bossDmg || 0,
    mobPen: fx.mobPen || 0,
    low75Dmg: fx.low75Dmg || 0,
    dotM: 1 + (fx.dotM || 0),
    bleedM: 1 + (fx.bleedM || 0),
    critStun: fx.critStun || 0,
    // Spec specials (Tier 1 + Tier 2 Ascensions)
    rage: fx.rage || 0,
    wolf: fx.wolf || 0,
    critPierce: fx.critPierce || 0,
    chain4: fx.chain4 || 0,
    ignitePop: fx.ignitePop || 0,
    freeze5: fx.freeze5 || 0,
    ascBastion: fx.ascBastion || 0,
    ascBlood: fx.ascBlood || 0,
    ascWorld: fx.ascWorld || 0,
    ascPhantom: fx.ascPhantom || 0,
    ascRonin: fx.ascRonin || 0,
    ascPack: fx.ascPack || 0,
    ascVoidSnipe: fx.ascVoidSnipe || 0,
    ascGale: fx.ascGale || 0,
    ascThunder: fx.ascThunder || 0,
    ascFrostgale: fx.ascFrostgale || 0,
    ascGlacial: fx.ascGlacial || 0,
    ascParadox: fx.ascParadox || 0,
    ascAstral: fx.ascAstral || 0,
    // 30-Node Three Goblets Skill Tree Ability Unlocks!
    procPow: 1 + (fx.procPow || 0),
    dotCrit: fx.dotCrit || 0,
    gobSpark: hasSkill(s, 'gob_spark') ? 1.80 : 0,
    gobRefill: fx.gobRefill || 0,
    eternalGob: fx.eternalGob || 0,
    sunder4: hasSkill(s, 'shield_brk') ? 1 : 0,
    killHaste: fx.killHaste || 0,
    killHeal: fx.killHeal || 0,
    killUlt: fx.killUlt || 0,
    vanguard4: fx.vanguard4 || 0,
    critFury: fx.critFury || 0,
    critHeal: fx.critHeal || 0,
    tempo: fx.tempo || 0,
    hpShred5: fx.hpShred5 || 0,
    abyssSov: fx.abyssSov || 0,
    critUlt: fx.critUlt || 0,
    ultReset: fx.ultReset || 0,
    crit5: fx.crit5 || 0,
    // Warrior abilities
    whirl4: fx.whirl4 || 0,
    warCry: fx.warCry || 0,
    killLeap: fx.killLeap || 0,
    bash5: fx.bash5 || 0,
    riposte: fx.riposte || 0,
    lowSteal: fx.lowSteal || 0,
    bleedPop: fx.bleedPop || 0,
    slam3: fx.slam3 || 0,
    // Archer abilities
    fan3: fx.fan3 || 0,
    venomHit: fx.venomHit || 0,
    rico: fx.rico || 0,
    snareTrap: fx.snareTrap || 0,
    dodgeShot: fx.dodgeShot || 0,
    rain6: fx.rain6 || 0,
    // Mage abilities
    chain3: fx.chain3 || 0,
    meteor5: fx.meteor5 || 0,
    meteorCost: fx.meteorCost || 0,
    frostNova: fx.frostNova || 0,
    statusSteal: fx.statusSteal || 0,
    sing4: fx.sing4 || 0,
    conduit2x: fx.conduit2x || 0,
  };
  out.dps = Math.round(out.dmg * out.aps * (1 + (out.crit / 100) * (out.critDmg - 1)));
  return out;
}

function giveXp(amount) {
  let ups = 0;
  save.xp += amount;
  while (save.xp >= xpNeed(save.lvl)) {
    save.xp -= xpNeed(save.lvl);
    save.lvl++;
    ups++;
  }
  return ups;
}

function grantGoblet(gid) {
  if (!GOBLETS[gid] || save.gobletsOwned.includes(gid)) return false;
  save.gobletsOwned.push(gid);
  // Auto-slot into first empty threshold slot!
  const idx = save.gobletsEq.indexOf(null);
  if (idx >= 0) save.gobletsEq[idx] = gid;
  return true;
}
