// =====================================================================
// لوحة التحكم «إدارة المحتوى التلقائي» — كل طلباتها تمر من هنا
// محمية بكلمة سر الأدمن (ADMIN_PASSWORD) + قفل بعد محاولات خاطئة كثيرة
// =====================================================================
import { db, type DB, loadKeys, loadSettings, setSetting } from "../_shared/db.ts";
import { key, KEY_NAMES } from "../_shared/keys.ts";
import { fetchT, safeEqual } from "../_shared/util.ts";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, x-admin-key, apikey, authorization, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...CORS, "Content-Type": "application/json" } });
class Bad extends Error {}
const need = (c: unknown, msg: string) => { if (!c) throw new Bad(msg); };

const PLATS = ["PS1", "PS2", "PS3", "PS4"];
const DIFFS = ["easy", "medium", "hard"];
const JOBS = ["harvest-games", "harvest-clips", "check-links"];
const STATUSES = ["active", "pending", "disabled"];
const TABLE = (k: string) => (k === "mr" ? "mr_questions" : k === "clip" ? "clip_questions" : "");

async function sha(s: string) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}

async function count(sb: DB, table: string, f: Record<string, unknown> = {}) {
  let q = sb.from(table).select("*", { count: "exact", head: true });
  for (const [k, v] of Object.entries(f)) q = q.eq(k, v);
  const { count: c } = await q;
  return c || 0;
}

// ---------------------------------------------------------------- الإعدادات المسموح تعديلها
const SETTING_RULES: Record<string, (v: any) => unknown> = {
  auto_enabled: (v) => typeof v === "boolean" ? v : undefined,
  schedule: (v) => (v === "daily" || v === "weekly" ? v : undefined),
  schedule_day: (v) => intIn(v, 0, 6),
  yt_units_daily: (v) => intIn(v, 0, 10000),
  yt_units_games_max: (v) => intIn(v, 0, 10000),
  gemini_calls_daily: (v) => intIn(v, 0, 1500),
  gemini_video_sec_daily: (v) => intIn(v, 0, 28800), // 8 ساعات = الحد المجاني لروابط يوتيوب
  mr_target_per_platform: (v) => intIn(v, 0, 5000),
  clip_target: (v) => intIn(v, 0, 10000),
  report_threshold: (v) => intIn(v, 1, 50),
  mr_require_approval: (v) => typeof v === "boolean" ? v : undefined,
  clip_require_approval: (v) => typeof v === "boolean" ? v : undefined,
  auto_approve_high: (v) => typeof v === "boolean" ? v : undefined,
  region: (v) => (typeof v === "string" && /^[A-Z]{2}$/.test(v) ? v : undefined),
  clip_min: (v) => {
    if (!v || typeof v !== "object") return undefined;
    const f = intIn(v.funny, 0, 10), s = intIn(v.surprise, 0, 10), c = +v.confidence;
    if (f === undefined || s === undefined || !(c >= 0 && c <= 1)) return undefined;
    return { funny: f, surprise: s, confidence: c };
  },
};
function intIn(v: any, a: number, b: number) {
  const n = Math.round(+v);
  return Number.isFinite(n) && n >= a && n <= b ? n : undefined;
}

// ---------------------------------------------------------------- فحص المفاتيح
async function testKey(name: string): Promise<{ ok: boolean; msg: string }> {
  const v = key(name as any);
  if (!v) return { ok: false, msg: "المفتاح فاضي" };
  try {
    if (name === "YOUTUBE_API_KEY") {
      const r = await fetchT(`https://www.googleapis.com/youtube/v3/videos?part=id&id=jNQXAC9IVRw&key=${encodeURIComponent(v)}`, {}, 15000);
      const t = await r.text();
      return r.ok ? { ok: true, msg: "شغّال ✓" } : { ok: false, msg: /quota/i.test(t) ? "خلصت حصة اليوم (المفتاح سليم)" : `رفض يوتيوب (${r.status})` };
    }
    if (name === "GEMINI_API_KEY" || name === "GEMINI_MODEL") {
      const gk = key("GEMINI_API_KEY");
      const m = key("GEMINI_MODEL") || "gemini-flash-latest";
      const r = await fetchT(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}`, { headers: { "x-goog-api-key": gk } }, 15000);
      return r.ok ? { ok: true, msg: `شغّال ✓ (${m})` } : { ok: false, msg: r.status === 404 ? `النموذج ${m} غير موجود` : `رفض Gemini (${r.status})` };
    }
    if (name === "TWITCH_CLIENT_ID" || name === "TWITCH_CLIENT_SECRET") {
      const id = key("TWITCH_CLIENT_ID"), sc = key("TWITCH_CLIENT_SECRET");
      if (!id || !sc) return { ok: false, msg: "لازم الاثنين: Client ID و Client Secret" };
      const r = await fetchT(`https://id.twitch.tv/oauth2/token?client_id=${encodeURIComponent(id)}&client_secret=${encodeURIComponent(sc)}&grant_type=client_credentials`, { method: "POST" }, 15000);
      return r.ok ? { ok: true, msg: "IGDB شغّال ✓" } : { ok: false, msg: `رفض تويتش (${r.status})` };
    }
    if (name === "RAWG_API_KEY") {
      const r = await fetchT(`https://api.rawg.io/api/games?page_size=1&key=${encodeURIComponent(v)}`, {}, 15000);
      return r.ok ? { ok: true, msg: "شغّال ✓" } : { ok: false, msg: `رفض RAWG (${r.status})` };
    }
  } catch (e) {
    return { ok: false, msg: "ما قدرنا نوصل للخدمة: " + String((e as Error).message).slice(0, 80) };
  }
  return { ok: false, msg: "مفتاح غير معروف" };
}

// ---------------------------------------------------------------- تشغيل الجلب الحين
async function fire(job: string) {
  const url = Deno.env.get("SUPABASE_URL") || "";
  try {
    await fetchT(`${url.replace(/\/$/, "")}/functions/v1/${job}`, {
      method: "POST", headers: { "x-cron-secret": key("CRON_SECRET"), "Content-Type": "application/json" }, body: "{}",
    }, 8000);
    return true;
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------- الطلبات
async function handle(sb: DB, a: any): Promise<unknown> {
  switch (a.action) {
    case "overview": {
      const st = await loadSettings(sb);
      const mr: Record<string, any> = {};
      for (const p of PLATS) mr[p] = { active: await count(sb, "mr_questions", { platform: p, status: "active" }) };
      const diff: Record<string, number> = {};
      for (const d of DIFFS) diff[d] = await count(sb, "mr_questions", { difficulty: d, status: "active" });
      const games: Record<string, number> = {};
      for (const s of ["new", "done", "no_video", "failed", "skip"]) games[s] = await count(sb, "mr_games", { state: s });
      const videos: Record<string, number> = {};
      for (const s of ["new", "verifying", "analyzed", "rejected", "failed"]) videos[s] = await count(sb, "clip_videos", { state: s });
      const status = async (t: string) => Object.fromEntries(await Promise.all(STATUSES.map(async (s) => [s, await count(sb, t, { status: s })])));
      const since = new Date(Date.now() - 14 * 86400_000).toISOString().slice(0, 10);
      const { data: usage } = await sb.from("api_usage").select("day,service,units,calls").gte("day", since).order("day", { ascending: false });
      const { data: logs } = await sb.from("job_log").select("at,job,level,msg").order("at", { ascending: false }).limit(12);
      const last: Record<string, unknown> = {};
      for (const j of JOBS) {
        const { data } = await sb.from("job_log").select("at,level,msg").eq("job", j).order("at", { ascending: false }).limit(1);
        last[j] = data?.[0] || null;
      }
      const { data: sec } = await sb.from("app_secrets").select("key");
      const keys = Object.fromEntries(KEY_NAMES.map((k) => [k, { set: !!key(k), env: !!Deno.env.get(k) }]));
      return {
        settings: st, mr, diff, games, videos, mrStatus: await status("mr_questions"), clipStatus: await status("clip_questions"),
        reports: await count(sb, "reports"), usage: usage || [], logs: logs || [], last, keys,
        cron: (sec || []).some((r: any) => r.key === "project_url"), cost: 0,
      };
    }

    case "settings_save": {
      const patch = a.patch || {};
      const saved: string[] = [];
      for (const [k, v] of Object.entries(patch)) {
        const rule = SETTING_RULES[k];
        need(rule, `إعداد غير معروف: ${k}`);
        const val = rule(v);
        need(val !== undefined, `قيمة غير صحيحة: ${k}`);
        await setSetting(sb, k, val);
        saved.push(k);
      }
      return { saved };
    }

    case "keys_save": {
      need((KEY_NAMES as readonly string[]).includes(a.name), "مفتاح غير معروف");
      const v = String(a.value ?? "").trim();
      need(v.length <= 300 && !/\s/.test(v), "المفتاح فيه مسافات أو طويل جداً");
      if (!v) await sb.from("app_secrets").delete().eq("key", a.name);
      else await sb.from("app_secrets").upsert({ key: a.name, value: v, updated_at: new Date().toISOString() });
      await loadKeys(sb);
      return { ok: true, test: v && a.name !== "GEMINI_MODEL" ? await testKey(a.name) : null };
    }

    case "keys_test":
      need((KEY_NAMES as readonly string[]).includes(a.name), "مفتاح غير معروف");
      return await testKey(a.name);

    case "run": {
      need(JOBS.includes(a.job), "عملية غير معروفة");
      const n = intIn(a.boost ?? 0, 0, 500) ?? 0;
      if (n > 0 && a.job !== "check-links") {
        const k = a.job === "harvest-games" ? "mr_boost" : "clip_boost";
        const st = await loadSettings(sb);
        await setSetting(sb, k, (+st[k] || 0) + n);
      }
      return { fired: await fire(a.job) };
    }

    case "boost_cancel":
      await setSetting(sb, "mr_boost", 0);
      await setSetting(sb, "clip_boost", 0);
      return { ok: true };

    case "list": {
      const t = TABLE(a.kind);
      need(t, "نوع غير معروف");
      const page = intIn(a.page ?? 0, 0, 10000) ?? 0, per = 20;
      const cols = a.kind === "mr"
        ? "id,platform,difficulty,video_id,start_s,end_s,options,status,disabled_reason,reports,ai_checked,created_at"
        : "id,video_id,start_s,pause_s,end_s,title_ar,correct,wrong,funny,surprise,confidence,orientation,status,disabled_reason,reports,created_at";
      let q = sb.from(t).select(cols, { count: "exact" });
      if (STATUSES.includes(a.status)) q = q.eq("status", a.status);
      if (a.kind === "mr" && PLATS.includes(a.platform)) q = q.eq("platform", a.platform);
      if (a.kind === "mr" && DIFFS.includes(a.difficulty)) q = q.eq("difficulty", a.difficulty);
      const s = String(a.search || "").replace(/[%,()]/g, " ").trim().slice(0, 60);
      if (s) q = a.kind === "mr" ? q.ilike("options->0->>t", `%${s}%`) : q.or(`title_ar.ilike.%${s}%,correct.ilike.%${s}%`);
      if (a.reported) q = q.gt("reports", 0);
      const { data, count: c, error } = await q.order("id", { ascending: false }).range(page * per, page * per + per - 1);
      if (error) throw new Error(error.message);
      return { rows: data || [], total: c || 0, per };
    }

    case "update": {
      const t = TABLE(a.kind);
      need(t, "نوع غير معروف");
      const id = intIn(a.id, 1, Number.MAX_SAFE_INTEGER);
      need(id, "رقم غير صحيح");
      const f = a.fields || {}, up: Record<string, unknown> = {};
      const n = (x: unknown) => Math.round(+(x as number) * 100) / 100;
      if (a.kind === "mr") {
        if ("start_s" in f || "end_s" in f) {
          const s = n(f.start_s), e = n(f.end_s);
          need(s >= 0 && e - s >= 8 && e - s <= 15, "المقطع لازم يكون بين 8 و15 ثانية");
          up.start_s = s; up.end_s = e;
        }
        if ("difficulty" in f) { need(DIFFS.includes(f.difficulty), "مستوى غير صحيح"); up.difficulty = f.difficulty; }
      } else {
        if ("start_s" in f || "pause_s" in f || "end_s" in f) {
          const s = n(f.start_s), p = n(f.pause_s), e = n(f.end_s);
          need(s >= 0 && p - s >= 5 && p - s <= 15, "قبل الوقفة لازم يكون بين 5 و15 ثانية");
          need(e > p && e - p <= 20, "النهاية لازم تكون بعد الوقفة بحد أقصى 20 ثانية");
          up.start_s = s; up.pause_s = p; up.end_s = e;
        }
        const txt = (x: unknown) => String(x ?? "").replace(/\s+/g, " ").trim();
        if ("title_ar" in f) { const v = txt(f.title_ar); need(v && v.length <= 40, "العنوان فاضي أو طويل"); up.title_ar = v; }
        if ("correct" in f) { const v = txt(f.correct); need(v && v.length <= 70, "الإجابة الصحيحة فاضية أو طويلة"); up.correct = v; }
        if ("wrong" in f) {
          need(Array.isArray(f.wrong) && f.wrong.length === 2, "لازم خيارين خطأ");
          const w = f.wrong.map(txt);
          need(w.every((x: string) => x && x.length <= 70), "خيار فاضي أو طويل");
          up.wrong = w;
        }
      }
      need(Object.keys(up).length, "ما فيه تعديل");
      const { error } = await sb.from(t).update(up).eq("id", id);
      if (error) throw new Error(error.message);
      return { ok: true };
    }

    case "set_status": {
      const t = TABLE(a.kind);
      need(t && STATUSES.includes(a.status), "طلب غير صحيح");
      const ids = (Array.isArray(a.ids) ? a.ids : []).map((x: unknown) => intIn(x, 1, Number.MAX_SAFE_INTEGER)).filter(Boolean);
      need(ids.length && ids.length <= 200, "اختر أسئلة");
      const { error } = await sb.from(t).update({ status: a.status, disabled_reason: a.status === "disabled" ? "admin" : null }).in("id", ids);
      if (error) throw new Error(error.message);
      return { ok: true, n: ids.length };
    }

    case "delete": {
      const t = TABLE(a.kind);
      need(t, "نوع غير معروف");
      const ids = (Array.isArray(a.ids) ? a.ids : []).map((x: unknown) => intIn(x, 1, Number.MAX_SAFE_INTEGER)).filter(Boolean);
      need(ids.length && ids.length <= 200, "اختر أسئلة");
      const { data } = await sb.from(t).select(a.kind === "mr" ? "id,game_id" : "id,video_id").in("id", ids);
      await sb.from(t).delete().in("id", ids);
      await sb.from("reports").delete().eq("kind", a.kind).in("question_id", ids);
      // ما ترجع تنجلب مرة ثانية
      if (a.kind === "mr") {
        const g = [...new Set((data || []).map((r: any) => r.game_id))];
        if (g.length) await sb.from("mr_games").update({ state: "skip", last_error: "admin_deleted" }).in("id", g);
      } else {
        const v = [...new Set((data || []).map((r: any) => r.video_id))];
        if (v.length) await sb.from("clip_videos").update({ state: "rejected", reason: "admin_deleted" }).in("video_id", v);
      }
      return { ok: true, n: ids.length };
    }

    case "reports": {
      const { data: reps } = await sb.from("reports").select("kind,question_id,reason,created_at").order("created_at", { ascending: false }).limit(1000);
      const groups = new Map<string, any>();
      for (const r of (reps || []) as any[]) {
        const k = `${r.kind}:${r.question_id}`;
        const g = groups.get(k) || { kind: r.kind, id: r.question_id, reasons: {}, total: 0, last: r.created_at };
        g.reasons[r.reason] = (g.reasons[r.reason] || 0) + 1;
        g.total++;
        groups.set(k, g);
      }
      const list = [...groups.values()].slice(0, 100);
      for (const kind of ["mr", "clip"]) {
        const ids = list.filter((g) => g.kind === kind).map((g) => g.id);
        if (!ids.length) continue;
        const { data } = await sb.from(TABLE(kind)).select(kind === "mr" ? "id,video_id,start_s,end_s,options,status" : "id,video_id,start_s,pause_s,end_s,title_ar,correct,wrong,status").in("id", ids);
        for (const q of (data || []) as any[]) { const g = groups.get(`${kind}:${q.id}`); if (g) g.q = q; }
      }
      return { list };
    }

    case "report_resolve": {
      const t = TABLE(a.kind);
      need(t && (a.do === "dismiss" || a.do === "disable"), "طلب غير صحيح");
      const id = intIn(a.id, 1, Number.MAX_SAFE_INTEGER);
      need(id, "رقم غير صحيح");
      await sb.from("reports").delete().eq("kind", a.kind).eq("question_id", id);
      const up = a.do === "dismiss" ? { reports: 0, status: "active", disabled_reason: null } : { status: "disabled", disabled_reason: "admin:reports" };
      await sb.from(t).update(up).eq("id", id);
      return { ok: true };
    }

    case "logs": {
      const page = intIn(a.page ?? 0, 0, 1000) ?? 0, per = 50;
      let q = sb.from("job_log").select("at,job,level,msg,data", { count: "exact" });
      if (JOBS.includes(a.job)) q = q.eq("job", a.job);
      if (["info", "warn", "error"].includes(a.level)) q = q.eq("level", a.level);
      const { data, count: c } = await q.order("at", { ascending: false }).range(page * per, page * per + per - 1);
      return { rows: data || [], total: c || 0, per };
    }
  }
  throw new Bad("طلب غير معروف");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  const sb = db();
  await loadKeys(sb); // يسجل رابط المشروع للجدولة أول مرة
  let a: any = {};
  try { a = await req.json(); } catch { /* فاضي */ }
  if (a.action === "ping") return json({ ok: true, admin: !!key("ADMIN_PASSWORD") });

  // ---- التحقق من كلمة السر + قفل بعد 10 محاولات خاطئة لمدة 15 دقيقة
  const pass = key("ADMIN_PASSWORD");
  if (!pass) return json({ error: "كلمة سر الأدمن ما انضبطت (ADMIN_PASSWORD)" }, 500);
  const ip = (req.headers.get("x-forwarded-for") || req.headers.get("cf-connecting-ip") || "?").split(",")[0].trim();
  const ih = await sha("tfh:" + ip);
  const { data: att } = await sb.from("admin_attempts").select("fails,window_start").eq("ip_hash", ih).limit(1);
  const rec = att?.[0] as any;
  const fresh = rec && Date.now() - new Date(rec.window_start).getTime() < 15 * 60_000;
  if (fresh && rec.fails >= 10) return json({ error: "محاولات كثيرة، جرّب بعد ربع ساعة" }, 429);
  if (!safeEqual(req.headers.get("x-admin-key") || "", pass)) {
    await sb.from("admin_attempts").upsert({ ip_hash: ih, fails: fresh ? rec.fails + 1 : 1, window_start: fresh ? rec.window_start : new Date().toISOString() });
    return json({ error: "كلمة السر غلط" }, 401);
  }
  if (rec) await sb.from("admin_attempts").delete().eq("ip_hash", ih);

  try {
    return json(await handle(sb, a));
  } catch (e) {
    if (e instanceof Bad) return json({ error: e.message }, 400);
    console.error(e);
    return json({ error: "صار خطأ في الخادم: " + String((e as Error).message).slice(0, 120) }, 500);
  }
});
