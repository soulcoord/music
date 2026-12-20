(() => {
  const F = Folia;
  const instrumental = { text: '?', words: [], start: 0, end: Infinity };
  class SonnetVisualizer {
    constructor(root) { this.root = root; root.className = 'sonnet-director'; this.canvas = F.el('canvas', { 'aria-label': 'Sonnet 動態字體海報' }, root); this.nodes = []; this.key = ''; this.prepared = new Map(); this.context = this.canvas.getContext('2d'); }
    prepare(line, state) {
      const cacheKey=[state.revision,line.start,line.text].join('|');
      if(this.prepared.has(cacheKey))return this.prepared.get(cacheKey);
      const phrases = F.Storyboard.phrases(line.text, 4);
      const result=F.timedFragments(line,phrases);
      this.prepared.set(cacheKey,result);if(this.prepared.size>4)this.prepared.delete(this.prepared.keys().next().value);return result;
    }
    update(state) {
      const w=state.width,h=state.height,dpr=F.lyricDpr(state),canvas=this.canvas;
      const pixelWidth=Math.round(w*dpr),pixelHeight=Math.round(h*dpr);
      if(canvas.width!==pixelWidth||canvas.height!==pixelHeight){canvas.width=pixelWidth;canvas.height=pixelHeight;}
      const c=this.context,runtime=state.lyricRuntime,line=runtime.activeLine||runtime.renderLine||runtime.recentCompletedLine||instrumental;
      const n=(runtime.visualLineIndex??runtime.activeLineIndex)+1;
      const key=[state.revision,n-1,line.text].join(':');
      if(key!==this.key){
        this.previous=state.seek||state.reduced?null:this.fragments;
        this.fragments=this.prepare(line,state);this.entered=state.now;this.key=key;
      }
      if(state.reduced||state.seek)this.previous=null;
      c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);
      if(!state.preview&&!state.seek&&F.shouldPreheatLine(runtime.upcomingLine,runtime.time))this.prepare(runtime.upcomingLine,state);
      const duration=F.renderHints(line).enterDuration*1000,tuning=state.settings;
      const t=this.previous&&duration?F.clamp((state.now-this.entered)/duration):1,ease=t*t*(3-2*t);
      if(t===1)this.previous=null;
      const motion=state.reduced?0:tuning.motionScale*({calm:.3,normal:1,chaotic:1.5}[state.playerUI.animationIntensity]||1);
      const beat=state.preview?0:F.stagePulse(state),time=state.reduced?0:state.time;
      const camera=1+Math.sin(time*.24)*.01*tuning.breathScale+beat*.004*tuning.cameraScale;
      const parallax=state.preview?0:(state.pointer?.x||0)*motion*tuning.parallaxScale*12;
      const paper='#fff1dc',accent='#d7b290';
      c.save();c.translate(w/2,h*.4);c.scale(camera,camera);c.translate(-w/2,-h*.4);
      c.translate(Math.sin(time*.13)*6*motion*tuning.driftScale,Math.sin(time*.11)*3*motion*tuning.driftScale);
      c.translate(parallax*.25,0);
      c.textBaseline='middle';c.textAlign='center';c.fillStyle=paper;
      c.font='italic '+Math.max(13,Math.min(25,w*.034))+'px Georgia';
      c.fillText('Sonnet   ·   '+String(n).padStart(2,'0'),w*.5,h*.11);
      c.strokeStyle='#edb88888';c.lineWidth=1;
      for(const x of [.1,.67]){c.beginPath();c.moveTo(w*x,h*.11);c.lineTo(w*(x+.23),h*.11);c.stroke();}
      for(let i=0;i<14;i++){
        c.fillStyle=i<14*F.lineFraction(state,line)?paper:'#d5ae8350';
        c.fillRect(w*(.37+i*.02),h*.697,w*.012,2);
      }

      if(state.playerUI.showText){
        const typo=state.playerUI.typography;
        const options={width:w*.79,height:h*Math.min(.175,.48/this.fragments.length),size:Math.min(w*.128,h*.114)*tuning.lyricScale*typo.lyricScale,
          align:'center',font:F.poemFont(state),weight:Math.min(typo.weight,600),color:paper,minimumOpacity:.68,
          glow:accent,glowBlur:state.preview||state.reduced?0:Math.min(3,tuning.caScale+tuning.ghostScale)};
        if(this.previous&&t<1)this.paint(c,this.previous,state,options,{w,h,time,motion,shift:-ease*.012,alpha:1-ease,outgoing:true});
        this.paint(c,this.fragments,state,options,{w,h,time,motion,shift:(1-ease)*.012,alpha:ease,outgoing:false});
      }
      c.restore();
    }
    paint(c,fragments,state,options,pose){
      const {w,h,time,motion,shift,alpha,outgoing}=pose,tuning=state.settings;
      c.save();c.globalAlpha=alpha;
      for(let i=0;i<fragments.length;i++){
        const fragment=fragments[i],fit=F.prepareTimedText(c,fragment,options);
        c.save();
        const side=i%2?1:-1;
        c.translate(w*(.5+side*(.061+shift*motion*tuning.transitionMotionScale)),
          h*(.409+(i-(fragments.length-1)/2)*Math.min(.166,.48/fragments.length))+Math.sin(time*.35+i)*3*motion*tuning.mgSwimScale);
        const plateHeight=fit.lineHeight*fit.rows.length;
        c.shadowColor='#260410';c.shadowBlur=fit.size*.06;
        c.fillStyle='#d5ae83a8';
        c.fillRect(-fit.maxWidth*.52,plateHeight*.48,fit.maxWidth*1.04*F.lineFraction(state,fragment),1.35);
        const glowBlur=outgoing?Math.min(3,options.glowBlur*tuning.transitionBlurScale):options.glowBlur;
        F.drawTimedText(c,fragment,state.lyricRuntime.time,{...options,prepared:fit,timed:!outgoing&&!state.reduced,glowBlur});
        if(!outgoing&&shift&&motion&&!state.preview&&tuning.transitionGlitchScale){
          c.fillStyle=F.rgb(F.lyricPalette(state.theme).accent,Math.min(.5,shift*8*tuning.transitionGlitchScale));
          c.fillRect(-fit.maxWidth*.5,plateHeight*.49-1,fit.maxWidth+fit.size*.32,1);
        }
        c.restore();
      }
      c.restore();
    }
    dispose() { this.root.replaceChildren(); }
  }
  Folia.visualizerRenderers.set('sonnet', SonnetVisualizer);
})();
