(() => {
  const F=Folia;
  class CadenzaVisualizer extends F.SingleLineRenderer {
    layout(line,state,words){
      const n=words.length,portrait=state.width<state.height;
      const cols=Math.min(n,portrait?2:n<=5?n:Math.ceil(Math.sqrt(n*1.7)));
      const rows=Math.ceil(n/cols),spread=.68+state.settings.spread*.16;
      this.field={w:state.width*.88,h:state.height*.5,cols,rows};
      return words.map((word,i)=>{
        const row=Math.floor(i/cols),count=Math.min(cols,n-row*cols);
        const col=row%2?count-1-i%cols:i%cols;
        const u=count===1?0:col/(count-1)-.5;
        const v=(row+.5)/rows-.5+(i%2?1:-1)*.19/rows;
        return {x:u*this.field.w*spread*(1-1/cols),y:v*this.field.h,margin:0,scale:1,rotation:0};
      });
    }
    decorate(line,state){
      this.line.classList.add('cadenza-cloud');
      const {w,h,cols,rows}=this.field;
      this.line.style.width=w+'px';this.line.style.height=h+'px';
      const dpr=this.dpr=Math.min(state.dpr||1,1.5),pad=this.pad={x:w*.14,y:h*.3};
      this.cw=w+pad.x*2;this.ch=h+pad.y*2;
      this.sky=F.el('canvas',{class:'cadenza-trace',width:Math.round(this.cw*dpr),height:Math.round(this.ch*dpr),'aria-hidden':'true'},this.line);
      Object.assign(this.sky.style,{left:-pad.x+'px',top:-pad.y+'px',width:this.cw+'px',height:this.ch+'px',inset:'auto'});
      this.sky.style.left=-pad.x+'px';this.sky.style.top=-pad.y+'px';
      let seed=0;for(const ch of line.text||'')seed=(seed*31+ch.charCodeAt(0))>>>0;
      const rnd=()=>(seed=(seed*1664525+1013904223)>>>0)/4294967296;
      const area=this.cw*this.ch,count=Math.max(26,Math.min(70,Math.round(area/9000)));
      this.motes=Array.from({length:count},()=>{const z=rnd();return {x:rnd(),y:rnd(),z,r:z<.3?2.2+rnd()*5:z<.75?1+rnd()*1.6:.5+rnd()*.8,ph:rnd()*6.28,sp:.2+rnd()*.6,ink:rnd()<.22};});
      for(const word of this.words){
        const size=Math.min(62,state.width*.079)*state.playerUI.typography.lyricScale*state.settings.lyricScale;
        word.root.style.fontSize=Math.min(size,h/rows*.39,w/cols*.67/Math.max(1,F.graphemes(word.word.text).length))+'px';
      }
    }
    animate(line,s){
      if(!line)return;
      const c=this.sky.getContext('2d'),{w,h}=this.field,{x:px,y:py}=this.pad,dpr=this.dpr,cw=this.cw,ch=this.ch;
      const p=F.lineFraction(s,line),beat=F.stagePulse(s),ac=s.theme.accent,fg=s.theme.foreground||ac;
      const rd=s.reduced,T=rd?0:s.lyricRuntime.time,au=s.audio||{},bass=rd?0:au.bass||0,mid=rd?0:au.mid||0;
      const age=Math.max(0,s.lyricRuntime.time-line.start),sm=x=>{x=F.clamp(x);return x*x*(3-2*x)};
      const out=rd?0:sm((p-.86)/.14);
      c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,cw,ch);
      c.lineCap='round';
      // flow-field ink strands + bokeh motes, far to near
      c.lineWidth=1;
      for(let k=0;k<4;k++){
        c.strokeStyle=F.rgb(k%2?fg:ac,.05+.05*(k/3)+mid*.05);c.beginPath();
        for(let j=0;j<=24;j++){
          const u=j/24,x=u*cw,y=ch*(.2+k*.2)+Math.sin(u*5+k*1.7+T*.22*(1+k*.3))*ch*.07*(1+bass*.8)+Math.sin(u*11-T*.3+k)*ch*.02;
          j?c.lineTo(x,y):c.moveTo(x,y);
        }
        c.stroke();
      }
      for(const m of this.motes){
        const par=.4+m.z*.9,fx=Math.sin(T*.11*m.sp+m.ph)*18*par+Math.cos(T*.07*m.sp+m.ph*2)*10;
        const x=((m.x*cw+fx+T*3*m.sp*(1-m.z*.5))%cw+cw)%cw,y=m.y*ch+Math.cos(T*.13*m.sp+m.ph)*14*par-bass*10*(1-m.z)-out*24*(1-m.z);
        const tw=.55+.45*Math.sin(T*.8*m.sp+m.ph),near=m.z<.3;
        const alpha=(near?.07:m.z<.75?.2:.34)*(.6+tw*.4)*(1+mid*.5)*(1-out*.4);
        const r=m.r*(1+bass*.35);
        if(near){const g=c.createRadialGradient(x,y,0,x,y,r*2.4);g.addColorStop(0,F.rgb(m.ink?fg:ac,alpha*1.6));g.addColorStop(1,F.rgb(ac,0));c.fillStyle=g;}
        else c.fillStyle=F.rgb(m.ink?fg:ac,alpha);
        c.beginPath();c.arc(x,y,near?r*2.4:r,0,7);c.fill();
      }
      // words: focus gather on entry, dissolve outward on exit, breathing drift
      const pts=this.words.map((word,i)=>{
        const {x,y}=word.config,delay=i*.07,e=rd?1:sm((age-delay)/.7),t=rd?0:T*.6;
        const dx=rd?0:Math.sin(t+i*2)*4*e+bass*2*Math.sin(i),dy=rd?0:Math.cos(t*.9+i)*5*e;
        const gx=(1-e)*-x*.28+out*x*.22,gy=(1-e)*-y*.28+out*y*.3-(1-e)*6;
        word.root.style.setProperty('--cloud-dx',(dx+gx).toFixed(1)+'px');
        word.root.style.setProperty('--cloud-dy',(dy+gy).toFixed(1)+'px');
        word.root.style.scale=(.9+.1*e-out*.06).toFixed(3);
        return [px+w/2+x+dx+gx,py+h/2+y+dy+gy,e];
      });
      pts.forEach(([x,y,e],i)=>{
        const word=this.words[i],on=word.root.dataset.state==='active',fs=parseFloat(word.root.style.fontSize)||24;
        if(i){
          const [a,b]=pts[i-1],mx=(a+x)/2,my=(b+y)/2,dxy=x-a,dyy=y-b,len=Math.hypot(dxy,dyy)||1,bend=(i%2?1:-1)*len*.22;
          const qx=mx-dyy/len*bend,qy=my+dxy/len*bend,alpha=Math.min(e,pts[i-1][2])*(1-out*.7);
          const g=c.createLinearGradient(a,b,x,y);
          g.addColorStop(0,F.rgb(ac,0));g.addColorStop(.4,F.rgb(ac,.32*alpha));g.addColorStop(.7,F.rgb(fg,.42*alpha));g.addColorStop(1,F.rgb(ac,0));
          c.strokeStyle=g;c.lineWidth=1.1;c.beginPath();c.moveTo(a,b);c.quadraticCurveTo(qx,qy,x,y);c.stroke();
          const k=word.word.lineTimed?p:word.wordProgress,u=1-k,bx=u*u*a+2*u*k*qx+k*k*x,by=u*u*b+2*u*k*qy+k*k*y;
          if(k>0&&k<1){c.fillStyle=F.rgb(fg,.85*alpha);c.beginPath();c.arc(bx,by,2+beat*1.5,0,7);c.fill();}
        }
        const r=Math.min(w/this.field.cols*.38,fs*1.3),rot=-.32+Math.sin(T*.2+i)*.05;
        c.save();c.translate(x,y);c.rotate(rot);
        c.strokeStyle=on?F.rgb(fg,.55*e):F.rgb(ac,.2*e);c.lineWidth=1;
        c.beginPath();c.ellipse(0,0,r*1.15,r*.69,0,0,7);c.stroke();
        c.strokeStyle=F.rgb(ac,.1*e);c.beginPath();c.ellipse(0,0,r*1.5,r*.9,0,0,7);c.stroke();
        if(on){const a=p*6+i;c.fillStyle=F.rgb(fg,.9);c.beginPath();c.arc(Math.cos(a)*r*1.15,Math.sin(a)*r*.69,2.6+beat*2.5,0,7);c.fill();
          c.strokeStyle=F.rgb(fg,.5);c.lineWidth=1.4;c.beginPath();c.ellipse(0,0,r*1.15,r*.69,0,a-.9,a);c.stroke();}
        c.restore();
      });
    }
    fit(){}
  }
  F.visualizerRenderers.set('cadenza',CadenzaVisualizer);
})();
