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
    layout(line, state, words) { return words.map((word, index) => ({ y: (index % 2 ? 1 : -1) * state.settings.stagger * 3, margin: .06 })); }
    animate(line,state){
      if(!line)return;
      this.segments.forEach((rail,i)=>{
        const k=Folia.lineFraction(state,rail.timing);
        rail.style.setProperty('--sweep',(100*k).toFixed(1)+'%');
        rail.style.translate=state.reduced?'none':(i%2?-1:1)*(1-k)*2+'% 0';
      });
    }
    decorate(line, state) {
      this.segments.forEach((rail,i)=>{
        const tokens=this.words.filter(w=>w.root.parentNode===rail);
        rail.timing={start:tokens[0].word.start,end:tokens.at(-1).word.end};
        rail.style.setProperty('--segment-angle',state.settings.angle*(i%2?1:.52)+'deg');
      });
      this.line.classList.add('tilt-composition'); this.line.dataset.scheme = state.settings.colorScheme;
      this.words.forEach(word => {
        word.glyphBodies.forEach((node, index) => { node.classList.add('tilt-character'); node.style.setProperty('--char-delay', index * .015 + 's'); });
      });
    }
  }
  Folia.visualizerRenderers.set('tilt', TiltVisualizer);
})();
