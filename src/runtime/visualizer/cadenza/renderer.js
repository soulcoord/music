(() => {
  const F=Folia;
  const smooth=value=>{const t=F.clamp(value);return t*t*(3-2*t);};

  function coverInk(theme) {
    const channels=[theme.primary,theme.accent,theme.secondary].find(color=>color&&Math.max(...color)-Math.min(...color)>=12);
    if(!channels)return 'hsl(215 68% 74%)';
    const [r,g,b]=channels.map(value=>value/255);
    const low=Math.min(r,g,b),high=Math.max(r,g,b),chroma=high-low;
    const hue=high===r?(g-b)/chroma:high===g?2+(b-r)/chroma:4+(r-g)/chroma;
    const light=(high+low)/2;
    const saturation=chroma/(1-Math.abs(2*light-1));
    return `hsl(${Math.round((hue*60+360)%360)} ${Math.round(F.clamp(saturation,.65,.90)*100)}% 73%)`;
  }

  class CadenzaVisualizer extends F.SingleLineRenderer {
    tokens(line){
      if(!line.words.length)return super.tokens(line);
      const timed=line.words.filter(word=>word.text.trim());
      return timed.length?timed:super.tokens(line);
    }

    layout(line,state,words){
      const n=words.length,W=state.width*.88,H=state.height*.52;
      this.field={w:W,h:H};
      let seed=0;for(const ch of line.text||'')seed=(seed*31+ch.charCodeAt(0))>>>0;
      const rnd=()=>(seed=(seed*1664525+1013904223)>>>0)/4294967296;
      const base=Math.min(62,state.width*.079)*state.playerUI.typography.lyricScale*state.settings.lyricScale;
      this.measure ||= document.createElement('canvas').getContext('2d');
      const font=F.lyricFonts[state.playerUI.typography.font]||F.lyricFonts.system;
      this.measure.font=`800 100px ${font}`;
      const widths=words.map(word=>this.measure.measureText(word.text).width/100);
      const spread=.86+(state.settings.spread??1)*.14;
      const tilt=words.map(()=>(rnd()-.5)*5),depth=words.map(()=>rnd()),jit=words.map(()=>[rnd(),rnd()]);
      this.emphasis=depth.map((value,i)=>value>.70||i===0);
      const place=k=>{
        const boxes=[],out=[];let bad=0;
        words.forEach((word,i)=>{
          const fs=base*k*(.76+depth[i]*.34+(this.emphasis[i]?.17:0)),width=widths[i]*fs;
          const angle=Math.abs(tilt[i])*Math.PI/180;
          // Leave clearance for the rotated glyphs and their entry/drift animation.
          const bw=(width+Math.sin(angle)*fs*1.25)*1.15+13;
          const bh=(fs*1.25+Math.sin(angle)*width)*1.15+17;
          const rx=Math.max(0,W/2-bw/2),ry=Math.max(0,H/2-bh/2);
          const a0=-2.4+i*(Math.PI*2/Math.max(n,5))*1.05+(jit[i][0]-.5)*.7,f0=i%2?.72:.38;
          let best=null,bestOv=1e9;
          for(let t=0;t<70;t++){
            const ang=a0+(t%2?1:-1)*Math.ceil(t/2)*.32,fr=Math.min(1,(f0+jit[i][1]*.25)*spread+t*.006);
            const x=Math.cos(ang)*rx*fr,y=Math.sin(ang)*ry*fr;let ov=0;
            for(const q of boxes){
              const ox=Math.min(x+bw/2,q.x+q.w/2)-Math.max(x-bw/2,q.x-q.w/2)+fs*.2,oy=Math.min(y+bh/2,q.y+q.h/2)-Math.max(y-bh/2,q.y-q.h/2)+fs*.1;
              if(ox>0&&oy>0)ov+=ox*oy;
            }
            if(ov<bestOv){bestOv=ov;best={x,y};if(!ov)break}
          }
          if(bestOv>0)bad++;
          boxes.push({x:best.x,y:best.y,w:bw,h:bh});out.push({x:best.x,y:best.y,fs,bw});
        });
        return {out,bad};
      };
      let k=1,res=place(k);
      for(let t=0;t<14&&(res.bad||res.out.some(o=>o.bw>W));t++){k*=.89;res=place(k)}
      this.sizes=res.out.map(o=>o.fs);
      return words.map((word,i)=>({x:res.out[i].x,y:res.out[i].y,margin:0,scale:1,rotation:tilt[i]}));
    }

    decorate(line,state){
      this.line.classList.add('cadenza-cloud');
      const {w,h}=this.field;
      this.line.style.width=w+'px';this.line.style.height=h+'px';
      const duration=Math.max(.001,line.end-line.start);
      const timed=line.words.length&&this.words.some(({word})=>!word.lineTimed&&Number.isFinite(word.start));
      const count=this.words.length;
      this.onsets=this.words.map(({word},i)=>timed&&Number.isFinite(word.start)
        ? F.clamp(word.start,line.start,line.end) : line.start+duration*.90*i/count);
      // Some providers assign a single timestamp to multiple consecutive words.
      for(let i=0;i<count;){
        let end=i+1;
        while(end<count&&this.onsets[end]<=this.onsets[i])end++;
        const start=this.onsets[i],room=Math.min(.30,Math.max(0,(this.onsets[end]??line.end)-start));
        for(let j=i+1;j<end;j++)this.onsets[j]=start+room*(j-i)/(end-i);
        i=end;
      }
      const phase=F.hash(line.text)&1;
      const weight=F.clamp(Number(state.playerUI.typography.weight)||650,400,730);
      this.words.forEach(({root},i)=>{
        root.style.fontSize=this.sizes[i]+'px';
        root.style.fontWeight=this.emphasis[i]?Math.min(800,weight+100):Math.max(400,weight-110);
        root.dataset.cadenzaInk=(i+phase)%2?'cover':'white';
      });
    }

    animate(line,s){
      if(!line)return;
      const time=s.lyricRuntime.time,reduced=s.reduced;
      const lastStart=this.onsets.at(-1)??line.start;
      const fadeDuration=Math.min(.48,Math.max(.05,(line.end-lastStart)*.60));
      const fade=reduced?1:smooth((line.end-time)/fadeDuration);
      F.writeVisualStyle(this.line.style,'--cadenza-cover',coverInk(s.theme));
      for(let i=0;i<this.words.length;i++){
        const {root}=this.words[i],start=this.onsets[i],next=this.onsets[i+1];
        const age=time-start;
        const interval=Math.max(.015,(next??line.end)-start);
        const entry=reduced?1:smooth(age/Math.min(.26,interval*.58));
        const settle=next===undefined?0:reduced?Number(time>=next):smooth((time-next)/.19);
        const opacity=age<0?0:entry*fade*F.lerp(1,this.emphasis[i]?.80:.67,settle);
        const phase=age<0?'waiting':next!==undefined&&time>=next?'held':'focus';
        if(root.dataset.cadenzaPhase!==phase)root.dataset.cadenzaPhase=phase;
        F.writeVisualStyle(root.style,'opacity',opacity.toFixed(3));
        F.writeVisualStyle(root.style,'scale',F.lerp(.91,1,entry).toFixed(3));
        F.writeVisualStyle(root.style,'filter',entry===1||age<0?'none':`blur(${((1-entry)*2.3).toFixed(2)}px)`);
        F.writeVisualStyle(root.style,'--cloud-dy',`${((1-entry)*5).toFixed(2)}px`);
      }
    }
    fit(){}
  }
  F.visualizerRenderers.set('cadenza',CadenzaVisualizer);
})();
