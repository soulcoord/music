(() => {
  const F = Folia;
  class StillVisualizer {
    constructor(root) { this.root = root; root.className = 'still-reading-stage'; this.key = ''; this.nodes = []; }
    update(state) {
      this.root.hidden = !state.playerUI.showText;
      const index = state.lyricRuntime.activeLineIndex, key = state.revision + ':' + index + ':' + state.hasLyrics;
      if (key !== this.key) {
        this.key = key; this.root.replaceChildren(); this.nodes = [];
        if (index >= 0) for (const offset of [-1, 0, 1]) {
          const line = state.lines[index + offset];
          const row = F.el('div', { class: offset === 0 ? 'still-current current' : 'still-context', text: line?.text || ' ' }, this.root); this.nodes.push(row);
          if(!offset){
            row.dataset.verse=String(index+1).padStart(2,'0')+'  /  '+String(state.lines.length).padStart(2,'0');
            row.dataset.long=line.text.length>28?'true':'false';
          }
        }
        else F.el('div', { class: 'still-current', text: state.hasLyrics ? ' ' : state.track?.title || '♪' }, this.root);
      }
      this.root.style.fontFamily = state.playerUI.typography.font==='system'?'Georgia, "Noto Serif TC", "PMingLiU", serif':F.lyricFonts[state.playerUI.typography.font]; this.root.style.fontSize = Math.min(54, Math.max(28, state.width * .045)) * state.playerUI.typography.lyricScale * state.settings.lyricScale + 'px';
    }
    dispose() { this.root.replaceChildren(); }
  }
  Folia.visualizerRenderers.set('still', StillVisualizer);
})();
