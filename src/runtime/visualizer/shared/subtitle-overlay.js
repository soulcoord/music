(() => {
  const F = Folia;
  class SubtitleOverlay {
    constructor(root) {
      this.root = root; this.key = ''; root.className = 'folia-subtitle-overlay';
      this.content = F.el('div', { class: 'subtitle-content presence-grid' }, root);
      this.presence = new F.LyricPresenceStage(this.content);
    }
    update(state) {
      const settings = state.playerUI.subtitle, rows = F.resolveSubtitle(state.lyricRuntime, state.playerUI), time = state.lyricRuntime.time;
      const seek = this.lastTime != null && Math.abs(time - this.lastTime) > Math.max(.5, (state.dt || .016) * 4); this.lastTime = time;
      if (seek) { this.presence.clear(); this.key = ''; }
      const key = JSON.stringify(rows);
      if (key !== this.key) {
        this.key = key;
        let slot = null;
        if (rows.length) {
          const host = F.el('div', { class: 'subtitle-composition' }, this.content);
          rows.forEach((row, index) => F.el('div', { class: 'subtitle-track ' + (index ? 'secondary' : 'primary') + ' ' + row.kind, text: row.text }, host));
          slot = {host};
        }
        this.presence.activate(slot, state.now, {enterDuration:.22,exitDuration:.24,enterDelay:.10,lineTransitionMode:'normal'}, state.reduced || seek);
      }
      this.presence.tick(state.now, state.reduced);
      this.root.classList.toggle('visible', !!this.presence.current || !!this.presence.outgoing.length);
      this.root.classList.toggle('with-background', settings.background); this.root.classList.toggle('upcoming-blur', settings.upcomingBlur);
      this.root.style.setProperty('--subtitle-opacity', settings.opacity); this.root.style.setProperty('--subtitle-size', state.playerUI.typography.subtitleScale);
      this.root.style.bottom = 'calc(' + (state.playerUI.playerChromeHidden ? 36 : state.mobile ? 150 : 132) + 'px + env(safe-area-inset-bottom))';
    }
  }
  F.SubtitleOverlay = SubtitleOverlay;
})();
