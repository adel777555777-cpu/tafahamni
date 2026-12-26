/* =====================================================================
   تفهمني — الصوت والموسيقى
   - لكل لعبة لحن خاص مؤلف لها، معزوف بآلات حقيقية (snd/*.mp3) بطبقتين متزامنتين:
     طبقة هادئة دائمًا، وطبقة حماس تدخل وتطلع حسب اللي يصير باللعبة.
   - المؤثرات الموسيقية معزوفة بنفس آلة لحن اللعبة وعلى نفس مقامه (snd/fx.mp3)،
     والمؤثرات الواقعية (ضرب، نار، طلقة…) مولّدة هنا.
   - القوائم والواجهة بدون موسيقى خلفية، ولها عائلة أصوات وحدة هادية (snd/ui.mp3): نقرات ونفَس هوا ونغمات لبّاد قصيرة.
     ما فيه صوتين نغميين فوق بعض: الأهم يمشي والثاني يسكت.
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
  const ST = { fx: LS.get("tfm-fx", true), mus: LS.get("tfm-mus2", true), vol: LS.get("tfm-mvol", 45) };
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
      FXG.gain.value = ST.fx ? 0.8 : 0;
      /* p119: نعومة: نقص الترددات الحادة اللي كانت تطلع «طقطقة» */
      const soften = AC.createBiquadFilter();
      soften.type = "lowpass";
      soften.frequency.value = 5200;
      soften.Q.value = 0.4;
      FXG.connect(soften);
      soften.connect(OUT);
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
    Smp.load();
    Ui.load();
    Music.sync();
  };
  ["pointerdown", "keydown", "touchstart"].forEach((e) => addEventListener(e, unlock, { passive: true }));

  /* توازن المؤثرات: كل صوت مقاس ومضبوط على مستوى نوعه (زر، تنبيه، فوز، ضربة) عشان ما يطلع واحد أعلى من غيره */
  let TRIM = 1;
  const TR = {jab: 0.7, jabFar: 1, tap: 0.81, click: 1.26, key: 1.29, open: 0.58, close: 0.58, hide: 2.75, lock: 0.79, tick: 0.99, tock: 0.95, blkUp: 0.21, blkDn: 0.2, card: 2.75, pick: 0.19, wheel: 0.57, dry: 2.32, bolt: 1.5, ok: 0.25, lockIn: 0.26, count: 0.26, join: 0.26, ready: 0.3, coin: 1.0, cash: 1.23, sparkle: 0.31, pop: 0.61, chg: 0.55, shuffle: 3.5, roll: 3.5, whoosh: 3.5, radar: 0.29, creak: 3.5, pump: 0.48, drum: 3.5, glass: 0.43, hitmark: 1.05, beat: 0.34, heart: 0.69, jumpUp: 0.76, land: 0.47, puckGo: 0.47, railHit: 2.26, swing: 3.5, suspense: 0.24, party: 0.25, deny: 0.36, start: 0.22, success: 0.31, no: 0.44, win: 0.31, lose: 0.39, reveal: 0.67, trust: 0.3, go: 0.56, shieldUp: 0.78, boost: 0.79, bumper: 0.68, tileWarn: 0.72, whistle: 0.56, laser: 0.73, thud: 0.38, bump: 0.95, hit: 0.98, clack: 2.66, fireUp: 0.77, fireDn: 0.69, fanfare: 0.6, betray: 0.69, dagash: 0.75, punch: 0.58, punchBig: 0.29, tileFall: 0.45, fallOut: 0.68, drop: 0.7, burn: 0.46, rockRoar: 0.97, rockHit: 0.25, boom: 0.89, popBal: 0.45};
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
    const v = (o.vol == null ? 0.35 : o.vol) * TRIM;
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
    g.gain.exponentialRampToValueAtTime((o.vol || 0.3) * TRIM, t + (o.att || 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(f);
    f.connect(g);
    g.connect(FXG);
    s.start(t);
    s.stop(t + d + 0.05);
  }
  const N = (m) => 440 * Math.pow(2, (m - 69) / 12);

  /* ---------- عينات الآلات: ملف واحد فيه كل الآلات ---------- */
  const TRK = {"cpl":{"l":60.0,"k":-1,"b":128,"m":1},"shf":{"l":60.0,"k":2,"b":96,"m":0},"run":{"l":51.2,"k":5,"b":150,"m":1},"champ":{"l":49.65517,"k":2,"b":116,"m":0},"tile":{"l":60.95238,"k":3,"b":126,"m":1},"fire":{"l":64.0,"k":-5,"b":120,"m":1},"lzr":{"l":65.08474,"k":3,"b":118,"m":1},"hnt":{"l":61.2766,"k":-5,"b":94,"m":1},"ball":{"l":66.20689,"k":4,"b":116,"m":0},"tbl":{"l":68.57143,"k":-2,"b":112,"m":0},"pen":{"l":62.95082,"k":2,"b":122,"m":0},"race":{"l":56.47059,"k":7,"b":136,"m":0},"stop":{"l":67.9646,"k":1,"b":113,"m":0},"bln":{"l":75.29413,"k":-3,"b":102,"m":0},"quiz":{"l":72.45283,"k":5,"b":106,"m":0},"trivia":{"l":65.08474,"k":0,"b":118,"m":0},"pasha":{"l":58.77551,"k":2,"b":98,"m":0},"khl":{"l":69.81819,"k":-4,"b":110,"m":1},"ltr":{"l":73.84615,"k":-2,"b":104,"m":0},"words":{"l":58.77551,"k":5,"b":98,"m":0},"memo":{"l":66.97673,"k":2,"b":86,"m":0},"clip":{"l":41.53846,"k":-3,"b":104,"m":1},"bet":{"l":71.11111,"k":-2,"b":108,"m":1},"thief":{"l":58.77551,"k":5,"b":98,"m":1},"meme":{"l":67.36841,"k":5,"b":114,"m":0},"sync":{"l":76.8,"k":3,"b":100,"m":0},"taste":{"l":61.2766,"k":-3,"b":94,"m":0},"eng":{"l":71.11111,"k":0,"b":108,"m":0},"mdq":{"l":75.29413,"k":-2,"b":102,"m":1},"glass":{"l":64.0,"k":-4,"b":90,"m":1},"tob":{"l":68.57143,"k":-3,"b":84,"m":1},"bra":{"l":45.0,"k":-4,"b":96,"m":0}};
  const SPR = {"mar":[[0.17,0.9,60],[1.12,0.9,72],[2.07,0.9,84]],"vib":[[3.02,1.5,60],[4.57,1.5,72],[6.12,1.5,84]],"cel":[[7.67,1.3,72],[9.02,1.3,84]],"harp":[[10.37,1.5,60],[11.92,1.5,72],[13.47,1.5,84]],"piz":[[15.02,0.7,48],[15.77,0.7,60],[16.52,0.7,72]],"kal":[[17.2699,1.1,60],[18.4199,1.1,72],[19.5699,1.1,84]],"nyl":[[20.7199,1.2,60],[21.9699,1.2,72]],"glo":[[23.2199,1.5,84],[24.7699,1.5,96]],"mbx":[[26.3199,1.3,72],[27.6699,1.3,84]],"pno":[[29.0199,1.3,60],[30.3699,1.3,72],[31.7199,1.3,84]],"xyl":[[33.0699,0.6,72],[33.7199,0.6,84]],"ep":[[34.3699,1.4,60],[35.8199,1.4,72]],"mut":[[37.2699,0.7,60],[38.0199,0.7,72]],"cla":[[38.7698,0.7,60],[39.5198,0.7,72]],"flu":[[40.2698,0.7,72],[41.0198,0.7,84]],"str":[[41.7698,1.1,48],[42.9198,1.1,60],[44.0698,1.1,72]],"dul":[[45.2198,1.1,60],[46.3698,1.1,72]],"stl":[[47.5198,1.1,60],[48.6698,1.1,72]],"brs":[[49.8198,1.0,48],[50.8698,1.0,60],[51.9198,1.0,72]],"hrn":[[52.9698,1.2,48],[54.2198,1.2,60]],"tim":[[55.4698,1.4,36],[56.9197,1.4,48]],"bel":[[58.3697,1.8,60],[60.2197,1.8,72]],"cho":[[62.0697,1.4,60],[63.5197,1.4,72]],"wbh":[[64.9697,0.35]],"wbl":[[65.3696,0.35]],"clv":[[65.7696,0.3]],"snp":[[66.1196,0.4]],"tri":[[66.5696,1.2]],"tam":[[67.8196,0.45]],"shk":[[68.3196,0.3]],"bon":[[68.6696,0.4]],"con":[[69.1196,0.5]],"rim":[[69.6696,0.35]],"crs":[[70.0696,1.8]],"cym":[[71.9196,1.2]],"kck":[[73.1696,0.5]],"tom":[[73.7196,0.7]]};
  const VQ = "?v=" + (window.TFM_BUILD || "1");
  const grab = (u) =>
    fetch(u + VQ)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(u))))
      .then((b) => new Promise((ok, no) => {
        const p = AC.decodeAudioData(b, ok, no);
        if (p && p.catch) p.catch(no);
      }));
  /* آلة كل لعبة: المؤثرات الموسيقية تطلع بنفس روح لحنها */
  const SIG = { cpl: "stl", shf: "mbx", run: "hrn", tile: "mar", fire: "kal", lzr: "ep", hnt: "vib", ball: "stl", tbl: "vib", pen: "brs", race: "xyl", stop: "glo", bln: "cla", quiz: "ep", trivia: "mut", pasha: "dul", khl: "harp", ltr: "kal", words: "nyl", memo: "ep", clip: "cel", bet: "vib", thief: "piz", meme: "pno", sync: "flu", taste: "nyl", eng: "mar", mdq: "dul", glass: "cel", tob: "pno", bra: "harp" };
  const Smp = {
    b: null, off: 0, st: 0, key: 0, sig: "mar",
    load() {
      if (this.st || !ctx()) return;
      this.st = 1;
      grab("snd/fx.mp3").then((b) => {
        /* علامة بداية الملف: تعوّض فرق فك الضغط بين المتصفحات */
        const d = b.getChannelData(0);
        let i = 0;
        while (i < d.length / 50 && Math.abs(d[i]) < 0.2) i++;
        this.off = i / b.sampleRate - 0.05;
        this.b = b;
      }).catch(() => setTimeout(() => (this.st = 0), 8000));
    },
    hit(e, at, vol, rate, dur) {
      const c = AC,
        t = c.currentTime + (at || 0),
        s = c.createBufferSource(),
        g = c.createGain();
      s.buffer = this.b;
      s.playbackRate.value = rate || 1;
      g.gain.setValueAtTime(vol * TRIM, t);
      const len = Math.min(e[1], (dur || 9) * (rate || 1));
      if (dur && len < e[1]) g.gain.setTargetAtTime(0.0001, t + len / (rate || 1) - 0.05, 0.05);
      s.connect(g);
      g.connect(FXG);
      s.start(t, Math.max(0, e[0] + this.off), len + 0.12);
    },
  };
  /* نوتة بآلة: m من سلم دو (72 = دو) وتنتقل لمقام لحن اللعبة الحالي */
  function note(ins, m, at, vol, dur) {
    if (!ctx() || !ST.fx) return;
    if (!Smp.b) return void (Smp.load(), at || soft());
    let k = Smp.key;
    m += k > 6 ? k - 12 : k;
    const L = SPR[ins === "*" ? Smp.sig : ins] || SPR.mar;
    let e = L[0];
    for (const x of L) if (Math.abs(x[2] - m) < Math.abs(e[2] - m)) e = x;
    Smp.hit(e, at, vol == null ? 0.4 : vol, Math.pow(2, (m - e[2]) / 12), dur);
  }
  const perc = (k, at, vol, rate) => ctx() && ST.fx && (Smp.b ? Smp.hit(SPR[k][0], at, vol == null ? 0.4 : vol, rate) : Smp.load());
  const run = (ins, L, step, vol, dur) => L.forEach((m, i) => note(ins, m, i * step, vol, dur));
  const chd = (ins, L, at, vol, dur) => L.forEach((m) => note(ins, m, at, vol, dur));
  const mn = () => (Music.minor() ? 1 : 0);
  /* قبل ما يوصل ملف الآلات: نقرة ناعمة جدًا */
  const soft = () => tone(620, 0.06, { type: "sine", vol: 0.12, to: 520 });

  /* ---------- the palette ---------- */
  const FX = {
    laser: () => (tone(980, 0.3, { type: "triangle", vol: 0.26, to: 150, lp: 2600 }), noise(0.22, { f: 2600, f2: 600, q: 1.2, vol: 0.2 }), note("vib", 84, 0, 0.14)),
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
    fireUp: () => (tone(300, 0.34, { type: "sine", vol: 0.22, to: 700 }), noise(0.4, { f: 500, f2: 3400, q: 0.8, vol: 0.4 })),
    fireDn: () => (tone(900, 0.36, { type: "triangle", vol: 0.32, to: 260 }), noise(0.38, { f: 2200, f2: 380, q: 0.8, vol: 0.28 })),
    jumpUp: () => (tone(300, 0.17, { type: "triangle", vol: 0.3, to: 720 }), noise(0.1, { f: 1500, f2: 3200, q: 0.7, vol: 0.14 })),
    land: () => (tone(150, 0.12, { type: "sine", vol: 0.42, to: 62, att: 0.002 }), noise(0.08, { f: 520, q: 0.6, vol: 0.25, ft: "lowpass" })),
    whistle: () => (tone(1500, 0.16, { type: "sine", vol: 0.3, to: 2300 }), tone(1700, 0.42, { type: "sine", vol: 0.32, to: 1250, at: 0.19 })),
    radar: () => [0, 0.34, 0.68].forEach((at) => note("vib", 84, at, 0.24)),
    pump: (k) => (noise(0.17, { f: 420 + (k || 0) * 60, f2: 1500, q: 0.6, vol: 0.3, att: 0.02 }), tone(150 + (k || 0) * 14, 0.2, { type: "sine", vol: 0.32, to: 260 + (k || 0) * 22 })),
    creak: () => (tone(520, 0.14, { type: "sawtooth", vol: 0.05, to: 760, lp: 1800 }), tone(610, 0.12, { type: "sawtooth", vol: 0.05, to: 480, lp: 1700, at: 0.1 })),
    popBal: () => (noise(0.09, { f: 2600, q: 0.3, vol: 1.2, ft: "highpass", att: 0.0006 }), noise(0.28, { f: 900, f2: 180, q: 0.5, vol: 0.9, ft: "lowpass", att: 0.001 }), tone(260, 0.16, { type: "triangle", vol: 0.5, to: 60, att: 0.001 })),
    swing: () => noise(0.16, { f: 700, f2: 2400, q: 0.9, vol: 0.28 }),
    /* الدف: ناعم وواضح — أنت دفيت (صاعد)، أنت اندفيت (بوينغ نازل)، غيرك (خفيف) */
    /* المسكة: خبطة كفوف على القماش ثم شدّة */
    shoveGot: () => (noise(0.045, { f: 1500, q: 0.6, vol: 0.5, att: 0.001 }), tone(130, 0.14, { type: "sine", vol: 0.6, to: 62, att: 0.002 }), noise(0.16, { f: 500, f2: 1100, q: 0.8, vol: 0.2, at: 0.05, att: 0.03 })),
    shoveMe: () => (noise(0.05, { f: 1100, q: 0.6, vol: 0.6, att: 0.001 }), tone(115, 0.2, { type: "sine", vol: 0.75, to: 48, att: 0.002 }), noise(0.18, { f: 420, f2: 950, q: 0.8, vol: 0.24, at: 0.05, att: 0.03 })),
    shoveFar: () => (noise(0.04, { f: 900, q: 0.7, vol: 0.13, att: 0.002 }), tone(125, 0.09, { type: "sine", vol: 0.15, to: 65, att: 0.003 })),
    /* لكمة: ضربة لحم قصيرة ومكتومة */
    jab: () => (noise(0.022, { f: 2300, q: 0.5, vol: 0.55, att: 0.0008 }), noise(0.085, { f: 620, q: 0.6, vol: 0.95, att: 0.001 }), tone(150, 0.17, { type: "sine", vol: 0.95, to: 46, att: 0.0015 })),
    jabFar: () => (noise(0.04, { f: 650, q: 0.7, vol: 0.18, att: 0.002 }), tone(150, 0.08, { type: "sine", vol: 0.16, to: 75, att: 0.003 })),
    punch: () => (noise(0.07, { f: 1300, q: 0.6, vol: 0.8, att: 0.001 }), tone(190, 0.16, { type: "sine", vol: 0.7, to: 60, att: 0.002 })),
    punchBig: () => (noise(0.12, { f: 900, q: 0.5, vol: 1, att: 0.001 }), tone(150, 0.4, { type: "sine", vol: 0.85, to: 38, att: 0.002 }), tone(300, 0.45, { type: "triangle", vol: 0.25, to: 1300, at: 0.05 })),
    shieldUp: () => run("harp", [72, 76, 79, 84], 0.05, 0.3),
    burn: () => (noise(0.75, { f: 2600, f2: 320, q: 0.5, vol: 0.75, att: 0.004 }), tone(520, 0.5, { type: "sawtooth", vol: 0.18, to: 80, lp: 1800 }), tone(88, 0.4, { type: "sine", vol: 0.5, to: 36 })),
    /* سباق النجاة */
    thud: () => (noise(0.09, { f: 700, q: 0.6, vol: 0.8, ft: "lowpass", att: 0.001 }), tone(170, 0.2, { type: "sine", vol: 0.6, to: 58, att: 0.002 })),
    rockRoar: () => (tone(70, 1.1, { type: "sawtooth", vol: 0.3, to: 44, lp: 420, att: 0.12 }), noise(1.1, { f: 260, f2: 120, q: 0.8, vol: 0.6, ft: "lowpass", att: 0.1 })),
    rockHit: () => (noise(0.12, { f: 900, q: 0.5, vol: 1, att: 0.001 }), noise(0.7, { f: 420, f2: 70, q: 0.6, vol: 0.9, ft: "lowpass", at: 0.03 }), tone(110, 0.6, { type: "sine", vol: 0.8, to: 32, att: 0.002 })),
    /* شحن سهم القوة */
    chg: (p) => note("mar", 60 + Math.round(p * 12), 0, 0.12 + p * 0.12, 0.25),
    /* طاولة التصادم */
    puckGo: (p) => (noise(0.7 + (p || 0.4) * 0.8, { f: 900 + (p || 0.4) * 1400, f2: 300, q: 0.7, vol: 0.12 + (p || 0.4) * 0.2, att: 0.02 }), tone(170, 0.12, { type: "sine", vol: 0.4, to: 80, att: 0.002 })),
    railHit: (s) => {
      const v = Math.min(1, 0.2 + (s || 2) / 8);
      noise(0.05, { f: 1500, q: 1, vol: 0.5 * v, att: 0.001 });
      tone(560, 0.12, { type: "triangle", vol: 0.4 * v, to: 300, att: 0.001 });
    },
    /* المربعات المتساقطة */
    tileWarn: () => (note("piz", 63, 0, 0.42), note("piz", 60, 0.16, 0.42), perc("wbl", 0, 0.25)),
    tileFall: () => (noise(0.09, { f: 1700, q: 0.7, vol: 0.65, att: 0.001 }), noise(0.5, { f: 520, f2: 90, q: 0.6, vol: 0.75, ft: "lowpass", at: 0.03 }), tone(120, 0.45, { type: "sine", vol: 0.5, to: 38, at: 0.02 })),
    fallOut: () => (tone(820, 0.75, { type: "triangle", vol: 0.34, to: 110 }), noise(0.6, { f: 1500, f2: 260, q: 0.6, vol: 0.6, at: 0.68 }), tone(80, 0.4, { type: "sine", vol: 0.45, to: 34, at: 0.68 })),
    /* تحدي الكرات */
    clack: (s) => {
      const v = Math.min(1, 0.25 + (s || 3) / 9);
      noise(0.05, { f: 2600, q: 1.2, vol: 0.7 * v, att: 0.001 });
      tone(980, 0.09, { type: "triangle", vol: 0.5 * v, to: 420, att: 0.001 });
      if (v > 0.7) tone(120, 0.3, { type: "sine", vol: 0.8 * v, to: 45, att: 0.002 });
    },
    bumper: () => (note("stl", 72, 0, 0.32), note("stl", 79, 0.06, 0.3)),
    boost: () => (noise(0.45, { f: 700, f2: 4200, q: 0.8, vol: 0.4 }), run("harp", [67, 72, 76, 79, 84], 0.045, 0.26)),
    drop: () => (tone(700, 0.7, { type: "triangle", vol: 0.4, to: 70 }), noise(0.5, { f: 420, f2: 90, q: 0.6, vol: 0.8, ft: "lowpass", at: 0.55 })),
    beat: () => (tone(70, 0.16, { type: "sine", vol: 0.75, to: 45, att: 0.004 }), tone(62, 0.18, { type: "sine", vol: 0.55, to: 40, at: 0.17, att: 0.004 }), tone(880, 0.05, { type: "sine", vol: 0.08 })),
    /* ترباس السلاح: سحب ثم رجوع */
    bolt: () => [[0, 3200, 0.3], [0.09, 2100, 0.34], [0.3, 2700, 0.3], [0.38, 3700, 0.4]].forEach(([at, f, vol]) => noise(0.04, { f, q: 2.5, vol, at })),
    /* ضغط الزناد والسلاح لسا يتلقّم */
    dry: () => (noise(0.025, { f: 3600, q: 3, vol: 0.4 }), noise(0.02, { f: 1800, q: 3, vol: 0.3, at: 0.05 })),
    hitmark: () => (perc("wbh", 0, 0.45), note("glo", 91, 0.03, 0.14)),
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
        perc("kck", at, 0.4);
        perc("tam", at + 0.25, 0.2);
        note("mar", [69, 72, 76, 72, 74, 77, 76, 72][i % 8], at, 0.3);
        note("piz", [57, 57, 60, 62][i % 4], at + 0.25, 0.3);
      }
    },
    tap: () => perc("rim", 0, 0.2, 1.25),
    click: () => perc("wbh", 0, 0.2, 1.1),
    pick: () => (note("*", 79, 0, 0.3), perc("wbh", 0, 0.12)),
    key: () => perc("rim", 0, 0.14, 1.5),
    open: () => (noise(0.18, { f: 500, f2: 2200, q: 0.7, vol: 0.07 }), note("harp", 76, 0, 0.18), note("harp", 83, 0.05, 0.16)),
    close: () => (noise(0.16, { f: 2000, f2: 500, q: 0.7, vol: 0.06 }), note("harp", 79, 0, 0.15), note("harp", 72, 0.05, 0.15)),
    hide: () => noise(0.25, { f: 1800, f2: 400, q: 0.6, vol: 0.08 }),
    ok: () => (note("*", 76, 0, 0.38), note("*", 84, 0.09, 0.42), note("glo", 96, 0.09, 0.08)),
    success: () => (run("*", [72, 76, 79, 84], 0.075, 0.36), chd("harp", [76, 79, 88], 0.3, 0.2), note("glo", 96, 0.3, 0.1)),
    no: () => (note("cla", 63, 0, 0.3, 0.2), note("cla", 60, 0.16, 0.32, 0.35), note("piz", 48, 0.16, 0.4)),
    deny: () => (note("piz", 58, 0, 0.4), note("piz", 54, 0.1, 0.4)),
    lockIn: () => (perc("snp", 0, 0.2), note("*", 72, 0.02, 0.32), note("*", 79, 0.1, 0.36)),
    lock: () => perc("clv", 0, 0.22),
    tick: () => perc("wbh", 0, 0.24),
    tock: () => perc("wbl", 0, 0.22),
    start: () => (run("*", [67, 72, 76], 0.09, 0.34), note("tim", 48, 0.18, 0.4)),
    go: () => (chd("brs", [60, 64, 67], 0, 0.22, 0.55), note("glo", 96, 0, 0.16), note("tim", 48, 0, 0.5), perc("cym", 0, 0.14)),
    count: () => (note("mar", 72, 0, 0.42), note("tim", 48, 0, 0.22)),
    pop: () => (perc("bon", 0, 0.22, 1.5), note("*", 84, 0, 0.2)),
    coin: () => (note("glo", 88, 0, 0.17), note("glo", 95, 0.07, 0.2), perc("tri", 0.07, 0.1)),
    cash: () => (run("glo", [84, 88, 91, 96], 0.07, 0.15), perc("tam", 0, 0.18), perc("tri", 0.21, 0.12)),
    win: () => (run("*", [67, 72, 76, 79], 0.1, 0.38), chd("brs", [60, 64, 67], 0.4, 0.2, 0.9), chd("harp", [72, 76, 84], 0.4, 0.26), note("tim", 48, 0.4, 0.45), perc("cym", 0.4, 0.14)),
    lose: () => (note("cla", 67, 0, 0.32, 0.25), note("cla", 63, 0.2, 0.32, 0.25), note("cla", 60, 0.4, 0.34, 0.6), chd("str", [48, 55, 63], 0.4, 0.2, 0.9)),
    sparkle: () => run("cel", [84, 88, 91, 96], 0.05, 0.24),
    /* عدّ نقاط طاولة التصادم: جرس صافي يطلع درجة مع كل قرص، وأغنى كل ما زادت قيمته */
    tbPt: (a) => {
      const d = [0, 2, 4, 7, 9],
        n = (a && a.n) | 0,
        v = (a && a.v) | 0,
        m = 72 + 12 * ((n / 5) | 0) * 0.5 + d[n % 5],
        f = N(m);
      if (!v) return tone(N(55), 0.09, { type: "sine", vol: 0.14 });
      tone(f, 0.32, { type: "sine", vol: 0.3, att: 0.003 });
      tone(f * 2, 0.16, { type: "sine", vol: 0.09, att: 0.003 });
      if (v >= 50) tone(f * 1.5, 0.3, { type: "sine", vol: 0.16, at: 0.055, att: 0.003 });
      if (v >= 100) tone(f * 2, 0.45, { type: "triangle", vol: 0.18, at: 0.11, att: 0.003 }), tone(f * 4, 0.3, { type: "sine", vol: 0.05, at: 0.13 });
    },
    tbSum: () => [72, 76, 79, 84].forEach((m, i) => tone(N(m), 0.55 - i * 0.05, { type: "sine", vol: 0.2, at: i * 0.07, att: 0.004 })),
    card: () => noise(0.06, { f: 4200, q: 1.5, vol: 0.18 }),
    shuffle: () => [0, 0.05, 0.1, 0.15, 0.2, 0.25].forEach((a) => noise(0.05, { f: 3800, q: 1.5, vol: 0.12, at: a })),
    roll: () => [0, 0.06, 0.12, 0.18, 0.24, 0.3, 0.36].forEach((a, i) => noise(0.05, { f: 250 + i * 30, q: 2, vol: 0.18, at: a, ft: "lowpass" })),
    drum: () => {
      for (let i = 0; i < 18; i++) noise(0.05, { f: 300, q: 1, vol: 0.06 + i * 0.008, at: i * 0.055, ft: "lowpass" });
    },
    wheel: () => [0, 0.07, 0.15, 0.24, 0.35, 0.48].forEach((a, i) => perc(i % 2 ? "wbl" : "wbh", a, 0.24)),
    suspense: () => (chd("str", mn() ? [48, 54, 60] : [47, 53, 59], 0, 0.28, 1.1), note("tim", 41, 0, 0.42), note("tim", 41, 0.22, 0.26), note("piz", 72, 0.5, 0.2)),
    boom: () => (noise(0.6, { f: 160, q: 0.8, vol: 0.5, ft: "lowpass" }), tone(70, 0.5, { type: "sine", vol: 0.4, to: 35 })),
    bump: () => tone(120, 0.12, { type: "sine", vol: 0.3, to: 60 }),
    hit: () => (tone(150, 0.1, { type: "sine", vol: 0.3, to: 70 }), noise(0.05, { f: 1200, vol: 0.1 })),
    glass: () => [96, 101, 93, 98].forEach((m, i) => note("cel", m, i * 0.04, 0.2)),
    heart: () => (tone(90, 0.1, { type: "sine", vol: 0.35, to: 60 }), tone(90, 0.12, { type: "sine", vol: 0.28, to: 55, at: 0.16 })),
    blkUp: () => note("*", 79, 0, 0.28),
    blkDn: () => note("*", 72, 0, 0.28),
    trust: () => (run("harp", [60, 64, 67, 72, 76], 0.07, 0.32), chd("cho", [60, 64, 67], 0.1, 0.16, 1.2)),
    betray: () => (chd("brs", [48, 54, 60], 0, 0.3, 0.7), note("tim", 41, 0, 0.6), note("bel", 60, 0.05, 0.25)),
    dagash: () => (note("tim", 41, 0, 0.6), chd("brs", [48, 55], 0, 0.28, 0.4), perc("tam", 0, 0.25)),
    join: () => (note("mar", 72, 0, 0.34), note("mar", 79, 0.09, 0.36)),
    ready: () => (note("vib", 76, 0, 0.32), note("vib", 83, 0.09, 0.32)),
    whoosh: () => noise(0.45, { f: 300, f2: 3000, q: 0.5, vol: 0.12 }),
    reveal: () => (perc("cym", 0, 0.12), run("harp", [67, 72, 76, 79, 84], 0.05, 0.3), note("glo", 96, 0.26, 0.14)),
    fanfare: () => {
      [[67, 0], [67, 0.14], [72, 0.28], [76, 0.56]].forEach(([m, at]) => (note("brs", m, at, 0.3, 0.3), note("mut", m, at, 0.18, 0.25)));
      chd("brs", [60, 64, 67], 0.84, 0.24, 1.1);
      note("brs", 79, 0.84, 0.3, 1.1);
      chd("harp", [72, 76, 79, 84], 0.84, 0.24);
      note("tim", 48, 0, 0.4), note("tim", 48, 0.28, 0.4), note("tim", 48, 0.84, 0.6);
      perc("crs", 0.84, 0.22);
    },
  };
  /* ---------- p119: أصوات أهدى ---------- */
  /* نقرة ناعمة بدل الخشبة، وضربات قتال مكتومة وقصيرة بدون فرقعة */
  const blip = (f, vol, d, to) => tone(f, d || 0.09, { type: "sine", vol, to: to || f * 0.92, att: 0.012 });
  const thump = (f, vol, d, air) => (tone(f, d, { type: "sine", vol, to: f * 0.5, att: 0.008 }), air && noise(d * 0.6, { f: air, q: 0.5, vol: vol * 0.35, ft: "lowpass", att: 0.01 }));
  Object.assign(FX, {
    tap: () => blip(520, 0.09, 0.07),
    click: () => blip(590, 0.1, 0.07),
    key: () => blip(660, 0.06, 0.05),
    lock: () => blip(440, 0.14, 0.11, 520),
    tick: () => blip(760, 0.07, 0.08),
    tock: () => blip(570, 0.07, 0.08),
    jab: () => thump(150, 0.32, 0.11, 700),
    jabFar: () => thump(140, 0.08, 0.08),
    punch: () => thump(160, 0.34, 0.12, 800),
    punchBig: () => thump(130, 0.45, 0.22, 650),
    shoveGot: () => thump(135, 0.25, 0.11, 600),
    shoveMe: () => thump(115, 0.32, 0.14, 500),
    shoveFar: () => thump(125, 0.07, 0.08),
    hit: () => thump(150, 0.2, 0.1, 600),
    thud: () => thump(130, 0.26, 0.14, 450),
    bump: () => thump(120, 0.16, 0.1),
    land: () => thump(120, 0.12, 0.08),
    jumpUp: () => tone(320, 0.12, { type: "sine", vol: 0.09, to: 520, att: 0.02 }),
    swing: () => noise(0.14, { f: 500, f2: 1200, q: 0.6, vol: 0.07, att: 0.04 }),
    hitmark: () => blip(1050, 0.11, 0.08),
    clack: (k) => blip(520, 0.08 + 0.2 * Math.min(1, (k || 3) / 9), 0.08, 330),
    railHit: (k) => blip(430, 0.05 + 0.12 * Math.min(1, (k || 2) / 8), 0.07, 300),
    bolt: () => (blip(300, 0.08, 0.06), tone(380, 0.06, { type: "sine", vol: 0.08, at: 0.12, att: 0.01 })),
    dry: () => blip(260, 0.09, 0.05),
    card: () => noise(0.07, { f: 1800, q: 0.7, vol: 0.07, att: 0.015 }),
    shuffle: () => noise(0.26, { f: 1500, f2: 900, q: 0.6, vol: 0.07, att: 0.05 }),
    roll: () => noise(0.35, { f: 260, f2: 420, q: 0.8, vol: 0.1, att: 0.06, ft: "lowpass" }),
    wheel: () => [0, 0.12, 0.27, 0.45].forEach((at) => tone(520, 0.08, { type: "sine", vol: 0.07, at, att: 0.012 })),
    beat: () => thump(70, 0.22, 0.16),
    heart: () => (thump(80, 0.18, 0.11), tone(72, 0.12, { type: "sine", vol: 0.13, at: 0.17, att: 0.01 })),
    laser: () => tone(820, 0.24, { type: "sine", vol: 0.17, to: 220, att: 0.015 }),
    sniper: () => (thump(140, 0.4, 0.22, 900), noise(0.3, { f: 700, f2: 200, q: 0.5, vol: 0.14, ft: "lowpass", att: 0.02, at: 0.06 })),
    sniperFar: () => thump(100, 0.18, 0.24, 450),
    popBal: () => (thump(240, 0.28, 0.12, 1800), blip(620, 0.08, 0.07, 240)),
    boom: () => thump(85, 0.3, 0.4, 320),
    burn: () => noise(0.45, { f: 900, f2: 250, q: 0.5, vol: 0.16, att: 0.05, ft: "lowpass" }),
    rockHit: () => thump(95, 0.34, 0.35, 350),
    rockRoar: () => noise(0.8, { f: 200, f2: 110, q: 0.7, vol: 0.2, att: 0.2, ft: "lowpass" }),
    tileFall: () => thump(110, 0.2, 0.3, 380),
    fallOut: () => tone(620, 0.55, { type: "sine", vol: 0.15, to: 150, att: 0.02 }),
    drop: () => tone(520, 0.5, { type: "sine", vol: 0.16, to: 110, att: 0.02 }),
    puckGo: (k) => (noise(0.45, { f: 700, f2: 300, q: 0.6, vol: 0.05 + (k || 0.4) * 0.08, att: 0.05 }), blip(150, 0.12, 0.1, 90)),
  });
  /* ---------- p122: الضروري بس (طلب صاحب الموقع) ----------
     أي مؤثر غير المذكور هنا ساكت: الطيحة، المسك، الدف، القفز، الفوز، النتيجة، النغمات والطقطقة. */
  const KEEP = new Set(["tap", "click", "pick", "lock", "lockIn", "count", "go", "ok", "no", "deny", "jab", "punch", "hit", "popBal", "boom", "clack", "railHit", "tbPt", "sniper", "sniperFar", "bolt", "dry", "hitmark", "laser"]);
  /* طلقة قناصة: تتولد مرة وحدة وتنحفظ (فرقعة، دفعة، ضربة واطية، ثم صدى يبعد) */
  let GUN = null;
  function gunBuf() {
    const c = ctx();
    if (!c) return null;
    if (GUN) return GUN;
    const sr = c.sampleRate,
      n = Math.floor(sr * 1.7),
      d = new Float32Array(n),
      body = new Float32Array(n);
    let lp = 0,
      lp2 = 0,
      tl = 0,
      ph = 0,
      seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 1073741823.5 - 1);
    const pole = (hz) => 1 - Math.exp((-6.2832 * hz) / sr);
    for (let i = 0; i < n; i++) {
      const t = i / sr,
        w = rnd();
      const k = pole(300 + 6500 * Math.exp(-t / 0.05));
      lp += k * (w - lp);
      lp2 += k * (lp - lp2);
      ph += (6.2832 * (45 + 150 * Math.exp(-t / 0.035))) / sr;
      body[i] = lp2 * 3.2 * Math.exp(-t / 0.085) * Math.min(1, t / 0.0006);
      tl += pole(180 + 900 * Math.exp(-t / 0.4)) * (rnd() - tl);
      d[i] = w * 1.3 * Math.exp(-t / 0.0045) + body[i] + Math.sin(ph) * 0.95 * Math.exp(-t / 0.13) + tl * 1.1 * Math.exp(-t / 0.5) * Math.min(1, t / 0.03);
    }
    [[0.17, 0.3], [0.37, 0.17], [0.66, 0.09]].forEach(([at, g]) => {
      const o = Math.floor(at * sr);
      let e = 0;
      for (let i = 0; i + o < n; i++) (e += pole(1400 - at * 1400) * (body[i] - e)), (d[i + o] += e * g * 2);
    });
    let pk = 0;
    for (let i = 0; i < n; i++) (d[i] = Math.tanh(d[i] * 1.5) * Math.min(1, (n - i) / (sr * 0.2))), (pk = Math.max(pk, Math.abs(d[i])));
    GUN = c.createBuffer(1, n, sr);
    const out = GUN.getChannelData(0);
    for (let i = 0; i < n; i++) out[i] = (d[i] / pk) * 0.95;
    return GUN;
  }
  /* يمر على المخرج مباشرة (بدون فلتر التنعيم) عشان تبقى فرقعة الطلقة */
  function gun(vol, cut) {
    const c = ctx();
    if (!c || !ST.fx) return;
    const s = c.createBufferSource(),
      g = c.createGain();
    s.buffer = gunBuf();
    g.gain.value = vol;
    if (cut) {
      const f = c.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = cut;
      s.connect(f);
      f.connect(g);
    } else s.connect(g);
    g.connect(OUT);
    s.start();
  }
  /* ترباس: تكتين معدنية هادية للسحب والإرجاع */
  const metal = (at, f, v) => (noise(0.035, { f, q: 3.5, vol: v, at, att: 0.001 }), tone(f * 0.42, 0.04, { type: "triangle", vol: v * 0.25, at, att: 0.001 }));
  Object.assign(FX, {
    sniper: () => gun(0.95),
    sniperFar: () => gun(0.34, 1100),
    bolt: () => (metal(0, 2400, 0.22), metal(0.09, 1700, 0.26), metal(0.28, 2100, 0.2), metal(0.36, 3000, 0.28)),
    dry: () => metal(0, 2800, 0.2),
    pick: () => blip(620, 0.08, 0.06),
    lockIn: () => blip(560, 0.12, 0.09),
    count: () => blip(520, 0.14, 0.1),
    go: () => blip(780, 0.16, 0.18),
    ok: () => blip(720, 0.13, 0.12),
    no: () => blip(240, 0.13, 0.14, 200),
    deny: () => blip(240, 0.1, 0.1, 200),
  });
  for (const k in FX) if (!KEEP.has(k)) FX[k] = () => {};
  /* نفس الصوت ما يتكرر ورا بعض بسرعة (كان يتراكم ويصير إزعاج) */
  const GAP = { tick: 0.45, tock: 0.45, land: 0.25, jumpUp: 0.2, swing: 0.22, hit: 0.12, thud: 0.18, bump: 0.2, jab: 0.1, jabFar: 0.2, punch: 0.12, punchBig: 0.3, shoveGot: 0.2, shoveMe: 0.2, shoveFar: 0.3, clack: 0.09, railHit: 0.12, beat: 0.5, click: 0.06, tap: 0.06, key: 0.05, boom: 0.3, laser: 0.2, creak: 0.3 };
  const SOFT = /^(tap|click|key|lock|tick|tock|jab|jabFar|punch|punchBig|shoveGot|shoveMe|shoveFar|hit|thud|bump|land|jumpUp|swing|hitmark|clack|railHit|bolt|dry|card|shuffle|roll|wheel|beat|heart|laser|sniper|sniperFar|popBal|boom|burn|rockHit|rockRoar|tileFall|fallOut|drop|puckGo)$/;
  const LASTT = {};
  const tooSoon = (k) => {
    const g = GAP[k],
      c = g && ctx();
    if (!c) return false;
    const t = c.currentTime;
    if (LASTT[k] != null && t - LASTT[k] < g) return true;
    LASTT[k] = t;
    return false;
  };
  /* أي اسم تطلبه لعبة وما عندنا له صوت = صمت (بدون خطأ) */
  const sfx = new Proxy(FX, {
    get(o, k) {
      if (typeof k !== "string") return undefined;
      const f = o[k] ? k : "";
      return (...a) => {
        if (!f || tooSoon(f)) return;
        TRIM = SOFT.test(f) ? 1 : Math.min(1, TR[f] || 1);
        try {
          return o[f](...a);
        } finally {
          TRIM = 1;
        }
      };
    },
  });

  /* ---------- موسيقى الألعاب: طبقتين متزامنتين تتفاعل مع اللعب ---------- */
  const Music = (function () {
    /* مراحل هادئة (شرح، نتيجة، انتظار…): الطبقة الأولى بس */
    const CALM = /^(ready|intro|lobby|rev|rv|res|rres|vres|over|final|fin|end|rend|reveal|rdone|mdone|done3|review|show|board|rank|setup|few|enter|deal|role|next|halt|m|rw)$/;
    /* مقدار الحماس وقت اللعب (الافتراضي 0.6) */
    const HOT = { cpl: 0.75, shf: 0.35, run: 0.75, fire: 0.7, tile: 0.7, lzr: 0.7, hnt: 0.55, race: 0.75, pen: 0.7, ball: 0.6, tbl: 0.55, memo: 0.35, clip: 0.3, taste: 0.35, sync: 0.4, words: 0.45, glass: 0.65, tob: 0.6, bra: 0.4, meme: 0.4, ltr: 0.5 };
    const PRE = 0.15,
      BUF = new Map();
    let cur = null, want = "", lvl = 0, hurry = 0, paused = 0, heatV = 0, heatT = 0, duck = 0, delta = 0, bus = null, lpf = null, tm = 0;
    function chain() {
      if (bus) return;
      bus = AC.createGain();
      lpf = AC.createBiquadFilter();
      lpf.type = "lowpass";
      lpf.frequency.value = 6500;
      bus.connect(lpf);
      lpf.connect(MUSG);
    }
    function get(id) {
      let p = BUF.get(id);
      if (p) return p;
      while (BUF.size > 1) {
        /* ما نحتفظ إلا بلحنين عشان ذاكرة الجوال */
        const k = [...BUF.keys()].find((x) => !cur || x !== cur.id);
        if (k == null) break;
        BUF.delete(k);
      }
      p = Promise.all([grab("snd/" + id + "_a.mp3"), grab("snd/" + id + "_b.mp3")]);
      BUF.set(id, p);
      p.catch(() => BUF.delete(id));
      return p;
    }
    const ramp = (g, v, k) => (g.gain.cancelScheduledValues(AC.currentTime), g.gain.setTargetAtTime(v, AC.currentTime, k));
    function halt(c, k) {
      ramp(c.g, 0, k || 0.35);
      c.s.forEach((x) => x.stop(AC.currentTime + (k || 0.35) * 5));
    }
    function begin(id, B) {
      chain();
      const T = TRK[id],
        g = AC.createGain(),
        gb = AC.createGain(),
        t = AC.currentTime + 0.06;
      g.gain.value = 0;
      gb.gain.value = 0;
      gb.connect(g);
      g.connect(bus);
      /* كل الأجهزة بالغرفة على نفس الموضع من اللحن */
      const at = PRE + ((((Date.now() + delta) / 1000 + 0.06) % T.l) + T.l) % T.l;
      const s = B.map((b, i) => {
        const x = AC.createBufferSource();
        x.buffer = b;
        x.loop = true;
        x.loopStart = PRE;
        x.loopEnd = PRE + T.l;
        x.connect(i ? gb : g);
        x.start(t, at);
        return x;
      });
      cur = { id, g, gb, s, rate: 1 };
      ramp(g, 1, 0.45);
      mix();
    }
    const heat = () => (performance.now() - heatT < 600 ? heatV : 0);
    function mix() {
      if (!cur || !AC) return;
      const on = lvl >= 0,
        h = on && lvl > 0 ? Math.min(1, Math.max(lvl, hurry ? 1 : 0, lvl + heat() * 0.45)) : 0;
      ramp(cur.gb, h * 0, 0.5); /* p122: بدون طبقة الحماس */
      /* آخر الثواني: اللحن يسرع شوي */
      const r = 1;
      if (r !== cur.rate) {
        cur.rate = r;
        cur.s.forEach((x) => x.playbackRate.setTargetAtTime(r, AC.currentTime, 0.12));
      }
      ramp(bus, (on ? 1 : 0) * (duck ? 0 : 1) * (paused ? 0.45 : 1), 0.25);
      lpf.frequency.setTargetAtTime(paused ? 500 : 6500, AC.currentTime, 0.2);
    }
    function sync() {
      if (!AC || AC.state !== "running") return;
      const play = ST.mus && want && !document.hidden;
      const phone = matchMedia("(pointer:coarse)").matches;
      ramp(MUSG, play ? (ST.vol / 100) * (phone ? 0.045 : 0.055) : 0, 0.3);
      if (!play) {
        if (cur && !tm) {
          const c = cur;
          tm = setTimeout(() => {
            tm = 0;
            if (!(ST.mus && want && !document.hidden) && cur === c) halt(c, 0.1), (cur = null);
          }, 1500);
        }
        return;
      }
      clearTimeout(tm);
      tm = 0;
      Smp.key = TRK[want].k;
      Smp.sig = SIG[want] || "mar";
      if (cur && cur.id === want) return mix();
      if (cur) halt(cur), (cur = null);
      const id = want;
      if (sync.w === id) return;
      sync.w = id;
      get(id).then(
        (B) => {
          sync.w = "";
          if (want === id && !cur && ST.mus && !document.hidden) begin(id, B);
          else sync();
        },
        () => setTimeout(() => (sync.w === id && (sync.w = ""), sync()), 6000),
      );
    }
    document.addEventListener("visibilitychange", sync);
    /* فيديو شغال بصوته (ميمها والمقاطع): الموسيقى تسكت له */
    setInterval(() => {
      if (!cur) return;
      const d = [...document.querySelectorAll("video")].some((v) => !v.paused && !v.muted && v.volume > 0 && !v.ended) ? 1 : 0;
      if (d !== duck) (duck = d), mix();
      else if (heat() || cur.ht) (cur.ht = heat() > 0), mix();
    }, 400);
    return {
      minor: () => (want && TRK[want] ? TRK[want].m : 0),
      sync,
      /* o: {id, ph, left, last, paused, now} */
      scene(o) {
        const oid = o && o.id === "bomb" ? "tile" : o && o.id; /* تبادل القنبلة تستخدم لحن أرض الحمم */
        const id = oid && TRK[oid] ? oid : "";
        let l = 0;
        if (id && o.ph && !CALM.test(o.ph)) l = HOT[id] || 0.6;
        if (id === "lzr" && o.ph === "show") l = 0.9;
        if (id === "run" && o.ph === "rres") l = 0;
        /* «وقفها صح»: سكوت تام وقت العد عشان الإيقاع ما يساعد على حساب الوقت */
        if (id === "stop" && o.ph === "run") l = -1;
        if (l > 0 && o.last) l = Math.min(1, l + 0.2);
        const h = l > 0 && o.left > 0 && o.left <= 6 ? 1 : 0,
          p = o && o.paused ? 1 : 0;
        if (o && o.now) delta = o.now - Date.now();
        if (id === want && l === lvl && h === hurry && p === paused && (cur || !id)) return;
        want = id;
        lvl = l;
        hurry = h;
        paused = p;
        if (!id) Smp.key = 0;
        sync();
      },
      heat(k) {
        heatV = k;
        heatT = performance.now();
      },
      /* للفحص */
      dbg: () => ({ want, lvl, hurry, paused, duck, on: cur && cur.id, b: cur && +cur.gb.gain.value.toFixed(2), m: MUSG && +MUSG.gain.value.toFixed(2), st: AC && AC.state, fx: !!Smp.b, off: Smp.off }),
    };
  })();

  /* ---------- أصوات الواجهة ---------- */
  const Ui = (function () {
    /* [بداية، طول] بالثواني */
    const E = {"tap":[0.1505,0.23],"key":[0.4401,0.165],"tick":[0.6649,0.194],"pick":[0.9186,0.542],"lock":[1.5208,0.318],"open":[1.8993,0.505],"close":[2.4643,0.462],"whoosh":[2.9861,0.733],"card":[3.7795,0.343],"shuffle":[4.1822,0.585],"ok":[4.8275,0.81],"join":[5.6971,0.843],"ready":[6.6,0.716],"no":[7.3756,0.629],"count":[8.0649,0.63],"start":[8.7549,0.998],"success":[9.8131,1.107],"cash":[10.9801,0.757],"reveal":[11.7967,1.397],"drum":[13.2541,1.216],"suspense":[14.5302,1.874],"boom":[16.4639,0.618],"fanfare":[17.1416,2.053],"pop":[19.2546,0.494],"coin":[19.8086,0.676]};
    /* الأهمية: 0 نقرات وهوا (ما تقاطع شي)، والباقي نغمات: الأعلى يسكّت الأقل */
    const P = { pick: 1, pop: 1, coin: 1, join: 1, cash: 1, ok: 2, ready: 2, count: 2, no: 3, success: 3, reveal: 3, drum: 3, suspense: 3, boom: 3, start: 4, fanfare: 5 };
    const AS = { hide: "close", lockIn: "lock", sparkle: "coin", click: "tap", win: "fanfare", go: "start" };
    const last = {};
    let b = null,
      off = 0,
      st = 0,
      cur = null;
    function load() {
      if (st || !ctx()) return;
      st = 1;
      grab("snd/ui.mp3")
        .then((x) => {
          /* علامة البداية تعوّض فرق فك الضغط بين المتصفحات */
          const d = x.getChannelData(0);
          let i = 0;
          while (i < d.length / 20 && Math.abs(d[i]) < 0.2) i++;
          off = i / x.sampleRate - 0.05;
          b = x;
        })
        .catch(() => setTimeout(() => (st = 0), 8000));
    }
    function play(k) {
      k = AS[k] || k;
      if (!E[k]) return false;
      const c = ctx();
      if (!c || !ST.fx) return true;
      if (!b) return load(), true;
      const t = c.currentTime,
        p = P[k] || 0;
      if (t - (last[k] || -9) < (p ? 0.16 : 0.05)) return true;
      if (p && cur && t < cur.end) {
        if (p < cur.p) return true;
        cur.g.gain.setTargetAtTime(0.0001, t, 0.03);
        cur.s.stop(t + 0.2);
      }
      last[k] = t;
      const s = c.createBufferSource(),
        g = c.createGain();
      s.buffer = b;
      s.connect(g);
      g.connect(FXG);
      s.start(t, Math.max(0, E[k][0] + off), E[k][1]);
      if (p) cur = { p, g, s, k, end: t + E[k][1] * 0.6 };
      return true;
    }
    return { play, load, dbg: () => ({ on: !!b, off, cur: cur && cur.k }) };
  })();

  /* صوت مستمر لحلقة النار: همهمة العمود + أزيز النار، يعلى ويحتدّ مع السرعة */
  function fireHum() {
    return null; /* p122: بدون همهمة مستمرة */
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
    g.gain.setTargetAtTime(0.5, c.currentTime, 0.3);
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
        Music.heat(k);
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
        sfx[k](); /* p122: بدون نغمات الواجهة المسجلة */
      } catch (e) {}
    },
    uidbg: Ui.dbg,
    muted: () => !ST.fx,
    fxOn: () => ST.fx,
    musOn: () => ST.mus,
    setFx(v) {
      ST.fx = !!v;
      LS.set("tfm-fx", ST.fx);
      if (FXG) FXG.gain.value = ST.fx ? 0.8 : 0;
    },
    setMus(v) {
      ST.mus = !!v;
      LS.set("tfm-mus2", ST.mus);
      Music.sync();
    },
    vol: () => ST.vol,
    setVol(v) {
      ST.vol = Math.max(0, Math.min(100, Math.round(+v || 0)));
      LS.set("tfm-mvol", ST.vol);
      Music.sync();
    },
    scene: Music.scene,
    mdbg: Music.dbg,
  };
  /* مشهد ركلات الجزاء له سياق صوت خاص فيه ويتبع زر المؤثرات */
  window.TFH_AUDIO = { track() {} };
})();
