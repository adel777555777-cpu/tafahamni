// الاتصال بقاعدة البيانات + الإعدادات + السجل + حدود الاستهلاك
import { createClient, type SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { safeEqual } from "./util.ts";

export type DB = SupabaseClient;

export function db(): DB {
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || Deno.env.get("SB_SECRET_KEY");
  if (!url || !key) throw new Error("SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY missing");
  return createClient(url, key, { auth: { persistSession: false } });
}

export type Settings = Record<string, any>;

export async function loadSettings(sb: DB): Promise<Settings> {
  const { data, error } = await sb.from("settings").select("key,value");
  if (error) throw new Error("settings: " + error.message);
  const s: Settings = {};
  for (const r of data || []) s[r.key] = r.value;
  return s;
}

export async function setSetting(sb: DB, key: string, value: unknown) {
  const { error } = await sb.from("settings")
    .upsert({ key, value, updated_at: new Date().toISOString() });
  if (error) throw new Error("setSetting: " + error.message);
}

/** يسجل في job_log وفي سجل الدالة */
export class Log {
  constructor(private sb: DB, private job: string) {}
  private async put(level: "info" | "warn" | "error", msg: string, data?: unknown) {
    (level === "error" ? console.error : console.log)(`[${this.job}] ${level}: ${msg}`, data ?? "");
    try {
      await this.sb.from("job_log").insert({ job: this.job, level, msg: msg.slice(0, 500), data: data ?? null });
    } catch { /* السجل ما يوقف الشغل */ }
  }
  info(m: string, d?: unknown) { return this.put("info", m, d); }
  warn(m: string, d?: unknown) { return this.put("warn", m, d); }
  error(m: string, d?: unknown) { return this.put("error", m, d); }
}

/** يحجز وحدات من حصة اليوم؛ false = الحصة خلصت */
export async function quota(sb: DB, service: string, units: number, limit: number): Promise<boolean> {
  if (!(limit > 0)) return false;
  const { data, error } = await sb.rpc("use_quota", { p_service: service, p_units: units, p_limit: limit });
  if (error) throw new Error("use_quota: " + error.message);
  return data === true;
}

/** الدوال تشتغل من الجدولة فقط: تتحقق من كلمة سر الجدولة */
export function authorized(req: Request): boolean {
  const secret = Deno.env.get("CRON_SECRET") || "";
  const got = req.headers.get("x-cron-secret") ||
    (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  return safeEqual(got, secret);
}

declare const EdgeRuntime: { waitUntil(p: Promise<unknown>): void } | undefined;

/** يرد على الطلب فوراً ويكمل الشغل في الخلفية */
export function serveJob(name: string, run: (sb: DB, log: Log) => Promise<unknown>) {
  Deno.serve((req) => {
    if (!authorized(req)) return new Response("unauthorized", { status: 401 });
    const sb = db();
    const log = new Log(sb, name);
    const job = run(sb, log).catch((e) => log.error(String(e?.message || e)));
    if (typeof EdgeRuntime !== "undefined" && EdgeRuntime?.waitUntil) {
      EdgeRuntime.waitUntil(job);
      return new Response(JSON.stringify({ started: name }), {
        status: 202, headers: { "Content-Type": "application/json" },
      });
    }
    return job.then((r) => new Response(JSON.stringify(r ?? { done: name }), {
      headers: { "Content-Type": "application/json" },
    }));
  });
}

export const num = (v: unknown, d: number) => (typeof v === "number" && isFinite(v) ? v : d);
