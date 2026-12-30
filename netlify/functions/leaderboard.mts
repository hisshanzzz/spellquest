import type { Config, Context } from "@netlify/functions";
import {
  getAuthUser,
  json,
  leaderboardStore,
  preflight,
  safeName,
} from "./_shared/helpers.mts";

type ScoreRow = {
  id: string;
  name: string;
  score: number;
  mode: string;
  track: string;
  at: string;
  userSub?: string;
  player?: string;
};

const MODES = ["bee", "hive", "scramble", "missing", "pick", "speed", "daily"];
const TRACKS = ["starter", "builder", "challenger", "elite", "open"];
const MAX_SCORE = 2500;

// Other players never see account or player numbers.
const publicRows = (rows: ScoreRow[]) =>
  rows.map(({ name, score, at }) => ({ name, score, at }));

async function readBoard(prefix: string): Promise<ScoreRow[]> {
  const store = leaderboardStore();
  const data = (await store.get(`board:${prefix}`, { type: "json" })) as
    | ScoreRow[]
    | null;
  return Array.isArray(data) ? data : [];
}

async function writeBoard(prefix: string, rows: ScoreRow[]) {
  const store = leaderboardStore();
  const trimmed = rows
    .sort((a, b) => b.score - a.score)
    .slice(0, 50);
  await store.setJSON(`board:${prefix}`, trimmed);
  return trimmed;
}

export default async (req: Request, _context: Context) => {
  const early = preflight(req);
  if (early) return early;

  const url = new URL(req.url);
  const track = (url.searchParams.get("track") || "all").slice(0, 24);
  const mode = (url.searchParams.get("mode") || "bee").slice(0, 16);
  const boardKey = `${mode}:${track}`;

  if (req.method === "GET") {
    const rows = await readBoard(boardKey);
    return json(req, { track, mode, scores: publicRows(rows) });
  }

  if (req.method === "POST") {
    let body: Record<string, unknown> = {};
    try {
      body = await req.json();
    } catch {
      return json(req, { error: "Invalid JSON body." }, 400);
    }

    const score = Math.floor(Number(body.score) || 0);
    if (score < 1 || score > MAX_SCORE) {
      return json(req, { error: "This score is not valid." }, 400);
    }

    const user = await getAuthUser(req);
    const name = safeName(
      body.name || "Guest",
      "Guest"
    );
    const rowTrack = String(body.track || track || "all").slice(0, 24);
    const rowMode = String(body.mode || mode || "bee").slice(0, 16);
    if (!MODES.includes(rowMode) || !TRACKS.includes(rowTrack)) {
      return json(req, { error: "Unknown game or track." }, 400);
    }
    const player = String(body.player || "").replace(/[^a-z0-9]/gi, "").slice(0, 40);
    const key = `${rowMode}:${rowTrack}`;

    const rows = await readBoard(key);
    const row: ScoreRow = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name,
      score,
      mode: rowMode,
      track: rowTrack,
      at: new Date().toISOString(),
      userSub: user?.sub,
      player: player || undefined,
    };
    // One place per player: keep only that player's best score.
    const mine = (r: ScoreRow) =>
      Boolean((row.userSub && r.userSub === row.userSub) || (row.player && r.player === row.player));
    const previous = rows.filter(mine).sort((a, b) => b.score - a.score)[0];
    const keep = previous && previous.score >= score ? { ...previous, name } : row;
    const saved = await writeBoard(key, [...rows.filter((r) => !mine(r)), keep]);
    return json(req, { ok: true, scores: publicRows(saved) });
  }

  return json(req, { error: "Method not allowed" }, 405);
};

export const config: Config = {
  path: "/api/leaderboard",
  method: ["GET", "POST", "OPTIONS"],
};
