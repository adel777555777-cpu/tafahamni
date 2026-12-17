// =====================================================================
// فحص دوري: يستبعد الفيديوهات المحذوفة/الخاصة/غير القابلة للتضمين/المقيدة،
// والأغلفة التالفة. البلاغات «المقطع ما يشتغل» تنفحص أول.
// كل سؤال يتحدث خلال أقل من 30 يوم (شروط YouTube API).
// والجلب التلقائي يعوّض الأسئلة المستبعدة من نفسه.
// =====================================================================
import { key } from "../_shared/keys.ts";
import { type DB, Log, loadSettings, num, quota, serveJob } from "../_shared/db.ts";
import { QuotaError, videos } from "../_shared/youtube.ts";
import { imageOk } from "../_shared/util.ts";

async function checkTable(sb: DB, log: Log, st: Record<string, any>, table: "mr_questions" | "clip_questions", limit: number) {
  const region = typeof st.region === "string" ? st.region : "SA";
  const { data } = await sb.from(table).select(table === "mr_questions" ? "id,video_id,options" : "id,video_id")
    .neq("status", "disabled").order("last_checked_at", { ascending: true, nullsFirst: true }).limit(limit);
  const rows = (data || []) as any[];
  if (!rows.length) return { checked: 0, disabled: 0 };
  const vids = [...new Set(rows.map((r) => r.video_id))];
  const units = Math.ceil(vids.length / 50);
  if (!(await quota(sb, "youtube", units, num(st.yt_units_daily, 8000) + 300))) return { checked: 0, disabled: 0 };
  const info = await videos(vids, region);
  let disabled = 0;
  const now = new Date().toISOString();
  const okIds: number[] = [];
  for (const r of rows) {
    const v = info.get(r.video_id);
    let reason = v && !v.playable ? "video:" + v.why : "";
    if (!reason && table === "mr_questions") {
      // نفحص الأغلفة الثلاثة
      const oks = await Promise.all((r.options || []).map((o: any) => imageOk(o.img)));
      if (oks.some((x) => !x)) reason = "cover_broken";
    }
    if (reason) {
      disabled++;
      await sb.from(table).update({ status: "disabled", disabled_reason: reason, last_checked_at: now }).eq("id", r.id);
    } else okIds.push(r.id);
  }
  if (okIds.length) await sb.from(table).update({ last_checked_at: now }).in("id", okIds);
  if (disabled) await log.info(`${table}: استبعاد ${disabled} من ${rows.length}`);
  return { checked: rows.length, disabled };
}

/** ميمها: نحذف صور اللاعبين اللي صار لها أكثر من يومين */
async function cleanMemes(sb: DB, log: Log) {
  try {
    const bucket = (sb as any).storage?.from("memes");
    if (!bucket) return;
    const { data: dirs } = await bucket.list("", { limit: 100 });
    const cut = new Date(Date.now() - 2 * 86400_000).toISOString().slice(0, 10);
    let removed = 0;
    for (const d of (dirs || []) as any[]) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d.name) || d.name >= cut) continue;
      for (let i = 0; i < 20; i++) {
        const { data: files } = await bucket.list(d.name, { limit: 1000 });
        if (!files?.length) break;
        await bucket.remove(files.map((f: any) => `${d.name}/${f.name}`));
        removed += files.length;
      }
    }
    if (removed) await log.info(`ميمها: انحذفت ${removed} صورة قديمة`);
  } catch (e) {
    await log.warn("تنظيف صور ميمها: " + String((e as Error).message).slice(0, 120));
  }
}

serveJob("check-links", async (sb, log) => {
  await cleanMemes(sb, log);
  const st = await loadSettings(sb);
  if (!key("YOUTUBE_API_KEY")) return { skipped: "keys" };
  try {
    const a = await checkTable(sb, log, st, "mr_questions", 80);
    const b = await checkTable(sb, log, st, "clip_questions", 300);
    // لعبة انحذف سؤالها: ترجع للطابور عشان تنجلب بمقطع ثاني
    const { data: dead } = await sb.from("mr_questions").select("game_id").eq("status", "disabled").like("disabled_reason", "video:%").limit(200);
    const gids = [...new Set((dead || []).map((r: any) => r.game_id))];
    if (gids.length) {
      const { data: alive } = await sb.from("mr_questions").select("game_id").in("game_id", gids).eq("status", "active");
      const keep = new Set((alive || []).map((r: any) => r.game_id));
      const retry = gids.filter((g) => !keep.has(g));
      if (retry.length) {
        await sb.from("mr_questions").delete().in("game_id", retry).eq("status", "disabled").like("disabled_reason", "video:%");
        await sb.from("mr_games").update({ state: "new", attempts: 0 }).in("id", retry).eq("state", "done");
      }
    }
    return { mr: a, clips: b };
  } catch (e) {
    if (e instanceof QuotaError) return { quota: true };
    throw e;
  }
});
