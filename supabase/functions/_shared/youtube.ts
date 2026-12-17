// YouTube Data API v3 — البحث (100 وحدة) وتفاصيل الفيديو (وحدة لكل 50 فيديو)
// https://developers.google.com/youtube/v3
import { key } from "./keys.ts";
import { fetchT, isoDuration } from "./util.ts";

const BASE = "https://www.googleapis.com/youtube/v3";
const apiKey = () => {
  const k = key("YOUTUBE_API_KEY");
  if (!k) throw new Error("YOUTUBE_API_KEY missing");
  return k;
};

export class QuotaError extends Error {}

async function get(path: string, params: Record<string, string | number | undefined>) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") q.set(k, String(v));
  q.set("key", apiKey());
  const r = await fetchT(`${BASE}/${path}?${q}`, {}, 20000);
  const text = await r.text();
  if (r.status === 403 && /quota/i.test(text)) throw new QuotaError("youtube quota exceeded");
  if (!r.ok) throw new Error(`youtube ${path} ${r.status}: ${text.slice(0, 300)}`);
  return JSON.parse(text);
}

export interface SearchOpts {
  q: string;
  maxResults?: number;
  videoDuration?: "any" | "short" | "medium" | "long";
  order?: "relevance" | "viewCount" | "date" | "rating";
  safeSearch?: "none" | "moderate" | "strict";
  regionCode?: string;
  publishedAfter?: string;
  publishedBefore?: string;
}

export const SEARCH_COST = 100;

export async function search(o: SearchOpts): Promise<{ id: string; title: string }[]> {
  const j = await get("search", {
    part: "snippet", type: "video", videoEmbeddable: "true", videoSyndicated: "true",
    q: o.q, maxResults: o.maxResults ?? 15, videoDuration: o.videoDuration, order: o.order,
    safeSearch: o.safeSearch ?? "moderate", regionCode: o.regionCode,
    publishedAfter: o.publishedAfter, publishedBefore: o.publishedBefore,
  });
  return (j.items || [])
    .filter((it: any) => it.id?.videoId)
    .map((it: any) => ({ id: it.id.videoId, title: decode(it.snippet?.title || "") }));
}

export interface VideoInfo {
  id: string;
  title: string;
  durationS: number;
  playable: boolean;     // عام، معالج، قابل للتضمين، مو مقيد بالعمر، يشتغل في الدولة، مو بث مباشر
  why: string;
  madeForKids: boolean;
}

/** تفاصيل حتى 50 فيديو بطلب واحد (وحدة واحدة من الحصة) */
export async function videos(idsIn: string[], region: string): Promise<Map<string, VideoInfo>> {
  const out = new Map<string, VideoInfo>();
  for (let i = 0; i < idsIn.length; i += 50) {
    const chunk = idsIn.slice(i, i + 50);
    const j = await get("videos", { part: "snippet,contentDetails,status", id: chunk.join(","), maxResults: 50 });
    for (const v of j.items || []) {
      const st = v.status || {}, cd = v.contentDetails || {}, sn = v.snippet || {};
      const rr = cd.regionRestriction || {};
      let why = "";
      if (st.privacyStatus !== "public") why = "not_public";
      else if (st.uploadStatus && st.uploadStatus !== "processed") why = "not_processed";
      else if (st.embeddable === false) why = "not_embeddable";
      else if (cd.contentRating?.ytRating === "ytAgeRestricted") why = "age_restricted";
      else if (sn.liveBroadcastContent && sn.liveBroadcastContent !== "none") why = "live";
      else if (region && Array.isArray(rr.blocked) && rr.blocked.includes(region)) why = "region_blocked";
      else if (region && Array.isArray(rr.allowed) && !rr.allowed.includes(region)) why = "region_blocked";
      out.set(v.id, {
        id: v.id, title: decode(sn.title || ""), durationS: isoDuration(cd.duration),
        playable: !why, why, madeForKids: !!st.madeForKids,
      });
    }
    for (const id of chunk) if (!out.has(id)) out.set(id, { id, title: "", durationS: 0, playable: false, why: "not_found", madeForKids: false });
  }
  return out;
}

export const watchUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`;

function decode(s: string) {
  return s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">");
}
