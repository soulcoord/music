(() => {
  const F = Folia;
  class TemperaVisualizer {
    constructor(root) { this.root = root; root.className = 'tempera-director'; this.canvas = F.el('canvas', { 'aria-label': 'Tempera 色塊與歌詞構圖' }, root); this.key = ''; this.nodes = []; this.prepared = new Map(); }
    compile(line, state) {
      const cacheKey=[state.revision,line.start,line.text,state.settings.shots].join('|');
      if(this.prepared.has(cacheKey))return this.prepared.get(cacheKey);
      const random = F.random(F.hash(line.start + ':' + line.text)), split = .38 + random() * .095;
      const phrases = state.settings.shots === 1 ? [line.text] : F.Storyboard.phrases(line.text, state.settings.shots);
      const result={split,panels:F.timedFragments(line,phrases)};
      this.prepared.set(cacheKey,result);if(this.prepared.size>4)this.prepared.delete(this.prepared.keys().next().value);return result;
    }
    update(state) {
      const w = state.width, h = state.height, dpr = Math.min(1.5, state.dpr || 1), canvas = this.canvas;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
      const c = canvas.getContext('2d'), line = state.lyricRuntime.activeLine || state.lyricRuntime.renderLine || state.lyricRuntime.recentCompletedLine || { text: state.track?.title || '♪', words: [], start: 0, end: Infinity };
      const key = state.revision + ':' + (state.lyricRuntime.visualLineIndex ?? state.lyricRuntime.activeLineIndex) + ':' + line.text + ':' + state.settings.shots;
      if (key !== this.key) { this.old = this.program; this.program = this.compile(line, state); this.key = key; this.entered = state.now; }
      if(F.shouldPreheatLine(state.lyricRuntime.upcomingLine,state.lyricRuntime.time))this.compile(state.lyricRuntime.upcomingLine,state);
      const duration=Math.min(F.renderHints(line).enterDuration*1000,(line.end-line.start)*350);
      const t = state.seek || state.reduced || !this.old || !duration ? 1 : F.clamp((state.now - this.entered) / duration), ease = t * t * (3 - 2 * t);
      const split = F.lerp(this.old?.split ?? this.program.split, this.program.split, ease), mode = state.settings.colorMode;
      const accent=state.theme.accent;
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
      const progress=F.lineFraction(state,line);
      const dark='#213c44',paper='#fff4df',mono=mode==='mono';
      const wash=c.createLinearGradient(0,0,w,h*split);
      wash.addColorStop(0,mono?'#f2efe9':'#f4d5be');
      wash.addColorStop(1,mono?'#dddcd9':mode==='gradient'?F.rgb(accent.map(v=>v*.27+174)):'#f8e8cf');
      c.fillStyle=wash;c.fillRect(0,0,w,h);
      const phase=state.reduced?0:state.time*.28;
      const seam=x=>h*(split+.023*Math.sin(x*5+phase)+.008*Math.cos(x*9-phase));
      const water=c.createLinearGradient(0,h*split,w,h);
      water.addColorStop(0,mono?'#414242':'#41696e');water.addColorStop(1,mono?'#212125':'#142935');
      c.beginPath();c.moveTo(0,h);
      for(let j=0;j<=80;j++)c.lineTo(w*j/80,seam(j/80));
      c.lineTo(w,h);c.fillStyle=water;c.fill();
      if(state.settings.divider){
        c.beginPath();c.moveTo(0,seam(0));
        for(let j=0;j<=80;j++){const u=j*progress/80;c.lineTo(w*u,seam(u));}
        c.strokeStyle=paper;c.lineWidth=state.settings.divider*.75;c.stroke();
      }
      for (const item of F.assets?.items.filter(item => item.type === 'pool') || []) {
        const image=F.assets.images.get(item.id);if(!image?.complete||!image.naturalWidth)continue;
        c.save();c.globalAlpha=item.opacity;const iw=w*.25*item.scale;c.drawImage(image,item.x*w,item.y*h,iw,iw*image.height/image.width);c.restore();
      }
      const paint=(program,outgoing)=>{if(!program||!state.playerUI.showText)return;c.save();c.globalAlpha=outgoing?1-ease:ease;program.panels.forEach((panel, index) => {
        const lower=index%2,rows=Math.ceil((program.panels.length-lower)/2),row=Math.floor(index/2);
        const y=lower?split+.139:(.095+split)*.5;
        const baseY=(y+(row-(rows-1)*.5)*.12)*h;
        const width=w*.68,side=lower?w*.602:w*.394;
        c.save();c.translate(side+(outgoing?-ease:1-ease)*(lower?-1:1)*w*.018,baseY);
        const opts={x:0,y:0,width,height:h*(rows>1?.108:.19),size:Math.min(w*.129,h*.112)*state.playerUI.typography.lyricScale*state.settings.lyricScale,
          color:lower?paper:dark,minimumOpacity:.8,glowBlur:0,glow:lower?F.rgb(accent,.5):'rgba(244,241,234,.5)',
          font:F.poemFont(state),weight:Math.min(600,state.playerUI.typography.weight)};
        const fit=F.prepareTimedText(c,panel,opts);
        F.drawTimedText(c,panel,state.lyricRuntime.time,opts);c.restore();
      });c.restore();};
      if(t<1)paint(this.old,true);paint(this.program,false);
      c.font = `500 11px ${F.fontFamily}`; c.fillStyle = paper; c.fillText((Folia.musicName(state.track?.artist) || 'FOLIA') + ' / ' + F.fmt(state.time), w * .06, h * .72);
    }
    dispose() { this.root.replaceChildren(); }
  }
  Folia.visualizerRenderers.set('tempera', TemperaVisualizer);
})();
