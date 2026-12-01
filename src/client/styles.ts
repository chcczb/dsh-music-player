// All surface/text colors use host theme tokens (--dsw-alias-*), so the player
// follows light/dark switching automatically. The only literal color is the
// card depth shadow.
export const CSS = `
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