// IGDB: المصدر الأساسي للألعاب والأغلفة والألعاب المشابهة
// https://api-docs.igdb.com/  (4 طلبات بالثانية كحد أقصى)
import { key } from "./keys.ts";
import { fetchT, sleep } from "./util.ts";

export const PLAT_ID: Record<string, number> = { PS1: 7, PS2: 8, PS3: 9, PS4: 48 };
const PS_IDS = new Set(Object.values(PLAT_ID));
const PLAT_BY_ID: Record<number, string> = { 7: "PS1", 8: "PS2", 9: "PS3", 48: "PS4" };

// 0 = لعبة أساسية، 11 = نسخة منقولة للجهاز. نستبعد الريميك (8) والريماستر (9) والإضافات.
const OK_TYPES = "(0,11)";

export interface IGame {
  id: number;
  name: string;
  first_release_date?: number;
  genres?: number[];
  themes?: number[];
  franchises?: number[];
  collections?: number[];
  similar_games?: number[];
  total_rating_count?: number;
  cover?: { image_id?: string };
  release_dates?: { platform?: number; date?: number }[];
  platforms?: number[];
}

let token: { v: string; exp: number } | null = null;
let lastCall = 0;
let typeField: "game_type" | "category" = "game_type";
const dropped = new Set<string>();

async function getToken(): Promise<string> {
  if (token && token.exp > Date.now() + 60_000) return token.v;
  const id = key("TWITCH_CLIENT_ID"), secret = key("TWITCH_CLIENT_SECRET");
  if (!id || !secret) throw new Error("TWITCH_CLIENT_ID / TWITCH_CLIENT_SECRET missing");
  const u = `https://id.twitch.tv/oauth2/token?client_id=${encodeURIComponent(id)}` +
    `&client_secret=${encodeURIComponent(secret)}&grant_type=client_credentials`;
  const r = await fetchT(u, { method: "POST" }, 15000);
  if (!r.ok) throw new Error(`twitch token ${r.status}: ${(await r.text()).slice(0, 200)}`);
  const j = await r.json();
  token = { v: j.access_token, exp: Date.now() + (j.expires_in || 3600) * 1000 };
  return token.v;
}

async function raw(endpoint: string, body: string): Promise<{ status: number; text: string }> {
  for (let attempt = 0; attempt < 4; attempt++) {
    const wait = lastCall + 280 - Date.now();
    if (wait > 0) await sleep(wait);
    lastCall = Date.now();
    const r = await fetchT(`https://api.igdb.com/v4/${endpoint}`, {
      method: "POST",
      headers: {
        "Client-ID": key("TWITCH_CLIENT_ID") || "",
        "Authorization": `Bearer ${await getToken()}`,
        "Accept": "application/json",
      },
      body,
    }, 20000);
    const text = await r.text();
    if (r.status === 429) { await sleep(1000 * (attempt + 1)); continue; }
    if (r.status === 401 && attempt === 0) { token = null; continue; }
    return { status: r.status, text };
  }
  throw new Error("igdb: too many retries");
}

const FIELDS = [
  "name", "first_release_date", "genres", "themes", "franchises", "collections",
  "similar_games", "total_rating_count", "cover.image_id", "release_dates.platform",
  "release_dates.date", "platforms",
];

/** استعلام ألعاب مع فلتر النوع (game_type الجديد أو category القديم) وتجاوز الحقول الملغاة */
export async function games(where: string, sort: string, limit: number, offset = 0): Promise<IGame[]> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const fields = FIELDS.filter((f) => !dropped.has(f.split(".")[0]));
    const w = `(${where}) & ${typeField} = ${OK_TYPES} & version_parent = null`;
    const body = `fields ${fields.join(",")}; where ${w};${sort ? ` sort ${sort};` : ""} limit ${limit}; offset ${offset};`;
    const { status, text } = await raw("games", body);
    if (status === 200) return JSON.parse(text) as IGame[];
    if (status === 400) {
      if (text.includes(typeField)) { typeField = typeField === "game_type" ? "category" : "game_type"; continue; }
      const m = text.match(/["'`]([a-z_]+)["'`]/i);
      const f = m && FIELDS.find((x) => x.split(".")[0] === m[1]);
      if (f) { dropped.add(f.split(".")[0]); continue; }
    }
    throw new Error(`igdb games ${status}: ${text.slice(0, 300)}`);
  }
  throw new Error("igdb: query failed");
}

export const coverUrl = (g: IGame) =>
  g.cover?.image_id ? `https://images.igdb.com/igdb/image/upload/t_cover_big/${g.cover.image_id}.jpg` : null;

export const yearOf = (g: IGame) =>
  g.first_release_date ? new Date(g.first_release_date * 1000).getUTCFullYear() : null;

/** أول جهاز بلايستيشن (1-4) صدرت عليه اللعبة: عشان ما تتكرر اللعبة في جيلين */
export function firstPlatform(g: IGame): string | null {
  let best: { p: number; d: number } | null = null;
  for (const r of g.release_dates || []) {
    if (!r.platform || !PS_IDS.has(r.platform)) continue;
    const d = r.date ?? Number.MAX_SAFE_INTEGER;
    if (!best || d < best.d) best = { p: r.platform, d };
  }
  if (best) return PLAT_BY_ID[best.p];
  for (const id of [7, 8, 9, 48]) if ((g.platforms || []).includes(id)) return PLAT_BY_ID[id];
  return null;
}

export const ids = (a: number[] | undefined) => (a && a.length ? `(${a.join(",")})` : null);
