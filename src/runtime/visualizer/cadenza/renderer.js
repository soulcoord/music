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
      this.sky=F.el('canvas',{class:'cadenza-trace',width:Math.round(w),height:Math.round(h),'aria-hidden':'true'},this.line);
      for(const word of this.words){
        const size=Math.min(62,state.width*.079)*state.playerUI.typography.lyricScale*state.settings.lyricScale;
        word.root.style.fontSize=Math.min(size,h/rows*.39,w/cols*.67/Math.max(1,F.graphemes(word.word.text).length))+'px';
      }
    }
    animate(line,s){
      if(!line)return;
      const c=this.sky.getContext('2d'),{w,h}=this.field,p=F.lineFraction(s,line),beat=F.stagePulse(s),ac=s.theme.accent,fg=s.theme.foreground||ac;
      c.clearRect(0,0,w,h);
      const points=this.words.map((word,i)=>{
        const t=s.reduced?0:p*5;
        const dx=s.reduced?0:Math.sin(t+i*2)*5,dy=s.reduced?0:Math.cos(t+i)*7;
        word.root.style.setProperty('--cloud-dx',dx+'px');word.root.style.setProperty('--cloud-dy',dy+'px');
        return [w/2+word.config.x+dx,h/2+word.config.y+dy];
      });
      points.forEach(([x,y],i)=>{
        const word=this.words[i],on=word.root.dataset.state==='active';
        if(i){
          const [a,b]=points[i-1],g=c.createLinearGradient(a,b,x,y);
          g.addColorStop(0,F.rgb(ac,0));g.addColorStop(.35,F.rgb(ac,.4));g.addColorStop(.65,F.rgb(fg,.55));g.addColorStop(1,F.rgb(ac,0));
          c.strokeStyle=g;c.lineWidth=1.4;c.beginPath();c.moveTo(a,b);c.lineTo(x,y);c.stroke();
          const k=word.word.lineTimed?p:word.wordProgress;
          c.fillStyle=F.rgb(fg,.9);c.beginPath();c.arc(a+(x-a)*k,b+(y-b)*k,2.4,0,7);c.fill();
        }
        const r=Math.min(w/this.field.cols*.38,parseFloat(word.root.style.fontSize)*1.3);
        c.save();c.translate(x,y);c.rotate(-.32);
        c.strokeStyle=on?F.rgb(fg,.65):F.rgb(ac,.26);c.beginPath();c.ellipse(0,0,r*1.15,r*.69,0,0,7);c.stroke();
        if(on){const a=p*6+i;c.fillStyle=F.rgb(fg,.95);c.shadowColor=F.rgb(ac,.5);c.shadowBlur=5;c.beginPath();c.arc(Math.cos(a)*r*1.15,Math.sin(a)*r*.69,3+beat*3,0,7);c.fill();}
        c.restore();
      });
    }
    fit(){}
  }
  F.visualizerRenderers.set('cadenza',CadenzaVisualizer);
})();
