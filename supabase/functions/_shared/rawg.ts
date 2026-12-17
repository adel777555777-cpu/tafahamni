// RAWG: مصدر احتياطي للصورة إذا غلاف IGDB ناقص أو تالف
// https://rawg.io/apidocs  — شروطهم تطلب ذكر RAWG مع رابط لهم (مضاف في الموقع)
import { key } from "./keys.ts";
import { fetchT, norm } from "./util.ts";

const RAWG_PLAT: Record<string, number> = { PS1: 27, PS2: 15, PS3: 16, PS4: 18 };

export async function rawgImage(name: string, platform: string): Promise<string | null> {
  const rk = key("RAWG_API_KEY");
  if (!rk) return null;
  const u = `https://api.rawg.io/api/games?key=${encodeURIComponent(rk)}` +
    `&search=${encodeURIComponent(name)}&platforms=${RAWG_PLAT[platform]}&search_precise=true&page_size=5`;
  try {
    const r = await fetchT(u, {}, 15000);
    if (!r.ok) return null;
    const j = await r.json();
    const want = norm(name);
    const hit = (j.results || []).find((g: any) => norm(g.name) === want) ||
      (j.results || []).find((g: any) => norm(g.name).startsWith(want));
    return hit?.background_image || null;
  } catch {
    return null;
  }
}
