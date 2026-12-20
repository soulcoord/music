(() => {
  class TiltVisualizer extends Folia.SingleLineRenderer {
    build(line, state) { this.segments = []; super.build(line, state); }
    wordParent(word, index, state) {
      const count = Math.min(state.settings.segments, Math.max(1, this.displayWords.length));
      const bucket = Math.min(count - 1, Math.floor(index*count/this.displayWords.length));
      if (!this.segments[bucket]) {
        const segment = this.segments[bucket] = Folia.el('div', { class: 'tilt-segment ' + (bucket % 2 ? 'secondary' : 'primary') }, this.line);
        segment.style.setProperty('--segment-angle', bucket % 2 ? state.settings.angle + 'deg' : '0deg');
      }
      return this.segments[bucket];
    }
    fit(s){
      if(!this.line||this.fitKey===this.key)return;
      this.fitKey=this.key;
      let size=parseFloat(this.line.style.getPropertyValue('--shout'));
      for(let i=0;i<22;i++){
        if(this.line.offsetHeight<s.height*.56&&this.line.scrollWidth<=s.width*.94)break;
        this.line.style.fontSize=(size*=.912)+'px';
      }
    }
    layout(line, state, words) { return words.map((word, index) => ({ y: (index % 2 ? 1 : -1) * state.settings.stagger * 1.2, margin: .06 })); }
    animate(line,state){
      if(!line)return;
      this.segments.forEach((rail,i)=>{
        const k=Folia.lineFraction(state,rail.timing);
        rail.style.setProperty('--sweep',(100*k).toFixed(1)+'%');
        const hit=state.reduced?0:Math.sin(k*Math.PI);
        rail.style.translate=state.reduced?'none':(i%2?-1:1)*(1-k)*2.8+'% 0';
        rail.style.scale=1+hit*.018;
        rail.classList.toggle('hot',k>0&&k<1);
      });
    }
    decorate(line, state) {
      this.segments.forEach((rail,i)=>{
        const tokens=this.words.filter(w=>w.root.parentNode===rail);
        rail.timing={start:tokens[0].word.start,end:tokens.at(-1).word.end};
        rail.style.setProperty('--segment-angle',state.settings.angle*(i%2?.58:.32)+'deg');
      });
      this.line.classList.add('tilt-composition');
      this.line.style.setProperty('--shout',Math.min(state.width*.116,state.height*.145,124)*state.settings.lyricScale*state.playerUI.typography.lyricScale+'px');
      this.line.style.fontFamily=Folia.poemFont(state);
      this.line.dataset.scheme = state.settings.colorScheme;
      this.words.forEach(word => {
        word.glyphBodies.forEach((node, index) => { node.classList.add('tilt-character'); node.style.setProperty('--char-delay', index * .015 + 's'); });
      });
    }
  }
  Folia.visualizerRenderers.set('tilt', TiltVisualizer);
})();
