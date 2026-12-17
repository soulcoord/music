(() => {
  const F=Folia;
  class CadenzaVisualizer extends F.SingleLineRenderer {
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
      const tilt=words.map(()=>(rnd()-.5)*8),depth=words.map(()=>rnd()),jit=words.map(()=>[rnd(),rnd()]);
      const place=k=>{
        const boxes=[],out=[];let bad=0;
        words.forEach((word,i)=>{
          const fs=base*k*(.78+depth[i]*.5),width=widths[i]*fs;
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
          boxes.push({x:best.x,y:best.y,w:bw,h:bh});out.push({x:best.x,y:best.y,fs,bw,width});
        });
        return {out,bad};
      };
      let k=1,res=place(k);
      for(let t=0;t<14&&(res.bad||res.out.some(o=>o.bw>W));t++){k*=.89;res=place(k)}
      this.sizes=res.out.map(o=>o.fs);
      this.widths=res.out.map(o=>o.width);
      return words.map((word,i)=>({x:res.out[i].x,y:res.out[i].y,margin:0,scale:1,rotation:tilt[i]}));
    }
    decorate(line,state){
      this.line.classList.add('cadenza-cloud');
      const {w,h}=this.field;
      this.line.style.width=w+'px';this.line.style.height=h+'px';
      const dpr=this.dpr=Math.min(state.dpr||1,1.5),pad=this.pad={x:w*.14,y:h*.3};
      this.cw=w+pad.x*2;this.ch=h+pad.y*2;
      this.sky=F.el('canvas',{class:'cadenza-trace',width:Math.round(this.cw*dpr),height:Math.round(this.ch*dpr),'aria-hidden':'true'},this.line);
      Object.assign(this.sky.style,{inset:'auto',left:-pad.x+'px',top:-pad.y+'px',width:this.cw+'px',height:this.ch+'px'});
      let seed=7;for(const ch of line.text||'')seed=(seed*31+ch.charCodeAt(0))>>>0;
      const rnd=()=>(seed=(seed*1664525+1013904223)>>>0)/4294967296;
      const count=Math.max(22,Math.min(46,Math.round(this.cw*this.ch/13000)));
      this.motes=Array.from({length:count},()=>{const z=rnd();return {x:rnd(),y:rnd(),z,r:z<.3?2.2+rnd()*5:z<.75?1+rnd()*1.6:.5+rnd()*.8,ph:rnd()*6.28,sp:.2+rnd()*.6,ink:rnd()<.22};});
      this.words.forEach((word,i)=>{word.root.style.fontSize=this.sizes[i]+'px'});
    }
    animate(line,s){
      if(!line)return;
      const c=this.sky.getContext('2d'),{w,h}=this.field,{x:px,y:py}=this.pad,dpr=this.dpr,cw=this.cw,ch=this.ch;
      const p=F.lineFraction(s,line),beat=F.stagePulse(s),ac=s.theme.accent,fg=s.theme.foreground||ac;
      const rd=s.reduced,T=rd?0:s.lyricRuntime.time,tt=s.lyricRuntime.time,au=s.audio||{},bass=rd?0:au.bass||0,mid=rd?0:au.mid||0;
      const age=Math.max(0,tt-line.start),sm=x=>{x=F.clamp(x);return x*x*(3-2*x)};
      const out=rd?0:sm((p-.88)/.12),n=this.words.length;
      c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,cw,ch);c.lineCap='round';
      // center halo: visual anchor of the scene
      const hg=c.createRadialGradient(px+w/2,py+h/2,0,px+w/2,py+h/2,Math.min(w,h)*.8);
      hg.addColorStop(0,F.rgb(ac,.1+bass*.06));hg.addColorStop(1,F.rgb(ac,0));c.fillStyle=hg;c.fillRect(0,0,cw,ch);
      c.lineWidth=1;
      for(let k=0;k<2;k++){
        c.strokeStyle=F.rgb(k?fg:ac,.05+mid*.04);c.beginPath();
        for(let j=0;j<=24;j++){const u=j/24,x=u*cw,y=ch*(.32+k*.36)+Math.sin(u*4+k*2+T*.2)*ch*.06*(1+bass*.6);j?c.lineTo(x,y):c.moveTo(x,y)}
        c.stroke();
      }
      for(const m of this.motes){
        const par=.4+m.z*.9,fx=Math.sin(T*.11*m.sp+m.ph)*18*par+Math.cos(T*.07*m.sp+m.ph*2)*10;
        const x=((m.x*cw+fx+T*3*m.sp*(1-m.z*.5))%cw+cw)%cw,y=m.y*ch+Math.cos(T*.13*m.sp+m.ph)*14*par-bass*10*(1-m.z)-out*24*(1-m.z);
        const tw=.55+.45*Math.sin(T*.8*m.sp+m.ph),near=m.z<.3;
        const alpha=(near?.06:m.z<.75?.16:.28)*(.6+tw*.4)*(1+mid*.5)*(1-out*.4),r=m.r*(1+bass*.35);
        if(near){const g=c.createRadialGradient(x,y,0,x,y,r*2.4);g.addColorStop(0,F.rgb(m.ink?fg:ac,alpha*1.6));g.addColorStop(1,F.rgb(ac,0));c.fillStyle=g}
        else c.fillStyle=F.rgb(m.ink?fg:ac,alpha);
        c.beginPath();c.arc(x,y,near?r*2.4:r,0,7);c.fill();
      }
      const pts=this.words.map((word,i)=>{
        const {x,y}=word.config,w0=word.word,ws=w0.start??line.start+(line.end-line.start)*i/n,we=w0.end??line.start+(line.end-line.start)*(i+1)/n;
        const on=word.root.dataset.state==='active',done=word.root.dataset.state==='passed';
        const entry=rd?1:sm(age/.8);
        const gather=rd?0:1-sm((tt-(ws-1))/1),disp=rd?0:sm((tt-we)/4);
        const t=rd?0:T*.5,par=.6+(this.sizes[i]/(Math.max(...this.sizes)||1))*.8;
        const dx=rd?0:Math.sin(t+i*2.1)*2*par,dy=rd?0:Math.cos(t*.9+i*1.3)*3*par;
        const g=Math.max(gather,1-entry);
        const spread=.065*out-.10*(1-entry);
        const gx=x*spread+dx,gy=y*spread-disp*3-(on?3:0)+dy;
        word.root.style.setProperty('--cloud-dx',gx.toFixed(1)+'px');
        word.root.style.setProperty('--cloud-dy',gy.toFixed(1)+'px');
        word.root.style.scale=(.88+.12*(1-g)+(on?.05:0)-out*.05).toFixed(3);
        word.root.style.opacity=done?String(Math.max(.18,.82-disp*.5-out*.25).toFixed(2)):'';
        return {x:px+w/2+x+gx,y:py+h/2+y+gy,g,on,done,disp,i,fs:this.sizes[i]};
      });
      // faint reading path through words (only toward the active word)
      pts.forEach((q,i)=>{
        if(i){
          const a=pts[i-1],mx=(a.x+q.x)/2,my=(a.y+q.y)/2,dx=q.x-a.x,dy=q.y-a.y,len=Math.hypot(dx,dy)||1,bend=(i%2?1:-1)*len*.2;
          const qx=mx-dy/len*bend,qy=my+dx/len*bend,al=(q.on||a.on||a.done?1:.35)*(1-out*.7)*(1-q.disp*.6);
          const gr=c.createLinearGradient(a.x,a.y,q.x,q.y);
          gr.addColorStop(0,F.rgb(ac,0));gr.addColorStop(.5,F.rgb(fg,.2*al));gr.addColorStop(1,F.rgb(ac,0));
          c.strokeStyle=gr;c.lineWidth=1;c.beginPath();c.moveTo(a.x,a.y);c.quadraticCurveTo(qx,qy,q.x,q.y);c.stroke();
        }
        const word=this.words[q.i],bw=this.widths[q.i];
        if(!q.on&&!q.done){
          // unsung: soft particle outline near the center
          c.fillStyle=F.rgb(fg,.22*(1-q.g*.4));
          for(let k=0;k<7;k++){const u=k/6-.5,jy=Math.sin(k*2.7+q.i)*q.fs*.22;c.beginPath();c.arc(q.x+u*bw*1.2,q.y+jy,.9+(k%3)*.4,0,7);c.fill()}
        }
        if(q.on){
          const r=Math.max(bw*1.1,q.fs*1.6),gl=c.createRadialGradient(q.x,q.y,0,q.x,q.y,r);
          gl.addColorStop(0,F.rgb(ac,.2+beat*.08));gl.addColorStop(1,F.rgb(ac,0));c.fillStyle=gl;c.beginPath();c.arc(q.x,q.y,r,0,7);c.fill();
          const k=word.word.lineTimed?p:word.wordProgress,a2=k*Math.PI*2-1.57;
          c.strokeStyle=F.rgb(fg,.4);c.lineWidth=1.2;c.beginPath();c.ellipse(q.x,q.y,r*.8,r*.42,-.3,-1.57,a2);c.stroke();
        }
      });
    }
    fit(){}
  }
  F.visualizerRenderers.set('cadenza',CadenzaVisualizer);
})();
