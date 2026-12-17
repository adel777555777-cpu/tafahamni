// =====================================================================
// خمّن لعبة البلايستيشن — جلب تلقائي
// IGDB (الألعاب + الأغلفة + المشابهة) → YouTube (مقطع لعب من نفس الجهاز)
// → Gemini (يختار 8-15 ثانية من النص بدون قوائم/تحميل/اسم اللعبة)
// → 3 مستويات صعوبة → mr_questions
// يشتغل كل 15 دقيقة من الجدولة، ويوقف بنفسه إذا خلصت حصة اليوم.
// =====================================================================
import { key } from "../_shared/keys.ts";
import { type DB, Log, loadSettings, num, quota, scheduledNow, serveJob, setSetting } from "../_shared/db.ts";
import { coverUrl, firstPlatform, games, type IGame, ids, PLAT_ID, yearOf } from "../_shared/igdb.ts";
import { rawgImage } from "../_shared/rawg.ts";
import { QuotaError, search, SEARCH_COST, videos, watchUrl } from "../_shared/youtube.ts";
import { askVideo, GeminiBlocked, GeminiQuotaError, hasGemini, S } from "../_shared/gemini.ts";
import { clamp, deadline, imageOk, norm, round2, shuffle, words } from "../_shared/util.ts";

type Plat = "PS1" | "PS2" | "PS3" | "PS4";
const PLATS: Plat[] = ["PS1", "PS2", "PS3", "PS4"];
const LABEL: Record<Plat, string> = { PS1: "PlayStation 1", PS2: "PlayStation 2", PS3: "PlayStation 3", PS4: "PlayStation 4" };

// عبارات البحث المطلوبة لكل جيل
const QUERY: Record<Plat, (n: string) => string> = {
  PS1: (n) => `${n} PS1 Gameplay No Commentary`,
  PS2: (n) => `${n} PS2 Raw Gameplay`,
  PS3: (n) => `${n} PS3 Gameplay No HUD`,
  PS4: (n) => `${n} PS4 Gameplay No Commentary`,
};
const FALLBACK_QUERY = (n: string, p: Plat) => `${n} ${LABEL[p]} gameplay`;

// العنوان لازم يذكر نفس الجهاز
const PLAT_RX: Record<Plat, RegExp> = {
  PS1: /\b(ps ?1|psx|ps ?one|playstation ?(1|one)|duckstation|epsxe)\b/i,
  PS2: /\b(ps ?2|playstation ?2|pcsx2)\b/i,
  PS3: /\b(ps ?3|playstation ?3|rpcs3)\b/i,
  PS4: /\b(ps ?4|playstation ?4)\b/i,
};
// نستبعد الريميك والريماستر والأجهزة الثانية والمراجعات والتعليق
const BAD_RX = new RegExp(
  "\\b(remake|remaster(ed)?|hd collection|hd remaster|definitive edition|ps ?5|playstation ?5|xbox|switch|" +
    "pc|steam|mods?|modded|trailer|review|reaction|vs\\.?|versus|comparison|compared|top ?\\d+|ranking|" +
    "tier list|unboxing|rtx|reshade|ray ?tracing|fan ?made|unreal engine|ue5|demake|ost|soundtrack|" +
    "speedrun|tas|let'?s play|livestream|with commentary|facecam|tutorial|guide)\\b",
  "i",
);

const ROMAN: Record<string, string> = { ii: "2", iii: "3", iv: "4", v: "5", vi: "6", vii: "7", viii: "8", ix: "9", x: "10" };
const toks = (s: string) => words(s).map((w) => ROMAN[w] || w);

function titleMatches(title: string, game: string, p: Plat): boolean {
  if (!PLAT_RX[p].test(title) || BAD_RX.test(title)) return false;
  // يذكر جهاز ثاني بعد = غالباً مقارنة أو نسخة ثانية
  for (const q of PLATS) if (q !== p && PLAT_RX[q].test(title)) return false;
  const need = toks(game), have = new Set(toks(title));
  if (!need.length) return false;
  // الاختصارات الشائعة: "Grand Theft Auto: San Andreas" = "GTA San Andreas"، "Metal Gear Solid 3" = "MGS3"
  const pre = toks(game.split(":")[0]);
  const letters = pre.filter((w) => !/^\d+$/.test(w)), digits = pre.filter((w) => /^\d+$/.test(w));
  if (letters.length >= 2) {
    const acr = letters.map((w) => w[0]).join("");
    if (have.has(acr + digits.join(""))) pre.forEach((w) => have.add(w));
    else if (have.has(acr)) letters.forEach((w) => have.add(w));
  }
  const hit = need.filter((w) => have.has(w)).length;
  // الأرقام (رقم الجزء) لازم تطابق كلها: "Silent Hill 2" ما يقبل "Silent Hill 3"
  if (need.some((w) => /^\d+$/.test(w) && !have.has(w))) return false;
  return hit / need.length >= 0.75;
}

interface GameRow {
  id: number; igdb_id: number; platform: Plat; name: string; name_norm: string; year: number | null;
  genres: number[]; themes: number[]; franchises: number[]; collections: number[]; similar_ids: number[];
  popularity: number; cover_url: string | null; attempts: number;
}
interface Opt { t: string; img: string; igdb: number }

// ---------------------------------------------------------------- 1) اكتشاف الألعاب
async function discover(sb: DB, log: Log, st: Record<string, any>, need: Plat[], builtin: Set<string>) {
  const offsets: Record<string, number> = { PS1: 0, PS2: 0, PS3: 0, PS4: 0, ...(st.mr_offsets || {}) };
  let changed = false;
  for (const p of need) {
    if (offsets[p] < 0) continue; // انتهت ألعاب الجهاز في IGDB
    const { count } = await sb.from("mr_games").select("id", { count: "exact", head: true })
      .eq("platform", p).eq("state", "new");
    if ((count || 0) >= 25) continue;
    const list = await games(
      `platforms = (${PLAT_ID[p]}) & cover != null & total_rating_count != null`,
      "total_rating_count desc", 50, offsets[p],
    );
    offsets[p] = list.length ? offsets[p] + list.length : -1;
    changed = true;
    const rows = list
      .filter((g) => g.name && coverUrl(g) && firstPlatform(g) === p && !builtin.has(norm(g.name)))
      .map((g) => ({
        igdb_id: g.id, platform: p, name: g.name, name_norm: norm(g.name), year: yearOf(g),
        genres: g.genres || [], themes: g.themes || [], franchises: g.franchises || [],
        collections: g.collections || [], similar_ids: g.similar_games || [],
        popularity: g.total_rating_count || 0, cover_url: coverUrl(g),
      }));
    if (rows.length) {
      const { error } = await sb.from("mr_games").upsert(rows, { onConflict: "igdb_id,platform", ignoreDuplicates: true });
      if (error) throw new Error("mr_games upsert: " + error.message);
    }
    await log.info(`IGDB ${p}: ${rows.length} لعبة جديدة (من ${list.length})`, { offset: offsets[p] });
  }
  if (changed) await setSetting(sb, "mr_offsets", offsets);
}

// ---------------------------------------------------------------- 2) الخيارات (3 مستويات)
const toUnix = (y: number, end = false) => Math.floor(Date.UTC(end ? y + 1 : y, 0, 1) / 1000) - (end ? 1 : 0);

function cleanCands(list: IGame[], g: GameRow): IGame[] {
  const seen = new Set<string>([g.name_norm]);
  const out: IGame[] = [];
  for (const c of list) {
    const n = norm(c.name);
    if (!n || !coverUrl(c) || seen.has(n)) continue;
    // نفس اللعبة باسم ثاني ("Silent Hill 2" و "Silent Hill 2: Director's Cut")
    if (n.startsWith(g.name_norm) || g.name_norm.startsWith(n)) continue;
    seen.add(n);
    out.push(c);
  }
  return out;
}

async function pickTwo(cands: IGame[]): Promise<Opt[] | null> {
  const out: Opt[] = [];
  const used = new Set<string>();
  for (const c of cands) {
    const n = norm(c.name);
    if ([...used].some((u) => u.startsWith(n) || n.startsWith(u))) continue;
    const img = coverUrl(c)!;
    if (!(await imageOk(img))) continue;
    out.push({ t: c.name, img, igdb: c.id });
    used.add(n);
    if (out.length === 2) return out;
  }
  return null;
}

async function buildSets(sb: DB, g: GameRow): Promise<{ difficulty: string; opts: Opt[] }[]> {
  const pid = PLAT_ID[g.platform];
  const base = `platforms = (${pid}) & cover != null & id != ${g.igdb_id}`;
  const yr = g.year;
  const near = (d: number) => (yr ? ` & first_release_date >= ${toUnix(yr - d)} & first_release_date <= ${toUnix(yr + d, true)}` : "");
  const gen = ids(g.genres), thm = ids(g.themes), sim = ids(g.similar_ids);
  const fr = ids(g.franchises), col = ids(g.collections);
  const sets: { difficulty: string; opts: Opt[] }[] = [];
  const familyIds = new Set<number>();

  // صعب: من نفس السلسلة، أو مشابهة جداً (نفس التصنيف والأجواء وقريبة بالسنة)
  let hard: IGame[] = [];
  if (fr || col) {
    const w = [fr && `franchises = ${fr}`, col && `collections = ${col}`].filter(Boolean).join(" | ");
    hard = await games(`${base} & (${w})`, "total_rating_count desc", 25);
    hard.forEach((h) => familyIds.add(h.id));
    if (yr) hard.sort((a, b) => Math.abs((yearOf(a) || 0) - yr) - Math.abs((yearOf(b) || 0) - yr));
  }
  if (hard.length < 4 && sim && gen) {
    hard = hard.concat(await games(`${base} & id = ${sim} & genres = ${gen}${thm ? ` & themes = ${thm}` : ""}${near(3)}`, "total_rating_count desc", 15));
  }
  const h2 = await pickTwo(cleanCands(hard, g));
  if (h2) sets.push({ difficulty: "hard", opts: h2 });

  // متوسط: نفس التصنيف ومشابهة، بدون نفس السلسلة
  if (gen) {
    let med: IGame[] = [];
    if (sim) med = await games(`${base} & id = ${sim} & genres = ${gen}`, "total_rating_count desc", 20);
    if (med.length < 6) med = med.concat(await games(`${base} & genres = ${gen}${thm ? ` & themes = ${thm}` : ""}${near(4)}`, "total_rating_count desc", 30));
    const notFamily = med.filter((m) => !familyIds.has(m.id));
    const m2 = await pickTwo(cleanCands(shuffle(notFamily.slice(0, 12)), g));
    if (m2 && !sameSet(m2, h2)) sets.push({ difficulty: "medium", opts: m2 });
  }

  // سهل: للألعاب المشهورة فقط، وخيارات مشهورة ومختلفة نسبياً (نفس الجيل)
  const { data: thr } = await sb.from("mr_games").select("popularity").eq("platform", g.platform)
    .order("popularity", { ascending: false }).range(149, 149);
  const easyMin = thr?.[0]?.popularity ?? 0;
  if (g.popularity >= easyMin) {
    const minPop = Math.max(20, Math.floor(easyMin));
    let easy = await games(`${base} & total_rating_count >= ${minPop}${near(4)}`, "total_rating_count desc", 50);
    const simSet = new Set(g.similar_ids);
    const gset = new Set(g.genres);
    // مختلفة نسبياً: مو من نفس السلسلة ولا من المشابهة، ويفضل تصنيف مختلف شوي
    easy = easy.filter((e) => !familyIds.has(e.id) && !simSet.has(e.id))
      .sort((a, b) => overlap(a.genres, gset) - overlap(b.genres, gset));
    const e2 = await pickTwo(cleanCands(shuffle(easy.slice(0, 20)), g));
    if (e2) sets.push({ difficulty: "easy", opts: e2 });
  }
  return sets;
}
const overlap = (a: number[] | undefined, s: Set<number>) => (a || []).filter((x) => s.has(x)).length;
const sameSet = (a: Opt[] | null, b: Opt[] | null) =>
  !!a && !!b && a.map((o) => o.igdb).sort().join() === b.map((o) => o.igdb).sort().join();

// ---------------------------------------------------------------- 3) اختيار المقطع
const SEG_SCHEMA = S.obj({
  isTargetGame: S.bool("Is this footage from the game named in the instructions?"),
  matchesOriginalRelease: S.bool("Does it look like the original release on the stated console, not a remake, remaster, PC mod or another console version?"),
  hasFacecamOrOverlay: S.bool("Is there a webcam/facecam, big channel logo, subtitles of commentary or other non-game overlay?"),
  found: S.bool("Was a suitable segment found?"),
  start: S.num("Segment start in ABSOLUTE seconds of the original video"),
  end: S.num("Segment end in ABSOLUTE seconds of the original video"),
  revealsName: S.bool("Does the chosen segment show any text, logo or title naming the game, the series or its main character?"),
  whatISee: S.str("Short description of what is visible on screen in the chosen segment (proves you watched it)"),
  confidence: S.num("0 to 1"),
  reason: S.str("One short sentence"),
});

interface Seg { start: number; end: number; ai: unknown; checked: boolean }
type SegResult = Seg | "reject" | "quota";

async function pickSegment(sb: DB, st: Record<string, any>, g: GameRow, vid: string, dur: number): Promise<SegResult> {
  if (!hasGemini()) {
    // بدون ذكاء اصطناعي: من منتصف المقطع تقريباً (بعيد عن المقدمة والنهاية)
    const start = Math.floor(dur * (0.4 + Math.random() * 0.15));
    return { start, end: start + 12, ai: null, checked: false };
  }
  // نافذة من منتصف الفيديو. طولها أقل من بدايتها عشان نعرف إذا الأوقات نسبية أو مطلقة
  const X = Math.floor(dur * 0.4);
  const L = Math.floor(Math.min(150, X - 5, dur * 0.25));
  if (L < 30) return "reject";
  const okCalls = await quota(sb, "gemini_calls", 1, num(st.gemini_calls_daily, 60));
  const okSec = okCalls && await quota(sb, "gemini_sec", L, num(st.gemini_video_sec_daily, 21600));
  if (!okCalls || !okSec) return "quota";

  const prompt =
    `You help build a "guess the video game" quiz. The answer is the ${LABEL[g.platform]} game "${g.name}"` +
    (g.year ? ` (${g.year})` : "") + `. The video you see is an excerpt of a YouTube video, from absolute second ${X} to ${X + L}.\n` +
    `Pick ONE continuous segment of about 12 seconds (minimum 8, maximum 15) inside this excerpt that:\n` +
    `- shows real in-game gameplay with the player in control (avoid cutscenes when possible);\n` +
    `- has NO menus, pause screens, inventory screens, loading screens, title screens, logos, credits, trophy pop-ups;\n` +
    `- has NO on-screen text that names the game, the series or the main character;\n` +
    `- has no facecam, commentary subtitles or other non-game overlay;\n` +
    `- is visually representative and interesting.\n` +
    `Also judge if this footage is really "${g.name}" and if it looks like the original ${LABEL[g.platform]} release ` +
    `(era-appropriate graphics), not a remake, remaster, PC mod or another console version.\n` +
    `Report start and end as ABSOLUTE seconds in the original video (between ${X} and ${X + L}).`;
  let r: any;
  try {
    r = await askVideo<any>([{ url: watchUrl(vid), start: X, end: X + L, fps: 2 }], prompt, SEG_SCHEMA, 110_000);
  } catch (e) {
    if (e instanceof GeminiQuotaError) return "quota";
    if (e instanceof GeminiBlocked) return "reject";
    throw e;
  }
  if (!r?.isTargetGame || !r.matchesOriginalRelease || r.hasFacecamOrOverlay || !r.found || r.revealsName) return "reject";
  if (!(num(r.confidence, 0) >= 0.7)) return "reject";
  let s = num(r.start, -1), e = num(r.end, -1);
  // لو رجّع أوقات نسبية للمقطع نحولها لمطلقة
  if (s >= 0 && e <= L + 1 && s < X - 1) { s += X; e += X; }
  if (!(s >= X - 1 && e <= X + L + 1)) return "reject";
  let len = e - s;
  if (len > 15) { e = s + 15; len = 15; }
  if (len < 8) return "reject";
  return { start: round2(clamp(s, 0, dur - 9)), end: round2(clamp(e, 8, dur)), ai: r, checked: true };
}

// ---------------------------------------------------------------- 4) معالجة لعبة وحدة
type Outcome = "ok" | "no_video" | "no_options" | "quota" | "later";

async function processGame(sb: DB, log: Log, st: Record<string, any>, g: GameRow, left: () => number): Promise<Outcome> {
  const region = typeof st.region === "string" ? st.region : "SA";
  const ytDaily = num(st.yt_units_daily, 8000), ytGames = num(st.yt_units_games_max, 4500);

  // الخيارات أول (رخيصة ومن IGDB): إذا ما فيه خيارات مناسبة ما نضيّع حصة يوتيوب
  const sets = await buildSets(sb, g);
  if (!sets.length) return "no_options";

  // الغلاف الصحيح: IGDB، وإذا تالف RAWG
  let cover = g.cover_url;
  let coverSrc = "igdb";
  if (!(await imageOk(cover))) {
    cover = await rawgImage(g.name, g.platform);
    coverSrc = "rawg";
    if (!(await imageOk(cover))) return "no_options";
  }

  // البحث في يوتيوب
  const queries = [QUERY[g.platform](g.name), FALLBACK_QUERY(g.name, g.platform)];
  const cands: string[] = [];
  for (const q of queries) {
    if (cands.length) break;
    if (!(await quota(sb, "youtube_games", SEARCH_COST, ytGames)) || !(await quota(sb, "youtube", SEARCH_COST, ytDaily))) return "quota";
    const res = await search({ q, maxResults: 15, regionCode: region, safeSearch: "moderate" });
    for (const v of res) if (titleMatches(v.title, g.name, g.platform) && !cands.includes(v.id)) cands.push(v.id);
  }
  if (!cands.length) return "no_video";
  if (!(await quota(sb, "youtube", 1, ytDaily))) return "quota";
  const info = await videos(cands.slice(0, 8), region);
  const playable = cands.map((id) => info.get(id)!).filter((v) => v && v.playable && v.durationS >= 180 && v.durationS <= 4 * 3600);
  if (!playable.length) return "no_video";

  let seg: Seg | null = null, vid = "";
  for (const v of playable.slice(0, 2)) {
    // تحليل Gemini ياخذ لين دقيقتين: إذا الوقت ما يكفي نكمل اللعبة في التشغيل الجاي
    if (hasGemini() && left() < 100_000) return seg ? "ok" : "later";
    const r = await pickSegment(sb, st, g, v.id, v.durationS);
    if (r === "quota") return "quota";
    if (r !== "reject") { seg = r; vid = v.id; break; }
  }
  if (!seg) return "no_video";

  const answer: Opt = { t: g.name, img: cover!, igdb: g.igdb_id };
  // المراجعة اليدوية اختيارية: وحتى معها، المقاطع اللي فحصها Gemini بثقة عالية تنعتمد تلقائياً
  const high = seg.checked && num((seg.ai as any)?.confidence, 0) >= 0.85;
  const status = st.mr_require_approval === true && !(st.auto_approve_high !== false && high) ? "pending" : "active";
  const rows = sets.map((s) => ({
    game_id: g.id, platform: g.platform, difficulty: s.difficulty, video_id: vid,
    start_s: seg!.start, end_s: seg!.end, options: [answer, ...s.opts],
    ai_checked: seg!.checked, ai: seg!.ai, status, last_checked_at: new Date().toISOString(),
  }));
  const { error } = await sb.from("mr_questions").upsert(rows, { onConflict: "game_id,difficulty" });
  if (error) throw new Error("mr_questions insert: " + error.message);
  await sb.from("mr_games").update({ cover_url: cover, cover_src: coverSrc }).eq("id", g.id);
  await log.info(`✓ ${g.platform} ${g.name}: ${rows.map((r) => r.difficulty).join("/")}`, { video: vid, start: seg.start, ai: seg.checked });
  return "ok";
}

// ---------------------------------------------------------------- التشغيل
serveJob("harvest-games", async (sb, log) => {
  const left = deadline(135_000);
  const st = await loadSettings(sb);
  const boost = num(st.mr_boost, 0);
  if (!scheduledNow(st, boost)) return { skipped: "schedule" };
  for (const k of ["TWITCH_CLIENT_ID", "TWITCH_CLIENT_SECRET", "YOUTUBE_API_KEY"] as const) {
    if (!key(k)) { await log.warn(`${k} ناقص: الجلب متوقف`); return { skipped: k }; }
  }
  const target = num(st.mr_target_per_platform, 500);

  const counts: Record<string, number> = {};
  for (const p of PLATS) {
    const { count } = await sb.from("mr_games").select("id", { count: "exact", head: true })
      .eq("platform", p).eq("state", "done");
    counts[p] = count || 0;
  }
  // «جلب أسئلة إضافية» من اللوحة يتجاوز الهدف
  const need = boost > 0 ? PLATS.slice() : PLATS.filter((p) => counts[p] < target);
  if (!need.length) return { done: "targets reached" };

  const { data: bt } = await sb.from("builtin_titles").select("name_norm");
  const builtin = new Set<string>((bt || []).map((r: any) => r.name_norm));
  await discover(sb, log, st, need, builtin);

  let made = 0, tries = 0;
  while (left() > (hasGemini() ? 118_000 : 40_000) && tries < 8) {
    tries++;
    // الجيل الأقل أسئلة أول
    const order = need.slice().sort((a, b) => counts[a] - counts[b]);
    let g: GameRow | null = null;
    for (const p of order) {
      const { data } = await sb.from("mr_games").select("*").eq("platform", p).eq("state", "new")
        .order("attempts").order("popularity", { ascending: false }).limit(1);
      if (data?.length) { g = data[0] as GameRow; break; }
    }
    if (!g) break;
    await sb.from("mr_games").update({ attempts: g.attempts + 1, updated_at: new Date().toISOString() }).eq("id", g.id);
    let out: Outcome;
    try {
      out = await processGame(sb, log, st, g, left);
    } catch (e) {
      if (e instanceof QuotaError) out = "quota";
      else {
        await sb.from("mr_games").update({ state: g.attempts >= 2 ? "failed" : "new", last_error: String((e as Error).message).slice(0, 300) }).eq("id", g.id);
        await log.error(`${g.name}: ${(e as Error).message}`);
        continue;
      }
    }
    if (out === "quota" || out === "later") {
      await sb.from("mr_games").update({ attempts: g.attempts }).eq("id", g.id);
      if (out === "quota") await log.info("حصة اليوم خلصت، نكمل بكرة", { made });
      break;
    }
    if (out === "ok") {
      made++; counts[g.platform]++;
      if (boost > 0) { const s2 = await loadSettings(sb); await setSetting(sb, "mr_boost", Math.max(0, num(s2.mr_boost, 0) - 1)); }
    }
    await sb.from("mr_games").update({ state: out === "ok" ? "done" : out === "no_video" ? "no_video" : "skip", last_error: out === "ok" ? null : out }).eq("id", g.id);
  }
  return { made };
});
