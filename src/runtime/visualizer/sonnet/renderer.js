(() => {
  const F = Folia;
  class SonnetVisualizer {
    constructor(root) { this.root = root; root.className = 'sonnet-director'; this.canvas = F.el('canvas', { 'aria-label': 'Sonnet 動態字體海報' }, root); this.nodes = []; this.key = ''; this.prepared = new Map(); this.energy = 0; }
    prepare(line, state) {
      const cacheKey=[state.revision,line.start,line.text,state.settings.shots].join('|');
      if(this.prepared.has(cacheKey))return this.prepared.get(cacheKey);
      const random = F.random(F.hash(line.text + line.start));
      const phrases = F.Storyboard.phrases(line.text, 4), words = line.words;
      let cursor = 0;
      const result=phrases.map((text, index) => {
        const from = cursor; cursor += text.length; let end = 0;
        const timed = words.filter(word => { const start = end; end += word.text.length; return end > from && start < cursor; });
        return { text, words: timed, start: line.start, end: line.end, x:index%2?.25:.128, y:.424+(index-(phrases.length-1)/2)*.134, angle:-.055, scale:1 };
      });
      this.prepared.set(cacheKey,result);if(this.prepared.size>4)this.prepared.delete(this.prepared.keys().next().value);return result;
    }
    update(state) {
      const w = state.width, h = state.height, dpr = Math.min(state.dpr || 1, 1.5), canvas = this.canvas;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
      const c = canvas.getContext('2d'), line = state.lyricRuntime.activeLine || { text: '♪', words: [], start: 0, end: Infinity };
      const key = state.revision + ':' + (state.lyricRuntime.visualLineIndex ?? state.lyricRuntime.activeLineIndex) + ':' + line.text;
      if (key !== this.key) { this.previous = this.fragments; this.fragments = this.prepare(line, state); this.entered = state.now; this.key = key; }
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
      if(F.shouldPreheatLine(state.lyricRuntime.upcomingLine,state.lyricRuntime.time))this.prepare(state.lyricRuntime.upcomingLine,state);
      const hints=F.renderHints(line),duration=hints.lineTransitionMode==='normal'?hints.enterDuration*2500:hints.enterDuration*1000;
      const t = state.reduced || !duration ? 1 : F.clamp((state.now - this.entered) / duration), ease = 1 - (1 - t) ** 3, tuning = state.settings;
      this.energy = F.lerp(this.energy, state.audio.bass, 1 - Math.exp(-(state.dt || .016) * 3));
      const motion = state.reduced ? 0 : tuning.motionScale * ({ calm: .3, normal: 1, chaotic: 1.8 }[state.playerUI.animationIntensity] || 1);
      const beat=F.stagePulse(state),time=state.reduced?0:state.time;
      const camera=1+Math.sin(time*.24)*.012*tuning.breathScale+beat*.022*tuning.cameraScale;
      c.save();c.translate(w/2,h*.4);c.scale(camera,camera);c.translate(-w/2,-h*.4);
      c.translate(Math.sin(time*.13)*8*motion*tuning.driftScale,Math.cos(time*.11)*4*motion*tuning.driftScale);
      const parallax=state.pointer?.x*motion*tuning.parallaxScale*16||0;
      const n=(state.lyricRuntime.visualLineIndex??state.lyricRuntime.activeLineIndex)+1;
      const scarlet='#ff503d',cream='#ffefcb',ink='#221426';
      c.save();c.translate(parallax,0);
      c.fillStyle=scarlet;c.fillRect(w*.08,h*.15,w*.36,h*.5);
      c.beginPath();c.arc(w*.7,h*.32,Math.min(w*.205,h*.215)*(1+beat*.065),0,7);
      c.fillStyle='#ffab60';c.fill();c.clip();
      c.fillStyle=ink;for(let i=0;i<32;i++)c.fillRect(w*.45,h*.32+(i+time%1)*h*.009,w*.52,h*(.001+i*.00025));
      c.restore();
      c.save();c.font='900 '+Math.min(w*.32,h*.4)+'px Arial';c.textBaseline='middle';c.textAlign='center';
      c.lineWidth=1.5;c.strokeStyle='#fff0cb88';c.strokeText(String(Math.max(0,n)).padStart(2,'0'),w*.412,h*.42);
      c.restore();
      c.fillStyle=cream;c.font='500 '+Math.max(10,Math.min(14,w*.016))+'px monospace';
      c.fillText('SONNET   /   '+String(n).padStart(2,'0'),w*.08,h*.13);
      c.fillRect(w*.08,h*.69,w*.84*F.lineFraction(state,line),2);
      c.textAlign='right';c.fillText(F.fmt(state.time),w*.92,h*.68);c.textAlign='left';
      const paint = (fragments, outgoing) => {
        if (!fragments || !state.playerUI.showText) return;
        c.save(); c.globalAlpha = outgoing ? (1 - t) * .65 : ease;
        for (const [index, fragment] of fragments.entries()) {
          c.save();
          const shift = (outgoing ? -t : 1 - ease) * w * .08 * motion * tuning.transitionMotionScale;
          c.translate(w * fragment.x + shift, h * fragment.y + Math.sin(time * .35 + index) * 3 * motion * tuning.mgSwimScale);
          c.rotate(fragment.angle * motion); c.scale(fragment.scale, fragment.scale);
          const options = { x: 0, y: 0, width:w*.655,height:h*.125,size:Math.min(w*.112,h*.105)*tuning.lyricScale*state.playerUI.typography.lyricScale, align: 'left', font: F.lyricFonts[state.playerUI.typography.font], weight: state.playerUI.typography.weight, color:cream,glow:ink,minimumOpacity:.75 };
          const fit=F.prepareTimedText(c,fragment,options);
          c.fillStyle=ink;c.fillRect(-fit.size*.16,-fit.lineHeight*fit.rows.length*.48,
            Math.max(...fit.glyphs.map(g=>g.rowWidth),0)+fit.size*.32,fit.lineHeight*fit.rows.length*.97);
          if (tuning.ghostScale && !state.reduced) {
            c.save(); c.translate(-5 * tuning.ghostScale, 3); c.globalAlpha *= .18; F.drawTimedText(c, fragment, state.lyricRuntime.time, { ...options, color: F.rgb(state.theme.accent) }); c.restore();
          }
          if (tuning.caScale && !state.reduced) {
            c.save(); c.translate(2 * tuning.caScale, 0); c.globalAlpha *= .3; F.drawTimedText(c, fragment, state.lyricRuntime.time, { ...options, color: F.rgb(state.theme.primary) }); c.restore();
          }
          if (outgoing && !state.reduced) c.filter = `blur(${t * 8 * tuning.transitionBlurScale}px)`;
          F.drawTimedText(c, fragment, state.lyricRuntime.time, options); c.restore();
          if (t < 1 && !state.reduced && tuning.transitionGlitchScale > 0) {
            c.save(); c.globalAlpha *= .25 * (1 - t); c.beginPath(); c.rect(0, h * fragment.y - 8, w, 9); c.clip();
            F.drawTimedText(c, fragment, state.lyricRuntime.time, { ...options, x: w * fragment.x + (index % 2 ? -1 : 1) * 22 * tuning.transitionGlitchScale, y: h * fragment.y, color: F.rgb(state.theme.accent) }); c.restore();
          }
        }
        c.restore();
      };
      if (t < 1) paint(this.previous, true); paint(this.fragments, false); c.restore();
    }
    dispose() { this.root.replaceChildren(); }
  }
  Folia.visualizerRenderers.set('sonnet', SonnetVisualizer);
})();
