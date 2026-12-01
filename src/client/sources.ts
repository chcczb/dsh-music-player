import type { Track } from './types';
import { parseLrc } from './lrc';

const BASE = '/plugins/music-player';
const AUDIO_RE = /\.(mp3|m4a|aac|flac|ogg|oga|wav|webm|opus)$/i;

let seq = 0;
function nextId(prefix: string): string {
  seq += 1;
  return `${prefix}-${Date.now().toString(36)}-${seq}`;
}

/** Import local audio files; pair a same-basename .lrc when present. */
export async function importLocalFiles(files: File[], localArtist: string): Promise<Track[]> {
  const lrcByBase = new Map<string, string>();
  const audio: File[] = [];
  for (const f of files) {
    if (/\.lrc$/i.test(f.name)) {
      lrcByBase.set(f.name.replace(/\.lrc$/i, '').toLowerCase(), await f.text());
    } else if (f.type.startsWith('audio/') || AUDIO_RE.test(f.name)) {
      audio.push(f);
    }
  }
  const tracks: Track[] = [];
  for (const f of audio) {
    const base = f.name.replace(/\.[^.]+$/, '');
    const lrc = lrcByBase.get(base.toLowerCase());
    tracks.push({
      id: nextId('local'),
      title: base,
      artist: localArtist,
      source: 'local',
      url: URL.createObjectURL(f),
      lrc,
      lines: lrc ? parseLrc(lrc) : undefined,
    });
  }
  return tracks;
}

/** Parse a direct-URL playlist: JSON array, M3U, or one URL per line. */
export function parseUrlPlaylist(text: string): Track[] {
  const trimmed = text.trim();
  if (!trimmed) return [];
  // JSON array of {title?, artist?, url, lrc?}
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const data = JSON.parse(trimmed);
      const arr = Array.isArray(data) ? data : [data];
      const out: Track[] = [];
      for (const item of arr) {
        const url = typeof item?.url === 'string' ? item.url : '';
        if (!/^https?:\/\//i.test(url)) continue;
        const lrc = typeof item.lrc === 'string' ? item.lrc : undefined;
        out.push({
          id: nextId('url'),
          title: String(item.title || decodeURIComponent(url.split('/').pop() || url)),
          artist: String(item.artist || ''),
          source: 'url',
          url,
          lrc,
          lines: lrc ? parseLrc(lrc) : undefined,
        });
      }
      if (out.length) return out;
    } catch {
      // fall through to line parsing
    }
  }
  // M3U / plain lines
  const out: Track[] = [];
  let pendingTitle: string | null = null;
  for (const raw of trimmed.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith('#EXTINF:')) {
      const comma = line.indexOf(',');
      pendingTitle = comma >= 0 ? line.slice(comma + 1).trim() : null;
      continue;
    }
    if (line.startsWith('#')) continue;
    if (!/^https?:\/\//i.test(line)) continue;
    const title = pendingTitle || decodeURIComponent(line.split('/').pop() || line);
    out.push({ id: nextId('url'), title, artist: '', source: 'url', url: line });
    pendingTitle = null;
  }
  return out;
}

/** Extract a QQ playlist disstid from a raw id or a share link. */
export function extractDisstid(input: string): string {
  const s = input.trim();
  if (/^\d+$/.test(s)) return s;
  try {
    const u = new URL(s);
    const id = u.searchParams.get('id') || u.searchParams.get('disstid');
    if (id && /^\d+$/.test(id)) return id;
  } catch {
    // not a URL
  }
  const m = s.match(/(?:id|disstid)=(\d+)/);
  if (m) return m[1];
  // Path-style web links: y.qq.com/n/ryqq/playlist/8646948087(.html)
  const p = s.match(/\/playlist(?:Detail)?\/(\d+)/i);
  if (p) return p[1];
  throw new Error('无法识别歌单 ID / Unrecognized playlist id');
}

export interface QQPlaylistResult {
  name: string;
  tracks: Track[];
}

export async function fetchQQPlaylist(idOrLink: string): Promise<QQPlaylistResult> {
  const id = extractDisstid(idOrLink);
  const res = await fetch(`${BASE}/qq/playlist?id=${encodeURIComponent(id)}`);
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.error) throw new Error(data.error || `QQ playlist HTTP ${res.status}`);
  const songs: any[] = Array.isArray(data.songs) ? data.songs : [];
  const tracks: Track[] = songs.map((s) => ({
    id: `qq-${s.mid}`,
    title: String(s.title || ''),
    artist: String(s.artist || ''),
    source: 'qq' as const,
    mid: String(s.mid || ''),
    cover: s.cover || null,
  }));
  return { name: String(data.name || ''), tracks };
}

export async function resolveQQUrl(mid: string): Promise<string | null> {
  try {
    const res = await fetch(`${BASE}/qq/url?mid=${encodeURIComponent(mid)}`);
    if (!res.ok) return null;
    const data = await res.json();
    return typeof data.url === 'string' && data.url ? data.url : null;
  } catch {
    return null;
  }
}

export async function fetchQQLyric(mid: string): Promise<string> {
  try {
    const res = await fetch(`${BASE}/qq/lyric?mid=${encodeURIComponent(mid)}`);
    if (!res.ok) return '';
    const data = await res.json();
    return typeof data.lyric === 'string' ? data.lyric : '';
  } catch {
    return '';
  }
}