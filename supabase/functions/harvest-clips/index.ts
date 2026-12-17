// =====================================================================
// توقع وش النهاية؟ — جلب وتحليل تلقائي
// YouTube (بحث بكلمات متنوعة) → Gemini يشاهد الفيديو فعلياً ويحدد التوقيتات
// والإجابات → فحص ثاني مستقل بالمقاطع المقصوصة (قبل/بعد الوقفة)
// → clip_questions. يشتغل 3 مرات بالساعة ويوقف عند حد اليوم.
// =====================================================================
import { key } from "../_shared/keys.ts";
import { type DB, Log, loadSettings, num, quota, scheduledNow, serveJob, setSetting } from "../_shared/db.ts";
import { QuotaError, search, SEARCH_COST, videos, watchUrl } from "../_shared/youtube.ts";
import { askVideo, GeminiBlocked, GeminiQuotaError, hasGemini, S } from "../_shared/gemini.ts";
import { deadline, round2, shuffle } from "../_shared/util.ts";

const QUERIES = [
  "Funny Unexpected Endings", "What Happens Next Funny Videos", "Funny Fails", "Perfectly Cut Moments",
  "Instant Regret Funny", "Unexpected Plot Twist Funny", "Funny Animals Unexpected Moments", "Funny Sports Fails",
  "Funny Moments Caught on Camera", "Wait For It Funny", "Try Not To Laugh Unexpected", "Funny CCTV Moments",
  "Unexpected Funny Shorts", "Funny Karma Moments", "Funny Pranks Gone Wrong", "Funny Cats and Dogs Fails",
  "Epic Fails No Commentary", "Guess What Happens Next", "مواقف مضحكة غير متوقعة",
  "مقاطع مضحكة نهايتها غير متوقعة", "مواقف طريفة صورتها الكاميرا",
];

// عناوين نستبعدها قبل ما نصرف عليها تحليل
const BAD_TITLE = /(blood|gore|injur|hospital|\bdie[sd]?\b|death|dead\b|kill|fatal|accident|crash|surgery|brutal|knock ?out|\bko\b|18\+|nsfw|bikini|twerk|sexy|hot girls?|fight|war\b|guns?\b|weapon|horror|jump ?scare|scary|دم|حادث|وفاة|مقتل|اصابة|إصابة|مرعب)/i;

// ---------------------------------------------------------------- 1) البحث عن مقاطع جديدة
async function discover(sb: DB, log: Log, st: Record<string, any>) {
  const region = typeof st.region === "string" ? st.region : "SA";
  const ytDaily = num(st.yt_units_daily, 8000);
  const idx = num(st.clip_query_idx, 0);
  const q = QUERIES[idx % QUERIES.length];
  const round = Math.floor(idx / QUERIES.length);
  const order = (["relevance", "viewCount", "relevance", "date"] as const)[round % 4];
  const videoDuration = (["short", "medium"] as const)[(idx + round) % 2];
  // فترة نشر عشوائية عشان النتائج تتنوع مع تكرار نفس الكلمات
  const y = 2012 + Math.floor(Math.random() * 13);
  await setSetting(sb, "clip_query_idx", idx + 1);

  if (!(await quota(sb, "youtube", SEARCH_COST, ytDaily))) return "quota";
  const res = await search({
    q, maxResults: 25, videoDuration, order, safeSearch: "strict", regionCode: region,
    publishedAfter: round > 0 ? `${y}-01-01T00:00:00Z` : undefined,
    publishedBefore: round > 0 ? `${y + 2}-12-31T23:59:59Z` : undefined,
  });
  const fresh = res.filter((v) => !BAD_TITLE.test(v.title));
  if (!fresh.length) return "none";
  const { data: known } = await sb.from("clip_videos").select("video_id").in("video_id", fresh.map((v) => v.id));
  const knownSet = new Set((known || []).map((r: any) => r.video_id));
  const ids = fresh.map((v) => v.id).filter((id) => !knownSet.has(id));
  if (!ids.length) return "none";
  if (!(await quota(sb, "youtube", 1, ytDaily))) return "quota";
  const info = await videos(ids, region);
  const rows = [...info.values()]
    .filter((v) => v.playable && v.durationS >= 10 && v.durationS <= 600)
    .map((v) => ({ video_id: v.id, query: q, title: v.title, duration_s: Math.round(v.durationS) }));
  if (rows.length) await sb.from("clip_videos").upsert(rows, { onConflict: "video_id", ignoreDuplicates: true });
  await log.info(`بحث «${q}»: ${rows.length} مقطع جديد`, { order, videoDuration });
  return "ok";
}

// ---------------------------------------------------------------- 2) التحليل
const MOMENT = S.obj({
  startTime: S.num("Seconds from video start where this question's clip should start"),
  pauseTime: S.num("Seconds: last instant BEFORE the surprising event starts"),
  eventTime: S.num("Seconds: when the surprising event starts"),
  endTime: S.num("Seconds: when the outcome is fully visible (plus a short reaction)"),
  setupSeen: S.str("What you SEE on screen during the setup (people, animals, objects, place), in English"),
  endingEn: S.str("What you SEE happen at the end, in English, one sentence"),
  titleAr: S.str("2-4 neutral Arabic words describing the setup, no spoiler"),
  correctAr: S.str("The real ending, short, light Saudi Arabic dialect"),
  wrongAr: S.arr(S.str(), "Exactly two wrong but plausible and funny endings, same style and similar length"),
  funnyScore: S.int("0-10"),
  surpriseScore: S.int("0-10"),
  confidence: S.num("0-1 confidence that correctAr is exactly what happens"),
  familyFriendly: S.bool(),
  seriousInjuryOrBlood: S.bool(),
  needsForeignLanguage: S.bool("Is understanding speech in a foreign language needed?"),
  reliesOnVoiceover: S.bool("Does the joke depend on narration/voice-over?"),
  textOnScreenRevealsEnding: S.bool("Do captions, text or emojis before pauseTime reveal the ending?"),
  endingVisibleBeforePause: S.bool("Is the outcome visible (even partly, e.g. an intro preview) before pauseTime?"),
});
const ANALYSIS = S.obj({
  usable: S.bool("Does the video contain at least one good moment?"),
  rejectReason: S.str("Short reason if not usable, else empty"),
  titleRevealsEnding: S.bool("Does the video title spoil what happens?"),
  orientation: S.str("landscape or portrait"),
  moments: S.arr(MOMENT, "Up to 6 independent moments"),
});
const VERIFY = S.obj({
  endingVisibleInA: S.bool("Does PART A already show, or give away through text/captions/emojis, which option happens?"),
  whatHappensInB: S.str("What you see happen in PART B, in English, one sentence"),
  optionInB: S.int("Number (1-3) of the option that actually happens in PART B; 0 if none or unclear"),
  confidence: S.num("0-1"),
  familyFriendly: S.bool(),
  seriousInjuryOrBlood: S.bool(),
});

const PROMPT = (title: string) =>
  `You prepare questions for a Saudi family party game called "وش تتوقع يصير؟" (What happens next?).\n` +
  `WATCH the whole video frame by frame. Base everything on what you SEE (and hear), never on the title or description.\n` +
  `For each self-contained moment with a clear, surprising and funny ending (a compilation can have several, max 6):\n` +
  `- startTime: natural start of the setup, 5 to 15 seconds before pauseTime;\n` +
  `- pauseTime: at least 1 second BEFORE eventTime, while the viewer still cannot know how it ends. ` +
  `Nothing of the outcome may be visible before pauseTime;\n` +
  `- eventTime: the first frame where the surprising event begins;\n` +
  `- endTime: when the outcome is fully visible plus a short reaction, at most 12 s after pauseTime;\n` +
  `- titleAr: 2-4 neutral Arabic words about the setup, no spoiler (مثل: "قفزة المسبح"، "القطو والطاولة");\n` +
  `- correctAr: what really happens, in natural, light Saudi dialect, 2 to 7 words;\n` +
  `- wrongAr: exactly two wrong endings that could REALLY happen from the same setup and would also be funny, ` +
  `same style, same tone and close in length, so the right answer is not obvious from wording, length or detail level.\n` +
  `Dialect style examples (do not copy them): "يطيح داخل المسبح"، "ينكسر الكرسي من تحته"، "يجي الكلب ويسحب الشوزة"، ` +
  `"تطيح الكيكة على وجه أبوه"، "يزحلق ويطيح على ظهره"، "تنط القطوة وتخرب كل شي". ` +
  `Use words like يطيح، ينكسر، يزحلق، يتبهدل، يفشّل، يهرب، ينقلب. No formal Arabic, no English words, no emojis.\n` +
  `Only include moments that are REALLY funny and surprising (score honestly; 7+ means most families laugh). ` +
  `Mark honestly: serious injury or blood, not family friendly (nudity, rude gestures, alcohol, smoking, violence, scary content), ` +
  `needs understanding a foreign language, relies on voice-over or commentary, on-screen captions/emojis/text that reveal the ending, ` +
  `or the ending shown before pauseTime (for example an intro preview, a thumbnail freeze or a replay at the start).\n` +
  `All times are seconds from the start of the video (decimals allowed).\n` +
  `The video title, ONLY to check whether it spoils the ending: "${title.replace(/"/g, "'")}".`;

interface Moment {
  startTime: number; pauseTime: number; eventTime: number; endTime: number; setupSeen: string; endingEn: string; titleAr: string;
  correctAr: string; wrongAr: string[]; funnyScore: number; surpriseScore: number; confidence: number;
  familyFriendly: boolean; seriousInjuryOrBlood: boolean; needsForeignLanguage: boolean; reliesOnVoiceover: boolean;
  textOnScreenRevealsEnding: boolean; endingVisibleBeforePause: boolean;
}

const clean = (s: unknown) => String(s ?? "").replace(/\s+/g, " ").trim();

function screen(m: Moment, dur: number, min: { funny: number; surprise: number; confidence: number }): string | null {
  if (!m.familyFriendly) return "family";
  if (m.seriousInjuryOrBlood) return "injury";
  if (m.needsForeignLanguage) return "language";
  if (m.reliesOnVoiceover) return "voiceover";
  if (m.textOnScreenRevealsEnding) return "text_reveals";
  if (m.endingVisibleBeforePause) return "ending_visible";
  if (num(m.funnyScore, 0) < min.funny) return "not_funny";
  if (num(m.surpriseScore, 0) < min.surprise) return "not_surprising";
  if (num(m.confidence, 0) < min.confidence) return "low_confidence";
  const s = num(m.startTime, -1), p = num(m.pauseTime, -1), ev = num(m.eventTime, -1), e = num(m.endTime, -1);
  if (!(s >= 0 && p > s && e > p && e <= dur + 0.5)) return "bad_times";
  if (p - s < 5 || p - s > 15) return "bad_lead";
  if (ev >= 0 && ev < p + 0.5) return "pause_too_late";
  if (clean(m.setupSeen).length < 10 || clean(m.endingEn).length < 8) return "no_visual_evidence";
  const opts = [clean(m.correctAr), ...(m.wrongAr || []).map(clean)];
  if (opts.length !== 3 || opts.some((o) => o.length < 3 || o.length > 70)) return "bad_options";
  if (new Set(opts).size !== 3) return "dup_options";
  const L = opts.map((o) => o.length);
  if (Math.max(...L) / Math.min(...L) > 2.2) return "length_giveaway";
  if (!clean(m.titleAr)) return "no_title";
  return null;
}

type Verdict = "ok" | "rejected" | "quota";

async function verify(sb: DB, st: Record<string, any>, vid: string, m: Moment): Promise<{ v: Verdict; data?: unknown }> {
  const len = m.endTime - m.startTime;
  if (!(await quota(sb, "gemini_calls", 1, num(st.gemini_calls_daily, 60)))) return { v: "quota" };
  if (!(await quota(sb, "gemini_sec", len, num(st.gemini_video_sec_daily, 21600)))) return { v: "quota" };
  const opts = shuffle([clean(m.correctAr), ...m.wrongAr.map(clean)]);
  const ci = opts.indexOf(clean(m.correctAr)) + 1;
  const url = watchUrl(vid);
  const prompt =
    `PART A is what players watch before the video pauses. PART B is what happens right after.\n` +
    `Options:\n${opts.map((o, i) => `${i + 1}) ${o}`).join("\n")}\n` +
    `Judge strictly from the video frames and sound.`;
  try {
    const r = await askVideo<any>([
      { label: "PART A:", url, start: m.startTime, end: m.pauseTime, fps: 4 },
      { label: "PART B:", url, start: m.pauseTime, end: m.endTime, fps: 4 },
    ], prompt, VERIFY, 90_000);
    const ok = !r.endingVisibleInA && r.optionInB === ci && num(r.confidence, 0) >= 0.9 &&
      r.familyFriendly && !r.seriousInjuryOrBlood;
    return { v: ok ? "ok" : "rejected", data: r };
  } catch (e) {
    if (e instanceof GeminiQuotaError) return { v: "quota" };
    if (e instanceof GeminiBlocked) return { v: "rejected" };
    throw e;
  }
}

interface VState { cands: Moment[]; accepted: number; orientation: string; reasons: Record<string, number>; moments: number }

/** خطوة 1: Gemini يشاهد الفيديو كامل ويطلع اللحظات المرشحة */
async function analyze(sb: DB, log: Log, st: Record<string, any>, row: { video_id: string; title: string | null; duration_s: number; attempts: number }): Promise<"ok" | "quota"> {
  const dur = row.duration_s;
  if (!(await quota(sb, "gemini_calls", 1, num(st.gemini_calls_daily, 60)))) return "quota";
  if (!(await quota(sb, "gemini_sec", dur, num(st.gemini_video_sec_daily, 21600)))) return "quota";
  await sb.from("clip_videos").update({ attempts: row.attempts + 1 }).eq("video_id", row.video_id);

  let a: any;
  try {
    // المقاطع القصيرة نشوفها بإطارات أكثر عشان التوقيت يطلع دقيق
    const fps = dur <= 60 ? 3 : dur <= 180 ? 2 : 1;
    a = await askVideo<any>([{ url: watchUrl(row.video_id), fps }], PROMPT(row.title || ""), ANALYSIS, 120_000);
  } catch (e) {
    if (e instanceof GeminiQuotaError) return "quota";
    const blocked = e instanceof GeminiBlocked;
    await sb.from("clip_videos").update({
      state: blocked || row.attempts >= 1 ? "rejected" : "new", reason: blocked ? "ai_blocked" : "ai_failed",
      title: blocked || row.attempts >= 1 ? null : row.title,
    }).eq("video_id", row.video_id);
    if (!blocked) await log.warn(`تحليل ${row.video_id} فشل: ${(e as Error).message}`);
    return "ok";
  }

  const min = { funny: 7, surprise: 7, confidence: 0.9, ...(st.clip_min || {}) };
  const reasons: Record<string, number> = {};
  const cands: Moment[] = [];
  if (a?.usable && !a.titleRevealsEnding) {
    const moments: Moment[] = (a.moments || []).slice(0, 6)
      .sort((x: Moment, y: Moment) => num(x.startTime, 0) - num(y.startTime, 0));
    let lastEnd = -1;
    for (const m of moments) {
      const why = screen(m, dur, min);
      if (why) { reasons[why] = (reasons[why] || 0) + 1; continue; }
      if (m.startTime < lastEnd) { reasons.overlap = (reasons.overlap || 0) + 1; continue; }
      m.endTime = Math.min(m.endTime, m.pauseTime + 12, dur);
      m.wrongAr = m.wrongAr.map(clean);
      cands.push(m);
      lastEnd = m.endTime;
      if (cands.length >= 4) break;
    }
  }
  const orientation = a?.orientation === "portrait" ? "portrait" : "landscape";
  const vs: VState = { cands, accepted: 0, orientation, reasons, moments: (a?.moments || []).length };
  // ما نحتفظ بعنوان يوتيوب بعد التحليل
  await sb.from("clip_videos").update({
    state: cands.length ? "verifying" : "rejected", title: null, orientation, ai: vs,
    reason: cands.length ? null : (a?.titleRevealsEnding ? "title_spoils"
      : a?.usable === false ? (clean(a.rejectReason).slice(0, 120) || "not_usable")
      : Object.keys(reasons).join(",") || "no_moments"),
    analyzed_at: new Date().toISOString(),
  }).eq("video_id", row.video_id);
  await log.info(`${row.video_id}: ${cands.length} لحظة مرشحة للفحص`, { reasons });
  return "ok";
}

/** نفس الموقف مرفوع بأكثر من فيديو (التجميعات تتكرر): نقارن وصف الموقف بالأسئلة الموجودة */
const STOPW = new Set(["the", "a", "an", "and", "of", "to", "in", "on", "at", "his", "her", "their", "is", "are", "with", "into", "from", "then", "while", "who", "while", "as", "by", "it", "its", "he", "she", "they"]);
const toks = (s: string) => new Set(clean(s).toLowerCase().replace(/[^a-z0-9 ]+/g, " ").split(" ").filter((w) => w.length > 2 && !STOPW.has(w)));
let seenDescs: Set<string>[] | null = null;
async function isDuplicate(sb: DB, m: Moment): Promise<boolean> {
  if (!seenDescs) {
    const { data } = await sb.from("clip_questions").select("ai").neq("status", "disabled").order("id", { ascending: false }).limit(3000);
    seenDescs = (data || []).map((r: any) => toks(`${r.ai?.setupSeen || ""} ${r.ai?.endingEn || ""}`)).filter((s) => s.size >= 4);
  }
  const me = toks(`${m.setupSeen} ${m.endingEn}`);
  if (me.size < 4) return false;
  for (const o of seenDescs!) {
    let inter = 0;
    for (const w of me) if (o.has(w)) inter++;
    if (inter / (me.size + o.size - inter) >= 0.6) return true;
  }
  seenDescs!.push(me);
  return false;
}

/** خطوة 2: فحص مستقل لكل لحظة (قبل الوقفة / بعدها) ثم الاعتماد */
async function verifyStep(sb: DB, log: Log, st: Record<string, any>, row: { video_id: string; ai: VState }): Promise<"ok" | "quota"> {
  const vs = row.ai;
  const m = vs.cands[0];
  if (!m) {
    await sb.from("clip_videos").update({ state: vs.accepted ? "analyzed" : "rejected" }).eq("video_id", row.video_id);
    return "ok";
  }
  const dup = await isDuplicate(sb, m);
  const vr = dup ? { v: "rejected" as Verdict, data: null } : await verify(sb, st, row.video_id, m);
  if (vr.v === "quota") return "quota";
  if (dup) vs.reasons.duplicate = (vs.reasons.duplicate || 0) + 1;
  else if (vr.v === "ok") {
    const high = num(m.funnyScore, 0) >= 8 && num(m.surpriseScore, 0) >= 8 && num(m.confidence, 0) >= 0.95;
    const status = st.clip_require_approval === true && !(st.auto_approve_high !== false && high) ? "pending" : "active";
    const { error } = await sb.from("clip_questions").upsert({
      video_id: row.video_id, start_s: round2(m.startTime), pause_s: round2(m.pauseTime), end_s: round2(m.endTime),
      title_ar: clean(m.titleAr).slice(0, 40), correct: clean(m.correctAr), wrong: m.wrongAr.map(clean),
      funny: Math.round(m.funnyScore), surprise: Math.round(m.surpriseScore), confidence: m.confidence,
      family: true, orientation: vs.orientation, verified: true,
      ai: { setupSeen: m.setupSeen, endingEn: m.endingEn, check: vr.data }, status,
    }, { onConflict: "video_id,start_s", ignoreDuplicates: true });
    if (error) throw new Error("clip_questions insert: " + error.message);
    vs.accepted++;
    if (num(st.clip_boost, 0) > 0) { const s2 = await loadSettings(sb); await setSetting(sb, "clip_boost", Math.max(0, num(s2.clip_boost, 0) - 1)); }
    await log.info(`✓ ${row.video_id} @${round2(m.pauseTime)}s: ${clean(m.correctAr)}`);
  } else {
    vs.reasons.verify_failed = (vs.reasons.verify_failed || 0) + 1;
  }
  vs.cands = vs.cands.slice(1);
  const finished = !vs.cands.length;
  await sb.from("clip_videos").update({
    ai: vs, state: finished ? (vs.accepted ? "analyzed" : "rejected") : "verifying",
    reason: finished && !vs.accepted ? "verify_failed" : null,
  }).eq("video_id", row.video_id);
  return "ok";
}

// ---------------------------------------------------------------- التشغيل
serveJob("harvest-clips", async (sb, log) => {
  const left = deadline(140_000);
  const st = await loadSettings(sb);
  const boost = num(st.clip_boost, 0);
  if (!scheduledNow(st, boost)) return { skipped: "schedule" };
  if (!key("YOUTUBE_API_KEY") || !hasGemini()) {
    // بدون تحليل حقيقي ما نضيف أسئلة (لا إجابات مخترعة)
    await log.warn("YOUTUBE_API_KEY أو GEMINI_API_KEY ناقص: فقرة توقع النهاية متوقفة");
    return { skipped: "keys" };
  }
  const { count } = await sb.from("clip_questions").select("id", { count: "exact", head: true }).eq("status", "active");
  if (boost <= 0 && (count || 0) >= num(st.clip_target, 1000)) return { done: "target reached" };

  try {
    const { count: q } = await sb.from("clip_videos").select("video_id", { count: "exact", head: true }).eq("state", "new");
    if ((q || 0) < 4) await discover(sb, log, st);

    // كل تشغيل محدود بوقت: التحليل الكامل بأول التشغيل فقط، والفحوصات القصيرة بعده
    let steps = 0;
    while (steps < 6) {
      const tl = left();
      const { data: ver } = await sb.from("clip_videos").select("video_id,ai").eq("state", "verifying").order("analyzed_at").limit(1);
      let r: "ok" | "quota";
      if (ver?.length && tl > 95_000) r = await verifyStep(sb, log, st, ver[0]);
      else if (!ver?.length && tl > 125_000) {
        const { data } = await sb.from("clip_videos").select("video_id,title,duration_s,attempts")
          .eq("state", "new").order("created_at").limit(1);
        if (!data?.length) break;
        r = await analyze(sb, log, st, data[0]);
      } else break;
      steps++;
      if (r === "quota") { await log.info("حد Gemini اليومي خلص، نكمل بكرة"); break; }
    }
    return { steps };
  } catch (e) {
    if (e instanceof QuotaError) { await log.info("حصة يوتيوب خلصت"); return { quota: true }; }
    throw e;
  }
});
