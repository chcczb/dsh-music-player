window.__ModuleLoader__.load({
  id: '@local/music-player',
  factory(require) {
"use strict";
var __musicPlayerPlugin = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
    get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
  }) : x)(function(x) {
    if (typeof require !== "undefined") return require.apply(this, arguments);
    throw Error('Dynamic require of "' + x + '" is not supported');
  });
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // src/client/entry.tsx
  var entry_exports = {};
  __export(entry_exports, {
    default: () => entry_default
  });

  // src/client/react-shim.ts
  var runtimeRequire = __require;
  var R = runtimeRequire("react");
  var react_shim_default = R;
  var useState = R.useState;
  var useEffect = R.useEffect;
  var useRef = R.useRef;
  var useMemo = R.useMemo;
  var useCallback = R.useCallback;
  var useSyncExternalStore = R.useSyncExternalStore;
  var createElement = R.createElement;
  var Fragment = R.Fragment;

  // src/client/lrc.ts
  var TIME_TAG = /\[(\d{1,2}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g;
  function parseLrc(text) {
    const out = [];
    let offset = 0;
    for (const raw of text.split(/\r?\n/)) {
      const off = raw.match(/^\[offset:\s*(-?\d+)\s*\]/i);
      if (off) {
        offset = Number(off[1]) || 0;
        continue;
      }
      const stamps = [...raw.matchAll(TIME_TAG)];
      const content = raw.replace(TIME_TAG, "").trim();
      if (!stamps.length || !content) continue;
      for (const s of stamps) {
        const frac = s[3] ? Number(s[3].padEnd(3, "0")) : 0;
        const t = (Number(s[1]) * 60 + Number(s[2])) * 1e3 + frac - offset;
        out.push({ t: Math.max(0, t), text: content });
      }
    }
    return out.sort((a, b) => a.t - b.t);
  }
  function activeIndex(lines, nowMs) {
    let lo = 0;
    let hi = lines.length - 1;
    let ans = -1;
    while (lo <= hi) {
      const mid = lo + hi >> 1;
      if (lines[mid].t <= nowMs) {
        ans = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    return ans;
  }
  function fmtTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return "00:00";
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  // src/client/sources.ts
  var BASE = "/plugins/music-player";
  var AUDIO_RE = /\.(mp3|m4a|aac|flac|ogg|oga|wav|webm|opus)$/i;
  var seq = 0;
  function nextId(prefix) {
    seq += 1;
    return `${prefix}-${Date.now().toString(36)}-${seq}`;
  }
  async function importLocalFiles(files, localArtist) {
    const lrcByBase = /* @__PURE__ */ new Map();
    const audio = [];
    for (const f of files) {
      if (/\.lrc$/i.test(f.name)) {
        lrcByBase.set(f.name.replace(/\.lrc$/i, "").toLowerCase(), await f.text());
      } else if (f.type.startsWith("audio/") || AUDIO_RE.test(f.name)) {
        audio.push(f);
      }
    }
    const tracks = [];
    for (const f of audio) {
      const base = f.name.replace(/\.[^.]+$/, "");
      const lrc = lrcByBase.get(base.toLowerCase());
      tracks.push({
        id: nextId("local"),
        title: base,
        artist: localArtist,
        source: "local",
        url: URL.createObjectURL(f),
        lrc,
        lines: lrc ? parseLrc(lrc) : void 0
      });
    }
    return tracks;
  }
  function parseUrlPlaylist(text) {
    const trimmed = text.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
      try {
        const data = JSON.parse(trimmed);
        const arr = Array.isArray(data) ? data : [data];
        const out2 = [];
        for (const item of arr) {
          const url = typeof item?.url === "string" ? item.url : "";
          if (!/^https?:\/\//i.test(url)) continue;
          const lrc = typeof item.lrc === "string" ? item.lrc : void 0;
          out2.push({
            id: nextId("url"),
            title: String(item.title || decodeURIComponent(url.split("/").pop() || url)),
            artist: String(item.artist || ""),
            source: "url",
            url,
            lrc,
            lines: lrc ? parseLrc(lrc) : void 0
          });
        }
        if (out2.length) return out2;
      } catch {
      }
    }
    const out = [];
    let pendingTitle = null;
    for (const raw of trimmed.split(/\r?\n/)) {
      const line = raw.trim();
      if (!line) continue;
      if (line.startsWith("#EXTINF:")) {
        const comma = line.indexOf(",");
        pendingTitle = comma >= 0 ? line.slice(comma + 1).trim() : null;
        continue;
      }
      if (line.startsWith("#")) continue;
      if (!/^https?:\/\//i.test(line)) continue;
      const title = pendingTitle || decodeURIComponent(line.split("/").pop() || line);
      out.push({ id: nextId("url"), title, artist: "", source: "url", url: line });
      pendingTitle = null;
    }
    return out;
  }
  function extractDisstid(input) {
    const s = input.trim();
    if (/^\d+$/.test(s)) return s;
    try {
      const u = new URL(s);
      const id = u.searchParams.get("id") || u.searchParams.get("disstid");
      if (id && /^\d+$/.test(id)) return id;
    } catch {
    }
    const m = s.match(/(?:id|disstid)=(\d+)/);
    if (m) return m[1];
    const p = s.match(/\/playlist(?:Detail)?\/(\d+)/i);
    if (p) return p[1];
    throw new Error("\u65E0\u6CD5\u8BC6\u522B\u6B4C\u5355 ID / Unrecognized playlist id");
  }
  async function fetchQQPlaylist(idOrLink) {
    const id = extractDisstid(idOrLink);
    const res = await fetch(`${BASE}/qq/playlist?id=${encodeURIComponent(id)}`);
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.error) throw new Error(data.error || `QQ playlist HTTP ${res.status}`);
    const songs = Array.isArray(data.songs) ? data.songs : [];
    const tracks = songs.map((s) => ({
      id: `qq-${s.mid}`,
      title: String(s.title || ""),
      artist: String(s.artist || ""),
      source: "qq",
      mid: String(s.mid || ""),
      cover: s.cover || null
    }));
    return { name: String(data.name || ""), tracks };
  }
  async function resolveQQUrl(mid) {
    try {
      const res = await fetch(`${BASE}/qq/url?mid=${encodeURIComponent(mid)}`);
      if (!res.ok) return null;
      const data = await res.json();
      return typeof data.url === "string" && data.url ? data.url : null;
    } catch {
      return null;
    }
  }
  async function fetchQQLyric(mid) {
    try {
      const res = await fetch(`${BASE}/qq/lyric?mid=${encodeURIComponent(mid)}`);
      if (!res.ok) return "";
      const data = await res.json();
      return typeof data.lyric === "string" ? data.lyric : "";
    } catch {
      return "";
    }
  }

  // src/client/engine.ts
  var STORE = "/plugins/music-player/store";
  function clamp(v, lo, hi) {
    return Math.min(hi, Math.max(lo, v));
  }
  function defaultPos() {
    const w = typeof window !== "undefined" ? window.innerWidth : 1280;
    return { x: Math.max(8, w - 328), y: 84 };
  }
  function createEngine() {
    const audio = new Audio();
    audio.preload = "metadata";
    let snap = {
      queue: [],
      index: -1,
      playing: false,
      loading: false,
      time: 0,
      duration: 0,
      volume: 0.8,
      mode: "floating",
      playMode: "loop",
      lines: [],
      lineIndex: -1,
      floatPos: defaultPos(),
      unavailable: [],
      error: null
    };
    const subs = /* @__PURE__ */ new Set();
    const urlCache = /* @__PURE__ */ new Map();
    let disposed = false;
    let saveTimer;
    let loadToken = 0;
    let failStreak = 0;
    function emit(patch) {
      if (disposed) return;
      snap = { ...snap, ...patch };
      subs.forEach((f) => f());
    }
    function current() {
      return snap.queue[snap.index];
    }
    function updateTrack(id, patch) {
      emit({ queue: snap.queue.map((t) => t.id === id ? { ...t, ...patch } : t) });
    }
    function markUnavailable(id) {
      if (!snap.unavailable.includes(id)) emit({ unavailable: [...snap.unavailable, id] });
    }
    function scheduleSave() {
      if (saveTimer !== void 0) clearTimeout(saveTimer);
      saveTimer = window.setTimeout(() => {
        void save();
      }, 600);
    }
    async function save() {
      if (disposed) return;
      const persistable = snap.queue.filter((t) => t.source !== "local");
      const cur = current();
      const persistedIndex = cur ? persistable.findIndex((t) => t.id === cur.id) : -1;
      const doc = {
        version: 1,
        settings: { volume: snap.volume, floatPos: snap.floatPos, mode: snap.mode, playMode: snap.playMode },
        queue: persistable.map((t) => ({ ...t, url: t.source === "qq" ? void 0 : t.url })),
        index: persistedIndex >= 0 ? persistedIndex : 0
      };
      try {
        await fetch(STORE, {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(doc)
        });
      } catch {
      }
    }
    async function load(i, autoplay = true) {
      if (!snap.queue.length || disposed) return;
      const n = snap.queue.length;
      const index = (i % n + n) % n;
      const track = snap.queue[index];
      const token = ++loadToken;
      const lines = track.lines ?? (track.lrc ? parseLrc(track.lrc) : []);
      emit({ index, time: 0, duration: 0, lineIndex: -1, lines, loading: true, error: null });
      let url = track.url;
      if (track.source === "qq" && track.mid) {
        if (urlCache.has(track.mid)) {
          url = urlCache.get(track.mid) ?? void 0;
        } else {
          const resolved = await resolveQQUrl(track.mid);
          urlCache.set(track.mid, resolved);
          url = resolved ?? void 0;
        }
        if (token !== loadToken || disposed) return;
        if (!url) {
          markUnavailable(track.id);
          emit({ loading: false, error: "error.qqSkip" });
          failStreak += 1;
          if (failStreak < n) void load(index + 1, autoplay);
          return;
        }
        if (!track.lines?.length && !track.lrc) {
          void fetchQQLyric(track.mid).then((lrc) => {
            if (token !== loadToken || disposed || !lrc) return;
            const parsed = parseLrc(lrc);
            updateTrack(track.id, { lrc, lines: parsed });
            emit({ lines: parsed, lineIndex: activeIndex(parsed, audio.currentTime * 1e3) });
            scheduleSave();
          });
        }
      }
      if (!url) {
        emit({ loading: false, error: "error.noUrl" });
        return;
      }
      audio.src = url;
      emit({ loading: false });
      if (autoplay) {
        try {
          await audio.play();
        } catch {
          emit({ error: "error.autoplay" });
        }
      }
    }
    function pickShuffle() {
      const n = snap.queue.length;
      if (n <= 1) return 0;
      let r = snap.index;
      while (r === snap.index) r = Math.floor(Math.random() * n);
      return r;
    }
    function autoNextIndex() {
      const n = snap.queue.length;
      if (!n) return null;
      switch (snap.playMode) {
        case "single":
          return snap.index;
        case "order":
          return snap.index + 1 < n ? snap.index + 1 : null;
        case "shuffle":
          return pickShuffle();
        default:
          return (snap.index + 1) % n;
      }
    }
    audio.addEventListener("playing", () => {
      failStreak = 0;
      emit({ playing: true, error: null });
    });
    audio.addEventListener("pause", () => emit({ playing: false }));
    audio.addEventListener("loadedmetadata", () => {
      emit({ duration: Number.isFinite(audio.duration) ? audio.duration : 0 });
    });
    audio.addEventListener("timeupdate", () => {
      const ms = audio.currentTime * 1e3;
      emit({ time: audio.currentTime, lineIndex: activeIndex(snap.lines, ms) });
    });
    audio.addEventListener("ended", () => {
      const ni = autoNextIndex();
      if (ni === null) {
        emit({ playing: false });
        return;
      }
      void load(ni);
    });
    audio.addEventListener("error", () => {
      const track = current();
      if (track && track.source !== "local") markUnavailable(track.id);
      emit({ playing: false, error: "error.network" });
      failStreak += 1;
      if (failStreak < snap.queue.length) void load(snap.index + 1);
    });
    return {
      getSnapshot: () => snap,
      subscribe(fn) {
        subs.add(fn);
        return () => {
          subs.delete(fn);
        };
      },
      async init() {
        try {
          const res = await fetch(STORE);
          if (res.ok) {
            const doc = await res.json();
            if (doc && doc.version === 1) {
              const volume = clamp(Number(doc.settings?.volume ?? 0.8), 0, 1);
              audio.volume = volume;
              const queue = Array.isArray(doc.queue) ? doc.queue : [];
              const index = queue.length ? clamp(Number(doc.index ?? 0), 0, queue.length - 1) : -1;
              const m = doc.settings?.mode;
              const pm = doc.settings?.playMode;
              emit({
                volume,
                floatPos: doc.settings?.floatPos ?? defaultPos(),
                mode: m === "sidebar" ? "sidebar" : m === "bottom" ? "bottom" : m === "mini" ? "mini" : "floating",
                playMode: pm === "order" || pm === "single" || pm === "shuffle" ? pm : "loop",
                queue,
                index,
                lines: []
              });
            }
          }
        } catch {
        }
      },
      dispose() {
        disposed = true;
        if (saveTimer !== void 0) clearTimeout(saveTimer);
        audio.pause();
        audio.removeAttribute("src");
        audio.load();
        subs.clear();
      },
      setQueue(tracks, startIndex = 0) {
        failStreak = 0;
        emit({ queue: tracks, unavailable: [] });
        if (tracks.length) void load(clamp(startIndex, 0, tracks.length - 1));
        else {
          audio.pause();
          audio.removeAttribute("src");
          emit({ index: -1, playing: false, lines: [], lineIndex: -1 });
        }
        scheduleSave();
      },
      addTracks(tracks) {
        if (!tracks.length) return;
        const wasEmpty = snap.queue.length === 0;
        const startIndex = snap.queue.length;
        emit({ queue: [...snap.queue, ...tracks] });
        if (wasEmpty) void load(startIndex);
        scheduleSave();
      },
      clearQueue() {
        audio.pause();
        audio.removeAttribute("src");
        audio.load();
        emit({ queue: [], index: -1, playing: false, lines: [], lineIndex: -1, unavailable: [], time: 0, duration: 0 });
        scheduleSave();
      },
      playAt(index) {
        failStreak = 0;
        void load(index);
      },
      removeAt(index) {
        const q = snap.queue;
        if (index < 0 || index >= q.length) return;
        const wasCurrent = index === snap.index;
        const nq = q.filter((_, i) => i !== index);
        if (!nq.length) {
          audio.pause();
          audio.removeAttribute("src");
          audio.load();
          emit({ queue: [], index: -1, playing: false, lines: [], lineIndex: -1, time: 0, duration: 0 });
          scheduleSave();
          return;
        }
        if (wasCurrent) {
          emit({ queue: nq });
          void load(Math.min(index, nq.length - 1));
        } else {
          emit({ queue: nq, index: index < snap.index ? snap.index - 1 : snap.index });
        }
        scheduleSave();
      },
      move(from, to) {
        const q = snap.queue;
        if (from < 0 || from >= q.length || to < 0 || to >= q.length || from === to) return;
        const curId = current()?.id;
        const nq = [...q];
        const [item] = nq.splice(from, 1);
        nq.splice(to, 0, item);
        const ni = curId ? nq.findIndex((t) => t.id === curId) : snap.index;
        emit({ queue: nq, index: ni >= 0 ? ni : snap.index });
        scheduleSave();
      },
      moveUp(index) {
        this.move(index, index - 1);
      },
      moveDown(index) {
        this.move(index, index + 1);
      },
      toggle() {
        if (!snap.queue.length) return;
        if (!audio.src) {
          void load(snap.index >= 0 ? snap.index : 0);
          return;
        }
        if (audio.paused) {
          audio.play().catch(() => emit({ error: "error.autoplay" }));
        } else {
          audio.pause();
        }
      },
      next() {
        failStreak = 0;
        const n = snap.queue.length;
        if (!n) return;
        void load(snap.playMode === "shuffle" ? pickShuffle() : (snap.index + 1) % n);
      },
      prev() {
        failStreak = 0;
        const n = snap.queue.length;
        if (!n) return;
        void load(snap.playMode === "shuffle" ? pickShuffle() : (snap.index - 1 + n) % n);
      },
      seek(sec) {
        if (!Number.isFinite(sec)) return;
        audio.currentTime = clamp(sec, 0, audio.duration || sec);
        emit({ time: audio.currentTime, lineIndex: activeIndex(snap.lines, audio.currentTime * 1e3) });
      },
      setVolume(v) {
        const volume = clamp(v, 0, 1);
        audio.volume = volume;
        emit({ volume });
        scheduleSave();
      },
      setMode(mode) {
        emit({ mode });
        scheduleSave();
      },
      setPlayMode(playMode) {
        emit({ playMode });
        scheduleSave();
      },
      cyclePlayMode() {
        const order = ["order", "single", "loop", "shuffle"];
        const i = order.indexOf(snap.playMode);
        emit({ playMode: order[(i + 1) % order.length] });
        scheduleSave();
      },
      setFloatPos(pos) {
        emit({ floatPos: { x: clamp(pos.x, 8, (window.innerWidth || 1280) - 60), y: clamp(pos.y, 8, (window.innerHeight || 720) - 40) } });
        scheduleSave();
      },
      applyLrc(text) {
        const track = current();
        if (!track) return;
        const lines = parseLrc(text);
        updateTrack(track.id, { lrc: text, lines });
        emit({ lines, lineIndex: activeIndex(lines, audio.currentTime * 1e3) });
        scheduleSave();
      }
    };
  }

  // src/client/i18n.ts
  var NS = "music-player";
  var DICTS = {
    en: {
      "nav.music": "Music",
      "panel.title": "Music player",
      "mode.floating": "Floating window",
      "mode.sidebar": "Sidebar panel",
      "mode.bottom": "Bottom bar",
      "mode.mini": "Minimal bar",
      "import.local": "Import local audio",
      "import.url": "URL playlist",
      "import.qq": "QQ playlist",
      "qq.placeholder": "QQ playlist ID or share link",
      "qq.import": "Import",
      "url.placeholder": "Paste direct audio URLs (one per line), M3U, or a JSON array of {title, artist, url}",
      "url.import": "Add to queue",
      "url.empty": "No playable URLs found",
      "lrc.placeholder": "Paste LRC lyrics for the current track\u2026",
      "lrc.apply": "Apply lyrics",
      "queue.empty": "Queue is empty \u2014 import local files or a playlist",
      "queue.clear": "Clear",
      "queue.remove": "Remove",
      "queue.up": "Move up",
      "queue.down": "Move down",
      "unavailable": "unavailable",
      "play": "Play",
      "pause": "Pause",
      "prev": "Previous",
      "next": "Next",
      "volume": "Volume",
      "progress": "Progress",
      "lyrics.empty": "No lyrics \u2014 pair a .lrc with local files, paste LRC below, or play a QQ track",
      "error.autoplay": "Autoplay was blocked \u2014 press play",
      "error.network": "Playback/network error",
      "error.qqSkip": "VIP or unavailable \u2014 skipped",
      "error.noUrl": "No playback URL",
      "local.artist": "Local file",
      "playmode.order": "Sequential",
      "playmode.single": "Repeat one",
      "playmode.loop": "Repeat all",
      "playmode.shuffle": "Shuffle"
    },
    zh: {
      "nav.music": "\u97F3\u4E50",
      "panel.title": "\u97F3\u4E50\u64AD\u653E\u5668",
      "mode.floating": "\u60AC\u6D6E\u7A97\u6A21\u5F0F",
      "mode.sidebar": "\u4FA7\u8FB9\u680F\u6A21\u5F0F",
      "mode.bottom": "\u5E95\u90E8\u680F\u6A21\u5F0F",
      "mode.mini": "\u8FF7\u4F60\u680F\u6A21\u5F0F",
      "import.local": "\u5BFC\u5165\u672C\u5730\u97F3\u9891",
      "import.url": "\u76F4\u94FE\u6B4C\u5355",
      "import.qq": "QQ \u6B4C\u5355",
      "qq.placeholder": "QQ \u6B4C\u5355 ID \u6216\u5206\u4EAB\u94FE\u63A5",
      "qq.import": "\u5BFC\u5165",
      "url.placeholder": "\u7C98\u8D34\u97F3\u9891\u76F4\u94FE\uFF08\u6BCF\u884C\u4E00\u6761\uFF09\u3001M3U \u6216 JSON \u6570\u7EC4 {title, artist, url}",
      "url.import": "\u52A0\u5165\u961F\u5217",
      "url.empty": "\u672A\u8BC6\u522B\u5230\u53EF\u64AD\u653E\u94FE\u63A5",
      "lrc.placeholder": "\u4E3A\u5F53\u524D\u6B4C\u66F2\u7C98\u8D34 LRC \u6B4C\u8BCD\u2026",
      "lrc.apply": "\u5E94\u7528\u6B4C\u8BCD",
      "queue.empty": "\u961F\u5217\u4E3A\u7A7A \u2014 \u5BFC\u5165\u672C\u5730\u6587\u4EF6\u6216\u6B4C\u5355",
      "queue.clear": "\u6E05\u7A7A",
      "queue.remove": "\u5220\u9664",
      "queue.up": "\u4E0A\u79FB\u4E00\u4F4D",
      "queue.down": "\u4E0B\u79FB\u4E00\u4F4D",
      "unavailable": "\u4E0D\u53EF\u64AD",
      "play": "\u64AD\u653E",
      "pause": "\u6682\u505C",
      "prev": "\u4E0A\u4E00\u66F2",
      "next": "\u4E0B\u4E00\u66F2",
      "volume": "\u97F3\u91CF",
      "progress": "\u8FDB\u5EA6",
      "lyrics.empty": "\u6682\u65E0\u6B4C\u8BCD \u2014 \u672C\u5730\u6587\u4EF6\u53EF\u914D\u5BF9\u540C\u540D .lrc\uFF0C\u6216\u5728\u4E0B\u65B9\u7C98\u8D34 LRC\uFF1BQQ \u6B4C\u66F2\u81EA\u52A8\u83B7\u53D6",
      "error.autoplay": "\u6D4F\u89C8\u5668\u62E6\u622A\u4E86\u81EA\u52A8\u64AD\u653E\uFF0C\u8BF7\u70B9\u51FB\u64AD\u653E",
      "error.network": "\u64AD\u653E/\u7F51\u7EDC\u9519\u8BEF",
      "error.qqSkip": "VIP \u6216\u6682\u4E0D\u53EF\u64AD\uFF0C\u5DF2\u8DF3\u8FC7",
      "error.noUrl": "\u65E0\u64AD\u653E\u5730\u5740",
      "local.artist": "\u672C\u5730\u6587\u4EF6",
      "playmode.order": "\u987A\u5E8F\u64AD\u653E",
      "playmode.single": "\u5355\u66F2\u5FAA\u73AF",
      "playmode.loop": "\u6B4C\u5355\u5FAA\u73AF",
      "playmode.shuffle": "\u6B4C\u5355\u968F\u673A"
    }
  };
  function isZhLocale(ctx) {
    const locale = ctx?.get?.("locale");
    const snap = locale?.getSnapshot?.() ?? locale?.getLocale?.();
    const cur = snap?.current ?? snap?.locale ?? snap?.id ?? snap;
    const id = typeof cur === "string" ? cur : cur?.id ?? cur?.tag ?? cur?.locale;
    return typeof id === "string" ? id.toLowerCase().startsWith("zh") : true;
  }
  function registerI18n(ctx) {
    const locale = ctx?.get?.("locale");
    if (!locale?.register) return;
    try {
      const disposer = locale.register(NS, { en: DICTS.en, zh: DICTS.zh });
      if (typeof disposer === "function" && ctx?.effect) ctx.effect(() => disposer);
    } catch {
    }
  }
  function useT(ctx) {
    const locale = useMemo(() => ctx?.get?.("locale"), [ctx]);
    const [, setRev] = useState(0);
    useEffect(() => {
      if (!locale?.subscribe) return void 0;
      return locale.subscribe(() => setRev((v) => v + 1));
    }, [locale]);
    return useMemo(() => {
      const bound = locale?.bind?.(NS);
      return (key) => {
        if (typeof bound === "function") {
          const s = bound(key);
          if (typeof s === "string" && s !== key) return s;
        }
        const zh = isZhLocale(ctx);
        return (zh ? DICTS.zh[key] : DICTS.en[key]) ?? DICTS.en[key] ?? DICTS.zh[key] ?? key;
      };
    }, [locale, ctx]);
  }

  // src/client/styles.ts
  var CSS = `
.mp-card { position: fixed; z-index: 30; width: 304px; box-sizing: border-box;
  background: var(--dsw-alias-bg-overlay); border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 12px; box-shadow: 0 8px 24px rgba(0,0,0,.16);
  color: var(--dsw-alias-label-primary); font-size: 13px; }
.mp-card-head { display: flex; align-items: center; gap: 6px; padding: 8px 10px 4px;
  cursor: grab; touch-action: none; user-select: none; }
.mp-card-head:active { cursor: grabbing; }
.mp-card-title { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis;
  white-space: nowrap; font-weight: 600; }
.mp-card-lyrics { padding: 2px 12px 8px; display: flex; flex-direction: column; gap: 2px; }
.mp-card-line { min-height: 16px; font-size: 12px; line-height: 16px; text-align: center;
  color: var(--dsw-alias-label-tertiary); overflow: hidden; text-overflow: ellipsis;
  white-space: nowrap; transition: color .15s ease; }
.mp-card-line-active { color: var(--dsw-alias-brand-primary); font-weight: 600; }
.mp-icon-btn { display: inline-flex; align-items: center; justify-content: center;
  width: 24px; height: 24px; flex: none; padding: 0; border: none; border-radius: 6px;
  background: transparent; color: var(--dsw-alias-label-secondary); cursor: pointer; }
.mp-icon-btn:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.mp-btn { display: inline-flex; align-items: center; gap: 4px; padding: 5px 10px;
  border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px;
  background: var(--dsw-alias-button-tool-bar-fill); color: var(--dsw-alias-label-primary);
  font-size: 12px; font-family: inherit; cursor: pointer; }
.mp-btn:hover { background: var(--dsw-alias-button-tool-bar-hover); }
.mp-btn:disabled { opacity: .5; cursor: default; }
.mp-btn-primary { color: var(--dsw-alias-brand-primary); border-color: var(--dsw-alias-brand-primary); }
.mp-controls { display: flex; flex-direction: column; gap: 6px; padding: 4px 12px 8px; }
.mp-controls-compact { padding: 2px 10px 4px; }
.mp-transport { display: flex; align-items: center; justify-content: center; gap: 10px; }
.mp-transport .mp-icon-btn { width: 30px; height: 30px; }
.mp-transport .mp-btn-primary { width: 36px; height: 36px; border-radius: 50%; justify-content: center; padding: 0; }
.mp-progress { display: flex; align-items: center; gap: 8px; }
.mp-time { font-size: 11px; color: var(--dsw-alias-label-tertiary);
  font-variant-numeric: tabular-nums; flex: none; }
.mp-range { flex: 1; min-width: 0; accent-color: var(--dsw-alias-brand-primary); height: 14px; margin: 0; }
.mp-volume { display: flex; align-items: center; gap: 8px; color: var(--dsw-alias-label-secondary); }
.mp-volume .mp-range { max-width: 120px; }
.mp-panel { box-sizing: border-box; height: 100%; display: flex; flex-direction: column; gap: 10px;
  padding: var(--dsh-frame-top-clearance, 48px) 24px 16px;
  background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary);
  overflow: hidden; font-size: 13px; }
.mp-panel-head { display: flex; align-items: center; gap: 12px; }
.mp-panel-head h2 { margin: 0; font-size: 16px; flex: 1; }
.mp-import-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.mp-input { padding: 5px 8px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px;
  background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary);
  font-size: 12px; font-family: inherit; }
.mp-qq-input { flex: 1; min-width: 160px; }
.mp-msg { color: var(--dsw-alias-label-secondary); font-size: 12px; }
.mp-error { color: var(--dsw-alias-state-error-primary); font-size: 12px; }
.mp-url-box, .mp-lrc-box { display: flex; gap: 8px; align-items: flex-start; }
.mp-textarea { flex: 1; min-height: 56px; max-height: 120px; resize: vertical; padding: 6px 8px;
  border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px;
  background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary);
  font-size: 12px; font-family: inherit; box-sizing: border-box; }
.mp-lrc-input { min-height: 40px; }
.mp-body { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(240px, 340px) 1fr; gap: 16px; }
.mp-queue { overflow-y: auto; border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px;
  background: var(--dsw-alias-bg-layer-1); padding: 4px; }
.mp-track { display: flex; align-items: center; gap: 8px; padding: 7px 10px; border-radius: 8px; cursor: pointer; }
.mp-track:hover { background: var(--dsw-alias-interactive-bg-hover); }
.mp-track-active { background: var(--dsw-alias-interactive-bg-active); }
.mp-track-active .mp-track-title { color: var(--dsw-alias-brand-primary); font-weight: 600; }
.mp-track-state { width: 12px; flex: none; color: var(--dsw-alias-brand-primary); font-size: 10px; }
.mp-track-title { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.mp-track-artist { flex: none; max-width: 40%; overflow: hidden; text-overflow: ellipsis;
  white-space: nowrap; color: var(--dsw-alias-label-tertiary); font-size: 12px; }
.mp-track-unavailable { flex: none; color: var(--dsw-alias-state-warn-primary); font-size: 11px; }
.mp-empty, .mp-lyrics-empty { padding: 16px; color: var(--dsw-alias-label-tertiary); font-size: 12px; text-align: center; }
.mp-right { display: flex; flex-direction: column; gap: 8px; min-height: 0; }
.mp-right .mp-controls { padding: 4px 0; }
.mp-lyrics { flex: 1; min-height: 80px; overflow-y: auto; scroll-behavior: smooth;
  border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px;
  background: var(--dsw-alias-bg-layer-1); padding: 8px 0; }
.mp-line { margin: 0; padding: 5px 16px; color: var(--dsw-alias-label-tertiary);
  cursor: pointer; transition: color .15s ease; line-height: 1.5; }
.mp-line:hover { color: var(--dsw-alias-label-secondary); }
.mp-line-active { color: var(--dsw-alias-brand-primary); font-weight: 600; }
.mp-nav-icon { display: inline-flex; align-items: center; justify-content: center; cursor: pointer; color: inherit; }
.mp-queue::-webkit-scrollbar, .mp-lyrics::-webkit-scrollbar { width: 8px; }
.mp-queue::-webkit-scrollbar-thumb, .mp-lyrics::-webkit-scrollbar-thumb {
  background: var(--dsw-alias-scrollbar-bg-l2); border-radius: 4px; }
@media (max-width: 900px) {
  .mp-body { grid-template-columns: 1fr; grid-template-rows: minmax(120px, 30%) 1fr; }
}
/* ---- bottom dock bar ---- */
.mp-bottom { box-sizing: border-box; display: grid; align-items: center;
  grid-template-columns: minmax(300px, 420px) 1fr auto; gap: 20px;
  height: 88px; padding: 8px 20px;
  background: var(--dsw-alias-bg-layer-1); border-top: 1px solid var(--dsw-alias-border-l2);
  color: var(--dsw-alias-label-primary); font-size: 13px; }
.mp-bottom-left { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.mp-bottom-meta { display: flex; align-items: baseline; gap: 8px; min-width: 0; }
.mp-bottom-title { font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.mp-bottom-artist { flex: none; max-width: 45%; color: var(--dsw-alias-label-tertiary);
  font-size: 12px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.mp-bottom-row { display: flex; align-items: center; gap: 10px; }
.mp-bottom-row .mp-icon-btn { width: 26px; height: 26px; }
.mp-bottom-row .mp-btn-primary { width: 30px; height: 30px; border-radius: 50%; justify-content: center; padding: 0; flex: none; }
.mp-bottom-progress { display: flex; align-items: center; gap: 8px; flex: 1; min-width: 0; }
.mp-bottom-lyrics { display: grid; grid-template-columns: 1fr 1.2fr 1fr; gap: 16px;
  align-items: center; min-width: 0; height: 100%; }
.mp-bottom-line { overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  text-align: center; color: var(--dsw-alias-label-tertiary); font-size: 13px;
  transition: color .15s ease; }
.mp-bottom-cur { color: var(--dsw-alias-brand-primary); font-weight: 600; font-size: 15px; }
.mp-bottom-side { display: flex; align-items: center; gap: 6px; }
.mp-bottom-vol { display: flex; align-items: center; gap: 6px; color: var(--dsw-alias-label-secondary); }
.mp-bottom-vol .mp-range { width: 80px; }
@media (max-width: 760px) {
  .mp-bottom { grid-template-columns: 1fr auto; height: auto; }
  .mp-bottom-lyrics { grid-column: 1 / -1; order: 3; height: 24px; }
}
/* ---- minimal one-line bottom strip ---- */
.mp-mini { box-sizing: border-box; display: flex; align-items: center; gap: 10px;
  height: 32px; padding: 0 16px; cursor: pointer;
  background: var(--dsw-alias-bg-layer-1); border-top: 1px solid var(--dsw-alias-border-l2);
  color: var(--dsw-alias-label-primary); font-size: 13px; }
.mp-mini-lyrics { flex: 1; min-width: 0; display: grid; grid-template-columns: 1fr 1.2fr 1fr;
  gap: 16px; align-items: center; }
.mp-mini-line { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; text-align: center;
  font-size: 12px; color: var(--dsw-alias-label-tertiary); transition: color .15s ease; }
.mp-mini-cur { color: var(--dsw-alias-brand-primary); font-weight: 600; font-size: 13px; }
.mp-mini .mp-icon-btn { width: 22px; height: 22px; flex: none; }
/* ---- queue context menu + drag reorder ---- */
.mp-menu { position: fixed; z-index: 60; min-width: 136px; padding: 4px;
  background: var(--dsw-alias-bg-overlay); border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 8px; box-shadow: 0 6px 20px rgba(0,0,0,.18); }
.mp-menu-item { display: block; width: 100%; text-align: left; padding: 6px 10px; border: none;
  border-radius: 6px; background: transparent; color: var(--dsw-alias-label-primary);
  font-size: 12px; font-family: inherit; cursor: pointer; }
.mp-menu-item:hover { background: var(--dsw-alias-interactive-bg-hover); }
.mp-menu-item:disabled { opacity: .45; cursor: default; }
.mp-menu-item-danger { color: var(--dsw-alias-state-error-primary); }
.mp-track[draggable="true"] { cursor: grab; }
.mp-track-dragover { box-shadow: inset 0 2px 0 var(--dsw-alias-brand-primary); }
`;

  // src/client/ui.tsx
  function useSnap(engine) {
    return useSyncExternalStore(engine.subscribe, engine.getSnapshot, engine.getSnapshot);
  }
  var PlayIcon = () => /* @__PURE__ */ react_shim_default.createElement("svg", { width: "16", height: "16", viewBox: "0 0 16 16", "aria-hidden": "true" }, /* @__PURE__ */ react_shim_default.createElement("path", { d: "M4 2.5v11l9-5.5z", fill: "currentColor" }));
  var PauseIcon = () => /* @__PURE__ */ react_shim_default.createElement("svg", { width: "16", height: "16", viewBox: "0 0 16 16", "aria-hidden": "true" }, /* @__PURE__ */ react_shim_default.createElement("rect", { x: "3.5", y: "2.5", width: "3", height: "11", rx: "1", fill: "currentColor" }), /* @__PURE__ */ react_shim_default.createElement("rect", { x: "9.5", y: "2.5", width: "3", height: "11", rx: "1", fill: "currentColor" }));
  var PrevIcon = () => /* @__PURE__ */ react_shim_default.createElement("svg", { width: "16", height: "16", viewBox: "0 0 16 16", "aria-hidden": "true" }, /* @__PURE__ */ react_shim_default.createElement("path", { d: "M11.5 2.5v11L4 8z", fill: "currentColor" }), /* @__PURE__ */ react_shim_default.createElement("rect", { x: "2.5", y: "2.5", width: "1.6", height: "11", fill: "currentColor" }));
  var NextIcon = () => /* @__PURE__ */ react_shim_default.createElement("svg", { width: "16", height: "16", viewBox: "0 0 16 16", "aria-hidden": "true" }, /* @__PURE__ */ react_shim_default.createElement("path", { d: "M4.5 2.5v11L12 8z", fill: "currentColor" }), /* @__PURE__ */ react_shim_default.createElement("rect", { x: "11.9", y: "2.5", width: "1.6", height: "11", fill: "currentColor" }));
  var VolumeIcon = () => /* @__PURE__ */ react_shim_default.createElement("svg", { width: "14", height: "14", viewBox: "0 0 16 16", "aria-hidden": "true" }, /* @__PURE__ */ react_shim_default.createElement("path", { d: "M2 6v4h3l4 3V3L5 6z", fill: "currentColor" }), /* @__PURE__ */ react_shim_default.createElement("path", { d: "M11 5.5a3.5 3.5 0 0 1 0 5", stroke: "currentColor", strokeWidth: "1.3", fill: "none", strokeLinecap: "round" }));
  var MusicIcon = () => /* @__PURE__ */ react_shim_default.createElement("svg", { width: "16", height: "16", viewBox: "0 0 16 16", "aria-hidden": "true" }, /* @__PURE__ */ react_shim_default.createElement("path", { d: "M6 12.5V4l7-1.3v8", stroke: "currentColor", strokeWidth: "1.4", fill: "none", strokeLinecap: "round", strokeLinejoin: "round" }), /* @__PURE__ */ react_shim_default.createElement("circle", { cx: "4.4", cy: "12.5", r: "1.9", fill: "currentColor" }), /* @__PURE__ */ react_shim_default.createElement("circle", { cx: "11.4", cy: "10.7", r: "1.9", fill: "currentColor" }));
  var PanelIcon = () => /* @__PURE__ */ react_shim_default.createElement("svg", { width: "14", height: "14", viewBox: "0 0 16 16", "aria-hidden": "true" }, /* @__PURE__ */ react_shim_default.createElement("rect", { x: "2", y: "2.5", width: "12", height: "11", rx: "1.5", stroke: "currentColor", strokeWidth: "1.3", fill: "none" }), /* @__PURE__ */ react_shim_default.createElement("rect", { x: "9.5", y: "2.5", width: "4.5", height: "11", fill: "currentColor", opacity: "0.55" }));
  var FloatIcon = () => /* @__PURE__ */ react_shim_default.createElement("svg", { width: "14", height: "14", viewBox: "0 0 16 16", "aria-hidden": "true" }, /* @__PURE__ */ react_shim_default.createElement("rect", { x: "2", y: "2.5", width: "12", height: "11", rx: "1.5", stroke: "currentColor", strokeWidth: "1.3", fill: "none" }), /* @__PURE__ */ react_shim_default.createElement("rect", { x: "7", y: "7", width: "7", height: "6.5", rx: "1", fill: "currentColor", opacity: "0.7" }));
  var BottomIcon = () => /* @__PURE__ */ react_shim_default.createElement("svg", { width: "14", height: "14", viewBox: "0 0 16 16", "aria-hidden": "true" }, /* @__PURE__ */ react_shim_default.createElement("rect", { x: "2", y: "2.5", width: "12", height: "11", rx: "1.5", stroke: "currentColor", strokeWidth: "1.3", fill: "none" }), /* @__PURE__ */ react_shim_default.createElement("rect", { x: "2", y: "10", width: "12", height: "3.5", rx: "1", fill: "currentColor", opacity: "0.7" }));
  var MinimizeIcon = () => /* @__PURE__ */ react_shim_default.createElement("svg", { width: "14", height: "14", viewBox: "0 0 16 16", "aria-hidden": "true" }, /* @__PURE__ */ react_shim_default.createElement("rect", { x: "2.5", y: "11", width: "11", height: "2", rx: "1", fill: "currentColor" }), /* @__PURE__ */ react_shim_default.createElement("path", { d: "M8 3v5M5.5 6L8 8.5 10.5 6", stroke: "currentColor", strokeWidth: "1.3", fill: "none", strokeLinecap: "round", strokeLinejoin: "round" }));
  var OrderIcon = () => /* @__PURE__ */ react_shim_default.createElement("svg", { width: "14", height: "14", viewBox: "0 0 16 16", "aria-hidden": "true" }, /* @__PURE__ */ react_shim_default.createElement("path", { d: "M2.5 4h11M2.5 8h11M2.5 12h7", stroke: "currentColor", strokeWidth: "1.4", strokeLinecap: "round", fill: "none" }), /* @__PURE__ */ react_shim_default.createElement("path", { d: "M11 10.2l2.2 1.8-2.2 1.8", stroke: "currentColor", strokeWidth: "1.4", fill: "none", strokeLinecap: "round", strokeLinejoin: "round" }));
  var SingleIcon = () => /* @__PURE__ */ react_shim_default.createElement("svg", { width: "14", height: "14", viewBox: "0 0 16 16", "aria-hidden": "true" }, /* @__PURE__ */ react_shim_default.createElement("path", { d: "M12.5 8a4.5 4.5 0 1 1-1.5-3.35", stroke: "currentColor", strokeWidth: "1.4", fill: "none", strokeLinecap: "round" }), /* @__PURE__ */ react_shim_default.createElement("path", { d: "M12.7 2.4v2.4h-2.4", stroke: "currentColor", strokeWidth: "1.4", fill: "none", strokeLinecap: "round", strokeLinejoin: "round" }), /* @__PURE__ */ react_shim_default.createElement("text", { x: "8", y: "10.6", fontSize: "6.5", textAnchor: "middle", fill: "currentColor" }, "1"));
  var LoopIcon = () => /* @__PURE__ */ react_shim_default.createElement("svg", { width: "14", height: "14", viewBox: "0 0 16 16", "aria-hidden": "true" }, /* @__PURE__ */ react_shim_default.createElement("path", { d: "M12.5 8a4.5 4.5 0 1 1-1.5-3.35", stroke: "currentColor", strokeWidth: "1.4", fill: "none", strokeLinecap: "round" }), /* @__PURE__ */ react_shim_default.createElement("path", { d: "M12.7 2.4v2.4h-2.4", stroke: "currentColor", strokeWidth: "1.4", fill: "none", strokeLinecap: "round", strokeLinejoin: "round" }));
  var ShuffleIcon = () => /* @__PURE__ */ react_shim_default.createElement("svg", { width: "14", height: "14", viewBox: "0 0 16 16", "aria-hidden": "true" }, /* @__PURE__ */ react_shim_default.createElement("path", { d: "M2.5 4.5h2.6l6 7h2.4M2.5 11.5h2.6l1.7-2M9.2 6.5l1.7-2h2.4", stroke: "currentColor", strokeWidth: "1.4", fill: "none", strokeLinecap: "round", strokeLinejoin: "round" }), /* @__PURE__ */ react_shim_default.createElement("path", { d: "M11.4 2.6l2.1 1.9-2.1 1.9M11.4 9.6l2.1 1.9-2.1 1.9", stroke: "currentColor", strokeWidth: "1.4", fill: "none", strokeLinecap: "round", strokeLinejoin: "round" }));
  function PlayModeButton({ engine, snap, t }) {
    const mode = snap.playMode;
    const Icon = mode === "single" ? SingleIcon : mode === "loop" ? LoopIcon : mode === "shuffle" ? ShuffleIcon : OrderIcon;
    const label = t(`playmode.${mode}`);
    return /* @__PURE__ */ react_shim_default.createElement("button", { type: "button", className: "mp-icon-btn", title: label, "aria-label": label, onClick: () => engine.cyclePlayMode() }, /* @__PURE__ */ react_shim_default.createElement(Icon, null));
  }
  function Controls({ engine, snap, t, compact }) {
    const dur = snap.duration || 0;
    return /* @__PURE__ */ react_shim_default.createElement("div", { className: compact ? "mp-controls mp-controls-compact" : "mp-controls" }, /* @__PURE__ */ react_shim_default.createElement("div", { className: "mp-progress" }, /* @__PURE__ */ react_shim_default.createElement("span", { className: "mp-time" }, fmtTime(snap.time)), /* @__PURE__ */ react_shim_default.createElement(
      "input",
      {
        className: "mp-range",
        type: "range",
        min: 0,
        max: dur || 0,
        step: 0.1,
        value: Math.min(snap.time, dur || 0),
        disabled: !dur,
        "aria-label": t("progress"),
        onChange: (e) => engine.seek(Number(e.target.value))
      }
    ), /* @__PURE__ */ react_shim_default.createElement("span", { className: "mp-time" }, fmtTime(dur))), /* @__PURE__ */ react_shim_default.createElement("div", { className: "mp-transport" }, /* @__PURE__ */ react_shim_default.createElement("button", { type: "button", className: "mp-icon-btn", title: t("prev"), "aria-label": t("prev"), onClick: () => engine.prev() }, /* @__PURE__ */ react_shim_default.createElement(PrevIcon, null)), /* @__PURE__ */ react_shim_default.createElement("button", { type: "button", className: "mp-btn mp-btn-primary", title: snap.playing ? t("pause") : t("play"), "aria-label": snap.playing ? t("pause") : t("play"), onClick: () => engine.toggle() }, snap.playing ? /* @__PURE__ */ react_shim_default.createElement(PauseIcon, null) : /* @__PURE__ */ react_shim_default.createElement(PlayIcon, null)), /* @__PURE__ */ react_shim_default.createElement("button", { type: "button", className: "mp-icon-btn", title: t("next"), "aria-label": t("next"), onClick: () => engine.next() }, /* @__PURE__ */ react_shim_default.createElement(NextIcon, null)), /* @__PURE__ */ react_shim_default.createElement(PlayModeButton, { engine, snap, t }), !compact && /* @__PURE__ */ react_shim_default.createElement("span", { className: "mp-volume" }, /* @__PURE__ */ react_shim_default.createElement(VolumeIcon, null), /* @__PURE__ */ react_shim_default.createElement("input", { className: "mp-range", type: "range", min: 0, max: 1, step: 0.01, value: snap.volume, "aria-label": t("volume"), onChange: (e) => engine.setVolume(Number(e.target.value)) }))));
  }
  function Lyrics({ engine, snap, t }) {
    const boxRef = useRef(null);
    const lastRef = useRef(-1);
    react_shim_default.useEffect(() => {
      if (snap.lineIndex === lastRef.current) return;
      lastRef.current = snap.lineIndex;
      const box = boxRef.current;
      if (!box || snap.lineIndex < 0) return;
      const el = box.children[snap.lineIndex];
      if (el) box.scrollTop = el.offsetTop - box.clientHeight / 2 + el.clientHeight / 2;
    }, [snap.lineIndex]);
    if (!snap.lines.length) return /* @__PURE__ */ react_shim_default.createElement("div", { className: "mp-lyrics-empty" }, t("lyrics.empty"));
    return /* @__PURE__ */ react_shim_default.createElement("div", { className: "mp-lyrics", ref: boxRef }, snap.lines.map((l, i) => /* @__PURE__ */ react_shim_default.createElement("p", { key: i, className: i === snap.lineIndex ? "mp-line mp-line-active" : "mp-line", onClick: () => engine.seek(l.t / 1e3) }, l.text)));
  }
  function FloatingCard({ engine, ctx }) {
    const snap = useSnap(engine);
    const t = useT(ctx);
    const drag = useRef(null);
    if (snap.mode !== "floating") return null;
    const track = snap.queue[snap.index];
    const title = track ? `${track.title}${track.artist ? " \u2014 " + track.artist : ""}` : t("panel.title");
    const lyricCenter = snap.lineIndex;
    const lyricLen = snap.lines.length;
    const lyricRows = [lyricCenter - 1, lyricCenter, lyricCenter + 1];
    function down(e) {
      if (e.target.closest("button")) return;
      drag.current = { dx: e.clientX - snap.floatPos.x, dy: e.clientY - snap.floatPos.y };
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    function move(e) {
      if (!drag.current) return;
      engine.setFloatPos({ x: e.clientX - drag.current.dx, y: e.clientY - drag.current.dy });
    }
    function up(e) {
      drag.current = null;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
      }
    }
    function toSidebar() {
      engine.setMode("sidebar");
      ctx?.get?.("layout")?.selectPanel?.("music-player");
    }
    function toBottom() {
      engine.setMode("bottom");
      ctx?.get?.("layout")?.selectPanel?.(null);
    }
    return /* @__PURE__ */ react_shim_default.createElement("div", { className: "mp-card", style: { left: snap.floatPos.x, top: snap.floatPos.y } }, /* @__PURE__ */ react_shim_default.createElement("style", null, CSS), /* @__PURE__ */ react_shim_default.createElement("div", { className: "mp-card-head", onPointerDown: down, onPointerMove: move, onPointerUp: up, onPointerCancel: up }, /* @__PURE__ */ react_shim_default.createElement(MusicIcon, null), /* @__PURE__ */ react_shim_default.createElement("span", { className: "mp-card-title", title }, title), /* @__PURE__ */ react_shim_default.createElement("button", { type: "button", className: "mp-icon-btn", title: t("mode.sidebar"), "aria-label": t("mode.sidebar"), onClick: toSidebar }, /* @__PURE__ */ react_shim_default.createElement(PanelIcon, null)), /* @__PURE__ */ react_shim_default.createElement("button", { type: "button", className: "mp-icon-btn", title: t("mode.bottom"), "aria-label": t("mode.bottom"), onClick: toBottom }, /* @__PURE__ */ react_shim_default.createElement(BottomIcon, null))), /* @__PURE__ */ react_shim_default.createElement(Controls, { engine, snap, t, compact: true }), /* @__PURE__ */ react_shim_default.createElement("div", { className: "mp-card-lyrics" }, lyricLen === 0 ? /* @__PURE__ */ react_shim_default.createElement("div", { className: "mp-card-line mp-card-line-active" }, snap.error ? t(snap.error) : "\u266A") : lyricRows.map((i, k) => /* @__PURE__ */ react_shim_default.createElement("div", { key: k, className: i === lyricCenter && i >= 0 ? "mp-card-line mp-card-line-active" : "mp-card-line" }, i >= 0 && i < lyricLen ? snap.lines[i].text : ""))));
  }
  function PlayerPanel({ engine, ctx }) {
    const snap = useSnap(engine);
    const t = useT(ctx);
    const fileRef = useRef(null);
    const [qqInput, setQqInput] = useState("");
    const [qqBusy, setQqBusy] = useState(false);
    const [showUrl, setShowUrl] = useState(false);
    const [urlText, setUrlText] = useState("");
    const [lrcText, setLrcText] = useState("");
    const [msg, setMsg] = useState(null);
    const [menu, setMenu] = useState(null);
    const [dragIndex, setDragIndex] = useState(null);
    const [dropIndex, setDropIndex] = useState(null);
    react_shim_default.useEffect(() => {
      if (!menu) return void 0;
      const close = () => setMenu(null);
      const onKey = (e) => {
        if (e.key === "Escape") setMenu(null);
      };
      document.addEventListener("mousedown", close);
      document.addEventListener("keydown", onKey);
      window.addEventListener("resize", close);
      return () => {
        document.removeEventListener("mousedown", close);
        document.removeEventListener("keydown", onKey);
        window.removeEventListener("resize", close);
      };
    }, [menu]);
    async function onFiles(e) {
      const files = Array.from(e.target.files || []);
      e.target.value = "";
      if (!files.length) return;
      const tracks = await importLocalFiles(files, t("local.artist"));
      if (tracks.length) {
        engine.addTracks(tracks);
        setMsg(null);
      } else setMsg(t("url.empty"));
    }
    async function importQQ() {
      if (!qqInput.trim() || qqBusy) return;
      setQqBusy(true);
      setMsg(null);
      try {
        const { name, tracks } = await fetchQQPlaylist(qqInput);
        if (!tracks.length) {
          setMsg(t("url.empty"));
          return;
        }
        engine.addTracks(tracks);
        setMsg(`${name || "QQ"} \xB7 ${tracks.length}`);
        setQqInput("");
      } catch (err) {
        setMsg(String(err?.message || err));
      } finally {
        setQqBusy(false);
      }
    }
    function importUrl() {
      const tracks = parseUrlPlaylist(urlText);
      if (!tracks.length) {
        setMsg(t("url.empty"));
        return;
      }
      engine.addTracks(tracks);
      setUrlText("");
      setShowUrl(false);
      setMsg(null);
    }
    function toFloating() {
      engine.setMode("floating");
      ctx?.get?.("layout")?.selectPanel?.(null);
    }
    function toBottom() {
      engine.setMode("bottom");
      ctx?.get?.("layout")?.selectPanel?.(null);
    }
    function toMini() {
      engine.setMode("mini");
      ctx?.get?.("layout")?.selectPanel?.(null);
    }
    return /* @__PURE__ */ react_shim_default.createElement("div", { className: "mp-panel" }, /* @__PURE__ */ react_shim_default.createElement("style", null, CSS), /* @__PURE__ */ react_shim_default.createElement("div", { className: "mp-panel-head" }, /* @__PURE__ */ react_shim_default.createElement("h2", null, t("panel.title")), /* @__PURE__ */ react_shim_default.createElement("button", { type: "button", className: "mp-btn", onClick: toFloating }, /* @__PURE__ */ react_shim_default.createElement(FloatIcon, null), t("mode.floating")), /* @__PURE__ */ react_shim_default.createElement("button", { type: "button", className: "mp-btn", onClick: toBottom }, /* @__PURE__ */ react_shim_default.createElement(BottomIcon, null), t("mode.bottom")), /* @__PURE__ */ react_shim_default.createElement("button", { type: "button", className: "mp-btn", onClick: toMini }, /* @__PURE__ */ react_shim_default.createElement(MinimizeIcon, null), t("mode.mini"))), /* @__PURE__ */ react_shim_default.createElement("div", { className: "mp-import-row" }, /* @__PURE__ */ react_shim_default.createElement("input", { ref: fileRef, type: "file", accept: "audio/*,.lrc,.mp3,.m4a,.flac,.ogg,.wav", multiple: true, style: { display: "none" }, onChange: onFiles }), /* @__PURE__ */ react_shim_default.createElement("button", { type: "button", className: "mp-btn", onClick: () => fileRef.current?.click() }, t("import.local")), /* @__PURE__ */ react_shim_default.createElement("button", { type: "button", className: "mp-btn", onClick: () => setShowUrl((v) => !v) }, t("import.url")), /* @__PURE__ */ react_shim_default.createElement("input", { className: "mp-input mp-qq-input", type: "text", value: qqInput, placeholder: t("qq.placeholder"), onChange: (e) => setQqInput(e.target.value), onKeyDown: (e) => {
      if (e.key === "Enter") void importQQ();
    } }), /* @__PURE__ */ react_shim_default.createElement("button", { type: "button", className: "mp-btn mp-btn-primary", disabled: qqBusy || !qqInput.trim(), onClick: () => void importQQ() }, qqBusy ? "\u2026" : t("qq.import")), snap.queue.length > 0 && /* @__PURE__ */ react_shim_default.createElement("button", { type: "button", className: "mp-btn", onClick: () => engine.clearQueue() }, t("queue.clear"))), showUrl && /* @__PURE__ */ react_shim_default.createElement("div", { className: "mp-url-box" }, /* @__PURE__ */ react_shim_default.createElement("textarea", { className: "mp-textarea", value: urlText, placeholder: t("url.placeholder"), onChange: (e) => setUrlText(e.target.value) }), /* @__PURE__ */ react_shim_default.createElement("button", { type: "button", className: "mp-btn mp-btn-primary", onClick: importUrl }, t("url.import"))), msg && /* @__PURE__ */ react_shim_default.createElement("div", { className: "mp-msg" }, msg), snap.error && /* @__PURE__ */ react_shim_default.createElement("div", { className: "mp-error" }, t(snap.error)), menu && /* @__PURE__ */ react_shim_default.createElement(
      "div",
      {
        className: "mp-menu",
        style: { left: Math.min(menu.x, (window.innerWidth || 1280) - 150), top: Math.min(menu.y, (window.innerHeight || 720) - 120) },
        onMouseDown: (e) => e.stopPropagation()
      },
      /* @__PURE__ */ react_shim_default.createElement("button", { type: "button", className: "mp-menu-item", disabled: menu.index <= 0, onClick: () => {
        engine.moveUp(menu.index);
        setMenu(null);
      } }, t("queue.up")),
      /* @__PURE__ */ react_shim_default.createElement("button", { type: "button", className: "mp-menu-item", disabled: menu.index >= snap.queue.length - 1, onClick: () => {
        engine.moveDown(menu.index);
        setMenu(null);
      } }, t("queue.down")),
      /* @__PURE__ */ react_shim_default.createElement("button", { type: "button", className: "mp-menu-item mp-menu-item-danger", onClick: () => {
        engine.removeAt(menu.index);
        setMenu(null);
      } }, t("queue.remove"))
    ), /* @__PURE__ */ react_shim_default.createElement("div", { className: "mp-body" }, /* @__PURE__ */ react_shim_default.createElement("div", { className: "mp-queue" }, snap.queue.length === 0 && /* @__PURE__ */ react_shim_default.createElement("div", { className: "mp-empty" }, t("queue.empty")), snap.queue.map((tr, i) => /* @__PURE__ */ react_shim_default.createElement(
      "div",
      {
        key: tr.id,
        className: (i === snap.index ? "mp-track mp-track-active" : "mp-track") + (dropIndex === i && dragIndex !== null && dragIndex !== i ? " mp-track-dragover" : ""),
        onClick: () => engine.playAt(i),
        onContextMenu: (e) => {
          e.preventDefault();
          setMenu({ x: e.clientX, y: e.clientY, index: i });
        },
        draggable: true,
        onDragStart: (e) => {
          setDragIndex(i);
          e.dataTransfer.setData("text/plain", String(i));
          e.dataTransfer.effectAllowed = "move";
        },
        onDragOver: (e) => {
          e.preventDefault();
          e.dataTransfer.dropEffect = "move";
          if (dropIndex !== i) setDropIndex(i);
        },
        onDragLeave: () => {
          if (dropIndex === i) setDropIndex(null);
        },
        onDrop: (e) => {
          e.preventDefault();
          const from = Number(e.dataTransfer.getData("text/plain"));
          if (Number.isFinite(from)) engine.move(from, i);
          setDragIndex(null);
          setDropIndex(null);
        },
        onDragEnd: () => {
          setDragIndex(null);
          setDropIndex(null);
        }
      },
      /* @__PURE__ */ react_shim_default.createElement("span", { className: "mp-track-state" }, i === snap.index ? snap.playing ? "\u25B6" : "\u275A\u275A" : ""),
      /* @__PURE__ */ react_shim_default.createElement("span", { className: "mp-track-title", title: tr.title }, tr.title),
      snap.unavailable.includes(tr.id) && /* @__PURE__ */ react_shim_default.createElement("span", { className: "mp-track-unavailable" }, t("unavailable")),
      /* @__PURE__ */ react_shim_default.createElement("span", { className: "mp-track-artist", title: tr.artist }, tr.artist)
    ))), /* @__PURE__ */ react_shim_default.createElement("div", { className: "mp-right" }, /* @__PURE__ */ react_shim_default.createElement(Controls, { engine, snap, t }), /* @__PURE__ */ react_shim_default.createElement(Lyrics, { engine, snap, t }), /* @__PURE__ */ react_shim_default.createElement("div", { className: "mp-lrc-box" }, /* @__PURE__ */ react_shim_default.createElement("textarea", { className: "mp-textarea mp-lrc-input", value: lrcText, placeholder: t("lrc.placeholder"), onChange: (e) => setLrcText(e.target.value) }), /* @__PURE__ */ react_shim_default.createElement("button", { type: "button", className: "mp-btn", disabled: !lrcText.trim() || snap.index < 0, onClick: () => {
      engine.applyLrc(lrcText);
      setLrcText("");
    } }, t("lrc.apply"))))));
  }
  function BottomBar({ engine, ctx }) {
    const snap = useSnap(engine);
    const t = useT(ctx);
    if (snap.mode !== "bottom") return null;
    const track = snap.queue[snap.index];
    const title = track ? track.title : t("panel.title");
    const artist = track ? track.artist : "";
    const c = snap.lineIndex;
    const len = snap.lines.length;
    const line = (i) => i >= 0 && i < len ? snap.lines[i].text : "";
    const dur = snap.duration || 0;
    function toFloating() {
      engine.setMode("floating");
    }
    function toMini() {
      engine.setMode("mini");
    }
    function toSidebar() {
      engine.setMode("sidebar");
      ctx?.get?.("layout")?.selectPanel?.("music-player");
    }
    return /* @__PURE__ */ react_shim_default.createElement("div", { className: "mp-bottom" }, /* @__PURE__ */ react_shim_default.createElement("style", null, CSS), /* @__PURE__ */ react_shim_default.createElement("div", { className: "mp-bottom-left" }, /* @__PURE__ */ react_shim_default.createElement("div", { className: "mp-bottom-meta" }, /* @__PURE__ */ react_shim_default.createElement("span", { className: "mp-bottom-title", title }, title), artist && /* @__PURE__ */ react_shim_default.createElement("span", { className: "mp-bottom-artist", title: artist }, artist)), /* @__PURE__ */ react_shim_default.createElement("div", { className: "mp-bottom-row" }, /* @__PURE__ */ react_shim_default.createElement("button", { type: "button", className: "mp-icon-btn", title: t("prev"), "aria-label": t("prev"), onClick: () => engine.prev() }, /* @__PURE__ */ react_shim_default.createElement(PrevIcon, null)), /* @__PURE__ */ react_shim_default.createElement("button", { type: "button", className: "mp-btn mp-btn-primary", title: snap.playing ? t("pause") : t("play"), "aria-label": snap.playing ? t("pause") : t("play"), onClick: () => engine.toggle() }, snap.playing ? /* @__PURE__ */ react_shim_default.createElement(PauseIcon, null) : /* @__PURE__ */ react_shim_default.createElement(PlayIcon, null)), /* @__PURE__ */ react_shim_default.createElement("button", { type: "button", className: "mp-icon-btn", title: t("next"), "aria-label": t("next"), onClick: () => engine.next() }, /* @__PURE__ */ react_shim_default.createElement(NextIcon, null)), /* @__PURE__ */ react_shim_default.createElement(PlayModeButton, { engine, snap, t }), /* @__PURE__ */ react_shim_default.createElement("div", { className: "mp-bottom-progress" }, /* @__PURE__ */ react_shim_default.createElement("span", { className: "mp-time" }, fmtTime(snap.time)), /* @__PURE__ */ react_shim_default.createElement("input", { className: "mp-range", type: "range", min: 0, max: dur || 0, step: 0.1, value: Math.min(snap.time, dur || 0), disabled: !dur, "aria-label": t("progress"), onChange: (e) => engine.seek(Number(e.target.value)) }), /* @__PURE__ */ react_shim_default.createElement("span", { className: "mp-time" }, fmtTime(dur))))), /* @__PURE__ */ react_shim_default.createElement("div", { className: "mp-bottom-lyrics" }, len === 0 ? /* @__PURE__ */ react_shim_default.createElement("div", { className: "mp-bottom-line mp-bottom-cur", style: { gridColumn: "1 / -1" } }, snap.error ? t(snap.error) : "\u266A") : /* @__PURE__ */ react_shim_default.createElement(react_shim_default.Fragment, null, /* @__PURE__ */ react_shim_default.createElement("div", { className: "mp-bottom-line", title: line(c - 1) }, line(c - 1)), /* @__PURE__ */ react_shim_default.createElement("div", { className: "mp-bottom-line mp-bottom-cur", title: line(c) }, line(c)), /* @__PURE__ */ react_shim_default.createElement("div", { className: "mp-bottom-line", title: line(c + 1) }, line(c + 1)))), /* @__PURE__ */ react_shim_default.createElement("div", { className: "mp-bottom-side" }, /* @__PURE__ */ react_shim_default.createElement("span", { className: "mp-bottom-vol" }, /* @__PURE__ */ react_shim_default.createElement(VolumeIcon, null), /* @__PURE__ */ react_shim_default.createElement("input", { className: "mp-range", type: "range", min: 0, max: 1, step: 0.01, value: snap.volume, "aria-label": t("volume"), onChange: (e) => engine.setVolume(Number(e.target.value)) })), /* @__PURE__ */ react_shim_default.createElement("button", { type: "button", className: "mp-icon-btn", title: t("mode.mini"), "aria-label": t("mode.mini"), onClick: toMini }, /* @__PURE__ */ react_shim_default.createElement(MinimizeIcon, null)), /* @__PURE__ */ react_shim_default.createElement("button", { type: "button", className: "mp-icon-btn", title: t("mode.floating"), "aria-label": t("mode.floating"), onClick: toFloating }, /* @__PURE__ */ react_shim_default.createElement(FloatIcon, null)), /* @__PURE__ */ react_shim_default.createElement("button", { type: "button", className: "mp-icon-btn", title: t("mode.sidebar"), "aria-label": t("mode.sidebar"), onClick: toSidebar }, /* @__PURE__ */ react_shim_default.createElement(PanelIcon, null))));
  }
  function MiniBar({ engine, ctx }) {
    const snap = useSnap(engine);
    const t = useT(ctx);
    if (snap.mode !== "mini") return null;
    const c = snap.lineIndex;
    const len = snap.lines.length;
    const track = snap.queue[snap.index];
    const line = (i) => i >= 0 && i < len ? snap.lines[i].text : "";
    function toBottom(e) {
      e.stopPropagation();
      engine.setMode("bottom");
    }
    return /* @__PURE__ */ react_shim_default.createElement("div", { className: "mp-mini", onClick: () => engine.toggle(), title: `${t("play")} / ${t("pause")}` }, /* @__PURE__ */ react_shim_default.createElement("style", null, CSS), len === 0 ? /* @__PURE__ */ react_shim_default.createElement("span", { className: "mp-mini-line mp-mini-cur", style: { flex: 1 } }, snap.error ? t(snap.error) : track ? track.title : "\u266A") : /* @__PURE__ */ react_shim_default.createElement("div", { className: "mp-mini-lyrics" }, /* @__PURE__ */ react_shim_default.createElement("div", { className: "mp-mini-line", title: line(c - 1) }, line(c - 1)), /* @__PURE__ */ react_shim_default.createElement("div", { className: "mp-mini-line mp-mini-cur", title: line(c) }, line(c)), /* @__PURE__ */ react_shim_default.createElement("div", { className: "mp-mini-line", title: line(c + 1) }, line(c + 1))), /* @__PURE__ */ react_shim_default.createElement("button", { type: "button", className: "mp-icon-btn", title: t("mode.bottom"), "aria-label": t("mode.bottom"), onClick: toBottom }, /* @__PURE__ */ react_shim_default.createElement(BottomIcon, null)));
  }
  function BottomDock({ engine, ctx }) {
    const snap = useSnap(engine);
    if (snap.mode === "mini") return /* @__PURE__ */ react_shim_default.createElement(MiniBar, { engine, ctx });
    if (snap.mode === "bottom") return /* @__PURE__ */ react_shim_default.createElement(BottomBar, { engine, ctx });
    return null;
  }
  function NavIcon({ engine, ctx }) {
    function open() {
      engine.setMode("sidebar");
      ctx?.get?.("layout")?.selectPanel?.("music-player");
    }
    return /* @__PURE__ */ react_shim_default.createElement("span", { className: "mp-nav-icon", onClick: open, role: "presentation" }, /* @__PURE__ */ react_shim_default.createElement(MusicIcon, null));
  }

  // src/client/entry.tsx
  var plugin = {
    inject: ["slots"],
    apply(ctx) {
      const engine = createEngine();
      registerI18n(ctx);
      ctx.effect(() => engine.dispose);
      void engine.init();
      const label = (key) => {
        const zh = isZhLocale(ctx);
        return (zh ? DICTS.zh[key] : DICTS.en[key]) ?? DICTS.en[key] ?? key;
      };
      ctx.slots.inject("shell.overlay", () => ctx.slots.register(
        { name: "shell.overlay", id: "music-player", order: 40 },
        () => /* @__PURE__ */ react_shim_default.createElement(FloatingCard, { engine, ctx })
      ));
      ctx.slots.inject("sidebar.panellist", () => ctx.slots.register(
        { name: "sidebar.panellist", id: "music-player", order: 40, label: () => label("nav.music") },
        () => /* @__PURE__ */ react_shim_default.createElement(NavIcon, { engine, ctx })
      ));
      ctx.slots.inject("main", () => ctx.slots.register(
        { name: "main", key: "music-player" },
        () => /* @__PURE__ */ react_shim_default.createElement(PlayerPanel, { engine, ctx })
      ));
      ctx.slots.inject("shell.bottom", () => ctx.slots.register(
        { name: "shell.bottom" },
        () => /* @__PURE__ */ react_shim_default.createElement(BottomDock, { engine, ctx })
      ));
    }
  };
  var entry_default = plugin;
  return __toCommonJS(entry_exports);
})();
return __musicPlayerPlugin.default;
  },
});
