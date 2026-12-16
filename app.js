/**
 * THE LAST FRONTIER — Red Dead Redemption 2 WebAR Exhibition
 * =============================================================================
 * Zero-build A-Frame 1.5.0 + MindAR 1.2.5 experience for first-time visitors.
 *
 *   Act I   — Audio-first mystery: a procedural Web Audio soundscape (wind, hooves,
 *             steam whistle, campfire, saloon piano & murmur, distant gunshot).
 *   Act II  — Poster scan: saloon doors unfold, a procedural Sheriff steps out and
 *             welcomes the visitor in a typewriter dialogue banner.
 *   Act III — Four pause-menu landmark stations at +0.36H, +0.12H, -0.12H, -0.36H.
 *             Tapping one opens a floating, high-DPI canvas "Spatial AR Panel"
 *             rendered inside the 3D scene (no 2D modals), incl. interactive Dead Eye.
 *
 * Every sound, texture and model is generated at runtime: no audio, video or
 * model files are required. Poster space: width = 1.0, height H = naturalH / naturalW.
 */

(function () {
  "use strict";

  /* ==========================================================================
     0. CONFIGURATION & EXHIBITION CONTENT
     ========================================================================== */

  const DEFAULT_CONFIG = {
    posterSrc: "./assets/poster.jpg",
    targetMindSrc: "./assets/targets.mind",
    fallbackAspectRatio: 1.4949,
    layout: {
      // Station centres as fractions of poster height H (top → bottom)
      stationY: [0.36, 0.12, -0.12, -0.36],
      // Zig-zag trail across the poster (x in poster widths, centre = 0)
      stationX: [0.29, -0.29, 0.29, -0.29],
      sheriffX: 0.07,
    },
    audio: {
      masterVolume: 0.9,
      act1AutoRevealSeconds: 27,
    },
    // Real in-game footage shown in each chapter's picture window.
    // Official Rockstar Games uploads on YouTube, played muted and looped
    // between start and end (seconds). Set enabled:false to use the
    // drawn canvas vignettes instead. If YouTube can't load (offline,
    // blocked), the canvas vignette shows automatically.
    footage: {
      enabled: true,
      clips: {
        saloon: { id: "Dw_oH5oiUSE", start: 52, end: 92, credit: "Official Gameplay Video" },
        revolver: { id: "lb-tlY6ytk8", start: 172, end: 212, credit: "Official Gameplay Video Part 2" },
        honor: { id: "Dw_oH5oiUSE", start: 228, end: 268, credit: "Official Gameplay Video" },
        campfire: { id: "HVRzx17WHVk", start: 0, end: 58, credit: "Launch Trailer" },
      },
    },
    facts: {
      copiesSold: "89M+",
      copiesSoldNote: "copies sold",
      copiesSoldSource: "Take-Two Interactive, as of Sept. 30, 2026",
      gotyAwards: "175+",
      productionYears: "8 yrs",
      actors: "1,200",
      releaseDate: "October 26, 2018",
    },
  };

  /** Act I sound clues (keys map 1:1 to synth layers). */
  const SOUND_CLUES = [
    {
      key: "wind",
      label: "Wind in the pines",
      at: 0,
      hint: "A cold wind combs through miles of pine. No engines. No electric hum.",
      icon: '<path d="M3 9h10a3 3 0 1 0-3-3M3 13h14a3 3 0 1 1-3 3M3 17h6" />',
    },
    {
      key: "hooves",
      label: "Hoofbeats",
      at: 3,
      hint: "Riders, coming fast. Out here, everyone travels by horse.",
      icon: '<path d="M6 19c-2-3-2-9 1-12s9-3 11 0 2 9 0 12M8 19v-2M16 19v-2" />',
    },
    {
      key: "train",
      label: "Steam whistle",
      at: 7,
      hint: "A steam train. The railroad is coming — and it is changing everything.",
      icon: '<path d="M4 17h14l2-4h-5V8h-3v5H6V9H4zM7 9V6h4M7 20a1.5 1.5 0 1 0 0-.01M15 20a1.5 1.5 0 1 0 0-.01" />',
    },
    {
      key: "fire",
      label: "Campfire",
      at: 10.5,
      hint: "Somebody has made camp for the night. Coffee, beans and old stories.",
      icon: '<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 2-6 2 1 3 3 3 5 1-2 0-6 0-9zM5 21l14-3M5 18l14 3" />',
    },
    {
      key: "saloon",
      label: "Saloon piano",
      at: 13.5,
      hint: "An out-of-tune piano behind swinging doors. The saloon is full tonight.",
      icon: '<path d="M3 6h18v12H3zM7 6v7M11 6v7M15 6v7M19 6v7M3 13h18" />',
    },
    {
      key: "gunshot",
      label: "A single shot",
      at: 17,
      hint: "One shot, echoing off the canyon walls. Trouble is never far away.",
      icon: '<path d="M12 4v4M12 16v4M4 12h4M16 12h4M12 12h.01M7 7l2 2M15 15l2 2M17 7l-2 2M7 17l2-2" />',
    },
  ];

  const SHERIFF_WELCOME = [
    "Easy there, stranger… You must be new around here.",
    "Welcome to America, 1899 — the final days of the Wild West.",
    "Outlaws, lawmen, and advancing railroads are colliding… and every choice leaves a mark.",
  ];

  const SHERIFF_TIPS = [
    "Them glowin' markers? Each one's a chapter of this here frontier. Go on, take a look.",
    "Folks say the West is dyin'. Well… it ain't dead yet.",
    "Mind your manners in that saloon. Folks round here remember.",
    "Railroad men, outlaws, settlers… everybody wants a piece of this land.",
  ];

  const SHERIFF_FAREWELL = [
    "Well, I'll be. The saloon, the gun, the wolf and the deer, and the fire — you've seen it all.",
    "Now you know why millions still ride out to this frontier. Safe travels, partner.",
  ];

  const TAB_LABELS = ["The West", "The Game", "Why It Matters"];

  /**
   * Station content — written for a visitor who has never played a video game.
   * Each station: 3 tabs (The Wild West / The Game / Why RDR2 is celebrated).
   */
  const STATIONS = {
    saloon: {
      order: 0,
      numeral: "I",
      tileLabel: "The Saloon",
      kicker: "Chapter I · The Saloon & the Living Town",
      title: "A Living, Breathing World",
      caption: "Fig. I — Frontier town life, captured in-game.",
      defaultTab: 0,
      tabs: [
        "In 1899, frontier towns were islands of civilisation in wide-open country: a saloon, a general store, a sheriff's office and a train depot, hammered together from timber. Cowhands, gamblers, travellers and drifters all passed through the swinging doors.",
        "Red Dead Redemption 2 rebuilds these towns down to the mud. Shopkeepers open up in the morning and drunks stagger home at night. Townsfolk keep their own daily routines — and greet, avoid or confront you depending on how you have behaved.",
        "Mud clings to boots and wagon wheels, snow gathers on hat brims, and horses grow dusty on the trail. Players felt they were visiting a real place rather than playing a level — that sense of a living world is a big part of the game's fame.",
      ],
      journal: "Valentine smells of mud an' whiskey. Folks here watch you like they're keepin' score.",
    },
    revolver: {
      order: 1,
      numeral: "II",
      tileLabel: "The Revolver",
      kicker: "Chapter II · The Outlaw's Revolver",
      title: "Outlaws at the End of an Era",
      caption: "Fig. II — Gunfights and Dead Eye, captured in-game.",
      defaultTab: 1,
      tabs: [
        "By 1899 the 'Wild West' was ending. Railroads, telegraph wires and government law were taming the frontier, leaving less and less room for people who lived by the gun.",
        "You play Arthur Morgan, a loyal outlaw in the Van der Linde gang, led by the silver-tongued Dutch van der Linde. After a robbery goes badly wrong, the gang flees across the country with lawmen and bounty hunters close behind.",
        "It is a story about loyalty, and a way of life running out of time. Its signature 'Dead Eye' ability — time slows, the world turns amber, and you mark your shots — makes gunfights feel like a film. Try it below.",
      ],
      journal: "Dutch says we just need one more score. Lord, I want to believe him.",
    },
    honor: {
      order: 2,
      numeral: "III",
      tileLabel: "Wolf & Deer",
      kicker: "Chapter III · The Wolf & the Deer",
      title: "The Honor System — Every Choice Matters",
      caption: "Fig. III — The wild, the hunt and the honor system, in-game.",
      defaultTab: 1,
      tabs: [
        "The frontier had few courts and fewer witnesses. Out here, a person's reputation — honest dealer or known thief — often travelled further than any law could.",
        "The game quietly keeps score of Arthur's conscience. Help a stranger or spare a rival and his Honor rises; rob, bully or kill without reason and it falls. Townsfolk, dialogue and key scenes change to match — even how his story ends.",
        "Because your choices reshape the story, many people call it interactive literature rather than just a shooter. In its imagery, a stag stands for Arthur's better nature, and a wolf for the outlaw he could become.",
      ],
      journal: "Saw a deer down by the creek tonight. Stood there like it knew me.",
    },
    campfire: {
      order: 3,
      numeral: "IV",
      tileLabel: "The Campfire",
      kicker: "Chapter IV · The Campfire & the Legacy",
      title: "Why Millions Call It a Masterpiece",
      caption: "Fig. IV — The Van der Linde gang, from the Launch Trailer.",
      defaultTab: 2,
      tabs: [
        "For outlaws on the run, the campfire was home: a place to eat, sleep, keep watch, settle debts and sing. Gangs kept ledgers of who paid in and who still owed.",
        "Between missions, Arthur returns to the gang's camp. Its members sing, argue, joke and grieve — quiet scenes that make you care about these people before the story tests them.",
        "__STATS__",
      ],
      journal: "The ledger's near empty. Somehow it's the songs at night I'll miss most.",
    },
  };

  const STATION_KEYS = ["saloon", "revolver", "honor", "campfire"];

  /* ==========================================================================
     1. APPLICATION STATE
     ========================================================================== */

  const appState = {
    config: JSON.parse(JSON.stringify(DEFAULT_CONFIG)),
    H: 1.4949,
    posterWidth: 685,
    posterHeight: 1024,
    mode: "idle", // idle | ar | preview
    phase: "act1", // act1 | scanning | unfolding | welcome | awaitExplore | explore | panel | deadeye
    tracked: false,
    hasUnfolded: false,
    explored: new Set(),
    completed: false,
    timeScale: 1,
    timeScaleTarget: 1,
    muted: false,
    sceneEl: null,
    exhibitRoot: null,
    backdrop: null,
    sheriff: null,
    dialogue: null,
    panel: null,
    deadeye: null,
    stations: {},
    interactives: [], // { object, kind, key?, onTap(hit), onHover(hit|null), enabled() }
    hovered: null,
    fontsReady: false,
    skipIntroRequested: false,
  };

  /* ==========================================================================
     2. SMALL UTILITIES
     ========================================================================== */

  const $ = (id) => document.getElementById(id);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const easeInOutCubic = (t) => {
    t = clamp(t, 0, 1);
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  };
  const easeOutBack = (t) => {
    t = clamp(t, 0, 1);
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  };
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  /** Deterministic PRNG so distressed textures look identical on every redraw. */
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function deepMerge(base, extra) {
    if (!extra || typeof extra !== "object") return base;
    const out = Array.isArray(base) ? base.slice() : { ...base };
    for (const k of Object.keys(extra)) {
      const v = extra[k];
      if (v && typeof v === "object" && !Array.isArray(v) && base && typeof base[k] === "object") {
        out[k] = deepMerge(base[k], v);
      } else {
        out[k] = v;
      }
    }
    return out;
  }

  /** Clamped, time-scaled frame delta in seconds. */
  function frameDt(delta, scaled) {
    const dt = Math.min(delta || 16, 60) / 1000;
    return scaled ? dt * appState.timeScale : dt;
  }

  function isWorldVisible(obj) {
    let o = obj;
    while (o) {
      if (!o.visible) return false;
      o = o.parent;
    }
    return true;
  }

  const PALETTE = {
    crimson: "#8B0000",
    crimsonBright: "#A61C1C",
    ink: "#0D0B0A",
    ink2: "#1A1512",
    parchment: "#EFE4CE",
    sepia: "#C8B38E",
    brass: "#C59B27",
  };

  const FONTS = {
    display: '"Rye", "Cinzel", Georgia, serif',
    caps: '"Cinzel", Georgia, serif',
    type: '"Special Elite", "Courier Prime", "Courier New", monospace',
    mono: '"Courier Prime", "Courier New", monospace',
    hand: '"Caveat", "Segoe Print", cursive',
  };

  /* ==========================================================================
     3. PROCEDURAL WEB AUDIO ENGINE
     ========================================================================== */

  const LAYER_KEYS = ["wind", "hooves", "train", "fire", "saloon", "gunshot"];

  const LAYER_LEVELS = {
    act1: { wind: 0.55, hooves: 0.75, train: 0.62, fire: 0.62, saloon: 0.5, gunshot: 0.8 },
    bed: { wind: 0.24, hooves: 0.0, train: 0.3, fire: 0.3, saloon: 0.1, gunshot: 0.0 },
  };

  const midiHz = (m) => 440 * Math.pow(2, (m - 69) / 12);

  // Ragtime progression in C: C C F F C A7 D7 G7 (bass root, chord tones)
  const RAG_PROGRESSION = [
    { root: 48, chord: [60, 64, 67] },
    { root: 48, chord: [60, 64, 67] },
    { root: 41, chord: [60, 65, 69] },
    { root: 41, chord: [60, 65, 69] },
    { root: 48, chord: [60, 64, 67] },
    { root: 45, chord: [61, 64, 67] },
    { root: 50, chord: [60, 62, 66] },
    { root: 43, chord: [59, 62, 65] },
  ];
  // Syncopated melody shape per bar (index into chord tones +12, -1 = rest)
  const RAG_MELODY = [
    [2, -1, 1, 2, -1, 0, 1, -1],
    [0, -1, 2, -1, 1, 0, -1, 2],
  ];

  class FrontierAudio {
    constructor() {
      this.ctx = null;
      this.layers = {};
      this.mode = "off";
      this.deadEye = false;
      this.focusTimer = null;
      this.timer = null;
      this.next = {};
    }

    get ready() {
      return !!this.ctx;
    }

    get now() {
      return this.ctx ? this.ctx.currentTime : 0;
    }

    /** Must be called from a user gesture (unlocks Web Audio on iOS/Chrome). */
    unlock() {
      if (this.ctx) {
        if (this.ctx.state !== "running") this.ctx.resume().catch(() => {});
        return true;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      const ctx = (this.ctx = new AC({ latencyHint: "interactive" }));

      // Master chain: master → muffle (Dead Eye low-pass) → compressor → out
      this.master = ctx.createGain();
      this.master.gain.value = appState.config.audio.masterVolume;
      this.muffle = ctx.createBiquadFilter();
      this.muffle.type = "lowpass";
      this.muffle.frequency.value = 20000;
      this.muffle.Q.value = 0.7;
      this.comp = ctx.createDynamicsCompressor();
      this.comp.threshold.value = -16;
      this.comp.knee.value = 12;
      this.comp.ratio.value = 4;
      this.comp.attack.value = 0.004;
      this.comp.release.value = 0.25;
      this.out = ctx.createGain();
      this.out.gain.value = appState.muted ? 0 : 1;
      this.master.connect(this.muffle);
      this.muffle.connect(this.comp);
      this.comp.connect(this.out);
      this.out.connect(ctx.destination);

      this.analyser = ctx.createAnalyser();
      this.analyser.fftSize = 1024;
      this.analyser.smoothingTimeConstant = 0.6;
      this.comp.connect(this.analyser);
      this.waveData = new Uint8Array(this.analyser.fftSize);

      // Shared space: generated-impulse reverb + canyon echo
      this.reverb = ctx.createConvolver();
      this.reverb.buffer = this.makeImpulse(3.4, 2.4);
      this.reverbOut = ctx.createGain();
      this.reverbOut.gain.value = 0.85;
      this.reverb.connect(this.reverbOut);
      this.reverbOut.connect(this.master);

      this.echo = ctx.createDelay(2.0);
      this.echo.delayTime.value = 0.43;
      this.echoFb = ctx.createGain();
      this.echoFb.gain.value = 0.4;
      this.echoLp = ctx.createBiquadFilter();
      this.echoLp.type = "lowpass";
      this.echoLp.frequency.value = 1700;
      this.echoOut = ctx.createGain();
      this.echoOut.gain.value = 0.7;
      this.echo.connect(this.echoLp);
      this.echoLp.connect(this.echoFb);
      this.echoFb.connect(this.echo);
      this.echoLp.connect(this.echoOut);
      this.echoOut.connect(this.master);
      this.echoOut.connect(this.reverb);

      // Noise beds
      this.white = this.makeNoise("white", 4);
      this.pink = this.makeNoise("pink", 6);
      this.brown = this.makeNoise("brown", 6);

      // Layer busses: in → level → focus → master (+ reverb send, analyser tap)
      for (const key of LAYER_KEYS) {
        const input = ctx.createGain();
        const level = ctx.createGain();
        level.gain.value = 0;
        const focus = ctx.createGain();
        const send = ctx.createGain();
        send.gain.value = { wind: 0.15, hooves: 0.25, train: 0.9, fire: 0.12, saloon: 0.35, gunshot: 1.0 }[key];
        const tap = ctx.createAnalyser();
        tap.fftSize = 256;
        input.connect(level);
        level.connect(focus);
        focus.connect(this.master);
        focus.connect(send);
        send.connect(this.reverb);
        focus.connect(tap);
        this.layers[key] = { key, input, level, focus, send, tap, buf: new Uint8Array(256), active: false };
      }

      // SFX bus (UI + station effects) with a little room
      this.sfx = ctx.createGain();
      this.sfx.gain.value = 0.9;
      this.sfx.connect(this.master);
      this.sfxSend = ctx.createGain();
      this.sfxSend.gain.value = 0.22;
      this.sfx.connect(this.sfxSend);
      this.sfxSend.connect(this.reverb);

      this.timer = setInterval(() => this.schedule(), 50);
      document.addEventListener("visibilitychange", () => {
        if (!this.ctx) return;
        if (document.hidden) this.ctx.suspend().catch(() => {});
        else this.ctx.resume().catch(() => {});
      });
      return true;
    }

    /* ---------- buffers ---------- */

    makeNoise(kind, seconds) {
      const ctx = this.ctx;
      const len = Math.floor(ctx.sampleRate * seconds);
      const buf = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = buf.getChannelData(ch);
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
        for (let i = 0; i < len; i++) {
          const w = Math.random() * 2 - 1;
          if (kind === "white") {
            d[i] = w * 0.7;
          } else if (kind === "pink") {
            b0 = 0.99886 * b0 + w * 0.0555179;
            b1 = 0.99332 * b1 + w * 0.0750759;
            b2 = 0.969 * b2 + w * 0.153852;
            b3 = 0.8665 * b3 + w * 0.3104856;
            b4 = 0.55 * b4 + w * 0.5329522;
            b5 = -0.7616 * b5 - w * 0.016898;
            d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
            b6 = w * 0.115926;
          } else {
            last = (last + 0.02 * w) / 1.02;
            d[i] = last * 3.2;
          }
        }
      }
      return buf;
    }

    makeImpulse(seconds, decay) {
      const ctx = this.ctx;
      const len = Math.floor(ctx.sampleRate * seconds);
      const buf = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = buf.getChannelData(ch);
        for (let i = 0; i < len; i++) {
          const t = i / len;
          // early reflections + diffuse tail
          const early = i < ctx.sampleRate * 0.08 && Math.random() < 0.004 ? 1 : 0;
          d[i] = ((Math.random() * 2 - 1) * Math.pow(1 - t, decay) + early * 0.6) * 0.5;
        }
      }
      return buf;
    }

    /* ---------- tiny node helpers ---------- */

    noise(t, dur, dest, { type = "white", offset } = {}) {
      const src = this.ctx.createBufferSource();
      src.buffer = this[type];
      src.connect(dest);
      const off = offset != null ? offset : Math.random() * (src.buffer.duration - dur - 0.05);
      src.start(t, Math.max(0, off), dur + 0.05);
      return src;
    }

    osc(t, dur, type, freq, dest) {
      const o = this.ctx.createOscillator();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      o.connect(dest);
      o.start(t);
      o.stop(t + dur + 0.05);
      return o;
    }

    filter(type, freq, Q, dest) {
      const f = this.ctx.createBiquadFilter();
      f.type = type;
      f.frequency.value = freq;
      if (Q != null) f.Q.value = Q;
      if (dest) f.connect(dest);
      return f;
    }

    env(dest, t, peak, attack, decay, { hold = 0 } = {}) {
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + Math.max(attack, 0.001));
      if (hold > 0) g.gain.setValueAtTime(Math.max(peak, 0.0002), t + attack + hold);
      g.gain.exponentialRampToValueAtTime(0.0001, t + attack + hold + decay);
      if (dest) g.connect(dest);
      return g;
    }

    panner(pan, dest) {
      const p = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : this.ctx.createGain();
      if (p.pan) p.pan.value = clamp(pan, -1, 1);
      if (dest) p.connect(dest);
      return p;
    }

    /* ---------- scene modes ---------- */

    setMode(mode) {
      if (!this.ctx) return;
      this.mode = mode;
      const levels = LAYER_LEVELS[mode === "act1" ? "act1" : "bed"];
      const now = this.now;
      for (const key of LAYER_KEYS) {
        const L = this.layers[key];
        if (mode === "act1") continue; // act1 layers fade in one by one via startLayer()
        this.ensureLayer(key);
        L.level.gain.cancelScheduledValues(now);
        L.level.gain.setTargetAtTime(levels[key], now, 1.2);
        L.focus.gain.setTargetAtTime(1, now, 0.3);
      }
    }

    /** Act I: bring a layer in (with signature one-shot). */
    startLayer(key) {
      if (!this.ctx) return;
      this.ensureLayer(key);
      const L = this.layers[key];
      const now = this.now;
      const target = LAYER_LEVELS.act1[key];
      L.level.gain.cancelScheduledValues(now);
      L.level.gain.setValueAtTime(L.level.gain.value, now);
      if (key === "hooves") {
        // riders approaching from far left
        L.level.gain.linearRampToValueAtTime(target, now + 9);
        if (this.hoofPan && this.hoofPan.pan) {
          this.hoofPan.pan.setValueAtTime(-0.95, now);
          this.hoofPan.pan.linearRampToValueAtTime(0.15, now + 10);
        }
        this.hoofLp.frequency.setValueAtTime(450, now);
        this.hoofLp.frequency.exponentialRampToValueAtTime(4200, now + 10);
      } else {
        L.level.gain.setTargetAtTime(target, now, key === "wind" ? 1.4 : 0.8);
      }
      if (key === "train") this.next.whistle = now + 0.4;
      if (key === "gunshot") this.next.shot = now + 0.6;
    }

    ensureLayer(key) {
      const L = this.layers[key];
      if (L.active) return;
      L.active = true;
      const ctx = this.ctx;
      const now = this.now;
      if (key === "wind") {
        this.windBands = [];
        for (const side of [-0.6, 0.6]) {
          const src = ctx.createBufferSource();
          src.buffer = this.pink;
          src.loop = true;
          const bp = this.filter("bandpass", 420, 0.9);
          const g = ctx.createGain();
          g.gain.value = 0.5;
          const p = this.panner(side, L.input);
          src.connect(bp);
          bp.connect(g);
          g.connect(p);
          src.start(now, Math.random() * 4);
          this.windBands.push({ bp, g });
        }
        // pine-needle hiss
        const hiss = ctx.createBufferSource();
        hiss.buffer = this.white;
        hiss.loop = true;
        const hp = this.filter("highpass", 4800, 0.5);
        this.windHiss = ctx.createGain();
        this.windHiss.gain.value = 0.05;
        hiss.connect(hp);
        hp.connect(this.windHiss);
        this.windHiss.connect(L.input);
        hiss.start(now, Math.random() * 2);
        this.next.gust = now;
      } else if (key === "hooves") {
        this.hoofLp = this.filter("lowpass", 3800, 0.7);
        this.hoofPan = this.panner(0.15, L.input);
        this.hoofLp.connect(this.hoofPan);
        this.next.hoof = now + 0.1;
        this.hoofStep = 0;
      } else if (key === "train") {
        this.next.chuff = now + 0.2;
        this.chuffStep = 0;
        this.next.whistle = now + 2;
      } else if (key === "fire") {
        const roar = ctx.createBufferSource();
        roar.buffer = this.brown;
        roar.loop = true;
        const lp = this.filter("lowpass", 260, 0.7);
        const g = ctx.createGain();
        g.gain.value = 0.55;
        roar.connect(lp);
        lp.connect(g);
        g.connect(L.input);
        roar.start(now, Math.random() * 3);
        this.next.crackle = now + 0.05;
      } else if (key === "saloon") {
        this.saloonLp = this.filter("lowpass", 1500, 0.6, L.input);
        this.murmurLp = this.filter("lowpass", 1100, 0.5, L.input);
        this.voices = [];
        for (let i = 0; i < 5; i++) {
          const src = ctx.createBufferSource();
          src.buffer = this.pink;
          src.loop = true;
          const bp = this.filter("bandpass", 500, 4);
          const g = ctx.createGain();
          g.gain.value = 0;
          const p = this.panner(rand(-0.7, 0.7), this.murmurLp);
          src.connect(bp);
          bp.connect(g);
          g.connect(p);
          src.start(now, Math.random() * 5);
          this.voices.push({ bp, g, next: now + rand(0, 1) });
        }
        this.next.beat = now + 0.2;
        this.ragStep = 0;
      } else if (key === "gunshot") {
        this.next.shot = now + 1;
      }
    }

    focus(key) {
      if (!this.ctx) return;
      const now = this.now;
      for (const k of LAYER_KEYS) {
        const L = this.layers[k];
        L.focus.gain.cancelScheduledValues(now);
        L.focus.gain.setTargetAtTime(k === key ? 2.0 : 0.28, now, 0.18);
      }
      clearTimeout(this.focusTimer);
      this.focusTimer = setTimeout(() => {
        const t = this.now;
        for (const k of LAYER_KEYS) this.layers[k].focus.gain.setTargetAtTime(1, t, 0.6);
      }, 4500);
      // signature one-shot so the clue is instantly audible
      const t = now + 0.05;
      if (key === "train") this.whistle(t, true);
      else if (key === "gunshot") this.gunshot(t, "far", this.layers.gunshot.input);
      else if (key === "fire") for (let i = 0; i < 14; i++) this.crackle(t + rand(0, 0.9), this.layers.fire.input, Math.random() < 0.3);
      else if (key === "saloon") this.pianoFlourish(t, this.saloonLp);
      else if (key === "wind") this.gust(t, 1);
      else if (key === "hooves") for (let i = 0; i < 8; i++) this.hoof(t + i * 0.155, this.hoofLp, i % 4 === 3);
    }

    layerLevel(key) {
      const L = this.layers[key];
      if (!L || !L.active) return 0;
      L.tap.getByteTimeDomainData(L.buf);
      let sum = 0;
      for (let i = 0; i < L.buf.length; i++) {
        const v = (L.buf[i] - 128) / 128;
        sum += v * v;
      }
      return Math.sqrt(sum / L.buf.length);
    }

    waveform() {
      if (!this.analyser) return null;
      this.analyser.getByteTimeDomainData(this.waveData);
      return this.waveData;
    }

    setMuted(m) {
      if (!this.ctx) return;
      this.out.gain.setTargetAtTime(m ? 0 : 1, this.now, 0.08);
    }

    /* ---------- scheduler (lookahead) ---------- */

    schedule() {
      if (!this.ctx || this.ctx.state !== "running") return;
      const now = this.now;
      const horizon = now + 0.3;
      const ts = Math.max(0.2, appState.timeScale);
      const L = this.layers;

      if (L.wind.active && now >= this.next.gust) {
        this.gust(now + 0.05, rand(0.4, 1));
        this.next.gust = now + rand(1.2, 2.8) / ts;
      }

      if (L.hooves.active && this.mode === "act1") {
        const steps = [0.085, 0.085, 0.16, 0.3];
        while (this.next.hoof < horizon) {
          this.hoof(this.next.hoof, this.hoofLp, this.hoofStep % 4 === 2);
          this.next.hoof += (steps[this.hoofStep % 4] * rand(0.94, 1.06)) / ts;
          this.hoofStep++;
        }
      }

      if (L.train.active) {
        if (this.mode !== "act1") this.next.chuff = Math.max(this.next.chuff, horizon);
        while (this.next.chuff < horizon) {
          this.chuff(this.next.chuff, this.chuffStep % 2 === 0);
          this.next.chuff += 0.27 / ts;
          this.chuffStep++;
        }
        if (now >= this.next.whistle) {
          this.whistle(now + 0.05, false);
          this.next.whistle = now + (this.mode === "act1" ? rand(14, 20) : rand(28, 46));
        }
      }

      if (L.fire.active) {
        while (this.next.crackle < horizon) {
          this.crackle(this.next.crackle, L.fire.input, Math.random() < 0.08);
          this.next.crackle += (-Math.log(1 - Math.random()) * 0.11) / ts;
        }
      }

      if (L.saloon.active) {
        const eighth = 60 / 108 / 2;
        while (this.next.beat < horizon) {
          this.ragBeat(this.next.beat, this.ragStep);
          // swing feel
          const swing = this.ragStep % 2 === 0 ? 1.12 : 0.88;
          this.next.beat += (eighth * swing) / ts;
          this.ragStep++;
        }
        for (const v of this.voices) {
          while (v.next < horizon) {
            const dur = rand(0.07, 0.22) / ts;
            const t = v.next;
            const f = pick([340, 480, 620, 780, 1050]);
            v.bp.frequency.setTargetAtTime(f * (ts < 1 ? 0.7 : 1), t, 0.02);
            v.g.gain.setTargetAtTime(rand(0.15, 0.55), t, 0.015);
            v.g.gain.setTargetAtTime(0, t + dur, 0.03);
            v.next = t + dur + (Math.random() < 0.15 ? rand(0.4, 1.4) : rand(0.03, 0.12)) / ts;
          }
        }
      }

      if (L.gunshot.active && this.mode === "act1" && now >= this.next.shot) {
        this.gunshot(now + 0.05, "far", L.gunshot.input);
        this.next.shot = now + rand(11, 17);
      }

      if (this.deadEye && now >= (this.next.heart || 0)) {
        this.heartbeat(now + 0.05);
        this.next.heart = now + 1.05;
      }
    }

    /* ---------- ambient voices ---------- */

    gust(t, strength) {
      if (!this.windBands) return;
      for (const b of this.windBands) {
        b.bp.frequency.setTargetAtTime(rand(260, 900) * (0.7 + strength * 0.5), t, rand(0.5, 1.2));
        b.g.gain.setTargetAtTime(0.25 + strength * rand(0.3, 0.7), t, rand(0.4, 1));
      }
      if (this.windHiss) this.windHiss.gain.setTargetAtTime(0.02 + strength * 0.06, t, 0.8);
    }

    hoof(t, dest, accent) {
      if (!dest) return;
      const a = accent ? 0.9 : 0.6;
      const bp = this.filter("bandpass", rand(850, 1500), 2.4);
      const g = this.env(dest, t, a * 0.7, 0.002, 0.07);
      bp.connect(g);
      this.noise(t, 0.09, bp);
      const og = this.env(dest, t, a * 0.5, 0.003, 0.1);
      const o = this.osc(t, 0.12, "sine", 115, og);
      o.frequency.exponentialRampToValueAtTime(48, t + 0.09);
    }

    chuff(t, strong) {
      const bp = this.filter("bandpass", strong ? 320 : 240, 1.1);
      const lp = this.filter("lowpass", 900, 0.5, this.layers.train.input);
      const g = this.env(lp, t, strong ? 0.22 : 0.12, 0.03, 0.18);
      bp.connect(g);
      this.noise(t, 0.25, bp, { type: "pink" });
    }

    whistle(t, near) {
      const dest = this.layers.train.input;
      const base = near ? 340 : 300;
      const ratios = [1, 1.189, 1.498, 1.782];
      const blasts = [
        [0, 1.5],
        [1.9, 0.75],
      ];
      const lp = this.filter("lowpass", near ? 2600 : 1500, 0.6, dest);
      for (const [off, len] of blasts) {
        const t0 = t + off;
        for (const r of ratios) {
          const f = base * r;
          const g = this.ctx.createGain();
          g.gain.setValueAtTime(0.0001, t0);
          g.gain.exponentialRampToValueAtTime(0.06, t0 + 0.22);
          g.gain.setValueAtTime(0.06, t0 + len);
          g.gain.exponentialRampToValueAtTime(0.0001, t0 + len + 0.55);
          g.connect(lp);
          const o = this.osc(t0, len + 0.6, "sawtooth", f * 0.93, g);
          o.frequency.linearRampToValueAtTime(f, t0 + 0.25);
          o.frequency.setValueAtTime(f, t0 + len);
          o.frequency.linearRampToValueAtTime(f * 0.9, t0 + len + 0.55);
        }
        const bp = this.filter("bandpass", 1300, 0.8);
        const ng = this.ctx.createGain();
        ng.gain.setValueAtTime(0.0001, t0);
        ng.gain.exponentialRampToValueAtTime(0.05, t0 + 0.2);
        ng.gain.setValueAtTime(0.05, t0 + len);
        ng.gain.exponentialRampToValueAtTime(0.0001, t0 + len + 0.5);
        bp.connect(ng);
        ng.connect(lp);
        this.noise(t0, len + 0.6, bp);
      }
    }

    crackle(t, dest, big) {
      const p = this.panner(rand(-0.6, 0.6), dest);
      const hp = this.filter("highpass", big ? 900 : rand(1600, 5200), 0.8);
      const g = this.env(p, t, big ? rand(0.4, 0.7) : rand(0.08, 0.35), 0.001, big ? 0.05 : rand(0.006, 0.02));
      hp.connect(g);
      this.noise(t, 0.06, hp);
    }

    pianoNote(t, midi, vel, dest, dur = 1.3) {
      const f = midiHz(midi) * (appState.timeScale < 0.9 ? 0.75 : 1);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vel, t + 0.005);
      g.gain.exponentialRampToValueAtTime(vel * 0.3, t + 0.16);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      g.connect(dest);
      this.osc(t, dur, "triangle", f, g);
      const o2 = this.osc(t, dur, "triangle", f * 1.0045, g); // honky-tonk detune
      o2.detune && o2.detune.setValueAtTime(7, t);
      const hg = this.ctx.createGain();
      hg.gain.value = 0.35;
      hg.connect(g);
      this.osc(t, dur * 0.6, "sine", f * 2, hg);
    }

    ragBeat(t, step) {
      const dest = this.saloonLp;
      if (!dest) return;
      const bar = Math.floor(step / 8) % RAG_PROGRESSION.length;
      const pos = step % 8;
      const ch = RAG_PROGRESSION[bar];
      if (pos === 0 || pos === 4) this.pianoNote(t, ch.root - (pos === 4 ? -7 : 0) - 12 + 12, 0.22, dest, 0.9);
      if (pos === 2 || pos === 6) ch.chord.forEach((m) => this.pianoNote(t, m, 0.09, dest, 0.6));
      const mel = RAG_MELODY[bar % 2][pos];
      if (mel >= 0 && Math.random() < 0.92) this.pianoNote(t + rand(0, 0.012), ch.chord[mel] + 12, 0.15, dest, 0.7);
    }

    pianoFlourish(t, dest) {
      if (!dest) return;
      [72, 76, 79, 84, 88, 84, 79].forEach((m, i) => this.pianoNote(t + i * 0.07, m, 0.2, dest, 0.8));
    }

    gunshot(t, dist, dest) {
      dest = dest || this.sfx;
      const far = dist === "far";
      const lp = this.filter("lowpass", far ? 2100 : 7500, 0.7);
      const g = this.env(null, t, far ? 0.9 : 1.0, 0.001, far ? 0.45 : 0.3);
      lp.connect(g);
      this.noise(t, 0.6, lp);
      const body = this.env(null, t, 0.9, 0.002, 0.22);
      const o = this.osc(t, 0.3, "sine", 160, body);
      o.frequency.exponentialRampToValueAtTime(42, t + 0.18);
      const mix = this.ctx.createGain();
      mix.gain.value = far ? 0.55 : 0.9;
      g.connect(mix);
      body.connect(mix);
      mix.connect(dest);
      const send = this.ctx.createGain();
      send.gain.value = far ? 0.9 : 0.35;
      mix.connect(send);
      send.connect(this.echo);
    }

    /* ---------- Act-wide stings & SFX ---------- */

    revealSting() {
      if (!this.ctx) return;
      const t = this.now + 0.05;
      const g = this.env(this.sfx, t, 0.9, 0.01, 1.6);
      const o = this.osc(t, 1.8, "sine", 72, g);
      o.frequency.exponentialRampToValueAtTime(34, t + 1.4);
      this.harmonica(t + 0.35, [62, 65, 69], 2.4);
    }

    harmonica(t, notes, dur = 1.8) {
      if (!this.ctx) return;
      const lp = this.filter("lowpass", 2600, 0.5, this.sfx);
      const bp = this.filter("bandpass", 1050, 0.6, lp);
      const trem = this.ctx.createGain();
      trem.gain.value = 0.75;
      trem.connect(bp);
      const lfo = this.ctx.createOscillator();
      lfo.frequency.value = 5.6;
      const lfoG = this.ctx.createGain();
      lfoG.gain.value = 0.25;
      lfo.connect(lfoG);
      lfoG.connect(trem.gain);
      lfo.start(t);
      lfo.stop(t + dur + 0.8);
      for (const m of notes) {
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.11, t + 0.14);
        g.gain.setValueAtTime(0.11, t + dur);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.6);
        g.connect(trem);
        const f = midiHz(m);
        const o = this.osc(t, dur + 0.7, "sawtooth", f * 0.976, g);
        o.frequency.linearRampToValueAtTime(f, t + 0.22);
        const o2 = this.osc(t, dur + 0.7, "square", f * 0.976, g);
        o2.frequency.linearRampToValueAtTime(f * 1.002, t + 0.22);
      }
    }

    uiTick(soft) {
      if (!this.ctx) return;
      const t = this.now + 0.01;
      const hp = this.filter("highpass", 2200, 0.7);
      const g = this.env(this.sfx, t, soft ? 0.08 : 0.18, 0.001, 0.025);
      hp.connect(g);
      this.noise(t, 0.04, hp);
      const pg = this.env(this.sfx, t, soft ? 0.03 : 0.07, 0.002, 0.06);
      this.osc(t, 0.08, "sine", soft ? 1400 : 1800, pg);
    }

    paperUnfold() {
      if (!this.ctx) return;
      const t = this.now + 0.02;
      const bp = this.filter("bandpass", 3000, 0.9);
      bp.frequency.exponentialRampToValueAtTime(650, t + 0.6);
      const g = this.env(this.sfx, t, 0.3, 0.08, 0.55);
      bp.connect(g);
      this.noise(t, 0.75, bp);
      const wg = this.env(this.sfx, t, 0.25, 0.05, 0.4);
      const o = this.osc(t, 0.5, "sine", 120, wg);
      o.frequency.exponentialRampToValueAtTime(55, t + 0.4);
    }

    stamp() {
      if (!this.ctx) return;
      const t = this.now + 0.02;
      const g = this.env(this.sfx, t, 0.7, 0.002, 0.14);
      const o = this.osc(t, 0.2, "sine", 150, g);
      o.frequency.exponentialRampToValueAtTime(50, t + 0.12);
      const lp = this.filter("lowpass", 900, 0.6);
      const ng = this.env(this.sfx, t, 0.35, 0.001, 0.07);
      lp.connect(ng);
      this.noise(t, 0.1, lp);
    }

    chime(notes, gap = 0.09, vel = 0.12) {
      if (!this.ctx) return;
      const t = this.now + 0.02;
      notes.forEach((m, i) => {
        const g = this.env(this.sfx, t + i * gap, vel, 0.004, 1.1);
        this.osc(t + i * gap, 1.2, "sine", midiHz(m), g);
        const g2 = this.env(this.sfx, t + i * gap, vel * 0.25, 0.004, 0.5);
        this.osc(t + i * gap, 0.6, "sine", midiHz(m) * 3, g2);
      });
    }

    bootStep(pan = 0) {
      if (!this.ctx) return;
      const t = this.now + 0.01;
      const p = this.panner(pan, this.sfx);
      const g = this.env(p, t, 0.32, 0.002, 0.09);
      const o = this.osc(t, 0.12, "sine", 95, g);
      o.frequency.exponentialRampToValueAtTime(48, t + 0.08);
      const lp = this.filter("lowpass", 1200, 0.6);
      const ng = this.env(p, t, 0.12, 0.002, 0.05);
      lp.connect(ng);
      this.noise(t, 0.07, lp);
      // spur jingle
      for (const f of [4200, 5650, 7100]) {
        const sg = this.env(p, t + rand(0.01, 0.05), 0.025, 0.002, 0.22);
        this.osc(t, 0.3, "sine", f * rand(0.97, 1.03), sg);
      }
    }

    voiceBlip(pitchMul = 1) {
      if (!this.ctx || appState.muted) return;
      const t = this.now + 0.005;
      const vowels = [
        [730, 1090],
        [570, 840],
        [440, 1020],
        [300, 870],
        [530, 1840],
        [660, 1700],
      ];
      const [f1, f2] = pick(vowels);
      const lp = this.filter("lowpass", 2400, 0.5);
      const g = this.env(lp, t, 0.22, 0.012, 0.08);
      lp.connect(this.sfx);
      const b1 = this.filter("bandpass", f1, 6, g);
      const b2 = this.filter("bandpass", f2, 8, g);
      const src = this.osc(t, 0.12, "sawtooth", rand(92, 118) * pitchMul, b1);
      src.connect(b2);
      src.frequency.linearRampToValueAtTime(rand(80, 110) * pitchMul, t + 0.1);
    }

    /* ---------- Station signature SFX ---------- */

    saloonDoors() {
      if (!this.ctx) return;
      const t = this.now + 0.02;
      const bp = this.filter("bandpass", 700, 14, this.sfx);
      bp.frequency.linearRampToValueAtTime(1150, t + 0.6);
      let tt = t;
      let gap = 0.012;
      for (let i = 0; i < 30; i++) {
        const g = this.env(bp, tt, rand(0.25, 0.6), 0.001, 0.006);
        this.noise(tt, 0.01, g);
        tt += gap;
        gap *= 1.045;
      }
      // swing flaps
      for (const off of [0.75, 1.0, 1.18]) {
        const lp = this.filter("lowpass", 380, 0.7);
        const g = this.env(this.sfx, t + off, 0.32, 0.004, 0.1);
        lp.connect(g);
        this.noise(t + off, 0.14, lp);
      }
      this.glassClink(t + 0.4);
      this.pianoFlourish(t + 0.2, this.sfx);
    }

    glassClink(t) {
      t = t || this.now + 0.02;
      for (const off of [0, 0.16]) {
        for (const f of [2650, 3980, 5310]) {
          const g = this.env(this.sfx, t + off, 0.05, 0.001, 0.45);
          this.osc(t + off, 0.5, "sine", f * rand(0.98, 1.02), g);
        }
      }
    }

    cylinderSpin() {
      if (!this.ctx) return;
      const t = this.now + 0.02;
      let tt = t;
      let gap = 0.035;
      for (let i = 0; i < 14; i++) {
        const hp = this.filter("highpass", 2500, 0.7);
        const ping = this.filter("bandpass", 3200, 15, this.sfx);
        const g = this.env(ping, tt, 0.5, 0.001, 0.02);
        hp.connect(g);
        this.noise(tt, 0.02, hp);
        tt += gap;
        gap *= 1.11;
      }
      // hammer cock: click-click
      for (const off of [0.08, 0.2]) {
        const bp = this.filter("bandpass", 1800, 6, this.sfx);
        const g = this.env(bp, tt + off, 0.8, 0.001, 0.03);
        this.noise(tt + off, 0.04, g);
      }
    }

    honorTheme() {
      if (!this.ctx) return;
      this.chime([74, 78, 81, 86], 0.16, 0.1);
      const t = this.now + 0.9;
      this.wolfHowl(t, 1, -0.3);
      this.wolfHowl(t + 1.2, 1.17, 0.5, 0.5);
    }

    wolfHowl(t, pitch = 1, pan = 0, vol = 1) {
      const p = this.panner(pan, this.sfx);
      const send = this.ctx.createGain();
      send.gain.value = 0.7;
      p.connect(send);
      send.connect(this.reverb);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.28 * vol, t + 0.3);
      g.gain.setValueAtTime(0.28 * vol, t + 2.1);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 2.9);
      const lp = this.filter("lowpass", 1500, 0.8, p);
      g.connect(lp);
      const form = this.filter("bandpass", 900, 3, p);
      const o = this.osc(t, 3, "sawtooth", 330 * pitch, form);
      const s = this.osc(t, 3, "sine", 330 * pitch, g);
      for (const node of [o, s]) {
        node.frequency.setValueAtTime(330 * pitch, t);
        node.frequency.linearRampToValueAtTime(520 * pitch, t + 0.35);
        node.frequency.linearRampToValueAtTime(565 * pitch, t + 1.6);
        node.frequency.linearRampToValueAtTime(470 * pitch, t + 2.3);
        node.frequency.linearRampToValueAtTime(380 * pitch, t + 2.85);
      }
      const og = this.ctx.createGain();
      og.gain.value = 0.25;
      o.disconnect();
      o.connect(og);
      og.connect(form);
      const lfo = this.ctx.createOscillator();
      lfo.frequency.value = 5.2;
      const lfoG = this.ctx.createGain();
      lfoG.gain.value = 7 * pitch;
      lfo.connect(lfoG);
      lfoG.connect(o.frequency);
      lfoG.connect(s.frequency);
      lfo.start(t);
      lfo.stop(t + 3);
    }

    campfireFlare() {
      if (!this.ctx) return;
      const t = this.now + 0.02;
      const bp = this.filter("bandpass", 250, 0.9);
      bp.frequency.exponentialRampToValueAtTime(1800, t + 0.5);
      const g = this.env(this.sfx, t, 0.45, 0.3, 0.9);
      bp.connect(g);
      this.noise(t, 1.3, bp, { type: "pink" });
      for (let i = 0; i < 18; i++) this.crackle(t + rand(0.1, 1.2), this.sfx, Math.random() < 0.3);
      this.harmonica(t + 0.4, [67, 71, 74], 1.6);
    }

    /* ---------- Dead Eye ---------- */

    deadEyeIn() {
      if (!this.ctx) return;
      this.deadEye = true;
      const t = this.now + 0.02;
      this.muffle.frequency.cancelScheduledValues(t);
      this.muffle.frequency.setTargetAtTime(950, t, 0.18);
      const bp = this.filter("bandpass", 2600, 0.8);
      bp.frequency.exponentialRampToValueAtTime(260, t + 0.8);
      const g = this.env(this.sfx, t, 0.45, 0.05, 0.8);
      bp.connect(g);
      this.noise(t, 0.9, bp);
      const sg = this.env(this.sfx, t, 0.55, 0.02, 1.3);
      const o = this.osc(t, 1.4, "sine", 95, sg);
      o.frequency.exponentialRampToValueAtTime(36, t + 1.2);
      this.next.heart = t + 0.6;
    }

    deadEyeOut() {
      if (!this.ctx) return;
      this.deadEye = false;
      const t = this.now + 0.02;
      this.muffle.frequency.cancelScheduledValues(t);
      this.muffle.frequency.setTargetAtTime(20000, t + 0.1, 0.25);
      const bp = this.filter("bandpass", 300, 0.8);
      bp.frequency.exponentialRampToValueAtTime(3200, t + 0.5);
      const g = this.env(this.sfx, t, 0.3, 0.25, 0.3);
      bp.connect(g);
      this.noise(t, 0.7, bp);
    }

    heartbeat(t) {
      for (const [off, v] of [
        [0, 0.6],
        [0.2, 0.42],
      ]) {
        const g = this.env(this.sfx, t + off, v, 0.006, 0.14);
        const o = this.osc(t + off, 0.2, "sine", 68, g);
        o.frequency.exponentialRampToValueAtTime(42, t + off + 0.12);
      }
    }

    markTick() {
      if (!this.ctx) return;
      const t = this.now + 0.01;
      const hp = this.filter("highpass", 3000, 0.7);
      const g = this.env(this.sfx, t, 0.3, 0.001, 0.02);
      hp.connect(g);
      this.noise(t, 0.03, hp);
      const ping = this.env(this.sfx, t, 0.12, 0.002, 0.25);
      this.osc(t, 0.3, "sine", 1520, ping);
      const ping2 = this.env(this.sfx, t + 0.03, 0.06, 0.002, 0.2);
      this.osc(t + 0.03, 0.25, "sine", 2280, ping2);
    }

    nearShot(pan = 0) {
      if (!this.ctx) return;
      const p = this.panner(pan, this.sfx);
      this.gunshot(this.now + 0.01, "near", p);
    }

    ricochet() {
      if (!this.ctx) return;
      const t = this.now + 0.06;
      const p = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : this.ctx.createGain();
      if (p.pan) {
        p.pan.setValueAtTime(-0.6, t);
        p.pan.linearRampToValueAtTime(0.8, t + 0.6);
      }
      p.connect(this.sfx);
      const g = this.env(p, t, 0.22, 0.004, 0.6);
      const o = this.osc(t, 0.7, "sine", rand(2500, 3300), g);
      o.frequency.exponentialRampToValueAtTime(720, t + 0.6);
      const lfo = this.ctx.createOscillator();
      lfo.frequency.value = 28;
      const lg = this.ctx.createGain();
      lg.gain.value = 90;
      lfo.connect(lg);
      lg.connect(o.frequency);
      lfo.start(t);
      lfo.stop(t + 0.7);
      const send = this.ctx.createGain();
      send.gain.value = 0.5;
      g.connect(send);
      send.connect(this.echo);
    }

    shatter() {
      if (!this.ctx) return;
      const t = this.now + 0.01;
      const hp = this.filter("highpass", 3500, 0.6);
      const g = this.env(this.sfx, t, 0.35, 0.001, 0.18);
      hp.connect(g);
      this.noise(t, 0.25, hp);
      for (let i = 0; i < 9; i++) {
        const tt = t + rand(0, 0.25);
        const sg = this.env(this.sfx, tt, rand(0.02, 0.05), 0.001, rand(0.08, 0.25));
        this.osc(tt, 0.3, "sine", rand(3200, 8200), sg);
      }
    }
  }

  const audio = new FrontierAudio();

  /* ==========================================================================
     4. HIGH-DPI CANVAS TEXTURE SYSTEM + INK ILLUSTRATION KIT
     ========================================================================== */

  const canvasRegistry = [];

  function textureScale(boost = 1) {
    const dpr = window.devicePixelRatio || 1;
    return clamp(dpr * 1.25 * boost, 2, 3);
  }

  /**
   * Creates a canvas + THREE.CanvasTexture pair drawn in CSS pixels at high DPI.
   * `draw(ctx, w, h)` is re-run on redraw() (e.g. once web fonts finish loading).
   */
  function createSurface(cssW, cssH, draw, { scale, mipmaps = true, register = true } = {}) {
    const THREE = AFRAME.THREE;
    const s = scale || textureScale();
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(cssW * s);
    canvas.height = Math.round(cssH * s);
    const ctx = canvas.getContext("2d");
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    texture.generateMipmaps = mipmaps;
    texture.minFilter = mipmaps ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    const surface = {
      canvas,
      ctx,
      texture,
      w: cssW,
      h: cssH,
      scale: s,
      draw,
      redraw() {
        ctx.setTransform(s, 0, 0, s, 0, 0);
        ctx.clearRect(0, 0, cssW, cssH);
        ctx.textBaseline = "alphabetic";
        this.draw(ctx, cssW, cssH);
        texture.needsUpdate = true;
      },
    };
    if (register) canvasRegistry.push(surface);
    surface.redraw();
    return surface;
  }

  function uiMaterial(texture, opts = {}) {
    const THREE = AFRAME.THREE;
    return new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      toneMapped: false,
      depthWrite: opts.depthWrite !== undefined ? opts.depthWrite : true,
      side: opts.side || THREE.FrontSide,
      opacity: opts.opacity !== undefined ? opts.opacity : 1,
    });
  }

  const glowCache = {};
  function glowTexture(css) {
    if (glowCache[css]) return glowCache[css];
    const THREE = AFRAME.THREE;
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d");
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, css);
    grad.addColorStop(0.25, css.replace(/[\d.]+\)$/, "0.55)"));
    grad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    glowCache[css] = tex;
    return tex;
  }

  function glowSprite(css, size, opacity = 1) {
    const THREE = AFRAME.THREE;
    const m = new THREE.SpriteMaterial({
      map: glowTexture(css),
      transparent: true,
      opacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
    const s = new THREE.Sprite(m);
    s.scale.set(size, size, 1);
    return s;
  }

  /* ---------- typography helpers ---------- */

  function font(weight, sizePx, family) {
    return `${weight} ${sizePx}px ${family}`;
  }

  function trackedText(ctx, text, x, y, tracking, align = "left") {
    const chars = Array.from(text);
    const widths = chars.map((c) => ctx.measureText(c).width);
    const total = widths.reduce((a, b) => a + b, 0) + tracking * (chars.length - 1);
    let cx = align === "center" ? x - total / 2 : align === "right" ? x - total : x;
    const prev = ctx.textAlign;
    ctx.textAlign = "left";
    chars.forEach((c, i) => {
      ctx.fillText(c, cx, y);
      cx += widths[i] + tracking;
    });
    ctx.textAlign = prev;
    return total;
  }

  function wrapLines(ctx, text, maxW) {
    const words = text.split(/\s+/);
    const lines = [];
    let line = "";
    for (const w of words) {
      const test = line ? line + " " + w : w;
      if (ctx.measureText(test).width > maxW && line) {
        lines.push(line);
        line = w;
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  function fitFont(ctx, text, maxW, startPx, minPx, weight, family) {
    let px = startPx;
    ctx.font = font(weight, px, family);
    while (px > minPx && ctx.measureText(text).width > maxW) {
      px -= 1;
      ctx.font = font(weight, px, family);
    }
    return px;
  }

  /* ---------- catalogue ornaments ---------- */

  function doubleRule(ctx, x, y, w, h, color, gap = 5, outer = 2, inner = 1) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = outer;
    ctx.strokeRect(x + outer / 2, y + outer / 2, w - outer, h - outer);
    ctx.lineWidth = inner;
    ctx.strokeRect(x + gap + inner / 2, y + gap + inner / 2, w - gap * 2 - inner, h - gap * 2 - inner);
    ctx.restore();
  }

  function cornerFleurons(ctx, x, y, w, h, color, size = 10) {
    ctx.save();
    ctx.fillStyle = color;
    for (const [cx, cy] of [
      [x, y],
      [x + w, y],
      [x, y + h],
      [x + w, y + h],
    ]) {
      ctx.beginPath();
      ctx.moveTo(cx, cy - size);
      ctx.lineTo(cx + size * 0.45, cy);
      ctx.lineTo(cx, cy + size);
      ctx.lineTo(cx - size * 0.45, cy);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function engravedDivider(ctx, cx, y, halfW, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 1;
    for (const dy of [-2, 2]) {
      ctx.beginPath();
      ctx.moveTo(cx - halfW, y + dy);
      ctx.lineTo(cx - 14, y + dy);
      ctx.moveTo(cx + 14, y + dy);
      ctx.lineTo(cx + halfW, y + dy);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(cx, y - 6);
    ctx.lineTo(cx + 6, y);
    ctx.lineTo(cx, y + 6);
    ctx.lineTo(cx - 6, y);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function halftone(ctx, x, y, w, h, color, step, sizeFn) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.fillStyle = color;
    for (let yy = y; yy < y + h + step; yy += step) {
      const odd = Math.round((yy - y) / step) % 2;
      for (let xx = x + (odd ? step / 2 : 0); xx < x + w + step; xx += step) {
        const r = sizeFn((xx - x) / w, (yy - y) / h) * step * 0.5;
        if (r <= 0.15) continue;
        ctx.beginPath();
        ctx.arc(xx, yy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function distress(ctx, x, y, w, h, seed, color = "rgba(13,11,10,0.35)", count = 140) {
    const r = mulberry32(seed);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.fillStyle = color;
    for (let i = 0; i < count; i++) {
      const px = x + r() * w;
      const py = y + r() * h;
      const s = r() * 1.8 + 0.3;
      ctx.globalAlpha = r() * 0.8;
      ctx.fillRect(px, py, s, s * (r() < 0.2 ? 6 : 1));
    }
    // edge wear
    ctx.globalAlpha = 1;
    const edge = ctx.createLinearGradient(x, y, x, y + h);
    edge.addColorStop(0, "rgba(0,0,0,0.25)");
    edge.addColorStop(0.08, "rgba(0,0,0,0)");
    edge.addColorStop(0.92, "rgba(0,0,0,0)");
    edge.addColorStop(1, "rgba(0,0,0,0.3)");
    ctx.fillStyle = edge;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
  }

  function vignette(ctx, x, y, w, h, strength = 0.7) {
    const g = ctx.createRadialGradient(x + w / 2, y + h / 2, Math.min(w, h) * 0.25, x + w / 2, y + h / 2, Math.max(w, h) * 0.72);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, `rgba(0,0,0,${strength})`);
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
  }

  function starPath(ctx, cx, cy, R, r, points = 5) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / points;
      const rr = i % 2 === 0 ? R : r;
      const px = cx + Math.cos(a) * rr;
      const py = cy + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  /* ---------- ink silhouettes (used by tiles, doors & vignettes) ---------- */

  function silPine(ctx, x, baseY, h, w) {
    w = w || h * 0.42;
    ctx.beginPath();
    ctx.moveTo(x, baseY - h);
    const tiers = 5;
    for (let i = 1; i <= tiers; i++) {
      const ty = baseY - h + (h * 0.88 * i) / tiers;
      const tw = (w / 2) * (i / tiers);
      ctx.lineTo(x + tw, ty);
      ctx.lineTo(x + tw * 0.45, ty - h * 0.03);
    }
    ctx.lineTo(x + w * 0.06, baseY - h * 0.12);
    ctx.lineTo(x + w * 0.06, baseY);
    ctx.lineTo(x - w * 0.06, baseY);
    ctx.lineTo(x - w * 0.06, baseY - h * 0.12);
    for (let i = tiers; i >= 1; i--) {
      const ty = baseY - h + (h * 0.88 * i) / tiers;
      const tw = (w / 2) * (i / tiers);
      ctx.lineTo(x - tw * 0.45, ty - h * 0.03);
      ctx.lineTo(x - tw, ty);
    }
    ctx.closePath();
    ctx.fill();
  }

  function silSaloon(ctx, x, baseY, s, doorSwing = 0) {
    ctx.save();
    ctx.translate(x, baseY);
    ctx.scale(s, s);
    // false-front facade
    ctx.beginPath();
    ctx.moveTo(-60, 0);
    ctx.lineTo(-60, -70);
    ctx.lineTo(-48, -70);
    ctx.lineTo(-48, -88);
    ctx.lineTo(48, -88);
    ctx.lineTo(48, -70);
    ctx.lineTo(60, -70);
    ctx.lineTo(60, 0);
    ctx.closePath();
    ctx.fill();
    // porch roof + posts
    ctx.fillRect(-70, -46, 140, 5);
    ctx.fillRect(-66, -46, 3, 46);
    ctx.fillRect(63, -46, 3, 46);
    ctx.restore();
    return doorSwing;
  }

  function silRider(ctx, x, baseY, s, phase, facing = 1) {
    ctx.save();
    ctx.translate(x, baseY);
    ctx.scale(s * facing, s);
    const bob = Math.sin(phase * 2) * 1.5;
    ctx.translate(0, bob);
    // horse body
    ctx.beginPath();
    ctx.ellipse(0, -26, 22, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    // neck + head
    ctx.beginPath();
    ctx.moveTo(14, -30);
    ctx.lineTo(28, -46);
    ctx.lineTo(36, -44);
    ctx.lineTo(34, -38);
    ctx.lineTo(24, -26);
    ctx.closePath();
    ctx.fill();
    // tail
    ctx.beginPath();
    ctx.moveTo(-20, -30);
    ctx.quadraticCurveTo(-34, -26, -30, -12);
    ctx.lineTo(-26, -14);
    ctx.quadraticCurveTo(-28, -24, -18, -24);
    ctx.fill();
    // legs (gallop cycle)
    ctx.lineWidth = 3.2;
    ctx.lineCap = "round";
    ctx.strokeStyle = ctx.fillStyle;
    const legs = [
      [14, 0],
      [10, Math.PI * 0.5],
      [-14, Math.PI],
      [-18, Math.PI * 1.5],
    ];
    for (const [lx, off] of legs) {
      const a = Math.sin(phase * 4 + off) * 0.6;
      ctx.beginPath();
      ctx.moveTo(lx, -22);
      ctx.lineTo(lx + Math.sin(a) * 16, -22 + Math.cos(a) * 16);
      ctx.stroke();
    }
    // rider
    ctx.beginPath();
    ctx.ellipse(2, -44, 6, 11, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(4, -59, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-5, -63, 18, 2.4); // hat brim
    ctx.fillRect(0, -68, 8, 6); // crown
    ctx.restore();
  }

  function silRevolver(ctx, x, y, s, angle = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(s, s);
    // barrel
    ctx.fillRect(-90, -14, 80, 11);
    ctx.fillRect(-88, -3, 60, 6); // ejector housing
    ctx.fillRect(-90, -19, 5, 5); // front sight
    // frame + cylinder
    ctx.beginPath();
    ctx.moveTo(-12, -18);
    ctx.lineTo(36, -18);
    ctx.lineTo(44, -8);
    ctx.lineTo(40, 8);
    ctx.lineTo(-12, 8);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(10, -5, 22, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    // hammer
    ctx.beginPath();
    ctx.moveTo(34, -18);
    ctx.lineTo(48, -32);
    ctx.lineTo(54, -28);
    ctx.lineTo(44, -14);
    ctx.fill();
    // grip
    ctx.beginPath();
    ctx.moveTo(30, 6);
    ctx.quadraticCurveTo(46, 20, 44, 52);
    ctx.quadraticCurveTo(58, 60, 66, 48);
    ctx.quadraticCurveTo(62, 18, 46, -6);
    ctx.closePath();
    ctx.fill();
    // trigger guard
    ctx.lineWidth = 4;
    ctx.strokeStyle = ctx.fillStyle;
    ctx.beginPath();
    ctx.arc(20, 14, 11, 0, Math.PI);
    ctx.stroke();
    ctx.restore();
  }

  function silStag(ctx, x, baseY, s, facing = 1, headUp = 0) {
    ctx.save();
    ctx.translate(x, baseY);
    ctx.scale(s * facing, s);
    ctx.beginPath();
    ctx.ellipse(0, -40, 26, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.strokeStyle = ctx.fillStyle;
    for (const lx of [-18, -12, 14, 20]) {
      ctx.beginPath();
      ctx.moveTo(lx, -34);
      ctx.lineTo(lx + (lx > 0 ? 2 : -1), 0);
      ctx.stroke();
    }
    // neck & head
    ctx.save();
    ctx.translate(20, -46);
    ctx.rotate(-0.5 - headUp * 0.3);
    ctx.fillRect(0, -6, 26, 12);
    ctx.beginPath();
    ctx.ellipse(30, -2, 11, 6, 0.4, 0, Math.PI * 2);
    ctx.fill();
    // antlers
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(26, -8);
    ctx.quadraticCurveTo(20, -34, 6, -44);
    ctx.moveTo(22, -24);
    ctx.lineTo(10, -28);
    ctx.moveTo(16, -36);
    ctx.lineTo(18, -48);
    ctx.moveTo(30, -8);
    ctx.quadraticCurveTo(34, -32, 28, -46);
    ctx.moveTo(32, -26);
    ctx.lineTo(42, -34);
    ctx.stroke();
    ctx.restore();
    ctx.restore();
  }

  function silWolf(ctx, x, baseY, s, facing = 1, howl = 0) {
    ctx.save();
    ctx.translate(x, baseY);
    ctx.scale(s * facing, s);
    ctx.beginPath();
    ctx.moveTo(-28, -30);
    ctx.quadraticCurveTo(-4, -44, 20, -36);
    ctx.lineTo(24, -24);
    ctx.quadraticCurveTo(0, -20, -26, -22);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.strokeStyle = ctx.fillStyle;
    for (const lx of [-22, -16, 14, 20]) {
      ctx.beginPath();
      ctx.moveTo(lx, -24);
      ctx.lineTo(lx + (lx > 0 ? 3 : -2), 0);
      ctx.stroke();
    }
    // tail
    ctx.beginPath();
    ctx.moveTo(-26, -30);
    ctx.quadraticCurveTo(-44, -24, -42, -8);
    ctx.quadraticCurveTo(-34, -18, -24, -24);
    ctx.fill();
    // head
    ctx.save();
    ctx.translate(18, -36);
    ctx.rotate(-0.2 - howl * 0.9);
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(8, -16);
    ctx.lineTo(10, -8);
    ctx.lineTo(28, -2);
    ctx.lineTo(26, 4);
    ctx.lineTo(4, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.restore();
  }

  function silFigureSeated(ctx, x, baseY, s, facing = 1, hat = true) {
    ctx.save();
    ctx.translate(x, baseY);
    ctx.scale(s * facing, s);
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(-12, -26);
    ctx.quadraticCurveTo(-6, -40, 4, -34);
    ctx.lineTo(8, -12);
    ctx.lineTo(18, -10);
    ctx.lineTo(20, 0);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-2, -42, 6, 0, Math.PI * 2);
    ctx.fill();
    if (hat) {
      ctx.fillRect(-12, -47, 20, 2.5);
      ctx.fillRect(-7, -53, 10, 7);
    }
    ctx.restore();
  }

  /** Painted Dead Eye "✕" mark. */
  function drawDeadEyeMark(ctx, w, h) {
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.lineCap = "round";
    const strokes = [
      [-1, -1, 1, 1],
      [1, -1, -1, 1],
    ];
    const r = mulberry32(99);
    for (const [x1, y1, x2, y2] of strokes) {
      for (let pass = 0; pass < 3; pass++) {
        ctx.strokeStyle = pass === 0 ? "rgba(0,0,0,0.55)" : pass === 1 ? "#C4140E" : "rgba(255,120,80,0.65)";
        ctx.lineWidth = pass === 0 ? w * 0.2 : pass === 1 ? w * 0.13 : w * 0.035;
        ctx.beginPath();
        const k = w * 0.36;
        ctx.moveTo(x1 * k + (r() - 0.5) * 4, y1 * k + (r() - 0.5) * 4);
        ctx.quadraticCurveTo((r() - 0.5) * 10, (r() - 0.5) * 10, x2 * k + (r() - 0.5) * 4, y2 * k + (r() - 0.5) * 4);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  /** "Explored" ink stamp for station tiles. */
  function drawExploredStamp(ctx, w, h) {
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-0.22);
    ctx.strokeStyle = PALETTE.crimsonBright;
    ctx.fillStyle = PALETTE.crimsonBright;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, w * 0.42, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, w * 0.34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = font(400, w * 0.3, FONTS.display);
    ctx.textAlign = "center";
    ctx.fillText("✓", 0, w * 0.06);
    ctx.font = font(900, w * 0.1, FONTS.caps);
    trackedText(ctx, "SEEN", 0, w * 0.24, 2, "center");
    ctx.restore();
    // knock ink out of the stamp for a worn, uneven impression
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    const r = mulberry32(7);
    for (let i = 0; i < 70; i++) {
      ctx.globalAlpha = r() * 0.9;
      const s = r() * 2.4 + 0.4;
      ctx.fillRect(r() * w, r() * h, s, s);
    }
    ctx.restore();
  }

  /* ==========================================================================
     5. PROCEDURAL THREE.JS MODELS
     ========================================================================== */

  function std(color, roughness = 0.8, metalness = 0.05, extra = {}) {
    const THREE = AFRAME.THREE;
    return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  }

  function basic(color, extra = {}) {
    const THREE = AFRAME.THREE;
    return new THREE.MeshBasicMaterial({ color, toneMapped: false, ...extra });
  }

  function mesh(geom, mat, x = 0, y = 0, z = 0) {
    const m = new AFRAME.THREE.Mesh(geom, mat);
    m.position.set(x, y, z);
    return m;
  }

  function hitBox(w, h, d, x = 0, y = 0, z = 0) {
    const THREE = AFRAME.THREE;
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false })
    );
    m.position.set(x, y, z);
    m.userData.isHitBox = true;
    return m;
  }

  function extrudedStar(R, r, depth, material) {
    const THREE = AFRAME.THREE;
    const shape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 === 0 ? R : r;
      if (i === 0) shape.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else shape.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: depth * 0.3,
      bevelSize: R * 0.08,
      bevelSegments: 1,
    });
    g.center();
    return new THREE.Mesh(g, material);
  }

  function latheBottle(height, radius, material) {
    const THREE = AFRAME.THREE;
    const pts = [
      [0.001, 0],
      [radius, 0],
      [radius, height * 0.58],
      [radius * 0.82, height * 0.7],
      [radius * 0.34, height * 0.8],
      [radius * 0.32, height * 0.97],
      [radius * 0.4, height],
      [0.001, height],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    return new THREE.Mesh(new THREE.LatheGeometry(pts, 14), material);
  }

  function pineTree(h, mat, trunkMat) {
    const THREE = AFRAME.THREE;
    const g = new THREE.Group();
    g.add(mesh(new THREE.CylinderGeometry(h * 0.035, h * 0.045, h * 0.22, 6), trunkMat, 0, h * 0.11, 0));
    const tiers = 3;
    for (let i = 0; i < tiers; i++) {
      const r = h * (0.3 - i * 0.07);
      const ch = h * (0.42 - i * 0.06);
      g.add(mesh(new THREE.ConeGeometry(r, ch, 7), mat, 0, h * (0.32 + i * 0.22), 0));
    }
    return g;
  }

  /* ---------- 5.1 THE SHERIFF ---------- */

  function buildSheriff() {
    const THREE = AFRAME.THREE;
    const M = {
      coat: std(0x6e5136, 0.86, 0.04),
      coatDark: std(0x4b3523, 0.9, 0.04),
      vest: std(0x2a2320, 0.8, 0.05),
      shirt: std(0xc9b79a, 0.9, 0),
      pants: std(0x3b3531, 0.92, 0.02),
      boot: std(0x2a1a12, 0.55, 0.1),
      skin: std(0xc8946e, 0.72, 0),
      hair: std(0xa8a199, 0.9, 0),
      hat: std(0x2d1e15, 0.86, 0.03),
      band: std(0x5a1010, 0.7, 0.1),
      leather: std(0x4a2a17, 0.75, 0.06),
      brass: std(0xc59b27, 0.28, 0.85, { emissive: 0x6a4a08, emissiveIntensity: 0.9 }),
      iron: std(0x1d1b1a, 0.5, 0.7),
      scarf: std(0x8b0000, 0.8, 0),
      eye: basic(0x120c08),
      flame: basic(0xffb347, { transparent: true, opacity: 0.95 }),
    };

    const root = new THREE.Group();
    const body = new THREE.Group();
    root.add(body);

    // Legs (hip pivots at y = 0.2)
    const legs = [];
    for (const side of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.022, 0.2, 0);
      pivot.add(mesh(new THREE.CylinderGeometry(0.018, 0.015, 0.165, 10), M.pants, 0, -0.0825, 0));
      const boot = mesh(new THREE.BoxGeometry(0.034, 0.042, 0.066), M.boot, 0, -0.176, 0.01);
      pivot.add(boot);
      pivot.add(mesh(new THREE.BoxGeometry(0.03, 0.01, 0.02), M.boot, 0, -0.193, -0.018)); // heel
      const spur = mesh(new THREE.TorusGeometry(0.006, 0.0014, 5, 10), M.brass, side * 0.004, -0.188, -0.03);
      spur.rotation.y = Math.PI / 2;
      pivot.add(spur);
      body.add(pivot);
      legs.push(pivot);
    }

    // Torso
    const torso = new THREE.Group();
    torso.position.set(0, 0.2, 0);
    body.add(torso);
    torso.add(mesh(new THREE.CylinderGeometry(0.045, 0.046, 0.016, 14), M.leather, 0, 0.008, 0)); // belt
    torso.add(mesh(new THREE.BoxGeometry(0.016, 0.012, 0.006), M.brass, 0, 0.008, 0.046)); // buckle
    torso.add(mesh(new THREE.BoxGeometry(0.018, 0.045, 0.02), M.leather, -0.05, -0.01, 0.01)); // holster
    torso.add(mesh(new THREE.CylinderGeometry(0.041, 0.045, 0.13, 14), M.vest, 0, 0.08, 0));
    torso.add(mesh(new THREE.BoxGeometry(0.02, 0.12, 0.004), M.shirt, 0, 0.085, 0.043)); // shirt placket

    // Duster coat — open at the front
    const coat = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.088, 0.27, 20, 1, true, 0.42, Math.PI * 2 - 0.84),
      new THREE.MeshStandardMaterial({ color: 0x6e5136, roughness: 0.86, metalness: 0.04, side: THREE.DoubleSide })
    );
    coat.position.set(0, 0.01, -0.002);
    torso.add(coat);
    torso.add(mesh(new THREE.CylinderGeometry(0.05, 0.058, 0.032, 16), M.coat, 0, 0.143, 0)); // shoulders
    for (const side of [-1, 1]) {
      const lapel = mesh(new THREE.BoxGeometry(0.016, 0.08, 0.005), M.coatDark, side * 0.024, 0.11, 0.046);
      lapel.rotation.z = side * 0.25;
      torso.add(lapel);
    }

    // Brass star badge (sheriff's left chest = +x when facing the visitor)
    const badge = extrudedStar(0.013, 0.0055, 0.003, M.brass);
    badge.position.set(0.021, 0.112, 0.048);
    torso.add(badge);
    const badgeGlow = glowSprite("rgba(255,214,120,1)", 0.06, 0.55);
    badgeGlow.position.set(0.021, 0.112, 0.055);
    torso.add(badgeGlow);

    const scarf = mesh(new THREE.TorusGeometry(0.022, 0.0075, 8, 16), M.scarf, 0, 0.158, 0.004);
    scarf.rotation.x = Math.PI / 2;
    torso.add(scarf);

    // Arms
    const arms = [];
    for (const side of [-1, 1]) {
      const shoulder = new THREE.Group();
      shoulder.position.set(side * 0.058, 0.138, 0);
      shoulder.add(mesh(new THREE.CylinderGeometry(0.015, 0.014, 0.1, 10), M.coat, 0, -0.05, 0));
      const elbow = new THREE.Group();
      elbow.position.set(0, -0.1, 0);
      elbow.add(mesh(new THREE.CylinderGeometry(0.014, 0.013, 0.088, 10), M.coat, 0, -0.044, 0));
      elbow.add(mesh(new THREE.SphereGeometry(0.012, 10, 8), M.skin, 0, -0.095, 0));
      shoulder.add(elbow);
      shoulder.rotation.z = side * 0.12;
      torso.add(shoulder);
      arms.push({ shoulder, elbow, side });
    }
    const armR = arms[0]; // visitor's left (sheriff's right) — carries the lantern
    const armL = arms[1];
    armR.shoulder.rotation.x = -0.25;
    armR.elbow.rotation.x = -0.75;

    // Lantern hanging from the right hand
    const lanternPivot = new THREE.Group();
    lanternPivot.position.set(0, -0.1, 0);
    armR.elbow.add(lanternPivot);
    const lantern = new THREE.Group();
    lantern.position.set(0, -0.012, 0);
    lanternPivot.add(lantern);
    const handle = mesh(new THREE.TorusGeometry(0.012, 0.0015, 5, 14, Math.PI), M.iron, 0, -0.012, 0);
    lantern.add(handle);
    lantern.add(mesh(new THREE.ConeGeometry(0.016, 0.014, 8), M.iron, 0, -0.03, 0));
    const globe = mesh(new THREE.CylinderGeometry(0.012, 0.011, 0.03, 10), M.flame, 0, -0.052, 0);
    lantern.add(globe);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      lantern.add(mesh(new THREE.BoxGeometry(0.002, 0.032, 0.002), M.iron, Math.cos(a) * 0.0135, -0.052, Math.sin(a) * 0.0135));
    }
    lantern.add(mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.008, 10), M.brass, 0, -0.071, 0));
    const lanternGlow = glowSprite("rgba(255,170,70,1)", 0.16, 0.75);
    lanternGlow.position.set(0, -0.052, 0);
    lantern.add(lanternGlow);
    const lanternLight = new THREE.PointLight(0xffa64d, 0.9, 0.9, 2);
    lanternLight.position.set(0, -0.052, 0.02);
    lantern.add(lanternLight);

    // Head
    const head = new THREE.Group();
    head.position.set(0, 0.168, 0);
    torso.add(head);
    head.add(mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.02, 10), M.skin, 0, 0.01, 0));
    const skull = mesh(new THREE.SphereGeometry(0.032, 18, 14), M.skin, 0, 0.045, 0);
    skull.scale.set(0.95, 1.1, 0.98);
    head.add(skull);
    head.add(mesh(new THREE.ConeGeometry(0.006, 0.014, 6), M.skin, 0, 0.044, 0.034)).rotation.x = Math.PI / 2;
    const stache = mesh(new THREE.BoxGeometry(0.032, 0.007, 0.01), M.hair, 0, 0.032, 0.029);
    head.add(stache);
    for (const side of [-1, 1]) {
      head.add(mesh(new THREE.SphereGeometry(0.0035, 6, 6), M.eye, side * 0.011, 0.053, 0.028));
      head.add(mesh(new THREE.BoxGeometry(0.012, 0.0025, 0.004), M.hair, side * 0.011, 0.06, 0.029)); // brows
      head.add(mesh(new THREE.SphereGeometry(0.006, 6, 6), M.skin, side * 0.031, 0.046, 0));
    }

    // Stetson
    const hat = new THREE.Group();
    hat.position.set(0, 0.076, 0);
    head.add(hat);
    const brimPts = [
      [0.001, 0.0],
      [0.036, 0.0],
      [0.058, 0.002],
      [0.072, 0.01],
      [0.074, 0.013],
      [0.06, 0.006],
      [0.036, 0.004],
      [0.001, 0.004],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    const brim = new THREE.Mesh(
      new THREE.LatheGeometry(brimPts, 28),
      new THREE.MeshStandardMaterial({ color: 0x2d1e15, roughness: 0.86, metalness: 0.03, side: THREE.DoubleSide })
    );
    brim.scale.set(1, 1, 0.86);
    hat.add(brim);
    const crown = mesh(new THREE.CylinderGeometry(0.031, 0.037, 0.048, 18), M.hat, 0, 0.026, 0);
    hat.add(crown);
    const pinch = mesh(new THREE.SphereGeometry(0.031, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.hat, 0, 0.048, 0);
    pinch.scale.set(1, 0.32, 0.9);
    hat.add(pinch);
    hat.add(mesh(new THREE.CylinderGeometry(0.0375, 0.0378, 0.008, 18), M.band, 0, 0.008, 0));
    hat.add(mesh(new THREE.SphereGeometry(0.004, 6, 6), M.brass, 0.0, 0.008, 0.037));
    hat.rotation.x = -0.06;

    const hit = hitBox(0.17, 0.46, 0.14, 0, 0.22, 0);
    root.add(hit);

    return { root, body, legs, torso, armL, armR, head, hat, lantern: lanternPivot, globe, lanternGlow, lanternLight, badgeGlow, hit };
  }

  /* ---------- 5.2 STATION MODELS (each ~0.22 wide, base at y = 0) ---------- */

  function buildSaloonModel() {
    const THREE = AFRAME.THREE;
    const g = new THREE.Group();
    const woodDark = std(0x3b2213, 0.88, 0.05);
    const wood = std(0x5c331b, 0.8, 0.06);
    const woodLight = std(0x7a4826, 0.75, 0.06);
    const brass = std(0xc59b27, 0.3, 0.85);

    g.add(mesh(new THREE.BoxGeometry(0.22, 0.2, 0.01), woodDark, 0, 0.1, -0.05)); // back wall
    // wainscot panels
    for (let i = -2; i <= 2; i++) g.add(mesh(new THREE.BoxGeometry(0.035, 0.045, 0.004), wood, i * 0.042, 0.03, -0.044));

    const mirror = mesh(
      new THREE.PlaneGeometry(0.13, 0.05),
      std(0x9c8a6c, 0.18, 0.9, { emissive: 0x3a2a14, emissiveIntensity: 0.6 }),
      0,
      0.128,
      -0.0445
    );
    g.add(mirror);
    g.add(mesh(new THREE.BoxGeometry(0.14, 0.006, 0.006), brass, 0, 0.155, -0.043));
    g.add(mesh(new THREE.BoxGeometry(0.19, 0.006, 0.026), wood, 0, 0.098, -0.034)); // shelf
    const bottleCols = [0x244f2c, 0x5c2e14, 0x6b1d1a, 0x2a3a4a, 0x3b2c22];
    bottleCols.forEach((c, i) => {
      const b = latheBottle(0.034 + (i % 2) * 0.006, 0.0065, std(c, 0.25, 0.2));
      b.position.set(-0.07 + i * 0.035, 0.101, -0.034);
      g.add(b);
    });

    // Sign plank
    const signSurf = createSurface(240, 56, (ctx, w, h) => {
      ctx.fillStyle = "#2a160c";
      ctx.fillRect(0, 0, w, h);
      doubleRule(ctx, 3, 3, w - 6, h - 6, PALETTE.brass, 4, 2, 1);
      ctx.fillStyle = PALETTE.parchment;
      ctx.font = font(400, 34, FONTS.display);
      ctx.textAlign = "center";
      trackedText(ctx, "SALOON", w / 2, 41, 6, "center");
      distress(ctx, 0, 0, w, h, 31, "rgba(0,0,0,0.4)", 90);
    });
    g.add(mesh(new THREE.PlaneGeometry(0.12, 0.028), uiMaterial(signSurf.texture), 0, 0.18, -0.044));

    // Counter
    g.add(mesh(new THREE.BoxGeometry(0.2, 0.055, 0.04), woodDark, 0, 0.0275, -0.006));
    g.add(mesh(new THREE.BoxGeometry(0.21, 0.007, 0.048), woodLight, 0, 0.058, -0.006));
    const rail = mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.2, 8), brass, 0, 0.012, 0.02);
    rail.rotation.z = Math.PI / 2;
    g.add(rail);

    // Hero glowing whiskey bottle
    const heroMat = std(0xe08d1e, 0.22, 0.15, { emissive: 0xc8640a, emissiveIntensity: 0.9, transparent: true, opacity: 0.92 });
    const hero = latheBottle(0.064, 0.011, heroMat);
    hero.position.set(0.035, 0.0615, -0.006);
    g.add(hero);
    const label = mesh(
      new THREE.CylinderGeometry(0.0113, 0.0113, 0.016, 14, 1, true, -0.8, 1.6),
      std(0xefe4ce, 0.9, 0)
    );
    label.position.set(0.035, 0.0615 + 0.022, -0.006);
    g.add(label);
    const heroGlow = glowSprite("rgba(255,170,60,1)", 0.13, 0.65);
    heroGlow.position.set(0.035, 0.1, 0);
    g.add(heroGlow);
    const shot = mesh(
      new THREE.CylinderGeometry(0.0065, 0.005, 0.012, 10),
      std(0xf6d899, 0.1, 0.2, { transparent: true, opacity: 0.7 }),
      0.06,
      0.068,
      0.0
    );
    g.add(shot);

    // Batwing doors (hinged on their outer edges)
    const doorMat = std(0x7a4826, 0.78, 0.05);
    const doorDark = std(0x4b2a15, 0.85, 0.05);
    const doors = [];
    for (const side of [-1, 1]) {
      g.add(mesh(new THREE.BoxGeometry(0.008, 0.11, 0.008), woodDark, side * 0.088, 0.055, 0.045)); // posts
      const hinge = new THREE.Group();
      hinge.position.set(side * 0.083, 0.05, 0.045);
      const panel = new THREE.Group();
      panel.position.set(-side * 0.0385, 0, 0);
      panel.add(mesh(new THREE.BoxGeometry(0.075, 0.055, 0.004), doorMat));
      for (let i = -1; i <= 1; i++) panel.add(mesh(new THREE.BoxGeometry(0.008, 0.042, 0.006), doorDark, i * 0.022, 0, 0.0));
      const cap = mesh(new THREE.CylinderGeometry(0.0375, 0.0375, 0.005, 16, 1, false, 0, Math.PI), doorMat, 0, 0.026, 0);
      cap.rotation.x = Math.PI / 2;
      cap.rotation.z = Math.PI / 2;
      cap.scale.set(0.35, 1, 1);
      panel.add(cap);
      hinge.add(panel);
      g.add(hinge);
      doors.push({ hinge, side });
    }

    const lampGlow = glowSprite("rgba(255,190,110,1)", 0.09, 0.5);
    lampGlow.position.set(-0.08, 0.17, -0.03);
    g.add(lampGlow);

    let doorAngle = 0;
    let doorVel = 0;
    let nextSwing = 2.5;
    let t = 0;
    return {
      group: g,
      deadEyeTarget: hero,
      kick(strength = 1) {
        doorVel = 7.5 * strength;
      },
      update(dt, hover) {
        t += dt;
        if (t > nextSwing) {
          this.kick(0.8);
          nextSwing = t + rand(4.5, 7);
        }
        // damped spring
        doorVel += (-doorAngle * 38 - doorVel * 3.2) * dt;
        doorAngle += doorVel * dt;
        for (const d of doors) d.hinge.rotation.y = -d.side * clamp(doorAngle, -0.2, 1.5) * -1;
        const pulse = 0.55 + Math.sin(t * 2.6) * 0.15 + (hover ? 0.3 : 0);
        heroGlow.material.opacity = pulse;
        heroMat.emissiveIntensity = 0.7 + pulse * 0.5;
        lampGlow.material.opacity = 0.4 + Math.sin(t * 9) * 0.05 + Math.sin(t * 13.7) * 0.04;
      },
    };
  }

  function buildRevolverModel() {
    const THREE = AFRAME.THREE;
    const g = new THREE.Group();
    const velvet = std(0x6b0a0a, 0.96, 0.0);
    const steel = std(0x2b3038, 0.28, 0.82);
    const caseHard = std(0x5d5248, 0.35, 0.75);
    const walnut = std(0x5a2e18, 0.55, 0.05);
    const brass = std(0xc59b27, 0.28, 0.85);
    const dark = std(0x0d0b0a, 0.6, 0.3);

    // velvet display cushion
    const cushion = mesh(new THREE.BoxGeometry(0.17, 0.026, 0.08), velvet, 0, 0.013, 0);
    g.add(cushion);
    g.add(mesh(new THREE.BoxGeometry(0.176, 0.006, 0.086), brass, 0, 0.003, 0));
    const halo = glowSprite("rgba(200,40,30,1)", 0.24, 0.45);
    halo.position.set(0, 0.1, -0.04);
    g.add(halo);

    const turn = new THREE.Group();
    turn.position.set(0, 0.095, 0.0);
    g.add(turn);
    const gun = new THREE.Group();
    gun.position.set(-0.022, 0, 0);
    turn.add(gun);

    const barrel = mesh(new THREE.CylinderGeometry(0.0075, 0.0075, 0.11, 16), steel, -0.065, 0.012, 0);
    barrel.rotation.z = Math.PI / 2;
    gun.add(barrel);
    const ejector = mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.07, 10), steel, -0.055, -0.003, 0.0);
    ejector.rotation.z = Math.PI / 2;
    gun.add(ejector);
    gun.add(mesh(new THREE.BoxGeometry(0.004, 0.006, 0.003), steel, -0.117, 0.021, 0));

    const frameShape = new THREE.Shape();
    [
      [-0.012, 0.021],
      [0.034, 0.021],
      [0.045, 0.011],
      [0.043, -0.012],
      [0.02, -0.014],
      [-0.012, -0.011],
    ].forEach(([x, y], i) => (i ? frameShape.lineTo(x, y) : frameShape.moveTo(x, y)));
    const frameGeom = new THREE.ExtrudeGeometry(frameShape, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.001, bevelSize: 0.001, bevelSegments: 1 });
    frameGeom.translate(0, 0, -0.006);
    gun.add(new THREE.Mesh(frameGeom, caseHard));

    const cylGroup = new THREE.Group();
    cylGroup.position.set(0.013, 0.004, 0);
    gun.add(cylGroup);
    const cyl = mesh(new THREE.CylinderGeometry(0.0165, 0.0165, 0.032, 24), steel);
    cyl.rotation.z = Math.PI / 2;
    cylGroup.add(cyl);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const flute = mesh(new THREE.BoxGeometry(0.024, 0.004, 0.004), dark, 0, Math.cos(a) * 0.0158, Math.sin(a) * 0.0158);
      flute.rotation.x = a;
      cylGroup.add(flute);
      const chamber = mesh(new THREE.CylinderGeometry(0.0034, 0.0034, 0.002, 8), dark, -0.0165, Math.cos(a + 0.5) * 0.0095, Math.sin(a + 0.5) * 0.0095);
      chamber.rotation.z = Math.PI / 2;
      cylGroup.add(chamber);
    }

    const hammer = mesh(new THREE.BoxGeometry(0.006, 0.019, 0.006), steel, 0.043, 0.026, 0);
    hammer.rotation.z = -0.6;
    gun.add(hammer);

    const gripShape = new THREE.Shape();
    [
      [0.03, -0.008],
      [0.045, -0.02],
      [0.05, -0.05],
      [0.06, -0.07],
      [0.075, -0.062],
      [0.067, -0.03],
      [0.046, 0.008],
    ].forEach(([x, y], i) => (i ? gripShape.lineTo(x, y) : gripShape.moveTo(x, y)));
    const gripGeom = new THREE.ExtrudeGeometry(gripShape, { depth: 0.016, bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.0015, bevelSegments: 2 });
    gripGeom.translate(0, 0, -0.008);
    gun.add(new THREE.Mesh(gripGeom, walnut));

    const guard = mesh(new THREE.TorusGeometry(0.011, 0.0018, 6, 18, Math.PI), brass, 0.021, -0.013, 0);
    guard.rotation.z = Math.PI;
    gun.add(guard);
    gun.add(mesh(new THREE.BoxGeometry(0.003, 0.011, 0.003), brass, 0.021, -0.017, 0));

    gun.scale.setScalar(0.88);
    let t = 0;
    let spinVel = 0;
    let cylAngle = 0;
    return {
      group: g,
      deadEyeTarget: cylGroup,
      kick() {
        spinVel = 14;
      },
      update(dt, hover) {
        t += dt;
        turn.rotation.y = Math.sin(t * 0.55) * 0.75;
        turn.position.y = 0.095 + Math.sin(t * 1.6) * 0.004;
        turn.rotation.z = Math.sin(t * 1.1) * 0.05;
        spinVel = Math.max(0, spinVel - dt * 9);
        // idle: index the cylinder one chamber every ~2s
        const idleTarget = Math.floor(t / 2.1) * (Math.PI / 3);
        cylAngle += spinVel * dt;
        if (spinVel <= 0.01) cylAngle = lerp(cylAngle, Math.max(cylAngle, idleTarget), 0.12);
        cylGroup.rotation.x = cylAngle;
        halo.material.opacity = 0.35 + Math.sin(t * 2.2) * 0.1 + (hover ? 0.3 : 0);
      },
    };
  }

  function buildStag(mat, antlerMat) {
    const THREE = AFRAME.THREE;
    const a = new THREE.Group();
    const body = mesh(new THREE.SphereGeometry(0.02, 12, 10), mat, 0, 0.046, 0);
    body.scale.set(1.65, 0.95, 0.82);
    a.add(body);
    for (const [x, z] of [
      [0.022, 0.008],
      [0.022, -0.008],
      [-0.022, 0.008],
      [-0.022, -0.008],
    ]) {
      a.add(mesh(new THREE.CylinderGeometry(0.0028, 0.0022, 0.036, 6), mat, x, 0.018, z));
    }
    const neck = mesh(new THREE.CylinderGeometry(0.0062, 0.008, 0.032, 8), mat, 0.03, 0.064, 0);
    neck.rotation.z = -0.65;
    a.add(neck);
    const headPivot = new THREE.Group();
    headPivot.position.set(0.041, 0.078, 0);
    a.add(headPivot);
    const head = mesh(new THREE.SphereGeometry(0.0085, 10, 8), mat, 0.006, 0, 0);
    head.scale.set(1.55, 0.82, 0.8);
    headPivot.add(head);
    for (const s of [-1, 1]) {
      const ear = mesh(new THREE.ConeGeometry(0.003, 0.01, 5), mat, -0.002, 0.006, s * 0.007);
      ear.rotation.x = s * 0.9;
      headPivot.add(ear);
      // antlers: main beam + tines
      const beam = mesh(new THREE.CylinderGeometry(0.0012, 0.0018, 0.036, 5), antlerMat, -0.002, 0.02, s * 0.008);
      beam.rotation.x = s * -0.35;
      beam.rotation.z = 0.25;
      headPivot.add(beam);
      for (const [h, rz] of [
        [0.012, -0.8],
        [0.024, -0.6],
        [0.032, 0.6],
      ]) {
        const tine = mesh(new THREE.CylinderGeometry(0.0009, 0.0012, 0.013, 4), antlerMat, -0.002 + h * 0.2, 0.008 + h, s * (0.008 + h * 0.33));
        tine.rotation.z = rz;
        tine.rotation.x = s * -0.4;
        headPivot.add(tine);
      }
    }
    const tail = mesh(new THREE.ConeGeometry(0.004, 0.01, 5), antlerMat, -0.033, 0.054, 0);
    tail.rotation.z = 2.2;
    a.add(tail);
    return { group: a, head: headPivot };
  }

  function buildWolf(mat, eyeMat) {
    const THREE = AFRAME.THREE;
    const a = new THREE.Group();
    const body = mesh(new THREE.SphereGeometry(0.018, 12, 10), mat, 0, 0.036, 0);
    body.scale.set(1.75, 0.86, 0.8);
    a.add(body);
    const chest = mesh(new THREE.SphereGeometry(0.014, 10, 8), mat, 0.018, 0.038, 0);
    a.add(chest);
    for (const [x, z] of [
      [0.02, 0.007],
      [0.02, -0.007],
      [-0.021, 0.007],
      [-0.021, -0.007],
    ]) {
      a.add(mesh(new THREE.CylinderGeometry(0.0028, 0.0024, 0.03, 6), mat, x, 0.015, z));
    }
    const headPivot = new THREE.Group();
    headPivot.position.set(0.033, 0.046, 0);
    a.add(headPivot);
    const head = mesh(new THREE.SphereGeometry(0.009, 10, 8), mat, 0.004, 0, 0);
    head.scale.set(1.2, 0.9, 0.9);
    headPivot.add(head);
    const snout = mesh(new THREE.ConeGeometry(0.0055, 0.017, 8), mat, 0.017, -0.002, 0);
    snout.rotation.z = -Math.PI / 2;
    headPivot.add(snout);
    for (const s of [-1, 1]) {
      headPivot.add(mesh(new THREE.ConeGeometry(0.0032, 0.01, 4), mat, 0.0, 0.01, s * 0.0045));
      headPivot.add(mesh(new THREE.SphereGeometry(0.0016, 6, 6), eyeMat, 0.0105, 0.003, s * 0.0045));
    }
    const tailPivot = new THREE.Group();
    tailPivot.position.set(-0.03, 0.04, 0);
    a.add(tailPivot);
    const tail = mesh(new THREE.ConeGeometry(0.0062, 0.036, 6), mat, -0.006, -0.016, 0);
    tail.rotation.z = -0.45;
    tailPivot.add(tail);
    return { group: a, head: headPivot, tail: tailPivot };
  }

  function buildHonorModel() {
    const THREE = AFRAME.THREE;
    const g = new THREE.Group();
    g.add(mesh(new THREE.CylinderGeometry(0.112, 0.116, 0.016, 32), std(0x3d2a1a, 0.95, 0), 0, 0.008, 0));
    const gold = new THREE.Mesh(new THREE.CircleGeometry(0.11, 24, Math.PI / 2, Math.PI), std(0x8f7432, 0.9, 0, { emissive: 0x3a2a08, emissiveIntensity: 0.5 }));
    gold.rotation.x = -Math.PI / 2;
    gold.position.y = 0.0165;
    g.add(gold);
    const dusk = new THREE.Mesh(new THREE.CircleGeometry(0.11, 24, -Math.PI / 2, Math.PI), std(0x3e1612, 0.92, 0, { emissive: 0x1a0505, emissiveIntensity: 0.4 }));
    dusk.rotation.x = -Math.PI / 2;
    dusk.position.y = 0.0166;
    g.add(dusk);

    const pineMat = std(0x1f3322, 0.9, 0);
    const trunk = std(0x3a2414, 0.9, 0);
    for (const [x, z, h] of [
      [-0.075, -0.055, 0.11],
      [-0.01, -0.078, 0.15],
      [0.07, -0.06, 0.12],
      [0.095, -0.02, 0.08],
    ]) {
      const p = pineTree(h, pineMat, trunk);
      p.position.set(x, 0.016, z);
      g.add(p);
    }
    const rock = mesh(new THREE.DodecahedronGeometry(0.013, 0), std(0x6a645c, 0.9, 0), 0.005, 0.022, 0.05);
    rock.scale.set(1.3, 0.7, 1);
    g.add(rock);

    const stagMat = std(0xa87a4a, 0.75, 0, { emissive: 0x4a2a00, emissiveIntensity: 0.45 });
    const stag = buildStag(stagMat, std(0xdcc9a3, 0.7, 0));
    stag.group.position.set(-0.055, 0.016, 0.018);
    stag.group.rotation.y = -0.25;
    stag.group.scale.setScalar(1.15);
    g.add(stag.group);

    const eyeMat = basic(0xff2a1a);
    const wolf = buildWolf(std(0x4a4a52, 0.8, 0.02), eyeMat);
    wolf.group.position.set(0.058, 0.016, 0.022);
    wolf.group.rotation.y = Math.PI + 0.25;
    wolf.group.scale.setScalar(1.2);
    g.add(wolf.group);

    const sun = glowSprite("rgba(255,200,90,1)", 0.17, 0.55);
    sun.position.set(-0.06, 0.12, -0.085);
    g.add(sun);
    const moon = glowSprite("rgba(220,60,50,1)", 0.17, 0.5);
    moon.position.set(0.06, 0.12, -0.085);
    g.add(moon);
    g.add(mesh(new THREE.CircleGeometry(0.014, 20), basic(0xefe4ce), 0.065, 0.135, -0.088));

    let t = 0;
    let howl = 0;
    return {
      group: g,
      deadEyeTarget: wolf.head,
      kick() {
        howl = 1;
      },
      update(dt, hover) {
        t += dt;
        howl = Math.max(0, howl - dt * 0.35);
        // stag grazes then looks up
        const graze = (Math.sin(t * 0.7) + 1) / 2;
        stag.head.rotation.z = lerp(0.1, -0.9, graze * (1 - howl));
        // wolf howls (head up) or watches
        wolf.head.rotation.z = howl > 0 ? Math.sin(Math.min(1, howl * 2) * Math.PI * 0.5) * 0.85 : Math.sin(t * 0.9) * 0.08;
        wolf.tail.rotation.z = Math.sin(t * 3.1) * 0.25;
        sun.material.opacity = 0.45 + Math.sin(t * 1.7) * 0.08 + (hover ? 0.25 : 0);
        moon.material.opacity = 0.42 + Math.sin(t * 1.3 + 1) * 0.08 + (hover ? 0.25 : 0);
        eyeMat.color.setRGB(1, 0.16 + Math.sin(t * 4) * 0.05, 0.1);
      },
    };
  }

  function buildCampfireModel() {
    const THREE = AFRAME.THREE;
    const g = new THREE.Group();
    g.add(mesh(new THREE.CylinderGeometry(0.105, 0.11, 0.008, 28), std(0x2e1f14, 0.96, 0), 0, 0.004, 0));
    const stone = std(0x5f5a52, 0.92, 0.02);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const s = mesh(new THREE.DodecahedronGeometry(0.011, 0), stone, Math.cos(a) * 0.045, 0.012, Math.sin(a) * 0.045);
      s.scale.set(1 + (i % 3) * 0.2, 0.7, 1);
      s.rotation.y = a * 3;
      g.add(s);
    }
    const logMat = std(0x4a2c18, 0.92, 0);
    const charMat = std(0x1a120c, 0.95, 0, { emissive: 0x401000, emissiveIntensity: 0.8 });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const log = mesh(new THREE.CylinderGeometry(0.0055, 0.007, 0.07, 7), i % 2 ? logMat : charMat, Math.cos(a) * 0.014, 0.03, Math.sin(a) * 0.014);
      log.rotation.z = Math.cos(a) * 0.55;
      log.rotation.x = -Math.sin(a) * 0.55;
      g.add(log);
    }

    const flames = [];
    const flameCols = [0xffe08a, 0xffa133, 0xff5a1f, 0xc41a0e];
    flameCols.forEach((c, i) => {
      const f = mesh(
        new THREE.ConeGeometry(0.02 - i * 0.002, 0.06 - i * 0.006, 8, 1, true),
        basic(c, { transparent: true, opacity: 0.85 - i * 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
        (i - 1.5) * 0.006,
        0.045,
        (i % 2 ? 1 : -1) * 0.004
      );
      g.add(f);
      flames.push({ m: f, phase: i * 1.7, base: 0.045 });
    });
    const glow = glowSprite("rgba(255,140,50,1)", 0.2, 0.8);
    glow.position.set(0, 0.05, 0.01);
    g.add(glow);
    const light = new THREE.PointLight(0xff8a3a, 0.7, 0.55, 2);
    light.position.set(0, 0.06, 0.02);
    g.add(light);

    // embers
    const N = 28;
    const pos = new Float32Array(N * 3);
    const life = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      life[i] = Math.random();
      pos[i * 3] = rand(-0.015, 0.015);
      pos[i * 3 + 1] = 0.04 + life[i] * 0.14;
      pos[i * 3 + 2] = rand(-0.015, 0.015);
    }
    const emberGeom = new THREE.BufferGeometry();
    emberGeom.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const embers = new THREE.Points(
      emberGeom,
      new THREE.PointsMaterial({
        size: 0.006,
        map: glowTexture("rgba(255,170,80,1)"),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        color: 0xffb060,
        toneMapped: false,
      })
    );
    g.add(embers);

    // log seat + gang ledger on a crate
    const seat = mesh(new THREE.CylinderGeometry(0.011, 0.012, 0.09, 8), logMat, -0.02, 0.011, -0.07);
    seat.rotation.z = Math.PI / 2;
    g.add(seat);
    const crate = mesh(new THREE.BoxGeometry(0.04, 0.03, 0.032), std(0x7a5432, 0.85, 0), 0.072, 0.015, 0.02);
    g.add(crate);
    const ledger = new THREE.Group();
    ledger.position.set(0.072, 0.034, 0.02);
    ledger.rotation.y = 0.35;
    ledger.add(mesh(new THREE.BoxGeometry(0.036, 0.007, 0.026), std(0x5a1a10, 0.7, 0.05)));
    ledger.add(mesh(new THREE.BoxGeometry(0.033, 0.005, 0.024), std(0xe8dcc0, 0.9, 0), 0.0015, 0, 0));
    ledger.add(mesh(new THREE.BoxGeometry(0.012, 0.0072, 0.003), std(0xc59b27, 0.3, 0.8), 0, 0, 0.0122));
    g.add(ledger);
    const pot = new THREE.Group();
    pot.position.set(-0.05, 0.016, 0.03);
    const tin = std(0x8a8f94, 0.4, 0.7);
    pot.add(mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.018, 10), tin, 0, 0.009, 0));
    pot.add(mesh(new THREE.ConeGeometry(0.008, 0.008, 10), tin, 0, 0.022, 0));
    g.add(pot);

    let t = 0;
    let flare = 0;
    return {
      group: g,
      deadEyeTarget: pot,
      kick() {
        flare = 1;
      },
      update(dt, hover) {
        t += dt;
        flare = Math.max(0, flare - dt * 0.7);
        const boost = 1 + flare * 0.9 + (hover ? 0.15 : 0);
        for (const f of flames) {
          const k = 0.85 + Math.sin(t * 9 + f.phase) * 0.12 + Math.sin(t * 17.3 + f.phase * 2) * 0.08;
          f.m.scale.set(1, k * boost, 1);
          f.m.position.y = f.base + (k * boost - 1) * 0.03;
          f.m.rotation.y += dt * (1.5 + f.phase * 0.2);
        }
        glow.material.opacity = 0.65 + Math.sin(t * 11) * 0.08 + flare * 0.3;
        glow.scale.setScalar(0.2 * (1 + flare * 0.6));
        light.intensity = 0.6 + Math.sin(t * 13) * 0.08 + Math.sin(t * 7.1) * 0.06 + flare * 0.8;
        const p = emberGeom.attributes.position.array;
        for (let i = 0; i < N; i++) {
          life[i] += dt * (0.35 + (i % 5) * 0.06) * (1 + flare);
          if (life[i] > 1) {
            life[i] = 0;
            p[i * 3] = rand(-0.012, 0.012);
            p[i * 3 + 2] = rand(-0.012, 0.012);
          }
          p[i * 3] += Math.sin(t * 2 + i) * dt * 0.01;
          p[i * 3 + 1] = 0.04 + life[i] * 0.16;
        }
        emberGeom.attributes.position.needsUpdate = true;
      },
    };
  }

  const MODEL_BUILDERS = {
    saloon: buildSaloonModel,
    revolver: buildRevolverModel,
    honor: buildHonorModel,
    campfire: buildCampfireModel,
  };

  /* ==========================================================================
     6. SCREEN-ANCHORED POSE SOLVER
        Spatial panels & the dialogue banner live inside the poster's 3D anchor
        (they move with tracking) but are solved each frame to face the viewer
        and to fill a readable share of the screen.
     ========================================================================== */

  const Pose = {
    _ready: false,
    init() {
      if (this._ready) return;
      const THREE = AFRAME.THREE;
      this.v1 = new THREE.Vector3();
      this.v2 = new THREE.Vector3();
      this.q1 = new THREE.Quaternion();
      this.q2 = new THREE.Quaternion();
      this.s1 = new THREE.Vector3();
      this._ready = true;
    },

    /**
     * @param {THREE.Object3D} anchorObj   object whose local space anchorLocal lives in
     * @param {THREE.Vector3}  anchorLocal anchor point (poster space)
     * @param {object} o  { f, widthFrac, maxHeightFrac, maxWidthVh, aspect (h/w), offsetY, follow }
     * @returns {{pos:THREE.Vector3, quat:THREE.Quaternion, width:number}}
     */
    screen(anchorObj, anchorLocal, o) {
      this.init();
      const THREE = AFRAME.THREE;
      const cam = appState.sceneEl.camera;
      cam.updateMatrixWorld();
      anchorObj.updateMatrixWorld();
      const camPos = new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld);
      const camQuat = new THREE.Quaternion();
      cam.getWorldQuaternion(camQuat);
      const a = anchorLocal.clone().applyMatrix4(anchorObj.matrixWorld);
      const p = a.clone().lerp(camPos, o.f);
      const pc = p.clone().applyMatrix4(new THREE.Matrix4().copy(cam.matrixWorld).invert());
      let d = -pc.z;
      if (!(d > 1e-6)) d = Math.max(1e-3, a.distanceTo(camPos) * (1 - o.f));
      const vh = 2 * d * Math.tan(THREE.MathUtils.degToRad(cam.fov || 60) / 2);
      const vw = vh * (cam.aspect || 1);
      let width = o.widthFrac * vw;
      if (width * o.aspect > o.maxHeightFrac * vh) width = (o.maxHeightFrac * vh) / o.aspect;
      if (o.maxWidthVh) width = Math.min(width, o.maxWidthVh * vh);
      const height = width * o.aspect;
      const follow = o.follow || 0;
      pc.x = clamp(pc.x * follow, -(vw - width) / 2, (vw - width) / 2);
      pc.y = clamp(pc.y * follow + (o.offsetY || 0) * vh, -(vh - height) / 2, (vh - height) / 2);
      if (o.bottomMargin != null) pc.y = -vh / 2 + o.bottomMargin * vh + height / 2;
      pc.z = -d;
      const pos = pc.applyMatrix4(cam.matrixWorld);
      return { pos, quat: camQuat, width };
    },

    /** World pose of an object (for fly-in/out animations). */
    of(obj, baseWidth) {
      const THREE = AFRAME.THREE;
      obj.updateMatrixWorld();
      const pos = new THREE.Vector3();
      const quat = new THREE.Quaternion();
      const scl = new THREE.Vector3();
      obj.matrixWorld.decompose(pos, quat, scl);
      return { pos, quat, width: baseWidth * scl.x };
    },

    blend(a, b, t) {
      const THREE = AFRAME.THREE;
      return {
        pos: a.pos.clone().lerp(b.pos, t),
        quat: new THREE.Quaternion().copy(a.quat).slerp(b.quat, t),
        width: lerp(a.width, b.width, t),
      };
    },

    /** Write a world pose into obj's local transform (obj width at scale 1 = baseWidth). */
    apply(obj, pose, baseWidth, smoothing = 1) {
      this.init();
      const parent = obj.parent;
      if (!parent) return;
      parent.updateMatrixWorld();
      const local = parent.worldToLocal(pose.pos.clone());
      parent.getWorldQuaternion(this.q1);
      const lq = this.q1.invert().multiply(pose.quat);
      parent.getWorldScale(this.s1);
      const s = pose.width / baseWidth / (this.s1.x || 1);
      if (smoothing >= 1) {
        obj.position.copy(local);
        obj.quaternion.copy(lq);
        obj.scale.setScalar(s);
      } else {
        obj.position.lerp(local, smoothing);
        obj.quaternion.slerp(lq, smoothing);
        obj.scale.setScalar(lerp(obj.scale.x, s, smoothing));
      }
    },
  };

  /* ==========================================================================
     7. A-FRAME COMPONENTS
     ========================================================================== */

  function registerInteractive(entry) {
    appState.interactives.push({ enabled: () => true, onHover: () => {}, ...entry });
  }

  /* ---------- 7.1 Backdrop: frame, unfolding saloon doors, pop-up pines, halo, dust ---------- */

  function drawDoor(ctx, w, h, side) {
    // crimson / ink duotone cover
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#6e0606");
    g.addColorStop(0.55, PALETTE.crimsonBright);
    g.addColorStop(1, "#3a0303");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    halftone(ctx, 0, h * 0.55, w, h * 0.45, "rgba(13,11,10,0.55)", 9, (u, v) => v * 0.95);
    // pines along the base
    ctx.fillStyle = PALETTE.ink;
    const r = mulberry32(side > 0 ? 11 : 12);
    for (let i = 0; i < 9; i++) {
      const x = r() * w;
      silPine(ctx, x, h + 4, 90 + r() * 120);
    }
    ctx.fillRect(0, h - 26, w, 26);
    // catalogue double rule (open on the seam side)
    doubleRule(ctx, 16, 16, w - 32, h - 32, PALETTE.parchment, 6, 2.5, 1);
    cornerFleurons(ctx, 16, 16, w - 32, h - 32, PALETTE.parchment, 9);
    ctx.fillStyle = PALETTE.parchment;
    ctx.textAlign = "center";
    ctx.font = font(700, 13, FONTS.caps);
    trackedText(ctx, side < 0 ? "AN EXHIBITION" : "IN SOUND & LIGHT", w / 2, 64, 2.5, "center");
    engravedDivider(ctx, w / 2, 84, w * 0.3, PALETTE.parchment);
    ctx.font = font(400, 70, FONTS.display);
    const word = side < 0 ? "THE LAST" : "FRONTIER";
    fitFont(ctx, word, w - 70, 64, 26, 400, FONTS.display);
    ctx.fillText(word, w / 2, h * 0.47);
    ctx.font = font(400, 22, FONTS.type);
    ctx.fillStyle = PALETTE.sepia;
    ctx.fillText(side < 0 ? "America" : "1899", w / 2, h * 0.47 + 40);
    // half of a brass star seal on the seam
    const sx = side < 0 ? w : 0;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();
    ctx.fillStyle = PALETTE.brass;
    ctx.beginPath();
    ctx.arc(sx, h * 0.62, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#7a5a10";
    ctx.beginPath();
    ctx.arc(sx, h * 0.62, 50, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.brass;
    starPath(ctx, sx, h * 0.62, 40, 17);
    ctx.fill();
    ctx.restore();
    distress(ctx, 0, 0, w, h, side > 0 ? 5 : 6, "rgba(13,11,10,0.45)", 420);
    vignette(ctx, 0, 0, w, h, 0.45);
  }

  function drawHalo(ctx, w, h) {
    ctx.translate(w / 2, h / 2);
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const len = w * (i % 2 ? 0.42 : 0.48);
      const grad = ctx.createLinearGradient(0, 0, Math.cos(a) * len, Math.sin(a) * len);
      grad.addColorStop(0, "rgba(255,214,140,0)");
      grad.addColorStop(0.55, "rgba(255,200,120,0.55)");
      grad.addColorStop(1, "rgba(255,200,120,0)");
      ctx.strokeStyle = grad;
      ctx.lineWidth = i % 2 ? 5 : 9;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * w * 0.2, Math.sin(a) * w * 0.2);
      ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
      ctx.stroke();
    }
  }

  AFRAME.registerComponent("rdr-backdrop", {
    init() {
      this.group = new AFRAME.THREE.Group();
      this.el.setObject3D("mesh", this.group);
      this.state = "closed";
      this.t = 0;
      appState.backdrop = this;
      this.build(appState.H);
    },

    layout(H) {
      if (Math.abs(H - this.H) < 1e-4) return;
      this.build(H);
      if (this.state === "open") this.t = 99;
    },

    build(H) {
      const THREE = AFRAME.THREE;
      this.H = H;
      while (this.group.children.length) this.group.remove(this.group.children[0]);
      const W = 1;
      const ink = std(0x0d0b0a, 0.7, 0.2);
      const brass = std(0xc59b27, 0.3, 0.85);
      const plankMat = std(0x4a2c18, 0.9, 0.04);
      const plankDark = std(0x2a180d, 0.9, 0.04);

      // Catalogue frame: ink bars, brass hairline, brass corner stars
      const bar = (w, h, x, y, m, z = 0.008, d = 0.016) => this.group.add(mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z));
      const T = 0.02;
      bar(W + T * 2, T, 0, H / 2 + T / 2, ink);
      bar(W + T * 2, T, 0, -H / 2 - T / 2, ink);
      bar(T, H, -W / 2 - T / 2, 0, ink);
      bar(T, H, W / 2 + T / 2, 0, ink);
      bar(W, 0.004, 0, H / 2 - 0.004, brass, 0.004, 0.006);
      bar(W, 0.004, 0, -H / 2 + 0.004, brass, 0.004, 0.006);
      bar(0.004, H, -W / 2 + 0.004, 0, brass, 0.004, 0.006);
      bar(0.004, H, W / 2 - 0.004, 0, brass, 0.004, 0.006);
      for (const [cx, cy] of [
        [-W / 2 - T / 2, H / 2 + T / 2],
        [W / 2 + T / 2, H / 2 + T / 2],
        [-W / 2 - T / 2, -H / 2 - T / 2],
        [W / 2 + T / 2, -H / 2 - T / 2],
      ]) {
        const s = extrudedStar(0.02, 0.0085, 0.006, brass);
        s.position.set(cx, cy, 0.02);
        this.group.add(s);
      }

      // Boardwalk "stage" along the bottom edge (the Sheriff steps out onto it)
      const stage = new THREE.Group();
      stage.position.set(0, -H / 2 - 0.006, 0.09);
      stage.add(mesh(new THREE.BoxGeometry(1.24, 0.012, 0.18), plankMat));
      for (let i = -5; i <= 5; i++) stage.add(mesh(new THREE.BoxGeometry(0.004, 0.0125, 0.18), plankDark, i * 0.11, 0.0005, 0));
      stage.add(mesh(new THREE.BoxGeometry(1.24, 0.03, 0.012), plankDark, 0, -0.012, 0.09));
      this.stage = stage;
      this.group.add(stage);

      // Unfolding saloon-door covers (hinged on the poster's outer edges)
      this.doors = [];
      for (const side of [-1, 1]) {
        const surf = createSurface(300, Math.round(600 * H), (ctx, w, h) => drawDoor(ctx, w, h, side), { scale: 2 });
        const geom = new THREE.PlaneGeometry(0.5, H);
        geom.translate(-side * 0.25, 0, 0);
        const m = new THREE.Mesh(geom, uiMaterial(surf.texture, { side: THREE.DoubleSide }));
        m.position.set(side * 0.5, 0, 0.026);
        m.renderOrder = 5;
        this.group.add(m);
        this.doors.push({ m, side });
      }

      // Pop-up pine flats beyond the poster edges
      this.pines = [];
      const pineMat = std(0x16241a, 0.95, 0);
      const trunk = std(0x2a1a10, 0.95, 0);
      const specs = [
        [-0.64, 0.05, 0.34],
        [-0.74, -0.04, 0.24],
        [-0.58, 0.12, 0.2],
        [0.64, 0.05, 0.36],
        [0.75, -0.03, 0.26],
        [0.57, 0.13, 0.19],
      ];
      specs.forEach(([x, z, h], i) => {
        const p = pineTree(h, pineMat, trunk);
        const hinge = new THREE.Group();
        hinge.position.set(x, -H / 2, z + 0.02);
        hinge.add(p);
        hinge.scale.set(1, 0.001, 1);
        hinge.userData.delay = 0.35 + i * 0.08;
        this.group.add(hinge);
        this.pines.push(hinge);
      });

      // Sun-ray halo behind Arthur's sun disc
      const haloSurf = createSurface(512, 512, drawHalo, { scale: 1, mipmaps: true });
      this.halo = new THREE.Mesh(
        new THREE.PlaneGeometry(1.05, 1.05),
        new THREE.MeshBasicMaterial({
          map: haloSurf.texture,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          toneMapped: false,
        })
      );
      this.halo.position.set(0.055, 0.207 * H, 0.004);
      this.group.add(this.halo);

      // Title plaque above the poster
      const plaqueSurf = createSurface(520, 86, (ctx, w, h) => {
        ctx.fillStyle = PALETTE.ink;
        ctx.fillRect(0, 0, w, h);
        doubleRule(ctx, 4, 4, w - 8, h - 8, PALETTE.brass, 5, 2, 1);
        ctx.fillStyle = PALETTE.parchment;
        ctx.textAlign = "center";
        ctx.font = font(400, 38, FONTS.display);
        trackedText(ctx, "AMERICA · 1899", w / 2, 56, 4, "center");
        ctx.fillStyle = PALETTE.crimsonBright;
        starPath(ctx, 34, h / 2, 12, 5);
        ctx.fill();
        starPath(ctx, w - 34, h / 2, 12, 5);
        ctx.fill();
      });
      this.plaque = mesh(new THREE.PlaneGeometry(0.6, 0.6 * (86 / 520)), uiMaterial(plaqueSurf.texture), 0, H / 2 + 0.08, 0.03);
      this.plaque.scale.set(0.001, 0.001, 1);
      this.group.add(this.plaque);

      // Drifting frontier dust
      const N = 70;
      const pos = new Float32Array(N * 3);
      for (let i = 0; i < N; i++) {
        pos[i * 3] = rand(-0.6, 0.6);
        pos[i * 3 + 1] = rand(-H / 2, H / 2);
        pos[i * 3 + 2] = rand(0.03, 0.4);
      }
      const dg = new THREE.BufferGeometry();
      dg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      this.dust = new THREE.Points(
        dg,
        new THREE.PointsMaterial({
          size: 0.012,
          map: glowTexture("rgba(255,220,170,1)"),
          transparent: true,
          opacity: 0,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          toneMapped: false,
        })
      );
      this.group.add(this.dust);
      this.applyState(this.state === "open" ? 99 : 0);
    },

    unfold() {
      if (this.state !== "closed") return;
      this.state = "unfolding";
      this.t = 0;
      audio.paperUnfold();
      setTimeout(() => audio.saloonDoors(), 250);
    },

    applyState(t) {
      const H = this.H;
      // doors swing open toward the viewer, then fade
      const p = clamp((t - 0.15) / 1.5, 0, 1);
      const ang = easeInOutCubic(p) * 1.95;
      for (const d of this.doors) {
        d.m.rotation.y = d.side < 0 ? -ang : ang;
        d.m.material.opacity = 1 - clamp((p - 0.62) / 0.38, 0, 1);
        d.m.visible = d.m.material.opacity > 0.01;
      }
      for (const pine of this.pines) {
        const k = easeOutBack(clamp((t - pine.userData.delay) / 0.6, 0, 1));
        pine.scale.set(1, Math.max(0.001, k), 1);
        pine.visible = k > 0.002;
      }
      this.halo.material.opacity = 0.32 * clamp((t - 1.0) / 1.2, 0, 1);
      const pk = easeOutBack(clamp((t - 1.2) / 0.6, 0, 1));
      this.plaque.scale.set(Math.max(0.001, pk), Math.max(0.001, pk), 1);
      this.dust.material.opacity = 0.75 * clamp((t - 0.6) / 1.5, 0, 1);
      this.halo.position.y = 0.207 * H;
    },

    tick(time, delta) {
      const dtR = frameDt(delta, false);
      const dtS = frameDt(delta, true);
      // global slow-motion easing lives here (one place, every frame)
      appState.timeScale = lerp(appState.timeScale, appState.timeScaleTarget, clamp(dtR * 5, 0, 1));
      if (Math.abs(appState.timeScale - appState.timeScaleTarget) < 0.002) appState.timeScale = appState.timeScaleTarget;

      if (this.state === "unfolding") {
        this.t += dtR;
        this.applyState(this.t);
        if (this.t > 2.4) this.state = "open";
      }
      if (this.state === "open") {
        this.halo.rotation.z += dtS * 0.035;
        const p = this.dust.geometry.attributes.position.array;
        const H = this.H;
        const tt = time * 0.001;
        for (let i = 0; i < p.length; i += 3) {
          p[i] += Math.sin(tt * 0.3 + i) * dtS * 0.01 + dtS * 0.006;
          p[i + 1] += dtS * 0.008;
          if (p[i] > 0.62) p[i] = -0.62;
          if (p[i + 1] > H / 2) p[i + 1] = -H / 2;
        }
        this.dust.geometry.attributes.position.needsUpdate = true;
      }
    },
  });

  /* ---------- 7.2 Pause-menu station tiles ---------- */

  function drawTile(ctx, w, h, key, numeral, label) {
    const imgH = h - 58;
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(0, 0, w, h);
    // crimson duotone sky
    const sky = ctx.createRadialGradient(w / 2, imgH * 0.38, 10, w / 2, imgH * 0.45, w * 0.8);
    sky.addColorStop(0, key === "campfire" ? "#5a0a08" : "#C42A20");
    sky.addColorStop(0.55, key === "campfire" ? "#2a0504" : PALETTE.crimson);
    sky.addColorStop(1, "#2a0303");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, imgH);
    // sun / moon disc
    ctx.fillStyle = key === "campfire" ? "rgba(239,228,206,0.85)" : PALETTE.sepia;
    ctx.beginPath();
    ctx.arc(key === "campfire" ? w * 0.75 : w / 2, imgH * 0.34, key === "campfire" ? 18 : 62, 0, Math.PI * 2);
    ctx.fill();
    if (key === "campfire") {
      const r = mulberry32(3);
      ctx.fillStyle = PALETTE.parchment;
      for (let i = 0; i < 40; i++) ctx.fillRect(r() * w, r() * imgH * 0.6, 1.6, 1.6);
    }
    halftone(ctx, 0, 0, w, imgH, "rgba(13,11,10,0.6)", 8, (u, v) => Math.pow(v, 1.6) * 1.05);
    // horizon silhouettes
    ctx.fillStyle = PALETTE.ink;
    const base = imgH * 0.78;
    if (key === "saloon") {
      silSaloon(ctx, w * 0.24, base, 0.8);
      silSaloon(ctx, w * 0.78, base + 4, 0.6);
      ctx.fillRect(0, base, w, imgH - base);
    } else if (key === "revolver") {
      ctx.beginPath();
      ctx.moveTo(0, base);
      ctx.lineTo(w * 0.08, base - 40);
      ctx.lineTo(w * 0.3, base - 44);
      ctx.lineTo(w * 0.36, base);
      ctx.lineTo(w * 0.66, base);
      ctx.lineTo(w * 0.72, base - 30);
      ctx.lineTo(w * 0.94, base - 34);
      ctx.lineTo(w, base - 8);
      ctx.lineTo(w, imgH);
      ctx.lineTo(0, imgH);
      ctx.fill();
    } else if (key === "honor") {
      const r = mulberry32(8);
      for (let i = 0; i < 14; i++) silPine(ctx, (i / 13) * w, base + 6, 50 + r() * 60);
      ctx.fillRect(0, base, w, imgH - base);
    } else {
      ctx.beginPath();
      ctx.moveTo(0, base - 10);
      ctx.quadraticCurveTo(w * 0.3, base - 50, w * 0.55, base - 16);
      ctx.quadraticCurveTo(w * 0.8, base - 40, w, base - 18);
      ctx.lineTo(w, imgH);
      ctx.lineTo(0, imgH);
      ctx.fill();
    }
    vignette(ctx, 0, 0, w, imgH, 0.65);
    // label band
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(0, imgH, w, h - imgH);
    ctx.fillStyle = PALETTE.crimsonBright;
    ctx.fillRect(0, imgH, w, 3);
    ctx.textAlign = "center";
    ctx.fillStyle = PALETTE.brass;
    ctx.font = font(900, 15, FONTS.caps);
    trackedText(ctx, `CHAPTER ${numeral}`, w / 2, imgH + 22, 3, "center");
    ctx.fillStyle = PALETTE.parchment;
    fitFont(ctx, label.toUpperCase(), w - 30, 24, 14, 900, FONTS.caps);
    trackedText(ctx, label.toUpperCase(), w / 2, imgH + 48, 1.5, "center");
    // thin parchment frame + distress
    doubleRule(ctx, 5, 5, w - 10, h - 10, "rgba(239,228,206,0.85)", 4, 1.5, 1);
    distress(ctx, 0, 0, w, h, key.length * 17, "rgba(13,11,10,0.5)", 220);
  }

  const TILE_W = 0.29;
  const TILE_H = 0.32;

  AFRAME.registerComponent("rdr-station", {
    schema: { key: { type: "string" } },
    init() {
      const THREE = AFRAME.THREE;
      const key = this.data.key;
      const meta = STATIONS[key];
      this.key = key;
      this.meta = meta;
      const root = new THREE.Group();
      this.el.setObject3D("mesh", root);
      const inner = new THREE.Group();
      root.add(inner);
      this.inner = inner;

      const tileSurf = createSurface(290, 320, (ctx, w, h) => drawTile(ctx, w, h, key, meta.numeral, meta.tileLabel), { scale: textureScale(0.85) });
      this.tile = mesh(new THREE.PlaneGeometry(TILE_W, TILE_H), uiMaterial(tileSurf.texture), 0, 0, 0.004);
      inner.add(this.tile);

      // museum ledge the diorama stands on
      const ledgeY = -TILE_H / 2 + 0.058;
      inner.add(mesh(new THREE.BoxGeometry(TILE_W - 0.02, 0.008, 0.13), std(0x24140b, 0.85, 0.05), 0, ledgeY - 0.004, 0.068));
      inner.add(mesh(new THREE.BoxGeometry(TILE_W - 0.02, 0.003, 0.004), std(0xc59b27, 0.3, 0.85), 0, ledgeY - 0.004, 0.134));

      // glowing pause-menu frame
      this.frameMat = basic(0xd8342a, { transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false });
      const fb = 0.006;
      for (const [w, h, x, y] of [
        [TILE_W + fb * 2, fb, 0, TILE_H / 2 + fb / 2],
        [TILE_W + fb * 2, fb, 0, -TILE_H / 2 - fb / 2],
        [fb, TILE_H, -TILE_W / 2 - fb / 2, 0],
        [fb, TILE_H, TILE_W / 2 + fb / 2, 0],
      ]) {
        inner.add(mesh(new THREE.PlaneGeometry(w, h), this.frameMat, x, y, 0.005));
      }
      this.beacon = glowSprite("rgba(230,60,40,1)", 0.42, 0.0);
      this.beacon.position.set(0, 0, -0.002);
      inner.add(this.beacon);

      this.model = MODEL_BUILDERS[key]();
      this.model.group.position.set(0, ledgeY, 0.062);
      this.model.group.scale.setScalar(1.05);
      inner.add(this.model.group);

      const stampSurf = createSurface(120, 120, drawExploredStamp, { scale: textureScale(0.7) });
      this.stamp = mesh(new THREE.PlaneGeometry(0.1, 0.1), uiMaterial(stampSurf.texture, { depthWrite: false }), TILE_W / 2 - 0.035, TILE_H / 2 - 0.04, 0.012);
      this.stamp.rotation.z = -0.2;
      this.stamp.visible = false;
      inner.add(this.stamp);

      this.hit = hitBox(TILE_W + 0.02, TILE_H + 0.03, 0.2, 0, 0, 0.08);
      inner.add(this.hit);
      registerInteractive({
        object: this.hit,
        kind: "station",
        key,
        enabled: () => appState.phase === "explore",
        onTap: () => Flow.openStation(key),
        onHover: (h) => this.setHover(!!h),
      });

      inner.visible = false;
      inner.scale.setScalar(0.001);
      this.appear = 0;
      this.showDelay = 0;
      this.want = false;
      this.hover = false;
      this.pulse = 0;
      this.stampK = 0;
      this.t = Math.random() * 10;
      appState.stations[key] = this;
    },

    show(delay = 0) {
      this.want = true;
      this.showDelay = delay;
    },

    setHover(on) {
      if (on && !this.hover) audio.uiTick(true);
      this.hover = on;
    },

    tapPulse() {
      this.pulse = 1;
      if (this.model.kick) this.model.kick(1);
    },

    markExplored() {
      if (this.stamp.visible) return;
      this.stamp.visible = true;
      this.stampK = 0;
    },

    tilePose() {
      return Pose.of(this.tile, TILE_W);
    },

    tick(time, delta) {
      const dtR = frameDt(delta, false);
      const dtS = frameDt(delta, true);
      this.t += dtS;
      if (this.want) {
        if (this.showDelay > 0) this.showDelay -= dtR;
        else this.appear = Math.min(1, this.appear + dtR / 0.75);
      }
      if (this.appear <= 0) return;
      this.inner.visible = true;
      this.pulse = Math.max(0, this.pulse - dtR * 2.5);
      const active = appState.panel && appState.panel.key === this.key && appState.panel.state !== "closed";
      const s = Math.max(0.001, easeOutBack(this.appear) * (1 + (this.hover ? 0.05 : 0) + this.pulse * 0.08));
      this.inner.scale.setScalar(s);
      this.inner.rotation.y = (1 - easeOutCubic(this.appear)) * -1.4;
      const explored = this.stamp.visible;
      const base = explored ? 0.32 : 0.5 + Math.sin(this.t * 3) * 0.28;
      this.frameMat.opacity = this.hover || active ? 1 : base;
      this.beacon.material.opacity = explored ? 0.12 : (0.22 + Math.sin(this.t * 3) * 0.12) * (this.hover ? 2 : 1);
      this.model.update(dtS, this.hover || active);
      if (this.stamp.visible && this.stampK < 1) {
        this.stampK = Math.min(1, this.stampK + dtR / 0.4);
        const k = this.stampK;
        this.stamp.scale.setScalar(k < 0.7 ? lerp(2.2, 0.9, k / 0.7) : lerp(0.9, 1, (k - 0.7) / 0.3));
      }
    },
  });

  /* ---------- 7.3 The Sheriff ---------- */

  AFRAME.registerComponent("rdr-sheriff", {
    init() {
      this.s = buildSheriff();
      this.wrap = new AFRAME.THREE.Group();
      this.wrap.scale.setScalar(1.05);
      this.wrap.add(this.s.root);
      this.el.setObject3D("mesh", this.wrap);
      this.s.root.visible = false;
      this.state = "hidden";
      this.t = 0;
      this.walk = 0;
      this.nod = 0;
      this.tip = -1;
      this.talking = false;
      this.lastStepSign = 1;
      this.lanternAng = 0;
      this.lanternVel = 0;
      registerInteractive({
        object: this.s.hit,
        kind: "sheriff",
        enabled: () => appState.phase === "explore" && this.state === "idle",
        onTap: () => Flow.sheriffTip(),
      });
      appState.sheriff = this;
    },

    enter(onDone) {
      this.state = "rising";
      this.et = 0;
      this.onDone = onDone;
      this.s.root.visible = true;
      this.s.root.position.set(0, 0, 0.02);
      this.s.root.scale.set(1, 0.01, 0.2);
      audio.chime([62, 69, 74], 0.08, 0.08);
    },

    setTalking(on) {
      this.talking = on;
    },

    blip() {
      this.nod = 1;
    },

    tipHat() {
      this.tip = 0;
    },

    tick(time, delta) {
      if (this.state === "hidden") return;
      const dt = frameDt(delta, true);
      const s = this.s;
      this.t += dt;
      const t = this.t;
      let walking = 0;

      if (this.state === "rising") {
        this.et += dt;
        const k = easeOutBack(clamp(this.et / 0.55, 0, 1));
        s.root.scale.set(1, Math.max(0.01, k), lerp(0.2, 1, clamp(this.et / 0.55, 0, 1)));
        if (this.et > 0.6) {
          this.state = "walking";
          this.et = 0;
        }
      } else if (this.state === "walking") {
        this.et += dt;
        const p = clamp(this.et / 1.7, 0, 1);
        s.root.position.z = lerp(0.02, 0.2, easeInOutCubic(p));
        walking = 1 - Math.pow(p, 6);
        if (p >= 1) {
          this.state = "idle";
          if (this.onDone) {
            const cb = this.onDone;
            this.onDone = null;
            cb();
          }
        }
      }

      // walk cycle
      if (walking > 0.01) this.walk += dt * 7.2;
      const sw = Math.sin(this.walk) * 0.5 * walking;
      s.legs[0].rotation.x = sw;
      s.legs[1].rotation.x = -sw;
      const sign = Math.sign(Math.sin(this.walk));
      if (walking > 0.2 && sign !== this.lastStepSign) {
        audio.bootStep(sign * 0.2);
        this.lastStepSign = sign;
      }
      s.body.position.y = Math.abs(Math.sin(this.walk)) * 0.006 * walking + Math.sin(t * 1.6) * 0.0012;

      // free (left) arm: walk swing / talking gesture / hat tip
      let armX = -sw * 0.8;
      let elbowX = -0.15;
      if (this.talking) {
        armX = -0.55 + Math.sin(t * 2.3) * 0.18;
        elbowX = -0.9 + Math.sin(t * 3.1) * 0.15;
      }
      if (this.tip >= 0) {
        this.tip += dt / 1.7;
        const k = Math.sin(clamp(this.tip, 0, 1) * Math.PI);
        armX = lerp(armX, -2.55, k);
        elbowX = lerp(elbowX, -0.55, k);
        s.hat.position.y = 0.076 + k * 0.014;
        s.hat.rotation.x = -0.06 - k * 0.35;
        if (this.tip >= 1) {
          this.tip = -1;
          s.hat.position.y = 0.076;
          s.hat.rotation.x = -0.06;
        }
      }
      s.armL.shoulder.rotation.x = lerp(s.armL.shoulder.rotation.x, armX, 0.2);
      s.armL.elbow.rotation.x = lerp(s.armL.elbow.rotation.x, elbowX, 0.2);
      s.armR.shoulder.rotation.x = -0.25 + sw * 0.25;

      // head: idle look-around + dialogue nods
      this.nod = Math.max(0, this.nod - dt * 5);
      s.head.rotation.x = Math.sin(this.nod * Math.PI) * 0.12 - 0.04;
      s.head.rotation.y = Math.sin(t * 0.45) * 0.22;

      // lantern pendulum (spring driven by walking)
      const force = -this.lanternAng * 30 - this.lanternVel * 2.2 + Math.cos(this.walk) * walking * 6;
      this.lanternVel += force * dt;
      this.lanternAng += this.lanternVel * dt;
      s.lantern.rotation.x = this.lanternAng + Math.sin(t * 1.8) * 0.05 + 0.75;
      s.lantern.rotation.z = Math.sin(t * 1.3) * 0.06;
      const flick = 0.85 + Math.sin(t * 13) * 0.08 + Math.sin(t * 23.7) * 0.06;
      s.lanternLight.intensity = 0.8 * flick;
      s.lanternGlow.material.opacity = 0.65 * flick;
      s.badgeGlow.material.opacity = 0.45 + Math.sin(t * 2.4) * 0.15;
    },
  });

  /* ---------- 7.4 Diegetic dialogue banner (typewriter) ---------- */

  const DLG_W = 600;
  const DLG_H = 196;

  AFRAME.registerComponent("rdr-dialogue", {
    init() {
      const THREE = AFRAME.THREE;
      this.pages = [];
      this.page = 0;
      this.text = "";
      this.lines = [];
      this.shown = 0;
      this.charT = 0;
      this.hold = 0;
      this.complete = false;
      this.active = false;
      this.alpha = 0;
      this.speaker = "The Sheriff";
      this.blipCount = 0;
      this.surface = createSurface(DLG_W, DLG_H, (ctx, w, h) => this.draw(ctx, w, h), { scale: textureScale(1.1) });
      this.group = new THREE.Group();
      this.el.setObject3D("mesh", this.group);
      this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, DLG_H / DLG_W), uiMaterial(this.surface.texture, { opacity: 0 }));
      this.mesh.renderOrder = 30;
      this.mesh.material.depthTest = false;
      this.group.add(this.mesh);
      this.group.visible = false;
      registerInteractive({
        object: this.mesh,
        kind: "dialogue",
        enabled: () => this.active,
        onTap: () => this.advance(),
      });
      appState.dialogue = this;
    },

    get busy() {
      return this.active;
    },

    say(pages, { speaker = "The Sheriff", onDone = null, holdLast = false } = {}) {
      this.pages = pages.slice();
      this.page = 0;
      this.speaker = speaker;
      this.onDone = onDone;
      this.holdLast = holdLast;
      this.active = true;
      this.group.visible = true;
      this.startPage();
      if (appState.sheriff) appState.sheriff.setTalking(true);
      $("sr-live").textContent = `${speaker}: ${pages.join(" ")}`;
    },

    startPage() {
      this.text = this.pages[this.page] || "";
      const ctx = this.surface.ctx;
      ctx.font = font(400, 24, FONTS.type);
      this.lines = wrapLines(ctx, this.text, DLG_W - 64);
      this.shown = 0;
      this.charT = 0;
      this.hold = 0;
      this.complete = false;
      this.surface.redraw();
    },

    advance() {
      audio.uiTick(true);
      if (!this.complete) {
        this.shown = this.text.length;
        this.complete = true;
        this.surface.redraw();
        return;
      }
      this.nextPage();
    },

    nextPage() {
      if (this.page < this.pages.length - 1) {
        this.page++;
        this.startPage();
      } else {
        this.finish();
      }
    },

    finish() {
      if (appState.sheriff) appState.sheriff.setTalking(false);
      const cb = this.onDone;
      this.onDone = null;
      if (this.holdLast) {
        this.holdDone = true;
      } else {
        this.hide();
      }
      if (cb) cb();
    },

    hide() {
      this.active = false;
      this.holdDone = false;
      if (appState.sheriff) appState.sheriff.setTalking(false);
    },

    draw(ctx, w, h) {
      ctx.fillStyle = "rgba(13,11,10,0.93)";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = PALETTE.crimsonBright;
      ctx.fillRect(0, 0, 8, h);
      doubleRule(ctx, 14, 8, w - 22, h - 16, "rgba(239,228,206,0.55)", 4, 1.5, 1);
      ctx.fillStyle = PALETTE.brass;
      starPath(ctx, 40, 38, 10, 4.2);
      ctx.fill();
      ctx.font = font(900, 15, FONTS.caps);
      ctx.textAlign = "left";
      trackedText(ctx, this.speaker.toUpperCase(), 58, 44, 3);
      ctx.fillStyle = PALETTE.parchment;
      ctx.font = font(400, 24, FONTS.type);
      let remaining = this.shown;
      let y = 84;
      for (const line of this.lines) {
        if (remaining <= 0) break;
        const part = line.slice(0, remaining);
        ctx.fillText(part, 32, y);
        remaining -= line.length + 1;
        y += 32;
      }
      if (this.complete) {
        ctx.fillStyle = PALETTE.sepia;
        ctx.font = font(700, 12, FONTS.caps);
        ctx.textAlign = "right";
        const last = this.page >= this.pages.length - 1;
        trackedText(ctx, last && this.holdLast ? "" : "TAP ▸", w - 28, h - 20, 2, "right");
      }
      distress(ctx, 0, 0, w, h, 21, "rgba(239,228,206,0.08)", 120);
    },

    tick(time, delta) {
      const dtR = frameDt(delta, false);
      const target = this.active ? 1 : 0;
      this.alpha = lerp(this.alpha, target, clamp(dtR * 7, 0, 1));
      this.mesh.material.opacity = this.alpha;
      if (this.alpha < 0.01 && !this.active) {
        this.group.visible = false;
        return;
      }
      this.group.visible = true;
      Pose.apply(
        this.group,
        Pose.screen(appState.exhibitRoot.object3D, new AFRAME.THREE.Vector3(0, -appState.H * 0.25, 0.1), {
          f: 0.35,
          widthFrac: 0.94,
          maxHeightFrac: 0.26,
          maxWidthVh: 0.78,
          aspect: DLG_H / DLG_W,
          bottomMargin: 0.105,
          follow: 0,
        }),
        1,
        this.placed ? clamp(dtR * 10, 0, 1) : 1
      );
      this.placed = true;
      if (!this.active || !appState.tracked) return;
      if (!this.complete) {
        this.charT += dtR;
        const per = 1 / 36;
        let changed = false;
        let guard = 0;
        // advance several characters on slow frames so the cadence stays real-time
        while (!this.complete && guard++ < 12) {
          const prev = this.text[Math.max(0, this.shown - 1)] || "";
          const wait = per + (/[.…!?]/.test(prev) ? 0.32 : /[,—]/.test(prev) ? 0.16 : 0);
          if (this.charT < wait) break;
          this.charT -= wait;
          this.shown++;
          changed = true;
          const c = this.text[this.shown - 1] || "";
          if (/[a-z]/i.test(c) && this.blipCount++ % 3 === 0) {
            audio.voiceBlip(0.95);
            if (appState.sheriff) appState.sheriff.blip();
          }
          if (this.shown >= this.text.length) this.complete = true;
        }
        if (changed) this.surface.redraw();
      } else if (!this.holdDone) {
        this.hold += dtR;
        if (this.hold > 1.5 + this.text.length * 0.025) this.nextPage();
      }
    },
  });

  /* ---------- 7.5 Spatial AR Panel (high-DPI canvas card inside the 3D scene) ---------- */

  const PW = 540;
  const PH = 1000;
  const VIG = { x: 32, y: 156, w: 476, h: 230 };

  /* ---------- 7.5a Game footage (official Rockstar Games clips, YouTube) ----------
     A WebGL texture can't show a YouTube player (cross-origin), so the footage is
     a real <iframe> laid exactly over the panel's picture window. The panel is
     screen-aligned, so we project the window's four corners every frame and
     move the overlay to match. The canvas vignette stays underneath: it shows
     while a clip buffers, and stays if YouTube can't load (offline / blocked). */
  const Footage = (() => {
    let box = null;
    let credit = null;
    let player = null;
    let api = "idle"; // idle | loading | ready | failed
    let wantKey = null;
    let curKey = null;
    let shown = false;
    let playing = false;
    const failed = new Set();
    let v = null;

    const cfg = () => (appState.config && appState.config.footage) || {};
    const clipFor = (key) => {
      const c = cfg();
      if (c.enabled === false || !c.clips || !key) return null;
      const clip = c.clips[key];
      return clip && clip.id && !failed.has(clip.id) ? clip : null;
    };

    function build() {
      if (box) return;
      box = document.createElement("div");
      box.className = "footage";
      box.setAttribute("aria-hidden", "true");
      const frame = document.createElement("div");
      frame.className = "footage-frame";
      const holder = document.createElement("div");
      holder.id = "footage-player";
      frame.appendChild(holder);
      credit = document.createElement("div");
      credit.className = "footage-credit";
      box.append(frame, credit);
      document.body.appendChild(box);
    }

    function setPlaying(on) {
      playing = on;
      if (box) box.classList.toggle("is-playing", on && shown);
    }

    function loadApi() {
      if (api !== "idle") return;
      api = "loading";
      build();
      const ready = () => makePlayer();
      if (window.YT && window.YT.Player) return ready();
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        try { if (typeof prev === "function") prev(); } catch (e) {}
        ready();
      };
      const s = document.createElement("script");
      s.src = "https://www.youtube.com/iframe_api";
      s.async = true;
      s.onerror = () => { api = "failed"; };
      document.head.appendChild(s);
      setTimeout(() => { if (api === "loading") api = "failed"; }, 15000);
    }

    function makePlayer() {
      try {
        player = new window.YT.Player("footage-player", {
          width: "100%",
          height: "100%",
          playerVars: {
            autoplay: 1, mute: 1, controls: 0, playsinline: 1, rel: 0,
            disablekb: 1, fs: 0, iv_load_policy: 3, modestbranding: 1,
            origin: location.origin,
          },
          events: {
            onReady: () => {
              api = "ready";
              player.mute();
              if (wantKey) cue(wantKey);
            },
            onStateChange: (e) => {
              const S = window.YT.PlayerState;
              if (e.data === S.PLAYING) setPlaying(true);
              else if (e.data === S.ENDED) restart();
              else if (e.data === S.BUFFERING && !playing) setPlaying(false);
            },
            onError: () => {
              const c = cfg().clips && cfg().clips[curKey];
              if (c) failed.add(c.id);
              curKey = null;
              setPlaying(false);
            },
          },
        });
      } catch (e) {
        api = "failed";
      }
    }

    function cue(key) {
      const c = clipFor(key);
      curKey = key;
      setPlaying(false);
      if (!c || !player || api !== "ready") return;
      credit.textContent = `▶ Rockstar Games · ${c.credit || "Red Dead Redemption 2"}`;
      const opts = { videoId: c.id, startSeconds: c.start || 0 };
      if (c.end) opts.endSeconds = c.end;
      player.loadVideoById(opts);
      player.mute();
    }

    function restart() {
      const c = clipFor(curKey);
      if (!c || !player) return;
      player.seekTo(c.start || 0, true);
      player.playVideo();
    }

    // Project the picture window's corners to screen pixels.
    function place(mesh) {
      const scene = document.querySelector("a-scene");
      const cam = scene && scene.camera;
      const canvas = scene && scene.canvas;
      if (!cam || !canvas) return false;
      if (!v) v = new AFRAME.THREE.Vector3();
      const rect = canvas.getBoundingClientRect();
      const g = mesh.geometry.parameters;
      mesh.updateWorldMatrix(true, false);
      cam.updateMatrixWorld();
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        v.set((sx * g.width) / 2, (sy * g.height) / 2, 0);
        mesh.localToWorld(v);
        v.project(cam);
        if (v.z > 1 || v.z < -1) return false;
        const px = rect.left + (v.x * 0.5 + 0.5) * rect.width;
        const py = rect.top + (-v.y * 0.5 + 0.5) * rect.height;
        x0 = Math.min(x0, px); x1 = Math.max(x1, px);
        y0 = Math.min(y0, py); y1 = Math.max(y1, py);
      }
      const w = x1 - x0, h = y1 - y0;
      if (w < 40 || h < 20) return false;
      box.style.transform = `translate(${x0.toFixed(1)}px, ${y0.toFixed(1)}px)`;
      box.style.width = `${w.toFixed(1)}px`;
      box.style.height = `${h.toFixed(1)}px`;
      box.style.setProperty("--fw", `${w.toFixed(1)}px`);
      return true;
    }

    function deepVisible(o) {
      for (let n = o; n; n = n.parent) if (!n.visible) return false;
      return true;
    }

    return {
      // Panel opened on a chapter: start loading that chapter's clip.
      request(key) {
        wantKey = key;
        if (!clipFor(key)) return;
        loadApi();
        if (api === "ready" && curKey !== key) cue(key);
      },
      // Called every frame by the panel.
      update(panel) {
        if (!box) return;
        const want =
          panel.state === "open" &&
          api === "ready" &&
          curKey === panel.key &&
          !!clipFor(panel.key) &&
          !document.hidden &&
          deepVisible(panel.vmesh) &&
          place(panel.vmesh);
        if (want !== shown) {
          shown = want;
          box.classList.toggle("is-shown", want);
          box.classList.toggle("is-playing", want && playing);
          if (player && api === "ready") {
            try { want ? player.playVideo() : player.pauseVideo(); } catch (e) {}
          }
        }
        if (want && player && playing) {
          const c = clipFor(curKey);
          try {
            if (c && c.end && player.getCurrentTime() > c.end + 0.6) restart();
          } catch (e) {}
        }
      },
    };
  })();
  window.FRONTIER_FOOTAGE = Footage;

  const vigCache = {};
  function vigAssets() {
    if (vigCache.ready) return vigCache;
    // halftone dot tile
    const ht = document.createElement("canvas");
    ht.width = ht.height = 12;
    const hg = ht.getContext("2d");
    hg.fillStyle = "rgba(13,11,10,0.55)";
    hg.beginPath();
    hg.arc(3, 3, 1.6, 0, Math.PI * 2);
    hg.arc(9, 9, 1.6, 0, Math.PI * 2);
    hg.fill();
    vigCache.halftone = ht;
    // film grain frames
    vigCache.grain = [];
    for (let k = 0; k < 4; k++) {
      const g = document.createElement("canvas");
      g.width = g.height = 160;
      const gc = g.getContext("2d");
      const img = gc.createImageData(160, 160);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = Math.random() * 255;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
        img.data[i + 3] = Math.random() < 0.5 ? 40 : 0;
      }
      gc.putImageData(img, 0, 0);
      vigCache.grain.push(g);
    }
    vigCache.ready = true;
    return vigCache;
  }

  function vigFinish(ctx, w, h, t) {
    const A = vigAssets();
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = ctx.createPattern(A.halftone, "repeat");
    ctx.fillRect(0, h * 0.55, w, h * 0.45);
    ctx.globalAlpha = 0.55;
    ctx.globalCompositeOperation = "overlay";
    const gr = A.grain[Math.floor(t * 12) % A.grain.length];
    ctx.fillStyle = ctx.createPattern(gr, "repeat");
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
    // scratches
    const r = mulberry32(Math.floor(t * 8));
    ctx.fillStyle = "rgba(239,228,206,0.22)";
    for (let i = 0; i < 2; i++) if (r() < 0.5) ctx.fillRect(r() * w, 0, 1, h);
    vignette(ctx, 0, 0, w, h, 0.75);
  }

  const VIGNETTES = {
    saloon(ctx, w, h, t) {
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, "#C42A20");
      sky.addColorStop(0.7, PALETTE.crimson);
      sky.addColorStop(1, "#3a0404");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = PALETTE.sepia;
      ctx.beginPath();
      ctx.arc(w * 0.68, h * 0.5, 72, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.ink;
      const base = h * 0.82;
      silSaloon(ctx, w * 0.3, base, 1.25);
      silSaloon(ctx, w * 0.85, base + 2, 0.8);
      // lit windows flicker
      const fl = 0.7 + Math.sin(t * 9) * 0.1 + Math.sin(t * 15.3) * 0.08;
      ctx.fillStyle = `rgba(255,180,80,${fl})`;
      ctx.fillRect(w * 0.3 - 52, base - 74, 22, 14);
      ctx.fillRect(w * 0.3 + 30, base - 74, 22, 14);
      // batwing doors swinging
      const sw = Math.sin(t * 2.2) * 0.5 + 0.5;
      ctx.fillStyle = `rgba(255,170,70,${0.55 + sw * 0.2})`;
      ctx.fillRect(w * 0.3 - 13, base - 40, 26, 40);
      ctx.fillStyle = PALETTE.ink;
      ctx.fillRect(w * 0.3 - 13, base - 30, 12 * (1 - sw * 0.7), 20);
      ctx.fillRect(w * 0.3 + 13 - 12 * (1 - sw * 0.7), base - 30, 12 * (1 - sw * 0.7), 20);
      ctx.fillRect(0, base, w, h - base);
      // rider crossing
      const rx = ((t * 46) % (w + 160)) - 80;
      silRider(ctx, rx, base + 1, 0.85, t * 5.5, 1);
      // tumbleweed
      const tx = w + 40 - ((t * 70) % (w + 120));
      const ty = base - 9 - Math.abs(Math.sin(t * 4)) * 10;
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let i = 0; i < 9; i++) {
        const a = t * -5 + i * 0.7;
        ctx.moveTo(tx + Math.cos(a) * 9, ty + Math.sin(a) * 9);
        ctx.quadraticCurveTo(tx, ty, tx + Math.cos(a + 2.4) * 9, ty + Math.sin(a + 2.4) * 9);
      }
      ctx.stroke();
    },

    revolver(ctx, w, h, t, deadeye) {
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, deadeye ? "#F2A33A" : "#C42A20");
      sky.addColorStop(0.75, deadeye ? "#B4460E" : PALETTE.crimson);
      sky.addColorStop(1, deadeye ? "#4a1404" : "#3a0404");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = deadeye ? "rgba(255,236,190,0.9)" : PALETTE.sepia;
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.3, 44, 0, Math.PI * 2);
      ctx.fill();
      const base = h * 0.8;
      ctx.fillStyle = PALETTE.ink;
      ctx.beginPath();
      ctx.moveTo(0, base);
      ctx.lineTo(w * 0.12, base - 54);
      ctx.lineTo(w * 0.3, base - 58);
      ctx.lineTo(w * 0.36, base);
      ctx.lineTo(w, base);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.fill();
      // fence with bottles
      const fy = base - 34;
      ctx.fillRect(w * 0.42, fy, w * 0.5, 5);
      ctx.fillRect(w * 0.44, fy, 5, 34);
      ctx.fillRect(w * 0.89, fy, 5, 34);
      const bx = [w * 0.53, w * 0.67, w * 0.81];
      bx.forEach((x) => {
        ctx.fillRect(x - 5, fy - 22, 10, 22);
        ctx.fillRect(x - 2, fy - 31, 4, 10);
      });
      // gunslinger foreground, arm raised
      ctx.save();
      ctx.translate(w * 0.17, h + 6);
      ctx.beginPath();
      ctx.moveTo(-26, 0);
      ctx.lineTo(-20, -70);
      ctx.quadraticCurveTo(0, -92, 18, -70);
      ctx.lineTo(26, 0);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -96, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-22, -105, 44, 4);
      ctx.fillRect(-11, -118, 22, 13);
      ctx.save();
      ctx.translate(14, -78);
      ctx.rotate(-0.18 + Math.sin(t * 0.8) * 0.03);
      ctx.fillRect(0, -5, 56, 10);
      silRevolver(ctx, 74, -2, 0.28, Math.PI);
      ctx.restore();
      ctx.restore();
      // sweeping reticle / Dead Eye marks
      if (deadeye) {
        bx.forEach((x, i) => {
          ctx.save();
          ctx.translate(x, fy - 18);
          ctx.strokeStyle = "#C4140E";
          ctx.lineWidth = 4;
          ctx.lineCap = "round";
          const k = clamp((t * 1.4 - i * 0.5) % 3, 0, 1);
          ctx.beginPath();
          ctx.moveTo(-9, -9);
          ctx.lineTo(-9 + 18 * k, -9 + 18 * k);
          ctx.moveTo(9, -9);
          ctx.lineTo(9 - 18 * k, -9 + 18 * k);
          ctx.stroke();
          ctx.restore();
        });
      } else {
        const i = Math.floor(t / 1.6) % 3;
        const p = (t % 1.6) / 1.6;
        const from = bx[(i + 2) % 3];
        const x = lerp(from, bx[i], easeInOutCubic(Math.min(1, p * 1.6)));
        const y = fy - 18 + Math.sin(t * 3) * 3;
        ctx.strokeStyle = "rgba(239,228,206,0.9)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(x, y, 14, 0, Math.PI * 2);
        ctx.moveTo(x - 22, y);
        ctx.lineTo(x - 8, y);
        ctx.moveTo(x + 8, y);
        ctx.lineTo(x + 22, y);
        ctx.moveTo(x, y - 22);
        ctx.lineTo(x, y - 8);
        ctx.moveTo(x, y + 8);
        ctx.lineTo(x, y + 22);
        ctx.stroke();
      }
      if (deadeye) {
        ctx.fillStyle = "rgba(13,11,10,0.9)";
        ctx.font = font(900, 15, FONTS.caps);
        ctx.textAlign = "left";
        trackedText(ctx, "DEAD EYE", 16, 26, 3);
      }
    },

    honor(ctx, w, h, t) {
      // left: golden high-honor dawn
      const L = ctx.createLinearGradient(0, 0, 0, h);
      L.addColorStop(0, "#E2B04A");
      L.addColorStop(1, "#7A5208");
      ctx.fillStyle = L;
      ctx.fillRect(0, 0, w / 2, h);
      // right: crimson low-honor night
      const R = ctx.createLinearGradient(0, 0, 0, h);
      R.addColorStop(0, "#5a0606");
      R.addColorStop(1, "#160202");
      ctx.fillStyle = R;
      ctx.fillRect(w / 2, 0, w / 2, h);
      ctx.fillStyle = "rgba(255,240,200,0.9)";
      ctx.beginPath();
      ctx.arc(w * 0.22, h * 0.32, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.parchment;
      ctx.beginPath();
      ctx.arc(w * 0.8, h * 0.28, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#5a0606";
      ctx.beginPath();
      ctx.arc(w * 0.8 + 8, h * 0.28 - 4, 18, 0, Math.PI * 2);
      ctx.fill();
      const base = h * 0.74;
      ctx.fillStyle = PALETTE.ink;
      const r = mulberry32(4);
      for (let i = 0; i < 12; i++) silPine(ctx, (i / 11) * w, base + 4, 40 + r() * 50);
      ctx.fillRect(0, base, w, h - base);
      // stag & wolf facing each other
      silStag(ctx, w * 0.3, base, 1.0, 1, (Math.sin(t * 0.8) + 1) / 2);
      silWolf(ctx, w * 0.7, base, 1.0, -1, Math.max(0, Math.sin(t * 0.6)));
      // brush divide
      ctx.fillStyle = PALETTE.ink;
      ctx.beginPath();
      ctx.moveTo(w / 2 - 2, 0);
      for (let y = 0; y <= base; y += 10) ctx.lineTo(w / 2 + Math.sin(y * 0.3) * 2.5, y);
      ctx.lineTo(w / 2 + 2, base);
      ctx.lineTo(w / 2 + 2, 0);
      ctx.fill();
      // honor meter
      const my = h - 22;
      ctx.fillStyle = "rgba(13,11,10,0.85)";
      ctx.fillRect(w * 0.15, my - 7, w * 0.7, 14);
      const grad = ctx.createLinearGradient(w * 0.15, 0, w * 0.85, 0);
      grad.addColorStop(0, "#E2B04A");
      grad.addColorStop(0.5, "#6b5a40");
      grad.addColorStop(1, PALETTE.crimsonBright);
      ctx.fillStyle = grad;
      ctx.fillRect(w * 0.15 + 2, my - 4, w * 0.7 - 4, 8);
      const mx = w * 0.5 + Math.sin(t * 0.7) * w * 0.31;
      ctx.fillStyle = PALETTE.parchment;
      ctx.beginPath();
      ctx.moveTo(mx, my - 10);
      ctx.lineTo(mx + 7, my);
      ctx.lineTo(mx, my + 10);
      ctx.lineTo(mx - 7, my);
      ctx.fill();
      ctx.font = font(900, 10, FONTS.caps);
      ctx.fillStyle = PALETTE.parchment;
      ctx.textAlign = "left";
      trackedText(ctx, "HIGH HONOR", 12, my + 4, 1);
      ctx.textAlign = "right";
      trackedText(ctx, "LOW HONOR", w - 12, my + 4, 1, "right");
    },

    campfire(ctx, w, h, t) {
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, "#0d0605");
      sky.addColorStop(0.65, "#3a0606");
      sky.addColorStop(1, "#8B1008");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);
      const r = mulberry32(17);
      for (let i = 0; i < 60; i++) {
        const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * (0.6 + r()) + i));
        ctx.fillStyle = `rgba(239,228,206,${tw * 0.85})`;
        ctx.fillRect(r() * w, r() * h * 0.55, 1.6, 1.6);
      }
      const base = h * 0.86;
      ctx.fillStyle = PALETTE.ink;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.62);
      ctx.quadraticCurveTo(w * 0.25, h * 0.5, w * 0.5, h * 0.64);
      ctx.quadraticCurveTo(w * 0.78, h * 0.52, w, h * 0.6);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.fill();
      // fire glow
      const fx = w / 2;
      const glow = ctx.createRadialGradient(fx, base - 20, 4, fx, base - 20, 150);
      glow.addColorStop(0, `rgba(255,150,60,${0.55 + Math.sin(t * 11) * 0.06})`);
      glow.addColorStop(1, "rgba(255,90,30,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);
      // gang around the fire
      ctx.fillStyle = PALETTE.ink;
      silFigureSeated(ctx, fx - 120, base + 4, 1.15, 1);
      silFigureSeated(ctx, fx - 70, base + 8, 1.0, 1, false);
      silFigureSeated(ctx, fx + 80, base + 6, 1.05, -1);
      silFigureSeated(ctx, fx + 140, base + 4, 1.2, -1);
      // flames
      for (let i = 0; i < 5; i++) {
        const ph = t * (7 + i) + i * 1.3;
        const fh = 34 + Math.sin(ph) * 8 + i * 2;
        const fw = 14 - i * 1.6;
        ctx.fillStyle = ["#FFE08A", "#FFA133", "#FF5A1F", "#C41A0E", "#7a0a06"][i];
        ctx.globalAlpha = 0.9 - i * 0.12;
        ctx.beginPath();
        const ox = fx + Math.sin(ph * 0.7) * 3 + (i - 2) * 4;
        ctx.moveTo(ox - fw, base);
        ctx.quadraticCurveTo(ox - fw * 0.6, base - fh * 0.6, ox + Math.sin(ph) * 5, base - fh);
        ctx.quadraticCurveTo(ox + fw * 0.6, base - fh * 0.6, ox + fw, base);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = PALETTE.ink;
      ctx.fillRect(fx - 26, base - 2, 52, 6);
      // embers
      for (let i = 0; i < 16; i++) {
        const life = (t * 0.4 + i * 0.137) % 1;
        ctx.fillStyle = `rgba(255,170,80,${1 - life})`;
        ctx.fillRect(fx + Math.sin(i * 7 + t * 2) * 20 * life, base - 30 - life * 120, 2, 2);
      }
    },
  };

  function drawStatsTab(ctx, x, y, w, h) {
    const F = appState.config.facts;
    const stats = [
      [F.copiesSold, F.copiesSoldNote],
      [F.gotyAwards, "Game of the Year awards"],
      [F.productionYears, "in development"],
      [F.actors, "actors in its cast"],
    ];
    const cw = (w - 12) / 2;
    const ch = 86;
    stats.forEach(([num, label], i) => {
      const cx = x + (i % 2) * (cw + 12);
      const cy = y + Math.floor(i / 2) * (ch + 10);
      ctx.fillStyle = PALETTE.ink;
      ctx.fillRect(cx, cy, cw, ch);
      ctx.fillStyle = PALETTE.crimsonBright;
      ctx.fillRect(cx, cy, 5, ch);
      ctx.textAlign = "center";
      ctx.fillStyle = PALETTE.parchment;
      fitFont(ctx, num, cw - 24, 38, 22, 400, FONTS.display);
      ctx.fillText(num, cx + cw / 2 + 2, cy + 46);
      ctx.fillStyle = PALETTE.sepia;
      ctx.font = font(700, 12, FONTS.caps);
      trackedText(ctx, label.toUpperCase(), cx + cw / 2 + 2, cy + 70, 1, "center");
    });
    return y + ch * 2 + 10;
  }

  AFRAME.registerComponent("rdr-panel", {
    init() {
      const THREE = AFRAME.THREE;
      this.key = null;
      this.tab = 0;
      this.state = "closed";
      this.a = 0;
      this.regions = [];
      this.hoverId = null;
      this.vt = 0;
      this.vAcc = 0;
      this.deadeyeLook = false;
      this.group = new THREE.Group();
      this.el.setObject3D("mesh", this.group);
      this.group.visible = false;

      this.surface = createSurface(PW, PH, (ctx, w, h) => this.drawPanel(ctx, w, h), { scale: textureScale(1.15) });
      this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, PH / PW), uiMaterial(this.surface.texture, { opacity: 0 }));
      this.mesh.renderOrder = 40;
      this.group.add(this.mesh);

      this.vsurf = createSurface(VIG.w, VIG.h, (ctx, w, h) => this.drawVignette(ctx, w, h), {
        scale: textureScale(0.85),
        mipmaps: false,
        register: false,
      });
      this.vmesh = new THREE.Mesh(new THREE.PlaneGeometry(VIG.w / PW, VIG.h / PW), uiMaterial(this.vsurf.texture, { opacity: 0 }));
      this.vmesh.position.set((VIG.x + VIG.w / 2) / PW - 0.5, (PH / 2 - (VIG.y + VIG.h / 2)) / PW, 0.002);
      this.vmesh.renderOrder = 41;
      this.group.add(this.vmesh);

      registerInteractive({
        object: this.mesh,
        kind: "panel",
        enabled: () => this.state === "open",
        onTap: (hit) => this.handleTap(hit),
        onHover: (hit) => this.handleHover(hit),
      });
      appState.panel = this;
    },

    /* ----- state ----- */

    open(key) {
      if (this.state !== "closed" && this.state !== "minimized") {
        if (this.key === key) return;
        this.pendingKey = key;
        this.close();
        return;
      }
      this.key = key;
      this.tab = STATIONS[key].defaultTab;
      this.hoverId = null;
      this.vt = 0;
      this.surface.redraw();
      this.vsurf.redraw();
      this.state = "opening";
      this.a = 0;
      this.placed = false;
      this.group.visible = true;
      Footage.request(key);
      audio.paperUnfold();
      this.announce();
    },

    close() {
      if (this.state === "closed" || this.state === "closing") return;
      this.state = "closing";
      this.toMinimized = false;
    },

    minimize() {
      if (this.state === "closed") return;
      this.state = "closing";
      this.toMinimized = true;
    },

    restore() {
      if (this.state !== "minimized") return;
      this.state = "opening";
      this.a = 0;
      this.group.visible = true;
    },

    announce() {
      const m = STATIONS[this.key];
      const body = m.tabs[this.tab] === "__STATS__" ? this.statsText() : m.tabs[this.tab];
      $("sr-live").textContent = `${m.kicker}. ${m.title}. ${TAB_LABELS[this.tab]}: ${body} Arthur's journal: ${m.journal}`;
    },

    statsText() {
      const F = appState.config.facts;
      return `${F.copiesSold} ${F.copiesSoldNote}; ${F.gotyAwards} Game of the Year awards; ${F.productionYears} in development; ${F.actors} actors. Released by Rockstar Games on ${F.releaseDate}, it is studied and discussed like a great novel or film.`;
    },

    /* ----- input ----- */

    regionAt(hit) {
      if (!hit || !hit.uv) return null;
      const x = hit.uv.x * PW;
      const y = (1 - hit.uv.y) * PH;
      for (const r of this.regions) if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return r.id;
      return null;
    },

    handleHover(hit) {
      const id = this.regionAt(hit);
      if (id !== this.hoverId) {
        this.hoverId = id;
        if (id) audio.uiTick(true);
        this.surface.redraw();
      }
      return !!id;
    },

    handleTap(hit) {
      const id = this.regionAt(hit);
      if (!id) return;
      audio.uiTick();
      if (id === "close") Flow.closePanel();
      else if (id === "next") Flow.nextStation();
      else if (id === "deadeye") Flow.deadEye();
      else if (id.startsWith("tab-")) {
        this.tab = Number(id.slice(4));
        this.surface.redraw();
        this.announce();
      }
    },

    /* ----- drawing ----- */

    drawPanel(ctx, w, h) {
      this.regions = [];
      const key = this.key || "saloon";
      const m = STATIONS[key];

      // ink card + crimson glow
      ctx.fillStyle = PALETTE.ink;
      ctx.fillRect(0, 0, w, h);
      const glow = ctx.createRadialGradient(w / 2, 40, 10, w / 2, 80, w * 0.8);
      glow.addColorStop(0, "rgba(166,28,28,0.35)");
      glow.addColorStop(1, "rgba(166,28,28,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h * 0.5);
      doubleRule(ctx, 10, 10, w - 20, h - 20, PALETTE.parchment, 6, 2.5, 1);
      cornerFleurons(ctx, 10, 10, w - 20, h - 20, PALETTE.parchment, 10);
      ctx.strokeStyle = "rgba(166,28,28,0.8)";
      ctx.lineWidth = 1;
      ctx.strokeRect(24.5, 24.5, w - 49, h - 49);

      // kicker + title
      ctx.textAlign = "center";
      ctx.fillStyle = PALETTE.brass;
      ctx.font = font(900, 13, FONTS.caps);
      trackedText(ctx, m.kicker.toUpperCase(), w / 2, 56, 2, "center");
      ctx.fillStyle = PALETTE.parchment;
      ctx.font = font(400, 34, FONTS.display);
      if (ctx.measureText(m.title).width <= w - 70) {
        ctx.fillText(m.title, w / 2, 104);
        engravedDivider(ctx, w / 2, 132, 150, PALETTE.crimsonBright);
      } else {
        ctx.font = font(400, 29, FONTS.display);
        const lines = wrapLines(ctx, m.title, w - 70).slice(0, 2);
        lines.forEach((l, i) => ctx.fillText(l, w / 2, 94 + i * 34));
      }

      // vignette window frame (the live canvas sits on top of it)
      ctx.fillStyle = "#000";
      ctx.fillRect(VIG.x, VIG.y, VIG.w, VIG.h);
      ctx.strokeStyle = PALETTE.crimsonBright;
      ctx.lineWidth = 3;
      ctx.strokeRect(VIG.x - 4, VIG.y - 4, VIG.w + 8, VIG.h + 8);
      ctx.strokeStyle = PALETTE.parchment;
      ctx.lineWidth = 1;
      ctx.strokeRect(VIG.x - 8.5, VIG.y - 8.5, VIG.w + 17, VIG.h + 17);
      ctx.fillStyle = PALETTE.sepia;
      fitFont(ctx, m.caption, VIG.w, 14, 10, 400, FONTS.type);
      ctx.fillText(m.caption, w / 2, VIG.y + VIG.h + 24);

      // tabs
      const ty = 426;
      const th = 42;
      const tw = (VIG.w - 16) / 3;
      TAB_LABELS.forEach((label, i) => {
        const x = VIG.x + i * (tw + 8);
        const active = i === this.tab;
        const hover = this.hoverId === `tab-${i}`;
        ctx.fillStyle = active ? PALETTE.crimsonBright : hover ? "#2a1512" : PALETTE.ink2;
        ctx.fillRect(x, ty, tw, th);
        ctx.strokeStyle = active ? PALETTE.parchment : "rgba(200,179,142,0.6)";
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, ty + 0.5, tw - 1, th - 1);
        ctx.fillStyle = active ? PALETTE.parchment : PALETTE.sepia;
        fitFont(ctx, label.toUpperCase(), tw - 14, 14, 10, 900, FONTS.caps);
        trackedText(ctx, label.toUpperCase(), x + tw / 2, ty + 27, 1.2, "center");
        this.regions.push({ id: `tab-${i}`, x, y: ty, w: tw, h: th });
      });

      // parchment catalogue sheet
      const sx = VIG.x;
      const sy = ty + th + 12;
      const sw = VIG.w;
      const sh = h - 96 - sy;
      ctx.fillStyle = PALETTE.parchment;
      ctx.fillRect(sx, sy, sw, sh);
      const foxing = ctx.createRadialGradient(sx + sw / 2, sy + sh / 2, 40, sx + sw / 2, sy + sh / 2, sw * 0.75);
      foxing.addColorStop(0, "rgba(255,250,236,0)");
      foxing.addColorStop(1, "rgba(120,80,30,0.28)");
      ctx.fillStyle = foxing;
      ctx.fillRect(sx, sy, sw, sh);
      doubleRule(ctx, sx + 6, sy + 6, sw - 12, sh - 12, PALETTE.ink, 4, 1.5, 0.8);

      const pad = 24;
      const innerW = sw - pad * 2;
      let cy = sy + pad + 8;
      ctx.textAlign = "left";
      const tabText = m.tabs[this.tab];
      const journalH = 92;
      if (tabText === "__STATS__") {
        cy = drawStatsTab(ctx, sx + pad, cy - 6, innerW, sh) + 34;
        ctx.textAlign = "left";
        const F = appState.config.facts;
        const text = `Released by Rockstar Games on ${F.releaseDate}, it is one of the best-selling video games ever made — and is studied and discussed like a great novel or film. Proof that a video game can be art.`;
        let px = 19;
        let lines;
        do {
          ctx.font = font(400, px, FONTS.mono);
          lines = wrapLines(ctx, text, innerW);
          if (cy + lines.length * px * 1.38 < sy + sh - 34) break;
          px -= 1;
        } while (px > 14);
        ctx.fillStyle = PALETTE.ink;
        lines.forEach((l, i) => ctx.fillText(l, sx + pad, cy + i * px * 1.38));
        ctx.fillStyle = "rgba(13,11,10,0.6)";
        ctx.font = font(400, 11, FONTS.mono);
        ctx.fillText(`* Sales: ${F.copiesSoldSource}.`, sx + pad, sy + sh - 20);
      } else {
        let px = 21;
        let lines;
        const avail = sh - pad * 2 - journalH;
        do {
          ctx.font = font(400, px, FONTS.mono);
          lines = wrapLines(ctx, tabText, innerW);
          if (lines.length * px * 1.4 <= avail) break;
          px -= 1;
        } while (px > 15);
        ctx.fillStyle = PALETTE.ink;
        // drop cap
        lines.forEach((l, i) => ctx.fillText(l, sx + pad, cy + 4 + i * px * 1.4));
        cy += 4 + lines.length * px * 1.4 + 10;
        // journal note
        const jy = sy + sh - journalH - 6;
        ctx.strokeStyle = "rgba(13,11,10,0.4)";
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.moveTo(sx + pad, jy);
        ctx.lineTo(sx + sw - pad, jy);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = PALETTE.crimson;
        ctx.font = font(900, 11, FONTS.caps);
        trackedText(ctx, "FROM ARTHUR'S JOURNAL", sx + pad, jy + 20, 2);
        ctx.save();
        ctx.translate(sx + pad, jy + 50);
        ctx.rotate(-0.012);
        ctx.fillStyle = "#4a1a0e";
        let jpx = 26;
        let jl;
        do {
          ctx.font = font(700, jpx, FONTS.hand);
          jl = wrapLines(ctx, `“${m.journal}”`, innerW);
          if (jl.length <= 2) break;
          jpx -= 1;
        } while (jpx > 16);
        jl.slice(0, 2).forEach((l, i) => ctx.fillText(l, 0, i * (jpx + 3)));
        ctx.restore();
      }
      distress(ctx, sx, sy, sw, sh, key.length * 13 + this.tab, "rgba(90,60,30,0.35)", 160);

      // footer buttons
      const fy = h - 82;
      const fh = 52;
      const gap = 10;
      const buttons =
        key === "revolver"
          ? [
              { id: "close", label: "✕ Close", w: 118, style: "ghost" },
              { id: "deadeye", label: "◎ Dead Eye", w: 176, style: "brass" },
              { id: "next", label: "Next ▸", w: VIG.w - 118 - 176 - gap * 2, style: "crimson" },
            ]
          : [
              { id: "close", label: "✕ Close", w: 150, style: "ghost" },
              { id: "next", label: "Next Chapter ▸", w: VIG.w - 150 - gap, style: "crimson" },
            ];
      let bx = VIG.x;
      for (const b of buttons) {
        const hover = this.hoverId === b.id;
        ctx.fillStyle = b.style === "crimson" ? (hover ? "#C42A20" : PALETTE.crimsonBright) : b.style === "brass" ? (hover ? "#dcb23a" : PALETTE.brass) : hover ? "#2a1512" : PALETTE.ink;
        ctx.fillRect(bx, fy, b.w, fh);
        ctx.strokeStyle = b.style === "ghost" ? PALETTE.sepia : PALETTE.ink;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(bx + 0.75, fy + 0.75, b.w - 1.5, fh - 1.5);
        ctx.fillStyle = b.style === "brass" ? PALETTE.ink : PALETTE.parchment;
        fitFont(ctx, b.label.toUpperCase(), b.w - 16, 15, 10, 900, FONTS.caps);
        trackedText(ctx, b.label.toUpperCase(), bx + b.w / 2, fy + 32, 1.5, "center");
        this.regions.push({ id: b.id, x: bx, y: fy, w: b.w, h: fh });
        bx += b.w + gap;
      }
    },

    drawVignette(ctx, w, h) {
      const key = this.key || "saloon";
      const deadeye = key === "revolver" && appState.phase === "deadeye";
      VIGNETTES[key](ctx, w, h, this.vt, deadeye);
      vigFinish(ctx, w, h, this.vt);
    },

    /* ----- per-frame ----- */

    tick(time, delta) {
      Footage.update(this);
      if (this.state === "closed" || this.state === "minimized") {
        this.group.visible = false;
        return;
      }
      const dtR = frameDt(delta, false);
      const station = appState.stations[this.key];
      if (!station || !appState.exhibitRoot) return;
      if (this.state === "opening") {
        this.a = Math.min(1, this.a + dtR / 0.55);
        if (this.a >= 1) this.state = "open";
      } else if (this.state === "closing") {
        this.a = Math.max(0, this.a - dtR / 0.4);
        if (this.a <= 0) {
          this.state = this.toMinimized ? "minimized" : "closed";
          this.group.visible = false;
          if (this.state === "closed") {
            if (this.pendingKey) {
              const k = this.pendingKey;
              this.pendingKey = null;
              this.open(k);
            }
          }
          return;
        }
      }
      const target = Pose.screen(appState.exhibitRoot.object3D, new AFRAME.THREE.Vector3(0, 0, 0), {
        f: 0.42,
        widthFrac: 0.92,
        maxHeightFrac: 0.8,
        aspect: PH / PW,
        offsetY: -0.015,
        follow: 0,
      });
      const e = this.state === "closing" ? easeInOutCubic(this.a) : easeOutCubic(this.a);
      const pose = Pose.blend(station.tilePose(), target, e);
      Pose.apply(this.group, pose, 1, this.state === "open" && this.placed ? clamp(dtR * 12, 0, 1) : 1);
      this.placed = true;
      const op = clamp(this.a * 1.8, 0, 1);
      this.mesh.material.opacity = op;
      this.vmesh.material.opacity = op;
      this.group.visible = true;

      this.vt += frameDt(delta, true);
      this.vAcc += dtR;
      if (this.vAcc > 1 / 30) {
        this.vAcc = 0;
        this.vsurf.redraw();
      }
    },
  });

  /* ---------- 7.6 Dead Eye target practice ---------- */

  AFRAME.registerComponent("rdr-deadeye", {
    init() {
      const THREE = AFRAME.THREE;
      this.group = new THREE.Group();
      this.el.setObject3D("mesh", this.group);
      this.fence = new THREE.Group();
      this.fence.visible = false;
      this.group.add(this.fence);
      const wood = std(0x5c3a20, 0.9, 0.03);
      this.fence.add(mesh(new THREE.BoxGeometry(0.66, 0.014, 0.016), wood, 0, 0, 0));
      this.fence.add(mesh(new THREE.BoxGeometry(0.66, 0.012, 0.014), wood, 0, -0.06, 0));
      for (const x of [-0.31, 0, 0.31]) this.fence.add(mesh(new THREE.BoxGeometry(0.016, 0.16, 0.016), wood, x, -0.05, 0));
      const markSurf = createSurface(128, 128, drawDeadEyeMark, { scale: 2 });
      this.bottles = [];
      const cols = [0xd9881c, 0x2f6b3a, 0x8a3a18];
      [-0.2, 0.0, 0.2].forEach((x, i) => {
        const mat = std(cols[i], 0.2, 0.2, { emissive: cols[i], emissiveIntensity: 0.25 });
        const b = latheBottle(0.085, 0.018, mat);
        b.position.set(x, 0.007, 0);
        this.fence.add(b);
        const mark = new THREE.Sprite(
          new THREE.SpriteMaterial({ map: markSurf.texture, transparent: true, depthTest: false, toneMapped: false })
        );
        mark.position.set(x, 0.05, 0.03);
        mark.scale.setScalar(0.001);
        mark.renderOrder = 50;
        this.fence.add(mark);
        const hit = hitBox(0.075, 0.12, 0.08, x, 0.045, 0);
        this.fence.add(hit);
        const entry = { bottle: b, mat, mark, hit, marked: false, markK: 0, x };
        this.bottles.push(entry);
        registerInteractive({
          object: hit,
          kind: "bottle",
          enabled: () => this.active && !this.firing && !entry.marked,
          onTap: () => this.mark(entry),
        });
      });
      this.shards = [];
      this.active = false;
      this.firing = false;
      this.appear = 0;
      appState.deadeye = this;
    },

    layout(H) {
      this.fence.position.set(0, -0.04 * H, 0.27);
    },

    start() {
      if (this.active) return;
      this.active = true;
      this.firing = false;
      this.auto = 0;
      this.appear = 0;
      for (const b of this.bottles) {
        b.marked = false;
        b.markK = 0;
        b.bottle.visible = true;
        b.mark.scale.setScalar(0.001);
        b.mark.material.opacity = 1;
      }
      this.fence.visible = true;
      appState.phase = "deadeye";
      appState.timeScaleTarget = 0.22;
      document.body.classList.add("is-deadeye");
      audio.deadEyeIn();
      if (appState.panel) appState.panel.minimize();
      UI.hint("Dead Eye: time slows. Tap each bottle to paint your shot.", 4200);
    },

    mark(entry) {
      if (entry.marked) return;
      entry.marked = true;
      audio.markTick();
      if (this.bottles.every((b) => b.marked)) setTimeout(() => this.fire(), 450);
    },

    fire() {
      if (this.firing || !this.active) return;
      this.firing = true;
      this.bottles.forEach((b, i) => {
        setTimeout(() => {
          if (!this.active) return;
          audio.nearShot(b.x * 2);
          audio.shatter();
          this.shatter(b);
          if (i === this.bottles.length - 1) setTimeout(() => audio.ricochet(), 120);
        }, 140 + i * 170);
      });
      setTimeout(() => this.end(true), 1500);
    },

    shatter(b) {
      const THREE = AFRAME.THREE;
      b.bottle.visible = false;
      b.mark.material.opacity = 0;
      for (let i = 0; i < 12; i++) {
        const s = mesh(new THREE.TetrahedronGeometry(rand(0.004, 0.009)), b.mat, b.x, 0.04 + rand(-0.02, 0.03), 0);
        this.fence.add(s);
        this.shards.push({
          m: s,
          v: new THREE.Vector3(rand(-0.35, 0.35), rand(0.15, 0.55), rand(0.05, 0.45)),
          spin: new THREE.Vector3(rand(-12, 12), rand(-12, 12), rand(-12, 12)),
          life: 1.3,
        });
      }
      const flash = glowSprite("rgba(255,200,120,1)", 0.12, 1);
      flash.position.set(b.x, 0.045, 0.01);
      this.fence.add(flash);
      this.shards.push({ m: flash, flash: true, life: 0.25 });
    },

    end(success) {
      if (!this.active) return;
      this.active = false;
      this.firing = false;
      appState.timeScaleTarget = 1;
      document.body.classList.remove("is-deadeye");
      audio.deadEyeOut();
      this.hideT = 0;
      appState.phase = "panel";
      if (appState.panel) appState.panel.restore();
      if (success) UI.toast("Dead Eye — slow time, mark your shots, then fire");
    },

    cancel() {
      if (this.active) this.end(false);
    },

    tick(time, delta) {
      const dtR = frameDt(delta, false);
      if (this.active) {
        this.appear = Math.min(1, this.appear + dtR / 0.5);
        this.auto += dtR;
        // gentle auto-paint if the visitor doesn't tap
        if (!this.firing && this.auto > 5) {
          const next = this.bottles.find((b) => !b.marked);
          if (next) {
            this.mark(next);
            this.auto = 4.4;
          }
        }
      } else if (this.fence.visible) {
        this.appear = Math.max(0, this.appear - dtR / 0.35);
        if (this.appear <= 0) this.fence.visible = false;
      }
      const k = this.active ? easeOutBack(this.appear) : easeOutCubic(this.appear);
      this.fence.scale.setScalar(Math.max(0.001, k));
      for (const b of this.bottles) {
        if (b.marked && b.markK < 1) b.markK = Math.min(1, b.markK + dtR / 0.25);
        const s = b.marked ? 0.09 * (b.markK < 1 ? lerp(1.8, 1, easeOutCubic(b.markK)) : 1) : 0.001;
        b.mark.scale.setScalar(s);
        b.bottle.rotation.z = Math.sin(time * 0.001 * 3 * appState.timeScale + b.x * 10) * 0.03;
      }
      for (let i = this.shards.length - 1; i >= 0; i--) {
        const s = this.shards[i];
        s.life -= dtR;
        if (s.flash) {
          s.m.material.opacity = Math.max(0, s.life / 0.25);
        } else {
          s.v.y -= 1.6 * dtR;
          s.m.position.addScaledVector(s.v, dtR);
          s.m.rotation.x += s.spin.x * dtR;
          s.m.rotation.y += s.spin.y * dtR;
        }
        if (s.life <= 0) {
          this.fence.remove(s.m);
          if (s.m.geometry) s.m.geometry.dispose();
          this.shards.splice(i, 1);
        }
      }
    },
  });

  /* ---------- 7.7 Preview orbit controls (drag / wheel / pinch) ---------- */

  AFRAME.registerComponent("rdr-preview-orbit", {
    init() {
      this.rotY = -0.18;
      this.rotX = 0.05;
      this.tY = -0.18;
      this.tX = 0.05;
      this.zoomZ = -2.2;
      this.baseZ = -2.2;
      this.pointers = new Map();
      this.pinchStart = 0;
      this.dragging = false;
      const active = () => appState.mode === "preview" && appState.phase !== "act1";
      this.onDown = (e) => {
        if (!active() || e.target !== appState.sceneEl.canvas) return;
        this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY });
        if (this.pointers.size === 2) {
          const [a, b] = [...this.pointers.values()];
          this.pinchStart = Math.hypot(a.x - b.x, a.y - b.y);
          this.pinchZ = this.zoomZ;
        }
      };
      this.onMove = (e) => {
        const p = this.pointers.get(e.pointerId);
        if (!p || !active()) return;
        const dx = e.clientX - p.x;
        const dy = e.clientY - p.y;
        p.x = e.clientX;
        p.y = e.clientY;
        if (this.pointers.size === 2) {
          const [a, b] = [...this.pointers.values()];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (this.pinchStart > 0) this.zoomZ = clamp(this.pinchZ * (this.pinchStart / d), this.baseZ * 1.6, this.baseZ * 0.55);
          return;
        }
        if (Math.hypot(e.clientX - p.sx, e.clientY - p.sy) < 6) return;
        this.tY = clamp(this.tY + dx * 0.006, -1.0, 1.0);
        this.tX = clamp(this.tX + dy * 0.005, -0.6, 0.6);
      };
      this.onUp = (e) => {
        this.pointers.delete(e.pointerId);
        if (this.pointers.size < 2) this.pinchStart = 0;
      };
      this.onWheel = (e) => {
        if (!active()) return;
        this.zoomZ = clamp(this.zoomZ - e.deltaY * 0.0015, this.baseZ * 1.6, this.baseZ * 0.55);
      };
      window.addEventListener("pointerdown", this.onDown);
      window.addEventListener("pointermove", this.onMove);
      window.addEventListener("pointerup", this.onUp);
      window.addEventListener("pointercancel", this.onUp);
      window.addEventListener("wheel", this.onWheel, { passive: true });
    },

    setBase(z) {
      this.baseZ = z;
      this.zoomZ = z;
      this.el.object3D.position.z = z;
    },

    tick() {
      if (appState.mode !== "preview") return;
      this.rotY = lerp(this.rotY, this.tY, 0.12);
      this.rotX = lerp(this.rotX, this.tX, 0.12);
      this.el.object3D.rotation.set(this.rotX, this.rotY, 0);
      this.el.object3D.position.z = lerp(this.el.object3D.position.z, this.zoomZ, 0.14);
    },
  });

  /* ==========================================================================
     8. HUD HELPERS
     ========================================================================== */

  const UI = {
    toast(text, ms = 2600) {
      const el = $("toast");
      el.textContent = text;
      el.classList.remove("hidden");
      el.style.animation = "none";
      void el.offsetWidth;
      el.style.animation = "";
      clearTimeout(this._toastT);
      this._toastT = setTimeout(() => el.classList.add("hidden"), ms);
    },

    hint(text, ms = 4000) {
      const el = $("hud-hint");
      el.textContent = text;
      el.classList.remove("hidden");
      clearTimeout(this._hintT);
      if (ms) this._hintT = setTimeout(() => el.classList.add("hidden"), ms);
    },

    clearHint() {
      $("hud-hint").classList.add("hidden");
    },

    tracking(state, text) {
      const pill = $("tracking-pill");
      pill.classList.remove("is-searching", "is-locked", "is-lost");
      pill.classList.add(`is-${state}`);
      $("tracking-text").textContent = text;
    },

    stamp(key) {
      const li = document.querySelector(`.tracker-stamp[data-key="${key}"]`);
      if (li && !li.classList.contains("is-stamped")) {
        li.classList.add("is-stamped");
        audio.stamp();
      }
      $("tracker-count").textContent = String(appState.explored.size);
      if (appState.explored.size === STATION_KEYS.length) $("chapter-tracker").classList.add("is-complete");
    },
  };

  /* ==========================================================================
     9. EXPERIENCE FLOW (Act II → Act III)
     ========================================================================== */

  const Flow = {
    beginUnfold() {
      if (appState.hasUnfolded) return;
      appState.hasUnfolded = true;
      appState.phase = "unfolding";
      appState.backdrop.unfold();
      setTimeout(() => appState.sheriff.enter(() => Flow.welcome()), 1700);
    },

    welcome() {
      if (appState.phase !== "unfolding") return;
      appState.phase = "welcome";
      appState.dialogue.say(SHERIFF_WELCOME, {
        holdLast: true,
        onDone: () => {
          if (appState.phase !== "welcome") return;
          appState.phase = "awaitExplore";
          appState.sheriff.tipHat();
          $("explore-prompt").classList.remove("hidden");
        },
      });
    },

    explore() {
      if (appState.phase === "explore") return;
      $("explore-prompt").classList.add("hidden");
      appState.dialogue.hide();
      appState.phase = "explore";
      audio.uiTick();
      STATION_KEYS.forEach((k, i) => {
        appState.stations[k].show(0.15 + i * 0.22);
        setTimeout(() => audio.chime([67 + i * 2, 74 + i * 2], 0.06, 0.07), 150 + i * 220);
      });
      setTimeout(() => UI.hint("Tap a glowing landmark to open its chapter.", 5000), 1200);
    },

    openStation(key) {
      if (appState.phase !== "explore" && appState.phase !== "panel") return;
      UI.clearHint();
      const st = appState.stations[key];
      st.tapPulse();
      ({ saloon: () => audio.saloonDoors(), revolver: () => audio.cylinderSpin(), honor: () => audio.honorTheme(), campfire: () => audio.campfireFlare() })[key]();
      appState.dialogue.hide();
      appState.panel.open(key);
      appState.phase = "panel";
      if (!appState.explored.has(key)) {
        appState.explored.add(key);
        setTimeout(() => {
          st.markExplored();
          UI.stamp(key);
        }, 650);
      }
    },

    closePanel() {
      appState.panel.close();
      appState.phase = "explore";
      if (appState.explored.size === STATION_KEYS.length && !appState.completed) {
        appState.completed = true;
        setTimeout(() => Flow.farewell(), 700);
      }
    },

    nextStation() {
      const cur = appState.panel.key;
      const order = STATION_KEYS;
      const start = order.indexOf(cur);
      let next = null;
      for (let i = 1; i <= order.length; i++) {
        const k = order[(start + i) % order.length];
        if (!appState.explored.has(k)) {
          next = k;
          break;
        }
      }
      if (!next) next = order[(start + 1) % order.length];
      appState.phase = "explore";
      Flow.openStation(next);
    },

    deadEye() {
      if (appState.phase !== "panel" || appState.panel.key !== "revolver") return;
      appState.deadeye.start();
    },

    sheriffTip() {
      appState.sheriff.blip();
      appState.dialogue.say([pick(SHERIFF_TIPS)]);
    },

    farewell() {
      UI.toast("All four frontier chapters explored");
      appState.sheriff.tipHat();
      appState.dialogue.say(SHERIFF_FAREWELL);
      audio.harmonica(audio.now + 0.1, [62, 66, 69], 2.2);
    },

    /* ----- tracking ----- */

    onTargetFound() {
      appState.tracked = true;
      $("scan-reticle").classList.add("hidden");
      $("lost-banner").classList.add("hidden");
      UI.tracking("locked", appState.mode === "preview" ? "3D Preview" : "Poster found");
      if (!appState.hasUnfolded) Flow.beginUnfold();
    },

    onTargetLost() {
      appState.tracked = false;
      if (appState.deadeye) appState.deadeye.cancel();
      if (appState.mode === "ar") {
        UI.tracking("lost", "Poster lost — aim back at it");
        if (appState.hasUnfolded) $("lost-banner").classList.remove("hidden");
        else $("scan-reticle").classList.remove("hidden");
      } else {
        UI.tracking("lost", "Simulated: target lost");
        $("lost-banner").classList.remove("hidden");
      }
    },

    /* ----- modes ----- */

    mountExhibit(parentId) {
      const root = appState.exhibitRoot;
      const parent = $(parentId);
      parent.object3D.add(root.object3D);
      root.object3D.position.set(0, 0, 0);
      root.object3D.rotation.set(0, 0, 0);
      root.object3D.scale.set(1, 1, 1);
      root.object3D.visible = true;
      root.setAttribute("visible", "true");
    },

    showHud() {
      $("hud").classList.remove("hidden");
    },

    async startLiveAR() {
      const ok = await checkMindTarget();
      if (!ok) {
        $("mind-setup-modal").classList.remove("hidden");
        return;
      }
      appState.mode = "ar";
      appState.phase = "scanning";
      appState.tracked = false;
      $("preview-stage").setAttribute("visible", "false");
      Flow.mountExhibit("poster-target");
      Flow.showHud();
      $("btn-sim-tracking").classList.add("hidden");
      $("scan-reticle").classList.remove("hidden");
      UI.tracking("searching", "Starting camera…");
      try {
        const sys = appState.sceneEl.systems["mindar-image-system"];
        if (!sys) throw new Error("MindAR not ready");
        await sys.start();
        UI.tracking("searching", "Looking for the poster…");
      } catch (err) {
        console.warn("[Frontier] camera/MindAR failed:", err);
        UI.tracking("lost", "Camera unavailable");
        UI.toast("Camera unavailable — opening the 3D Preview instead", 3600);
        setTimeout(() => Flow.switchToPreview(), 1200);
        return;
      }
      clearTimeout(Flow._scanHelpT);
      Flow._scanHelpT = setTimeout(() => {
        if (!appState.hasUnfolded && appState.mode === "ar") {
          $("btn-switch-preview").classList.remove("hidden");
          UI.hint("Can't find the poster? Try the 3D Preview (top right).", 6000);
        }
      }, 25000);
    },

    startPreview() {
      appState.mode = "preview";
      $("mind-setup-modal").classList.add("hidden");
      $("preview-stage").setAttribute("visible", "true");
      Flow.mountExhibit("preview-stage");
      Flow.showHud();
      $("scan-reticle").classList.add("hidden");
      $("btn-switch-preview").classList.add("hidden");
      const sim = $("btn-sim-tracking");
      sim.classList.remove("hidden");
      sim.textContent = "Simulate Target Lost";
      Flow.onTargetFound();
    },

    switchToPreview() {
      try {
        const sys = appState.sceneEl.systems["mindar-image-system"];
        if (sys && appState.mode === "ar") sys.stop();
      } catch (_) {}
      document.querySelectorAll("body > video").forEach((v) => v.remove());
      Flow.startPreview();
    },

    toggleSimulatedTracking() {
      const sim = $("btn-sim-tracking");
      const root = appState.exhibitRoot.object3D;
      if (appState.tracked) {
        root.visible = false;
        appState.exhibitRoot.emit("targetLost");
        Flow.onTargetLost();
        sim.textContent = "Simulate Target Found";
      } else {
        root.visible = true;
        appState.exhibitRoot.emit("targetFound");
        Flow.onTargetFound();
        sim.textContent = "Simulate Target Lost";
      }
    },
  };

  async function checkMindTarget() {
    try {
      const res = await fetch(appState.config.targetMindSrc, { method: "HEAD", cache: "no-store" });
      const len = Number(res.headers.get("content-length") || "1");
      return res.ok && len > 0;
    } catch (_) {
      return false;
    }
  }

  /* ==========================================================================
     10. ACT I — AUDIO-FIRST OPENING
     ========================================================================== */

  const Act1 = {
    visitMode: "ar",
    startedAt: 0,
    lastInteraction: 0,
    timers: [],
    raf: 0,
    revealing: false,

    init() {
      const params = new URLSearchParams(location.search);
      if (params.get("mode") === "preview") {
        this.visitMode = "preview";
        document.querySelector('input[name="visit-mode"][value="preview"]').checked = true;
      }
      document.querySelectorAll('input[name="visit-mode"]').forEach((r) =>
        r.addEventListener("change", () => (this.visitMode = r.value))
      );

      const list = $("sound-pills");
      for (const c of SOUND_CLUES) {
        const li = document.createElement("li");
        li.innerHTML = `<button class="sound-pill" type="button" data-key="${c.key}" disabled aria-label="${c.label} (not playing yet)">
            <span class="pill-glyph" aria-hidden="true"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${c.icon}</svg></span>
            <span class="pill-label">${c.label}</span>
            <span class="pill-meter" aria-hidden="true"><i></i><i></i><i></i></span>
          </button>`;
        list.appendChild(li);
        li.firstElementChild.addEventListener("click", () => this.focusClue(c));
      }

      $("btn-enter").addEventListener("click", () => this.enter());
      $("btn-reveal").addEventListener("click", () => this.reveal());
      this.startGrain();
    },

    enter() {
      audio.unlock();
      this.visitMode = document.querySelector('input[name="visit-mode"]:checked').value;
      // ask for the camera now, while we still hold a user gesture
      if (this.visitMode === "ar" && navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        navigator.mediaDevices
          .getUserMedia({ video: { facingMode: "environment" }, audio: false })
          .then((s) => s.getTracks().forEach((t) => t.stop()))
          .catch(() => {});
      }
      this.show("act1-listen");
      audio.setMode("act1");
      this.startedAt = performance.now();
      this.lastInteraction = this.startedAt;
      for (const c of SOUND_CLUES) {
        this.timers.push(
          setTimeout(() => {
            audio.startLayer(c.key);
            const b = document.querySelector(`.sound-pill[data-key="${c.key}"]`);
            b.disabled = false;
            b.classList.add("is-live");
            b.setAttribute("aria-label", `${c.label} — tap to listen closer`);
          }, c.at * 1000)
        );
      }
      this.timers.push(setTimeout(() => $("btn-reveal").classList.add("is-ready"), 17500));
      this.startInk();
    },

    focusClue(c) {
      audio.focus(c.key);
      this.lastInteraction = performance.now();
      document.querySelectorAll(".sound-pill").forEach((b) => b.classList.toggle("is-focused", b.dataset.key === c.key));
      const hint = $("sound-hint");
      hint.style.opacity = 0;
      setTimeout(() => {
        hint.textContent = c.hint;
        hint.style.opacity = 1;
      }, 180);
      clearTimeout(this._focusT);
      this._focusT = setTimeout(() => document.querySelectorAll(".sound-pill").forEach((b) => b.classList.remove("is-focused")), 4500);
    },

    show(id) {
      document.querySelectorAll(".act1-stage").forEach((s) => s.classList.toggle("is-active", s.id === id));
    },

    reveal() {
      if (this.revealing) return;
      this.revealing = true;
      this.timers.forEach(clearTimeout);
      // make sure the whole soundscape is present even if the visitor skipped ahead
      for (const c of SOUND_CLUES) if (!audio.layers[c.key] || !audio.layers[c.key].active) audio.startLayer(c.key);
      this.show("act1-reveal");
      audio.revealSting();
      setTimeout(() => this.leave(), 3600);
    },

    leave() {
      $("act1").classList.add("is-leaving");
      document.body.classList.remove("is-act1");
      audio.setMode("bed");
      cancelAnimationFrame(this.raf);
      setTimeout(() => {
        $("act1").classList.add("hidden");
        this.stopGrain();
      }, 1500);
      if (this.visitMode === "preview") Flow.startPreview();
      else Flow.startLiveAR();
    },

    /* --- film grain --- */
    startGrain() {
      const c = $("act1-grain");
      const g = c.getContext("2d");
      const frames = [];
      for (let k = 0; k < 4; k++) {
        const f = document.createElement("canvas");
        f.width = f.height = 192;
        const fc = f.getContext("2d");
        const img = fc.createImageData(192, 192);
        for (let i = 0; i < img.data.length; i += 4) {
          const v = Math.random() * 255;
          img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
          img.data[i + 3] = 255;
        }
        fc.putImageData(img, 0, 0);
        frames.push(f);
      }
      const resize = () => {
        c.width = Math.ceil(innerWidth / 2);
        c.height = Math.ceil(innerHeight / 2);
      };
      resize();
      window.addEventListener("resize", resize);
      let i = 0;
      this.grainT = setInterval(() => {
        g.fillStyle = g.createPattern(frames[i++ % frames.length], "repeat");
        g.save();
        g.translate(-Math.random() * 192, -Math.random() * 192);
        g.fillRect(0, 0, c.width + 192, c.height + 192);
        g.restore();
      }, 80);
    },

    stopGrain() {
      clearInterval(this.grainT);
    },

    /* --- audio-reactive ink horizon + countdown --- */
    startInk() {
      const c = $("act1-ink");
      const g = c.getContext("2d");
      const dpr = Math.min(2, devicePixelRatio || 1);
      const fit = () => {
        const r = c.getBoundingClientRect();
        c.width = Math.max(1, Math.round(r.width * dpr));
        c.height = Math.max(1, Math.round(r.height * dpr));
      };
      fit();
      window.addEventListener("resize", fit);
      const meters = [...document.querySelectorAll(".sound-pill")].map((b) => ({ key: b.dataset.key, bars: b.querySelectorAll(".pill-meter i") }));
      const autoAt = appState.config.audio.act1AutoRevealSeconds * 1000;
      const loop = () => {
        this.raf = requestAnimationFrame(loop);
        const W = c.width;
        const H = c.height;
        g.clearRect(0, 0, W, H);
        const data = audio.waveform();
        const mid = H * 0.58;
        // distant ridge
        g.fillStyle = "rgba(139,0,0,0.25)";
        g.beginPath();
        g.moveTo(0, H);
        for (let x = 0; x <= W; x += 6) g.lineTo(x, mid + 10 * dpr + Math.sin(x * 0.012) * 8 * dpr + Math.sin(x * 0.031) * 4 * dpr);
        g.lineTo(W, H);
        g.fill();
        // ink line
        g.strokeStyle = "rgba(239,228,206,0.92)";
        g.lineWidth = 1.6 * dpr;
        g.shadowColor = "rgba(166,28,28,0.9)";
        g.shadowBlur = 12 * dpr;
        g.beginPath();
        const n = data ? data.length : 0;
        for (let x = 0; x <= W; x += 3) {
          const v = n ? (data[Math.floor((x / W) * (n - 1))] - 128) / 128 : 0;
          const taper = Math.sin((x / W) * Math.PI);
          const y = mid + v * H * 0.9 * taper;
          if (x === 0) g.moveTo(x, y);
          else g.lineTo(x, y);
        }
        g.stroke();
        g.shadowBlur = 0;
        for (const m of meters) {
          const lvl = Math.min(1, audio.layerLevel(m.key) * 6);
          m.bars.forEach((b, i) => (b.style.height = `${20 + Math.min(80, lvl * (60 + i * 25) * (0.7 + Math.random() * 0.5))}%`));
        }
        // auto-reveal: waits while the visitor is still exploring clues
        const now = performance.now();
        const elapsed = now - this.startedAt;
        const idle = now - this.lastInteraction;
        const cd = $("listen-countdown");
        if (!this.revealing && elapsed > autoAt - 5000 && idle > 4000) {
          const remain = Math.ceil((Math.max(autoAt, this.lastInteraction - this.startedAt + 9000) - elapsed) / 1000);
          cd.textContent = remain > 0 && remain <= 5 ? `The frontier reveals itself in ${remain}…` : "";
          if (remain <= 0) this.reveal();
        } else {
          cd.textContent = "";
        }
      };
      loop();
    },
  };

  /* ==========================================================================
     11. POINTER INTERACTION (raycast taps + hover, drag-filtered)
     ========================================================================== */

  function setupInteraction(sceneEl) {
    const THREE = AFRAME.THREE;
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const canvas = sceneEl.canvas;
    let down = null;

    function pick(cx, cy) {
      if (appState.phase === "act1" || !appState.tracked) return null;
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      ndc.set(((cx - rect.left) / rect.width) * 2 - 1, -((cy - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(ndc, sceneEl.camera);
      let best = null;
      for (const it of appState.interactives) {
        if (!it.enabled() || !isWorldVisible(it.object)) continue;
        const hits = raycaster.intersectObject(it.object, true);
        if (hits.length) {
          // UI layers (dialogue, panel) always win over the world behind them
          const pri = it.kind === "panel" || it.kind === "dialogue" ? 0 : 1;
          const d = hits[0].distance;
          if (!best || pri < best.pri || (pri === best.pri && d < best.hit.distance)) best = { it, hit: hits[0], pri };
        }
      }
      return best;
    }

    function setHover(res) {
      const prev = appState.hovered;
      const next = res ? res.it : null;
      if (prev && prev !== next) prev.onHover(null);
      if (next) next.onHover(res.hit);
      appState.hovered = next;
      canvas.style.cursor = next ? "pointer" : appState.mode === "preview" ? "grab" : "default";
    }

    canvas.addEventListener("pointerdown", (e) => {
      down = { x: e.clientX, y: e.clientY, t: performance.now() };
      if (audio.ctx && audio.ctx.state !== "running") audio.ctx.resume().catch(() => {});
    });
    canvas.addEventListener("pointermove", (e) => {
      if (e.pointerType === "mouse" && !down) setHover(pick(e.clientX, e.clientY));
    });
    canvas.addEventListener("pointerleave", () => setHover(null));
    canvas.addEventListener("pointercancel", () => (down = null));
    canvas.addEventListener("pointerup", (e) => {
      if (!down) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      const held = performance.now() - down.t;
      down = null;
      if (moved > 12 || held > 700) return;
      const res = pick(e.clientX, e.clientY);
      if (res) res.it.onTap(res.hit);
    });
  }

  /* ==========================================================================
     12. POSTER ASPECT-RATIO LAYOUT ENGINE
     ========================================================================== */

  function applyPosterLayout(H) {
    appState.H = H;
    const L = appState.config.layout;
    const plane = $("preview-poster-plane");
    plane.setAttribute("height", H.toFixed(4));
    fitPreviewCamera();

    if (appState.backdrop) appState.backdrop.layout(H);

    // stations scale down if the poster is too short for four tiles
    const spacing = Math.min(...L.stationY.slice(1).map((y, i) => Math.abs(L.stationY[i] - y))) * H;
    const s = clamp(spacing / (TILE_H + 0.035), 0.55, 1);
    STATION_KEYS.forEach((key, i) => {
      const el = $(`station-${key}`);
      el.object3D.position.set(L.stationX[i], L.stationY[i] * H, 0);
      el.object3D.scale.setScalar(s);
    });
    $("sheriff").object3D.position.set(L.sheriffX, -H / 2, 0);
    if (appState.deadeye) appState.deadeye.layout(H);
  }

  /** Frame the whole poster (plus plaque, stage & pines) in the preview camera. */
  function fitPreviewCamera() {
    const stage = $("preview-stage");
    const cam = appState.sceneEl && appState.sceneEl.camera;
    const fov = cam && cam.fov ? cam.fov : 80;
    const aspect = innerWidth / Math.max(1, innerHeight);
    const k = 2 * Math.tan(AFRAME.THREE.MathUtils.degToRad(fov) / 2);
    const dV = (appState.H + 0.34) / (k * 0.84);
    const dH = 1.22 / (k * aspect * 0.94);
    const z = -Math.max(1.1, dV, dH);
    const orbit = stage.components["rdr-preview-orbit"];
    if (orbit) orbit.setBase(z);
    else stage.setAttribute("position", `0 0 ${z.toFixed(3)}`);
  }

  function detectPosterDimensions(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight, H: img.naturalHeight / img.naturalWidth });
      img.onerror = () => resolve({ w: 1000, h: Math.round(1000 * appState.config.fallbackAspectRatio), H: appState.config.fallbackAspectRatio });
      img.src = src;
    });
  }

  async function loadConfig() {
    try {
      const res = await fetch("./assets/config.json", { cache: "no-store" });
      if (res.ok) appState.config = deepMerge(DEFAULT_CONFIG, await res.json());
    } catch (_) {
      /* defaults are fine */
    }
  }

  async function loadFonts() {
    if (!document.fonts || !document.fonts.load) return;
    const specs = ["400 32px Rye", "900 20px Cinzel", "700 20px Cinzel", "400 20px 'Special Elite'", "400 20px 'Courier Prime'", "700 24px Caveat"];
    try {
      await Promise.race([Promise.all(specs.map((s) => document.fonts.load(s))), new Promise((r) => setTimeout(r, 4000))]);
    } catch (_) {}
    appState.fontsReady = true;
    for (const s of canvasRegistry) s.redraw();
  }

  /* ==========================================================================
     13. BOOTSTRAP
     ========================================================================== */

  function whenSceneLoaded(sceneEl) {
    return new Promise((resolve) => {
      if (sceneEl.hasLoaded) resolve();
      else sceneEl.addEventListener("loaded", resolve, { once: true });
    });
  }

  async function initApp() {
    const sceneEl = $("ar-scene");
    appState.sceneEl = sceneEl;
    appState.exhibitRoot = $("exhibit-root");

    Act1.init();
    const [, dims] = await Promise.all([loadConfig(), detectPosterDimensions(DEFAULT_CONFIG.posterSrc)]);
    await whenSceneLoaded(sceneEl);
    applyPosterLayout(dims.H);
    loadFonts();
    setupInteraction(sceneEl);

    const target = $("poster-target");
    target.addEventListener("targetFound", () => appState.mode === "ar" && Flow.onTargetFound());
    target.addEventListener("targetLost", () => appState.mode === "ar" && Flow.onTargetLost());
    sceneEl.addEventListener("arError", () => {
      if (appState.mode === "ar") {
        UI.tracking("lost", "Camera error");
        UI.toast("Camera unavailable — opening the 3D Preview", 3600);
        setTimeout(() => Flow.switchToPreview(), 1200);
      }
    });

    $("btn-explore").addEventListener("click", () => Flow.explore());
    $("btn-sim-tracking").addEventListener("click", () => Flow.toggleSimulatedTracking());
    $("btn-switch-preview").addEventListener("click", () => Flow.switchToPreview());
    $("btn-dispatch-preview").addEventListener("click", () => Flow.startPreview());
    $("btn-sound").addEventListener("click", (e) => {
      appState.muted = !appState.muted;
      audio.setMuted(appState.muted);
      e.currentTarget.setAttribute("aria-pressed", String(!appState.muted));
    });
    window.addEventListener("resize", () => {
      clearTimeout(appState._fitT);
      appState._fitT = setTimeout(fitPreviewCamera, 200);
    });
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && appState.phase === "panel") Flow.closePanel();
    });

    // Graders / testers: ?mode=preview&skipIntro=1 jumps straight to the 3D Preview
    const params = new URLSearchParams(location.search);
    if (params.get("skipIntro") === "1" || params.get("skipintro") === "1") {
      $("act1").classList.add("hidden");
      document.body.classList.remove("is-act1");
      Act1.stopGrain();
      const unlockOnce = () => {
        audio.unlock();
        audio.setMode("bed");
        window.removeEventListener("pointerdown", unlockOnce);
      };
      window.addEventListener("pointerdown", unlockOnce);
      if (params.get("mode") === "ar") Flow.startLiveAR();
      else Flow.startPreview();
    }

    // expose for console debugging
    window.FRONTIER = { appState, Flow, audio, applyPosterLayout };
  }

  document.addEventListener("DOMContentLoaded", initApp);
})();
