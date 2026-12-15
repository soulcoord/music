/* Player navigation and transport; the lyric field has no navigation gestures. */
(() => {
  const F = Folia, { el, clamp, fmt, store } = F;
  class StageUI {
    constructor(runtime) {
      this.runtime = runtime; this.seekTime = null; this.gestures = new F.GestureManager();
      this.root = document.getElementById('playerChrome'); this.root.className = 'player-chrome';
      this.root.append(document.querySelector('.bottom-dock'), document.querySelector('.track-info'));
      const volume=el('div',{class:'player-transport-volume',role:'group','aria-label':'音量控制'},this.root);
      const mute=document.getElementById('volIcon'),slider=document.getElementById('volSlider');volume.append(mute,slider);mute.setAttribute('role','button');mute.setAttribute('tabindex','0');mute.setAttribute('aria-label','靜音');mute.setAttribute('title','靜音／取消靜音');mute.onclick=()=>toggleMute();mute.onkeydown=event=>{if(['Enter',' '].includes(event.key)){event.preventDefault();toggleMute();}};slider.setAttribute('aria-label','音量');
      this.target = el('div', { class: 'folia-shared-target' }, runtime.layers.scene);
      this.panel = new F.PlayerPanel(this); this.inspectorEl = this.panel.root; this.galleryEl = this.panel.picker;
      document.getElementById('interfaceSource')?.remove(); document.getElementById('volumeControl')?.remove();
      const actions = el('div', { class: 'player-chrome-actions' }, this.root);
      el('button', { text: '☷', 'aria-label': '播放佇列', title:'播放佇列', id:'foliaQueueBtn' }, actions).onclick = () => this.panel.open(true, 'queue');
      el('button', { text: '♫', 'aria-label': '歌詞', title:'歌詞', id: 'foliaLyricsBtn' }, actions).onclick = () => this.panel.open(true, 'lyrics');
      el('button', { text: '◈', 'aria-label': '視覺效果', title:'視覺效果', id: 'foliaVisualBtn' }, actions).onclick = () => this.gallery(true);
      const back = document.getElementById('stageBackButton'); back.textContent = '←'; back.onclick = () => F.spaces.home();
      const guide = document.getElementById('playerPanelGuide'); guide.textContent = '播放器  ↗'; guide.setAttribute('aria-label','開啟播放器設定');guide.onclick = () => this.panel.open(true); guide.setAttribute('aria-controls', 'playerPanel');
      document.getElementById('panelRevealHotspot').setAttribute('aria-label','顯示播放器設定入口');back.setAttribute('aria-label','返回音樂庫');document.getElementById('backRevealHotspot').setAttribute('aria-label','顯示返回音樂庫入口');
      this.timeline = document.getElementById('progressContainer');
      for (const [key, value] of Object.entries({ role: 'slider', tabindex: '0', 'aria-label': '播放進度', 'aria-valuemin': 0, 'aria-valuemax': 0, 'aria-valuenow': 0 })) this.timeline.setAttribute(key, value);
      this.tip = el('div', { class: 'folia-timeline-tip' }, this.timeline); this.tipTime = el('time', {}, this.tip); this.tipLine = el('small', {}, this.tip);
      this.seekPreview = el('div', { class: 'folia-seek-preview', 'aria-hidden': 'true' }, document.body); this.seekClock = el('time', {}, this.seekPreview); this.seekLine = el('p', {}, this.seekPreview);
      this.modeLabel = el('div', { class: 'folia-mode-label', role: 'status', 'aria-live': 'polite' }, document.body); this.modeName = el('strong', {}, this.modeLabel);
      document.querySelector('.hero-title').textContent = 'Let the music become a world.';
      document.querySelector('.hero-sub').textContent = '拖放音樂至此，或點一下匯入 · MP3 / FLAC / WAV';
      const emptyActions = el('div', { class: 'folia-empty-actions' }, document.getElementById('emptyState'));
      el('button', { text: 'Search music ↗' }, emptyActions).onclick = () => F.spaces.search();
      el('button', { text: 'Open library ↗' }, emptyActions).onclick = () => F.spaces.library();
      this.bind(); this.hotspots = new F.PlayerHotspots(this); F.on('player-ui', () => this.project()); this.wake();
    }
    controlsFocused() {
      const active=document.activeElement;
      return !!active?.closest('#playerPanel')||!!(active?.closest('#playerChrome,.music-main-nav')&&active.matches(':focus-visible'));
    }
    isOverlayOpen() { return !!document.querySelector('#playerPanel.open,.folia-overlay.open,.folia-search-view.open,.bravais-view.open,.lattice-view.open,.drawer.open,.dialog-box.open,.folia-command.open'); }
    wake() {
      clearTimeout(this.idle); F.playerUI.set({ playerChromeHidden: false }, false); this.project();
      this.idle = setTimeout(() => {
        if (this.runtime.track && !this.isOverlayOpen() && this.seekTime === null && !this.controlsFocused()) { F.playerUI.set({ playerChromeHidden: true }, false); this.project(); }
      }, 3000);
    }
    project() { const hidden = F.playerUI.value.playerChromeHidden; document.body.dataset.ui = hidden ? 'immersive' : 'control'; this.root.inert = hidden; this.root.classList.toggle('chrome-hidden', hidden); this.root.setAttribute('aria-hidden', String(hidden)); }
    bind() {
      window.addEventListener('pointermove', e => { if (e.clientY > innerHeight - 160 || e.clientY < 84 || F.playerUI.value.playerChromeHidden) this.wake(); }, { passive: true });
      window.addEventListener('pointerdown', e => { if (!e.target.closest('#panelRevealHotspot')) this.wake(); }, { passive: true });
      document.addEventListener('focusin', () => this.wake()); audio.addEventListener('pause', () => this.wake()); audio.addEventListener('play', () => this.wake());
      const at = e => { const r = this.timeline.getBoundingClientRect(); return clamp((e.clientX - r.left) / r.width) * (Number.isFinite(audio.duration) ? audio.duration : 0); };
      this.timeline.addEventListener('pointermove', e => { const time = at(e), r = this.timeline.getBoundingClientRect(); this.tip.style.left = clamp(e.clientX - r.left, 80, Math.max(80, r.width - 80)) + 'px'; this.tipTime.textContent = fmt(time); this.tipLine.textContent = F.timeline.textAt(F.playback.lyricTime(time)); if (this.seekTime !== null) this.preview(time); });
      this.gestures.bind(this.timeline, { accept: () => Number.isFinite(audio.duration) && audio.duration > 0, start: e => { e.preventDefault(); this.preview(at(e)); }, move: e => this.preview(at(e)), end: () => this.commitSeek(), cancel: () => this.cancelSeek() });
      this.timeline.addEventListener('keydown', e => { if (!Number.isFinite(audio.duration)) return; const diff = e.key === 'ArrowRight' ? 5 : e.key === 'ArrowLeft' ? -5 : 0; if (diff || ['Home', 'End'].includes(e.key)) { e.preventDefault(); e.stopPropagation(); audio.currentTime = e.key === 'Home' ? 0 : e.key === 'End' ? audio.duration : clamp(audio.currentTime + diff, 0, audio.duration); } });
      window.addEventListener('keydown', e => {
        if (e.defaultPrevented) return;
        if (e.key === 'Tab') { if (this.isOverlayOpen()) this.trapFocus(e); else this.wake(); return; }
        if (e.key === 'Escape') { if (this.panel.pickerOpen) this.panel.showPicker(false); else if (F.playerUI.value.playerPanelOpen) this.panel.open(false); else F.backgroundEngine?.open(false); return; }
        if (e.target.closest('input,textarea,select,[contenteditable=true]') || this.isOverlayOpen() || e.ctrlKey || e.metaKey || e.altKey) return;
        if (['Enter', ' '].includes(e.key) && e.target.closest('button')) return;
        const key = e.key.toLowerCase();
        if (e.code === 'Space') { e.preventDefault(); document.getElementById('playBtn').click(); this.wake(); }
        else if (key === 'p') this.panel.open(true); else if (key === 'f') toggleFullscreen(); else if (key === 'm') toggleMute();
        else if (e.key === 'ArrowRight' && Number.isFinite(audio.duration)) audio.currentTime = Math.min(audio.duration, audio.currentTime + 5);
        else if (e.key === 'ArrowLeft') audio.currentTime = Math.max(0, audio.currentTime - 5);
      });
      document.addEventListener('visibilitychange', () => { if (document.hidden) this.cancelSeek(); }); F.on('mode', mode => this.announce(mode));
      let depth = 0; const files = e => [...(e.dataTransfer?.types || [])].includes('Files');
      window.addEventListener('dragenter', e => { if (files(e)) { e.preventDefault(); depth++; document.body.classList.add('dropping'); } });
      window.addEventListener('dragover', e => { if (files(e)) e.preventDefault(); });
      window.addEventListener('dragleave', () => { if (--depth <= 0) { depth = 0; document.body.classList.remove('dropping'); } });
      window.addEventListener('drop', e => { if (!files(e)) return; const handled = e.defaultPrevented; e.preventDefault(); depth = 0; document.body.classList.remove('dropping'); if (!handled) handleFiles(e.dataTransfer.files); });
    }
    preview(time) { this.seekTime = time; document.body.classList.add('seeking'); this.seekClock.textContent = fmt(time); this.seekLine.textContent = F.timeline.textAt(F.playback.lyricTime(time)) || this.runtime.track?.title || ''; isDragging = true; this.wake(); }
    commitSeek() { if (this.seekTime === null) return; audio.currentTime = this.seekTime; this.cancelSeek(); updateMediaSessionPosition(); }
    cancelSeek() { this.seekTime = null; isDragging = false; document.body.classList.remove('seeking'); this.wake(); }
    gallery(open) { if (open) { this.panel.open(true, 'controls'); this.panel.showPicker(true); } else this.panel.showPicker(false); }
    inspector(open) { this.panel.open(open, open ? 'settings' : undefined); }
    lyricsFocus(open) { this.panel.open(open, open ? 'lyrics' : undefined); }
    renderInspector() { this.panel.renderModeSettings(); }
    refreshSlots() {}
    saveSetting() { const mode = this.runtime.mode; mode.preset = 'Custom'; store.set('builtin.' + mode.id, mode.values); document.getElementById('foliaPreset').value = 'Custom'; this.runtime.lyrics.invalidate(); }
    applyPreset(name) { const mode = this.runtime.mode, values = mode.presets[name]; if (!values) return; Object.assign(mode.values, values); mode.preset = name; store.set('builtin.' + mode.id, mode.values); if (name === 'Calm') F.playerUI.set({ animationIntensity: 'calm' }); this.panel.renderModeSettings(); this.runtime.lyrics.invalidate(); }
    announce(mode) { this.modeName.textContent = F.playerText(mode.name); this.modeLabel.classList.add('visible'); clearTimeout(this.timer); this.timer = setTimeout(() => this.modeLabel.classList.remove('visible'), 1200); }
    trapFocus(e) {
      const overlay = [...document.querySelectorAll('#playerPanel.open,.folia-overlay.open,.folia-search-view.open,.bravais-view.open,.lattice-view.open,.drawer.open,.dialog-box.open,.folia-command.open')].pop(); if (!overlay || overlay.matches('.bravais-view,.folia-search-view,.lattice-view')) return;
      const items = [...overlay.querySelectorAll('button,input,select,[tabindex="0"]')].filter(n => !n.disabled && n.getClientRects().length && !n.closest('[hidden]'));
      const first = items[0], last = items.at(-1); if (!first) return;
      if (e.shiftKey && (document.activeElement === first || !overlay.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (document.activeElement === last || !overlay.contains(document.activeElement))) { e.preventDefault(); first.focus(); }
    }
    tick(s) {
      this.timeline.setAttribute('aria-valuemax', Math.floor(s.duration)); this.timeline.setAttribute('aria-valuenow', Math.floor(s.time)); this.timeline.setAttribute('aria-valuetext', fmt(s.time) + ' / ' + fmt(s.duration));
      document.getElementById('progressFill').style.width = (s.duration ? s.time / s.duration * 100 : 0) + '%'; document.getElementById('currTime').textContent = fmt(s.time); document.getElementById('totTime').textContent = fmt(s.duration);
      this.panel.tick(s);
      if (F.playerUI.value.playerPanelOpen && s.now - (this.infoTime || 0) > 500) { this.infoTime = s.now; document.getElementById('foliaRuntimeInfo').textContent = '每秒 ' + Math.round(s.quality.fps) + ' 幀 · ' + F.playerText(F.audio.status) + (s.reduced ? ' · 已減少動態' : ''); }
    }
  }
  F.StageUI = StageUI;
})();
