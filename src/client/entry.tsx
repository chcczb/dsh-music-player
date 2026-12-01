import React from 'react';
import { createEngine } from './engine';
import { registerI18n, isZhLocale, DICTS } from './i18n';
import { FloatingCard, PlayerPanel, NavIcon, BottomDock } from './ui';

const plugin = {
  inject: ['slots'],
  apply(ctx: any) {
    const engine = createEngine();
    registerI18n(ctx);
    ctx.effect(() => engine.dispose);
    void engine.init();

    const label = (key: string): string => {
      const zh = isZhLocale(ctx);
      return (zh ? DICTS.zh[key] : DICTS.en[key]) ?? DICTS.en[key] ?? key;
    };

    // Mode 1: draggable floating card in the frame-wide overlay layer.
    ctx.slots.inject('shell.overlay', () =>
      ctx.slots.register({ name: 'shell.overlay', id: 'music-player', order: 40 },
        () => <FloatingCard engine={engine} ctx={ctx} />));

    // Mode 2: a global sidebar panel icon + its main-panel body.
    ctx.slots.inject('sidebar.panellist', () =>
      ctx.slots.register({ name: 'sidebar.panellist', id: 'music-player', order: 40, label: () => label('nav.music') },
        () => <NavIcon engine={engine} ctx={ctx} />));

    ctx.slots.inject('main', () =>
      ctx.slots.register({ name: 'main', key: 'music-player' },
        () => <PlayerPanel engine={engine} ctx={ctx} />));

    // Mode 3/4: full-width bottom dock (full bar or minimal one-line strip).
    ctx.slots.inject('shell.bottom', () =>
      ctx.slots.register({ name: 'shell.bottom' },
        () => <BottomDock engine={engine} ctx={ctx} />));
  },
};

export default plugin;