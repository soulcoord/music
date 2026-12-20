(() => {
  class PartitaVisualizer extends Folia.SingleLineRenderer {
    build(line, state) { this.columns = []; super.build(line, state); }
    wordParent(word, index, state) {
      const count = Math.min(state.width<550?4:6,state.settings.columns, Math.max(1, this.displayWords.length));
      const bucket = Math.min(count - 1, Math.floor(index*count/this.displayWords.length));
      return this.columns[bucket] ||= Folia.el('div', { class: 'partita-column' }, this.line);
    }
    decorate(line,s){
      const F=Folia,w=s.width,h=s.height*.7,c=F.lyricSheet(this.root,s,w,h),rand=F.random(517);
      this.line.style.fontFamily=F.poemFont(s);
      this.line.style.fontSize=Math.min(w/(this.columns.length*1.9+1),h*.16)*s.settings.lyricScale*s.playerUI.typography.lyricScale+'px';
      this.sun=F.el('i',{class:'score-sun','aria-hidden':'true'},this.root);
      for(let layer=0;layer<5;layer++){
        const y=h*(.54+layer*.093),amp=h*(.18-layer*.02);
        const ridge=x=>y+amp*(Math.sin(x*7+layer*2)+.27*Math.cos(x*24+layer)+.13*Math.sin(x*77+layer)+.046*Math.cos(x*194))-Math.abs(x-.5)*h*.31;
        const wash=c.createLinearGradient(0,y-amp*1.65,0,y+amp);
        wash.addColorStop(0,['#e5d7ac','#93dfd2','#478f98','#19596a','#052233'][layer]);wash.addColorStop(1,'#19384a00');
        c.beginPath();c.moveTo(0,h);
        for(let x=0;x<=w;x+=2)c.lineTo(x,ridge(x/w)+rand()*3);
        c.lineTo(w,h);c.fillStyle=wash;c.fill();
        for(let j=0;j<w*.32;j++){
          const x=rand()*w,v=ridge(x/w);
          c.fillStyle='rgba(206,236,218,'+rand()*.12+')';c.fillRect(x,v,1,rand()*h*.07);
        }
      }
      c.strokeStyle='#ffdf95aa';
      for(let i=0;i<10;i++){
        const x=w*(.64+rand()*.28),y=h*(.1+rand()*.18),r=w*(.003+.007*rand());
        c.beginPath();c.moveTo(x-r,y-r*.3);c.quadraticCurveTo(x,y-r*.4,x,y+r*.35);c.quadraticCurveTo(x+r*.35,y-r*.55,x+r,y-r*.52);c.stroke();
      }
      this.line.classList.add('partita-score');
      this.columns.forEach((column,i)=>{
        column.style.setProperty('--step',(i%3)*.83+'em');
        const notes=this.words.filter(w=>w.root.parentNode===column);
        column.start=notes[0].word.start;column.end=notes.at(-1).word.end;
        Folia.el('i',{class:'score-note','aria-hidden':'true'},column);
      });
    }
    animate(line,s){
      if(!line)return;
      this.sun.style.translate=s.reduced?'none':'0 '+(1-Folia.lineFraction(s,line))*8+'%';
      this.columns.forEach((col,i)=>{
        const p=Folia.lineFraction(s,col);
        col.style.setProperty('--note',p*100+'%');
        col.classList.toggle('sounding',p>0&&p<1);
        col.style.translate=s.reduced?'none':'0 '+Math.sin(s.time*.4+i)*2.5+'px';
      });
    }
    fit(s){
      if(!this.line||this.fitKey===this.key)return;
      this.fitKey=this.key;
      let size=parseFloat(this.line.style.fontSize);
      for(let n=0;n<16;n++){
        if(this.line.scrollHeight<s.height*.53&&this.line.scrollWidth<=this.root.clientWidth*.93)break;
        this.line.style.fontSize=(size*=.87)+'px';
      }
    }
  }
  Folia.visualizerRenderers.set('partita', PartitaVisualizer);
})();
