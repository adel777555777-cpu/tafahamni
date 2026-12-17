// مفاتيح الخدمات: من أسرار الدالة (env) أولاً، وإذا ما فيه من جدول app_secrets
// (اللي تعبّيه من لوحة التحكم). تنقرا مرة وحدة بكل تشغيل.
export const KEY_NAMES = [
  "YOUTUBE_API_KEY", "GEMINI_API_KEY", "GEMINI_MODEL", "TWITCH_CLIENT_ID", "TWITCH_CLIENT_SECRET", "RAWG_API_KEY",
] as const;
export type KeyName = typeof KEY_NAMES[number];

const fromDb: Record<string, string> = {};

export function setDbKeys(rows: { key: string; value: string }[]) {
  for (const k of Object.keys(fromDb)) delete fromDb[k];
  for (const r of rows) if (r.value) fromDb[r.key] = r.value;
}

export function key(name: KeyName | "CRON_SECRET" | "ADMIN_PASSWORD"): string {
  const env = Deno.env.get(name);
  if (env) return env;
  return fromDb[name] || (name === "CRON_SECRET" ? fromDb["cron_secret"] || "" : "");
}
