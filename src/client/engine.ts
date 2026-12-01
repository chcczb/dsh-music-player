import type { Snapshot, Track, PlayerMode, PlayMode, FloatPos, StoreDoc, LrcLine } from './types';
import { parseLrc, activeIndex } from './lrc';
import { resolveQQUrl, fetchQQLyric } from './sources';

const STORE = '/plugins/music-player/store';

export interface Engine {
  getSnapshot(): Snapshot;
  subscribe(fn: () => void): () => void;
  init(): Promise<void>;
  dispose(): void;
  setQueue(tracks: Track[], startIndex?: number): void;
  addTracks(tracks: Track[]): void;
  clearQueue(): void;
  removeAt(index: number): void;
  move(from: number, to: number): void;
  moveUp(index: number): void;
  moveDown(index: number): void;
  playAt(index: number): void;
  toggle(): void;
  next(): void;
  prev(): void;
  seek(sec: number): void;
  setVolume(v: number): void;
  setMode(mode: PlayerMode): void;
  setPlayMode(mode: PlayMode): void;
  cyclePlayMode(): void;
  setFloatPos(pos: FloatPos): void;
  applyLrc(text: string): void;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

function defaultPos(): FloatPos {
  const w = typeof window !== 'undefined' ? window.innerWidth : 1280;
  return { x: Math.max(8, w - 328), y: 84 };
}

export function createEngine(): Engine {
  const audio = new Audio();
  audio.preload = 'metadata';

  let snap: Snapshot = {
    queue: [], index: -1, playing: false, loading: false,
    time: 0, duration: 0, volume: 0.8, mode: 'floating', playMode: 'loop',
    lines: [], lineIndex: -1, floatPos: defaultPos(),
    unavailable: [], error: null,
  };
  const subs = new Set<() => void>();
  const urlCache = new Map<string, string | null>();
  let disposed = false;
  let saveTimer: number | undefined;
  let loadToken = 0;
  let failStreak = 0;

  function emit(patch: Partial<Snapshot>): void {
    if (disposed) return;
    snap = { ...snap, ...patch };
    subs.forEach((f) => f());
  }

  function current(): Track | undefined {
    return snap.queue[snap.index];
  }

  function updateTrack(id: string, patch: Partial<Track>): void {
    emit({ queue: snap.queue.map((t) => (t.id === id ? { ...t, ...patch } : t)) });
  }

  function markUnavailable(id: string): void {
    if (!snap.unavailable.includes(id)) emit({ unavailable: [...snap.unavailable, id] });
  }

  function scheduleSave(): void {
    if (saveTimer !== undefined) clearTimeout(saveTimer);
    saveTimer = window.setTimeout(() => { void save(); }, 600);
  }

  async function save(): Promise<void> {
    if (disposed) return;
    const persistable = snap.queue.filter((t) => t.source !== 'local');
    const cur = current();
    const persistedIndex = cur ? persistable.findIndex((t) => t.id === cur.id) : -1;
    const doc: StoreDoc = {
      version: 1,
      settings: { volume: snap.volume, floatPos: snap.floatPos, mode: snap.mode, playMode: snap.playMode },
      queue: persistable.map((t) => ({ ...t, url: t.source === 'qq' ? undefined : t.url })),
      index: persistedIndex >= 0 ? persistedIndex : 0,
    };
    try {
      await fetch(STORE, {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(doc),
      });
    } catch {
      // persistence is best-effort
    }
  }

  async function load(i: number, autoplay = true): Promise<void> {
    if (!snap.queue.length || disposed) return;
    const n = snap.queue.length;
    const index = ((i % n) + n) % n;
    const track = snap.queue[index];
    const token = ++loadToken;
    const lines = track.lines ?? (track.lrc ? parseLrc(track.lrc) : []);
    emit({ index, time: 0, duration: 0, lineIndex: -1, lines, loading: true, error: null });

    let url = track.url;
    if (track.source === 'qq' && track.mid) {
      if (urlCache.has(track.mid)) {
        url = urlCache.get(track.mid) ?? undefined;
      } else {
        const resolved = await resolveQQUrl(track.mid);
        urlCache.set(track.mid, resolved);
        url = resolved ?? undefined;
      }
      if (token !== loadToken || disposed) return;
      if (!url) {
        markUnavailable(track.id);
        emit({ loading: false, error: 'error.qqSkip' });
        failStreak += 1;
        if (failStreak < n) void load(index + 1, autoplay);
        return;
      }
      if (!track.lines?.length && !track.lrc) {
        void fetchQQLyric(track.mid).then((lrc) => {
          if (token !== loadToken || disposed || !lrc) return;
          const parsed = parseLrc(lrc);
          updateTrack(track.id, { lrc, lines: parsed });
          emit({ lines: parsed, lineIndex: activeIndex(parsed, audio.currentTime * 1000) });
          scheduleSave();
        });
      }
    }

    if (!url) {
      emit({ loading: false, error: 'error.noUrl' });
      return;
    }
    audio.src = url;
    emit({ loading: false });
    if (autoplay) {
      try {
        await audio.play();
      } catch {
        emit({ error: 'error.autoplay' });
      }
    }
  }

  function pickShuffle(): number {
    const n = snap.queue.length;
    if (n <= 1) return 0;
    let r = snap.index;
    while (r === snap.index) r = Math.floor(Math.random() * n);
    return r;
  }

  /** Auto-advance target on track end; null means stop (sequential reached end). */
  function autoNextIndex(): number | null {
    const n = snap.queue.length;
    if (!n) return null;
    switch (snap.playMode) {
      case 'single': return snap.index;
      case 'order': return snap.index + 1 < n ? snap.index + 1 : null;
      case 'shuffle': return pickShuffle();
      default: return (snap.index + 1) % n;
    }
  }

  audio.addEventListener('playing', () => {
    failStreak = 0;
    emit({ playing: true, error: null });
  });
  audio.addEventListener('pause', () => emit({ playing: false }));
  audio.addEventListener('loadedmetadata', () => {
    emit({ duration: Number.isFinite(audio.duration) ? audio.duration : 0 });
  });
  audio.addEventListener('timeupdate', () => {
    const ms = audio.currentTime * 1000;
    emit({ time: audio.currentTime, lineIndex: activeIndex(snap.lines, ms) });
  });
  audio.addEventListener('ended', () => {
    const ni = autoNextIndex();
    if (ni === null) { emit({ playing: false }); return; }
    void load(ni);
  });
  audio.addEventListener('error', () => {
    const track = current();
    if (track && track.source !== 'local') markUnavailable(track.id);
    emit({ playing: false, error: 'error.network' });
    failStreak += 1;
    if (failStreak < snap.queue.length) void load(snap.index + 1);
  });

  return {
    getSnapshot: () => snap,
    subscribe(fn) {
      subs.add(fn);
      return () => { subs.delete(fn); };
    },
    async init() {
      try {
        const res = await fetch(STORE);
        if (res.ok) {
          const doc = (await res.json()) as StoreDoc;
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
              mode: m === 'sidebar' ? 'sidebar' : m === 'bottom' ? 'bottom' : m === 'mini' ? 'mini' : 'floating',
              playMode: pm === 'order' || pm === 'single' || pm === 'shuffle' ? pm : 'loop',
              queue,
              index,
              lines: [],
            });
          }
        }
      } catch {
        // store unavailable; keep defaults
      }
    },
    dispose() {
      disposed = true;
      if (saveTimer !== undefined) clearTimeout(saveTimer);
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      subs.clear();
    },
    setQueue(tracks, startIndex = 0) {
      failStreak = 0;
      emit({ queue: tracks, unavailable: [] });
      if (tracks.length) void load(clamp(startIndex, 0, tracks.length - 1));
      else { audio.pause(); audio.removeAttribute('src'); emit({ index: -1, playing: false, lines: [], lineIndex: -1 }); }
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
      audio.removeAttribute('src');
      audio.load();
      emit({ queue: [], index: -1, playing: false, lines: [], lineIndex: -1, unavailable: [], time: 0, duration: 0 });
      scheduleSave();
    },
    playAt(index) { failStreak = 0; void load(index); },
    removeAt(index) {
      const q = snap.queue;
      if (index < 0 || index >= q.length) return;
      const wasCurrent = index === snap.index;
      const nq = q.filter((_, i) => i !== index);
      if (!nq.length) {
        audio.pause();
        audio.removeAttribute('src');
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
    moveUp(index) { this.move(index, index - 1); },
    moveDown(index) { this.move(index, index + 1); },
    toggle() {
      if (!snap.queue.length) return;
      if (!audio.src) { void load(snap.index >= 0 ? snap.index : 0); return; }
      if (audio.paused) {
        audio.play().catch(() => emit({ error: 'error.autoplay' }));
      } else {
        audio.pause();
      }
    },
    next() {
      failStreak = 0;
      const n = snap.queue.length;
      if (!n) return;
      void load(snap.playMode === 'shuffle' ? pickShuffle() : (snap.index + 1) % n);
    },
    prev() {
      failStreak = 0;
      const n = snap.queue.length;
      if (!n) return;
      void load(snap.playMode === 'shuffle' ? pickShuffle() : (snap.index - 1 + n) % n);
    },
    seek(sec) {
      if (!Number.isFinite(sec)) return;
      audio.currentTime = clamp(sec, 0, audio.duration || sec);
      emit({ time: audio.currentTime, lineIndex: activeIndex(snap.lines, audio.currentTime * 1000) });
    },
    setVolume(v) {
      const volume = clamp(v, 0, 1);
      audio.volume = volume;
      emit({ volume });
      scheduleSave();
    },
    setMode(mode) { emit({ mode }); scheduleSave(); },
    setPlayMode(playMode) { emit({ playMode }); scheduleSave(); },
    cyclePlayMode() {
      const order: PlayMode[] = ['order', 'single', 'loop', 'shuffle'];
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
      emit({ lines, lineIndex: activeIndex(lines, audio.currentTime * 1000) });
      scheduleSave();
    },
  };
}