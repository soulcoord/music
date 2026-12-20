/* A short verse runs down the sky. Longer lines flow across the horizon. */
(() => {
  const F=Folia;
  class Letter extends F.SingleLineRenderer {
    tokens(line){
      return line.words.length&&line.words.map(w=>w.text).join('')===line.text?line.words:super.tokens(line);
    }
    layout(line,state,words){return words.map(()=>({margin:0}));}
    decorate(line,state){
      const text=line.text.trim(),count=Array.from(text).length;
      const upright=state.settings.flow!=='horizontal'&&count<=13&&
        !/[a-z]{2}/i.test(text)&&/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(text);
      this.line.classList.toggle('letter-upright',upright);
      this.line.style.letterSpacing=state.settings.tracking+'em';
      this.line.style.fontFamily=state.playerUI.typography.font==='system'
        ?'"DFKai-SB","STKaiti","Noto Serif TC",serif':F.lyricFonts[state.playerUI.typography.font];
      this.line.style.setProperty('--letter-weight',state.playerUI.typography.weight);
      this.line.style.setProperty('--letter-ink',state.settings.ink==='gold'?'color-mix(in srgb,var(--lyric-accent) 55%,var(--lyric-fg))':'var(--lyric-fg)');
      F.el('i',{class:'letter-seal','aria-hidden':'true',text:'月箋'},this.line);
      this.lune=F.el('i',{class:'letter-moon','aria-hidden':'true'},this.line);
      this.rule=F.el('i',{class:'letter-rule','aria-hidden':'true'},this.line);
    }
    animate(line,state){
      if(!line||!this.rule)return;
      const progress=F.clamp((state.lyricRuntime.time-line.start)/Math.max(.001,line.end-line.start));
      this.lune.style.setProperty('--phase',state.reduced?'38%':(33+progress*19)+'%');
      this.rule.style.setProperty('--mark',state.reduced?'50%':(progress*100).toFixed(2)+'%');
    }
    fit(state,fontSize){
      if(!this.line||!this.root.contains(this.line))return;
      const key=this.key+'|'+fontSize;
      if(key===this.fitKey)return;
      this.fitKey=key;
      const upright=this.line.classList.contains('letter-upright');
      const w=state.width,h=state.height,portrait=w<h;
      const maxHeight=h*(upright?(portrait?.46:.53):portrait?.245:.32);
      let size=Math.min(fontSize*1.34,h*.109,w*(portrait?.123:.066));
      this.line.style.fontSize=size+'px';
      for(let i=0;i<10;i++){
        const ratio=Math.min(maxHeight/Math.max(1,this.line.offsetHeight),this.root.clientWidth/Math.max(1,this.line.scrollWidth));
        if(ratio>=.995)break;
        size*=Math.min(.93,ratio+.04);
        this.line.style.fontSize=size+'px';
      }
    }
    updateLeaf(state,phase){
      this.root.classList.toggle('letter-portrait',state.width<state.height);
      super.updateLeaf(state,phase);
    }
  }
  F.visualizerRenderers.set('letter',Letter);
})();
