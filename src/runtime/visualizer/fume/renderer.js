(() => {
  const F = Folia;
  class FumeVisualizer {
    constructor(root) { this.root = root; root.className = 'fume-page-world'; this.canvas = F.el('canvas', { 'aria-label': '歌詞文章與閱讀鏡頭' }, root); this.context = this.canvas.getContext('2d'); this.key = ''; this.nodes = []; this.camera = null; }
    compile(state, context) {
      let y = 0;
      return state.lines.map((line, index) => {
        const typography = state.playerUI.typography;
        const options = { size: 128 * typography.lyricScale * state.settings.lyricScale, weight: typography.weight,
          font: F.poemFont(state), width: 1200 / Math.max(1,state.settings.zoom), height: 600 / Math.max(1,state.settings.zoom), maxLines: 5 };
        const fit = F.TextLayout.fit(context, line.text, options.width, options.height, options);
        const block = { line, index, y, fit, options, height: fit.rows.length * fit.lineHeight };
        y += block.height + 96;
        return block;
      });
    }
    update(state) {
      const w = state.width, h = state.height, dpr = F.lyricDpr(state), canvas = this.canvas;
      const pixelWidth = Math.round(w * dpr), pixelHeight = Math.round(h * dpr);
      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) { canvas.width = pixelWidth; canvas.height = pixelHeight; }
      const c = this.context, runtime = state.lyricRuntime, index = runtime.visualLineIndex ?? runtime.activeLineIndex;
      const typography = state.playerUI.typography;
      const key = [state.revision, state.settings.zoom, state.settings.lyricScale, typography.font, typography.weight, typography.lyricScale].join(':');
      if (key !== this.key) { this.key = key; this.blocks = this.compile(state, c); this.camera = null; }
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
      const block = this.blocks[index];
      if (!block || !state.playerUI.showText) return;

      const ink = F.lineFraction(state, block.line), duration = Math.max(.1, block.line.end - block.line.start);
      const snap = state.seek || state.reduced || state.settings.tracking === 'stepped';
      const drift = snap ? 0 : (ink * ink * (3 - 2 * ink) - .5) * Math.min(block.height * .28, duration * 24);
      const target = block.y + block.height * .5 + drift;
      const jump = this.lastTime != null && Math.abs(runtime.time - this.lastTime) > .8;
      this.lastTime = runtime.time;
      if (this.camera == null || snap || jump) this.camera = target;
      else this.camera = F.lerp(this.camera, target, 1 - Math.exp(-(state.dt || .016) * (6 + 2 / Math.max(1, duration))));

      const zoom=Math.max(1,state.settings.zoom);
      const scale = Math.min(w / 1630, h / 1370) * state.settings.zoom;
      if (!scale) return;
      const palette = F.lyricPalette(state.theme), accent = F.rgb(palette.accent), paper = F.rgb(palette.lyricActive);
      c.save();c.beginPath();c.rect(0,h*.082,w,h*.625);c.clip();
      c.translate(w*.5,h*.398);c.rotate(-.015);c.scale(scale,scale);c.translate(-532/zoom,-this.camera);
      for (let j = Math.max(0, index - 8); j <= Math.min(index + 8, this.blocks.length - 1); j++) {
        const item = this.blocks[j], mid = item.y + item.height * .5, focus = j === index;
        const depth = F.clamp(1 - Math.abs(mid - this.camera) * scale / (h * .36));
        if (!focus && depth === 0) continue;
        const layout = item.layout ??= F.prepareTimedText(c, item.line, { ...item.options, fit: item.fit });
        c.save();
        c.globalAlpha=focus?1:depth*(j<index?state.settings.textHold+.23:.46);
        c.font='italic '+48/zoom+'px Georgia';c.fillStyle=focus?'#ffd68e':paper;
        c.fillText(String(j+1).padStart(2,'0'),-186/zoom,mid+11);
        if(focus){
          const wash=c.createLinearGradient(-82/zoom,0,1280/zoom,0);
          wash.addColorStop(0,'#d0b38f30');wash.addColorStop(.63,'#f0d2a420');wash.addColorStop(1,'#ead3b000');
          c.fillStyle=wash;c.fillRect(-76/zoom,item.y-14,1356/zoom,item.height+28);
          c.fillStyle='#ffe4bd';c.fillRect(-76/zoom,item.y+item.height+10,layout.maxWidth*ink,1.8);
        }
        c.translate(focus?0:Math.min(1,Math.abs(mid-this.camera)/480)*92,mid);
        
        F.drawTimedText(c,item.line,runtime.time,{prepared:layout,align:'left',color:focus?'#fff8dc':paper,
          timed:focus&&!state.reduced,glow:accent,glowBlur:state.preview?0:5,minimumOpacity:.72});
        c.restore();
      }
      c.restore();
    }
    dispose() { this.root.replaceChildren(); }
  }
  Folia.visualizerRenderers.set('fume', FumeVisualizer);
})();
