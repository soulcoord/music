(() => {
  const F = Folia;
  class FumeVisualizer {
    constructor(root) { this.root = root; root.className = 'fume-page-world'; this.canvas = F.el('canvas', { 'aria-label': '歌詞文章與閱讀鏡頭' }, root); this.key = ''; this.nodes = []; this.camera = null; }
    compile(state, context) {
      let y = 0;
      return state.lines.map((line, index) => {
        const size = 128 * state.playerUI.typography.lyricScale * state.settings.lyricScale;
        const layout = F.TextLayout.fit(context, line.text, 1200, 600, { size, weight: state.playerUI.typography.weight, maxLines: 5, font: F.lyricFonts[state.playerUI.typography.font] });
        const block = { line, index, x: 0, y, size: layout.size, height: layout.rows.length * layout.lineHeight, width: 1200 };
        y += block.height + 100; return block;
      });
    }
    update(state) {
      const w = state.width, h = state.height, dpr = Math.min(1.5, state.dpr || 1), canvas = this.canvas;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
      const c = canvas.getContext('2d'), index = state.lyricRuntime.visualLineIndex ?? state.lyricRuntime.activeLineIndex;
      const key = [state.revision,state.settings.lyricScale, JSON.stringify(state.playerUI.typography)].join(':');
      if (key !== this.key) { this.key = key; this.blocks = this.compile(state, c); this.camera = null; }
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
      const block = this.blocks[index]; if (!block || !state.playerUI.showText) return;
      const target = { x: block.x + block.width * .5, y: block.y + block.height * .5 };
      const jump=this.lastTime!=null&&Math.abs(this.lastTime-state.lyricRuntime.time)>.6;
      this.lastTime=state.lyricRuntime.time;
      if (!this.camera || jump || state.reduced || state.settings.tracking === 'stepped') this.camera = target;
      else { const follow = 1 - Math.exp(-(state.dt || .016) * 5.6); this.camera.x = F.lerp(this.camera.x, target.x, follow); this.camera.y = F.lerp(this.camera.y, target.y, follow); }
      const scale=Math.min(w/1550,h/1160)*state.settings.zoom;
      const ink=F.lineFraction(state,block.line),left=w*.5-680*scale;
      c.fillStyle='#ffcf9030';c.fillRect(left,0,1,h*.76);
      c.fillStyle='#ffdb9c';c.fillRect(left-2,h*.4-block.height*scale/2,4,scale*block.height*ink);
      c.save();c.beginPath();c.rect(0,h*.105,w,h*.59);c.clip();
      c.save(); c.translate(w * .5, h * .4); c.scale(scale, scale); c.translate(-this.camera.x, -this.camera.y);
      for (let j=Math.max(0,index-8);j<=Math.min(index+8,this.blocks.length-1);j++){
        const item=this.blocks[j];
        if (Math.abs(item.y - this.camera.y) > h / scale + item.height) continue;
        c.save();
        const focus=item.index===index;
        const depth=F.clamp(1-Math.abs(item.y+item.height*.5-this.camera.y)*scale/(h*.36));
        c.globalAlpha=focus?1:depth*(item.index<index?state.settings.textHold+.24:.36);
        if(focus){
          const wash=c.createLinearGradient(-32,0,1200,0);
          wash.addColorStop(0,'#ffd58b35');wash.addColorStop(1,'#ffcb8000');
          c.fillStyle=wash;c.fillRect(-32,item.y-14,1250,item.height+28);
          c.fillStyle='#ffd39b';c.fillRect(0,item.y+item.height+12,1200*ink,4);
        }
        F.drawTimedText(c, item.line, state.lyricRuntime.time, { x: item.x, y: item.y + item.height * .5, width: item.width, height: item.height + 20, size: item.size, align: 'left', color:focus?'#fff1cd':'#faf4ff', timed:focus,glow:'#ffc481',font:F.lyricFonts[state.playerUI.typography.font], weight: state.playerUI.typography.weight });
        c.strokeStyle = F.rgb(state.theme.accent, .2); c.beginPath(); c.moveTo(item.x, item.y - 20); c.lineTo(item.x + 80, item.y - 20); c.stroke();
        c.font='500 22px monospace';c.fillStyle='#ffdaaa';c.fillText(String(item.index+1).padStart(2,'0'),item.x-59,item.y+4); c.restore();
      }
      c.restore();c.restore();
    }
    dispose() { this.root.replaceChildren(); }
  }
  Folia.visualizerRenderers.set('fume', FumeVisualizer);
})();
