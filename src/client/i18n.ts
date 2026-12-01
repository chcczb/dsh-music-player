import { useEffect, useMemo, useState } from 'react';

export const NS = 'music-player';

export const DICTS: Record<'en' | 'zh', Record<string, string>> = {
  en: {
    'nav.music': 'Music',
    'panel.title': 'Music player',
    'mode.floating': 'Floating window',
    'mode.sidebar': 'Sidebar panel',
    'mode.bottom': 'Bottom bar',
    'mode.mini': 'Minimal bar',
    'import.local': 'Import local audio',
    'import.url': 'URL playlist',
    'import.qq': 'QQ playlist',
    'qq.placeholder': 'QQ playlist ID or share link',
    'qq.import': 'Import',
    'url.placeholder': 'Paste direct audio URLs (one per line), M3U, or a JSON array of {title, artist, url}',
    'url.import': 'Add to queue',
    'url.empty': 'No playable URLs found',
    'lrc.placeholder': 'Paste LRC lyrics for the current track…',
    'lrc.apply': 'Apply lyrics',
    'queue.empty': 'Queue is empty — import local files or a playlist',
    'queue.clear': 'Clear',
    'queue.remove': 'Remove',
    'queue.up': 'Move up',
    'queue.down': 'Move down',
    'unavailable': 'unavailable',
    'play': 'Play',
    'pause': 'Pause',
    'prev': 'Previous',
    'next': 'Next',
    'volume': 'Volume',
    'progress': 'Progress',
    'lyrics.empty': 'No lyrics — pair a .lrc with local files, paste LRC below, or play a QQ track',
    'error.autoplay': 'Autoplay was blocked — press play',
    'error.network': 'Playback/network error',
    'error.qqSkip': 'VIP or unavailable — skipped',
    'error.noUrl': 'No playback URL',
    'local.artist': 'Local file',
    'playmode.order': 'Sequential',
    'playmode.single': 'Repeat one',
    'playmode.loop': 'Repeat all',
    'playmode.shuffle': 'Shuffle',
  },
  zh: {
    'nav.music': '音乐',
    'panel.title': '音乐播放器',
    'mode.floating': '悬浮窗模式',
    'mode.sidebar': '侧边栏模式',
    'mode.bottom': '底部栏模式',
    'mode.mini': '迷你栏模式',
    'import.local': '导入本地音频',
    'import.url': '直链歌单',
    'import.qq': 'QQ 歌单',
    'qq.placeholder': 'QQ 歌单 ID 或分享链接',
    'qq.import': '导入',
    'url.placeholder': '粘贴音频直链（每行一条）、M3U 或 JSON 数组 {title, artist, url}',
    'url.import': '加入队列',
    'url.empty': '未识别到可播放链接',
    'lrc.placeholder': '为当前歌曲粘贴 LRC 歌词…',
    'lrc.apply': '应用歌词',
    'queue.empty': '队列为空 — 导入本地文件或歌单',
    'queue.clear': '清空',
    'queue.remove': '删除',
    'queue.up': '上移一位',
    'queue.down': '下移一位',
    'unavailable': '不可播',
    'play': '播放',
    'pause': '暂停',
    'prev': '上一曲',
    'next': '下一曲',
    'volume': '音量',
    'progress': '进度',
    'lyrics.empty': '暂无歌词 — 本地文件可配对同名 .lrc，或在下方粘贴 LRC；QQ 歌曲自动获取',
    'error.autoplay': '浏览器拦截了自动播放，请点击播放',
    'error.network': '播放/网络错误',
    'error.qqSkip': 'VIP 或暂不可播，已跳过',
    'error.noUrl': '无播放地址',
    'local.artist': '本地文件',
    'playmode.order': '顺序播放',
    'playmode.single': '单曲循环',
    'playmode.loop': '歌单循环',
    'playmode.shuffle': '歌单随机',
  },
};

/** Active locale id, tolerating the snapshot shapes the locale service uses. */
export function isZhLocale(ctx: any): boolean {
  const locale = ctx?.get?.('locale');
  const snap = locale?.getSnapshot?.() ?? locale?.getLocale?.();
  const cur = snap?.current ?? snap?.locale ?? snap?.id ?? snap;
  const id = typeof cur === 'string' ? cur : cur?.id ?? cur?.tag ?? cur?.locale;
  return typeof id === 'string' ? id.toLowerCase().startsWith('zh') : true;
}

/** Register the plugin dictionaries once; disposal follows the plugin context. */
export function registerI18n(ctx: any): void {
  const locale = ctx?.get?.('locale');
  if (!locale?.register) return;
  try {
    const disposer = locale.register(NS, { en: DICTS.en, zh: DICTS.zh });
    if (typeof disposer === 'function' && ctx?.effect) ctx.effect(() => disposer);
  } catch {
    // A duplicate registration (HMR) is harmless; bind still resolves.
  }
}

/** Translate helper subscribed to locale changes. */
export function useT(ctx: any): (key: string) => string {
  const locale = useMemo(() => ctx?.get?.('locale'), [ctx]);
  const [, setRev] = useState(0);
  useEffect(() => {
    if (!locale?.subscribe) return undefined;
    return locale.subscribe(() => setRev((v: number) => v + 1));
  }, [locale]);
  return useMemo(() => {
    const bound = locale?.bind?.(NS);
    return (key: string): string => {
      if (typeof bound === 'function') {
        const s = bound(key);
        if (typeof s === 'string' && s !== key) return s;
      }
      const zh = isZhLocale(ctx);
      return (zh ? DICTS.zh[key] : DICTS.en[key]) ?? DICTS.en[key] ?? DICTS.zh[key] ?? key;
    };
  }, [locale, ctx]);
}