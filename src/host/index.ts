/**
 * Host half of the music-player bundle.
 *
 * Two responsibilities, both exposed as local-guarded same-origin webServer
 * routes (mirroring the floating-clock store pattern):
 *   1. A durable JSON store for settings + the serializable playback queue.
 *   2. A best-effort QQ Music proxy (playlist / playback URL / lyric). The
 *      browser cannot call y.qq.com directly (CORS + Referer checks), so the
 *      Host forwards with the right headers. VIP/paid songs return no URL and
 *      are reported as unavailable; the client degrades gracefully.
 *
 * QQ Music has no official open API; these endpoints are community-documented
 * and may change or stop working. Failure never breaks local/URL playback.
 */
import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { homedir } from 'node:os';
import type { IncomingMessage, ServerResponse } from 'node:http';

const ROUTES = [
  '/plugins/music-player/store',
  '/plugins/music-player/qq/playlist',
  '/plugins/music-player/qq/url',
  '/plugins/music-player/qq/lyric',
];
const MAX_BODY_BYTES = 512 * 1024;
const QQ_HEADERS: Record<string, string> = {
  referer: 'https://y.qq.com/',
  origin: 'https://y.qq.com',
  'user-agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
};

function storeFile(): string {
  const home = process.env.DSH_HOME || join(homedir(), '.dsh');
  return join(home, 'plugin-data', 'music-player', 'store.json');
}

function json(res: ServerResponse, status: number, body: unknown): void {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'content-length': Buffer.byteLength(payload),
  });
  res.end(payload);
}

function bareAddress(address: unknown): string {
  if (typeof address !== 'string') return '';
  const zone = address.indexOf('%');
  const value = zone === -1 ? address : address.slice(0, zone);
  return value.startsWith('::ffff:') ? value.slice('::ffff:'.length) : value;
}

/** Loopback peer + loopback Host header + same-origin Origin guard. */
function localRequestOk(req: IncomingMessage): boolean {
  const peer = bareAddress(req.socket?.remoteAddress);
  if (peer !== '127.0.0.1' && peer !== '::1') return false;
  const host = (req.headers.host as string) || '';
  if (!/^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/.test(host)) return false;
  const origin = req.headers.origin as string | undefined;
  if (origin) {
    try {
      if (new URL(origin).host !== host) return false;
    } catch {
      return false;
    }
  }
  return true;
}

async function readBodyText(req: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  let bytes = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    bytes += buf.length;
    if (bytes > MAX_BODY_BYTES) throw new Error('request body is too large');
    chunks.push(buf);
  }
  return Buffer.concat(chunks).toString('utf8');
}

async function qqFetch(url: string, init?: RequestInit): Promise<any> {
  const res = await fetch(url, {
    ...init,
    headers: { ...QQ_HEADERS, ...(init?.headers as Record<string, string> | undefined) },
    signal: AbortSignal.timeout(15000),
  });
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    // Some endpoints wrap JSON in a callback; strip a trailing/leading wrapper.
    const m = text.match(/^\s*[A-Za-z0-9_]+\(([\s\S]*)\)\s*;?\s*$/);
    if (m) return JSON.parse(m[1]);
    throw new Error(`QQ response was not JSON (HTTP ${res.status})`);
  }
}

function decodeEntities(s: string): string {
  return s
    .replace(/&apos;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

async function handleStore(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (req.method === 'GET') {
    let text: string;
    try {
      text = await readFile(storeFile(), 'utf8');
    } catch (error: any) {
      if (error?.code === 'ENOENT') { json(res, 404, { error: 'not found' }); return; }
      throw error;
    }
    res.writeHead(200, {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'content-length': Buffer.byteLength(text),
    });
    res.end(text);
    return;
  }
  if (req.method === 'PUT') {
    const text = await readBodyText(req);
    let doc: any;
    try { doc = JSON.parse(text); } catch { json(res, 400, { error: 'body must be valid JSON' }); return; }
    if (!doc || typeof doc !== 'object' || Array.isArray(doc)) { json(res, 400, { error: 'document must be a JSON object' }); return; }
    const file = storeFile();
    await mkdir(dirname(file), { recursive: true });
    const tmp = file + '.tmp';
    await writeFile(tmp, JSON.stringify(doc), 'utf8');
    try { await rename(tmp, file); } catch (error) { try { await unlink(tmp); } catch { /* best effort */ } throw error; }
    json(res, 200, { ok: true });
    return;
  }
  json(res, 405, { error: 'method not allowed' });
}

async function handlePlaylist(res: ServerResponse, id: string): Promise<void> {
  if (!/^\d+$/.test(id)) { json(res, 400, { error: 'invalid playlist id' }); return; }
  const url =
    'https://i.y.qq.com/qzone-music/fcg-bin/fcg_ucc_getcdinfo_byids_cp.fcg' +
    `?type=1&json=1&utf8=1&onlysong=0&format=json&platform=yqq.json&new_format=1&disstid=${id}`;
  const data = await qqFetch(url);
  const cd = data?.cdlist?.[0];
  if (!cd) { json(res, 502, { error: 'QQ playlist unavailable (empty response)' }); return; }
  const songs = (cd.songlist || []).map((s: any) => ({
    title: s.songname || s.title || '',
    artist: (s.singer || []).map((x: any) => x.name).join('/'),
    mid: s.songmid || s.mid || '',
    albummid: s.albummid || '',
    cover: s.albummid ? `https://y.qq.com/music/photo_new/T002R300x300M000${s.albummid}.jpg` : null,
  })).filter((s: any) => s.mid);
  json(res, 200, { name: cd.dissname || cd.title || '', songs });
}

async function handleUrl(res: ServerResponse, mid: string): Promise<void> {
  if (!mid) { json(res, 400, { error: 'missing mid' }); return; }
  const guid = String(Math.floor(Math.random() * 1e10)).padStart(10, '0');
  const body = {
    req_0: {
      module: 'vkey.GetVkeyServer',
      method: 'CgiGetVkey',
      param: { guid, songmid: [mid], songtype: [0], uin: '0', loginflag: 1, platform: '20' },
    },
  };
  const data = await qqFetch('https://u.y.qq.com/cgi-bin/musicu.fcg', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  const info = data?.req_0?.data?.midurlinfo?.[0];
  const purl: string = info?.purl || '';
  if (!purl) { json(res, 200, { url: null }); return; }
  const sip: string[] = data?.req_0?.data?.sip || [];
  const url = /^https?:\/\//i.test(purl) ? purl : (sip[0] || 'https://dl.stream.qqmusic.qq.com/') + purl;
  json(res, 200, { url });
}

async function handleLyric(res: ServerResponse, mid: string): Promise<void> {
  if (!mid) { json(res, 400, { error: 'missing mid' }); return; }
  const url =
    'https://i.y.qq.com/lyric/fcgi-bin/fcg_query_lyric_new.fcg' +
    `?songmid=${mid}&format=json&nobase64=1&platform=yqq.json&needNewCode=0`;
  const data = await qqFetch(url);
  const lyric = typeof data?.lyric === 'string' ? decodeEntities(data.lyric) : '';
  json(res, 200, { lyric });
}

async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  try {
    if (!localRequestOk(req)) { json(res, 403, { error: 'local access only' }); return; }
    const u = new URL(req.url || '/', 'http://127.0.0.1');
    switch (u.pathname) {
      case '/plugins/music-player/store': return await handleStore(req, res);
      case '/plugins/music-player/qq/playlist': return await handlePlaylist(res, u.searchParams.get('id') || '');
      case '/plugins/music-player/qq/url': return await handleUrl(res, u.searchParams.get('mid') || '');
      case '/plugins/music-player/qq/lyric': return await handleLyric(res, u.searchParams.get('mid') || '');
      default: json(res, 404, { error: 'not found' });
    }
  } catch (error: any) {
    json(res, 500, { error: error?.message ? String(error.message) : String(error) });
  }
}

export function apply(ctx: any): void {
  ctx.inject(['webServer'], (httpCtx: any) => {
    httpCtx.effect(() => {
      const disposers = ROUTES.map((path) =>
        httpCtx.webServer.register({ kind: 'exact', path, handler }));
      return () => { for (const d of disposers) { try { d(); } catch { /* noop */ } } };
    });
  });
}