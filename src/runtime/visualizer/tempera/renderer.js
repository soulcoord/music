(() => {
  const F = Folia;
  class TemperaVisualizer {
    constructor(root) { this.root = root; root.className = 'tempera-director'; this.canvas = F.el('canvas', { 'aria-label': 'Tempera 色塊與歌詞構圖' }, root); this.key = ''; this.nodes = []; this.prepared = new Map(); }
    compile(line, state) {
      const cacheKey=[state.revision,line.start,line.text,state.settings.shots].join('|');
      if(this.prepared.has(cacheKey))return this.prepared.get(cacheKey);
      const random = F.random(F.hash(line.start + ':' + line.text)), split = .38 + random() * .095;
      const phrases = state.settings.shots === 1 ? [line.text] : F.Storyboard.phrases(line.text, state.settings.shots); let cursor = 0;
      const result={ split, panels: phrases.map((text, index) => {
        const from = cursor; cursor += text.length; let wordCursor = 0;
        const words = line.words.filter(word => { const start = wordCursor; wordCursor += word.text.length; return wordCursor > from && start < cursor; });
        return { text, words, start: line.start, end: line.end, x: .1 + random() * .3, y: index % 2 ? split + .12 + random() * .16 : .15 + random() * .11, angle: (random() - .5) * .025, emphasis: random() > .5 };
      }) };
      this.prepared.set(cacheKey,result);if(this.prepared.size>4)this.prepared.delete(this.prepared.keys().next().value);return result;
    }
    update(state) {
      const w = state.width, h = state.height, dpr = Math.min(1.5, state.dpr || 1), canvas = this.canvas;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
      const c = canvas.getContext('2d'), line = state.lyricRuntime.activeLine || { text: state.track?.title || '♪', words: [], start: 0, end: Infinity };
      const key = state.revision + ':' + (state.lyricRuntime.visualLineIndex ?? state.lyricRuntime.activeLineIndex) + ':' + line.text + ':' + state.settings.shots;
      if (key !== this.key) { this.old = this.program; this.program = this.compile(line, state); this.key = key; this.entered = state.now; }
      if(F.shouldPreheatLine(state.lyricRuntime.upcomingLine,state.lyricRuntime.time))this.compile(state.lyricRuntime.upcomingLine,state);
      const hints=F.renderHints(line),duration=hints.lineTransitionMode==='normal'?hints.enterDuration*2000:hints.enterDuration*1000;
      const t = state.reduced || !duration ? 1 : F.clamp((state.now - this.entered) / duration), ease = t * t * (3 - 2 * t);
      const split = F.lerp(this.old?.split ?? this.program.split, this.program.split, ease), mode = state.settings.colorMode;
      const primary = state.theme.primary, accent = state.theme.accent, canvasColor = state.theme.canvas;
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
      const pulse=F.stagePulse(state),progress=F.lineFraction(state,line);
      const dark='#171926',paper='#f4f1ea',sec=state.theme.secondary||primary,mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
      const fill=c.createLinearGradient(0,0,w,h*split);
      fill.addColorStop(0,F.rgb(mix(accent,sec,.35)));fill.addColorStop(1,F.rgb(primary));
      c.fillStyle=mode==='gradient'?fill:mode==='mono'?paper:F.rgb(mix(accent,[255,255,255],.12));c.fillRect(0,0,w,h*split);
      c.fillStyle=mode==='mono'?dark:F.rgb(mix(primary,[10,14,24],.8));c.fillRect(0,h*split,w,h*(1-split));
      c.save();c.beginPath();c.rect(0,0,w,h*split);c.clip();
      const r=Math.min(w*.285,h*.31)*(1+.06*pulse);
      const x=w*(.79+(state.reduced?0:(progress-.5)*.08)),y=h*split;
      for(let i=0;i<6;i++){
        c.beginPath();c.arc(x,y,r*(1-i*.14),0,7);
        c.fillStyle=i%2?paper:mode==='mono'?dark:i===0?F.rgb(primary):F.rgb(mix(sec,[40,20,20],.25));c.fill();
      }
      c.restore();
      c.save();c.beginPath();c.rect(0,h*split,w,h*(1-split));c.clip();
      c.strokeStyle=mode==='mono'?paper:F.rgb(mix(accent,[255,255,255],.4));c.lineWidth=Math.max(2,h*.006);
      for(let i=0;i<12;i++){
        c.beginPath();c.arc(w*.06,h*split,r*(.32+i*.065),0,Math.PI*.5);c.stroke();
      }
      c.restore();
      c.fillStyle=dark;c.fillRect(0,h*split-state.settings.divider*.5,w,state.settings.divider);
      c.fillStyle=paper;c.fillRect(0,h*split-state.settings.divider*.5,w*progress,state.settings.divider);
      for (const item of F.assets?.items.filter(item => item.type === 'pool') || []) {
        const image=F.assets.images.get(item.id);if(!image?.complete||!image.naturalWidth)continue;
        c.save();c.globalAlpha=item.opacity;const iw=w*.25*item.scale;c.drawImage(image,item.x*w,item.y*h,iw,iw*image.height/image.width);c.restore();
      }
      const paint=(program,outgoing)=>{if(!program||!state.playerUI.showText)return;c.save();c.globalAlpha=outgoing?1-ease:ease;program.panels.forEach((panel, index) => {
        const lower=index%2,rows=Math.ceil((program.panels.length-lower)/2),row=Math.floor(index/2);
        const y=lower?split+.139:(.095+split)*.5;
        const baseY=(y+(row-(rows-1)*.5)*.12)*h;
        const width=w*.6,side=lower?w*.64:w*.36;
        c.save();c.translate(side+(1-ease)*(lower?-1:1)*w*.07,baseY);
        const opts={x:0,y:0,width,height:h*.112,size:Math.min(w*.11,h*.1)*state.playerUI.typography.lyricScale*state.settings.lyricScale,
          color:lower?paper:dark,minimumOpacity:.76,glow:lower?F.rgb(accent,.5):'rgba(244,241,234,.5)',
          font:F.lyricFonts[state.playerUI.typography.font],weight:panel.emphasis?800:state.playerUI.typography.weight};
        const fit=F.prepareTimedText(c,panel,opts);
        c.fillStyle=lower?(mode==='mono'?dark:F.rgb(mix(primary,[10,14,24],.8))):mode==='mono'?paper:F.rgb(mix(accent,[255,255,255],.72));
        const band=Math.max(...fit.glyphs.map(g=>g.rowWidth),0)+fit.size*.42;
        c.fillRect(-band/2,-fit.lineHeight*fit.rows.length*.5,band,fit.lineHeight*fit.rows.length);
        F.drawTimedText(c,panel,state.lyricRuntime.time,opts);c.restore();
      });c.restore();};
      if(t<1)paint(this.old,true);paint(this.program,false);
      c.font = `500 11px ${F.fontFamily}`; c.fillStyle = paper; c.fillText((Folia.musicName(state.track?.artist) || 'FOLIA') + ' / ' + F.fmt(state.time), w * .06, h * .72);
    }
    dispose() { this.root.replaceChildren(); }
  }
  Folia.visualizerRenderers.set('tempera', TemperaVisualizer);
})();
