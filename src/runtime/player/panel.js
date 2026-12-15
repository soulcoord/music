(() => {
  const F = Folia, el = F.playerElement;
  class PlayerPanel {
    constructor(ui) {
      this.ui = ui; this.root = document.getElementById('playerPanel');
      this.root.className = 'player-panel'; this.root.setAttribute('role', 'dialog'); this.root.setAttribute('aria-modal', 'true'); this.root.setAttribute('aria-label', '播放器面板'); this.root.inert = true;
      const header = el('header', { class: 'player-panel-head' }, this.root);
      el('h2', { text: 'Player' }, header);
      this.close = el('button', { text: '×', 'aria-label': '關閉播放器面板' }, header); this.close.onclick = () => this.open(false);
      const tabs = el('nav', { class: 'player-panel-tabs', 'aria-label': '面板頁籤' }, this.root);
      this.tabs = {};
      for (const [id, name] of [['controls', 'Controls'], ['settings', 'Playground'], ['lyrics', 'Lyrics'], ['queue', 'Queue']]) {
        const button = el('button', { text: name, 'data-tab': id }, tabs); button.onclick = () => this.tab(id); this.tabs[id] = button;
      }
      this.scroll = el('div', { class: 'folia-inspector-scroll player-panel-scroll' }, this.root);
      this.controls = el('section', { class: 'player-controls' }, this.scroll);
      this.appearance = new F.AppearanceSection(this, el('section', { class: 'player-appearance' }, this.controls));
      const library = el('div', { class: 'player-library-actions' }, this.controls);
      for (const [label, action] of [['Library', () => F.spaces.library()], ['Queue', () => F.spaces.lattice(true)], ['Search', () => F.spaces.search()], ['Import music', () => document.getElementById('fileInput').click()]]) el('button', { text: label }, library).onclick = action;
      this.settings = el('section', { class: 'player-playground', hidden: '' }, this.scroll);
      el('h3', { id: 'foliaInspectorTitle', text: 'Visualizer Settings Playground' }, this.settings);
      this.settingSelect(this.settings, 'Font', Object.keys(F.lyricFonts).map(value => [value, {system:'系統字型',serif:'襯線字型',mono:'等寬字型'}[value]]), () => F.playerUI.value.typography.font, value => F.playerUI.set({ typography: { font: value } }));
      this.settingSelect(this.settings, 'Font weight', [400, 500, 600, 700, 800].map(value => [value, value]), () => F.playerUI.value.typography.weight, value => F.playerUI.set({ typography: { weight: +value } }));
      this.stateRange(this.settings, 'Lyric scale', .5, 1.8, .05, () => F.playerUI.value.typography.lyricScale, value => F.playerUI.set({ typography: { lyricScale: value } }));
      this.stateRange(this.settings, 'Lyric offset (seconds)', -5, 5, .05, () => F.playerUI.value.lyricOffset, value => F.playerUI.set({ lyricOffset: value }));
      for (const [label, get, set] of [
        ['Show text', () => F.playerUI.value.showText, value => F.playerUI.set({ showText: value })],
        ['Show harmony', () => F.playerUI.value.harmony.visible, value => F.playerUI.set({ harmony: { visible: value } })],
        ['Harmony soft background', () => F.playerUI.value.harmony.background, value => F.playerUI.set({ harmony: { background: value } })]
      ]) this.toggle(this.settings, label, get, set);
      const presetRow = el('label', { class: 'folia-setting', text: 'Preset' }, this.settings);
      const preset = el('select', { id: 'foliaPreset', 'aria-label': 'Preset' }, presetRow);
      for (const text of ['Default', 'Calm', 'Cinematic', 'Dense', 'Minimal', 'Custom']) el('option', { value: text, text }, preset);
      preset.onchange = () => ui.applyPreset(preset.value);
      this.modeSettings = el('section', { id: 'foliaSettings' }, this.settings);
      this.themeSettings = el('section', { id: 'foliaSwatches' }, this.settings);
      this.settingSelect(this.settings, '音質', [['auto','自動 / 最佳'],['lossless','無損優先'],['high','高音質'],['data-saver','節省流量']], () => localStorage.getItem('foliaAudioQuality') || 'auto', value => localStorage.setItem('foliaAudioQuality', value), 'foliaAudioQuality');
      this.settingSelect(this.settings, 'Performance', ['auto', 'high', 'balanced', 'low'].map(value => [value, value]), () => ui.runtime.quality.level, value => ui.runtime.quality.set(value), 'foliaPerformance');
      this.settingSelect(this.settings, 'Motion', ['system', 'reduced', 'full'].map(value => [value, value]), () => F.store.get('motion', 'system'), value => { F.store.set('motion', value); ui.runtime.updateMotion(); }, 'foliaMotion');
      el('p', { class: 'folia-runtime-info', id: 'foliaRuntimeInfo' }, this.settings);
      el('button', { class: 'folia-text-button', text: '音源、資料與進階設定 ↗' }, this.settings).onclick = () => { this.open(false); toggleDrawer('settingsDrawer', true); };
      this.lyrics = el('section', { class: 'panel-lyrics', hidden: '' }, this.scroll);
      this.queue = el('section', { class: 'panel-queue', hidden: '' }, this.scroll);
      F.on('queue', () => { if (this.activeTab === 'queue' && F.playerUI.value.playerPanelOpen) this.renderQueue(); });
      this.picker = el('section', { class: 'style-picker', hidden: '', 'aria-label': '歌詞樣式預覽' }, this.scroll);
      el('button', { class: 'folia-text-button', text: '‹ Appearance' }, this.picker).onclick = () => this.showPicker(false);
      const scene=el('button',{class:'tide-pair','aria-label':'套用月下潮汐'},this.picker);
      this.tideCanvas=el('canvas',{width:640,height:240,'aria-hidden':'true'},scene);
      el('strong',{text:'月下潮汐'},scene);
      el('small',{text:'月箋歌詞 ＋ 潮汐背景'},scene);
      scene.onclick=()=>{F.backgroundEngine.set('tide');ui.runtime.setMode('letter');this.open(false);};
      const grid = el('div', { class: 'style-preview-grid' }, this.picker);
      this.previews = [];
      const groups = [['歌詞與字體', ['letter','classic','cadenza','cappella','claddagh','partita','sonnet','tilt']], ['空間與動態', ['diorama','fume','lumiere','pendolo']], ['封面與構圖', ['monet','still','tempera']]];
      for (const [group, ids] of groups) {
        el('h3', { class:'style-preview-group', text:group }, grid);
        for (const id of ids) { const mode=F.visualizers.get(id);
        const button = el('button', { class: 'style-preview-card', 'data-mode': mode.id, 'aria-label': mode.name }, grid);
        const viewport = el('div', { class: 'style-preview-viewport' }, button);
        const stage = el('div', { class: 'style-preview-stage' }, viewport);
        const canvas = el('canvas', { width: 640, height: 440, 'aria-hidden': 'true' }, stage);
        const main = el('div', { class: 'preview-main', 'aria-hidden': 'true' }, stage);
        el('strong', { text: mode.name }, button);
        const descriptions={letter:'短詩直書，長句橫排',cadenza:'流動的歌詞片段',cappella:'柔和的對話氣泡',claddagh:'環繞的文字',classic:'經典同步歌詞',diorama:'層次與景深',fume:'電影感文字',lumiere:'光與霧的變化',monet:'封面與詩句',partita:'多欄文字節奏',pendolo:'擺動的時間軌跡',sonnet:'細膩動態字句',still:'靜態沉浸畫面',tempera:'圖形與色彩',tilt:'傾斜的文字構圖'};
        el('small', { class:'style-preview-description', text: descriptions[mode.id] || '歌詞視覺效果' }, button);
        const view = new mode.Renderer(main);
        this.previews.push({ mode, viewport, stage, canvas, view });
        button.onclick = () => { ui.runtime.setMode(mode.id); this.open(false); };
        }
      }
      this.tab('controls'); F.on('mode', () => this.renderModeSettings());
      F.on('player-ui', () => this.project());
    }
    row(parent, label) { const row = el('label', { class: 'folia-setting' }, parent); el('span', { text: label }, row); return row; }
    settingSelect(parent, label, options, get, set, id) {
      const input = el('select', { 'aria-label': label, ...(id ? { id } : {}) }, this.row(parent, label));
      for (const [value, text] of options) el('option', { value, text }, input); input.value = get();
      input.onchange = () => set(input.value); (this.syncControls ||= []).push(() => input.value = get()); return input;
    }
    stateRange(parent, label, min, max, step, get, set) {
      const row = this.row(parent, label), output = el('output', { text: get() }, row);
      const input = el('input', { type: 'range', min, max, step, value: get(), 'aria-label': label }, row);
      input.oninput = () => { output.value = input.value; set(+input.value); };
      (this.syncControls ||= []).push(() => { input.value = get(); output.value = get(); });
    }
    toggle(parent, label, get, set) { const input = el('input', { type: 'checkbox', 'aria-label': label }, this.row(parent, label)); input.checked = get(); input.onchange = () => set(input.checked); (this.syncControls ||= []).push(() => input.checked = get()); }
    schemaControl(parent, key, schema) {
      if(schema.type==='select'){this.settingSelect(parent,schema.label,schema.options.map(value=>[value,value]),()=>this.ui.runtime.mode.values[key],value=>{this.ui.runtime.mode.values[key]=value;this.ui.saveSetting();});this.syncControls.pop();return;}
      this.stateRange(parent, schema.label, schema.min, schema.max, schema.step, () => this.ui.runtime.mode.values[key], value => { this.ui.runtime.mode.values[key] = value; this.ui.saveSetting(); });
      // Mode controls are rebuilt on mode changes, so do not retain their old DOM in syncControls.
      this.syncControls.pop();
    }
    renderModeSettings() {
      this.modeSettings.replaceChildren();
      const mode = this.ui.runtime.mode;
      el('h3', { text: F.playerText(mode.name) + '微調' }, this.modeSettings);
      for (const [key, schema] of Object.entries(mode.settings)) this.schemaControl(this.modeSettings, key, schema);
      document.getElementById('foliaPreset').value = mode.preset;
      this.appearance.refresh(); this.themeSettings.replaceChildren();
      el('h3', { text: 'Theme' }, this.themeSettings);
      for (const key of ['primary', 'secondary', 'accent', 'highlight', 'glow']) {
        const input = el('input', { type: 'color', 'aria-label': '主題色彩：' + F.playerText(key) }, this.row(this.themeSettings, key));
        input.value = '#' + this.ui.runtime.theme.current[key].map(value => Math.round(value).toString(16).padStart(2, '0')).join('');
        input.oninput = () => this.ui.runtime.theme.setToken(key, input.value.match(/\w{2}/g).map(value => parseInt(value, 16)));
      }
      F.assets?.inspector(this.modeSettings, mode);
    }
    open(open, tab) {
      if (open && !F.playerUI.value.playerPanelOpen) this.returnFocus = document.activeElement;
      F.playerUI.set({ playerPanelOpen: open, panelHotspotActive: false }, false);
      if (open) { if (tab) this.tab(tab); this.renderModeSettings(); this.close.focus(); }
      else { this.showPicker(false); if (this.root.contains(document.activeElement)) (this.returnFocus?.isConnected ? this.returnFocus : document.getElementById('panelRevealHotspot'))?.focus(); }
      this.ui.wake();
    }
    project() {
      const open = F.playerUI.value.playerPanelOpen;
      this.root.classList.toggle('open', open); this.root.inert = !open; this.root.setAttribute('aria-hidden', String(!open));
      document.getElementById('playerPanelGuide').setAttribute('aria-expanded', String(open));
      document.body.classList.toggle('player-panel-open', open);
      for (const sync of this.syncControls || []) sync();
    }
    tab(tab) {
      this.activeTab = tab; this.showPicker(false);
      for (const [key, section] of [['controls', this.controls], ['settings', this.settings], ['lyrics', this.lyrics], ['queue', this.queue]]) section.hidden = key !== tab;
      for (const [key, button] of Object.entries(this.tabs)) button.setAttribute('aria-pressed', String(key === tab));
      if (tab === 'lyrics') this.renderLyrics();
      if (tab === 'queue') this.renderQueue();
    }
    renderLyrics() {
      this.lyrics.replaceChildren(); el('h3', { text: '完整歌詞' }, this.lyrics);
      for (const line of F.timeline.lines) {
        const button = el('button', { class: 'panel-lyric-line', text: line.text }, this.lyrics);
        button.disabled = line.static;
        button.onclick = () => F.playback.seekToLyricTime(line.start);
      }
    }
    renderQueue() {
      this.queue.replaceChildren(); el('h3', { text: '播放佇列' }, this.queue);
      playlist.forEach((song,index) => { const row=el('div',{class:'panel-queue-row'},this.queue);const play=el('button',{text:(index===currentIndex?'▶  ':'')+song.title+' · '+F.musicName(song.artist)},row);play.onclick=()=>loadTrack(index,true);const remove=el('button',{text:'×','aria-label':'從佇列移除 '+song.title},row);remove.onclick=()=>removeTrack(index); });
      if(!playlist.length)el('p',{text:'佇列目前沒有歌曲'},this.queue);
    }
    showPicker(open) {
      this.picker.hidden = !open; this.pickerOpen = open;
      this.controls.hidden = open || this.activeTab !== 'controls';
      this.settings.hidden = open || this.activeTab !== 'settings'; this.lyrics.hidden = open || this.activeTab !== 'lyrics'; this.queue.hidden = open || this.activeTab !== 'queue';
      if (open) { this.previewStarted = performance.now(); this.lastPreview = 0; requestAnimationFrame(() => this.picker.querySelector('[data-mode="' + this.ui.runtime.mode.id + '"]')?.focus()); }
    }
    tick(state) {
      if (!F.playerUI.value.playerPanelOpen || !this.pickerOpen || state.now - (this.lastPreview || 0) < 80) return;
      this.lastPreview = state.now;
      const time = state.reduced ? 2 : ((state.now - this.previewStarted) / 1000) % 6;
      const line = { start: 0, end: 6, text: '讓音樂緩緩綻放', words: ['讓', '音樂', '緩緩', '綻放'].map((text, index) => ({ text, start: index * 1.2, end: index * 1.2 + 1.2 })), speaker: '', translation: '' };
      if(this.tideCanvas.getBoundingClientRect().bottom>0)
        this.ui.runtime.layers.renderBackgroundTo(this.tideCanvas,{...state,background:'tide',time:state.reduced?0:(state.now-this.previewStarted)/1000});
      for (const preview of this.previews) {
        const rect = preview.viewport.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > innerHeight) continue;
        preview.stage.style.transform = 'scale(' + rect.width / 640 + ')';
        const sample = { ...state, width: 640, height: 440, mode: preview.mode.id, settings: preview.mode.values, preview: true, paused: state.reduced,
          time, revision: 'sample', hasLyrics: true, lines: [line], lyricRuntime: { time, activeLine: line, activeLineIndex: 0, nextLines: [], progress: time / 6 } };
        this.ui.runtime.layers.renderBackgroundTo(preview.canvas, sample);
        
        preview.view.update(sample);
      }
    }
  }
  F.PlayerPanel = PlayerPanel;
})();
