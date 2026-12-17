(() => {
  const F = Folia;
  class PendoloVisualizer {
    constructor(root) {
      this.root = root; root.className = 'pendolo-machine'; this.canvas = F.el('canvas', { 'aria-hidden': 'true' }, root);
      this.rail = F.el('div', { class: 'pendolo-rail', 'aria-label': '可捲動的歌詞軌道', tabindex: '0' }, root);
      this.key = ''; this.rows = []; this.mounted = new Map(); this.nodes = []; this.phase = null; this.velocity = 0; this.wheelSpring=new F.SpringValue();
      this.rail.addEventListener('wheel', event => { if (!this.state?.preview && this.state?.lines.length && Math.abs(event.deltaY) > 5) { event.preventDefault(); const index = F.clamp((this.state.lyricRuntime.visualLineIndex ?? this.state.lyricRuntime.activeLineIndex) + Math.sign(event.deltaY), 0, this.state.lines.length - 1); F.playback.seekToLyricTime(this.state.lines[index].start); } }, { passive: false });
      this.rail.addEventListener('keydown', event => { if (['ArrowUp', 'ArrowDown'].includes(event.key)) { event.preventDefault(); event.stopPropagation(); const index = F.clamp((this.state.lyricRuntime.visualLineIndex ?? this.state.lyricRuntime.activeLineIndex) + (event.key === 'ArrowDown' ? 1 : -1), 0, this.state.lines.length - 1); if (this.state.lines[index]) F.playback.seekToLyricTime(this.state.lines[index].start); } });
    }
    update(state) {
      this.state = state;
      const index = (state.lyricRuntime.visualLineIndex ?? state.lyricRuntime.activeLineIndex), key = state.revision + ':' + index;
      if (key !== this.key) {
        this.key = key;
        if(this.revision!==state.revision){this.mounted.forEach(item=>item.row.remove());this.mounted.clear();this.revision=state.revision;}
        for (let i = Math.max(0, index - 4); i < Math.min(state.lines.length, index + 5); i++) {
          if(this.mounted.has(i))continue;
          const line = state.lines[i], row = F.el('button', { class: 'pendolo-rail-line' + (i === index ? ' current' : ''), 'aria-label': '跳至 ' + line.text }, this.rail);
          const words = F.segmentLyric(line).map(word => new F.GlowWord(word, row));
          row.onclick = () => { if (!state.preview) F.playback.seekToLyricTime(line.start); }; row.dataset.lineIndex=i; this.mounted.set(i,{ index: i, row, words });
        }
        for(const[i,item]of this.mounted)if(Math.abs(i-index)>6){item.row.remove();this.mounted.delete(i);}
        this.rows=[...this.mounted.values()];
        this.nodes = this.rows.map(item => item.row);
      }
      const target = index * .28, dt = Math.min(.033, state.dt || .016);
      const jumped=this.lastTime!=null&&Math.abs(state.lyricRuntime.time-this.lastTime)>.5;this.lastTime=state.lyricRuntime.time;
      if(this.phase===null||state.reduced||jumped)this.wheelSpring.snap(target);
      this.phase=this.wheelSpring.step(target,dt,46,7);this.velocity=this.wheelSpring.velocity;
      const impulse = target - this.phase, w = state.width, h = state.height, radius = Math.min(w * (w<h?.21:.188), h * .235) * state.settings.radius;
      const cx=w<h?w*.5:w*.252,cy=w<h?h*.235:h*.393,pulse=F.stagePulse(state),ac=state.theme.accent,fg=state.theme.foreground||ac;
      this.rail.hidden = !state.playerUI.showText;
      this.rows.forEach(item => {
        item.row.classList.toggle('current',item.index===index);
        const offset = item.index - this.phase / .28;
        Object.assign(item.row.style, { top: 35 + offset * 19 + '%', opacity: .12+.88*Math.exp(-offset*offset*2), transform: `translateY(-50%) rotate(${offset * state.settings.arcAngle}deg)`, fontSize: Math.min(44, Math.max(24, w * .034)) * state.playerUI.typography.lyricScale * state.settings.lyricScale + 'px', fontFamily: F.lyricFonts[state.playerUI.typography.font] });
        item.words.forEach(word => word.update(state.lyricRuntime.time,{reduced:state.reduced}));
      });
      const dpr = Math.min(1.5, state.dpr || 1);
      if (this.canvas.width !== Math.round(w * dpr) || this.canvas.height !== Math.round(h * dpr)) { this.canvas.width = Math.round(w * dpr); this.canvas.height = Math.round(h * dpr); }
      const c = this.canvas.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
      const gear = (x, y, r, teeth, angle) => {
        c.save(); c.translate(x, y); c.rotate(angle); const metal=c.createLinearGradient(-r,-r,r,r);
        metal.addColorStop(0,F.rgb(ac,.45));metal.addColorStop(.3,F.rgb(fg,.8));metal.addColorStop(.58,F.rgb(ac,.6));metal.addColorStop(1,F.rgb(fg,.85));
        c.strokeStyle=metal;c.lineWidth=Math.max(1,r*.009);
        c.beginPath(); for (let n = 0; n <= teeth * 4; n++) { const a = n / (teeth * 4) * Math.PI * 2, rr = r * (n % 4 < 2 ? 1 : .94); const px = Math.cos(a) * rr, py = Math.sin(a) * rr; if (n === 0) c.moveTo(px, py); else c.lineTo(px, py); } c.closePath(); c.stroke();
        c.beginPath(); c.arc(0, 0, r * .72, 0, Math.PI * 2); c.stroke();
        for (let i = 0; i < 6; i++) { c.rotate(Math.PI / 3); c.beginPath(); c.moveTo(r * .18, 0); c.lineTo(r * .7, 0); c.stroke(); }
        c.beginPath(); c.arc(0, 0, r * .12, 0, Math.PI * 2); c.stroke(); c.restore();
      };
      const angle=this.phase+(state.reduced?0:state.time*.085);
      c.save();c.translate(cx,cy);
      const dial=radius*1.14;
      c.strokeStyle=F.rgb(ac,.4);c.beginPath();c.arc(0,0,dial,0,7);c.stroke();
      for(let i=0;i<60;i++){
        c.rotate(Math.PI/30);c.fillStyle=i%5?F.rgb(fg,.5):F.rgb(fg,.8);
        c.fillRect(-.7,-dial,1.4,dial*(i%5?.025:.067));
      }
      c.rotate(-Math.PI/2);c.strokeStyle=F.rgb(ac,.95);c.shadowBlur=3+pulse*3;c.shadowColor=F.rgb(ac,.4);
      c.lineWidth=3;c.beginPath();c.arc(0,0,dial,0,Math.PI*2*F.lineFraction(state,state.lines[index]));c.stroke();c.restore();
      gear(cx,cy,radius*.83,48,angle);gear(cx+radius*.9,cy+radius*.78,radius*.35,18,-angle*48/18);
      gear(cx-radius*.88,cy-radius*.7,radius*.25,14,-angle*48/14);
      const theta=(state.reduced?0:Math.sin(state.time*Math.PI)*.35+impulse)*state.settings.escapement;
      c.save();c.translate(cx,cy);c.rotate(theta);
      c.strokeStyle=F.rgb(fg,.9);c.lineWidth=2;c.beginPath();c.moveTo(0,-radius*.23);c.lineTo(0,radius*.72);c.stroke();
      c.fillStyle=F.rgb(ac,.95);c.beginPath();c.arc(0,radius*.72,radius*.077,0,7);c.fill();c.restore();
      c.fillStyle=F.rgb(state.theme.canvas,.92);c.beginPath();c.arc(cx,cy,radius*.19,0,7);c.fill();
      c.textAlign='center';c.textBaseline='middle';c.font='500 '+Math.max(11,radius*.115)+'px monospace';
      c.fillStyle=F.rgb(fg,.9);c.fillText(String(index+1).padStart(2,'0'),cx,cy);
    }
    dispose() { this.root.replaceChildren(); }
  }
  Folia.visualizerRenderers.set('pendolo', PendoloVisualizer);
})();
