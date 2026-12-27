/* =====================================================================
   تفهمني — طبقة الاتصال (Transport)
   غرفة واحدة يتصل فيها جهاز الهوست (المركز) وأجهزة اللاعبين:
   1) غرفة Claude الداخلية لو الصفحة مفتوحة داخل claude.ai
   2) مرحّلات عامة (PeerJS + MQTT) بنفس الوقت
   3) PeerJS مباشر كاحتياط
   + وضع «local» للتجربة على نفس الجهاز (?net=local) عبر BroadcastChannel.
   كل الغرف لها نفس الواجهة: emit / on / presence / peers / onPeers / connected / onConnection / leave
   ===================================================================== */
/* ===== Relay room transport: hub-and-spoke over two public relays at once
   (PeerJS signalling server on port 443 + public MQTT brokers). No accounts, works on mobile data. ===== */
window.TFHRelay = (function () {
  const BROKERS = [
    { u: "wss://public.cloud.shiftr.io", o: { username: "public", password: "public" } },
    { u: "wss://broker.emqx.io:8084/mqtt", o: {} },
    { u: "wss://broker.hivemq.com:8884/mqtt", o: {} },
  ];
  window.TFHNet = window.TFHNet || { pjs: false, mq: false };
  const PJS = "wss://0.peerjs.com:443/peerjs?key=peerjs";
  const rid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  function loadMqtt() {
    if (window.mqtt && window.mqtt.connect) return Promise.resolve();
    return new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/mqtt@5.10.1/dist/mqtt.min.js";
      s.onload = () => res();
      s.onerror = () => rej(new Error("lib"));
      document.head.appendChild(s);
    });
  }
  /* ---- link over the PeerJS signalling websocket (port 443) ---- */
  function pjsLink(myId, hubId, asHub, onMsg) {
    let ws = null,
      dead = false,
      hb = null,
      open = false;
    const q = [];
    const go = () => {
      if (dead) return;
      try {
        ws = new WebSocket(PJS + "&id=" + encodeURIComponent(myId) + "&token=" + rid() + "&version=1.5.4");
      } catch (e) {
        setTimeout(go, 3000);
        return;
      }
      ws.onmessage = (ev) => {
        let m;
        try {
          m = JSON.parse(ev.data);
        } catch (e) {
          return;
        }
        if (!m) return;
        if (m.type === "OPEN") {
          open = true;
          link.taken = false;
          window.TFHNet.pjs = true;
          while (q.length) raw(q.shift());
          return;
        }
        if (m.type === "ID-TAKEN") {
          link.taken = true;
          try {
            ws.close();
          } catch (e) {}
          return;
        }
        if (m.type === "CANDIDATE" && m.payload) {
          const P = m.payload;
          if (P.tfh) onMsg(P.tfh, m.src, link);
          else if (P.tfc) {
            const k = m.src + "|" + P.tfc.i;
            let b = parts.get(k);
            if (!b) {
              b = { a: [], c: 0, at: Date.now() };
              parts.set(k, b);
            }
            if (b.a[P.tfc.k] == null) {
              b.a[P.tfc.k] = P.tfc.d;
              b.c++;
            }
            if (b.c === P.tfc.n) {
              parts.delete(k);
              let o;
              try {
                o = JSON.parse(b.a.join(""));
              } catch (e) {
                o = null;
              }
              if (o) onMsg(o, m.src, link);
            }
            if (parts.size > 40) {
              const now = Date.now();
              parts.forEach((v, kk) => {
                if (now - v.at > 30000) parts.delete(kk);
              });
            }
          }
        }
      };
      ws.onclose = () => {
        open = false;
        window.TFHNet.pjs = false;
        if (!dead) setTimeout(go, link.taken ? 5000 : 2500);
      };
      ws.onerror = () => {};
    };
    const raw = (s) => {
      try {
        ws.send(s);
      } catch (e) {}
    };
    const parts = new Map();
    let seq = 0;
    const put = (s) => {
      if (open && ws && ws.readyState === 1) raw(s);
      else if (q.length < 200) q.push(s);
    };
    const env = (dst, pl) =>
      JSON.stringify({
        type: "CANDIDATE",
        dst,
        payload: Object.assign({ type: "data", connectionId: "dc_tfh", candidate: { candidate: "" } }, pl),
      });
    const send = (dst, obj) => {
      const j = JSON.stringify(obj);
      if (j.length <= 4000) {
        put(env(dst, { tfh: obj }));
        return;
      }
      const i = myId.slice(-6) + ++seq,
        n = Math.ceil(j.length / 4000);
      for (let k = 0; k < n; k++) put(env(dst, { tfc: { i, k, n, d: j.slice(k * 4000, (k + 1) * 4000) } }));
    };
    hb = (window.TFM_BG || window).setInterval(() => {
      if (open && ws && ws.readyState === 1) raw(JSON.stringify({ type: "HEARTBEAT" }));
    }, 5000);
    const link = {
      kind: "pjs",
      taken: false,
      toHub: (obj) => send(hubId, obj),
      toPeers: (obj, ids) => ids.forEach((id) => send(id, obj)),
      close: () => {
        dead = true;
        (window.TFM_BG || window).clearInterval(hb);
        try {
          ws.close();
        } catch (e) {}
      },
    };
    go();
    return link;
  }
  /* ---- link over public MQTT brokers ---- */
  async function mqLink(myId, code, asHub, onMsg, LIST) {
    LIST = LIST || BROKERS;
    await loadMqtt();
    const B = "tafahamni/v3/" + code + "/",
      UP = B + "up",
      DN = B + "dn";
    let cli = null,
      err = null;
    /* r81: نجرب الخوادم بالترتيب، بس ما ننتظر الأول لين يفشل (8 ثواني): بعد ثانية ونص نبدأ اللي بعده، وأول واحد يتصل نعتمده */
    const one = (B0) =>
      new Promise((res, rej) => {
        const c = window.mqtt.connect(
          B0.u,
          Object.assign(
            { clientId: myId + "-" + rid().slice(0, 5), clean: true, keepalive: 20, reconnectPeriod: 2500, connectTimeout: 7000 },
            B0.o,
          ),
        );
        const t = setTimeout(() => {
          try {
            c.end(true);
          } catch (e) {}
          rej(new Error("timeout"));
        }, 8000);
        c.once("connect", () => {
          clearTimeout(t);
          res(c);
        });
        c.once("error", (e) => {
          clearTimeout(t);
          try {
            c.end(true);
          } catch (x) {}
          rej(e);
        });
      });
    cli = await new Promise((res) => {
      let won = null,
        left = LIST.length;
      LIST.forEach((B0, i) =>
        setTimeout(() => {
          if (won) return;
          one(B0)
            .then((c) => {
              if (won) {
                try {
                  c.end(true);
                } catch (e) {}
                return;
              }
              won = c;
              res(c);
            })
            .catch((e) => {
              err = e;
              if (--left === 0 && !won) res(null);
            });
        }, i * 700),
      );
    });
    if (!cli) throw err || new Error("mqtt");
    window.TFHNet.mq = true;
    cli.on("connect", () => {
      window.TFHNet.mq = true;
    });
    cli.on("offline", () => {
      window.TFHNet.mq = false;
    });
    const link = { kind: "mq" };
    cli.on("message", (tp, buf) => {
      let m;
      try {
        m = JSON.parse(buf.toString());
      } catch (e) {
        return;
      }
      if (!m) return;
      /* p125: الهوست يجمع رسائل اللاعبين بنفس اللحظة في رسالة وحدة على الخادم */
      if (!asHub && tp === DN && Array.isArray(m.g)) {
        m.g.forEach((x) => x && x.o && (!x.to || x.to.includes(myId)) && onMsg(x.o, String(m.f || ""), link));
        return;
      }
      if (!m.o) return;
      if (asHub && tp === UP) onMsg(m.o, String(m.f || ""), link);
      else if (!asHub && tp === DN && (!m.to || m.to.includes(myId))) onMsg(m.o, String(m.f || ""), link);
    });
    const sub = () => cli.subscribe(asHub ? UP : DN, { qos: 0 });
    sub();
    cli.on("connect", sub);
    const pub = (tp, o) => {
      if (cli.connected)
        try {
          cli.publish(tp, JSON.stringify(o), { qos: 0 });
        } catch (e) {}
    };
    link.toHub = (obj) => pub(UP, { f: myId, o: obj });
    /* p125: بدل رسالة لكل لاعب، كل اللي ينرسل بنفس اللحظة يطلع برسالة وحدة (الخادم العام يقطع اللي يرسل كثير) */
    let bq = null;
    link.toPeers = (obj, ids) => {
      if (!ids.length) return;
      if (!bq) {
        bq = [];
        setTimeout(() => {
          const g = bq;
          bq = null;
          if (g.length === 1) pub(DN, { f: myId, to: g[0].to, o: g[0].o });
          else if (g.length) pub(DN, { f: myId, g });
        }, 0);
      }
      bq.push({ to: ids.slice(), o: obj });
    };
    link.close = () => {
      try {
        cli.end(true);
      } catch (e) {}
    };
    return link;
  }
  /* «هوست ولاعب»: اللاعب والهوست بنفس الجهاز ← نوصلهم داخل الصفحة، بدون ما تطلع رسائلهم للإنترنت */
  const LOCAL = {};
  async function join(code, asHub) {
    const HUB = "tafahamni-r2-" + code;
    const myId = asHub ? HUB : "tfh-p-" + rid();
    const HI = rid();
    let hubHi = "";
    const ls = {},
      pl = [],
      cl = [];
    let pres = {},
      peers = new Map(),
      last = [],
      ok = false,
      dead = false,
      hubAt = 0,
      best = null;
    const links = [];
    /* ===== خط مباشر بين جهاز الهوست وكل لاعب (WebRTC): الحركة ما تلف على خادم عام.
       المرحّلات تبقى للتعارف وكاحتياط لو الشبكة تمنع الاتصال المباشر ===== */
    const RTC = window.RTCPeerConnection,
      ICE = { iceServers: [{ urls: ["stun:stun.l.google.com:19302", "stun:stun.cloudflare.com:3478"] }] },
      dcs = new Map(); /* الهوست: لاعب ← خطه المباشر */
    let dcl = null, /* اللاعب: خطه المباشر */
      dcTry = 0,
      dcT = 0;
    function dcMake(sig, key, peerId, offer) {
      const pc = new RTC(ICE),
        D = { pc, key, open: false, r: null, f: null, q: [], rem: false, dead: false, at: Date.now() };
      const put = (ch, o) => {
        try {
          ch.send(JSON.stringify(o));
          return true;
        } catch (e) {
          return false;
        }
      };
      D.link = {
        kind: "dc",
        toHub: (o) => put(D.r, o),
        toPeers: (o) => put(D.r, o),
        fast: (o) => (D.f && D.f.readyState === "open" ? D.f.bufferedAmount > 60000 || put(D.f, o) : put(D.r, o)),
      };
      const chan = (ch) => {
        if (ch.label === "r") D.r = ch;
        else D.f = ch;
        ch.onmessage = (e) => {
          let m;
          try {
            m = JSON.parse(e.data);
          } catch (x) {
            return;
          }
          D.at = Date.now();
          onMsg(m, peerId, D.link);
        };
        ch.onopen = () => {
          if (ch.label !== "r" || D.dead) return;
          D.open = true;
          D.onopen && D.onopen();
        };
        ch.onclose = () => D.end();
      };
      D.end = () => {
        if (D.dead) return;
        D.dead = true;
        D.open = false;
        try {
          pc.close();
        } catch (e) {}
        D.onend && D.onend();
      };
      pc.onicecandidate = (e) => e.candidate && sig({ t: "rtc", k: key, c: e.candidate.toJSON ? e.candidate.toJSON() : e.candidate });
      pc.onconnectionstatechange = () => {
        const s = pc.connectionState;
        if (s === "failed" || s === "closed") D.end();
        else if (s === "disconnected") setTimeout(() => pc.connectionState !== "connected" && D.end(), 3500);
      };
      pc.ondatachannel = (e) => chan(e.channel);
      D.signal = async (m) => {
        try {
          if (m.d) {
            await pc.setRemoteDescription(m.d);
            D.rem = true;
            for (const c of D.q.splice(0)) await pc.addIceCandidate(c).catch(() => {});
            if (m.d.type === "offer") {
              await pc.setLocalDescription(await pc.createAnswer());
              sig({ t: "rtc", k: key, d: { type: pc.localDescription.type, sdp: pc.localDescription.sdp } });
            }
          } else if (m.c) D.rem ? await pc.addIceCandidate(m.c).catch(() => {}) : D.q.push(m.c);
        } catch (e) {
          D.end();
        }
      };
      if (offer) {
        chan(pc.createDataChannel("r"));
        chan(pc.createDataChannel("f", { ordered: false, maxRetransmits: 0 }));
        pc.createOffer()
          .then((o) => pc.setLocalDescription(o))
          .then(() => sig({ t: "rtc", k: key, d: { type: pc.localDescription.type, sdp: pc.localDescription.sdp } }))
          .catch(() => D.end());
      }
      /* ما فتح خلال 20 ثانية: نلغيه ونجرب بعدين */
      setTimeout(() => D.open || D.end(), 20000);
      return D;
    }
    const dcSoon = (ms) => {
      if (asHub || !RTC || dead) return;
      clearTimeout(dcT);
      dcT = setTimeout(() => {
        if (dead || (dcl && !dcl.dead)) return;
        if (!ok) return dcSoon(2000);
        const D = (dcl = dcMake((o) => (best ? best.toHub(o) : links.forEach((l) => l.toHub(o))), rid(), HUB, true));
        D.onopen = () => ((dcTry = 0), (window.TFHNet.dc = 1));
        D.onend = () => {
          if (dcl === D) dcl = null;
          window.TFHNet.dc = 0;
          dcSoon(Math.min(60000, 1500 * Math.pow(2, dcTry++)));
        };
      }, ms);
    };
    const via = (id, v) => {
      const D = dcs.get(id);
      return D && D.open ? D.link : v && v.link;
    };
    const snap = () => {
      const m = new Map();
      peers.forEach((v, k) => m.set(k, v));
      m.set(myId, { presence: pres });
      return Object.freeze(
        [...m].map(([id, v]) =>
          Object.freeze({
            peer: id,
            by: null,
            isMe: id === myId,
            sameTab: id === myId,
            kind: "viewer",
            guest: false,
            presence: v.presence || {},
            updatedAt: v.at || Date.now(),
          }),
        ),
      );
    };
    let fq = 0;
    const fire = () => {
      if (fq) return;
      fq = (window.TFM_BG || window).setTimeout(() => {
        fq = 0;
        const cur = snap(),
          pi = new Set(last.map((p) => p.peer)),
          ci = new Set(cur.map((p) => p.peer));
        const ch = {
          peers: cur,
          joined: cur.filter((p) => !pi.has(p.peer)),
          left: last.filter((p) => !ci.has(p.peer)),
          updated: cur.filter((p) => pi.has(p.peer)),
        };
        last = cur;
        pl.forEach((f) => {
          try {
            f(ch);
          } catch (e) {}
        });
      }, 16);
    };
    const deliver = (topic, data, from) => {
      (ls[topic] || []).forEach((f) => {
        try {
          f({ topic, data, peer: from, isMe: from === myId, sameTab: from === myId, kind: "viewer", by: null, guest: false });
        } catch (e) {}
      });
    };
    const setOk = (v) => {
      if (ok === v) return;
      ok = v;
      cl.forEach((f) => {
        try {
          f(v);
        } catch (e) {}
      });
    };
    const list = () => snap().map((p) => ({ peer: p.peer, presence: p.presence }));
    /* hub: send to every client over the link it last used */
    const toAll = (obj, except) => {
      const by = new Map();
      peers.forEach((v, id) => {
        const l = via(id, v);
        if (id === except || !l) return;
        if (!by.has(l)) by.set(l, []);
        by.get(l).push(id);
      });
      by.forEach((ids, l) => l.toPeers(obj, ids));
    };
    const sendPeers = () => toAll({ t: "peers", list: list(), hi: HI });
    let pt = 0;
    const peersSoon = () => {
      if (pt) return;
      pt = (window.TFM_BG || window).setTimeout(() => {
        pt = 0;
        sendPeers();
      }, 60);
    };
    const copy = (o) => JSON.parse(JSON.stringify(o));
    /* الهوست يسجّل نفسه، ولاعب نفس الصفحة يتصل فيه مباشرة */
    const loopAccept = (pid, toPlayer) => {
      const back = { kind: "dc" };
      const down = (o) => {
        const c = copy(o);
        queueMicrotask(() => toPlayer(c));
        return true;
      };
      const D = { open: true, dead: false, loop: true, link: { kind: "dc", toHub: down, toPeers: down, fast: down } };
      D.end = () => {
        if (D.dead) return;
        D.dead = true;
        D.open = false;
        if (dcs.get(pid) === D) dcs.delete(pid);
      };
      back.toPeers = down;
      dcs.set(pid, D);
      return {
        up: (o) => {
          if (D.dead || dead) return false;
          const c = copy(o);
          queueMicrotask(() => onMsg(c, pid, D.link));
          return true;
        },
        end: D.end,
      };
    };
    const onMsg = (m, from, link) => {
      if (!m || typeof m !== "object" || dead) return;
      if (asHub) {
        const id = String(from).slice(0, 60);
        if (!id || id === myId) return;
        const known = peers.get(id);
        if (m.t === "rtc") {
          if (!RTC) return;
          let D = dcs.get(id);
          if (m.d && m.d.type === "offer" && (!D || D.key !== m.k)) {
            D && D.end();
            const back = link;
            D = dcMake((o) => back.toPeers(o, [id]), m.k, id, false);
            const me = D;
            D.onopen = () => (window.TFHNet.dcn = [...dcs.values()].filter((x) => x.open).length);
            D.onend = () => {
              if (dcs.get(id) === me) dcs.delete(id);
              window.TFHNet.dcn = [...dcs.values()].filter((x) => x.open).length;
            };
            dcs.set(id, D);
          }
          if (D && D.key === m.k) D.signal(m);
        } else if (m.t === "pr") {
          peers.set(id, { presence: m.p && typeof m.p === "object" ? m.p : {}, at: Date.now(), link: (known && known.link) || (link.kind === "dc" ? undefined : link) });
          if (!known) link.toPeers({ t: "peers", list: list(), hi: HI }, [id]);
          peersSoon();
          fire();
        } else if (m.t === "hb") {
          if (known) {
            known.at = Date.now();
            known.link = known.link || link;
          } else link.toPeers({ t: "who" }, [id]);
        } else if (m.t === "ev") {
          if (known) {
            known.at = Date.now();
            /* نرد على اللاعب من نفس الخط اللي هو مختاره (أحداثه تطلع على أسرع خط عنده) */
            if (link.kind !== "dc") known.link = link;
          }
          /* r136: أحداث اللاعب للهوست بس: ما تنعاد للاعبين الباقين (ما أحد ينتحل الهوست) */ deliver(m.topic, m.data, id);
        } else if (m.t === "bye") {
          if (peers.delete(id)) {
            peersSoon();
            fire();
          }
        }
      } else {
        if (from !== HUB) return;
        hubAt = Date.now();
        if (m.t === "rtc") {
          if (dcl && dcl.key === m.k) dcl.signal(m);
          return;
        }
        if (!best && link.kind !== "dc") best = link;
        /* r136: هوست جديد (حدّث صفحته أو انتقل لنافذة ثانية): نعتمده فورًا ونعرّفه بنفسنا على كل الخطوط */
        if (m.hi && m.hi !== hubHi) {
          const was = hubHi;
          hubHi = m.hi;
          if (link.kind !== "dc") best = link;
          if (was) {
            links.forEach((l) => l.toHub({ t: "pr", p: pres }));
            dcl && !dcl.loop && link.kind !== "dc" && dcl.end();
          }
          dcTry = 0;
          dcSoon(was ? 900 : 300);
        }
        if (m.t === "peers") {
          peers = new Map(
            (m.list || []).filter((x) => x && x.peer !== myId).map((x) => [x.peer, { presence: x.presence, at: Date.now() }]),
          );
          setOk(true);
          fire();
          if (!(m.list || []).some((x) => x && x.peer === myId)) links.forEach((l) => l.toHub({ t: "pr", p: pres }));
        } else if (m.t === "ev") {
          setOk(true);
          if (m.from === HUB) deliver(m.topic, m.data, m.from);
        } else if (m.t === "who") links.forEach((l) => l.toHub({ t: "pr", p: pres }));
      }
    };
    /* open links */
    const pj = pjsLink(myId, HUB, asHub, onMsg);
    links.push(pj);
    /* r81: الهوست يسمع على كل الخوادم مع بعض، فاللاعب يوصله على أي خادم اتصل فيه أسرع */
    const addL = (l) => {
      if (dead) {
        l.close();
        return;
      }
      links.push(l);
      if (!asHub && !ok) l.toHub({ t: "pr", p: pres });
    };
    const mqP = asHub
      ? Promise.any(BROKERS.map((b) => mqLink(myId, code, asHub, onMsg, [b]).then(addL))).catch(() => {})
      : mqLink(myId, code, asHub, onMsg)
          .then(addL)
          .catch(() => {});
    const toHub = (obj) => {
      if (dcl && dcl.open && dcl.link.toHub(obj)) return;
      if (best) best.toHub(obj);
      else links.forEach((l) => l.toHub(obj));
    };
    let tick;
    if (asHub) {
      await Promise.race([mqP, new Promise((r) => setTimeout(r, 2500))]);
      setOk(true);
      LOCAL[code] = { accept: loopAccept, owner: myId + HI };
      tick = (window.TFM_BG || window).setInterval(() => {
        const now = Date.now();
        let ch = false;
        peers.forEach((v, k) => {
          if (now - v.at > 25000) {
            peers.delete(k);
            ch = true;
          }
        });
        if (ch) fire();
        sendPeers();
      }, 5000);
    } else {
      const H0 = LOCAL[code];
      if (H0) {
        const L = { kind: "dc" };
        const C0 = H0.accept(myId, (o) => onMsg(o, HUB, L));
        L.toHub = L.toPeers = L.fast = C0.up;
        dcl = {
          open: true,
          dead: false,
          loop: true,
          link: L,
          signal() {},
          end() {
            if (this.dead) return;
            this.dead = true;
            this.open = false;
            C0.end();
            if (dcl === this) dcl = null;
          },
        };
        window.TFHNet.dc = 1;
      }
      toHub({ t: "pr", p: pres });
      tick = (window.TFM_BG || window).setInterval(() => {
        if (dead) return;
        if (ok) links.forEach((l) => l.toHub({ t: "hb" }));
        else {
          best = null;
          links.forEach((l) => l.toHub({ t: "pr", p: pres }));
        }
        if (ok && Date.now() - hubAt > 18000) {
          setOk(false);
          best = null;
          peers.clear();
          fire();
        }
      }, 4000);
      await new Promise((res, rej) => {
        if (ok) return res();
        cl.push((v) => {
          if (v) res();
        });
        setTimeout(() => {
          if (!ok) rej(new Error("timeout"));
        }, 150000);
      });
    }
    fire();
    const bye = () => {
      try {
        if (asHub) toAll({ t: "hubbye" });
        else toHub({ t: "bye" });
      } catch (e) {}
    };
    addEventListener("pagehide", () => {
      bye();
      dcl && dcl.end();
      dcs.forEach((D) => D.end());
      links.forEach((l) => l.close());
    });
    return {
      name: code,
      /* كم جهاز على الخط المباشر (الهوست)، وهل أنا عليه (اللاعب) */
      direct: () => (asHub ? [...dcs.values()].filter((D) => D.open).length : dcl && dcl.open ? 1 : 0),
      /* الهوست: هل هذا اللاعب بالذات على الخط المباشر؟ */
      fastTo: (cid) => {
        for (const [id, v] of peers) {
          const h = v.presence && v.presence.nx && v.presence.nx.h;
          if (h && h.cid === cid) {
            const D = dcs.get(id);
            if (D && D.open) return true;
          }
        }
        return false;
      },
      emit: async (topic, data) => {
        deliver(topic, data, myId);
        const fast = topic === "nm" || topic === "nf";
        if (asHub) {
          const c = (topic === "nv" || topic === "nf") && data && data.c;
          if (c) {
            const ids = [];
            peers.forEach((v, id) => {
              const pc = v.presence && v.presence.nx && v.presence.nx.h && v.presence.nx.h.cid;
              if (pc === c) ids.push(id);
            });
            if (ids.length) {
              const by = new Map();
              ids.forEach((id) => {
                const l = via(id, peers.get(id));
                if (!l) return;
                if (fast && l.fast) return void l.fast({ t: "ev", topic, data, from: myId });
                if (!by.has(l)) by.set(l, []);
                by.get(l).push(id);
              });
              by.forEach((l, lk) => lk.toPeers({ t: "ev", topic, data, from: myId }, l));
              return;
            }
          }
          toAll({ t: "ev", topic, data, from: myId });
        } else if (fast && dcl && dcl.open) dcl.link.fast({ t: "ev", topic, data });
        else toHub({ t: "ev", topic, data });
      },
      on: (t, f) => {
        (ls[t] = ls[t] || []).push(f);
        return () => {
          ls[t] = (ls[t] || []).filter((x) => x !== f);
        };
      },
      presence: async (p) => {
        for (const k in p) {
          if (p[k] === null) delete pres[k];
          else pres[k] = p[k];
        }
        pres = { ...pres };
        if (asHub) peersSoon();
        else links.forEach((l) => l.toHub({ t: "pr", p: pres }));
        fire();
      },
      peers: snap,
      onPeers: (f) => {
        pl.push(f);
        setTimeout(() => f({ peers: snap(), joined: snap(), left: [], updated: [] }), 0);
        return () => {};
      },
      connected: () => ok,
      onConnection: (f) => {
        cl.push(f);
        setTimeout(() => f(ok), 0);
        return () => {};
      },
      leave: async () => {
        dead = true;
        (window.TFM_BG || window).clearInterval(tick);
        if (asHub && LOCAL[code] && LOCAL[code].owner === myId + HI) delete LOCAL[code];
        bye();
        clearTimeout(dcT);
        dcl && dcl.end();
        dcs.forEach((D) => D.end());
        links.forEach((l) => l.close());
      },
    };
  }
  return { join };
})();
/* ===== P2P room transport (PeerJS) — works on any host, no accounts ===== */
window.TFHP2P = (function () {
  const PFX = "tafahamni-v1-";
  function loadLib() {
    if (window.Peer) return Promise.resolve();
    return new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js";
      s.onload = () => res();
      s.onerror = () => rej(new Error("lib"));
      document.head.appendChild(s);
    });
  }
  async function join(name, asHub) {
    await loadLib();
    const ls = {},
      pl = [],
      cl = [];
    let myId = "me-" + Math.random().toString(36).slice(2, 8),
      pres = {},
      peers = new Map(),
      conns = new Map(),
      hub = null,
      last = [],
      ok = false,
      dead = false,
      peer = null;
    const snap = () => {
      const m = new Map(peers);
      m.set(myId, { presence: pres });
      return Object.freeze(
        [...m].map(([id, v]) =>
          Object.freeze({
            peer: id,
            by: null,
            isMe: id === myId,
            sameTab: id === myId,
            kind: "viewer",
            guest: false,
            presence: v.presence || {},
            updatedAt: v.at || Date.now(),
          }),
        ),
      );
    };
    let fq = 0;
    const fire = () => {
      if (fq) return;
      fq = requestAnimationFrame(() => {
        fq = 0;
        const cur = snap(),
          pi = new Set(last.map((p) => p.peer)),
          ci = new Set(cur.map((p) => p.peer));
        const ch = {
          peers: cur,
          joined: cur.filter((p) => !pi.has(p.peer)),
          left: last.filter((p) => !ci.has(p.peer)),
          updated: cur.filter((p) => pi.has(p.peer)),
        };
        last = cur;
        pl.forEach((f) => {
          try {
            f(ch);
          } catch (e) {}
        });
      });
    };
    const deliver = (topic, data, from) => {
      (ls[topic] || []).forEach((f) => {
        try {
          f({ topic, data, peer: from, isMe: from === myId, sameTab: from === myId, kind: "viewer", by: null, guest: false });
        } catch (e) {}
      });
    };
    const setOk = (v) => {
      if (ok === v) return;
      ok = v;
      cl.forEach((f) => {
        try {
          f(v);
        } catch (e) {}
      });
    };
    const list = () => [...snap()].map((p) => ({ peer: p.peer, presence: p.presence }));
    const bcast = (msg, except) => {
      conns.forEach((c, id) => {
        if (id !== except && c.open)
          try {
            c.send(msg);
          } catch (e) {}
      });
    };
    const sendPeers = () => bcast({ t: "peers", list: list() });
    await new Promise((res, rej) => {
      if (asHub) {
        peer = new Peer(PFX + name);
        peer.on("open", (id) => {
          myId = id;
          setOk(true);
          fire();
          res();
        });
        peer.on("connection", (c) => {
          c.on("open", () => {
            conns.set(c.peer, c);
            c.send({ t: "peers", list: list() });
          });
          c.on("data", (m) => {
            if (!m || typeof m !== "object") return;
            if (m.t === "pr") {
              peers.set(c.peer, { presence: m.p || {}, at: Date.now() });
              sendPeers();
              fire();
            } else if (m.t === "ev") {
              deliver(m.topic, m.data, c.peer);
            }
          });
          const gone = () => {
            conns.delete(c.peer);
            if (peers.delete(c.peer)) {
              sendPeers();
              fire();
            }
          };
          c.on("close", gone);
          c.on("error", gone);
        });
        peer.on("error", (e) => {
          if (!ok) rej(e);
        });
        peer.on("disconnected", () => {
          try {
            peer.reconnect();
          } catch (e) {}
        });
      } else {
        peer = new Peer();
        let tries = 0;
        const connect = () => {
          if (dead) return;
          const c = peer.connect(PFX + name, { reliable: true });
          hub = c;
          c.on("open", () => {
            setOk(true);
            c.send({ t: "pr", p: pres });
            res();
          });
          c.on("data", (m) => {
            if (!m || typeof m !== "object") return;
            if (m.t === "peers") {
              peers = new Map(m.list.filter((x) => x.peer !== myId).map((x) => [x.peer, { presence: x.presence, at: Date.now() }]));
              fire();
            } else if (m.t === "ev" && m.from === PFX + name) deliver(m.topic, m.data, m.from);
          });
          c.on("close", () => {
            setOk(false);
            peers.clear();
            fire();
            if (!dead) setTimeout(connect, 2500);
          });
        };
        peer.on("open", (id) => {
          myId = id;
          connect();
        });
        peer.on("error", (e) => {
          if (e && e.type === "peer-unavailable") {
            if (++tries > 40 && !ok) return rej(e);
            setTimeout(connect, 3000);
          } else if (!ok && e && e.type !== "network") rej(e);
        });
      }
      setTimeout(
        () => {
          if (!ok) rej(new Error("timeout"));
        },
        asHub ? 12000 : 150000,
      );
    });
    addEventListener("pagehide", () => {
      try {
        peer.destroy();
      } catch (e) {}
    });
    return {
      name,
      emit: async (topic, data) => {
        deliver(topic, data, myId);
        if (asHub) bcast({ t: "ev", topic, data, from: myId });
        else if (hub && hub.open) hub.send({ t: "ev", topic, data });
      },
      on: (t, f) => {
        (ls[t] = ls[t] || []).push(f);
        return () => {
          ls[t] = (ls[t] || []).filter((x) => x !== f);
        };
      },
      presence: async (p) => {
        for (const k in p) {
          if (p[k] === null) delete pres[k];
          else pres[k] = p[k];
        }
        pres = { ...pres };
        if (asHub) sendPeers();
        else if (hub && hub.open) hub.send({ t: "pr", p: pres });
        fire();
      },
      peers: snap,
      onPeers: (f) => {
        pl.push(f);
        setTimeout(() => f({ peers: snap(), joined: snap(), left: [], updated: [] }), 0);
        return () => {};
      },
      connected: () => ok,
      onConnection: (f) => {
        cl.push(f);
        setTimeout(() => f(ok), 0);
        return () => {};
      },
      leave: async () => {
        dead = true;
        try {
          peer.destroy();
        } catch (e) {}
      },
    };
  }
  return { join };
})();
/* combine several rooms into one (host listens on native + p2p) */
window.TFHmerge = function (rs) {
  rs = rs.filter(Boolean);
  if (rs.length === 1) return rs[0];
  const all = () => {
    const seen = new Set(),
      out = [];
    rs.forEach((r) => {
      try {
        r.peers().forEach((p) => {
          if (p.isMe) {
            if (seen.has("__me")) return;
            seen.add("__me");
          }
          if (seen.has(p.peer)) return;
          seen.add(p.peer);
          out.push(p);
        });
      } catch (e) {}
    });
    return Object.freeze(out);
  };
  return {
    name: rs[0].name,
    emit: (t, d) => Promise.all(rs.map((r) => r.emit(t, d).catch(() => {}))).then(() => {}),
    on: (t, f) => {
      const u = rs.map((r) => r.on(t, f));
      return () => u.forEach((x) => x());
    },
    presence: (p) => Promise.all(rs.map((r) => r.presence(p).catch(() => {}))).then(() => {}),
    peers: all,
    onPeers: (f) => {
      let last = [];
      const h = () => {
        const cur = all(),
          pi = new Set(last.map((p) => p.peer)),
          ci = new Set(cur.map((p) => p.peer));
        const ch = { peers: cur, joined: cur.filter((p) => !pi.has(p.peer)), left: last.filter((p) => !ci.has(p.peer)), updated: [] };
        last = cur;
        f(ch);
      };
      const u = rs.map((r) => r.onPeers(h));
      return () => u.forEach((x) => x());
    },
    direct: () => rs.reduce((n, r) => n + (r.direct ? r.direct() : 0), 0),
    fastTo: (c) => rs.some((r) => r.fastTo && r.fastTo(c)),
    connected: () => rs.some((r) => r.connected()),
    onConnection: (f) => {
      const u = rs.map((r) => r.onConnection(() => f(rs.some((r) => r.connected()))));
      return () => u.forEach((x) => x());
    },
    leave: () => Promise.all(rs.map((r) => r.leave().catch(() => {}))),
  };
};

/* ===== local room (same browser, several tabs) — for testing: ?net=local ===== */
window.TFHLocal = (function () {
  function wsChan(url, room) {
    const c = { onmessage: null, q: [], ws: null };
    const open = () => {
      const ws = new WebSocket(url);
      c.ws = ws;
      ws.onopen = () => {
        ws.send(JSON.stringify({ join: room }));
        c.q.splice(0).forEach((m) => ws.send(m));
      };
      ws.onmessage = (e) => {
        try {
          c.onmessage && c.onmessage({ data: JSON.parse(e.data) });
        } catch (x) {}
      };
      ws.onclose = () => setTimeout(open, 800);
    };
    open();
    c.postMessage = (o) => {
      const m = JSON.stringify(o);
      if (c.ws && c.ws.readyState === 1) c.ws.send(m);
      else c.q.push(m);
    };
    c.close = () => {
      try {
        c.ws.onclose = null;
        c.ws.close();
      } catch (e) {}
    };
    return c;
  }
  function join(name, asHub) {
    /* same browser: BroadcastChannel · test lab (several browsers): ?ws=ws://host:port */
    const wsu = (location.search.match(/[?&]ws=([^&]+)/) || [])[1];
    const ch = wsu ? wsChan(decodeURIComponent(wsu), "tfm-local-" + name) : new BroadcastChannel("tfm-local-" + name);
    const myId = asHub ? "hub-" + name : "p-" + Math.random().toString(36).slice(2, 10);
    const ls = {}, pl = [], cl = [];
    let pres = {}, peers = new Map(), last = [], dead = false;
    const snap = () => {
      const m = new Map(peers);
      m.set(myId, { presence: pres, at: Date.now() });
      return Object.freeze([...m].map(([id, v]) => Object.freeze({ peer: id, by: null, isMe: id === myId, sameTab: id === myId, kind: "viewer", guest: false, presence: v.presence || {}, updatedAt: v.at || Date.now() })));
    };
    const fire = () => {
      const cur = snap(), pi = new Set(last.map((p) => p.peer)), ci = new Set(cur.map((p) => p.peer));
      const ch2 = { peers: cur, joined: cur.filter((p) => !pi.has(p.peer)), left: last.filter((p) => !ci.has(p.peer)), updated: cur.filter((p) => pi.has(p.peer)) };
      last = cur;
      pl.forEach((f) => { try { f(ch2); } catch (e) {} });
    };
    const deliver = (topic, data, from) => (ls[topic] || []).forEach((f) => { try { f({ topic, data, peer: from, isMe: from === myId }); } catch (e) {} });
    ch.onmessage = (e) => {
      const m = e.data;
      if (dead || !m || m.from === myId) return;
      if (m.t === "pr") { const was = peers.has(m.from); peers.set(m.from, { presence: m.p || {}, at: Date.now() }); if (!was && !m.re) post({ t: "pr", p: pres, re: 1 }); fire(); }
      else if (m.t === "bye") { if (peers.delete(m.from)) fire(); }
      else if (m.t === "ev") {
        /* hub-and-spoke: players hear only the hub, the hub hears everyone */
        if (asHub || m.hub) deliver(m.topic, m.data, m.from);
      }
    };
    const post = (o) => { try { ch.postMessage(Object.assign({ from: myId }, o)); } catch (e) {} };
    const beat = setInterval(() => {
      post({ t: "pr", p: pres, re: 1 });
      const t = Date.now();
      let ch3 = false;
      peers.forEach((v, k) => { if (t - v.at > 9000) { peers.delete(k); ch3 = true; } });
      if (ch3) fire();
    }, 2500);
    addEventListener("pagehide", () => post({ t: "bye" }));
    post({ t: "pr", p: pres });
    setTimeout(fire, 0);
    return Promise.resolve({
      name,
      emit: async (topic, data) => { deliver(topic, data, myId); post({ t: "ev", topic, data, hub: !!asHub }); },
      on: (t, f) => { (ls[t] = ls[t] || []).push(f); return () => { ls[t] = (ls[t] || []).filter((x) => x !== f); }; },
      presence: async (p) => { for (const k in p) { if (p[k] === null) delete pres[k]; else pres[k] = p[k]; } pres = { ...pres }; post({ t: "pr", p: pres, re: 1 }); fire(); },
      peers: snap,
      onPeers: (f) => { pl.push(f); setTimeout(() => f({ peers: snap(), joined: snap(), left: [], updated: [] }), 0); return () => {}; },
      connected: () => !dead,
      onConnection: (f) => { cl.push(f); setTimeout(() => f(true), 0); return () => {}; },
      leave: async () => { dead = true; clearInterval(beat); post({ t: "bye" }); try { ch.close(); } catch (e) {} },
    });
  }
  return { join };
})();

/* ===== joining a room: every available way at once, merged into one ===== */
window.TFMTransport = (function () {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const ONCL = /(^|\.)(claudeusercontent\.com|claude\.ai)$/.test(location.hostname);
  const LOCAL = /[?&]net=local\b/.test(location.search);
  const NS = "n"; /* room namespace of this platform (separate from the old site's rooms) */
  let native = undefined, nativeUp = null;
  async function nativeRoom() {
    if (native) return native;
    if (!nativeUp)
      nativeUp = (async () => {
        for (let i = 0; i < (ONCL ? 160 : 0) && !(window.claude && typeof window.claude.use === "function"); i++) await sleep(250);
        if (!(window.claude && typeof window.claude.use === "function")) return null;
        try { return await window.claude.use("room"); } catch (e) { return null; }
      })().then((r) => { if (r) native = r; else nativeUp = null; return r; });
    return Promise.race([nativeUp, sleep(ONCL ? 120000 : 15000).then(() => null)]);
  }
  async function join(code, asHost) {
    const name = NS + code;
    if (LOCAL) return { room: await window.TFHLocal.join(name, asHost), via: "local" };
    let nat = null, p2p = null, via = "";
    const r = await nativeRoom();
    if (r) {
      for (let k = 0; k < 3 && !nat; k++) {
        try { nat = await Promise.race([r.join("tfm-" + name), sleep(ONCL ? 25000 : 15000).then(() => null)]); } catch (e) { nat = null; }
        if (!nat && k < 2) await sleep(1000);
      }
    }
    if (!ONCL && (asHost || !nat)) {
      try { p2p = await window.TFHRelay.join(name, asHost); via = "relay"; } catch (e) { p2p = null; }
      if (!p2p) { try { p2p = await window.TFHP2P.join(name, asHost); via = "p2p"; } catch (e) { p2p = null; } }
    }
    const g = nat || p2p ? window.TFHmerge([nat, p2p]) : null;
    return { room: g, via: [nat ? "claude" : "", via].filter(Boolean).join("+") };
  }
  return { join, ONCL, LOCAL };
})();
