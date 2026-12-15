/* One authoritative UI state; DOM attributes are projections of this object. */
(() => {
  const F = Folia;
  const saved = F.store.get('playerUI', {});
  const initial = {
    visualizerMode: 'classic', backgroundMode: 'latent', animationIntensity: 'normal',
    showText: true, playerChromeHidden: false, playerPanelOpen: false,
    backHotspotActive: false, panelHotspotActive: false, lyricOffset: 0, backgroundBrightness: 1,
    subtitle: { contentMode: 'translation', opacity: .6, background: true, upcomingBlur: true, hidden: false },
    harmony: { visible: true, background: true },
    typography: { lyricScale: 1, subtitleScale: 1, font: 'system', weight: 700 },
    ...saved,
    subtitle: { contentMode: 'translation', opacity: .6, background: true, upcomingBlur: true, hidden: false, ...saved.subtitle },
    harmony: { visible: true, background: true, ...saved.harmony },
    typography: { lyricScale: 1, subtitleScale: 1, font: 'system', weight: 700, ...saved.typography },
    playerPanelOpen: false, backHotspotActive: false, panelHotspotActive: false, playerChromeHidden: false
  };
  F.playerUI = {
    value: initial,
    set(patch, persist = true) {
      for (const [key, value] of Object.entries(patch)) {
        this.value[key] = value && typeof value === 'object' ? { ...this.value[key], ...value } : value;
      }
      if (persist) {
        const { playerPanelOpen, playerChromeHidden, backHotspotActive, panelHotspotActive, ...settings } = this.value;
        F.store.set('playerUI', settings);
      }
      F.emit('player-ui', this.value);
    }
  };
})();
