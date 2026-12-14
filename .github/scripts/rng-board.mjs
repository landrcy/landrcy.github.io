// Collects leaderboard posts for the RNG game and publishes board.json.
// Clients post JSON to a public ntfy topic; this validates them and merges them in.
import fs from "node:fs";

const TOPIC = "tyl-landrcy-rng-board-7f3k9q";
const BOARD_FILE = "data/board.json";
const BAN_EPOCH = 1797266900; // global amnesty cutoff: ignore legacy debug bans before v1.7
const html = fs.readFileSync("src/RNG/index.html", "utf8");
const itemRarity = new Map();
for (const m of html.matchAll(/\{\s*id:\s*"([^"\\]+)",\s*name:\s*"[^"\\]+",\s*oneIn:\s*([0-9]+)(?:,\s*rarity:\s*([0-9]+))?/g)) {
  const id = m[1];
  const oneIn = Number(m[2]);
  const rar = m[3] ? Number(m[3]) : (1 + (oneIn - 2) * 4);
  itemRarity.set(id, rar);
}
const validItems = new Set(itemRarity.keys());

let board = { players: {}, banned: [] };
try { board = JSON.parse(fs.readFileSync(BOARD_FILE, "utf8")); } catch {}
board.players ||= {};
board.banned ||= [];
const before = JSON.stringify({ p: board.players, b: board.banned });

const res = await fetch("https://ntfy.sh/" + TOPIC + "/json?poll=1&since=12h");
if (!res.ok) throw new Error("ntfy " + res.status);
const events = (await res.text()).split("\n").filter(Boolean).map((line) => { try { return JSON.parse(line); } catch { return null; } })
  .filter((e) => e && e.event === "message").sort((a, b) => a.time - b.time);

const clean = (raw) => String(raw ?? "").replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 16);
const banned = new Set(board.banned);
let applied = 0;
for (const event of events) {
  let msg;
  try { msg = JSON.parse(event.message); } catch { continue; }
  if (!msg || msg.v !== 1 || typeof msg.p !== "string" || !/^[a-z0-9]{8,64}$/i.test(msg.p)) continue;
  if (msg.u) { // player reset their save: drop entry and clear debug mark
    delete board.players[msg.p];
    banned.delete(msg.p);
    continue;
  }
  if (msg.x) { // debug / console user: remove and block until reset
    if ((event.time || 0) < BAN_EPOCH) continue;
    delete board.players[msg.p];
    banned.add(msg.p);
    continue;
  }
  if (banned.has(msg.p)) continue;
  const name = clean(msg.n);
  if (!msg.i || !validItems.has(msg.i)) { // reset save: drop the entry
    delete board.players[msg.p];
    continue;
  }
  if (!name) continue;
  const taken = Object.entries(board.players).some(([pid, e]) => pid !== msg.p && String(e.n).toLowerCase() === name.toLowerCase());
  if (taken) continue;
  const prev = board.players[msg.p];
  const prevRar = prev && itemRarity.has(prev.i) ? itemRarity.get(prev.i) : 0;
  const nextRar = itemRarity.get(msg.i) || 0;
  const bestItem = prev && prevRar > nextRar ? prev.i : msg.i;
  board.players[msg.p] = { n: name, i: bestItem };
  applied += 1;
}
board.banned = [...banned].sort();
const changed = JSON.stringify({ p: board.players, b: board.banned }) !== before;
if (changed) board.updated = new Date().toISOString();
fs.writeFileSync(BOARD_FILE, JSON.stringify(board, null, 1) + "\n");
console.log("events", events.length, "applied", applied, "players", Object.keys(board.players).length, "banned", board.banned.length, "changed", changed);
