// أدوات عامة مشتركة بين الدوال
export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** "Silent Hill 2: Director's Cut" → "silenthill2directorscut" */
export const norm = (s: string) =>
  (s || "").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "");

/** كلمات مهمة من اسم اللعبة (بدون كلمات ربط) */
const STOP = new Set(["the", "of", "a", "an", "and", "in", "on", "to", "for", "edition"]);
export const words = (s: string) =>
  (s || "").toLowerCase().normalize("NFKD").replace(/['’]/g, "").replace(/[^a-z0-9]+/g, " ")
    .split(" ").filter((w) => w && !STOP.has(w));

export function shuffle<T>(a: T[]): T[] {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
export const round2 = (x: number) => Math.round(x * 100) / 100;

/** PT1H2M3S → 3723 */
export function isoDuration(s: string | undefined): number {
  const m = (s || "").match(/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?)?$/);
  if (!m) return 0;
  return (+(m[1] || 0)) * 86400 + (+(m[2] || 0)) * 3600 + (+(m[3] || 0)) * 60 + (+(m[4] || 0));
}

export class HttpError extends Error {
  constructor(public status: number, public body: string, msg: string) {
    super(msg);
  }
}

/** fetch مع مهلة زمنية */
export async function fetchT(url: string, init: RequestInit = {}, timeoutMs = 30000): Promise<Response> {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: ac.signal });
  } finally {
    clearTimeout(t);
  }
}

/** يتأكد إن رابط الصورة يرجع صورة فعلاً (لاستبعاد الأغلفة التالفة) */
export async function imageOk(url: string | null | undefined): Promise<boolean> {
  if (!url || !/^https:\/\//.test(url)) return false;
  try {
    let r = await fetchT(url, { method: "HEAD" }, 8000);
    if (r.status === 405 || r.status === 403) r = await fetchT(url, { method: "GET" }, 8000);
    const ct = r.headers.get("content-type") || "";
    const len = +(r.headers.get("content-length") || "0");
    if (r.body) { try { await r.body.cancel(); } catch { /* ignore */ } }
    return r.ok && ct.startsWith("image/") && (len === 0 || len > 2000);
  } catch {
    return false;
  }
}

/** مقارنة ثابتة الوقت لكلمة السر */
export function safeEqual(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  let x = 0;
  for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return x === 0;
}

/** عدّاد وقت: الدالة توقف قبل ما توصل حد التشغيل في Supabase */
export const deadline = (ms: number) => {
  const end = Date.now() + ms;
  return () => end - Date.now();
};
