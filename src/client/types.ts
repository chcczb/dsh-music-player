export type TrackSource = 'local' | 'url' | 'qq';

export interface LrcLine {
  /** Start time in milliseconds. */
  t: number;
  text: string;
}

export interface Track {
  id: string;
  title: string;
  artist: string;
  source: TrackSource;
  /** Resolved playback URL (objectURL for local, direct for url, lazily resolved for qq). */
  url?: string;
  /** QQ Music song mid. */
  mid?: string;
  cover?: string | null;
  /** Parsed lyrics. */
  lines?: LrcLine[];
  /** Raw LRC text, persisted so lyrics survive reloads. */
  lrc?: string;
}

export type PlayerMode = 'floating' | 'sidebar' | 'bottom' | 'mini';

export type PlayMode = 'order' | 'single' | 'loop' | 'shuffle';

export interface FloatPos {
  x: number;
  y: number;
}

export interface Snapshot {
  queue: Track[];
  index: number;
  playing: boolean;
  loading: boolean;
  time: number;
  duration: number;
  volume: number;
  mode: PlayerMode;
  playMode: PlayMode;
  lines: LrcLine[];
  lineIndex: number;
  floatPos: FloatPos;
  /** Track ids whose QQ playback URL could not be resolved (VIP/unavailable). */
  unavailable: string[];
  /** i18n key of the last error, or null. */
  error: string | null;
}

export interface StoreDoc {
  version: 1;
  settings: { volume: number; floatPos: FloatPos; mode: PlayerMode; playMode: PlayMode };
  /** Serializable tracks only; local objectURL tracks are session-scoped. */
  queue: Track[];
  index: number;
}