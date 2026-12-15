(() => {
  class PartitaVisualizer extends Folia.SingleLineRenderer {
    build(line, state) { this.columns = []; super.build(line, state); }
    wordParent(word, index, state) {
      const count = Math.min(state.width<550?4:6,state.settings.columns, Math.max(1, this.displayWords.length));
      const bucket = Math.min(count - 1, Math.floor(index*count/this.displayWords.length));
      return this.columns[bucket] ||= Folia.el('div', { class: 'partita-column' }, this.line);
    }
    decorate(){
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
      this.columns.forEach((col,i)=>{
        const p=Folia.lineFraction(s,col);
        col.style.setProperty('--note',p*100+'%');
        col.classList.toggle('sounding',p>0&&p<1);
        col.style.translate=s.reduced?'none':'0 '+Math.sin(Folia.lineFraction(s,line)*4+i)*6+'px';
      });
    }
  }
  Folia.visualizerRenderers.set('partita', PartitaVisualizer);
})();
