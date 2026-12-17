(() => {
  const F = Folia;
  const instrumental = { text: '?', words: [], start: 0, end: Infinity };
  class SonnetVisualizer {
    constructor(root) { this.root = root; root.className = 'sonnet-director'; this.canvas = F.el('canvas', { 'aria-label': 'Sonnet 動態字體海報' }, root); this.nodes = []; this.key = ''; this.prepared = new Map(); this.context = this.canvas.getContext('2d'); }
    prepare(line, state) {
      const cacheKey=[state.revision,line.start,line.text].join('|');
      if(this.prepared.has(cacheKey))return this.prepared.get(cacheKey);
      const phrases = F.Storyboard.phrases(line.text, 4);
      let wordOffset=0,phraseOffset=0;
      const words=line.words.map(word=>{
        const match=line.text.indexOf(word.text,wordOffset),from=match<0?wordOffset:match;
        wordOffset=from+word.text.length;
        return {word,from,to:wordOffset};
      });
      const result=phrases.map((text,index)=>{
        const from=phraseOffset,to=from+text.length;
        phraseOffset=to;
        const timed=[];
        for(const span of words){
          if(span.to<=from||span.from>=to)continue;
          if(span.from>=from&&span.to<=to){timed.push(span.word);continue;}
          const start=Math.max(from,span.from)-span.from,end=Math.min(to,span.to)-span.from;
          const windows=F.prepareWordGlow(span.word).windows;
          const first=F.graphemes(span.word.text.slice(0,start)).length;
          const last=F.graphemes(span.word.text.slice(0,end)).length-1;
          timed.push({text:span.word.text.slice(start,end),start:windows[first].start,end:windows[last].end});
        }
        return {text,words:timed,start:line.start,end:line.end,x:index%2?.25:.128,
          y:.424+(index-(phrases.length-1)/2)*.134,angle:-.055};
      });
      this.prepared.set(cacheKey,result);if(this.prepared.size>4)this.prepared.delete(this.prepared.keys().next().value);return result;
    }
    update(state) {
      const w=state.width,h=state.height,dpr=F.lyricDpr(state),canvas=this.canvas;
      const pixelWidth=Math.round(w*dpr),pixelHeight=Math.round(h*dpr);
      if(canvas.width!==pixelWidth||canvas.height!==pixelHeight){canvas.width=pixelWidth;canvas.height=pixelHeight;}
      const c=this.context,runtime=state.lyricRuntime,line=runtime.activeLine||runtime.renderLine||instrumental;
      const n=(runtime.visualLineIndex??runtime.activeLineIndex)+1;
      const key=[state.revision,n,line.text].join(':');
      if(key!==this.key){
        this.previous=state.seek||state.reduced?null:this.fragments;
        this.fragments=this.prepare(line,state);this.entered=state.now;this.key=key;
      }
      if(state.reduced||state.seek)this.previous=null;
      c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);
      if(!state.preview&&!state.seek&&F.shouldPreheatLine(runtime.upcomingLine,runtime.time))this.prepare(runtime.upcomingLine,state);
      const duration=F.renderHints(line).enterDuration*1000,tuning=state.settings;
      const t=this.previous&&duration?F.clamp((state.now-this.entered)/duration):1,ease=1-(1-t)**3;
      if(t===1)this.previous=null;
      const motion=state.reduced?0:tuning.motionScale*({calm:.3,normal:1,chaotic:1.5}[state.playerUI.animationIntensity]||1);
      const beat=state.preview?0:F.stagePulse(state),time=state.reduced?0:state.time;
      const camera=1+Math.sin(time*.24)*.01*tuning.breathScale+beat*.014*tuning.cameraScale;
      const parallax=state.preview?0:(state.pointer?.x||0)*motion*tuning.parallaxScale*12;
      const palette=F.lyricPalette(state.theme),paper=F.rgb(palette.lyricActive),accent=F.rgb(palette.accent);
      const ink=F.rgb(palette.canvas.map((value,i)=>Math.round(value*.65+palette.primary[i]*.1)));
      c.save();c.translate(w/2,h*.4);c.scale(camera,camera);c.translate(-w/2,-h*.4);
      c.translate(Math.sin(time*.13)*6*motion*tuning.driftScale,Math.sin(time*.11)*3*motion*tuning.driftScale);
      c.save();c.translate(parallax,0);
      c.fillStyle=F.rgb(palette.primary,.82);c.fillRect(w*.08,h*.15,w*.36,h*.5);
      c.beginPath();c.arc(w*.7,h*.32,Math.min(w*.205,h*.215)*(1+beat*.04),0,Math.PI*2);
      c.fillStyle=F.rgb(palette.secondary,.88);c.fill();c.clip();
      c.fillStyle=ink;c.globalAlpha=.58;
      const stripes=state.preview?14:24,spacing=h*.31/stripes;
      for(let i=0;i<stripes;i++)c.fillRect(w*.45,h*.31+(i+(time*.23)%1)*spacing,w*.52,h*.0015+i*.18);
      c.restore();

      c.textBaseline='middle';c.textAlign='center';c.font='900 '+Math.min(w*.32,h*.4)+'px Arial';
      c.lineWidth=1;c.strokeStyle=F.rgb(palette.lyricActive,.48);
      c.strokeText(String(Math.max(0,n)).padStart(2,'0'),w*.412,h*.42);
      c.fillStyle=paper;c.font='500 '+Math.max(10,Math.min(14,w*.016))+'px monospace';c.textAlign='left';
      c.fillText('SONNET   /   '+String(n).padStart(2,'0'),w*.08,h*.13);
      c.fillStyle=accent;c.fillRect(w*.08,h*.69,w*.84*F.lineFraction(state,line),2);
      c.textAlign='right';c.fillStyle=paper;c.fillText(F.fmt(state.time),w*.92,h*.68);

      if(state.playerUI.showText){
        const typo=state.playerUI.typography;
        const options={width:w*.655,height:h*.125,size:Math.min(w*.112,h*.105)*tuning.lyricScale*typo.lyricScale,
          align:'left',font:F.lyricFonts[typo.font],weight:typo.weight,color:paper,minimumOpacity:.68,
          glow:accent,glowBlur:state.preview||state.reduced?0:Math.min(3,tuning.caScale+tuning.ghostScale)};
        if(this.previous&&t<.45)this.paint(c,this.previous,state,options,{w,h,time,motion,shift:-t*.022,alpha:(1-t/.45)*.28,outgoing:true});
        this.paint(c,this.fragments,state,options,{w,h,time,motion,shift:(1-ease)*.04,alpha:.7+.3*ease,outgoing:false});
      }
      c.restore();
    }
    paint(c,fragments,state,options,pose){
      const {w,h,time,motion,shift,alpha,outgoing}=pose,tuning=state.settings;
      c.save();c.globalAlpha=alpha;
      for(let i=0;i<fragments.length;i++){
        const fragment=fragments[i],fit=F.prepareTimedText(c,fragment,options);
        c.save();
        c.translate(w*(fragment.x+shift*motion*tuning.transitionMotionScale),
          h*fragment.y+Math.sin(time*.35+i)*2*motion*tuning.mgSwimScale);
        c.rotate(fragment.angle*motion);
        const plateHeight=fit.lineHeight*fit.rows.length;
        c.fillStyle=F.rgb(F.lyricPalette(state.theme).canvas,.96);
        c.fillRect(-fit.size*.16,-plateHeight*.49,fit.maxWidth+fit.size*.32,plateHeight*.98);
        const glowBlur=outgoing?Math.min(3,options.glowBlur*tuning.transitionBlurScale):options.glowBlur;
        F.drawTimedText(c,fragment,state.lyricRuntime.time,{...options,prepared:fit,timed:!outgoing&&!state.reduced,glowBlur});
        if(!outgoing&&shift&&motion&&!state.preview&&tuning.transitionGlitchScale){
          c.fillStyle=F.rgb(F.lyricPalette(state.theme).accent,Math.min(.5,shift*8*tuning.transitionGlitchScale));
          c.fillRect(-fit.size*.16,plateHeight*.49-1,fit.maxWidth+fit.size*.32,1);
        }
        c.restore();
      }
      c.restore();
    }
    dispose() { this.root.replaceChildren(); }
  }
  Folia.visualizerRenderers.set('sonnet', SonnetVisualizer);
})();
