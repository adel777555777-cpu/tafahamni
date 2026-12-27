/* =====================================================================
   تفهمني — محرك المنصة (Engine)
   - جهاز الهوست هو «الخادم»: يملك حالة الغرفة والمسابقة واللعبة الحالية،
     يتحقق من كل إجراء، ويحسب النقاط، ويحفظ الجلسة في جهازه.
   - كل جهاز ياخذ منظوره الخاص فقط، مشفّر بمفتاح خاص فيه (ECDH + AES-GCM).
   - الألعاب تتسجّل بـ NET.reg({id,title,how,init,view,act,ctl,render,...})
     وتشتغل هنا بنفس عقدها السابق بدون أي تعديل.
   - الواجهة (platform/js/app.js) تسمع أحداث المحرك عبر TFM.on(...)
   ===================================================================== */
(function () {
  "use strict";
  const { setTimeout, setInterval, clearTimeout, clearInterval } = window.TFM_BG || window;
  /* ---- events for the UI ---- */
  const EVL = {};
  function emit(t, d) {
    (EVL[t] || []).forEach((f) => {
      try {
        f(d);
      } catch (e) {
        console.error(e);
      }
    });
  }
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const NOOP = new Proxy({}, { get: () => () => {} });
  const SFX = () => (window.TFH_SOUND && window.TFH_SOUND.sfx) || NOOP;
  const TC = ["#3b8bff", "#ff4d5e"];
  /* r84: الوضع الفردي. فرق = خانتين (0 أخضر،1 أزرق) مثل قبل بالضبط. فردي = كل لاعب خانة برقم ولون ثابت طول الجلسة */
  const PAL = { team: ["#3b8bff", "#ff4d5e"], ind: ["#3b8bff", "#22d36b", "#ff4d5e", "#f5c518", "#b45cff", "#35e4ea"] },
    INDN = ["الأزرق", "الأخضر", "الأحمر", "الأصفر", "البنفسجي", "السماوي"],
    IND_MAX = 6;
  const MODE = { md: "team", n: 2 };
  const SD = () => (MODE.md === "ind" ? Array.from({ length: MODE.n }, (_, i) => i) : [0, 1]);
  const ZZ = () => SD().map(() => 0);
  const isSeat = (s) => typeof s === "number" && s >= 0;
  /* الفردي: لون كل خانة = لون الشخصية اللي اختارها صاحبها */
  function skins(ros) {
    if (!window.TFM_PAL) return;
    const c = window.TFM_PAL.sync(ros);
    c.forEach((x, i) => (PAL.ind[i] = x));
  }
  function applyMode(md, nn, ros) {
    if (ros) skins(ros);
    md = md === "ind" ? "ind" : "team";
    const n2 = md === "ind" ? Math.max(2, Math.min(IND_MAX, nn | 0 || 2)) : 2;
    const ch = md !== MODE.md || n2 !== MODE.n;
    MODE.md = md;
    MODE.n = n2;
    const P = PAL[md];
    if (TC.length !== P.length || TC.some((c, i) => c !== P[i])) {
      TC.length = 0;
      P.forEach((c) => TC.push(c));
    }
    try {
      document.body.classList.toggle("md-ind", md === "ind");
      document.body.dataset.seats = String(n2);
    } catch (e) {}
    return ch;
  }
  const n = (x) => String(x);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const LS = {
    get(k, d) {
      try {
        const v = localStorage.getItem(k);
        return v == null ? d : JSON.parse(v);
      } catch (e) {
        return d;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem(k, JSON.stringify(v));
      } catch (e) {}
    },
    del(k) {
      try {
        localStorage.removeItem(k);
      } catch (e) {}
    },
  };
  const ALPH = "abcdefghijkmnpqrstuvwxyz23456789";
  const rid = (k = 10) => {
    const a = crypto.getRandomValues(new Uint8Array(k));
    let s = "";
    for (const x of a) s += ALPH[x % 32];
    return s;
  };
  const clip = (x, k) =>
    String(x == null ? "" : x)
      .replace(/[\u0000-\u001f​-‏‪-‮⁦-⁩]/g, "")
      .trim()
      .slice(0, k || 40);
  const normName = (s) => clip(s, 16).replace(/\s+/g, " ").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").toLowerCase();
  const TEAM0 = ["الفريق الأزرق", "الفريق الأحمر"];
  const teamName = (i) => {
    if (MODE.md === "ind") return seatName(i);
    try {
      if (H.sv) return clip((H.sv.teams || TEAM0)[i] || TEAM0[i] || "", 30);
      if (C.view && C.view.room && C.view.room.teams && C.view.room.teams[i]) return clip(C.view.room.teams[i], 30);
    } catch (e) {}
    return TEAM0[i] || "";
  };
  function seatName(i) {
    try {
      if (H.sv) {
        const p = Object.values(H.sv.players).find((p) => p.side === i);
        if (p) return clip(p.name, 30);
      } else if (C.view && C.view.room && C.view.room.teams && C.view.room.teams[i]) return clip(C.view.room.teams[i], 30);
    } catch (e) {}
    return "اللاعب " + (INDN[i] || String(i + 1));
  }
  const sideName = (s) => (s === "s" ? "المتفرجين" : teamName(s));
  const deep = (o) => JSON.parse(JSON.stringify(o));

  /* ------------------------------------------------------------------ crypto */
  const b64 = (u8) => {
    u8 = u8 instanceof Uint8Array ? u8 : new Uint8Array(u8);
    let s = "";
    for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
    return btoa(s);
  };
  const ub64 = (s) => {
    const b = atob(s),
      u = new Uint8Array(b.length);
    for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    return u;
  };
  const CS = !!(window.crypto && crypto.subtle && window.isSecureContext !== false);
  const EC = { name: "ECDH", namedCurve: "P-256" };
  async function kpLoad(lsKey) {
    if (!CS) return { kp: null, pub: "plain-" + rid(12) };
    const j = LS.get(lsKey, null);
    if (j && j.pub && j.priv && j.raw) {
      try {
        return {
          kp: {
            publicKey: await crypto.subtle.importKey("jwk", j.pub, EC, true, []),
            privateKey: await crypto.subtle.importKey("jwk", j.priv, EC, false, ["deriveKey"]),
          },
          pub: j.raw,
        };
      } catch (e) {}
    }
    const kp = await crypto.subtle.generateKey(EC, true, ["deriveKey"]);
    const raw = b64(await crypto.subtle.exportKey("raw", kp.publicKey));
    LS.set(lsKey, {
      pub: await crypto.subtle.exportKey("jwk", kp.publicKey),
      priv: await crypto.subtle.exportKey("jwk", kp.privateKey),
      raw,
    });
    return { kp, pub: raw };
  }
  async function derive(priv, pubB64) {
    if (!CS || !priv || /^plain-/.test(pubB64)) return { plain: true };
    const pub = await crypto.subtle.importKey("raw", ub64(pubB64), EC, false, []);
    return crypto.subtle.deriveKey({ name: "ECDH", public: pub }, priv, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  }
  const TE = new TextEncoder(),
    TD = new TextDecoder();
  async function seal(key, obj) {
    if (!key || key.plain) return { p: obj };
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, TE.encode(JSON.stringify(obj)));
    return { iv: b64(iv), ct: b64(ct) };
  }
  async function unseal(key, box) {
    if (!box) throw new Error("box");
    if (box.p !== undefined) {
      if (key && !key.plain) throw new Error("plain refused");
      return box.p;
    }
    const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: ub64(box.iv) }, key, ub64(box.ct));
    return JSON.parse(TD.decode(pt));
  }
  /* ------------------------------------------------------------- registry */
  const NET = (window.NET = {
    games: {},
    CS,
    teamName,
    sideName,
    clip,
    esc,
    n,
    sleep,
    TC,
    deep,
    rid,
    MODE,
    SD,
    ZZ,
    isSeat,
    PAL,
    INDN,
    IND_MAX,
    applyMode,
  });
  /* عدد الخانات عند الهوست: أثناء المسابقة ثابت، وبرّاها = أعلى خانة مشغولة */
  function hostSeatN() {
    const sv = H.sv;
    if (!sv || sv.mode !== "ind") return 2;
    if (sv.gn) return sv.gn;
    if (sv.cp && sv.cp.on && sv.cp.n) return sv.cp.n;
    let m = 1;
    for (const k in sv.players) {
      const p = sv.players[k];
      if (isSeat(p.side)) m = Math.max(m, p.side);
    }
    return Math.min(IND_MAX, m + 1);
  }
  function hostMode() {
    const sv = H.sv;
    if (!sv) return false;
    return applyMode(sv.mode || "team", hostSeatN(), Object.values(sv.players).map((p) => ({ pid: p.pid, sd: p.side, av: p.av || "" })));
  }
  NET.seatN = () => (hostMode(), MODE.n);
  /* تبديل الوضع (بين الألعاب فقط): فردي = أول 4 لاعبين بالترتيب ياخذون الخانات، الباقي متفرجين. فرق = الخانة الزوجية للأخضر والفردية للأزرق */
  NET.setMode = (md) => {
    const sv = H.sv;
    md = md === "ind" ? "ind" : "team";
    if (!sv) return "";
    if ((sv.mode || "team") === md) return "";
    if (sv.game || (sv.cp && sv.cp.st === "intro")) return "ما تقدر تغيّر نوع اللعب وفيه لعبة شغالة";
    if (sv.cp && sv.cp.on) return "نوع اللعب مقفول بعد بداية المسابقة";
    const ps = Object.values(sv.players).sort((a, b) => a.ord - b.ord);
    if (md === "ind") {
      let k = 0;
      ps.forEach((p) => {
        if (isSeat(p.side) && !p.manual && k < IND_MAX) p.side = k++;
        else if (isSeat(p.side)) p.side = "s";
      });
    } else
      ps.forEach((p) => {
        if (isSeat(p.side)) p.side = p.side % 2;
      });
    sv.mode = md;
    LS.set("tfm-mode", md);
    sv.gn = 0;
    sv.score = [0, 0];
    hostMode();
    log(md === "ind" ? "الهوست حوّل اللعب إلى الوضع الفردي" : "الهوست حوّل اللعب إلى نظام الفرق", "sys");
    mark(true);
    emit("roster");
    return "";
  };
  NET.getMode = () => (H.sv ? H.sv.mode || "team" : MODE.md);
  /* أول خانة فاضية (الوضع الفردي) */
  function freeSeat() {
    const sv = H.sv,
      used = new Set(Object.values(sv.players).map((p) => p.side));
    const lim = sv.cfg && sv.cfg.md === "ind" ? Math.min(IND_MAX, sv.cfg.n || IND_MAX) : IND_MAX;
    for (let i = 0; i < lim; i++) if (!used.has(i)) return i;
    return "s";
  }
  NET.freeSeat = () => (H.sv ? freeSeat() : "s");
  /* نظام الفرق: كل فريق له حد أعلى (من إعدادات الغرفة)، واللاعب الجديد يروح للفريق الأقل */
  function teamCap(t) {
    const c = H.sv && H.sv.cfg;
    return c && c.cap ? Math.max(1, Math.min(3, c.cap[t] | 0 || 3)) : 3;
  }
  function teamCount(t, except) {
    return Object.values(H.sv.players).filter((p) => p.side === t && p.pid !== except).length;
  }
  function autoTeam(want, except) {
    if ((want === 0 || want === 1) && teamCount(want, except) < teamCap(want)) return want;
    const c = [0, 1].map((t) => teamCount(t, except));
    const ok = [0, 1].filter((t) => c[t] < teamCap(t));
    if (!ok.length) return "s";
    ok.sort((a, b) => c[a] / teamCap(a) - c[b] / teamCap(b) || c[a] - c[b]);
    return ok[0];
  }
  NET.autoTeam = autoTeam;
  NET.teamCap = teamCap;
  NET.reg = (m) => {
    NET.games[m.id] = m;
  };  /* ============================================================ HOST (server) */
  const H = {
    sv: null,
    code: "",
    hk: null,
    keys: new Map(),
    last: new Map(),
    g: null,
    dirty: false,
    full: false,
    toasts: {},
    disp: LS.get("tfm-disp", false),
    pt: 0,
    ui: { tab: "ctl" },
  };
  const now = () => Date.now();
  const ONLINE_MS = 25000; /* r118: مهلة أطول قبل «غير متصل» (الجوال يوقف الصفحة لما تطلع منها لحظة) */
  function svNew(code) {
    return {
      v: 4,
      code,
      hs: rid(8),
      s: 0,
      players: {},
      ord: 0,
      cids: {},
      banned: {},
      score: [0, 0],
      log: [],
      keys: {},
      hist: [],
      game: null,
      paused: false,
    };
  }
  /* الحفظ على الجهاز ثقيل: مرة كل 0.7 ثانية بالكثير، وعند إغلاق الصفحة */
  let svT = 0,
    svQ = 0;
  function svSave(force) {
    if (!H.sv) return;
    const t = Date.now();
    if (!force && t - svT < 700) {
      if (!svQ) svQ = setTimeout(() => ((svQ = 0), svSave(true)), 720 - (t - svT));
      return;
    }
    svT = t;
    H.sv.at = now();
    try {
      localStorage.setItem("tfm-sv-" + H.code, JSON.stringify(H.sv));
    } catch (e) {}
  }
  function pOnline(pid) {
    const sv = H.sv;
    if (!sv) return false;
    for (const c in sv.cids) {
      const x = sv.cids[c];
      if (x.pid === pid && now() - (x.seen || 0) < ONLINE_MS) return true;
    }
    return false;
  }
  function playersOf(side) {
    const sv = H.sv;
    return Object.values(sv.players)
      .filter((p) => p.side === side)
      .sort((a, b) => a.ord - b.ord)
      .map((p) => ({ pid: p.pid, name: p.name, on: pOnline(p.pid), manual: !!p.manual, av: p.av || "" }));
  }
  function log(txt, kind) {
    const sv = H.sv;
    if (!sv) return;
    sv.log.push({ t: now(), x: clip(txt, 140), k: kind || "" });
    if (sv.log.length > 160) sv.log.splice(0, sv.log.length - 160);
  }
  /* p125: كم جهاز (غير جهاز الهوست) متصل عن طريق خادم عام بدل الخط المباشر */
  function relayN() {
    try {
      if (!H.g || !H.sv || ONCL) return 0;
      const t = now();
      let k = 0;
      for (const cid in H.sv.cids) if (!(T.self && cid === C.cid) && t - (H.sv.cids[cid].seen || 0) <= ONLINE_MS && !directTo(cid)) k++;
      return k;
    } catch (e) {
      return 0;
    }
  }
  function mark(full) {
    H.dirty = true;
    if (full) H.full = true;
    if (!H.pt) {
      /* على الخادم العام: تحديث الشاشات كل 150ms بالكثير (كان يطلع مع كل تغيير، ومع 5 لاعبين الخادم يقطع الاتصال) */
      const r = relayN(),
        gap = r ? 120 + 15 * Math.min(r, 8) : 40,
        w = Math.max(40, gap - (Date.now() - (H.ft || 0)));
      H.pt = setTimeout(() => {
        H.pt = 0;
        flushHost();
      }, w);
    }
  }
  /* ============ صور اللاعبين (رفع من الجهاز بدون أي خدمة خارجية) ============
   اللاعب يقسم الصورة لقطع صغيرة ويرسلها للهوست، والهوست يتأكد من نوعها وحجمها،
   وبعدين يوزعها على الأجهزة وقت ما تنعرض (مو قبل، عشان ما تنكشف بدري). */
  const BL = { m: new Map(), parts: new Map(), sent: new Map(), url: new Map() };
  const BL_MAGIC = {
    "image/gif": [0x47, 0x49, 0x46, 0x38],
    "image/png": [0x89, 0x50, 0x4e, 0x47],
    "image/jpeg": [0xff, 0xd8, 0xff],
    "image/webp": [0x52, 0x49, 0x46, 0x46],
    /* r145: مقاطع ميمها المقصوصة من جوال اللاعب */
    "video/webm": [0x1a, 0x45, 0xdf, 0xa3],
    "video/mp4": [],
  };
  /* حدود الصور: تكفي لـGIF متحرك لحد ~1.3 ميجا (بدل ما يتحول صورة ثابتة) */
  const BL_MAXN = 520,
    BL_CH = 3600,
    BL_PIECE = 4800;
  function blobOk(t, b64) {
    try {
      const s = atob(b64.slice(0, 24));
      const by = [...s].map((c) => c.charCodeAt(0));
      const mg = BL_MAGIC[t];
      if (!mg || !mg.every((x, i) => by[i] === x)) return false;
      if (t === "image/webp" && s.slice(8, 12) !== "WEBP") return false;
      if (t === "video/mp4" && s.slice(4, 8) !== "ftyp") return false;
      return true;
    } catch (e) {
      return false;
    }
  }
  function blobIn(cid, pid, d) {
    if (!d || typeof d !== "object") return;
    const h = String(d.h || ""),
      n = d.n | 0,
      i = d.i | 0,
      ty = String(d.t || ""),
      x = String(d.d || "");
    const ack = (o) => {
      try {
        H.g && H.g.emit("nq", Object.assign({ c: cid, h }, o)).catch(() => {});
      } catch (e) {}
    };
    if (!/^[a-f0-9]{16,40}$/.test(h)) return;
    if (BL.m.has(h)) {
      ack({ ok: 1 });
      return;
    }
    if (!(n >= 1 && n <= BL_MAXN && i >= 0 && i < n) || !BL_MAGIC[ty] || x.length > BL_CH || !/^[A-Za-z0-9+/=]*$/.test(x)) return;
    let P = BL.parts.get(h);
    if (!P) {
      if (BL.parts.size > 30) {
        const old = [...BL.parts.entries()].sort((a, b) => a[1].at - b[1].at)[0];
        BL.parts.delete(old[0]);
      }
      P = { a: new Array(n), c: 0, n, t: ty, pid, at: now() };
      BL.parts.set(h, P);
    }
    if (P.n !== n || P.pid !== pid || P.t !== ty) return;
    P.at = now();
    if (P.a[i] == null) {
      P.a[i] = x;
      P.c++;
    }
    if (P.c === n) {
      BL.parts.delete(h);
      const b64 = P.a.join("");
      if (!blobOk(ty, b64)) {
        ack({ bad: 1 });
        return;
      }
      /* كل لاعب له حد معقول من الصور */ const mine = [...BL.m.entries()].filter(([k, v]) => v.pid === pid);
      if (mine.length >= 6) BL.m.delete(mine[0][0]);
      BL.m.set(h, { t: ty, b64, pid, at: now() });
      ack({ ok: 1 });
      return;
    }
    if (P.c % 6 === 0 || i === n - 1) {
      const miss = [];
      for (let k = 0; k < n && miss.length < 60; k++) if (P.a[k] == null) miss.push(k);
      ack({ got: P.c, n, miss });
    }
  }
  function blobOut(h) {
    const B = BL.m.get(h);
    if (!B || !H.g) return;
    const t0 = BL.sent.get(h) || 0;
    if (now() - t0 < 3500) return;
    BL.sent.set(h, now());
    const s = B.b64,
      N2 = Math.ceil(s.length / BL_PIECE);
    (async () => {
      for (let k = 0; k < N2; k++) {
        H.g.emit("nb", { h, t: B.t, k, n: N2, d: s.slice(k * BL_PIECE, (k + 1) * BL_PIECE) }).catch(() => {});
        if (k % 8 === 7) await sleep(160);
      }
    })();
  }
  function hostBlobURL(h) {
    if (BL.url.has(h)) return BL.url.get(h);
    const B = BL.m.get(h);
    if (!B) return "";
    try {
      const bin = atob(B.b64),
        u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      const u = URL.createObjectURL(new Blob([u8], { type: B.t }));
      BL.url.set(h, u);
      return u;
    } catch (e) {
      return "";
    }
  }
  function blobClear() {
    BL.m.clear();
    BL.parts.clear();
    BL.sent.clear();
    BL.url.forEach((u) => {
      try {
        URL.revokeObjectURL(u);
      } catch (e) {}
    });
    BL.url.clear();
  }
  NET.blobHas = (h) => BL.m.has(String(h));
  /* حجم الصورة (بالحروف) عشان نقدّر وقت توزيعها قبل العرض */
  NET.blobLen = (h) => ((BL.m.get(String(h)) || {}).b64 || "").length;
  NET.blobPublish = (list) => {
    const g = H.sv && H.sv.game;
    (list || []).forEach((h) => {
      if (BL.m.has(h)) {
        if (g) {
          g._blobPub = g._blobPub || [];
          if (!g._blobPub.includes(h)) g._blobPub.push(h);
        }
        BL.sent.delete(h);
        blobOut(h);
      }
    });
  };
  /* ctx handed to game modules (server side) */
  /* r103: ساعة اللعبة: توقف مع الإيقاف المؤقت، والهوست يقدر يزيد وقت لأي لعبة (كل المؤقتات تتمدد مع بعض) */
  const gnow = () => {
    const sv = H.sv;
    if (!sv) return now();
    const t = now();
    return t - (sv.pz || 0) - (sv.paused && sv.pzAt ? t - sv.pzAt : 0);
  };
  const ctx = {
    now: gnow,
    team: (t) => {
      const L = H.sv && H.sv.lu,
        ps = playersOf(t);
      return L && L[t] ? ps.filter((p) => L[t].includes(p.pid)) : ps;
    },
    pname: (pid) => {
      const p = H.sv && H.sv.players[pid];
      return p ? p.name : "—";
    },
    pside: (pid) => {
      const p = H.sv && H.sv.players[pid];
      return p ? p.side : null;
    },
    online: (pid) => pOnline(pid),
    /* idempotent scoring: the same key is never counted twice */
    add(t, pts, why, key) {
      const sv = H.sv;
      if (key) {
        if (sv.keys[key]) return false;
        sv.keys[key] = 1;
      }
      pts = Math.round(+pts || 0);
      sv.score[t] += pts;
      log(`${pts >= 0 ? "+" : "−"}${n(Math.abs(pts))} ${teamName(t)}${why ? " · " + why : ""}`, "pts");
      try {
        hyAdd(t, pts, why || "");
      } catch (e) {
        console.error(e);
      }
      return true;
    },
    log,
    toast(pid, txt) {
      H.toasts[pid] = { id: rid(4), x: clip(txt, 120) };
    },
    save: () => mark(),
    /* تشغيل tick بعد وقت قصير (مثل الحكم بين ضربتين) */
    later: (ms) => void setTimeout(tickGame, Math.max(5, ms)),
  };
  addEventListener("pagehide", () => svSave(true));
  NET.ctx = ctx;
  function curMod() {
    const g = H.sv && H.sv.game;
    return g ? NET.games[g.id] : null;
  }
  function benched(p) {
    const L = H.sv && H.sv.lu;
    return !!(H.sv && H.sv.game && L && isSeat(p.side) && L[p.side] && !L[p.side].includes(p.pid));
  }
  function whoOf(pid) {
    const p = H.sv.players[pid];
    if (benched(p)) return { role: "spec", pid, side: p.side, name: p.name, bench: true };
    return { role: p.side === "s" ? "spec" : "player", pid, side: p.side, name: p.name };
  }
  /* اللاعبين الحقيقيين: بالفريق، متصلين الحين، ومو محجوزين بالاسم بس */
  function realOf(side) {
    return Object.values(H.sv.players)
      .filter((p) => p.side === side && !p.manual && pOnline(p.pid))
      .sort((a, b) => a.ord - b.ord);
  }
  const DRAW_MS = 11000;
  /* ===== فرق مؤقتة (غرفة فردية + لعبة زملاء): قبل اللعبة ينقسم اللاعبين فريقين بالقرعة، واللعبة تشتغل كأنها فرق،
     وبعدها كل لاعب يرجع مقعده ورصيده وياخذ نتيجة فريقه. sv.vt = {map: {pid: مقعده}, n: عدد المقاعد} */
  function vtOn() {
    const sv = H.sv;
    if (sv.vt || sv.mode !== "ind") return false;
    hostMode();
    const seated = Object.values(sv.players).filter((p) => isSeat(p.side)),
      on = cdShuffle(seated.filter((p) => !p.manual && pOnline(p.pid))),
      off = seated.filter((p) => !on.includes(p));
    if (on.length < 3) return false;
    const map = {};
    seated.forEach((p) => (map[p.pid] = p.side));
    sv.vt = { map, n: MODE.n };
    on.concat(off).forEach((p, i) => (p.side = i % 2));
    sv.mode = "team";
    hostMode();
    return true;
  }
  function vtOff() {
    const sv = H.sv,
      V = sv && sv.vt;
    if (!V) return false;
    sv.vt = null;
    sv.mode = "ind";
    const late = [];
    Object.values(sv.players).forEach((p) => {
      if (V.map[p.pid] != null) p.side = V.map[p.pid];
      else if (isSeat(p.side) || p.vl) (p.side = "s"), late.push(p);
      delete p.vl;
    });
    late.forEach((p) => (p.side = freeSeat()));
    sv.score = Array.from({ length: V.n }, () => 0);
    hostMode();
    return true;
  }
  /* نتيجة الفريقين ← نتيجة كل مقعد (قبل vtOff) */
  function vtSpread(two) {
    const sv = H.sv,
      out = Array.from({ length: sv.vt.n }, () => 0);
    for (const pid in sv.vt.map) {
      const p = sv.players[pid];
      if (p && isSeat(p.side)) out[sv.vt.map[pid]] = +(two || [])[p.side] || 0;
    }
    return out;
  }
  /* يحدد مين يلعب: مباشرة، أو قرعة، أو اللعبة مقفلة (من جدول js/compat.js) */
  function prepLineup(id) {
    const sv = H.sv,
      G = window.TFH_GPC;
    if (sv.mode === "ind") {
      hostMode();
      const S = SD(),
        lu = {};
      let on = 0;
      S.forEach((t) => {
        lu[t] = realOf(t)
          .slice(0, 1)
          .map((p) => p.pid);
        if (lu[t].length) on++;
      });
      const r = G && G.evalInd ? G.evalInd(id, on) : { st: on >= 2 ? "ok" : "lock", why: "تحتاج لاعبين اثنين على الأقل" };
      if (r.st === "lock") return r;
      return { st: "ok", lu, label: "", n: 1, vt: r.vt || 0 };
    }
    const A0 = realOf(0),
      B0 = realOf(1);
    const f = H.forceLu;
    if (
      f &&
      f.id === id &&
      [0, 1].every((t) => f.lu[t].length && f.lu[t].every((pid) => sv.players[pid] && sv.players[pid].side === t && pOnline(pid)))
    ) {
      return { st: f.st || "ok", lu: f.lu, label: f.label || "", keep: 1 };
    }
    const r = G
      ? G.evaluate(id, A0.length, B0.length)
      : { st: A0.length && B0.length ? "ok" : "lock", why: "تحتاج لاعب واحد على الأقل بكل فريق" };
    if (r.st === "lock") return r;
    const all = { 0: A0.map((p) => p.pid), 1: B0.map((p) => p.pid) };
    if (r.st === "ok") return { ...r, lu: all };
    const c = G.T[id] || {};
    const lu = {};
    const last = sv.plu || [];
    [0, 1].forEach((t) => {
      const L = t ? B0 : A0;
      const k = c.eq === false ? Math.min(L.length, r.n) : r.n;
      lu[t] = (k >= L.length ? L : G.pickFair(L, k, sv.part, last)).map((p) => p.pid);
    });
    return { ...r, lu, all };
  }
  NET.prepLineup = prepLineup;
  /* نظام الأوضاع: الألعاب اللي فيها ممثل واحد من كل فريق وأكثر من جولة، الممثل يتبدل مع كل جولة جديدة
     (الأقل مشاركة أولًا) عشان العضوين يشاركون. القرعة عند الهوست بس، فالنتيجة وحدة عند الكل */
  const ROT = { race: "nextr" };
  function rotateRep(g, cmd) {
    const sv = H.sv,
      G = window.TFH_GPC;
    if (!g || ROT[g.id] !== cmd || sv.mode !== "team" || !sv.lu || !G) return;
    [0, 1].forEach((t) => {
      const cur = sv.lu[t] || [],
        L = realOf(t);
      if (cur.length !== 1 || L.length < 2) return;
      const pool = L.filter((p) => !cur.includes(p.pid));
      const nx = G.pickFair(pool, 1, sv.part, cur)[0];
      if (!nx) return;
      sv.lu[t] = [nx.pid];
      sv.part[nx.pid] = (sv.part[nx.pid] | 0) + 1;
      log(`🔄 تبديل الممثل: ${nx.name} يلعب عن ${teamName(t)}`, "sys");
    });
  }
  NET.realCount = (s) => (H.sv ? realOf(s).length : 0);
  function roomPub() {
    const sv = H.sv;
    hostMode();
    return {
      code: sv.code,
      md: MODE.md,
      n: MODE.n,
      teams: SD().map(teamName),
      ros: Object.values(sv.players)
        .sort((a, b) => a.ord - b.ord)
        .map((p) => ({ pid: p.pid, nm: p.name, sd: p.side, on: pOnline(p.pid), mn: !!p.manual, av: p.av || "", rd: !!p.rdy && !sv.game })),
      sc: sv.score.slice(),
      lv: liveOf(sv),
      paused: !!sv.paused,
      pz: sv.pz || 0,
      pzAt: sv.paused ? sv.pzAt || 0 : 0,
      gid: sv.game ? sv.game.id : "",
      /* لعبة مصغرة داخل رحلة النجوم: 1 شغالة، 2 خلصت */
      sm: sv.starHold ? (sv.game && (sv.game.ph === "over" || sv.game.ph === "final") ? 2 : 1) : 0,
      gk: sv.game ? sv.game._k : "",
      gd: sv.game ? !!sv.game._gd : false,
      gt: sv.game ? (NET.games[sv.game.id] || {}).title || "" : "",
      cp: cpPub(),
      cfg: sv.cfg || null,
    };
  }
  /* نتيجة كل لاعب داخل اللعبة الحالية بس: [رقم للترتيب، النص المعروض] */
  function liveOf(sv) {
    const g = sv.game,
      m = g && NET.games[g.id];
    if (!m) return null;
    let L = null;
    try {
      L = m.live ? m.live(g) : null;
    } catch (e) {
      console.error(e);
    }
    const R = window.TFH_RATES,
      dol = g.id === "hnt" || (R && R.DOL && R.DOL.has(g.id));
    return SD().map((t) => {
      if (L && L[t]) return L[t];
      const v = Math.round((sv.score[t] || 0) * 10) / 10;
      return [v, dol ? (v < 0 ? "-" : "") + "$" + Math.abs(v).toLocaleString("en") : String(v)];
    });
  }
  function gameView(who) {
    const m = curMod(),
      g = H.sv.game;
    if (!m || !g) return null;
    try {
      return m.view(g, who, ctx);
    } catch (e) {
      console.error(e);
      return { err: 1 };
    }
  }
  function viewForCid(cid) {
    const sv = H.sv,
      c = sv.cids[cid];
    if (!c) return null;
    const p = sv.players[c.pid];
    if (!p) return { kicked: 1 };
    const v = { me: { pid: p.pid, nm: p.name, sd: p.side }, room: roomPub(), ack: c.seq || 0 };
    if (sv.cp && sv.cp.hy && sv.cp.hy.pr[p.pid] != null) v.me.pr = sv.cp.hy.pr[p.pid];
    if (p.side === "s") {
      v.gv = { n: gameView({ role: "spec", side: "n" }) };
      SD().forEach((t) => {
        v.gv[t] = gameView({ role: "spec", side: t });
      });
    } else {
      const w = whoOf(p.pid);
      if (w.bench) {
        v.me.bn = 1;
        v.g = gameView({ role: "spec", side: p.side });
      } else v.g = gameView(w);
    }
    try {
      const cm = cdMine(p);
      if (cm) v.me.cd = cm;
    } catch (e) {}
    const t = H.toasts[p.pid];
    if (t) v.toast = t;
    return v;
  }
  async function keyOf(cid) {
    if (H.keys.has(cid)) return H.keys.get(cid);
    const c = H.sv.cids[cid];
    if (!c) throw new Error("nokey");
    const k = derive(H.hk.kp && H.hk.kp.privateKey, c.pub);
    H.keys.set(cid, k);
    return k;
  }
  let flushing = false;
  async function flushHost() {
    if (!H.sv) return;
    if (flushing) {
      H.pt =
        H.pt ||
        setTimeout(() => {
          H.pt = 0;
          flushHost();
        }, 60);
      return;
    }
    flushing = true;
    H.ft = Date.now();
    try {
      const full = H.full;
      H.full = false;
      H.dirty = false;
      svSave();
      const sv = H.sv,
        batch = {};
      let cnt = 0;
      for (const cid in sv.cids) {
        const c = sv.cids[cid];
        if (now() - (c.seen || 0) > ONLINE_MS * 4 && !full) continue;
        const v = viewForCid(cid);
        if (!v) continue;
        const j = JSON.stringify(v);
        if (!full && H.last.get(cid) === j) continue;
        H.last.set(cid, j);
        v.now = now();
        try {
          batch[cid] = await seal(await keyOf(cid), v);
          cnt++;
        } catch (e) {}
      }
      for (const cid in sv.banned) {
        if (sv.banned[cid] > now() - 60000 && sv.cids[cid] === undefined && H.keys.has(cid)) {
          try {
            batch[cid] = await seal(await H.keys.get(cid), { kicked: 1, now: now() });
            cnt++;
          } catch (e) {}
        }
      }
      H.toasts = {};
      if (cnt && H.g) {
        sv.s++;
        await sendViews(batch);
      }
      emit("host");
    } finally {
      flushing = false;
    }
  }
  /* claude.ai's room carries at most 4 KiB per message: every device's sealed view goes on its own, cut into pieces
   well under that, and the device puts them back together (pieces of an older send are dropped there) */
  const PIECE = 3200,
    PIECE_PUB = 48000; /* p125: على الخوادم العامة رسالة وحدة لكل جهاز بدل 3–8 قطع، عشان ما ينضغط الخادم مع 5 لاعبين وأكثر */
  function pieces(s) {
    const out = [];
    let cur = "",
      b = 0;
    for (const ch of s) {
      const cb = ch.charCodeAt(0) < 128 ? 1 : ch.codePointAt(0) < 2048 ? 2 : ch.codePointAt(0) < 65536 ? 3 : 4;
      if (b + cb > (ONCL ? PIECE : PIECE_PUB)) {
        out.push(cur);
        cur = "";
        b = 0;
      }
      cur += ch;
      b += cb;
    }
    if (cur || !out.length) out.push(cur);
    return out;
  }
  const ONCL = !!(window.TFMTransport && window.TFMTransport.ONCL);
  H.sentP = new Map();
  /* ============ خط الحركة السريع ============
     مكان اللاعب يروح للهوست برسالة صغيرة لحالها، والهوست يوزع المكان بس على الباقين
     (بدل ما يعيد إرسال شاشة اللعبة كاملة لكل جهاز مع كل خطوة).
     اللعبة تعرّف: fast:{ a:{mv:1}, get(G,pid)→رقعة, ap(v,رقعة) } و act ترجع 2 لو الرسالة حركة بس */
  const FQ = { m: new Map(), pend: new Map(), t: 0, at: 0, full: 0, n: 0 };
  async function onMove(d) {
    const sv = H.sv;
    if (!sv || !d) return;
    const cid = String(d.cid || ""),
      c = sv.cids[cid];
    if (!c || !sv.game || sv.paused) return;
    let m;
    try {
      m = await unseal(await keyOf(cid), d.b);
    } catch (e) {
      return;
    }
    if (!m || typeof m.n !== "number" || (c.fs === m.k && m.n <= (c.fn || 0))) return;
    c.fs = m.k;
    c.fn = m.n;
    c.seen = now();
    const p = sv.players[c.pid],
      mod = curMod();
    if (!p || !mod || !mod.fast || !mod.fast.a[m.a] || benched(p) || !sv.game) return;
    let r;
    try {
      r = mod.act(sv.game, whoOf(p.pid), m.a, m.d, ctx);
    } catch (e) {
      console.error(e);
      return;
    }
    if (r && r !== 2) mark();
    else if (now() - FQ.full > 1500) (FQ.full = now()), mark();
    FQ.m.set(p.pid, cid);
    fastSoon();
  }
  /* لكل لاعب سرعته: المباشر كل 30ms، واللي يمر على الخادم العام كل 100ms (أكثر من كذا تتكدّس الرسائل ويصير لاق) */
  const GAP_DC = 30,
    GAP_RELAY = 100;
  const directTo = (cid) => !!(H.g && H.g.fastTo && H.g.fastTo(cid));
  /* p125: كل ما زاد عدد اللي على الخادم العام نخفف سرعة رسائل الحركة شوي (100ms لين 3 أجهزة، و5 أجهزة ≈ 160ms) */
  const relayGap = () => GAP_RELAY + 30 * Math.max(0, Math.min(relayN(), 8) - 3);
  function fastSoon(wait) {
    if (FQ.t) return;
    const gap = H.g && H.g.direct && H.g.direct() ? GAP_DC : relayGap();
    FQ.t = setTimeout(async () => {
      FQ.t = 0;
      FQ.at = Date.now();
      const sv = H.sv,
        mod = curMod();
      if (!sv || !sv.game || !mod || !mod.fast || !H.g) return FQ.m.clear(), FQ.pend.clear();
      const changed = [];
      FQ.m.forEach((cid, pid) => changed.push([pid, cid]));
      FQ.m.clear();
      const own = changed.map((x) => mod.fast.get(sv.game, x[0])).filter(Boolean);
      if (own.length) fastApply(mod, own);
      const n = ++FQ.n,
        gk = sv.game._k,
        t = now(),
        at = Date.now();
      let left = 0;
      const RG = relayGap();
      for (const cid in sv.cids) {
        const c = sv.cids[cid];
        if (t - (c.seen || 0) > ONLINE_MS) {
          FQ.pend.delete(cid);
          continue;
        }
        let P = FQ.pend.get(cid);
        if (!P) FQ.pend.set(cid, (P = { ids: new Set(), at: 0 }));
        changed.forEach(([pid, from]) => from !== cid && P.ids.add(pid));
        if (!P.ids.size) continue;
        /* ما جاء دوره: نحتفظ بالأسماء ونرسل أحدث مكان لهم بعدين */
        const w = (directTo(cid) ? GAP_DC : RG) - (at - P.at);
        if (w > 4) {
          left = left ? Math.min(left, w) : w;
          continue;
        }
        const q = [...P.ids].map((pid) => mod.fast.get(sv.game, pid)).filter(Boolean);
        P.ids.clear();
        P.at = at;
        if (!q.length) continue;
        try {
          H.g.emit("nf", { c: cid, hs: sv.hs, b: await seal(await keyOf(cid), { n, gk, q, now: t }) }).catch(() => {});
        } catch (e) {}
      }
      if (left) fastSoon(left);
    }, Math.max(4, wait || gap - (Date.now() - FQ.at)));
  }
  /* نركّب الأماكن الجديدة على شاشة اللعبة المفتوحة مباشرة */
  function fastApply(mod, q) {
    document.querySelectorAll(".nx-stage").forEach((el) => {
      const v = el._st && el._st.v;
      if (v)
        try {
          q.forEach((x) => mod.fast.ap(v, x));
        } catch (e) {}
    });
  }
  async function onFast(d) {
    if (!d || d.c !== C.cid || !C.key || !C.view || !C.view.room) return;
    let m;
    try {
      m = await unseal(C.key, d.b);
    } catch (e) {
      return;
    }
    if (d.hs !== C.hs || !m || (C.fn && m.n <= C.fn && m.n > C.fn - 500) || m.gk !== C.view.room.gk) return;
    C.fn = m.n;
    C.hostAt = Date.now();
    clock(m.now);
    const mod = NET.games[C.view.room.gid];
    if (mod && mod.fast) fastApply(mod, m.q);
  }
  /* رسالة حركة: ما تنعاد وما تنتظر دور، والجديدة تلغي اللي قبلها */
  const FK = rid(6);
  let fnum = 0;
  const linkDirect = () => !!(C.g && C.g.direct && C.g.direct());
  async function emitFast(a, d) {
    if (!C.key || !C.g) return;
    const n = ++fnum,
      g = C.g;
    const b = await seal(C.key, { k: FK, n, a, d });
    g.emit("nm", { cid: C.cid, b }).catch(() => {});
  }
  /* على الخادم العام: رسالة وحدة كل 100ms بالكثير، ودايمًا بأحدث مكان (القديم يتساقط بدل ما يتكدّس) */
  const SF = new Map();
  function sendFast(a, d) {
    let s = SF.get(a);
    if (!s) SF.set(a, (s = { at: 0, t: 0, d: null }));
    s.d = d;
    if (s.t) return;
    const w = linkDirect() ? 0 : 100 - (Date.now() - s.at);
    const go = () => {
      s.t = 0;
      s.at = Date.now();
      emitFast(a, s.d);
    };
    if (w <= 0) go();
    else s.t = setTimeout(go, w);
  }
  const fastMs = () => (linkDirect() ? 50 : 100);
  /* شارة صغيرة وقت ألعاب الحركة: نعرف منها اتصال كل جهاز مباشر ولا عن طريق خادم */
  let badgeKey = "",
    badgeTill = 0;
  function netBadge() {
    let h = "",
      bad = 0;
    try {
      if (H.g && H.sv) {
        const gm = H.sv.game && curMod();
        if (gm && gm.fast) {
          const t = now(),
            L = Object.keys(H.sv.cids).filter((c) => !(T.self && c === C.cid) && t - (H.sv.cids[c].seen || 0) <= ONLINE_MS),
            k = L.filter(directTo).length;
          if (L.length) (bad = k < L.length), (h = `${bad ? "🐢" : "⚡"} مباشر مع ${k} من ${L.length}`);
        }
      } else if (C.g && C.view && C.view.room) {
        const gm = NET.games[C.view.room.gid];
        if (gm && gm.fast) (bad = !linkDirect()), (h = bad ? "🐢 اتصالك عن طريق خادم" : "⚡ اتصالك مباشر");
      }
    } catch (e) {}
    let el = document.getElementById("netBadge");
    /* تطلع 8 ثواني بأول اللعبة أو لما يتغيّر الاتصال، وبعدها تختفي عشان ما تغطي شاشة اللعب */
    const key = h && h + Math.floor(Date.now() / 40000); /* وتنعاد كل 40 ثانية عشان تلحقون تشوفونها */
    if (key !== badgeKey) (badgeKey = key), (badgeTill = Date.now() + 8000);
    if (!h || Date.now() > badgeTill) return el && el.remove();
    if (!el) {
      el = document.createElement("div");
      el.id = "netBadge";
      el.style.cssText = "position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top,0px) + 1px);z-index:99999;pointer-events:none;font:800 10px/1.5 Tajawal,sans-serif;padding:0 8px;border-radius:8px;color:#fff;white-space:nowrap;direction:rtl";
      document.body.appendChild(el);
    }
    el.style.background = bad ? "#8a3b0ce6" : "#0d6b35d9";
    if (el.textContent !== h) el.textContent = h;
  }
  setInterval(netBadge, 1500);
  async function emitPieces(cid, p) {
    const g = H.g;
    if (!g) return;
    for (let k = 0; k < p.ps.length; k++) {
      g.emit("nv", { hs: p.hs, s: p.s, c: cid, k, n: p.ps.length, d: p.ps[k] }).catch(() => {});
      /* stay inside the room's budget (about 40 messages a second, shared with everything else) */
      /* الحد هذا لغرفة claude.ai بس؛ كان يوقف التحديثات ثلث ثانية على الموقع العام ويسبب التقطيع */
      if (++H.sentN % 12 === 0 && ONCL) await sleep(320);
    }
  }
  H.sentN = 0;
  async function sendViews(batch) {
    const sv = H.sv,
      s = sv.s,
      hs = sv.hs;
    for (const cid in batch) {
      const p = { hs, s, ps: pieces(JSON.stringify(batch[cid])) };
      H.sentP.set(cid, p);
      const c = sv.cids[cid];
      if (c) {
        c.vs = s;
        c.vt = now();
      }
      await emitPieces(cid, p);
    }
  }
  async function onHello(d) {
    const sv = H.sv;
    if (!sv || !d || d.code !== sv.code) return;
    const cid = String(d.cid || "");
    if (!/^[a-z0-9]{8,24}$/.test(cid)) return;
    const pub = String(d.pub || "").slice(0, 200);
    if (!pub) return;
    if (sv.banned[cid]) {
      H.keys.has(cid) || H.keys.set(cid, derive(H.hk.kp && H.hk.kp.privateKey, pub));
      mark(true);
      return;
    }
    let c = sv.cids[cid];
    if (c && c.pub !== pub) return; /* a different key for a known device: refuse (no hijacking) */
    if (c && !sv.players[c.pid]) {
      delete sv.cids[cid];
      c = null;
    }
    if (!c) {
      const nm = clip(String(d.nm || "").replace(/\s+/g, " "), 16).trim();
      if (nm.length < 2 || !/\p{L}/u.test(nm)) return;
      d = { ...d, nm };
      let side = d.sd === 0 || d.sd === 1 || d.sd === "a" ? d.sd : "s";
      let p = Object.values(sv.players).find((p) => normName(p.name) === normName(nm));
      /* نفس الاسم والجهاز القديم ساكت من 6 ثواني (تحديث الصفحة أو مسح بيانات المتصفح): نفس اللاعب، ما ننشئ واحد جديد */
      if (p && pOnline(p.pid)) {
        let last = 0;
        for (const k in sv.cids) {
          const x = sv.cids[k];
          if (x.pid === p.pid) last = Math.max(last, x.seen || 0);
        }
        if (now() - last > 6000) {
          for (const k in sv.cids) if (sv.cids[k].pid === p.pid) delete sv.cids[k];
        }
      }
      if (p && pOnline(p.pid)) {
        /* name in use right now by another device */ let k = 2,
          nm2;
        do {
          nm2 = clip(nm, 13) + " " + n(k++);
        } while (Object.values(sv.players).some((q) => normName(q.name) === normName(nm2)));
        p = null;
        d = { ...d, nm: nm2 };
      }
      if (!p) {
        const vl = sv.vt && side !== "s" ? 1 : 0; /* دخل وقت الفرق المؤقتة: يتفرج وياخذ مقعده بعدها */
        if (vl) side = "s";
        else if (sv.mode === "ind" && side !== "s") side = freeSeat();
        else if (sv.mode !== "ind" && side !== "s") side = autoTeam(side === "a" ? -1 : side);
        p = { pid: rid(8), name: clip(d.nm, 16), side, ord: ++sv.ord };
        if (vl) p.vl = 1;
        sv.players[p.pid] = p;
        log(`${p.name} دخل ${side === "s" ? "كمتفرج" : "مع " + teamName(side)}`, "in");
      } else {
        const was = p.manual;
        p.manual = false;
        log(was ? `${p.name} دخل مكانه المحجوز في ${sideName(p.side)}` : `${p.name} رجع للغرفة`, "in");
      }
      c = sv.cids[cid] = { pid: p.pid, pub, seq: 0, seen: 0 };
      emit("join", p);
    }
    /* a player switched team from the lobby (only between games) */
    if (d.swt && d.swt !== c.swt && (d.sd === 0 || d.sd === 1) && sv.mode === "ind") {
      c.swt = d.swt;
      const p = sv.players[c.pid];
      if (p && p.side === "s" && !sv.game) {
        const f = freeSeat();
        if (f !== "s") {
          p.side = f;
          p.rdy = false;
          log(`${p.name} دخل يلعب`, "in");
          mark(true);
        }
      }
    } else if (d.swt && d.swt !== c.swt && (d.sd === 0 || d.sd === 1)) {
      c.swt = d.swt;
      const p = sv.players[c.pid];
      if (p && p.side !== d.sd && !sv.game && teamCount(d.sd, p.pid) < teamCap(d.sd)) {
        p.side = d.sd;
        p.rdy = false;
        log(`${p.name} انتقل إلى ${teamName(d.sd)}`, "in");
        mark(true);
      }
    }
    /* the lobby: the player's character and «أنا جاهز» */
    {
      const p = sv.players[c.pid];
      if (p) {
        const av = typeof d.av === "string" ? d.av.replace(/[^a-z]/g, "").slice(0, 16) : "",
          rd = !!d.rd;
        let ch = false;
        if (av !== (p.av || "") && !(av && Object.values(sv.players).some((q) => q.pid !== p.pid && q.av === av))) {
          p.av = av;
          ch = true;
        }
        if (rd !== !!p.rdy) {
          p.rdy = rd;
          ch = true;
        }
        if (ch) mark(true);
      }
    }
    const wasOff = !pOnline(c.pid);
    c.seen = now();
    /* the device says which view it last put together: if it missed the latest (a piece was dropped), send it again */
    const behind = c.vs && (d.vh !== sv.hs || !(+d.vs >= c.vs)) && now() - (c.vt || 0) > 3000;
    /* same pieces again (the device keeps the ones it has), a fresh view only if those are gone */
    if (behind && !wasOff) {
      const p = H.sentP.get(cid);
      if (p && p.s === c.vs && p.hs === sv.hs) {
        c.vt = now();
        emitPieces(cid, p);
        return;
      }
    }
    if (wasOff || behind) H.last.delete(cid);
    mark(wasOff || behind);
    /* r81: اللاعب الجديد يطلع عند الهوست فورًا، ومفتاح الهوست يوصله على طول بدل ما ينتظر الإعلان الدوري (3 ثواني) */
    if (wasOff) {
      H.annSoon && H.annSoon();
      rosSoon();
    }
  }
  let rosQ = 0;
  function rosSoon() {
    if (rosQ) return;
    rosQ = setTimeout(() => {
      rosQ = 0;
      emit("roster");
    }, 30);
  }
  async function onAct(d) {
    const sv = H.sv;
    if (!sv || !d) return;
    const cid = String(d.cid || "");
    const c = sv.cids[cid];
    if (!c) return;
    let m;
    try {
      m = await unseal(await keyOf(cid), d.b);
    } catch (e) {
      return;
    }
    /* قطع الصور ما تمشي على ترتيب الرسائل (توصل بأي ترتيب وتتجمع عند الهوست) */
    if (m && m.a === "blob") {
      c.seen = now();
      blobIn(cid, c.pid, m.d);
      return;
    }
    if (!m || typeof m.s !== "number" || m.s <= (c.seq || 0)) return;
    c.seq = m.s;
    c.seen = now();
    const p = sv.players[c.pid];
    if (!p) {
      mark();
      return;
    }
    const a = String(m.a || "");
    if (a === "ping") {
      mark();
      return;
    }
    if (a === "blobneed") {
      const h = String((m.d && m.d.h) || "");
      const g = sv.game;
      if (g && g._blobPub && g._blobPub.includes(h)) blobOut(h);
      mark();
      return;
    }
    /* اللاعب ضغط «فهمت» على شرح اللعبة */
    if (a === "got") {
      const I = sv.cp && sv.cp.st === "intro" ? sv.cp.intro : null;
      if (I && I.ph === "guide") {
        I.rd = I.rd || [];
        if (!I.rd.includes(p.pid)) I.rd.push(p.pid);
        emit("cp");
      } else {
        const g = sv.game;
        if (g) {
          g._got = g._got || {};
          g._got[p.pid] = 1;
        }
      }
      mark();
      return;
    }
    /* تفاعلات اللاعبين وتوقع الفائز */
    if (a === "emo" || a === "pred") {
      const r = hyAct(p, a, m.d || {});
      if (r) ctx.toast(p.pid, r);
      mark();
      return;
    }
    /* الكروت السرية */
    if (a === "cpick" || a === "cuse" || a === "cdef" || a === "cno" || a === "copen") {
      let r = "";
      if (!cdOn()) r = "الكروت مو شغالة";
      else if (a === "cno") r = cdNo(p);
      else if (a === "copen") r = cdOpen(p, m.d && m.d.on);
      else if (a === "cpick") r = cdPick(p, m.d && m.d.c);
      else if (a === "cuse") r = cdUse(p, m.d || {});
      else r = cdDefend(p, m.d || {});
      if (r) ctx.toast(p.pid, r);
      mark(true);
      return;
    }
    const mod = curMod();
    if (!mod || !sv.game) {
      mark();
      return;
    }
    if (benched(p)) {
      ctx.toast(p.pid, "🎲 القرعة ما اختارتك بهاللعبة، تابع فريقك وشجّعهم");
      mark();
      return;
    }
    if (sv.paused) {
      ctx.toast(p.pid, "اللعبة متوقفة مؤقتًا من الهوست");
      mark();
      return;
    }
    let r;
    try {
      r = mod.act(sv.game, whoOf(p.pid), a, m.d, ctx);
    } catch (e) {
      console.error(e);
      r = "صار خطأ";
    }
    if (typeof r === "string") ctx.toast(p.pid, r);
    mark();
  }
  function onPresence(peers) {
    for (const p of peers) {
      if (p.isMe) continue;
      const q = (p.presence || {}).nx;
      if (!q || typeof q !== "object") continue;
      if (q.h) onHello(q.h);
      if (Array.isArray(q.a)) q.a.slice(0, 4).forEach((b) => b && b.cid && onAct(b));
    }
  }
  async function hostInit(code, g) {
    if (H.code !== code || !H.sv) {
      H.code = code;
      H.keys.clear();
      H.last.clear();
      let sv = LS.get("tfm-sv-" + code, null);
      /* جلسة قديمة (أكثر من 6 ساعات بدون نشاط) = غرفة جديدة: ما تطلع أسماء من مسابقات سابقة */
      if (!sv || sv.v !== 4 || sv.code !== code || (sv.at && now() - sv.at > 6 * 3600 * 1000)) sv = svNew(code);
      sv.part = sv.part || {};
      sv.lu = sv.game ? sv.lu || null : null;
      if (!sv.mode) sv.mode = LS.get("tfm-mode", "team") === "ind" ? "ind" : "team";
      if (!sv.teams) sv.teams = TEAM0.slice();
      if (!sv.cp) sv.cp = cpNew();
      H.sv = sv;
      H.hk = await kpLoad("tfm-hk-" + code);
    }
    if (H.g === g) return;
    H.g = g;
    g.on("nh", (m) => onHello(m.data));
    g.on("na", (m) => onAct(m.data));
    g.on("nm", (m) => onMove(m.data));
    g.onPeers((c) => onPresence(c.peers || []));
    const announce = () => {
      if (H.g === g && H.sv) {
        const sv = H.sv;
        g.emit("nk", { code, pub: H.hk.pub, hs: sv.hs, md: sv.mode || "team", cfg: sv.cfg || null, on: !!(sv.cp && sv.cp.on), avs: Object.values(sv.players).filter((p) => p.av).map((p) => [p.av, clip(p.name, 16)]), tn: Object.values(sv.players).length }).catch(() => {});
      }
    };
    announce();
    let annT = 0;
    H.annSoon = () => {
      const t = Date.now();
      if (t - annT < 250) return;
      annT = t;
      announce();
    };
    g.on("nkq", () => H.annSoon());
    g.onPeers((c) => {
      if (c && c.joined && c.joined.some((p) => !p.isMe)) H.annSoon();
    });
    clearInterval(H.ai);
    H.ai = setInterval(() => {
      announce();
      tickHost();
    }, 3000);
    clearInterval(H.ti);
    H.ti = setInterval(() => {
      tickGame();
      try {
        cpTick();
      } catch (e) {
        console.error(e);
      }
      try {
        apTick();
      } catch (e) {
        console.error(e);
      }
    }, 500);
    mark(true);
    NET.hostReady = true;
    emit("roster");
  }
  let lastOn = "";
  function tickHost() {
    if (!H.sv) return;
    pruneRoom();
    const on = Object.keys(H.sv.players).filter(pOnline).sort().join(",");
    if (on !== lastOn) {
      lastOn = on;
      mark();
      emit("roster");
    }
    if (now() % 15000 < 3000) mark(true);
  }
  /* تنظيف الغرفة: اللي غاب أكثر من 5 دقايق (بين الألعاب) أو 15 دقيقة (وقت لعبة وما هو مشارك) ينشال، عشان ما تطلع أسماء وهمية */
  function pruneRoom() {
    const sv = H.sv;
    if (!sv) return;
    const t = now();
    let ch = false;
    for (const pid in sv.players) {
      const p = sv.players[pid];
      if (pOnline(pid)) {
        p.ls = t;
        continue;
      }
      if (p.manual) {
        if (!p.ls) p.ls = t;
        continue;
      }
      if (!p.ls) p.ls = t;
      const inLu = sv.game && sv.lu && isSeat(p.side) && sv.lu[p.side] && sv.lu[p.side].includes(pid);
      const away = t - p.ls,
        lim = sv.game ? (inLu ? Infinity : 15 * 60000) : 5 * 60000;
      if (inLu && away > 30000 && !p.warn) {
        p.warn = 1;
        log(`⚠️ ${p.name} منقطع من 30 ثانية (اللعبة تكمل، ولو ما رجع تقدر تنهيها أو تعيد الجولة)`, "sys");
        ch = true;
      }
      if (!inLu && p.warn) p.warn = 0;
      if (away > lim) {
        for (const c in sv.cids) if (sv.cids[c].pid === pid) delete sv.cids[c];
        delete sv.players[pid];
        log(`${p.name} انشال من الغرفة (غاب ${n(Math.round(away / 60000))} دقيقة)`, "sys");
        ch = true;
      }
    }
    for (const c in sv.cids) {
      if (!sv.players[sv.cids[c].pid]) {
        delete sv.cids[c];
        ch = true;
      }
    }
    if (ch) {
      mark(true);
      emit("roster");
    }
  }
  /* ============================================================ COMPETITION
     مسار واحد لكل الجولات:
     اجمعوا الأموال (مرة بالبداية) ← اللعبة القادمة ← عجلة المضاعف ← شرح اللعبة و«فهمت»
     ← اختيار المشاركين (قرعة إذا لزم) ← عد تنازلي ← اللعبة ← تحديث الأرصدة ← الجولة التالية … ← التتويج
     الأموال: مكاسب اللعبة نفسها (نقاطها × تسعيرتها) + مكافأة الفوز = قيمة اللعبة الأساسية × المضاعف
  ============================================================ */
  const POD_MS = 9000; /* منصة نتيجة اللعبة قبل الترتيب العام */
  const MS = { money: 5000, next: 6000, spin: 5000, guide: 25000, go: 3000, result: 11000 + POD_MS, cdwin: 20000, draw: 7000, reveal: 2800 };
  const WHEEL = [1, 1.5, 2, 3];
  const WHEEL_W = [40, 30, 20, 10];
  function cpNew() {
    return { on: false, st: "lobby", list: [], i: -1, tot: [0, 0], res: [], n: 2, base: 8000, wheel: true, auto: true, adj: [], intro: null, result: null, mult: 1, cd: null };
  }
  const RATES = () => window.TFH_RATES || null;
  /* ============================================================ الحماس (قوانينه في hype_rules.js) */
  const HYP = () => window.TFM_HYPE;
  function hyGet() {
    const sv = H.sv,
      cp = sv && sv.cp;
    if (!cp || !cp.on || !HYP()) return null;
    if (!cp.hy) cp.hy = { k: 0, ev: [], rx: [], pr: {}, st: {}, g: null };
    return cp.hy;
  }
  function hyEv(o) {
    const h = hyGet();
    if (!h) return;
    h.ev.push(Object.assign({ k: ++h.k, at: now() }, o));
    h.ev = h.ev.slice(-8);
    mark(true);
  }
  /* سجل إحصائيات الجلسة للألقاب بالنهاية */
  function hyStat(k, t, v) {
    const h = hyGet();
    if (!h || !isSeat(t)) return;
    const a = (h.st[k] = h.st[k] || ZZ());
    a[t] = (a[t] || 0) + (v == null ? 1 : v);
  }
  function hyGame() {
    const h = hyGet(),
      g = H.sv.game;
    if (!h || !g || H.sv.vt || H.sv.cp.st !== "play") return null;
    if (!h.g || h.g.id !== g._k) h.g = { id: g._k, gid: g.id, A: SD().map(() => []), cb: ZZ(), mc: ZZ(), bon: ZZ(), nt: [], bt: null, gAt: HYP().GOLD.has(g.id) ? now() + 25000 + rint(35000) : 0, gold: 0, dbl: {} };
    return h.g;
  }
  /* تُستدعى مع كل نقاط تنضاف داخل اللعبة */
  function hyAdd(t, pts, why) {
    const x = hyGame();
    if (!x || !isSeat(t) || !x.A[t]) return;
    if (pts < 0 && /إعادة|معطّل|سحب/.test(why)) return;
    const g = H.sv.game;
    x.A[t].push({ p: pts, w: why, h: g.hearts ? g.hearts[t] : null });
    if (!HYP().LIVE.has(x.gid)) return;
    if (!x.bt) x.bt = { at: now(), p: ZZ() };
    x.bt.p[t] += pts;
  }
  /* كل اللي كسبوا بنفس اللحظة = دفعة وحدة: تنحسب منها السلسلة والفرصة الذهبية */
  function hyBatch(x) {
    const b = x.bt,
      M = HYP().M;
    x.bt = null;
    if (!b || !b.p.some((v) => v > 0)) return;
    const won = SD().filter((t) => b.p[t] > 0),
      $ = gainOf(x.gid, b.p);
    const ex = {};
    SD().forEach((t) => {
      if (!won.includes(t)) return void (x.cb[t] = 0);
      x.cb[t]++;
      x.mc[t] = Math.max(x.mc[t], x.cb[t]);
      if (x.cb[t] >= M.comboFrom && (x.cs || (x.cs = ZZ()))[t] < M.comboMax) {
        x.cs[t] += M.combo;
        x.bon[t] += M.combo;
        ex[t] = (ex[t] || 0) + M.combo;
      }
    });
    if (x.gold === 1) {
      x.gold = 2;
      won.forEach((t) => {
        x.bon[t] += M.gold;
        ex[t] = (ex[t] || 0) + M.gold;
        x.nt.push({ t, i: "⭐", x: "الفرصة الذهبية", a: M.gold });
        hyStat("gold", t);
      });
      hyEv({ e: "pt", g: won.map((t) => ({ t, a: $[t], x: ex[t] || 0, c: x.cb[t] })), gold: 1 });
    } else hyEv({ e: "pt", g: won.map((t) => ({ t, a: $[t], x: ex[t] || 0, c: x.cb[t] })) });
  }
  function hyTick() {
    const x = hyGame();
    if (!x) return;
    const t = now(),
      g = H.sv.game;
    if (x.bt && t - x.bt.at > 700) hyBatch(x);
    if (x.gAt && !x.gold && t >= x.gAt && !H.sv.paused && !x.bt) {
      x.gold = 1;
      hyEv({ e: "gold" });
    }
    if (x.gid === "lzr" && g.snap && g.snap.pl) g.snap.pl.forEach((p) => (p.hit || []).length >= 2 && (x.dbl[p.t] = 1));
  }
  /* نهاية اللعبة: مكافآت الحماس لكل جهة + التوقعات */
  function hyFinish(id, raw, place, nat) {
    const h = hyGet(),
      out = { bon: ZZ(), nt: [] };
    if (!h) return out;
    const M = HYP().M,
      x = h.g && h.g.gid === id ? h.g : null;
    if (x) {
      if (x.bt) hyBatch(x);
      out.bon = SD().map((t) => x.bon[t] || 0);
      out.nt = x.nt.slice();
      SD().forEach((t) => {
        if (x.cs && x.cs[t]) out.nt.push({ t, i: "🔥", x: `سلسلة ${n(x.mc[t])} ورا بعض`, a: x.cs[t] });
        h.st.combo = h.st.combo || ZZ();
        h.st.combo[t] = Math.max(h.st.combo[t] || 0, x.mc[t]);
        const R = HYP().ACH[id];
        let ok = false;
        try {
          ok = !!(R && R[1]({ A: x.A[t], G: H.lastG || {}, raw: raw || [], t, place, dbl: x.dbl }));
        } catch (e) {}
        if (ok) {
          out.bon[t] += M.ach;
          out.nt.push({ t, i: "🎖️", x: "إنجاز: " + R[0], a: M.ach });
          hyStat("ach", t);
        }
      });
    }
    nat.forEach((t) => hyStat("win", t));
    Object.keys(h.pr).forEach((pid) => {
      const p = H.sv.players[pid];
      if (!p || !isSeat(p.side) || !nat.includes(h.pr[pid])) return;
      out.bon[p.side] += M.pred;
      out.nt.push({ t: p.side, i: "🔮", x: `${MODE.md === "ind" ? "" : p.name + ": "}توقّع فوز ${teamName(h.pr[pid])}`, a: M.pred });
      hyStat("pred", p.side);
    });
    h.pr = {};
    h.g = null;
    return out;
  }
  function hyAct(p, a, d) {
    const h = hyGet();
    if (!h) return "";
    if (a === "pred") {
      if (H.sv.vt) return "انقسمتوا فريقين، التوقع قفل";
      const cp = H.sv.cp,
        t = +d.t;
      if (cp.st !== "next" && cp.st !== "intro") return "بدأت اللعبة، التوقع قفل";
      if (!isSeat(p.side) || !SD().includes(t)) return "";
      if (SD().length > 2 && t === p.side) return "توقع أحد غيرك 😉";
      h.pr[p.pid] = t;
      mark(true);
      return "";
    }
    /* تفاعل أو رمية: حد أقصى تقريبًا وحدة كل 600 جزء */
    h.lt = h.lt || {};
    if (now() - (h.lt[p.pid] || 0) < 600) return "";
    const th = d.t != null && SD().includes(+d.t);
    const L = th ? HYP().THROW : HYP().EMO,
      e = L[d.e | 0];
    if (!e) return "";
    h.lt[p.pid] = now();
    h.rx.push({ k: ++h.k, at: now(), p: p.pid, nm: clip(p.name, 14), sd: p.side, e, t: th ? +d.t : -1 });
    h.rx = h.rx.filter((r) => now() - r.at < 6000).slice(-12);
    hyStat("emo", p.side);
    mark();
    return "";
  }
  function hyPub() {
    const h = hyGet();
    if (!h) return null;
    const t = now(),
      x = H.sv.cp.st === "play" ? h.g : null;
    const o = { ev: h.ev.filter((e) => t - e.at < 6000), rx: h.rx.filter((r) => t - r.at < 5000), pr: Object.keys(h.pr) };
    if (x) {
      o.cb = x.cb.slice();
      o.gold = x.gold === 1 ? 1 : 0;
    }
    if (H.sv.cp.st === "final") o.st = h.st;
    return o;
  }
  /* مكاسب اللعبة نفسها بالدولار (حسب تسعيرة كل لعبة) */
  function gainOf(id, raw) {
    const R = RATES();
    const isDol = R && R.DOL && R.DOL.has(id);
    const rate = R ? R.rateOf(id) : 1;
    return SD().map((t) => {
      const v = +(raw || [])[t] || 0;
      return isDol ? Math.round(v) : Math.max(0, Math.round(v * rate));
    });
  }
  function cpRank(tot) {
    const S = SD().map((t) => ({ t, v: tot[t] || 0 }));
    S.sort((a, b) => b.v - a.v || a.t - b.t);
    let r = 0,
      last = null;
    return S.map((x, i) => {
      if (last === null || x.v !== last) r = i + 1;
      last = x.v;
      return { t: x.t, v: x.v, r };
    });
  }
  function rint(k) {
    const a = new Uint32Array(1);
    crypto.getRandomValues(a);
    return a[0] % k;
  }
  function cpPub() {
    const sv = H.sv,
      cp = sv && sv.cp;
    if (!cp) return null;
    const o = { hy: hyPub(), so: (cp.opt && cp.opt.star) || null, on: !!cp.on, st: cp.st, list: cp.list.slice(), i: cp.i, tot: cp.tot.slice(), n: cp.n, base: cpVal(cp), vals: (cp.vals || []).slice(), mult: cp.mult || 1, auto: cp.auto !== false, t0: cp.t0 || 0, until: cp.until || 0, res: cp.res.map((r) => ({ id: r.id, gain: r.gain, mult: r.mult })), rank: cpRank(cp.tot) };
    if (cp.st === "intro" && cp.intro) {
      const I = cp.intro;
      o.intro = { gid: I.gid, ph: I.ph, t0: I.t0, until: I.until, msg: I.msg || "", lab: I.lab || "" };
      if (I.wh) o.intro.wh = { k: I.wh.k, t0: I.wh.t0, opts: WHEEL };
      if (I.ph === "guide" || I.ph === "go") o.intro.ps = cpReadyList().map((p) => ({ pid: p.pid, nm: clip(p.name, 16), sd: p.side, av: p.av || "", r: (I.rd || []).includes(p.pid) ? 1 : 0 }));
      if (I.ph === "draw") {
        const shown = now() >= I.t0 + MS.reveal;
        o.intro.shown = shown ? 1 : 0;
        o.intro.cols = SD().map((t) => ({ t, ps: realOf(t).map((p) => ({ nm: clip(p.name, 16), av: p.av || "", in: shown && I.lu && (I.lu[t] || []).includes(p.pid) ? 1 : 0 })) }));
      }
    }
    if (cp.st === "result" && cp.result) o.result = Object.assign({}, cp.result);
    o.cd = cdPub();
    if (sv.vt) {
      /* وقت الفرق المؤقتة: رصيد الفريق المعروض = مجموع أصحابه */
      const two = [0, 0];
      for (const pid in sv.vt.map) if (sv.players[pid] && isSeat(sv.players[pid].side)) two[sv.players[pid].side] += cp.tot[sv.vt.map[pid]] || 0;
      Object.assign(o, { vt: 1, tot: two, n: 2, rank: cpRank(two), res: o.res.map((r) => ({ id: r.id, gain: [0, 0], mult: r.mult })) });
      if (o.intro) o.intro.vt = 1;
    }
    return o;
  }
  /* اللي لازم يضغطون «فهمت»: كل اللاعبين المتصلين (مو المتفرجين) */
  function cpReadyList() {
    return Object.values(H.sv.players).filter((p) => isSeat(p.side) && !p.manual && pOnline(p.pid));
  }
  function cpPhase(st, ms, extra) {
    const cp = H.sv.cp,
      t = now();
    cp.st = st;
    cp.t0 = t;
    cp.until = ms ? t + ms : 0;
    Object.assign(cp, extra || {});
    mark(true);
    emit("cp");
  }
  function cpNextRound(i) {
    const sv = H.sv,
      cp = sv.cp;
    if (sv.game) A.endGame();
    vtOff();
    if (i >= cp.list.length) return cpFinal();
    const id = cp.list[i];
    if (!NET.games[id]) return cpNextRound(i + 1);
    cp.i = i;
    cp.intro = null;
    cp.result = null;
    cp.mult = 1;
    if (cp.cd && cp.cd.on) {
      /* كرت محجوز ما لحق ينفذ: يرجع لصاحبه */
      Object.values(cp.cd.hold).forEach((h) => h.rsv && (h.rsv = 0));
      cp.cd.q = [];
      cp.cd.pend.slice().forEach((A) => cdMaybe(A, true));
      if (i === CDS().lastUse(cp.list.length)) {
        log("⏳ انتهت صلاحية كل الكروت السرية (آخر جولة)", "sys");
        cdEv({ c: 0, st: "done", exp: 1, msg: "⏳ انتهت صلاحية كل الكروت السرية\nآخر جولة بدون كروت" });
      }
      if (cp.cd.dealt !== i && CDS().redeal(i, cp.list.length, cp.cd.every)) return cdStart(i);
    }
    log(`🎬 الجولة ${n(i + 1)} من ${n(cp.list.length)}: «${(NET.games[id] || {}).title || id}»`, "sys");
    cpPhase("next", MS.next);
  }
  /* قيمة مكافأة اللعبة الحالية */
  function cpVal(cp) {
    const v = cp.vals && cp.vals[Math.max(0, cp.i)];
    return Math.round(v != null ? v : cp.base || 0);
  }
  function cpWheel() {
    const cp = H.sv.cp;
    if (!cp.wheel) return cpGuide();
    let x = rint(100),
      k = 0;
    while (k < WHEEL_W.length - 1 && x >= WHEEL_W[k]) x -= WHEEL_W[k++];
    cp.wk = k;
    cp.mult = WHEEL[k];
    log(`🎡 مضاعف مكافأة الفوز: ×${cp.mult}`, "sys");
    cpGuide(k);
  }
  /* القرعة والشرح بشاشة وحدة: العجلة فوق والشرح تحتها */
  function cpGuide(k) {
    const cp = H.sv.cp,
      t = now();
    cp.intro = { gid: cp.list[cp.i], ph: "guide", t0: t, until: t + MS.guide + (k == null ? 0 : MS.spin), rd: [], wh: k == null ? null : { k, t0: t } };
    cpPhase("intro", 0);
  }
  function cpFinal() {
    const sv = H.sv,
      cp = sv.cp;
    if (sv.game) A.endGame();
    vtOff();
    cp.intro = null;
    cp.result = null;
    log("🏆 انتهت المسابقة", "sys");
    cpPhase("final", 0);
  }
  /* بعد «فهمت»: نحدد المشاركين (قرعة إذا لزم) */
  function cpLineup(I) {
    vtOff();
    let pre = prepLineup(I.gid);
    if (pre.vt && vtOn()) {
      pre = prepLineup(I.gid);
      if (pre.st === "lock") vtOff();
      else pre = { ...pre, st: "draw", label: pre.label || "فريقين بالقرعة" };
    }
    if (pre.st === "lock") {
      I.ph = "wait";
      I.msg = pre.why || "عدد اللاعبين ما يناسب هاللعبة";
      I.until = 0;
      return;
    }
    I.msg = "";
    I.lu = pre.lu;
    I.lab = pre.label || "";
    const t = now();
    if (pre.st === "draw") {
      I.ph = "draw";
      I.t0 = t;
      I.until = t + MS.draw;
      log(`🎲 قرعة «${(NET.games[I.gid] || {}).title}»: ${SD().map((s) => (pre.lu[s] || []).map(ctx.pname).join("، ")).join(" ضد ")}`, "sys");
      return;
    }
    I.ph = "go";
    I.t0 = t;
    I.until = t + MS.go;
  }
  function cpLaunch(I) {
    const sv = H.sv,
      cp = sv.cp,
      id = I.gid,
      m = NET.games[id];
    if (I.lu) H.forceLu = { id, lu: I.lu, st: "draw", label: I.lab || "" };
    const opt = Object.assign({ id }, m.defaults ? m.defaults(ctx) : {}, (cp.opt && cp.opt[id]) || {});
    const r = A.startGame(id, opt);
    H.forceLu = null;
    if (typeof r === "string") {
      I.fail = (I.fail || 0) + 1;
      if (m.strict || I.fail > 15) {
        log(`ما بدأت «${m.title}»: ${r} · تم تخطّيها`, "sys");
        I.ph = "skip";
        I.msg = r + " · تم تخطّي اللعبة";
        I.until = now() + 3500;
      } else {
        I.ph = "wait";
        I.msg = r;
        I.until = 0;
      }
      mark(true);
      emit("cp");
      return;
    }
    cp.intro = null;
    cpPhase("play", 0);
  }
  /* the competition clock (every 500 ms on the host) */
  function cpTick() {
    const sv = H.sv;
    if (!sv || !sv.cp || !sv.cp.on) return;
    const cp = sv.cp,
      t = now();
    if (cp.cd && cp.cd.on && !sv.vt) cdTick();
    hyTick();
    if (cp.st === "money" && t >= cp.until) return cp.cd && cp.cd.on ? cdStart() : cpNextRound(0);
    if (cp.st === "cards") {
      if (cdPickedAll()) return cpNextRound(cp.cd.dealt || 0);
      if (cp.until && t >= cp.until) return cdForce();
      const sig = cdEligible().map((p) => p.pid + (cp.cd.hold[p.pid] && cp.cd.hold[p.pid].pick ? 1 : 0)).join();
      if (sig !== cp._cdsig) {
        cp._cdsig = sig;
        mark(true);
      }
      return;
    }
    if (cp.st === "next" && t >= cp.until) return cpWheel();
    if (cp.st === "intro" && cp.intro) {
      const I = cp.intro;
      if (I.ph === "guide") {
        const ps = cpReadyList(),
          all = ps.length > 0 && ps.every((p) => (I.rd || []).includes(p.pid));
        const sig = ps.map((p) => p.pid + ((I.rd || []).includes(p.pid) ? 1 : 0)).join();
        if (sig !== I._sig) {
          I._sig = sig;
          mark();
        }
        /* ما نبدأ قبل ما توقف العجلة، حتى لو الكل ضغط «فهمت» */
        if (I.wh && t < I.wh.t0 + MS.spin) return;
        if (all || !ps.length || t >= I.until) {
          cpLineup(I);
          mark(true);
          emit("cp");
        }
        return;
      }
      if (I.ph === "wait") {
        if (!I.chk || t - I.chk > 1500) {
          I.chk = t;
          const pre = prepLineup(I.gid);
          if (pre.st !== "lock") {
            if (I.fail) {
              if (t - (I.at || 0) > 3000) {
                I.at = t;
                cpLaunch(I);
              }
            } else {
              cpLineup(I);
              mark(true);
              emit("cp");
            }
          } else if (I.msg !== pre.why) {
            I.msg = pre.why || I.msg;
            mark(true);
          }
        }
        return;
      }
      if (I.ph === "draw") {
        if (!I._shown && t >= I.t0 + MS.reveal) {
          I._shown = 1;
          mark(true);
        }
        if (t >= I.until) {
          I.ph = "go";
          I.t0 = t;
          I.until = t + MS.go;
          mark(true);
          emit("cp");
        }
        return;
      }
      if (I.ph === "go" && t >= I.until) return cpLaunch(I);
      if (I.ph === "skip" && t >= I.until) return cpNextRound(cp.i + 1);
      return;
    }
    if (cp.st === "play" && !sv.game) return cpGameDone(cp.list[cp.i], ZZ(), -1, true);
    if (cp.st === "result" && cp.cd && cp.cd.on && cdRun() && cp.cd.ph !== "done") return;
    if (cp.st === "result" && cp.auto !== false && cp.until && t >= cp.until && !(cp.cd && cp.cd.pend && cp.cd.pend.length)) return cpNextRound(cp.i + 1);
  }
  /* اعتماد نتيجة لعبة: مكاسب اللعبة + مكافأة الفوز (القيمة الأساسية × المضاعف) موزعة على المراكز (TFM_MODES.SHARES) */
  function cpGameDone(id, raw, w, cancelled, stand) {
    const sv = H.sv,
      cp = sv.cp;
    if (!cp || !cp.on || cp.st !== "play") return;
    const seats = SD();
    const game = cancelled ? ZZ() : gainOf(id, raw);
    const bonus = ZZ();
    let winners = [],
      nat0 = [],
      place = {};
    if (!cancelled) {
      const vals = seats.map((t) => +(raw || [])[t] || 0);
      const mx = Math.max(...vals);
      if (mx > 0) winners = seats.filter((t) => vals[t] === mx);
      const DV = window.TFM_MODES.split(seats, raw, stand);
      place = DV.pl;
      nat0 = seats.filter((t) => place[t] === 1);
      if (!nat0.length) nat0 = winners.slice();
      /* p120: اللعنة والتجميد والمضاعفة على كل مكسب اللعبة (كانت على جائزة الفوز بس، فتبان إنها ما تشتغل) */
      var cmul = cdMul(seats);
      const B = cdBonus(seats, winners, DV.sh, cpVal(cp), cp.mult || 1);
      winners = B.winners;
      B.bonus.forEach((v, t) => (bonus[t] = v));
      var cnotes = B.notes;
    }
    /* أثر الكروت (اللعنة/المضاعفة/أنت الفائز) يخص اللعبة اللي خلصت بس */
    if (cp.cd && cp.cd.on && !cancelled) (cp.cd.rf = {}), (cp.cd.rg = {}); /* لعبة انلغت؟ أثر الكرت يبقى للي بعدها وما يضيع */
    const hyp = cancelled ? { bon: ZZ(), nt: [] } : hyFinish(id, raw, place, nat0);
    if (cancelled && cp.hy) (cp.hy.pr = {}), (cp.hy.g = null);
    if (cmul)
      seats.forEach((t) => {
        const m = cmul[t];
        if (m === 1) return;
        if (game[t] > 0) game[t] = Math.round(game[t] * m);
        if (hyp.bon[t] > 0) hyp.bon[t] = Math.round(hyp.bon[t] * m);
      });
    const gain = seats.map((t) => (game[t] || 0) + (bonus[t] || 0) + (hyp.bon[t] || 0));
    if (cmul)
      seats.forEach((t) => {
        if (cmul[t] === 1) return;
        cnotes = cnotes || [];
        cnotes.push(cmul[t] === 0 ? `🧊 ${teamName(t)}: ما استلم أي شي من هاللعبة` : cmul[t] < 1 ? `😈 ${teamName(t)}: كل مكسبه بالنصف (${$m(gain[t])})` : `⚡ ${teamName(t)}: كل مكسبه ×${cmul[t]} (${$m(gain[t])})`);
      });
    const before = cp.tot.slice();
    seats.forEach((t) => {
      cp.tot[t] = Math.max(0, Math.round((cp.tot[t] || 0) + (gain[t] || 0)));
    });
    cp.res.push({ id, raw: (raw || []).slice(), gain, game, bonus, mult: cp.mult || 1, w: winners });
    cp.result = { gid: id, gain, game, bonus, pl: seats.map((t) => place[t] || 0), before, after: cp.tot.slice(), win: winners, mult: cp.mult || 1, last: cp.i >= cp.list.length - 1 ? 1 : 0, x: cancelled ? 1 : 0, cn: (!cancelled && cnotes) || [], hy: hyp.nt };
    log(`💰 نتيجة «${(NET.games[id] || {}).title || id}»: ${seats.map((t) => teamName(t) + " +$" + n(gain[t] || 0)).join(" · ")}`, "pts");
    const cw = cp.cd && cp.cd.on ? cdWinStart() : false;
    /* رحلة النجوم لها تتويجها الخاص: ما نعرض لوحة الجولة المعتادة بعدها */
    if (id === "star" && !cw && cp.result.last) return (cp.st = "result"), cpNextRound(cp.i + 1);
    cpPhase("result", cw ? 0 : MS.result);
  }
  /* ============================================================ CARDS (الكروت السرية)
     كل لاعب يطلع له كرتين قبل أول جولة ويختار واحد (نهائي). ولا كرت يتكرر بين اللاعبين، ولا يرجع كرت انستخدم.
     الاستخدام: مرة وحدة، قبل بداية اللعبة (شاشة اللعبة القادمة/العجلة/الشرح)، وتنتهي الصلاحية قبل آخر جولة.
     الهوست يختار: بدون كروت، مرة وحدة، كل جولتين، أو كل 3 جولات. مع التوزيع الجديد، واللي ما استخدم كرته يطلع له مع كرت جديد.
     كل الحسابات هنا عند الهوست وبشكل متزامن (ذري)، مع سجل معاملات، وبدون رصيد سالب.
  ============================================================ */
  const CDS = () => window.TFM_CARDS;
  const CD_EV_MS = 7000;
  function cdNew(len, on, every) {
    const ok = !!on && CDS() && len >= 4;
    /* ترقيم الأحداث يبدأ من الوقت: لو بدأ من صفر كل مسابقة، أجهزة اللاعبين تحسب كروت المسابقة الثانية «قديمة» وما تعرضها */
    const k0 = Math.floor(now() / 1000);
    return { on: ok, every: [0, 2, 3].includes(+every) ? +every : 2, hold: {}, rf: {}, frz: {}, pend: [], ev: null, evk: k0, tx: [], k: k0, op: {}, ph: "", q: [], no: {}, cur: null, wEnd: 0, qn: 0 };
  }
  function cdOn() {
    const cp = H.sv && H.sv.cp;
    return !!(cp && cp.on && cp.cd && cp.cd.on);
  }
  /* اللاعبين اللي لهم كروت: لاعبين بخانة (مو متفرجين) ولهم جهاز */
  const cdEligible = () => Object.values(H.sv.players).filter((p) => isSeat(p.side) && !p.manual);
  function cdShuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = rint(i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  /* كل لاعب: كرتين مختلفين بسحب موزون: القوي نادر، والمتوسط والضعيف يتكرر عادي.
     القوي ما يكون عند لاعبين بنفس الوقت، وما يطلع مرتين بالمسابقة، ولا اثنين أقوياء بيد وحدة. keep = كرته القديم اللي ما استخدمه */
  function cdDeal(cd, pid, side, keep) {
    const X = CDS(),
      busy = new Set();
    for (const q in cd.hold) if (q !== pid) (cd.hold[q].opts || []).concat(cd.hold[q].pick || []).forEach((c) => busy.add(c));
    (cd.keep || []).forEach((c) => busy.add(c));
    cd.seen = cd.seen || {};
    const out = keep ? [keep] : [];
    while (out.length < X.OPTS) {
      const hot = out.some(X.strong),
        L = X.ids.filter((c) => !out.includes(c) && !(X.strong(c) && (hot || busy.has(c) || cd.seen[c])));
      const W = L.map((c) => X.weight(c) * (busy.has(c) ? 0.5 : 1) * (out.some((o) => X.get(o).v === X.get(c).v) ? 0.45 : 1) * 100);
      let r = rint(Math.max(1, Math.round(W.reduce((a, b) => a + b, 0)))),
        k = 0;
      while (k < L.length - 1 && r >= W[k]) r -= W[k++];
      out.push(L[k]);
    }
    cdShuffle(out);
    out.forEach((c) => (cd.seen[c] = 1));
    cd.hold[pid] = { sd: side, opts: out, pick: 0, used: 0 };
    if (keep) cd.hold[pid].old = keep;
  }
  function cdSync() {
    const cd = H.sv.cp.cd;
    let ch = false;
    cdEligible().forEach((p) => {
      if (!cd.hold[p.pid]) {
        cdDeal(cd, p.pid, p.side);
        ch = true;
      } else if (cd.hold[p.pid].sd !== p.side) {
        cd.hold[p.pid].sd = p.side;
        ch = true;
      }
    });
    return ch;
  }
  function cdPickedAll() {
    const cd = H.sv.cp.cd;
    const ps = cdEligible();
    return ps.length > 0 && ps.every((p) => cd.hold[p.pid] && cd.hold[p.pid].pick);
  }
  function cdStart(i) {
    const cp = H.sv.cp,
      cd = cp.cd;
    cd.dealt = i || 0;
    if (i) {
      /* توزيع جديد: كرتين، وأولها كرتك القديم لو ما استخدمته */
      const old = cd.hold;
      const kp = (p) => (old[p.pid] && old[p.pid].pick && !old[p.pid].used && !old[p.pid].gone ? old[p.pid].pick : 0);
      cd.hold = {};
      cd.keep = cdEligible().map(kp).filter(Boolean);
      cdEligible().forEach((p) => cdDeal(cd, p.pid, p.side, kp(p)));
      cd.keep = [];
    }
    cdSync();
    log(i ? "🎴 توزيع كروت جديدة: كل لاعب يختار كرت من كرتين" : "🎴 توزيع الكروت السرية: كل لاعب يختار كرت واحد من كرتين", "sys");
    /* التوزيع الجديد له 30 ثانية عشان ما توقف المسابقة لو أحد غايب */
    cpPhase("cards", i ? 30000 : 0);
  }
  function cdPick(p, c) {
    const cd = H.sv.cp.cd,
      h = cd.hold[p.pid];
    if (!h) return "ما عندك كروت";
    if (h.pick) return "اخترت كرتك وما يتغير";
    c = c | 0;
    if (!h.opts.includes(c)) return "هذا الكرت مو من كروتك";
    h.pick = c;
    h.opts = [c];
    log(`🎴 ${p.name} اختار كرته السري`, "sys");
    return "";
  }
  /* الهوست ما ينتظر: اللي ما اختار ياخذ كرت عشوائي من خياراته */
  function cdForce() {
    const cd = H.sv.cp.cd;
    cdSync();
    cdEligible().forEach((p) => {
      const h = cd.hold[p.pid];
      if (h && !h.pick && h.opts.length) cdPick(p, h.opts[rint(h.opts.length)]);
    });
    cpNextRound(cd.dealt || 0);
  }
  /* نافذة الاستخدام: قبل آخر جولة */
  function cdExpired() {
    const cp = H.sv.cp;
    return cp.i >= CDS().lastUse(cp.list.length);
  }
  function cdWindow() {
    const cp = H.sv.cp;
    if (!cdOn() || cp.i < 0 || cdExpired()) return false;
    /* p48: وقت الكروت = مهلة 20 ثانية في شاشة نتيجة كل لعبة (ما عدا آخر جولة) */
    return cp.st === "result" && cp.cd.ph === "win";
  }
  /* هل بعد هاللعبة فيه مهلة كروت؟ */
  function cdRoundOk() {
    const cp = H.sv.cp;
    return cdOn() && cp.i >= 0 && cp.i < CDS().lastUse(cp.list.length);
  }
  /* اللي ينسأل «تستخدم كرتك؟»: عنده كرت (مو دفاعي) ما استخدمه ولا حجزه */
  function cdAskable(p) {
    const cd = H.sv.cp.cd,
      h = cd.hold[p.pid];
    const C = h && h.pick && CDS().get(h.pick);
    return !!(C && !h.used && !h.rsv && C.k !== "def" && pOnline(p.pid) && !cdLocked(p.side));
  }
  /* مقفول بكرت «قفل الكروت»؟ (المهلة الحالية واللي بعدها) */
  const cdLocked = (s) => {
    const cp = H.sv.cp,
      l = (cp.cd.lock || {})[s];
    return l != null && cp.i <= l;
  };
  const CDW = { win: 20000, more: 15000, ann: 5000, def: 15000, res: 6500 };
  /* فيه أحد فاتح كرته ويختار؟ ننتظره شوي بعد المهلة (كانت تقفل عليه والكرت يختفي من قدامه) */
  const cdChoosing = (t) => {
    const cd = H.sv.cp.cd;
    return t < cd.wEnd + CDW.more && cdEligible().some((p) => (cd.op || {})[p.pid] && cdAskable(p) && !cd.no[p.pid]);
  };
  /* بداية مهلة الكروت بعد إعلان النتائج */
  function cdWinStart() {
    const cd = H.sv.cp.cd;
    cd.q = [];
    cd.no = {};
    cd.cur = null;
    if (!cdRoundOk() || !cdEligible().some(cdAskable)) {
      cd.ph = "";
      return false;
    }
    cd.ph = "win";
    cd.op = {};
    cd.wEnd = now() + POD_MS + CDW.win; /* المهلة تبدأ بعد منصة نتيجة اللعبة */
    log("🎴 مهلة الكروت السرية: 20 ثانية", "sys");
    return true;
  }
  /* كل اللي ينسألون قرروا (استخدموا أو قالوا لا)؟ */
  function cdAllDecided() {
    const cd = H.sv.cp.cd;
    return !cdEligible().some((p) => cdAskable(p) && !cd.no[p.pid]);
  }
  /* «لا»: يحتفظ بكرته وما ينسأل مرة ثانية بهالجولة */
  function cdNo(p) {
    const cd = H.sv.cp.cd;
    if (cd.ph !== "win") return "";
    cd.no[p.pid] = 1;
    return "";
  }
  function cdOpen(p, on) {
    const cd = H.sv.cp.cd;
    if (cd.ph === "win") (cd.op = cd.op || {})[p.pid] = on ? 1 : 0;
    return "";
  }
  /* المواجهة التالية من الطابور: كل كرت ينحسب على الأرصدة وقت تنفيذه */
  function cdNextDuel() {
    const cp = H.sv.cp,
      cd = cp.cd;
    cd.cur = null;
    while (cd.q.length) {
      const R = cd.q.shift();
      const h = cd.hold[R.pid],
        p = H.sv.players[R.pid];
      if (!h || !h.rsv || h.used || h.pick !== (R.j ? CDS().JOKER : R.c)) {
        if (h) h.rsv = 0;
        continue;
      }
      const C = CDS().get(R.c);
      const seat = p && isSeat(p.side) ? p.side : R.seat;
      const tg = cdLocked(seat) ? "كرته انقفل بكرت «قفل الكروت» 🔒" : cdTargets(seat, R.c, R.t);
      if (typeof tg === "string") {
        /* تغيّرت الشروط: الكرت يرجع لصاحبه */
        h.rsv = 0;
        cdEv({ c: R.c, by: seat, bn: p ? p.name : "", bp: R.pid, tg: [], st: "done", msg: `↩️ انلغى «${C.n}» حق ${p ? p.name : ""}: ${tg}\nالكرت رجع لصاحبه` });
        cd.cur = { A: null, ph: "res", until: now() + 4500 };
        return;
      }
      h.rsv = 0;
      h.used = 1;
      h.at = cp.i;
      log(`🎴 ${p ? p.name : ""} استخدم «${C.n}»${tg.length && C.tg ? " على " + tg.map(teamName).join("، ") : ""}`, "sys");
      const def = {};
      if (C.k === "atk") tg.forEach((s) => s !== seat && cdDefenders(s, R.c).length && (def[s] = { ps: cdDefenders(s, R.c), r: 0 }));
      const A = { k: ++cd.k, c: R.c, j: R.j || 0, by: seat, pid: R.pid, tg, def, until: 0, dc: {} };
      const tgN = tg.filter((s) => s !== seat);
      cdEv({ c: R.c, by: seat, bn: p ? p.name : "", bp: R.pid, tg, j: R.j || 0, st: "ann", until: now() + CDW.ann, msg: `${p ? p.name : teamName(seat)} استخدم «${C.n}»${C.tg && tgN.length ? " على " + tgN.map(teamName).join("، ") : ""}` });
      cd.cur = { A, ph: "ann", until: now() + CDW.ann };
      return;
    }
    /* خلص الطابور */
    cd.ph = "done";
    cp.until = cp.auto !== false ? now() + 3000 : 0;
  }
  /* يمشّي مهلة الكروت والمواجهات (يُستدعى من مؤقت المحرك) */
  function cdRun() {
    const cp = H.sv.cp,
      cd = cp.cd;
    if (cp.st !== "result" || !cd || !cd.on) return false;
    const t = now();
    if (cd.ph === "win") {
      if ((t >= cd.wEnd + 700 && !cdChoosing(t)) || cdAllDecided()) {
        cd.ph = "run";
        cdNextDuel();
        mark(true);
      }
      return true;
    }
    if (cd.ph !== "run") return false;
    const X = cd.cur;
    if (!X) {
      cdNextDuel();
      mark(true);
      return true;
    }
    if (t < X.until) return true;
    if (X.ph === "ann") {
      const A = X.A;
      if (Object.keys(A.def).length) {
        A.until = t + CDW.def;
        cd.pend.push(A);
        X.ph = "def";
        X.until = A.until + 400;
        const C = CDS().get(A.c);
        cdEv({ c: A.c, by: A.by, bn: (H.sv.players[A.pid] || {}).name || "", bp: A.pid, tg: A.tg, j: A.j || 0, st: "wait", until: A.until, msg: `«${C.n}»: ننتظر رد المدافع` });
        SFX().reveal && SFX().reveal();
      } else {
        A.res = {};
        cdResolve(A);
        X.ph = "res";
        X.until = t + CDW.res;
      }
      mark(true);
      return true;
    }
    if (X.ph === "def") {
      /* المهلة خلصت بدون رد: الهجوم ينفذ */
      if (cd.pend.includes(X.A)) cdMaybe(X.A, true);
      return true;
    }
    if (X.ph === "res") {
      cdNextDuel();
      mark(true);
    }
    return true;
  }
  /* فيه أحد عنده كرت هجومي/دعم ما انستخدم؟ (عشان نطوّل شاشة النتيجة ونعطيهم وقت) */
  function cdAnyLive() {
    const cp = H.sv.cp,
      cd = cp.cd;
    if (!cd || !cd.on) return false;
    return cdEligible().some((p) => {
      const h = cd.hold[p.pid];
      const C = h && h.pick && CDS().get(h.pick);
      return C && !h.used && C.k !== "def";
    });
  }
  /* ---- الأموال ---- */
  function cdMove(from, to, amt, c) {
    const cp = H.sv.cp,
      cd = cp.cd;
    amt = Math.max(0, Math.min(Math.round(amt), cp.tot[from] || 0));
    if (!amt) return 0;
    cp.tot[from] = (cp.tot[from] || 0) - amt;
    cp.tot[to] = (cp.tot[to] || 0) + amt;
    cd.tx.push({ c, f: from, t: to, a: amt, at: now() });
    return amt;
  }
  function cdAdd(seat, amt, c) {
    const cp = H.sv.cp,
      cd = cp.cd;
    const before = cp.tot[seat] || 0;
    cp.tot[seat] = Math.max(0, Math.round(before + amt));
    const d = cp.tot[seat] - before;
    cd.tx.push({ c, f: d < 0 ? seat : -1, t: d >= 0 ? seat : -1, a: Math.abs(d), at: now() });
    return d;
  }
  const $m = (v) => "\u2066$" + Math.round(v).toLocaleString("en-US") + "\u2069";
  function cdEv(o) {
    const cd = H.sv.cp.cd;
    cd.ev = Object.assign({ k: ++cd.evk, at: now() }, o);
    if (cd.tx.length > 300) cd.tx.splice(0, cd.tx.length - 300);
  }
  /* اللاعبين اللي يقدرون يدافعون عن خانة: عندهم كرت دفاعي ما انستخدم، ومتصلين */
  function cdDefenders(seat, c) {
    const cd = H.sv.cp.cd;
    return Object.keys(cd.hold).filter((pid) => {
      const h = cd.hold[pid],
        p = H.sv.players[pid];
      return p && p.side === seat && !cdLocked(seat) && h.pick && !h.used && !h.rsv && (h.pick === CDS().JOKER ? c == null || CDS().canDef(9, c) : CDS().get(h.pick).k === "def" && (c == null || CDS().canDef(h.pick, c))) && pOnline(pid);
    });
  }
  const cd0 = () => H.sv.cp.cd;
  function cdTargets(seat, c, t) {
    const cp = H.sv.cp;
    const others = SD().filter((s) => s !== seat);
    if (c === 4) {
      const R = cpRank(cp.tot);
      if (!R.length || !(R[0].v > 0)) return "ما فيه متصدر برصيد";
      if (R[1] && R[1].v === R[0].v) return "فيه تعادل على الصدارة، ما فيه متصدر واحد";
      if (R[0].t === seat) return "أنت المتصدر! ما تقدر تستخدمه على نفسك";
      return [R[0].t];
    }
    if (c === 15) {
      const R = cpRank(cp.tot);
      if (!R.length || !(R[0].v > 0)) return "ما فيه متصدر برصيد";
      if (R[1] && R[1].v === R[0].v) return "فيه تعادل على الصدارة، ما فيه متصدر واحد";
      if (R[0].t === seat) return "أنت المتصدر! الضريبة بتكون عليك";
      return [R[0].t];
    }
    if (c === 21) {
      const me = cp.tot[seat] || 0;
      return SD().some((s) => (cp.tot[s] || 0) > me) ? [] : "ما فيه أحد فوقك تقفز له";
    }
    if (c === 16 || c === 17) return SD().slice();
    if (c === 6) return SD().slice();
    if (c === 12) return others;
    if (c === 13) {
      /* سحب كرت: لازم يكون عند الهدف كرت ما انستخدم، وإلا ما ينحرق الكرت */
      const has = (s) => Object.keys(cd0().hold).some((pid) => { const h = cd0().hold[pid], q = H.sv.players[pid]; return q && q.side === s && h.pick && !h.used; });
      if (MODE.md === "ind") {
        t = +t;
        if (!others.includes(t)) return "اختر لاعب تسحب كرته";
        return has(t) ? [t] : "هذا اللاعب ما عنده كرت تسحبه";
      }
      const ok = others.filter(has);
      return ok.length ? ok : "ما فيه أحد عنده كرت تسحبه";
    }
    if (CDS().get(c).tg) {
      if (MODE.md !== "ind") return others;
      t = +t;
      if (!others.includes(t)) return "اختر لاعب تستهدفه";
      return [t];
    }
    return [];
  }
  function cdUse(p, d) {
    const cp = H.sv.cp,
      cd = cp.cd;
    if (!cdOn()) return "الكروت مو شغالة بهالمسابقة";
    const h = cd.hold[p.pid];
    if (!h || !h.pick) return "ما عندك كرت";
    if (h.used) return "استخدمت كرتك قبل";
    if (cdExpired()) return "انتهت صلاحية الكروت";
    const C = CDS().get(h.pick);
    if (C.k === "def") return "هذا كرت دفاعي: يتفعل لما أحد يهجم عليك وبنسألك وقتها";
    if (!cdWindow()) return cd.ph === "run" ? "مهلة الكروت خلصت، الكروت تنعرض الحين" : "وقت استخدام الكروت: مهلة 20 ثانية بعد نتائج كل لعبة";
    const seat = p.side;
    if (!isSeat(seat)) return "أنت متفرج الحين";
    if (h.rsv) return "";
    if (cdLocked(seat)) return "كرتك مقفول 🔒 بكرت «قفل الكروت»";
    /* الجوكر: يصير الكرت اللي يختاره. الدفاعي يصير كرته ويبقى معه، وغيره ينفذ على طول */
    const jk = h.pick === CDS().JOKER;
    let c = h.pick;
    if (jk) {
      c = d && d.as | 0;
      const K = CDS().get(c);
      if (!K || c === CDS().JOKER) return "اختر الكرت اللي تبي قوته";
      if (K.k === "def") {
        h.pick = c;
        h.opts = [c];
        h.jk = 1;
        log(`🃏 ${p.name} استخدم الجوكر`, "sys");
        return `👑 الجوكر صار «${K.n}» ويتفعل لما أحد يهجم عليك`;
      }
    }
    const tg = cdTargets(seat, c, d && d.t);
    if (typeof tg === "string") return tg;
    /* p48: يُحجز الكرت بالطابور، وينعرض وينفذ بعد نهاية المهلة بالترتيب */
    h.rsv = 1;
    cd.q.push({ qid: ++cd.qn, pid: p.pid, seat, c, j: jk ? 1 : 0, t: d && d.t != null ? d.t : null, at: now() });
    log(`🎴 ${p.name} أكّد استخدام كرته (ينعرض بعد المهلة)`, "sys");
    return "";
  }
  /* رد المدافع: يستخدم كرته الدفاعي أو يرفض */
  function cdDefend(p, d) {
    const cd = H.sv.cp.cd;
    const A = cd.pend.find((x) => x.k === (d && d.k | 0));
    if (!A) return "انتهى وقت الرد";
    const s = p.side,
      D = A.def[s];
    if (!D || !D.ps.includes(p.pid) || D.r) return "";
    const h = cd.hold[p.pid];
    if (!h || h.used) return "";
    if (d.yes) {
      const as = h.pick === CDS().JOKER ? (d.as === 1 && CDS().canDef(1, A.c) ? 1 : 9) : h.pick;
      h.used = 1;
      h.at = H.sv.cp.i;
      D.r = as === 9 ? "blk" : "ref";
      D.who = p.pid;
      A.dc = A.dc || {};
      A.dc[s] = as;
      log(`${as === 9 ? "🛡️" : "↩️"} ${p.name} استخدم «${CDS().get(as).n}»${h.pick === CDS().JOKER ? " (الجوكر)" : ""}`, "sys");
    } else {
      D.no = D.no || [];
      if (!D.no.includes(p.pid)) D.no.push(p.pid);
      if (D.ps.every((x) => D.no.includes(x))) D.r = "none";
    }
    cdMaybe(A);
    return "";
  }
  function cdMaybe(A, force) {
    const cd = H.sv.cp.cd;
    if (!force && Object.values(A.def).some((D) => !D.r)) return;
    cd.pend = cd.pend.filter((x) => x !== A);
    const res = {};
    for (const s in A.def) res[s] = A.def[s].r && A.def[s].r !== "none" ? A.def[s].r : "";
    A.res = res;
    cdResolve(A);
    if (cd.cur && cd.cur.A === A) {
      cd.cur.ph = "res";
      cd.cur.until = now() + CDW.res;
    }
  }
  function cdTick() {
    const cp = H.sv.cp,
      cd = cp.cd;
    if (!cd || !cd.on) return;
    const t = now();
    cd.pend.slice().forEach((A) => t >= A.until && cdMaybe(A, true));
    if (cdSync()) mark(true);
  }
  /* تنفيذ أثر الكرت (كل شي هنا متزامن = ذري) */
  function cdResolve(A) {
    const cp = H.sv.cp,
      cd = cp.cd,
      C = CDS().get(A.c),
      by = A.by,
      c = A.c;
    const nm = teamName,
      res = A.res || {};
    const before = cp.tot.slice();
    const lines = [];
    const rf = (s) => (cd.rf[s] = cd.rf[s] || {});
    const defTxt = (s) => (res[s] === "blk" ? `🛡️ ${nm(s)} استخدم «الحماية» وصدّ الهجوم (ما تغيّر شي)` : `↩️ ${nm(s)} استخدم «رد الهجوم» وانعكس الهجوم على صاحبه`);
    if (c === 2 || c === 3) {
      const T = A.tg[0];
      const who = res[T] === "ref" ? by : res[T] === "blk" ? -1 : T;
      if (res[T]) lines.push(defTxt(T));
      if (who >= 0) {
        if (c === 2) {
          rf(who).curse = 1;
          lines.push(`😈 ${nm(who)}: كل مكسبه في اللعبة الجاية بالنصف`);
        } else {
          cd.frz[who] = 2;
          lines.push(`🧊 ${nm(who)}: ما يستلم أي شي من اللعبتين الجايتين`);
        }
      }
    } else if (c === 4) {
      const T = A.tg[0];
      if (res[T] === "blk") lines.push(defTxt(T));
      else {
        const [f, to] = res[T] === "ref" ? [by, T] : [T, by];
        if (res[T]) lines.push(defTxt(T));
        const cut = -cdAdd(f, -Math.round((cp.tot[f] || 0) * 0.3), c);
        void to;
        lines.push(`👑 انخصم 30% (${$m(cut)}) من رصيد ${nm(f)}`);
      }
    } else if (c === 5) {
      const T = A.tg[0];
      if (res[T]) lines.push(defTxt(T) + " (التبديل انلغى)");
      else {
        const a = cp.tot[by] || 0,
          b = cp.tot[T] || 0;
        cp.tot[by] = b;
        cp.tot[T] = a;
        cd.tx.push({ c, f: by, t: T, a: a, sw: b, at: now() });
        lines.push(`🔄 ${nm(by)} و${nm(T)} تبادلوا الأرصدة: ${$m(a)} ⇄ ${$m(b)}`);
      }
    } else if (c === 6) {
      const inn = SD().filter((s) => !res[s]);
      SD().forEach((s) => res[s] && lines.push(defTxt(s) + " (رصيده ما دخل التوزيع)"));
      if (inn.length > 1) {
        const pool = inn.reduce((a, s) => a + (cp.tot[s] || 0), 0);
        const share = Math.floor(pool / inn.length);
        let rem = pool - share * inn.length;
        inn.forEach((s) => (cp.tot[s] = share + (rem-- > 0 ? 1 : 0)));
        cd.tx.push({ c, eq: inn.slice(), a: pool, at: now() });
        lines.push(`⚖️ انجمع ${$m(pool)} وانقسم بالتساوي: ${$m(share)} لكل ${MODE.md === "ind" ? "لاعب" : "فريق"}`);
      } else lines.push("ما فيه أحد يتوزع معه");
    } else if (c === 7) {
      const T = A.tg[0];
      if (res[T] === "blk") lines.push(defTxt(T));
      else {
        const [f, to] = res[T] === "ref" ? [by, T] : [T, by];
        if (res[T]) lines.push(defTxt(T));
        const got = cdMove(f, to, (cp.tot[f] || 0) * 0.25, c);
        lines.push(`💸 ${nm(to)} سرق ${$m(got)} من ${nm(f)}`);
      }
    } else if (c === 12) {
      const snap = cp.tot.slice();
      let sum = 0;
      A.tg.forEach((T) => {
        if (res[T]) return;
        sum += cdMove(T, by, snap[T] * 0.1, c);
      });
      A.tg.forEach((T) => {
        if (!res[T]) return;
        lines.push(defTxt(T));
        if (res[T] === "ref") {
          const paid = cdMove(by, T, snap[by] * 0.1, c);
          lines.push(`↩️ ${nm(by)} دفع ${$m(paid)} لـ${nm(T)}`);
        }
      });
      lines.unshift(`🦹 ${nm(by)} سطا على المنافسين وجمع ${$m(sum)}`);
    } else if (c === 13) {
      A.tg.forEach((T) => res[T] && lines.push(res[T] === "blk" ? defTxt(T) : `↩️ ${nm(T)} رد الهجوم، وما انسحب أي كرت`));
      const pool = Object.keys(cd.hold).filter((pid) => {
        const h = cd.hold[pid],
          q = H.sv.players[pid];
        return pid !== A.pid && q && A.tg.includes(q.side) && !res[q.side] && h.pick && !h.used;
      });
      const mh = cd.hold[A.pid];
      if (pool.length && mh) {
        const v = pool[rint(pool.length)],
          vh = cd.hold[v],
          got = vh.pick;
        vh.used = 1;
        vh.gone = 1;
        vh.at = cp.i;
        mh.pick = got;
        mh.opts = [got];
        mh.used = 0;
        mh.drew = 1;
        const vp = H.sv.players[v],
          tp = H.sv.players[A.pid];
        mh.note = { k: cd.k, t: "got", c: got, who: vp ? clip(vp.name, 16) : "", late: cp.i + 1 >= CDS().lastUse(cp.list.length) ? 1 : 0 };
        vh.note = { k: cd.k, t: "lost", c: got, who: tp ? clip(tp.name, 16) : "" };
        lines.push(`🃏 ${nm(by)} سحب الكرت السري من ${vp ? vp.name : nm(vp ? vp.side : -1)}`);
      } else if (!Object.keys(res).some((s) => res[s])) lines.push("ما بقى كرت ينسحب");
    } else if (c === 14) {
      rf(by).ins = 1;
      lines.push(`☂️ ${nm(by)} مأمّن: لو طلع الأخير باللعبة الجاية ياخذ نصف جائزة الأول`);
    } else if (c === 15) {
      const T = A.tg[0];
      if (res[T]) lines.push(defTxt(T));
      if (res[T] === "ref") {
        const paid = cdMove(by, T, (cp.tot[by] || 0) * 0.15, c);
        lines.push(`🧾 ${nm(by)} دفع الضريبة بنفسه: ${$m(paid)} لـ${nm(T)}`);
      } else if (!res[T]) {
        const oth = SD().filter((s) => s !== T);
        const each = Math.floor(((cp.tot[T] || 0) * 0.15) / Math.max(1, oth.length));
        let sum = 0;
        oth.forEach((s) => (sum += cdMove(T, s, each, c)));
        lines.push(`🧾 المتصدر ${nm(T)} دفع ضريبة ${$m(sum)}، ووصل كل واحد من الباقين ${$m(each)}`);
      }
    } else if (c === 16) {
      cd.rg = Object.assign(cd.rg || {}, { rev: (cd.rg && cd.rg.rev ? 0 : 1) });
      lines.push(cd.rg.rev ? "🙃 جوائز اللعبة الجاية مقلوبة: الأخير ياخذ جائزة الأول، والأول ياخذ جائزة الأخير" : "🙃 انقلبت مرة ثانية! جوائز اللعبة الجاية رجعت طبيعية");
    } else if (c === 17) {
      cd.rg = Object.assign(cd.rg || {}, { gold: ((cd.rg && cd.rg.gold) || 1) * 2 });
      lines.push(`🌟 اللعبة الجاية جولة ذهبية: كل الجوائز ×${cd.rg.gold} للجميع`);
    } else if (c === 18) {
      rf(by).par = A.tg[0];
      lines.push(`🤝 ${nm(by)} صار شريك ${nm(A.tg[0])}: ياخذ مثل نصف جائزته باللعبة الجاية (و${nm(A.tg[0])} ما يخسر شي)`);
    } else if (c === 19) {
      rf(by).bet = 1;
      lines.push(`🎰 ${nm(by)} راهن على نفسه: لو فاز باللعبة الجاية يكسب ${$m(CDS().BET[0])} زيادة، ولو ما فاز يخسر ${$m(CDS().BET[1])}`);
    } else if (c === 20) {
      const T = A.tg[0];
      const who = res[T] === "ref" ? by : res[T] === "blk" ? -1 : T;
      if (res[T]) lines.push(defTxt(T));
      if (who >= 0) {
        cd.lock = Object.assign(cd.lock || {}, { [who]: cp.i + 1 });
        lines.push(`🔒 كرت ${nm(who)} مقفول هالمهلة واللي بعدها`);
      }
    } else if (c === 21) {
      const me = cp.tot[by] || 0;
      const up = SD().filter((s) => (cp.tot[s] || 0) > me).sort((a, b) => cp.tot[a] - cp.tot[b])[0];
      if (up != null) {
        const got = cdAdd(by, cp.tot[up] - me, c);
        lines.push(`🚀 ${nm(by)} قفز ${$m(got)} وتساوى مع ${nm(up)}`);
      }
    } else if (c === 22) {
      const me = cp.tot[by] || 0,
        up = rint(2) === 0;
      const d = cdAdd(by, up ? Math.max(1000, me * 0.5) : -me * 0.3, c);
      lines.push(up ? `🧭 المغامرة نجحت! ${nm(by)} كسب ${$m(d)}` : `🧭 المغامرة فشلت! ${nm(by)} خسر ${$m(-d)}`);
      A.luck = d || -1;
    } else if (c === 8) {
      rf(by).win = 1;
      lines.push(`🏆 ${nm(by)} ضمن الفوز في اللعبة الجاية`);
    } else if (c === 11) {
      rf(by).dbl = 1;
      lines.push(`⚡ كل مكسب ${nm(by)} في اللعبة الجاية ×2`);
    } else if (c === 10) {
      const L = CDS().LUCK,
        v = L[rint(L.length)];
      const d = cdAdd(by, v, c);
      lines.push(v > 0 ? `🎁 ${nm(by)} ربح ${$m(v)}!` : `💥 ${nm(by)} خسر ${$m(Math.abs(d))}${Math.abs(d) < Math.abs(v) ? ` (كان رصيده ${$m(-d)} بس)` : ""}`);
      A.luck = v;
    }
    const delta = SD().map((s) => Math.round((cp.tot[s] || 0) - (before[s] || 0)));
    const p = H.sv.players[A.pid];
    /* سجل الكروت: مين استخدم إيش وعلى مين وإيش صار (يشوفه الكل بشاشة النتيجة) */
    cd.hist = (cd.hist || []).concat({ i: cp.i, c, j: A.j || 0, by, bn: p ? p.name : nm(by), bp: A.pid, tg: A.tg.filter((s) => s !== by), msg: lines.join("\n"), d: delta }).slice(-24);
    cdEv({ c, by, bn: p ? p.name : "", bp: A.pid, tg: A.tg, j: A.j || 0, st: "done", msg: lines.join("\n"), d: delta, b: before.slice(), a: cp.tot.slice(), res, luck: A.luck, dc: Object.values(A.dc || {})[0] || 0 });
    log(`🎴 «${C.n}»: ${lines.join(" · ")}`.slice(0, 140), "pts");
    mark(true);
    emit("cp");
  }
  function cdMul(seats) {
    const cd = H.sv.cp.cd;
    if (!cd || !cd.on) return null;
    return seats.map((t) => {
      const r = cd.rf[t] || {};
      return cd.frz[t] > 0 ? 0 : (r.curse ? 0.5 : 1) * (r.dbl ? 2 : 1);
    });
  }
  /* معدّلات مكافأة الفوز من الكروت (تنحسب عند اعتماد نتيجة اللعبة) */
  function cdBonus(seats, winners, sh, prize0, mult) {
    const cp = H.sv.cp,
      cd = cp.cd,
      notes = [];
    const bonus = seats.map(() => 0);
    if (!cd || !cd.on) {
      seats.forEach((t) => (bonus[t] = Math.round(prize0 * mult * (sh[t] || 0))));
      return { bonus, winners, notes };
    }
    /* «أنت الفايز»: صاحبه ياخذ جائزة المركز الأول كاملة، والباقين يبقون بجوائزهم بدون أي خصم */
    const nat = winners.slice();
    const G = cd.rg || {};
    /* «قلب النتائج»: نفس الجوائز، بس بالعكس (المتعادلين ياخذون متوسط جوائزهم) */
    if (G.rev) {
      const ord = seats.slice().sort((a, b) => (sh[b] || 0) - (sh[a] || 0));
      const val = ord.map((t) => sh[t] || 0).reverse();
      const out = {};
      for (let i = 0; i < ord.length; ) {
        let j = i;
        while (j < ord.length && (sh[ord[j]] || 0) === (sh[ord[i]] || 0)) j++;
        const av = val.slice(i, j).reduce((a, b) => a + b, 0) / (j - i);
        for (let k = i; k < j; k++) out[ord[k]] = av;
        i = j;
      }
      if (nat.length) {
        sh = out;
        notes.push("🙃 قلب النتائج: الجوائز انعكست");
      }
    }
    const low = Math.min(...seats.map((t) => sh[t] || 0)),
      flat = seats.every((t) => (sh[t] || 0) === low);
    if (G.gold > 1) {
      prize0 *= G.gold;
      notes.push(`🌟 الجولة الذهبية: الجوائز ×${G.gold}`);
    }
    const forced = seats.filter((s) => cd.rf[s] && cd.rf[s].win);
    forced.forEach((s) => notes.push(`🏆 «أنت الفايز»: ${teamName(s)}`));
    winners = nat.concat(forced.filter((s) => !nat.includes(s)));
    const first = window.TFM_MODES.shares(seats.length)[0];
    seats.forEach((t) => {
      const r = cd.rf[t] || {};
      let part = forced.includes(t) ? Math.max(first, sh[t] || 0) : sh[t] || 0;
      if (r.ins && !flat && !forced.includes(t) && (sh[t] || 0) === low && part < first / 2) {
        part = first / 2;
        notes.push(`☂️ التأمين: ${teamName(t)} ياخذ نصف جائزة الأول`);
      }
      if (r.ins && (flat || (sh[t] || 0) !== low)) notes.push(`☂️ التأمين: ${teamName(t)} ما طلع الأخير، فما احتاجه`);
      if (!part) return;
      let v = prize0 * mult * part;
      if (r.curse) v *= 0.5;
      if (r.dbl) v *= 2;
      if (cd.frz[t] > 0) v = 0;
      bonus[t] = Math.round(v);
    });
    /* الشريك والرهان ينحسبون بعد ما تتحدد جوائز الكل */
    const base = bonus.slice();
    seats.forEach((t) => {
      const r = cd.rf[t] || {};
      if (r.par != null && !(cd.frz[t] > 0)) {
        const v = Math.round((base[r.par] || 0) / 2);
        bonus[t] += v;
        notes.push(`🤝 الشريك: ${teamName(t)} استلم ${$m(v)} من نجاح ${teamName(r.par)}`);
      }
      if (r.bet) {
        const w = winners.includes(t),
          B = CDS().BET;
        bonus[t] += w ? B[0] : -B[1];
        notes.push(w ? `🎰 الرهان: ${teamName(t)} كسب ${$m(B[0])}` : `🎰 الرهان: ${teamName(t)} خسر ${$m(B[1])}`);
      }
    });
    /* التجميد يمشي جولتين سواء فاز أو لا */
    Object.keys(cd.frz).forEach((s) => {
      cd.frz[s] = (cd.frz[s] | 0) - 1;
      if (cd.frz[s] <= 0) delete cd.frz[s];
    });
    return { bonus, winners, notes };
  }
  /* تأثيرات الكروت الشغالة على اللعبة الجاية (كلها انكشفت للجميع وقت استخدامها) */
  function cdFx() {
    const cp = H.sv.cp,
      cd = cp.cd,
      o = [];
    const G = cd.rg || {};
    if (G.gold > 1) o.push({ c: 17, t: -1, x: `جولة ذهبية: كل الجوائز ×${G.gold}` });
    if (G.rev) o.push({ c: 16, t: -1, x: "الجوائز مقلوبة: الأخير ياخذ جائزة الأول" });
    const V = H.sv.vt;
    const list = V ? Array.from({ length: V.n }, (_, i) => i) : SD();
    const seatNm = (s) => {
      if (!V) return "";
      const pid = Object.keys(V.map).find((k) => V.map[k] === s);
      return pid && H.sv.players[pid] ? clip(H.sv.players[pid].name, 16) : "";
    };
    list.forEach((s) => {
      const r = cd.rf[s] || {},
        n0 = o.length;
      if (r.win) o.push({ c: 8, t: s, x: "ضامن جائزة الأول" });
      if (r.dbl) o.push({ c: 11, t: s, x: "جائزته ×2" });
      if (r.curse) o.push({ c: 2, t: s, x: "جائزته بالنصف" });
      if (cd.frz[s] > 0) o.push({ c: 3, t: s, x: "مجمّد: ما يستلم جائزته" });
      if (r.ins) o.push({ c: 14, t: s, x: "مأمّن لو طلع الأخير" });
      if (r.par != null) o.push({ c: 18, t: s, x: `شريك ${teamName(r.par)}` });
      if (r.bet) o.push({ c: 19, t: s, x: "مراهن على فوزه" });
      if (V) for (let i = n0; i < o.length; i++) o[i].nm = seatNm(s);
    });
    return o;
  }
  /* ما يشوفه الكل: حالة عامة بدون أي تفاصيل عن كروت أحد */
  function cdPub() {
    const cp = H.sv.cp,
      cd = cp.cd;
    if (!cd || !cd.on) return null;
    const ps = cdEligible();
    const L = cp.list.length,
      last = CDS().lastUse(L);
    const o = {
      on: 1,
      need: ps.length,
      ok: ps.filter((p) => cd.hold[p.pid] && cd.hold[p.pid].pick).length,
      st: ps.map((p) => ({ pid: p.pid, nm: clip(p.name, 16), sd: p.side, av: p.av || "", ok: cd.hold[p.pid] && cd.hold[p.pid].pick ? 1 : 0, u: cd.hold[p.pid] && cd.hold[p.pid].used ? 1 : 0 })),
      last,
      re: cd.dealt || 0,
      exp: cp.i >= last ? 1 : 0,
      win: cdWindow() ? 1 : 0,
      pend: cd.pend.length ? 1 : 0,
      ph: cp.st === "result" ? cd.ph || "" : "",
      wEnd: cd.wEnd || 0,
      qn: cd.q.length,
      cur: cd.cur ? { ph: cd.cur.ph, until: cd.cur.until } : null,
      hist: (cd.hist || []).slice(-12),
      fx: cdFx(),
    };
    if (cd.ev && now() - cd.ev.at < CD_EV_MS + 60000) o.ev = Object.assign({}, cd.ev);
    return o;
  }
  /* الأثر المتوقع على المستهدف قبل ما يقرر يدافع */
  function cdPreview(A, T) {
    const tot = H.sv.cp.tot,
      me = tot[T] || 0;
    const c = A.c;
    if (c === 7) return { amt: -Math.round(me * 0.25), fx: "25% من رصيدك الحالي" };
    if (c === 12) return { amt: -Math.round(me * 0.1), fx: "10% من رصيدك الحالي" };
    if (c === 4) return { amt: -Math.round(me * 0.3), fx: "30% من رصيدك" };
    if (c === 15) return { amt: -Math.round(me * 0.15), fx: "ضريبة 15% من رصيدك تتوزع على الباقين" };
    if (c === 20) return { amt: null, fx: "كرتك ينقفل هالمهلة واللي بعدها" };
    if (c === 13) return { amt: null, fx: "ممكن ينسحب كرتك السري" };
    if (c === 5) return { amt: Math.round((tot[A.by] || 0) - me), fx: `رصيدك يتبدل مع رصيد المهاجم (${$m(tot[A.by] || 0)})` };
    if (c === 6) {
      const sum = SD().reduce((a, s) => a + (tot[s] || 0), 0);
      return { amt: Math.floor(sum / SD().length) - me, fx: "كل الأرصدة تنجمع وتنقسم بالتساوي" };
    }
    if (c === 2) return { amt: null, fx: "مكافأتك في الجولة القادمة تصير النصف" };
    if (c === 3) return { amt: null, fx: "ما تستلم مكافآتك في الجولتين القادمتين" };
    return { amt: null, fx: "" };
  }
  /* ما يشوفه صاحب الكروت فقط */
  function cdMine(p) {
    if (!cdOn()) return null;
    const cp = H.sv.cp,
      cd = cp.cd,
      h = cd.hold[p.pid];
    if (!h) return null;
    const o = { rsv: h.rsv ? 1 : 0, no: cd.no && cd.no[p.pid] ? 1 : 0, opts: h.opts.slice(), old: h.old || 0, pick: h.pick || 0, used: h.used ? 1 : 0, lock: cdLocked(p.side) ? 1 : 0, gone: h.gone ? 1 : 0, drew: h.drew ? 1 : 0, note: h.note || null, left: Math.max(0, CDS().lastUse(cp.list.length) - Math.max(0, cp.i)) };
    const A = cd.pend.find((x) => x.def[p.side] && x.def[p.side].ps.includes(p.pid) && !x.def[p.side].r && !(x.def[p.side].no || []).includes(p.pid));
    if (A && !h.used) o.def = Object.assign({ k: A.k, c: A.c, by: teamName(A.by), bn: (H.sv.players[A.pid] || {}).name || "", bp: A.pid, until: A.until, mine: h.pick }, cdPreview(A, p.side));
    return o;
  }
  /* ---- host commands ---- */
  const CP = {
    setTeams(names) {
      const sv = H.sv;
      sv.teams = [0, 1].map((i) => clip((names || [])[i] || "", 24) || TEAM0[i]);
      mark(true);
      emit("roster");
    },
    setOpt(id, o) {
      const cp = H.sv.cp;
      cp.opt = cp.opt || {};
      cp.opt[id] = Object.assign({}, cp.opt[id] || {}, o || {});
      mark();
    },
    /* list = ألعاب الجولات بالترتيب (تقدر تتكرر) */
    start(list, o) {
      const sv = H.sv;
      o = o || {};
      list = (list || []).filter((id) => NET.games[id]);
      if (!list.length) return "اختر لعبة وحدة على الأقل";
      if (sv.game) A.endGame();
      vtOff();
      /* الفردي: نرتب المقاعد بدون فراغات (كل لاعب يبقى بلونه طول المسابقة) */
      if (sv.mode === "ind") {
        Object.values(sv.players)
          .filter((p) => isSeat(p.side))
          .sort((a, b) => a.side - b.side)
          .forEach((p, i) => (p.side = i));
        sv.gn = 0;
      }
      const cp = sv.cp;
      const keep = { opt: cp.opt || {} };
      Object.assign(cp, cpNew(), keep);
      cp.on = true;
      cp.list = list;
      cp.n = sv.mode === "ind" ? Math.max(2, Object.values(sv.players).filter((p) => isSeat(p.side)).length) : 2;
      hostMode();
      cp.tot = ZZ();
      cp.base = Math.max(0, Math.round(+o.base || 8000));
      /* قيمة مكافأة كل لعبة (لو الهوست حدد قيمة خاصة للعبة، وإلا القيمة العامة) */
      const vals = o.vals && typeof o.vals === "object" ? o.vals : {};
      cp.vals = list.map((id) => (+vals[id] > 0 ? Math.round(+vals[id]) : cp.base));
      cp.wheel = o.wheel !== false;
      cp.auto = o.auto !== false;
      cp.cd = cdNew(list.length, o.cards !== false && o.cards !== "off", o.cards);
      sv.part = {};
      log(`🚀 بدأت المسابقة: ${n(list.length)} جولات`, "sys");
      cpPhase("money", MS.money);
      return "";
    },
    /* الهوست يتخطى الانتظار في أي شاشة بين الجولات */
    now() {
      const cp = H.sv.cp,
        I = cp.intro;
      if (cp.st === "money") return cp.cd && cp.cd.on ? cdStart() : cpNextRound(0), "";
      if (cp.st === "cards") return cdForce(), "";
      if (cp.st === "next") return cpWheel(), "";
      if (cp.st === "result") {
        if (cp.cd && cp.cd.on && (cp.cd.ph === "win" || cp.cd.ph === "run")) return "انتظر لين تنحسم الكروت";
        return cpNextRound(cp.i + 1), "";
      }
      if (cp.st !== "intro" || !I) return "";
      if (I.ph === "guide") cpLineup(I);
      else if (I.ph === "draw") {
        I.ph = "go";
        I.t0 = now();
        I.until = now() + MS.go;
      } else if (I.ph === "wait") {
        const pre = prepLineup(I.gid);
        if (pre.st === "lock") return pre.why || "عدد اللاعبين ما يناسب";
        if (!I.lu) cpLineup(I);
        else cpLaunch(I);
      } else if (I.ph === "go") return cpLaunch(I), "";
      mark(true);
      emit("cp");
      return "";
    },
    /* تخطي الجولة الحالية بدون مكافأة */
    skip() {
      const cp = H.sv.cp;
      if (!cp.on) return;
      log("⏭ الهوست تخطّى الجولة", "sys");
      if (cp.st === "play") {
        if (H.sv.game) A.endGame();
        cpGameDone(cp.list[cp.i], ZZ(), -1, true);
        return;
      }
      if (cp.st === "result" && cp.cd && cp.cd.on && (cp.cd.ph === "win" || cp.cd.ph === "run")) return "انتظر لين تنحسم الكروت";
      cpNextRound(cp.i + 1);
    },
    /* الجولة التالية مباشرة: أثناء اللعب = اعتماد النتيجة الحالية */
    next() {
      const cp = H.sv.cp;
      if (cp.st === "play" && H.sv.game) return A.approve();
      if (cp.st === "result") {
        if (cp.cd && cp.cd.on && (cp.cd.ph === "win" || cp.cd.ph === "run")) return "انتظر لين تنحسم الكروت";
        return cpNextRound(cp.i + 1);
      }
      return CP.now();
    },
    /* إعادة اللعبة من أولها (المكافأة ما تنحسب إلا مرة وحدة عند الاعتماد) */
    redo() {
      const sv = H.sv,
        cp = sv.cp;
      if (cp.st !== "play") return "ما فيه لعبة شغالة";
      const id = cp.list[cp.i];
      if (sv.game) A.endGame();
      const t = now();
      cp.intro = { gid: id, ph: "go", t0: t, until: t + MS.go, rd: [] };
      const pre = prepLineup(id);
      if (pre.st !== "lock") {
        cp.intro.lu = pre.lu;
        cp.intro.lab = pre.label || "";
      }
      log("↺ الهوست أعاد اللعبة من البداية", "sys");
      cpPhase("intro", 0);
      return "";
    },
    finish() {
      if (H.sv.cp.on) cpFinal();
    },
    adjust(t, d) {
      const cp = H.sv.cp;
      if (!cp.on || !isSeat(t) || H.sv.vt) return;
      d = Math.round(+d || 0);
      cp.tot[t] = Math.max(0, (cp.tot[t] || 0) + d);
      cp.adj.push({ t, d, at: now() });
      log(`الهوست ${d >= 0 ? "أضاف" : "خصم"} $${n(Math.abs(d))} ${d >= 0 ? "لـ" : "من"} ${teamName(t)}`, "pts");
      mark(true);
      emit("cp");
    },
    auto(on) {
      const cp = H.sv.cp;
      cp.auto = !!on;
      if (cp.st === "result" && on) cp.until = now() + 4000;
      mark(true);
      emit("cp");
    },
    reset() {
      const sv = H.sv;
      if (sv.game) A.endGame();
      vtOff();
      const opt = sv.cp.opt || {};
      sv.cp = cpNew();
      sv.cp.opt = opt;
      sv.score = ZZ();
      log("رجعنا لغرفة اللعبة", "sys");
      mark(true);
      emit("cp");
    },
    /* إعدادات الغرفة: نوع اللعب وعدد اللاعبين */
    config(c) {
      const sv = H.sv;
      if (sv.cp && sv.cp.on) return "ما تتغير بعد بداية المسابقة";
      const md = c.md === "ind" ? "ind" : "team";
      sv.cfg = { md, n: Math.max(2, Math.min(IND_MAX, c.n | 0 || 4)), cap: [0, 1].map((t) => Math.max(1, Math.min(3, ((c.cap || [])[t] | 0) || 3))), pre: ["1v1", "3p", "4p", "6p", "2v2", "3v3"].includes(c.pre) ? c.pre : "" };
      if ((sv.mode || "team") !== md) NET.setMode(md);
      /* تصغير العدد (مثلًا من 3 لاعبين إلى 1 ضد 1): الزايدين يصيرون متفرجين، وتقدر ترجعهم من قائمة اللاعبين */
      const ps = Object.values(sv.players).sort((a, b) => a.ord - b.ord);
      if (md === "ind") ps.forEach((p) => isSeat(p.side) && p.side >= sv.cfg.n && (p.side = "s"));
      else
        [0, 1].forEach((t) =>
          ps
            .filter((p) => p.side === t)
            .slice(sv.cfg.cap[t])
            .forEach((p) => (p.side = "s")),
        );
      mark(true);
      emit("roster");
      return "";
    },
  };
  NET.CP = CP;
  NET.gainOf = gainOf;
  /* كم بياخذ كل طرف لو انعتمدت النتيجة الحين (بدون كروت) */
  NET.gainPreview = (id, stand) => {
    const sv = H.sv,
      cp = sv && sv.cp;
    if (!cp || !cp.on) return null;
    const raw = sv.score.slice();
    if (sv.vt) {
      const R = vtSpread(raw),
        S = R.map((_, i) => i),
        q = window.TFM_MODES.split(S, R).sh,
        of = (t) => S.find((i) => Object.keys(sv.vt.map).some((pid) => sv.vt.map[pid] === i && sv.players[pid] && sv.players[pid].side === t)),
        G2 = gainOf(id, raw);
      return SD().map((t) => (G2[t] || 0) + Math.round(cpVal(cp) * (cp.mult || 1) * (q[of(t)] || 0)));
    }
    const sh = window.TFM_MODES.split(SD(), raw, stand).sh,
      g = gainOf(id, raw);
    return SD().map((t) => (g[t] || 0) + Math.round(cpVal(cp) * (cp.mult || 1) * (sh[t] || 0)));
  };
  NET.rank = cpRank;
  NET.WHEEL = WHEEL;
  /* رصيد كل جهة (للألعاب اللي تخصم رسوم) */
  window.TFH_BAL = () => {
    try {
      const cp = H.sv && H.sv.cp;
      return cp && cp.on ? cp.tot.slice() : null;
    } catch (e) {
      return null;
    }
  };
  /* ===== تشغيل اللعبة تلقائيًا: نفس منطق r141 (يضغط أزرار التقدم بعد مهلة، حارس التعليق، اعتماد النتيجة في النهاية) ===== */
  const AP = { key: "", t: 0, overAt: 0 };
  const AP_SKIP = new Set(["hold", "redo", "oral", "run", "stop", "swap", "skip", "skipq", "force", "forcewalk", "forcesteal", "forceacc", "pass", "revall", "replay", "endvid", "auto", "mode", "dur", "end", "back", "plus", "unoral"]);
  const WD_MS = 75000,
    WD_OK = new Set(["pass", "skip", "skipq", "force", "forceacc", "forcesteal", "forcewalk", "endvid", "close", "give"]);
  const AP_DWELL = { again: 5000, qauto: 20000, next: 4500, nextq: 4500, nextr: 4500, nextc: 4500, fin: 5000, ok: 4000, reveal: 2000, play: 2500, start: 2000, go: 2500, memo: 3500, draw: 3500, walk: 2500, hold: 5000, endmemo: 999999 };
  const stripTags = (h) =>
    String(h || "")
      .replace(/<br\s*\/?>/g, " ")
      .replace(/<[^>]+>/g, "")
      .replace(/&nbsp;/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  function apOn() {
    const cp = H.sv && H.sv.cp;
    return !!(cp && cp.on && cp.st === "play");
  }
  function apTick() {
    if (!H.sv) return;
    const sv = H.sv;
    const g = sv.game,
      m = curMod();
    if (!g || !m || sv.paused || !apOn()) return;
    /* r87: «end» بين جولات لعبة فيها أكثر من جولة (مثل زراعة الألغام) مو نهاية اللعبة */ const over =
      g.ph === "over" ||
      g.ph === "final" ||
      (g.ph === "end" && !(Array.isArray(g.rounds) && typeof g.r === "number" && g.r < g.rounds.length - 1) && !(g.res && g.res.more));
    if (over) {
      if (!AP.overAt) AP.overAt = now();
      if (now() - AP.overAt > (sv.starHold ? 1800 : g.id === "star" ? 14000 : g.ph === "final" ? 9000 : 5000)) {
        AP.overAt = 0;
        A.approve();
      }
      return;
    }
    AP.overAt = 0;
    if (g._st && !g._ap1) {
      const ps = Object.values(sv.players).filter((p) => isSeat(p.side) && !p.manual && pOnline(p.pid) && !benched(p));
      const all = ps.every((p) => g._got && g._got[p.pid]);
      if (!all && now() - g._st < 25000) return;
    }
    /* اللاعبين اللي ما اختارتهم القرعة ما ننتظرهم أبد */
    let hv = null;
    try {
      hv = m.view(g, { role: "host" }, ctx);
    } catch (e) {
      return;
    }
    /* حارس التعليق: اللعبة ما تحركت 75 ثانية (لاعب غايب أو ما جاوب) = نضغط زر التخطي المتاح عشان المسابقة ما توقف */
    /* لعبة بوقت مفتوح (مثل ميمها ∞): ما نتدخل، الهوست هو اللي ينهي */
    if (hv && hv.hold) {
      AP.sigT = now();
      AP.key = "";
      return;
    }
    {
      let sig = "";
      try {
        sig = JSON.stringify(g);
      } catch (e) {}
      if (AP.wdG !== g._k) {
        AP.wdG = g._k;
        AP.wdN = 0;
        AP.wdSig = "";
      }
      if (AP.sig !== sig) {
        if (sig !== AP.wdSig) AP.wdN = 0;
        AP.sig = sig;
        AP.sigT = now();
      } else if (now() - AP.sigT > WD_MS) {
        AP.sigT = now();
        /* تخطّينا 4 مرات وما أحد تفاعل: اللعبة تنعتمد بنتيجتها الحالية والمسابقة تكمل */
        if (AP.wdN >= 4) {
          log("⏱️ ما فيه تفاعل من اللاعبين: انعتمدت اللعبة بنتيجتها الحالية", "sys");
          AP.wdN = 0;
          A.approve();
          return;
        }
        const w = ((hv && hv.ctl) || []).find((x) => x && !x.off && WD_OK.has(x.c));
        if (w) {
          const r = A.ctl(w.c, w.d);
          AP.wdN++;
          try {
            AP.wdSig = JSON.stringify(H.sv.game);
          } catch (e) {}
          log(
            `⏱️ ما صار شي من ${n(WD_MS / 1000)} ثانية: «${stripTags(w.t)}» تلقائيًا${typeof r === "string" && r ? " (" + r + ")" : ""}`,
            "sys",
          );
        } else {
          AP.wdN++;
        }
      }
    }
    const b = ((hv && hv.ctl) || []).find((x) => x && !x.ghost && !x.off && !x.manual && !AP_SKIP.has(x.c));
    if (!b) {
      AP.key = "";
      return;
    }
    const key = g.ph + "|" + b.c + "|" + JSON.stringify(b.d == null ? "" : b.d) + "|" + (g.rn != null ? g.rn : g.r != null ? g.r : "");
    if (AP.key !== key) {
      AP.key = key;
      AP.t = now();
      return;
    }
    if (now() - AP.t >= (AP_DWELL[b.c] || 5000)) {
      AP.key = "";
      g._ap1 = 1;
      const r = A.ctl(b.c, b.d);
      if (typeof r === "string" && r) ctx.log("تلقائي: " + r, "sys");
    }
  }
  NET.apTick = apTick;
  function tickGame() {
    const m = curMod(),
      g = H.sv && H.sv.game;
    if (!m || !g || !m.tick || H.sv.paused) return;
    try {
      if (m.tick(g, ctx)) mark();
    } catch (e) {
      console.error(e);
    }
  }
  /* ---------------- host commands (admin) ---------------- */
  const A = {
    pause(v) {
      const sv = H.sv;
      if (!!v !== !!sv.paused) {
        if (v) sv.pzAt = now();
        else {
          sv.pz = (sv.pz || 0) + (sv.pzAt ? now() - sv.pzAt : 0);
          sv.pzAt = 0;
        }
      }
      H.sv.paused = !!v;
      log(v ? "الهوست أوقف اللعب مؤقتًا" : "الهوست استأنف اللعب", "sys");
      const g = H.sv.game;
      const m = curMod();
      if (m && g && m.onPause) m.onPause(g, !!v, ctx);
      mark();
    },
    pts(t, d, why) {
      ctx.add(t, d, why || "تعديل يدوي من الهوست");
      mark();
    },
    setPts(t, v) {
      const sv = H.sv;
      const old = sv.score[t];
      v = Math.round(+v);
      if (!isFinite(v)) return;
      sv.score[t] = v;
      log(`الهوست عدّل مجموع ${teamName(t)} من ${n(old)} إلى ${n(v)}`, "pts");
      mark();
    },
    move(pid, side) {
      const p = H.sv.players[pid];
      if (!p) return;
      if (H.sv.mode === "ind" && isSeat(side)) {
        const occ = Object.values(H.sv.players).find((q) => q.side === side && q.pid !== pid);
        if (occ || side >= IND_MAX) side = freeSeat();
        if (side === "s") {
          flash("كل الخانات مليانة");
          return;
        }
        if (H.sv.game && side >= (H.sv.gn || MODE.n)) {
          flash("اللعبة شغالة: يدخل بعد ما تخلص");
          return;
        }
      }
      p.side = side;
      log(`${p.name} انتقل إلى ${sideName(side)}`, "sys");
      mark(true);
    },
    kick(pid) {
      const sv = H.sv,
        p = sv.players[pid];
      if (!p) return;
      for (const c in sv.cids)
        if (sv.cids[c].pid === pid) {
          sv.banned[c] = now();
          delete sv.cids[c];
        }
      delete sv.players[pid];
      log(`الهوست طرد ${p.name}`, "sys");
      const g = sv.game,
        m = curMod();
      if (m && g && m.onKick) m.onKick(g, pid, ctx);
      mark(true);
    },
    addManual(name, side) {
      const sv = H.sv;
      const nm = clip(name, 16);
      if (!nm) return "اكتب الاسم";
      if (Object.values(sv.players).some((p) => normName(p.name) === normName(nm))) return "الاسم موجود";
      const p = { pid: rid(8), name: nm, side, ord: ++sv.ord, manual: true };
      sv.players[p.pid] = p;
      log(`الهوست أضاف ${nm} إلى ${sideName(side)} (ينتظر دخوله بنفس الاسم)`, "sys");
      mark(true);
    },
    startGame(id, opt) {
      const m = NET.games[id];
      if (!m) return "اللعبة غير موجودة";
      const sv = H.sv;
      if (sv.game && sv.game.id === id) return "اللعبة شغالة";
      let pre = prepLineup(id);
      if (pre.st !== "lock" && pre.vt && vtOn()) {
        H.forceLu = null;
        pre = prepLineup(id);
      }
      if (pre.st === "lock") {
        vtOff();
        return pre.why;
      }
      sv.lu = {};
      SD().forEach((t) => {
        sv.lu[t] = (pre.lu[t] || []).slice();
      });
      const chk = m.check ? m.check(ctx, opt || {}) : "";
      if (chk) {
        sv.lu = null;
        vtOff();
        return chk;
      }
      SD().forEach((t) =>
        (sv.lu[t] || []).forEach((pid) => {
          sv.part[pid] = (sv.part[pid] | 0) + 1;
        }),
      );
      sv.plu = SD().flatMap((t) => sv.lu[t] || []);
      sv.game = m.init(ctx, opt || {});
      sv.game.id = id;
      sv.game._k = rid(6);
      sv.game._st = now();
      sv.game._got = {};
      sv.game._gd = 1;
      sv.game._ap1 = 1;
      sv.gn = sv.mode === "ind" ? MODE.n : 0;
      sv.score = ZZ();
      sv.keys = {};
      sv.paused = false;
      sv.pz = 0;
      sv.pzAt = 0;
      log(`بدأت لعبة «${m.title}»`, "sys");
      mark(true);
    },
    endGame() {
      const sv = H.sv;
      blobClear();
      if (!sv.game) return;
      log("الهوست أنهى اللعبة", "sys");
      sv.game = null;
      sv.lu = null;
      sv.gn = 0;
      vtOff();
      mark(true);
    },
    ctl(cmd, d) {
      const m = curMod(),
        g = H.sv.game;
      if (!m || !g) return;
      if (H.sv.paused && cmd !== "force") return "استأنف اللعب أول";
      let r;
      try {
        r = m.ctl(g, cmd, d, ctx);
      } catch (e) {
        console.error(e);
        r = "صار خطأ";
      }
      if (r === true) rotateRep(g, cmd);
      mark();
      return r;
    },
    approve() {
      const sv = H.sv,
        g = sv.game;
      if (!g) return;
      const sc = sv.score.slice(),
        mx = Math.max(...sc),
        top = sc.map((v, i) => (v === mx ? i : -1)).filter((i) => i >= 0);
      const w = top.length === 1 ? top[0] : -1;
      sv.hist.push({ id: g.id, t: (NET.games[g.id] || {}).title, sc, w, at: now() });
      log(`اعتمد الهوست النتيجة: ${sc.map((v, i) => teamName(i) + " " + n(v)).join(" · ")}`, "sys");
      /* ترتيب إضافي من اللعبة نفسها لو تسجل الفائز بس */
      let stand = null;
      try {
        const m = NET.games[g.id];
        stand = m && m.standing ? m.standing(g) : null;
      } catch (e) {
        console.error(e);
      }
      H.lastG = g;
      let raw = sc,
        ww = w;
      if (sv.vt) {
        raw = vtSpread(sc);
        if (stand) stand = vtSpread([0, 1].map((t) => (stand[t] == null ? -1e9 : stand[t])));
        ww = -1;
      }
      sv.game = null;
      sv.lu = null;
      sv.gn = 0;
      vtOff();
      blobClear();
      mark(true);
      try {
        cpGameDone(g.id, raw, ww, false, stand);
      } catch (e) {
        console.error(e);
      }
    },
  };
  NET.A = A;  const SFX0 = new Proxy({}, { get: () => () => {} });
  function viewApi(who, p) {
    const nm = p ? p.name : "";
    const ro = () => flash(p ? `تشاهد شاشة ${nm} فقط، التحكم من جهازه` : "هذي شاشة مشاهدة فقط");
    return {
      role: who.role === "player" ? "player" : "spec",
      side: who.side,
      me: p ? p.pid : null,
      myName: nm,
      host: false,
      view: true,
      send: ro,
      ctl: ro,
      now: gnow,
      teamName,
      name: (pid) => ctx.pname(pid),
      sfx: SFX0,
      flash,
      disp: false,
    };
  }
  function hostApi(who) {
    return {
      role: who.role,
      side: who.side,
      me: null,
      host: true,
      send: () => {},
      ctl: (c, d) => {
        const r = A.ctl(c, d);
        if (typeof r === "string") flash(r);
      },
      now: gnow,
      teamName,
      name: (pid) => ctx.pname(pid),
      sfx: SFX(),
      flash,
      disp: H.disp,
    };
  }
  function flash(txt) {
    emit("toast", String(txt || ""));
  }
  NET.flash = flash;  /* ============================================================ CLIENT */
  const C = {
    code: "",
    cid: "",
    hk: null,
    hpub: "",
    key: null,
    seq: 0,
    hs: "",
    s: 0,
    view: null,
    persp: LS.get("tfm-persp", "n"),
    off: null,
    offs: [],
    pend: [],
    g: null,
    nm: "",
    sd: null,
    hostAt: 0,
    lastToast: "",
  };
  /* ساعة الهوست عند اللاعب: أفضل قياس بآخر نص دقيقة، وأي تعديل يصير بالتدريج
     (كانت تنط مع كل تذبذب بالنت، فتقفز معها أماكن اللاعبين) */
  function clock(hostNow) {
    const t = Date.now(),
      d = hostNow - t,
      k = Math.floor(t / 1000),
      L = C.offs,
      l = L[L.length - 1];
    if (l && l[0] === k) l[1] = Math.max(l[1], d);
    else L.push([k, d]);
    while (L.length && k - L[0][0] > 30) L.shift();
    C.offG = Math.max(...L.map((x) => x[1]));
    if (C.off == null || Math.abs(C.offG - C.off) > 700) (C.off = C.offG), (C.offT = t);
  }
  const hnow = () => {
    const t = Date.now();
    if (C.off == null) return t;
    const e = Math.max(0, Math.min(1000, t - (C.offT || t)));
    C.offT = t;
    C.off += Math.max(-e * 0.05, Math.min(e * 0.05, C.offG - C.off));
    return t + C.off;
  };
  async function clientInit(code, g) {
    if (C.code !== code) {
      C.code = code;
      C.cid = LS.get("tfm-cid-" + code, "");
      if (!/^[a-z0-9]{8,24}$/.test(C.cid)) {
        C.cid = rid(12);
        LS.set("tfm-cid-" + code, C.cid);
      }
      C.seq = LS.get("tfm-seq-" + code, 0) || 0;
      C.hk = await kpLoad("tfm-ck-" + code);
      C.key = null;
      C.hpub = "";
      C.ann = null;
      C.view = null;
      C.hs = "";
      C.s = 0;
      C.pend = [];
    }
    if (C.g === g) return;
    C.g = g;
    g.on("nk", (m) => onHK(m.data));
    g.on("nv", (m) => onNV(m.data));
    g.on("nf", (m) => onFast(m.data));
    g.on("nb", (m) => cbPiece(m.data));
    g.on("nq", (m) => cbAck(m.data));
    clearInterval(C.hi);
    C.hi = setInterval(() => {
      hello();
      resend();
      emit("status");
    }, 3500);
    hello();
    /* r81: أول ما يدخل: يطلب مفتاح الهوست ويكرر السلام بسرعة لين يوصله رد، عشان يطلع للكل بأقل من ثانية */
    const g0 = g;
    [0, 250, 700, 1200, 1700, 2200, 2700, 3200, 4000, 5000, 6500].forEach((ms) =>
      setTimeout(() => {
        if (C.g !== g0 || C.view) return;
        g0.emit("nkq", { code: C.code }).catch(() => {});
        hello();
      }, ms),
    );
  }
  /* ---- صور اللاعبين عند الأجهزة ---- */
  const CB = { url: new Map(), parts: new Map(), ask: new Map(), q: new Map() };
  function cbPiece(d) {
    if (!d || typeof d.h !== "string" || !/^[a-f0-9]{16,40}$/.test(d.h) || CB.url.has(d.h)) return;
    const n = d.n | 0,
      k = d.k | 0;
    if (!(n > 0 && n <= 1200 && k >= 0 && k < n) || typeof d.d !== "string" || !BL_MAGIC[d.t]) return;
    let P = CB.parts.get(d.h);
    if (!P) {
      P = { a: new Array(n), c: 0, n, t: d.t };
      CB.parts.set(d.h, P);
    }
    if (P.n !== n) return;
    if (P.a[k] == null) {
      P.a[k] = d.d;
      P.c++;
    }
    if (P.c === n) {
      CB.parts.delete(d.h);
      const b64 = P.a.join("");
      if (!blobOk(P.t, b64)) return;
      try {
        const bin = atob(b64),
          u8 = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
        CB.url.set(d.h, URL.createObjectURL(new Blob([u8], { type: P.t })));
        window.dispatchEvent(new CustomEvent("tfh-blob", { detail: d.h }));
      } catch (e) {}
    }
  }
  function cbAck(d) {
    if (!d || d.c !== C.cid || typeof d.h !== "string") return;
    CB.q.set(d.h, d);
  }
  NET.blobURL = (h) => {
    h = String(h || "");
    if (H.sv) return hostBlobURL(h);
    return CB.url.get(h) || "";
  };
  NET.blobWant = (h) => {
    h = String(h || "");
    if (!h || H.sv || CB.url.has(h)) return;
    const t0 = CB.ask.get(h) || 0;
    if (Date.now() - t0 < 5000) return;
    CB.ask.set(h, Date.now());
    send("blobneed", { h });
  };
  /* يرفع صورة (Uint8Array) للهوست على شكل قطع، ويرجع رمزها لما توصل كاملة */
  NET.blobUpload = async (u8, type, onP) => {
    if (!C.key || !C.g) throw new Error("مو متصل بالغرفة");
    if (!BL_MAGIC[type]) throw new Error("نوع الصورة غير مدعوم");
    const dg = await crypto.subtle.digest("SHA-256", u8);
    const h = [...new Uint8Array(dg)]
      .slice(0, 12)
      .map((x) => x.toString(16).padStart(2, "0"))
      .join("");
    let s = "";
    for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
    const b64 = btoa(s);
    const n = Math.ceil(b64.length / BL_CH);
    if (n > BL_MAXN) throw new Error("الصورة كبيرة على الإرسال داخل الغرفة");
    CB.q.delete(h);
    const put = async (i) => {
      const m = { s: 0, a: "blob", d: { h, i, n, t: type, d: b64.slice(i * BL_CH, (i + 1) * BL_CH) } };
      const box = await seal(C.key, m);
      C.g.emit("na", { cid: C.cid, b: box }).catch(() => {});
    };
    let todo = [...Array(n).keys()];
    for (let round = 0; round < 8 && todo.length; round++) {
      for (let j = 0; j < todo.length; j++) {
        await put(todo[j]);
        if (j % 6 === 5) await sleep(120);
        const q = CB.q.get(h);
        if (onP) onP(Math.min(0.99, ((q && q.got) || j) / n));
        if (q && q.ok) break;
      }
      const t0 = Date.now();
      while (Date.now() - t0 < 3500) {
        const q = CB.q.get(h);
        if (q && (q.ok || q.bad)) break;
        await sleep(150);
      }
      const q = CB.q.get(h);
      if (q && q.bad) throw new Error("الصورة ما انقبلت (نوعها غير صحيح)");
      if (q && q.ok) {
        if (onP) onP(1);
        return h;
      }
      todo = q && q.miss && q.miss.length ? q.miss : todo;
    }
    throw new Error("ما وصلت الصورة كاملة، جرّب مرة ثانية");
  };
  function helloData() {
    return {
      code: C.code,
      cid: C.cid,
      pub: C.hk.pub,
      nm: C.nm,
      sd: C.sd,
      vh: C.hs,
      vs: C.s,
      swt: C.swt || 0,
      av: String(C.av || "").slice(0, 16),
      rd: C.rd || 0,
    };
  }
  NET.swapSide = (sd) => {
    C.sd = sd;
    C.swt = Date.now();
    C.rd = 0;
    presenceSync();
  };
  NET.setReady = (on) => {
    const v = on ? Date.now() : 0;
    if (!!v === !!C.rd) return;
    C.rd = v;
    hello();
  };
  /* guests cannot send events, so their hello and actions travel in presence; a heartbeat keeps it fresh so the host never marks them offline */
  function hello() {
    if (!C.g) return;
    C.hb = Date.now();
    C.g.emit("nh", helloData()).catch(() => {});
    presenceSync();
  }
  async function onHK(d) {
    if (!d || d.code !== C.code) return;
    C.hostAt = Date.now();
    C.ann = d;
    emit("ann", d);
    if (d.pub !== C.hpub) {
      C.hpub = d.pub;
      C.key = await derive(C.hk.kp && C.hk.kp.privateKey, d.pub);
      hello();
      resend();
    }
  }
  /* a view comes in pieces addressed to this device; put them together, keep only the newest unfinished one */
  const PCS = new Map();
  function onPiece(d) {
    if (d.c !== C.cid || typeof d.d !== "string" || !(d.n > 0 && d.n <= 64) || !(d.k >= 0 && d.k < d.n)) return null;
    if (d.hs === C.hs && d.s <= C.s) return null;
    const key = d.hs + "|" + d.s;
    let b = PCS.get(key);
    if (!b) {
      b = { a: new Array(d.n), got: 0, n: d.n };
      PCS.set(key, b);
    }
    if (b.n !== d.n) return null;
    if (b.a[d.k] === undefined) {
      b.a[d.k] = d.d;
      b.got++;
    }
    if (PCS.size > 6) PCS.delete(PCS.keys().next().value);
    if (b.got < b.n) return null;
    PCS.delete(key);
    try {
      return JSON.parse(b.a.join(""));
    } catch (e) {
      return null;
    }
  }
  async function onNV(d) {
    if (!d || !C.key) return;
    let box;
    if (d.c !== undefined) {
      box = onPiece(d);
      if (!box) return;
    } else {
      if (!d.m) return;
      box = d.m[C.cid];
      if (!box) return;
    }
    if (d.hs === C.hs && d.s <= C.s) return;
    let v;
    try {
      v = await unseal(C.key, box);
    } catch (e) {
      return;
    }
    if (d.hs === C.hs && d.s <= C.s) return;
    C.hs = d.hs;
    C.s = d.s;
    C.hostAt = Date.now();
    if (v.now) clock(v.now);
    if (v.kicked) {
      kicked();
      return;
    }
    C.view = v;
    if (v.room) {
      applyMode(v.room.md, v.room.n, v.room.ros);
    }
    if (v.me) {
      if (C.sd !== v.me.sd) C.sd = v.me.sd;
    }
    const ack = v.ack || 0;
    C.pend = C.pend.filter((m) => m.s > ack);
    if (ONCL) presenceSync();
    if (v.toast && v.toast.id !== C.lastToast) {
      C.lastToast = v.toast.id;
      flash(v.toast.x);
    }
    emit("view", v);
  }
  function kicked() {
    LS.del("tfm-join");
    C.view = null;
    try {
      C.g && C.g.presence({ nx: null }).catch(() => {});
    } catch (e) {}
    const code = C.code;
    LS.del("tfm-cid-" + code);
    NET.clientStop();
    emit("kicked", code);
  }
  /* الإرسال بالدور عشان ما يسبق فعل فعلًا قبله */
  let sq = Promise.resolve();
  const queue = (f) => (sq = sq.then(f, f).catch(() => {}));
  async function send(a, d) {
    if (!C.code) return;
    /* حركة قديمة تنتظر دورها ما تنرسل بعد رسالة أحدث منها */
    const p = SF.get(a);
    if (p && p.t) clearTimeout(p.t), (p.t = 0);
    const m = { s: ++C.seq, a, d };
    LS.set("tfm-seq-" + C.code, C.seq);
    C.pend.push(m);
    if (C.pend.length > 12) C.pend.shift();
    clearTimeout(C.rsT);
    C.rsT = setTimeout(() => C.pend.length && queue(resend), 800);
    await queue(resend);
  }
  async function resend() {
    if (!C.key || !C.g || !C.pend.length) return;
    const boxes = [];
    /* الجديد ينرسل مرة، واللي ما جاه رد ينعاد بعد نص ثانية (كان كل ضغطة تعيد إرسال آخر 12 رسالة) */
    const t = Date.now();
    for (const m of C.pend.slice()) {
      if (m.at && t - m.at < 550) continue;
      m.at = t;
      if (!m.box) m.box = await seal(C.key, m);
      boxes.push({ cid: C.cid, b: m.box });
    }
    for (const b of boxes) C.g && C.g.emit("na", b).catch(() => {});
    if (ONCL) presenceSync(boxes);
  }
  function presenceSync(boxes) {
    if (!C.g || !C.hk) return;
    const nx = { h: helloData(), t: C.hb || 0 };
    if (boxes || C.pend.length) nx.a = (boxes || C.pend.filter((m) => m.box).map((m) => ({ cid: C.cid, b: m.box }))).slice(-3);
    C.g.presence({ nx }).catch(() => {});
  }
  NET.send = send;  /* ============================================================ PUBLIC API (للواجهة) */
  const T = { room: null, code: "", role: null, via: "", self: null, ui: "" };
  /* فيه لعبة شغالة على هالجهاز الحين؟ */
  NET.inGame = () => !!((H.sv && H.sv.game) || (C.view && C.view.room && C.view.room.gk));
  NET.isHost = () => T.role === "host" && !!H.sv;
  NET.clientStop = () => {
    clearInterval(C.hi);
    C.hi = 0;
    C.g = null;
    C.view = null;
    C.code = "";
    C.key = null;
    C.hpub = "";
    C.pend = [];
  };
  NET.hostStop = () => {
    clearInterval(H.ai);
    clearInterval(H.ti);
    H.ai = H.ti = 0;
    clearTimeout(H.pt);
    H.pt = 0;
    H.g = null;
    H.sv = null;
    H.code = "";
    H.keys.clear();
    H.last.clear();
    NET.hostReady = false;
  };
  NET.touch = () => {
    if (H.sv) mark();
  };
  NET.H = H;
  NET.C = C;
  NET.hnow = hnow;
  NET.A = A;
  NET.ctx = ctx;
  /* test hooks (كانت موجودة للألعاب واختباراتها) */
  NET._t = { onHello, onAct, flushHost, viewForCid, seal, unseal, derive, kpLoad, hostInit, pruneRoom, whoOf, gameView };

  async function leaveRoom() {
    const r = T.room;
    T.room = null;
    try {
      r && (await r.leave());
    } catch (e) {}
  }
  const TFM = (window.TFM = {
    on(t, f) {
      (EVL[t] = EVL[t] || []).push(f);
      return () => (EVL[t] = (EVL[t] || []).filter((x) => x !== f));
    },
    emit,
    /* «هوست ولاعب»: جهاز الهوست يدخل نفس الغرفة كلاعب ثاني (اتصال مستقل). الواجهة تعرض شاشة اللاعب أو الهوست حسب uiAs */
    get role() {
      return T.role === "host" && T.self && T.ui === "player" ? "player" : T.role;
    },
    get realRole() {
      return T.role;
    },
    get hostPlays() {
      return T.role === "host" && !!T.self;
    },
    get uiMode() {
      return T.self ? T.ui || "host" : "";
    },
    uiAs(r) {
      T.ui = r === "player" ? "player" : "host";
      emit("ann", C.ann);
    },
    async selfJoin(prof) {
      if (T.role !== "host" || !H.sv) return false;
      const code = T.code;
      if (T.self) return true;
      C.nm = clip((prof && prof.nm) || "", 16);
      C.sd = "a";
      C.av = (prof && prof.av) || "";
      C.rd = 0;
      const j = await window.TFMTransport.join(code, false);
      if (!j.room || T.role !== "host" || T.code !== code) {
        try {
          j.room && j.room.leave();
        } catch (e) {}
        return false;
      }
      T.self = j.room;
      /* مفاتيح ومعرّف خاصة بلاعب الهوست، عشان ما تتلخبط مع لاعب ثاني فاتح من نفس المتصفح */
      C.code = code;
      C.cid = LS.get("tfm-scid-" + code, "");
      if (!/^[a-z0-9]{8,24}$/.test(C.cid)) {
        C.cid = rid(12);
        LS.set("tfm-scid-" + code, C.cid);
      }
      C.seq = Date.now() % 1e9;
      C.hk = await kpLoad("tfm-sck-" + code);
      C.key = null;
      C.hpub = "";
      C.ann = null;
      C.view = null;
      C.hs = "";
      C.s = 0;
      C.pend = [];
      await clientInit(code, j.room);
      return true;
    },
    async selfLeave() {
      const r = T.self;
      if (!r) return;
      try {
        C.g && C.g.presence({ nx: null }).catch(() => {});
      } catch (e) {}
      NET.clientStop();
      T.self = null;
      T.ui = "";
      try {
        await r.leave();
      } catch (e) {}
    },
    get code() {
      return T.code;
    },
    get via() {
      return T.via;
    },
    connected() {
      try {
        return !!(T.room && T.room.connected());
      } catch (e) {
        return false;
      }
    },
    /* ---------- host ---------- */
    async host(code, cfg) {
      if (T.role === "host" && T.code === code && H.sv) return true;
      await TFM.leave();
      T.role = "host";
      T.code = code;
      const j = await window.TFMTransport.join(code, true);
      if (T.code !== code || T.role !== "host") {
        try {
          j.room && j.room.leave();
        } catch (e) {}
        return false;
      }
      if (!j.room) {
        T.role = null;
        return false;
      }
      T.room = j.room;
      T.via = j.via;
      j.room.presence({ role: "host" }).catch(() => {});
      await hostInit(code, j.room);
      if (cfg && !(H.sv.cp && H.sv.cp.on)) CP.config(cfg);
      else if (!H.sv.cfg) CP.config({ md: H.sv.mode || "team", n: 4, cap: [3, 3] });
      return true;
    },
    /* ---------- player ---------- */
    async join(code, prof) {
      await TFM.leave();
      T.role = "player";
      T.code = code;
      C.nm = clip(prof.nm, 16);
      C.sd = prof.sd === 0 || prof.sd === 1 || prof.sd === "s" ? prof.sd : "a";
      C.av = prof.av || "";
      C.rd = 0;
      const j = await window.TFMTransport.join(code, false);
      if (T.code !== code || T.role !== "player") {
        try {
          j.room && j.room.leave();
        } catch (e) {}
        return false;
      }
      if (!j.room) {
        T.role = null;
        return false;
      }
      T.room = j.room;
      T.via = j.via;
      await clientInit(code, j.room);
      return true;
    },
    async leave() {
      if (T.self) await TFM.selfLeave();
      if (T.role === "host") NET.hostStop();
      if (T.role === "player") {
        try {
          C.g && C.g.presence({ nx: null }).catch(() => {});
        } catch (e) {}
        NET.clientStop();
      }
      T.role = null;
      T.code = "";
      await leaveRoom();
    },
    profile(p) {
      /* player: name, character, team, ready (the host validates) */
      if (p.nm !== undefined) C.nm = clip(p.nm, 16);
      if (p.av !== undefined) C.av = p.av || "";
      if (p.sd !== undefined && p.sd !== C.sd) {
        NET.swapSide(p.sd);
        return;
      }
      if (p.rd !== undefined) {
        NET.setReady(!!p.rd);
        return;
      }
      hello();
    },
    send: (a, d) => send(a, d),
    get view() {
      return C.view;
    },
    get ann() {
      return C.ann || null;
    },
    get sv() {
      return H.sv;
    },
    persp(v) {
      if (v !== undefined) {
        C.persp = v;
        LS.set("tfm-persp", v);
      }
      return C.persp;
    },
    hostNow: () => hnow(),
    gnow,
    /* ---------- rendering helpers for the UI ---------- */
    gameView,
    whoOf,
    playersOf,
    pOnline,
    roomPub: () => (H.sv ? roomPub() : null),
    hostApi,
    viewApi,
    clientApi(room, me, spec) {
      return {
        role: spec || me.bn ? "spec" : "player",
        side: spec ? C.persp : me.sd,
        me: me.pid,
        myName: me.nm,
        host: false,
        send,
        /* الحركة على الخط السريع، وكم ننتظر بين كل مكانين */
        fast: sendFast,
        ms: fastMs,
        ctl: () => {},
        now: () => {
          const t = hnow();
          return t - (room.pz || 0) - (room.paused && room.pzAt ? t - room.pzAt : 0);
        },
        teamName: (i) => room.teams[i],
        name: (pid) => {
          const p = room.ros.find((x) => x.pid === pid);
          return p ? p.nm : "—";
        },
        sfx: SFX(),
        flash,
      };
    },
    A,
    CP,
    teamName,
    sideName,
    MODE,
    SD,
    TC,
    PAL,
    INDN,
    IND_MAX,
    clip,
    esc,
    n,
    disp(v) {
      if (v !== undefined) {
        H.disp = !!v;
        LS.set("tfm-disp", H.disp);
        mark();
      }
      /* هوست ولاعب: الأسرار (الإجابات) ما تطلع له أبد */
      return H.disp || !!T.self;
    },
    addTime() {
      if (!H.sv) return;
      H.sv.pz = (H.sv.pz || 0) + 10000;
      log("⏱ الهوست زاد 10 ثواني للوقت", "sys");
      mark(true);
    },
  });
  NET.flash = flash;
})();
