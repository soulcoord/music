/* Shared word plumbing. Geometry belongs to each concrete renderer. */
(() => {
  const F = Folia;
  // Sample the existing playback and analyser clocks. No independent animation timer.
  F.stagePulse=s=>s.smoothedPulse??(s.reduced||s.paused?0:F.clamp(
    ((s.audio?.bass||0)*.55+(s.audio?.beat||0)*.68+(s.audio?.mid||0)*.24)*
    ({calm:.45,chaotic:1.4}[s.playerUI.animationIntensity]||1)));
  F.lineFraction=(s,line)=>line?F.clamp((s.lyricRuntime.time-line.start)/Math.max(.001,line.end-line.start)):0;
  // Decorative ink is clipped to the lyric composition and released with its slot.
  F.lyricSheet=(host,s,width,height,cap=1.35)=>{
    const d=F.lyricDpr(s,cap),canvas=F.el('canvas',{class:'verse-ink','aria-hidden':'true',
      width:Math.max(1,Math.round(width*d)),height:Math.max(1,Math.round(height*d))},host);
    const c=canvas.getContext('2d');
    c.scale(d,d);
    return c;
  };
  F.poemFont=s=>s.playerUI.typography.font==='system'?'Georgia,"Noto Serif TC","PMingLiU",serif':F.lyricFonts[s.playerUI.typography.font];
  class SingleLineRenderer {
    constructor(root, leaf = false) {
      this.root = root; this.key = ''; this.words = []; this.nodes = [];
      this.leaf = leaf;
      root.className = leaf ? 'folia-main-lyrics' : 'folia-presence-stage'; root.setAttribute('aria-live', 'off');
      if (!leaf) this.presence = new F.LyricPresenceStage(root);
    }
    tokens(line) {
      return F.segmentLyric(line);
    }
    build(line, state) {
      this.line = F.el('div', { class: 'folia-active-line current', id: state.preview ? '' : 'foliaActiveLine' }, this.root);
      this.line.dataset.timing = line.words.length ? 'word' : 'line';
      this.line.setAttribute('aria-label', line.text);
      const words = this.displayWords = this.tokens(line), layouts = this.layout(line, state, words);
      this.words = words.map((word, index) => {
        const instance = new F.GlowWord(word, this.wordParent?.(word, index, state) || this.line, layouts[index]);
        instance.root.style.setProperty('--index', index);
        return instance;
      });
      this.nodes = [this.line]; this.decorate?.(line, state);
    }
    layout(line, state, words) { return words.map(() => ({ margin: .06 })); }
    compositionKey(line, index, state) {
      return [state.revision, index, line?.text, state.mode, state.width, state.height,
        state.playerUI.animationIntensity, JSON.stringify(state.playerUI.typography), JSON.stringify(state.settings)].join('|');
    }
    slotState(slot, state) {
      return { ...state, lyricRuntime: { ...state.lyricRuntime, activeLine: slot.line, activeLineIndex: slot.index,
        progress: slot.line ? F.clamp((state.lyricRuntime.time - slot.line.start) / Math.max(.001, slot.line.end - slot.line.start)) : 0 } };
    }
    prepareSlot(line, index, state) {
      const host = F.el('section', { class: 'lyric-composition', 'data-presence': 'prepared', 'aria-hidden': 'true' }, this.root);
      host.style.visibility = 'hidden'; host.style.opacity = '0'; host.inert = true;
      const view = new this.constructor(host, true), slot = { host, view, line, index, key: this.compositionKey(line, index, state) };
      const preparedState=this.slotState(slot,state);if(line)preparedState.lyricRuntime={...preparedState.lyricRuntime,time:Math.min(state.lyricRuntime.time,line.start-.2)};
      view.updateLeaf(preparedState, { preparing: true, seek: true });
      host.querySelectorAll('.current').forEach(node => node.classList.remove('current'));
      host.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
      return slot;
    }
    update(state) {
      if (this.leaf) return this.updateLeaf(state);
      const runtime = state.lyricRuntime, line = runtime.activeLine || runtime.renderLine || null;
      const index = line ? (runtime.activeLineIndex >= 0 ? runtime.activeLineIndex : runtime.visualLineIndex) : -1;
      const key = this.compositionKey(line, index, state), hints = F.renderHints(line);
      const seek = state.seek || (this.lastTime != null && Math.abs(runtime.time - this.lastTime) > .8);
      this.lastTime = runtime.time; this.root.hidden = !state.playerUI.showText;
      if (seek) this.presence.clearInactive();
      if (key !== this.key || !this.presence.current) {
        this.key = key;
        let slot;
        if (this.presence.prepared?.key === key) { slot = this.presence.prepared; this.presence.prepared = null; this.preheatedActivations = (this.preheatedActivations || 0) + 1; }
        else slot = this.prepareSlot(line, index, state);
        slot.host.style.visibility = ''; slot.view.line?.classList.add('current');
        if (slot.view.line && !state.preview) slot.view.line.id = 'foliaActiveLine';
        this.presence.activate(slot, state.now, hints, state.reduced || seek, runtime.time);
      }
      const current = this.presence.current;
      if (current) current.view.updateLeaf(this.slotState(current, state), { seek });
      this.presence.tick(state.now, state.reduced || seek);
      const upcoming = runtime.upcomingLine;
      if (!seek && F.shouldPreheatLine(upcoming, runtime.time)) {
        const upcomingIndex = runtime.upcomingLineIndex ?? state.lines.indexOf(upcoming), preparedKey = this.compositionKey(upcoming, upcomingIndex, state);
        if (this.presence.prepared?.key !== preparedKey) {
          if (this.presence.prepared) this.presence.remove(this.presence.prepared);
          this.presence.prepared = this.prepareSlot(upcoming, upcomingIndex, state);
        }
      } else if (this.presence.prepared && this.presence.prepared.line !== upcoming) { this.presence.remove(this.presence.prepared); this.presence.prepared = null; }
      this.words = current?.view.words || []; this.nodes = current?.view.nodes || [];
      this.line = current?.view.line;
    }
    updateLeaf(state, phase = {}) {
      this.state = state;
      const settings = state.playerUI, line = state.lyricRuntime.activeLine;
      this.root.hidden = !settings.showText;
      this.root.dataset.style = state.mode;
      const key = [state.revision, state.lyricRuntime.activeLineIndex, line?.text, state.mode,
        settings.animationIntensity, state.width, state.height, JSON.stringify(state.settings)].join('|');
      if (key !== this.key) {
        this.key = key; this.root.replaceChildren(); this.words = []; this.nodes = [];
        if (line) this.build(line, state);
        else if (!state.hasLyrics) {
          const empty = F.el('div', { class: 'folia-empty-lyric' }, this.root);
          F.el('small', { text: 'INSTRUMENTAL' }, empty);
          F.el('div', { text: state.track?.title || 'A world in sound.' }, empty);
          F.el('small', { text: Folia.musicName(state.track?.artist) }, empty);
        } else if (state.lyricRuntime.staticOnly) {
          F.el('div', { class: 'folia-empty-lyric', text: '未同步歌詞 · 在面板開啟完整歌詞' }, this.root);
        }
      }
      const scale = settings.typography.lyricScale * (state.settings.lyricScale || 1);
      const fontSize = Math.min(72, Math.max(36, state.width * .06)) * scale;
      F.writeVisualStyle(this.root.style, '--main-font-size', fontSize + 'px');
      F.writeVisualStyle(this.root.style, '--lyric-font', F.lyricFonts[settings.typography.font] || F.lyricFonts.system);
      F.writeVisualStyle(this.root.style, '--lyric-weight', String(settings.typography.weight));
      this.root.dataset.intensity = settings.animationIntensity;
      this.root.classList.toggle('motion-paused', state.paused || state.reduced);
      this.root.classList.toggle('motion-reduced', state.reduced);
      F.writeVisualStyle(this.root.style, '--breathing-amount', String(state.reduced ? 0 : state.settings.breathing ?? 1));
      const profile = { ...F.renderHints(line), choreography: state.mode === 'classic', reduced: state.reduced,
        intensity: settings.animationIntensity, dt: state.dt || .016, seek: phase.seek, preparing: phase.preparing };
      for (const word of this.words) word.update(state.lyricRuntime.time, profile);
      if(line&&this.animate){
        const pulse=F.stagePulse(state);
        F.writeVisualStyle(this.line.style,'--pulse',pulse.toFixed(2));
        this.animate(line,state);
      }else this.animate?.(line,state);
      this.fit(state, fontSize);
    }
    fit(state, fontSize) {
      if (!this.line || !this.root.contains(this.line)) return;
      const key = [this.key, state.width, state.height, fontSize, state.playerUI.typography.font, state.playerUI.typography.weight].join('|');
      if (key === this.fitKey) return;
      this.fitKey = key; this.line.style.fontSize = '';
      const maxHeight = state.height * .54;
      let size = fontSize;
      // Entry displacement and afterglow rotation contribute to scrollWidth even
      // when a short phrase fits. Measure layout boxes, never animated overflow.
      const overflows = () => this.line.offsetHeight > maxHeight || this.words.some(word => word.root.offsetWidth > this.line.clientWidth + 2);
      for (let attempt = 0; attempt < 12 && overflows(); attempt++) {
        size *= .9; this.line.style.fontSize = size + 'px';
      }
    }
    dispose() { this.presence?.clear(); this.root.replaceChildren(); this.words = []; this.nodes = []; }
  }
  class VisualizerRenderer {
    constructor(root) {
      this.root = root;
      this.mode = this.layer = this.view = null;
      this.crossfade = new F.VisualizerCrossfade();
      this.nodes = [];
    }
    update(state) {
      const definition = F.visualizers.get(state.mode);
      if (definition !== this.mode) {
        this.crossfade.finish();
        const previous = this.layer;
        const host = F.el('div', {}, this.root);
        Object.assign(host.style, { position: 'absolute', inset: '0', transformStyle: 'preserve-3d', transition: 'none' });
        this.mode = definition;
        this.view = new definition.Renderer(host);
        this.layer = { view: this.view, host };
        this.crossfade.start(previous, this.layer, state);
      }
      // Filter only decorative energy. Lyric timing always uses the original clock.
      if(state.mode!=='lumiere'){
        const target=F.stagePulse(state),previous=this.layer.pulse??target;
        const response=1-Math.exp(-Math.min(.1,state.dt||.016)/(target>previous?.13:.31));
        this.layer.pulse=state.reduced||state.seek||state.paused?target:F.lerp(previous,target,response);
        state={...state,smoothedPulse:this.layer.pulse};
      }
      this.view.update(state);
      this.crossfade.tick(state);
      this.key = this.view.key; this.nodes = this.view.nodes;
    }
    invalidate() { if (this.view) { this.view.key = ''; this.view.fitKey = ''; } this.crossfade.finish(); }
    dispose() {
      this.crossfade.finish();
      this.crossfade.release(this.layer);
      this.mode = this.layer = this.view = null;
      this.nodes = [];
    }
  }
  F.lyricFonts = { system: 'Inter, "Noto Sans TC", system-ui, sans-serif', serif: 'Georgia, "Noto Serif TC", serif', mono: 'Consolas, "Noto Sans TC", monospace' };
  F.SingleLineRenderer = SingleLineRenderer; F.VisualizerRenderer = VisualizerRenderer;
  F.visualizerRenderers = new Map();
})();
