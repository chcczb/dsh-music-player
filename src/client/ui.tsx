import React, { useRef, useState, useSyncExternalStore } from 'react';
import type { Engine } from './engine';
import type { Snapshot } from './types';
import { CSS } from './styles';
import { useT } from './i18n';
import { fmtTime } from './lrc';
import { importLocalFiles, parseUrlPlaylist, fetchQQPlaylist } from './sources';

type Ctx = any;

function useSnap(engine: Engine): Snapshot {
  return useSyncExternalStore(engine.subscribe, engine.getSnapshot, engine.getSnapshot);
}

/* ---------- icons ---------- */
const PlayIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5v11l9-5.5z" fill="currentColor" /></svg>
);
const PauseIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><rect x="3.5" y="2.5" width="3" height="11" rx="1" fill="currentColor" /><rect x="9.5" y="2.5" width="3" height="11" rx="1" fill="currentColor" /></svg>
);
const PrevIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M11.5 2.5v11L4 8z" fill="currentColor" /><rect x="2.5" y="2.5" width="1.6" height="11" fill="currentColor" /></svg>
);
const NextIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 2.5v11L12 8z" fill="currentColor" /><rect x="11.9" y="2.5" width="1.6" height="11" fill="currentColor" /></svg>
);
const VolumeIcon = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 6v4h3l4 3V3L5 6z" fill="currentColor" /><path d="M11 5.5a3.5 3.5 0 0 1 0 5" stroke="currentColor" strokeWidth="1.3" fill="none" strokeLinecap="round" /></svg>
);
const MusicIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 12.5V4l7-1.3v8" stroke="currentColor" strokeWidth="1.4" fill="none" strokeLinecap="round" strokeLinejoin="round" /><circle cx="4.4" cy="12.5" r="1.9" fill="currentColor" /><circle cx="11.4" cy="10.7" r="1.9" fill="currentColor" /></svg>
);
const PanelIcon = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="2.5" width="12" height="11" rx="1.5" stroke="currentColor" strokeWidth="1.3" fill="none" /><rect x="9.5" y="2.5" width="4.5" height="11" fill="currentColor" opacity="0.55" /></svg>
);
const FloatIcon = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="2.5" width="12" height="11" rx="1.5" stroke="currentColor" strokeWidth="1.3" fill="none" /><rect x="7" y="7" width="7" height="6.5" rx="1" fill="currentColor" opacity="0.7" /></svg>
);

const BottomIcon = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="2.5" width="12" height="11" rx="1.5" stroke="currentColor" strokeWidth="1.3" fill="none" /><rect x="2" y="10" width="12" height="3.5" rx="1" fill="currentColor" opacity="0.7" /></svg>
);

const MinimizeIcon = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><rect x="2.5" y="11" width="11" height="2" rx="1" fill="currentColor" /><path d="M8 3v5M5.5 6L8 8.5 10.5 6" stroke="currentColor" strokeWidth="1.3" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

const OrderIcon = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 4h11M2.5 8h11M2.5 12h7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" fill="none" /><path d="M11 10.2l2.2 1.8-2.2 1.8" stroke="currentColor" strokeWidth="1.4" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
);
const SingleIcon = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M12.5 8a4.5 4.5 0 1 1-1.5-3.35" stroke="currentColor" strokeWidth="1.4" fill="none" strokeLinecap="round" /><path d="M12.7 2.4v2.4h-2.4" stroke="currentColor" strokeWidth="1.4" fill="none" strokeLinecap="round" strokeLinejoin="round" /><text x="8" y="10.6" fontSize="6.5" textAnchor="middle" fill="currentColor">1</text></svg>
);
const LoopIcon = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M12.5 8a4.5 4.5 0 1 1-1.5-3.35" stroke="currentColor" strokeWidth="1.4" fill="none" strokeLinecap="round" /><path d="M12.7 2.4v2.4h-2.4" stroke="currentColor" strokeWidth="1.4" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
);
const ShuffleIcon = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 4.5h2.6l6 7h2.4M2.5 11.5h2.6l1.7-2M9.2 6.5l1.7-2h2.4" stroke="currentColor" strokeWidth="1.4" fill="none" strokeLinecap="round" strokeLinejoin="round" /><path d="M11.4 2.6l2.1 1.9-2.1 1.9M11.4 9.6l2.1 1.9-2.1 1.9" stroke="currentColor" strokeWidth="1.4" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

function PlayModeButton({ engine, snap, t }: { engine: Engine; snap: Snapshot; t: (k: string) => string }) {
  const mode = snap.playMode;
  const Icon = mode === 'single' ? SingleIcon : mode === 'loop' ? LoopIcon : mode === 'shuffle' ? ShuffleIcon : OrderIcon;
  const label = t(`playmode.${mode}`);
  return (
    <button type="button" className="mp-icon-btn" title={label} aria-label={label} onClick={() => engine.cyclePlayMode()}>
      <Icon />
    </button>
  );
}

/* ---------- shared controls ---------- */
function Controls({ engine, snap, t, compact }: { engine: Engine; snap: Snapshot; t: (k: string) => string; compact?: boolean }) {
  const dur = snap.duration || 0;
  return (
    <div className={compact ? 'mp-controls mp-controls-compact' : 'mp-controls'}>
      <div className="mp-progress">
        <span className="mp-time">{fmtTime(snap.time)}</span>
        <input
          className="mp-range" type="range" min={0} max={dur || 0} step={0.1}
          value={Math.min(snap.time, dur || 0)} disabled={!dur}
          aria-label={t('progress')}
          onChange={(e) => engine.seek(Number(e.target.value))}
        />
        <span className="mp-time">{fmtTime(dur)}</span>
      </div>
      <div className="mp-transport">
        <button type="button" className="mp-icon-btn" title={t('prev')} aria-label={t('prev')} onClick={() => engine.prev()}><PrevIcon /></button>
        <button type="button" className="mp-btn mp-btn-primary" title={snap.playing ? t('pause') : t('play')} aria-label={snap.playing ? t('pause') : t('play')} onClick={() => engine.toggle()}>
          {snap.playing ? <PauseIcon /> : <PlayIcon />}
        </button>
        <button type="button" className="mp-icon-btn" title={t('next')} aria-label={t('next')} onClick={() => engine.next()}><NextIcon /></button>
        <PlayModeButton engine={engine} snap={snap} t={t} />
        {!compact && (
          <span className="mp-volume">
            <VolumeIcon />
            <input className="mp-range" type="range" min={0} max={1} step={0.01} value={snap.volume} aria-label={t('volume')} onChange={(e) => engine.setVolume(Number(e.target.value))} />
          </span>
        )}
      </div>
    </div>
  );
}

/* ---------- lyrics ---------- */
function Lyrics({ engine, snap, t }: { engine: Engine; snap: Snapshot; t: (k: string) => string }) {
  const boxRef = useRef<HTMLDivElement | null>(null);
  const lastRef = useRef(-1);
  React.useEffect(() => {
    if (snap.lineIndex === lastRef.current) return;
    lastRef.current = snap.lineIndex;
    const box = boxRef.current;
    if (!box || snap.lineIndex < 0) return;
    const el = box.children[snap.lineIndex] as HTMLElement | undefined;
    if (el) box.scrollTop = el.offsetTop - box.clientHeight / 2 + el.clientHeight / 2;
  }, [snap.lineIndex]);
  if (!snap.lines.length) return <div className="mp-lyrics-empty">{t('lyrics.empty')}</div>;
  return (
    <div className="mp-lyrics" ref={boxRef}>
      {snap.lines.map((l, i) => (
        <p key={i} className={i === snap.lineIndex ? 'mp-line mp-line-active' : 'mp-line'} onClick={() => engine.seek(l.t / 1000)}>{l.text}</p>
      ))}
    </div>
  );
}

/* ---------- floating card ---------- */
export function FloatingCard({ engine, ctx }: { engine: Engine; ctx: Ctx }) {
  const snap = useSnap(engine);
  const t = useT(ctx);
  const drag = useRef<{ dx: number; dy: number } | null>(null);
  if (snap.mode !== 'floating') return null;
  const track = snap.queue[snap.index];
  const title = track ? `${track.title}${track.artist ? ' — ' + track.artist : ''}` : t('panel.title');
  const lyricCenter = snap.lineIndex;
  const lyricLen = snap.lines.length;
  const lyricRows = [lyricCenter - 1, lyricCenter, lyricCenter + 1];

  function down(e: React.PointerEvent<HTMLDivElement>) {
    if ((e.target as HTMLElement).closest('button')) return;
    drag.current = { dx: e.clientX - snap.floatPos.x, dy: e.clientY - snap.floatPos.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e: React.PointerEvent<HTMLDivElement>) {
    if (!drag.current) return;
    engine.setFloatPos({ x: e.clientX - drag.current.dx, y: e.clientY - drag.current.dy });
  }
  function up(e: React.PointerEvent<HTMLDivElement>) {
    drag.current = null;
    try { e.currentTarget.releasePointerCapture(e.pointerId); } catch { /* noop */ }
  }
  function toSidebar() {
    engine.setMode('sidebar');
    ctx?.get?.('layout')?.selectPanel?.('music-player');
  }
  function toBottom() {
    engine.setMode('bottom');
    ctx?.get?.('layout')?.selectPanel?.(null);
  }

  return (
    <div className="mp-card" style={{ left: snap.floatPos.x, top: snap.floatPos.y }}>
      <style>{CSS}</style>
      <div className="mp-card-head" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <MusicIcon />
        <span className="mp-card-title" title={title}>{title}</span>
        <button type="button" className="mp-icon-btn" title={t('mode.sidebar')} aria-label={t('mode.sidebar')} onClick={toSidebar}><PanelIcon /></button>
        <button type="button" className="mp-icon-btn" title={t('mode.bottom')} aria-label={t('mode.bottom')} onClick={toBottom}><BottomIcon /></button>
      </div>
      <Controls engine={engine} snap={snap} t={t} compact />
      <div className="mp-card-lyrics">
        {lyricLen === 0
          ? <div className="mp-card-line mp-card-line-active">{snap.error ? t(snap.error) : '♪'}</div>
          : lyricRows.map((i, k) => (
              <div key={k} className={i === lyricCenter && i >= 0 ? 'mp-card-line mp-card-line-active' : 'mp-card-line'}>
                {i >= 0 && i < lyricLen ? snap.lines[i].text : ''}
              </div>
            ))}
      </div>
    </div>
  );
}

/* ---------- sidebar panel ---------- */
export function PlayerPanel({ engine, ctx }: { engine: Engine; ctx: Ctx }) {
  const snap = useSnap(engine);
  const t = useT(ctx);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [qqInput, setQqInput] = useState('');
  const [qqBusy, setQqBusy] = useState(false);
  const [showUrl, setShowUrl] = useState(false);
  const [urlText, setUrlText] = useState('');
  const [lrcText, setLrcText] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [menu, setMenu] = useState<{ x: number; y: number; index: number } | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);

  React.useEffect(() => {
    if (!menu) return undefined;
    const close = () => setMenu(null);
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenu(null); };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', close);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', close);
    };
  }, [menu]);

  async function onFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    const tracks = await importLocalFiles(files, t('local.artist'));
    if (tracks.length) { engine.addTracks(tracks); setMsg(null); }
    else setMsg(t('url.empty'));
  }
  async function importQQ() {
    if (!qqInput.trim() || qqBusy) return;
    setQqBusy(true); setMsg(null);
    try {
      const { name, tracks } = await fetchQQPlaylist(qqInput);
      if (!tracks.length) { setMsg(t('url.empty')); return; }
      engine.addTracks(tracks);
      setMsg(`${name || 'QQ'} · ${tracks.length}`);
      setQqInput('');
    } catch (err: any) {
      setMsg(String(err?.message || err));
    } finally {
      setQqBusy(false);
    }
  }
  function importUrl() {
    const tracks = parseUrlPlaylist(urlText);
    if (!tracks.length) { setMsg(t('url.empty')); return; }
    engine.addTracks(tracks);
    setUrlText(''); setShowUrl(false); setMsg(null);
  }
  function toFloating() {
    engine.setMode('floating');
    ctx?.get?.('layout')?.selectPanel?.(null);
  }
  function toBottom() {
    engine.setMode('bottom');
    ctx?.get?.('layout')?.selectPanel?.(null);
  }
  function toMini() {
    engine.setMode('mini');
    ctx?.get?.('layout')?.selectPanel?.(null);
  }

  return (
    <div className="mp-panel">
      <style>{CSS}</style>
      <div className="mp-panel-head">
        <h2>{t('panel.title')}</h2>
        <button type="button" className="mp-btn" onClick={toFloating}><FloatIcon />{t('mode.floating')}</button>
        <button type="button" className="mp-btn" onClick={toBottom}><BottomIcon />{t('mode.bottom')}</button>
        <button type="button" className="mp-btn" onClick={toMini}><MinimizeIcon />{t('mode.mini')}</button>
      </div>

      <div className="mp-import-row">
        <input ref={fileRef} type="file" accept="audio/*,.lrc,.mp3,.m4a,.flac,.ogg,.wav" multiple style={{ display: 'none' }} onChange={onFiles} />
        <button type="button" className="mp-btn" onClick={() => fileRef.current?.click()}>{t('import.local')}</button>
        <button type="button" className="mp-btn" onClick={() => setShowUrl((v) => !v)}>{t('import.url')}</button>
        <input className="mp-input mp-qq-input" type="text" value={qqInput} placeholder={t('qq.placeholder')} onChange={(e) => setQqInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') void importQQ(); }} />
        <button type="button" className="mp-btn mp-btn-primary" disabled={qqBusy || !qqInput.trim()} onClick={() => void importQQ()}>{qqBusy ? '…' : t('qq.import')}</button>
        {snap.queue.length > 0 && <button type="button" className="mp-btn" onClick={() => engine.clearQueue()}>{t('queue.clear')}</button>}
      </div>

      {showUrl && (
        <div className="mp-url-box">
          <textarea className="mp-textarea" value={urlText} placeholder={t('url.placeholder')} onChange={(e) => setUrlText(e.target.value)} />
          <button type="button" className="mp-btn mp-btn-primary" onClick={importUrl}>{t('url.import')}</button>
        </div>
      )}

      {msg && <div className="mp-msg">{msg}</div>}
      {snap.error && <div className="mp-error">{t(snap.error)}</div>}

      {menu && (
        <div
          className="mp-menu"
          style={{ left: Math.min(menu.x, (window.innerWidth || 1280) - 150), top: Math.min(menu.y, (window.innerHeight || 720) - 120) }}
          onMouseDown={(e) => e.stopPropagation()}
        >
          <button type="button" className="mp-menu-item" disabled={menu.index <= 0} onClick={() => { engine.moveUp(menu.index); setMenu(null); }}>{t('queue.up')}</button>
          <button type="button" className="mp-menu-item" disabled={menu.index >= snap.queue.length - 1} onClick={() => { engine.moveDown(menu.index); setMenu(null); }}>{t('queue.down')}</button>
          <button type="button" className="mp-menu-item mp-menu-item-danger" onClick={() => { engine.removeAt(menu.index); setMenu(null); }}>{t('queue.remove')}</button>
        </div>
      )}

      <div className="mp-body">
        <div className="mp-queue">
          {snap.queue.length === 0 && <div className="mp-empty">{t('queue.empty')}</div>}
          {snap.queue.map((tr, i) => (
            <div
              key={tr.id}
              className={(i === snap.index ? 'mp-track mp-track-active' : 'mp-track') + (dropIndex === i && dragIndex !== null && dragIndex !== i ? ' mp-track-dragover' : '')}
              onClick={() => engine.playAt(i)}
              onContextMenu={(e) => { e.preventDefault(); setMenu({ x: e.clientX, y: e.clientY, index: i }); }}
              draggable
              onDragStart={(e) => { setDragIndex(i); e.dataTransfer.setData('text/plain', String(i)); e.dataTransfer.effectAllowed = 'move'; }}
              onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; if (dropIndex !== i) setDropIndex(i); }}
              onDragLeave={() => { if (dropIndex === i) setDropIndex(null); }}
              onDrop={(e) => { e.preventDefault(); const from = Number(e.dataTransfer.getData('text/plain')); if (Number.isFinite(from)) engine.move(from, i); setDragIndex(null); setDropIndex(null); }}
              onDragEnd={() => { setDragIndex(null); setDropIndex(null); }}
            >
              <span className="mp-track-state">{i === snap.index ? (snap.playing ? '▶' : '❚❚') : ''}</span>
              <span className="mp-track-title" title={tr.title}>{tr.title}</span>
              {snap.unavailable.includes(tr.id) && <span className="mp-track-unavailable">{t('unavailable')}</span>}
              <span className="mp-track-artist" title={tr.artist}>{tr.artist}</span>
            </div>
          ))}
        </div>
        <div className="mp-right">
          <Controls engine={engine} snap={snap} t={t} />
          <Lyrics engine={engine} snap={snap} t={t} />
          <div className="mp-lrc-box">
            <textarea className="mp-textarea mp-lrc-input" value={lrcText} placeholder={t('lrc.placeholder')} onChange={(e) => setLrcText(e.target.value)} />
            <button type="button" className="mp-btn" disabled={!lrcText.trim() || snap.index < 0} onClick={() => { engine.applyLrc(lrcText); setLrcText(''); }}>{t('lrc.apply')}</button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- bottom dock bar ---------- */
export function BottomBar({ engine, ctx }: { engine: Engine; ctx: Ctx }) {
  const snap = useSnap(engine);
  const t = useT(ctx);
  if (snap.mode !== 'bottom') return null;
  const track = snap.queue[snap.index];
  const title = track ? track.title : t('panel.title');
  const artist = track ? track.artist : '';
  const c = snap.lineIndex;
  const len = snap.lines.length;
  const line = (i: number) => (i >= 0 && i < len ? snap.lines[i].text : '');
  const dur = snap.duration || 0;
  function toFloating() { engine.setMode('floating'); }
  function toMini() { engine.setMode('mini'); }
  function toSidebar() {
    engine.setMode('sidebar');
    ctx?.get?.('layout')?.selectPanel?.('music-player');
  }
  return (
    <div className="mp-bottom">
      <style>{CSS}</style>
      <div className="mp-bottom-left">
        <div className="mp-bottom-meta">
          <span className="mp-bottom-title" title={title}>{title}</span>
          {artist && <span className="mp-bottom-artist" title={artist}>{artist}</span>}
        </div>
        <div className="mp-bottom-row">
          <button type="button" className="mp-icon-btn" title={t('prev')} aria-label={t('prev')} onClick={() => engine.prev()}><PrevIcon /></button>
          <button type="button" className="mp-btn mp-btn-primary" title={snap.playing ? t('pause') : t('play')} aria-label={snap.playing ? t('pause') : t('play')} onClick={() => engine.toggle()}>
            {snap.playing ? <PauseIcon /> : <PlayIcon />}
          </button>
          <button type="button" className="mp-icon-btn" title={t('next')} aria-label={t('next')} onClick={() => engine.next()}><NextIcon /></button>
          <PlayModeButton engine={engine} snap={snap} t={t} />
          <div className="mp-bottom-progress">
            <span className="mp-time">{fmtTime(snap.time)}</span>
            <input className="mp-range" type="range" min={0} max={dur || 0} step={0.1} value={Math.min(snap.time, dur || 0)} disabled={!dur} aria-label={t('progress')} onChange={(e) => engine.seek(Number(e.target.value))} />
            <span className="mp-time">{fmtTime(dur)}</span>
          </div>
        </div>
      </div>
      <div className="mp-bottom-lyrics">
        {len === 0
          ? <div className="mp-bottom-line mp-bottom-cur" style={{ gridColumn: '1 / -1' }}>{snap.error ? t(snap.error) : '♪'}</div>
          : <>
              <div className="mp-bottom-line" title={line(c - 1)}>{line(c - 1)}</div>
              <div className="mp-bottom-line mp-bottom-cur" title={line(c)}>{line(c)}</div>
              <div className="mp-bottom-line" title={line(c + 1)}>{line(c + 1)}</div>
            </>}
      </div>
      <div className="mp-bottom-side">
        <span className="mp-bottom-vol">
          <VolumeIcon />
          <input className="mp-range" type="range" min={0} max={1} step={0.01} value={snap.volume} aria-label={t('volume')} onChange={(e) => engine.setVolume(Number(e.target.value))} />
        </span>
        <button type="button" className="mp-icon-btn" title={t('mode.mini')} aria-label={t('mode.mini')} onClick={toMini}><MinimizeIcon /></button>
        <button type="button" className="mp-icon-btn" title={t('mode.floating')} aria-label={t('mode.floating')} onClick={toFloating}><FloatIcon /></button>
        <button type="button" className="mp-icon-btn" title={t('mode.sidebar')} aria-label={t('mode.sidebar')} onClick={toSidebar}><PanelIcon /></button>
      </div>
    </div>
  );
}

/* ---------- minimal one-line bottom strip ---------- */
export function MiniBar({ engine, ctx }: { engine: Engine; ctx: Ctx }) {
  const snap = useSnap(engine);
  const t = useT(ctx);
  if (snap.mode !== 'mini') return null;
  const c = snap.lineIndex;
  const len = snap.lines.length;
  const track = snap.queue[snap.index];
  const line = (i: number) => (i >= 0 && i < len ? snap.lines[i].text : '');
  function toBottom(e: React.MouseEvent) {
    e.stopPropagation();
    engine.setMode('bottom');
  }
  return (
    <div className="mp-mini" onClick={() => engine.toggle()} title={`${t('play')} / ${t('pause')}`}>
      <style>{CSS}</style>
      {len === 0
        ? <span className="mp-mini-line mp-mini-cur" style={{ flex: 1 }}>{snap.error ? t(snap.error) : (track ? track.title : '♪')}</span>
        : <div className="mp-mini-lyrics">
            <div className="mp-mini-line" title={line(c - 1)}>{line(c - 1)}</div>
            <div className="mp-mini-line mp-mini-cur" title={line(c)}>{line(c)}</div>
            <div className="mp-mini-line" title={line(c + 1)}>{line(c + 1)}</div>
          </div>}
      <button type="button" className="mp-icon-btn" title={t('mode.bottom')} aria-label={t('mode.bottom')} onClick={toBottom}><BottomIcon /></button>
    </div>
  );
}

/* ---------- bottom slot occupant: full bar or minimal strip ---------- */
export function BottomDock({ engine, ctx }: { engine: Engine; ctx: Ctx }) {
  const snap = useSnap(engine);
  if (snap.mode === 'mini') return <MiniBar engine={engine} ctx={ctx} />;
  if (snap.mode === 'bottom') return <BottomBar engine={engine} ctx={ctx} />;
  return null;
}

/* ---------- sidebar nav icon ---------- */
export function NavIcon({ engine, ctx }: { engine: Engine; ctx: Ctx }) {
  function open() {
    engine.setMode('sidebar');
    ctx?.get?.('layout')?.selectPanel?.('music-player');
  }
  return (
    <span className="mp-nav-icon" onClick={open} role="presentation">
      <MusicIcon />
    </span>
  );
}