// Archives live LLC universal leaderboard posts from ntfy.sh into data/llc-board.json
// so high scores across all Offline Arcade & LLC games persist permanently.
import fs from "node:fs";

const TOPIC = "llc-global-leaderboard-v1-landry";
const BOARD_FILE = "data/llc-board.json";

let board = { games: {} };
try { board = JSON.parse(fs.readFileSync(BOARD_FILE, "utf8")); } catch {}
board.games ||= {};
const before = JSON.stringify(board.games);

const res = await fetch(`https://ntfy.sh/${TOPIC}/json?poll=1&since=all`);
if (!res.ok) throw new Error("ntfy " + res.status);
const events = (await res.text())
  .split("\n")
  .filter(Boolean)
  .map((line) => { try { return JSON.parse(line); } catch { return null; } })
  .filter((e) => e && e.event === "message")
  .sort((a, b) => (a.time || 0) - (b.time || 0));

const cleanName = (raw) =>
  String(raw ?? "")
    .replace(/[^\w\s\-'.!]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 16);

let applied = 0;
for (const ev of events) {
  let msg;
  try { msg = JSON.parse(ev.message); } catch { continue; }
  if (!msg || msg.v !== 1 || typeof msg.g !== "string" || typeof msg.p !== "string") continue;
  const g = msg.g.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 48);
  const p = msg.p.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 32);
  const name = cleanName(msg.n);
  const sc = Math.floor(Number(msg.s));
  if (!g || !p || !name || !Number.isFinite(sc) || sc <= 0 || sc > 1e12) continue;

  if (!board.games[g] || typeof board.games[g] !== "object") board.games[g] = {};
  const prev = board.games[g][p];
  const ts = msg.t || (ev.time ? ev.time * 1000 : Date.now());
  if (!prev || sc > prev.s || (sc === prev.s && ts >= (prev.t || 0))) {
    board.games[g][p] = { n: name, s: sc, t: ts };
    applied += 1;
  }
}

const changed = JSON.stringify(board.games) !== before;
if (changed) board.updated = new Date().toISOString();
fs.writeFileSync(BOARD_FILE, JSON.stringify(board, null, 1) + "\n");
console.log("llc-board events", events.length, "applied", applied, "games", Object.keys(board.games).length, "changed", changed);
