import type { LrcLine } from './types';

const TIME_TAG = /\[(\d{1,2}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g;

/** Parse LRC text: multiple timestamps per line, [offset:] tag, sorted output. */
export function parseLrc(text: string): LrcLine[] {
  const out: LrcLine[] = [];
  let offset = 0;
  for (const raw of text.split(/\r?\n/)) {
    const off = raw.match(/^\[offset:\s*(-?\d+)\s*\]/i);
    if (off) {
      offset = Number(off[1]) || 0;
      continue;
    }
    const stamps = [...raw.matchAll(TIME_TAG)];
    const content = raw.replace(TIME_TAG, '').trim();
    if (!stamps.length || !content) continue;
    for (const s of stamps) {
      const frac = s[3] ? Number(s[3].padEnd(3, '0')) : 0;
      const t = (Number(s[1]) * 60 + Number(s[2])) * 1000 + frac - offset;
      out.push({ t: Math.max(0, t), text: content });
    }
  }
  return out.sort((a, b) => a.t - b.t);
}

/** Binary search: index of the last line whose start time <= nowMs, or -1. */
export function activeIndex(lines: LrcLine[], nowMs: number): number {
  let lo = 0;
  let hi = lines.length - 1;
  let ans = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (lines[mid].t <= nowMs) {
      ans = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return ans;
}

export function fmtTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}