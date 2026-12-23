/* =====================================================================
   تفهمني — الصوت (جديد بالكامل)
   كل الأصوات مولّدة بالمتصفح (WebAudio) بدون ملفات:
   - مؤثرات قصيرة ناعمة لكل إجراء (نفس الأسماء اللي تستدعيها الألعاب: click, win, tick…)
   - موسيقى خلفية هادئة للقوائم وغرفة الانتظار فقط، تختفي أثناء الألعاب
   - زرّين مستقلين: المؤثرات والموسيقى (يتذكرهم المتصفح)
   ===================================================================== */
(function () {
  "use strict";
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
  };
  const ST = { fx: LS.get("tfm-fx", true), mus: LS.get("tfm-mus", true) };
  let AC = null,
    OUT = null,
    FXG = null,
    MUSG = null;
  function ctx() {
    if (AC) return AC;
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    try {
      AC = new C();
      OUT = AC.createDynamicsCompressor();
      OUT.threshold.value = -14;
      OUT.ratio.value = 4;
      OUT.connect(AC.destination);
      FXG = AC.createGain();
      FXG.gain.value = ST.fx ? 0.55 : 0;
      FXG.connect(OUT);
      MUSG = AC.createGain();
      MUSG.gain.value = 0;
      MUSG.connect(OUT);
    } catch (e) {
      AC = null;
    }
    return AC;
  }
  /* المتصفح يسمح بالصوت بعد أول لمسة فقط */
  const unlock = () => {
    const c = ctx();
    /* الآيفون يسميها interrupted بعد مكالمة أو قفل الشاشة */
    if (c && c.state !== "running") c.resume().catch(() => {});
    prep();
  };
  ["pointerdown", "keydown", "touchstart"].forEach((e) => addEventListener(e, unlock, { passive: true }));

  /* ---------- building blocks ---------- */
  function tone(f, d, o) {
    const c = ctx();
    if (!c || !ST.fx) return;
    o = o || {};
    const t = c.currentTime + (o.at || 0);
    const osc = c.createOscillator(),
      g = c.createGain();
    osc.type = o.type || "sine";
    osc.frequency.setValueAtTime(f, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t + d);
    const v = o.vol == null ? 0.35 : o.vol;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + (o.att || 0.008));
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    osc.connect(g);
    if (o.lp) {
      const fl = c.createBiquadFilter();
      fl.type = "lowpass";
      fl.frequency.value = o.lp;
      g.connect(fl);
      fl.connect(FXG);
    } else g.connect(FXG);
    osc.start(t);
    osc.stop(t + d + 0.05);
  }
  let NB = null;
  function noiseBuf() {
    const c = ctx();
    if (!c) return null;
    if (NB) return NB;
    NB = c.createBuffer(1, c.sampleRate * 1.2, c.sampleRate);
    const d = NB.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return NB;
  }
  function noise(d, o) {
    const c = ctx();
    if (!c || !ST.fx) return;
    o = o || {};
    const t = c.currentTime + (o.at || 0);
    const s = c.createBufferSource();
    s.buffer = noiseBuf();
    const f = c.createBiquadFilter();
    f.type = o.ft || "bandpass";
    f.frequency.setValueAtTime(o.f || 1800, t);
    if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + d);
    f.Q.value = o.q || 1;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.vol || 0.3, t + (o.att || 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(f);
    f.connect(g);
    g.connect(FXG);
    s.start(t);
    s.stop(t + d + 0.05);
  }
  const N = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const arp = (notes, step, o) => notes.forEach((m, i) => tone(N(m), (o && o.d) || 0.22, Object.assign({ type: "triangle", vol: 0.22 }, o, { at: i * step })));

  /* ---------- the palette ---------- */
  const FX = {
    laser: () => (tone(1500, 0.32, { type: "sawtooth", vol: 0.13, to: 160, lp: 3800 }), tone(760, 0.26, { type: "sine", vol: 0.16, to: 110 })),
    /* قناصة: فرقعة حادة، دفعة ثقيلة، صدى يبعد بين المباني، ثم الترباس */
    sniper: () => {
      noise(0.05, { f: 3200, q: 0.3, vol: 1.2, ft: "highpass", att: 0.0006 });
      noise(0.13, { f: 1900, f2: 700, q: 0.6, vol: 1.3, att: 0.001 });
      noise(0.36, { f: 2200, f2: 260, q: 0.4, vol: 0.95, ft: "lowpass", att: 0.001 });
      tone(720, 0.09, { type: "sawtooth", vol: 0.5, to: 130, att: 0.001 });
      tone(190, 0.26, { type: "triangle", vol: 0.8, to: 52, att: 0.001 });
      tone(75, 0.5, { type: "sine", vol: 0.5, to: 34, att: 0.004 });
      [[0.16, 0.42, 1300], [0.34, 0.27, 950], [0.58, 0.16, 700], [0.86, 0.09, 520]].forEach(([at, vol, f]) => noise(0.42, { f, f2: 240, q: 0.6, vol, at, att: 0.02 }));
    },
    /* حلقة النار */
    fireUp: () => (tone(420, 0.34, { type: "sawtooth", vol: 0.2, to: 1250, lp: 3200 }), noise(0.4, { f: 500, f2: 3400, q: 0.8, vol: 0.4 })),
    fireDn: () => (tone(900, 0.36, { type: "triangle", vol: 0.32, to: 260 }), noise(0.38, { f: 2200, f2: 380, q: 0.8, vol: 0.28 })),
    jumpUp: () => (tone(300, 0.17, { type: "triangle", vol: 0.3, to: 720 }), noise(0.1, { f: 1500, f2: 3200, q: 0.7, vol: 0.14 })),
    land: () => (tone(150, 0.12, { type: "sine", vol: 0.42, to: 62, att: 0.002 }), noise(0.08, { f: 520, q: 0.6, vol: 0.25, ft: "lowpass" })),
    whistle: () => (tone(1500, 0.16, { type: "sine", vol: 0.3, to: 2300 }), tone(1700, 0.42, { type: "sine", vol: 0.32, to: 1250, at: 0.19 })),
    radar: () => [0, 0.34, 0.68].forEach((at) => tone(1180, 0.3, { type: "sine", vol: 0.26, to: 1140, at })),
    pump: (k) => (noise(0.17, { f: 420 + (k || 0) * 60, f2: 1500, q: 0.6, vol: 0.3, att: 0.02 }), tone(150 + (k || 0) * 14, 0.2, { type: "sine", vol: 0.32, to: 260 + (k || 0) * 22 })),
    creak: () => (tone(520, 0.14, { type: "sawtooth", vol: 0.05, to: 760, lp: 1800 }), tone(610, 0.12, { type: "sawtooth", vol: 0.05, to: 480, lp: 1700, at: 0.1 })),
    popBal: () => (noise(0.09, { f: 2600, q: 0.3, vol: 1.2, ft: "highpass", att: 0.0006 }), noise(0.28, { f: 900, f2: 180, q: 0.5, vol: 0.9, ft: "lowpass", att: 0.001 }), tone(260, 0.16, { type: "triangle", vol: 0.5, to: 60, att: 0.001 })),
    swing: () => noise(0.16, { f: 700, f2: 2400, q: 0.9, vol: 0.28 }),
    punch: () => (noise(0.07, { f: 1300, q: 0.6, vol: 0.8, att: 0.001 }), tone(190, 0.16, { type: "sine", vol: 0.7, to: 60, att: 0.002 })),
    punchBig: () => (noise(0.12, { f: 900, q: 0.5, vol: 1, att: 0.001 }), tone(150, 0.4, { type: "sine", vol: 0.85, to: 38, att: 0.002 }), tone(300, 0.45, { type: "triangle", vol: 0.25, to: 1300, at: 0.05 })),
    shieldUp: () => (tone(880, 0.35, { type: "triangle", vol: 0.3, to: 1760 }), tone(1320, 0.4, { type: "sine", vol: 0.2, at: 0.05 })),
    burn: () => (noise(0.75, { f: 2600, f2: 320, q: 0.5, vol: 0.75, att: 0.004 }), tone(520, 0.5, { type: "sawtooth", vol: 0.18, to: 80, lp: 1800 }), tone(88, 0.4, { type: "sine", vol: 0.5, to: 36 })),
    /* سباق النجاة */
    thud: () => (noise(0.09, { f: 700, q: 0.6, vol: 0.8, ft: "lowpass", att: 0.001 }), tone(170, 0.2, { type: "sine", vol: 0.6, to: 58, att: 0.002 })),
    rockRoar: () => (tone(70, 1.1, { type: "sawtooth", vol: 0.3, to: 44, lp: 420, att: 0.12 }), noise(1.1, { f: 260, f2: 120, q: 0.8, vol: 0.6, ft: "lowpass", att: 0.1 })),
    rockHit: () => (noise(0.12, { f: 900, q: 0.5, vol: 1, att: 0.001 }), noise(0.7, { f: 420, f2: 70, q: 0.6, vol: 0.9, ft: "lowpass", at: 0.03 }), tone(110, 0.6, { type: "sine", vol: 0.8, to: 32, att: 0.002 })),
    /* شحن سهم القوة */
    chg: (p) => tone(190 + p * 560, 0.09, { type: "triangle", vol: 0.1 + p * 0.09, to: 210 + p * 600 }),
    /* طاولة التصادم */
    puckGo: (p) => (noise(0.7 + (p || 0.4) * 0.8, { f: 900 + (p || 0.4) * 1400, f2: 300, q: 0.7, vol: 0.12 + (p || 0.4) * 0.2, att: 0.02 }), tone(170, 0.12, { type: "sine", vol: 0.4, to: 80, att: 0.002 })),
    railHit: (s) => {
      const v = Math.min(1, 0.2 + (s || 2) / 8);
      noise(0.05, { f: 1500, q: 1, vol: 0.5 * v, att: 0.001 });
      tone(560, 0.12, { type: "triangle", vol: 0.4 * v, to: 300, att: 0.001 });
    },
    /* المربعات المتساقطة */
    tileWarn: () => (tone(330, 0.2, { type: "square", vol: 0.13, lp: 1600 }), tone(247, 0.3, { type: "square", vol: 0.13, lp: 1400, at: 0.17 })),
    tileFall: () => (noise(0.09, { f: 1700, q: 0.7, vol: 0.65, att: 0.001 }), noise(0.5, { f: 520, f2: 90, q: 0.6, vol: 0.75, ft: "lowpass", at: 0.03 }), tone(120, 0.45, { type: "sine", vol: 0.5, to: 38, at: 0.02 })),
    fallOut: () => (tone(820, 0.75, { type: "triangle", vol: 0.34, to: 110 }), noise(0.6, { f: 1500, f2: 260, q: 0.6, vol: 0.6, at: 0.68 }), tone(80, 0.4, { type: "sine", vol: 0.45, to: 34, at: 0.68 })),
    /* تحدي الكرات */
    clack: (s) => {
      const v = Math.min(1, 0.25 + (s || 3) / 9);
      noise(0.05, { f: 2600, q: 1.2, vol: 0.7 * v, att: 0.001 });
      tone(980, 0.09, { type: "triangle", vol: 0.5 * v, to: 420, att: 0.001 });
      if (v > 0.7) tone(120, 0.3, { type: "sine", vol: 0.8 * v, to: 45, att: 0.002 });
    },
    bumper: () => (tone(240, 0.26, { type: "square", vol: 0.16, to: 760, lp: 2600 }), tone(480, 0.2, { type: "triangle", vol: 0.35, to: 1150, at: 0.02 })),
    boost: () => (tone(260, 0.42, { type: "sawtooth", vol: 0.14, to: 1500, lp: 3000 }), noise(0.4, { f: 700, f2: 4200, q: 0.8, vol: 0.4 })),
    drop: () => (tone(700, 0.7, { type: "triangle", vol: 0.4, to: 70 }), noise(0.5, { f: 420, f2: 90, q: 0.6, vol: 0.8, ft: "lowpass", at: 0.55 })),
    beat: () => (tone(70, 0.16, { type: "sine", vol: 0.75, to: 45, att: 0.004 }), tone(62, 0.18, { type: "sine", vol: 0.55, to: 40, at: 0.17, att: 0.004 }), tone(880, 0.05, { type: "sine", vol: 0.08 })),
    /* ترباس السلاح: سحب ثم رجوع */
    bolt: () => [[0, 3200, 0.3], [0.09, 2100, 0.34], [0.3, 2700, 0.3], [0.38, 3700, 0.4]].forEach(([at, f, vol]) => noise(0.04, { f, q: 2.5, vol, at })),
    /* ضغط الزناد والسلاح لسا يتلقّم */
    dry: () => (noise(0.025, { f: 3600, q: 3, vol: 0.4 }), noise(0.02, { f: 1800, q: 3, vol: 0.3, at: 0.05 })),
    hitmark: () => (tone(1900, 0.05, { type: "square", vol: 0.16 }), tone(1300, 0.09, { type: "square", vol: 0.16, at: 0.055 })),
    /* نفس الطلقة يسمعها اللي على الأرض: أبعد وأثقل */
    sniperFar: () => {
      noise(0.06, { f: 1900, q: 0.5, vol: 0.5, att: 0.001 });
      noise(0.45, { f: 800, f2: 140, q: 0.5, vol: 0.6, ft: "lowpass", att: 0.002, at: 0.02 });
      tone(95, 0.45, { type: "sine", vol: 0.45, to: 34, at: 0.02 });
      [[0.3, 0.2], [0.58, 0.11]].forEach(([at, vol]) => noise(0.5, { f: 480, f2: 130, q: 0.5, vol, ft: "lowpass", at, att: 0.04 }));
    },
    /* إيقاع الرقصة (6 ثواني) */
    party: () => {
      for (let i = 0; i < 12; i++) {
        const at = i * 0.5;
        tone(120, 0.16, { type: "sine", vol: 0.4, to: 45, at });
        noise(0.05, { f: 6500, q: 1, vol: 0.12, at: at + 0.25, ft: "highpass" });
        tone(N([57, 57, 60, 62, 57, 57, 64, 62][i % 8]), 0.2, { type: "square", vol: 0.07, lp: 1600, at: at + 0.25 });
        tone(N([69, 72, 76, 72][i % 4]), 0.14, { type: "triangle", vol: 0.1, at });
      }
    },
    tap: () => tone(1250, 0.05, { type: "sine", vol: 0.16, to: 900 }),
    click: () => tone(1100, 0.05, { type: "sine", vol: 0.15, to: 820 }),
    pick: () => tone(880, 0.07, { type: "triangle", vol: 0.18, to: 1320 }),
    key: () => tone(1500, 0.03, { type: "square", vol: 0.05, lp: 3000 }),
    open: () => noise(0.22, { f: 500, f2: 2600, q: 0.7, vol: 0.12, ft: "bandpass" }),
    close: () => noise(0.2, { f: 2400, f2: 500, q: 0.7, vol: 0.1 }),
    hide: () => noise(0.25, { f: 1800, f2: 400, q: 0.6, vol: 0.08 }),
    ok: () => arp([76, 83], 0.07, { d: 0.25, vol: 0.2 }),
    success: () => arp([72, 76, 79, 84], 0.06, { d: 0.3, vol: 0.18 }),
    no: () => tone(220, 0.22, { type: "square", vol: 0.1, to: 160, lp: 900 }),
    deny: () => (tone(200, 0.1, { type: "square", vol: 0.1, lp: 800 }), tone(180, 0.14, { type: "square", vol: 0.1, lp: 800, at: 0.11 })),
    lockIn: () => (tone(660, 0.06, { type: "triangle", vol: 0.2 }), tone(990, 0.16, { type: "triangle", vol: 0.18, at: 0.06 })),
    lock: () => noise(0.06, { f: 3000, q: 2, vol: 0.2 }),
    tick: () => tone(1800, 0.03, { type: "sine", vol: 0.1 }),
    tock: () => tone(1200, 0.03, { type: "sine", vol: 0.08 }),
    start: () => arp([67, 74, 79], 0.08, { d: 0.25, vol: 0.2 }),
    go: () => (tone(N(79), 0.35, { type: "sawtooth", vol: 0.12, lp: 3000 }), tone(N(86), 0.4, { type: "triangle", vol: 0.15, at: 0.02 })),
    count: () => tone(N(72), 0.14, { type: "triangle", vol: 0.2 }),
    pop: () => tone(520, 0.09, { type: "sine", vol: 0.22, to: 1200 }),
    coin: () => (tone(N(88), 0.08, { type: "square", vol: 0.07, lp: 5000 }), tone(N(95), 0.25, { type: "square", vol: 0.07, lp: 5000, at: 0.07 })),
    cash: () => [0, 0.08, 0.16, 0.24].forEach((a, i) => tone(N(88 + (i % 2) * 7), 0.12, { type: "square", vol: 0.05, lp: 5000, at: a })),
    win: () => (arp([72, 76, 79, 84, 88], 0.08, { d: 0.35, vol: 0.2 }), tone(N(84), 0.6, { type: "sine", vol: 0.12, at: 0.4 })),
    lose: () => arp([67, 63, 60], 0.14, { d: 0.3, vol: 0.16, type: "triangle" }),
    sparkle: () => arp([96, 100, 103, 108], 0.04, { d: 0.18, vol: 0.08, type: "sine" }),
    card: () => noise(0.06, { f: 4200, q: 1.5, vol: 0.18 }),
    shuffle: () => [0, 0.05, 0.1, 0.15, 0.2, 0.25].forEach((a) => noise(0.05, { f: 3800, q: 1.5, vol: 0.12, at: a })),
    roll: () => [0, 0.06, 0.12, 0.18, 0.24, 0.3, 0.36].forEach((a, i) => noise(0.05, { f: 250 + i * 30, q: 2, vol: 0.18, at: a, ft: "lowpass" })),
    drum: () => {
      for (let i = 0; i < 18; i++) noise(0.05, { f: 300, q: 1, vol: 0.06 + i * 0.008, at: i * 0.055, ft: "lowpass" });
    },
    wheel: () => [0, 0.07, 0.15, 0.24, 0.35, 0.48].forEach((a) => tone(2200, 0.02, { type: "square", vol: 0.05, at: a, lp: 4000 })),
    suspense: () => (tone(N(45), 1.4, { type: "sawtooth", vol: 0.06, lp: 500, att: 0.5 }), tone(N(52), 1.4, { type: "sawtooth", vol: 0.04, lp: 500, att: 0.5 })),
    boom: () => (noise(0.6, { f: 160, q: 0.8, vol: 0.5, ft: "lowpass" }), tone(70, 0.5, { type: "sine", vol: 0.4, to: 35 })),
    bump: () => tone(120, 0.12, { type: "sine", vol: 0.3, to: 60 }),
    hit: () => (tone(150, 0.1, { type: "sine", vol: 0.3, to: 70 }), noise(0.05, { f: 1200, vol: 0.1 })),
    glass: () => [0, 0.03, 0.07, 0.12].forEach((a, i) => tone(2600 + i * 500, 0.18, { type: "sine", vol: 0.06, at: a })),
    heart: () => (tone(90, 0.1, { type: "sine", vol: 0.35, to: 60 }), tone(90, 0.12, { type: "sine", vol: 0.28, to: 55, at: 0.16 })),
    blkUp: () => tone(600, 0.06, { type: "triangle", vol: 0.15, to: 900 }),
    blkDn: () => tone(700, 0.06, { type: "triangle", vol: 0.15, to: 450 }),
    trust: () => arp([60, 64, 67, 72], 0.05, { d: 0.5, vol: 0.12, type: "sine" }),
    betray: () => (tone(N(49), 0.5, { type: "sawtooth", vol: 0.1, lp: 1200 }), tone(N(52), 0.5, { type: "sawtooth", vol: 0.1, lp: 1200 })),
    dagash: () => (noise(0.12, { f: 900, vol: 0.25 }), tone(N(45), 0.3, { type: "square", vol: 0.1, lp: 900 })),
    join: () => arp([79, 84], 0.07, { d: 0.18, vol: 0.14 }),
    ready: () => arp([84, 91], 0.06, { d: 0.2, vol: 0.14 }),
    whoosh: () => noise(0.45, { f: 300, f2: 3000, q: 0.5, vol: 0.12 }),
    reveal: () => (noise(0.5, { f: 600, f2: 5000, q: 0.5, vol: 0.1 }), arp([79, 84, 91], 0.06, { d: 0.4, vol: 0.12, at: 0.2 })),
    fanfare: () => {
      arp([67, 72, 76, 79], 0.12, { d: 0.3, vol: 0.18, type: "sawtooth", lp: 2600 });
      [72, 76, 79, 84].forEach((m) => tone(N(m), 1.2, { type: "triangle", vol: 0.1, at: 0.55, att: 0.05 }));
    },
  };
  /* أي اسم تطلبه لعبة وما عندنا له صوت خاص = نقرة خفيفة بدل الصمت أو الخطأ */
  /* الطلقة تتجهز كملف صوت وحد مرة وحدة: تنطلق بنفس لحظة الضغطة، وبصوت عالي (بدون ما يكتمها ضاغط الصوت) */
  const PRE = { sniper: [1.4, 1, null], sniperFar: [1.3, 0.75, null] };
  function prep() {
    const Off = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!AC || !Off || PRE.on) return;
    PRE.on = 1;
    ["sniper", "sniperFar"].forEach((k) => {
      const P = PRE[k];
      try {
        const oc = new Off(1, Math.ceil(P[0] * 44100), 44100);
        const keep = [AC, FXG, NB, ST.fx];
        AC = oc;
        FXG = oc.createGain();
        FXG.connect(oc.destination);
        NB = null;
        ST.fx = true;
        try {
          FX[k]();
        } finally {
          [AC, FXG, NB, ST.fx] = keep;
        }
        const done = (b) => {
          const d = b.getChannelData(0);
          let pk = 0.01;
          for (let i = 0; i < d.length; i++) pk = Math.max(pk, Math.abs(d[i]));
          const g = 2.6 / pk; /* تشبّع خفيف يعطي الطلقة قوة */
          for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] * g);
          P[2] = b;
        };
        const r = oc.startRendering();
        if (r && r.then) r.then(done, () => {});
        else oc.oncomplete = (e) => done(e.renderedBuffer);
      } catch (e) {}
    });
  }
  function playPre(k) {
    const c = ctx(),
      P = PRE[k];
    if (!ST.fx) return;
    if (!c || !P[2]) return FX[k]();
    const s = c.createBufferSource(),
      g = c.createGain();
    s.buffer = P[2];
    g.gain.value = P[1];
    s.connect(g);
    g.connect(c.destination);
    s.start();
  }
  const sfx = new Proxy(FX, {
    get(o, k) {
      if (typeof k !== "string") return undefined;
      if (PRE[k] && k !== "on") return () => playPre(k);
      return o[k] || (() => FX.tap());
    },
  });

  /* ---------- music: calm generative loop (lobby / menus / results) ---------- */
  const Music = (function () {
    let want = "",
      on = "",
      timer = 0,
      step = 0;
    /* تتابع هادئ: Cmaj7 → Am7 → Fmaj7 → G6 */
    const PROG = [
      [48, 55, 64, 71],
      [45, 52, 60, 67],
      [41, 48, 57, 64],
      [43, 50, 59, 64],
    ];
    const LEAD = [76, 79, 83, 79, 76, 72, 74, 76, 72, 76, 79, 76, 74, 71, 72, 74];
    function voice(f, at, d, type, vol, lp) {
      const c = AC;
      const t = at;
      const o = c.createOscillator(),
        g = c.createGain(),
        fl = c.createBiquadFilter();
      o.type = type;
      o.frequency.value = f;
      fl.type = "lowpass";
      fl.frequency.value = lp;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.4, d / 3));
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(fl);
      fl.connect(g);
      g.connect(MUSG);
      o.start(t);
      o.stop(t + d + 0.1);
    }
    const BEAT = 0.42;
    function bar() {
      if (!AC || !on) return;
      const t0 = AC.currentTime + 0.05;
      const ch = PROG[Math.floor(step / 4) % PROG.length];
      if (step % 4 === 0) ch.forEach((m, i) => voice(N(m), t0, BEAT * 4.2, i ? "triangle" : "sine", i ? 0.05 : 0.08, 900));
      for (let k = 0; k < 2; k++) {
        const m = LEAD[(step * 2 + k) % LEAD.length];
        if ((step * 2 + k) % 3 !== 2) voice(N(m), t0 + k * (BEAT / 2), BEAT * 0.9, "sine", 0.035, 2400);
      }
      if (step % 2 === 0) {
        /* نبضة خفيفة */
        const s = AC.createBufferSource();
        s.buffer = noiseBuf();
        const f = AC.createBiquadFilter();
        f.type = "highpass";
        f.frequency.value = 7000;
        const g = AC.createGain();
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.02, t0 + 0.005);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.06);
        s.connect(f);
        f.connect(g);
        g.connect(MUSG);
        s.start(t0);
        s.stop(t0 + 0.1);
      }
      step++;
    }
    function apply() {
      const c = ctx();
      if (!c) return;
      const play = ST.mus && want && !document.hidden;
      const target = play ? 0.5 : 0;
      try {
        MUSG.gain.cancelScheduledValues(c.currentTime);
        MUSG.gain.setTargetAtTime(target, c.currentTime, 0.6);
      } catch (e) {}
      if (play && !on) {
        on = want;
        clearInterval(timer);
        timer = setInterval(bar, BEAT * 1000);
      } else if (!play && on) {
        const was = timer;
        on = "";
        setTimeout(() => {
          if (!on) clearInterval(was);
        }, 2500);
      }
    }
    document.addEventListener("visibilitychange", apply);
    return {
      set(mode) {
        want = mode || "";
        apply();
      },
      sync: apply,
    };
  })();

  /* صوت مستمر لحلقة النار: همهمة العمود + أزيز النار، يعلى ويحتدّ مع السرعة */
  function fireHum() {
    const c = ctx();
    if (!c) return null;
    const g = c.createGain(),
      s = c.createBufferSource(),
      f = c.createBiquadFilter(),
      sg = c.createGain(),
      o = c.createOscillator(),
      lp = c.createBiquadFilter(),
      og = c.createGain();
    g.gain.value = 0.0001;
    g.gain.setTargetAtTime(1, c.currentTime, 0.3);
    s.buffer = noiseBuf();
    s.loop = true;
    f.type = "bandpass";
    f.Q.value = 0.7;
    f.frequency.value = 500;
    sg.gain.value = 0.06;
    o.type = "sawtooth";
    o.frequency.value = 46;
    lp.type = "lowpass";
    lp.frequency.value = 170;
    og.gain.value = 0.16;
    s.connect(f), f.connect(sg), sg.connect(g);
    o.connect(lp), lp.connect(og), og.connect(g);
    g.connect(FXG);
    s.start();
    o.start();
    let dead = 0;
    return {
      set(k) {
        if (dead) return;
        const t = c.currentTime;
        f.frequency.setTargetAtTime(380 + k * 1700, t, 0.1);
        sg.gain.setTargetAtTime(0.05 + k * 0.15, t, 0.1);
        o.frequency.setTargetAtTime(42 + k * 46, t, 0.12);
      },
      stop() {
        if (dead) return;
        dead = 1;
        g.gain.setTargetAtTime(0.0001, c.currentTime, 0.12);
        s.stop(c.currentTime + 0.7);
        o.stop(c.currentTime + 0.7);
      },
    };
  }
  window.TFH_SOUND = {
    fireHum,
    sfx,
    play: (k) => {
      try {
        sfx[k]();
      } catch (e) {}
    },
    muted: () => !ST.fx,
    fxOn: () => ST.fx,
    musOn: () => ST.mus,
    setFx(v) {
      ST.fx = !!v;
      LS.set("tfm-fx", ST.fx);
      if (FXG) FXG.gain.value = ST.fx ? 0.55 : 0;
    },
    setMus(v) {
      ST.mus = !!v;
      LS.set("tfm-mus", ST.mus);
      Music.sync();
    },
    /* الموسيقى ملغية بالكامل بطلب صاحب الموقع: يبقى بس صوت المؤثرات */
    music: () => {},
  };
  /* مشهد ركلات الجزاء له سياق صوت خاص فيه ويتبع زر المؤثرات */
  window.TFH_AUDIO = { track() {} };
})();
