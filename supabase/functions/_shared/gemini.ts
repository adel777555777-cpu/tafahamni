// Gemini: فهم الفيديو من رابط يوتيوب العام مباشرة (بدون تحميل الفيديو)
// https://ai.google.dev/gemini-api/docs/video-understanding
import { key } from "./keys.ts";
import { fetchT, sleep } from "./util.ts";

export class GeminiQuotaError extends Error {}
export class GeminiBlocked extends Error {}

export interface VideoPart {
  url: string;
  start?: number; // ثواني من بداية الفيديو الأصلي
  end?: number;
  fps?: number;
  label?: string; // نص يسبق المقطع (مثلاً "PART A")
}

const model = () => key("GEMINI_MODEL") || "gemini-flash-latest";
export const hasGemini = () => !!key("GEMINI_API_KEY");

/** يرسل مقطع/مقاطع + تعليمات، ويرجع JSON مطابق للـ schema */
export async function askVideo<T>(parts: VideoPart[], prompt: string, schema: unknown, timeoutMs = 120000): Promise<T> {
  const gkey = key("GEMINI_API_KEY");
  if (!gkey) throw new Error("GEMINI_API_KEY missing");
  const content: unknown[] = [];
  for (const p of parts) {
    if (p.label) content.push({ text: p.label });
    const vm: Record<string, unknown> = {};
    if (p.start != null) vm.start_offset = `${Math.max(0, p.start).toFixed(1)}s`;
    if (p.end != null) vm.end_offset = `${Math.max(0, p.end).toFixed(1)}s`;
    if (p.fps) vm.fps = p.fps;
    content.push({ file_data: { file_uri: p.url }, ...(Object.keys(vm).length ? { video_metadata: vm } : {}) });
  }
  content.push({ text: prompt });

  let lowRes = true;
  for (let attempt = 0; attempt < 3; attempt++) {
    const body = {
      contents: [{ role: "user", parts: content }],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: "application/json",
        responseSchema: schema,
        ...(lowRes ? { mediaResolution: "MEDIA_RESOLUTION_LOW" } : {}),
      },
    };
    const r = await fetchT(
      `https://generativelanguage.googleapis.com/v1beta/models/${model()}:generateContent`,
      { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": gkey }, body: JSON.stringify(body) },
      timeoutMs,
    );
    const text = await r.text();
    if (r.status === 429) throw new GeminiQuotaError("gemini rate/quota limit");
    if (r.status === 400 && lowRes && /mediaResolution|media_resolution/i.test(text)) { lowRes = false; continue; }
    if (r.status >= 500) { await sleep(3000 * (attempt + 1)); continue; }
    if (!r.ok) throw new Error(`gemini ${r.status}: ${text.slice(0, 300)}`);
    const j = JSON.parse(text);
    if (j.promptFeedback?.blockReason) throw new GeminiBlocked("blocked: " + j.promptFeedback.blockReason);
    const c = j.candidates?.[0];
    if (!c || c.finishReason === "SAFETY" || c.finishReason === "PROHIBITED_CONTENT") throw new GeminiBlocked("blocked: " + (c?.finishReason || "no candidate"));
    const out = (c.content?.parts || []).map((p: any) => p.text || "").join("");
    try {
      return JSON.parse(out) as T;
    } catch {
      const m = out.match(/\{[\s\S]*\}/);
      if (m) return JSON.parse(m[0]) as T;
      throw new Error("gemini: bad json");
    }
  }
  throw new Error("gemini: failed after retries");
}

/** اختصارات لبناء schema */
export const S = {
  str: (description?: string) => ({ type: "STRING", ...(description ? { description } : {}) }),
  num: (description?: string) => ({ type: "NUMBER", ...(description ? { description } : {}) }),
  int: (description?: string) => ({ type: "INTEGER", ...(description ? { description } : {}) }),
  bool: (description?: string) => ({ type: "BOOLEAN", ...(description ? { description } : {}) }),
  arr: (items: unknown, description?: string) => ({ type: "ARRAY", items, ...(description ? { description } : {}) }),
  obj: (properties: Record<string, unknown>, required?: string[]) => ({
    type: "OBJECT", properties, required: required ?? Object.keys(properties),
  }),
};
