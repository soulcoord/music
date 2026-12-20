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
      this.phase=this.wheelSpring.step(target,dt,55,14.7);this.velocity=this.wheelSpring.velocity;
      const impulse = target - this.phase, w = state.width, h = state.height, radius = Math.min(w * (w<h?.21:.188), h * .235) * state.settings.radius;
      const cx=w<h?w*.5:w*.252,cy=w<h?h*.235:h*.393,pulse=F.stagePulse(state),ac=[241,167,83],fg=[255,235,187];
      this.rail.hidden = !state.playerUI.showText;
      this.rows.forEach(item => {
        item.row.classList.toggle('current',item.index===index);
        const offset = item.index - this.phase / .28;
        Object.assign(item.row.style, { top: 42 + offset * 29 + '%', opacity: Math.exp(-offset*offset*1.15), transform: `translateY(-50%) rotate(${offset * state.settings.arcAngle}deg)`, fontSize: Math.min(72,w<h?w*.092:w*.052,h*.091, w*(w<h?.8:.39)/Math.min(12,state.lines[item.index].text.length||1)) * state.playerUI.typography.lyricScale * state.settings.lyricScale + 'px', fontFamily:F.poemFont(state) });
        item.words.forEach(word => word.update(state.lyricRuntime.time,{reduced:state.reduced}));
      });
      const dpr = Math.min(1.5, state.dpr || 1);
      if (this.canvas.width !== Math.round(w * dpr) || this.canvas.height !== Math.round(h * dpr)) { this.canvas.width = Math.round(w * dpr); this.canvas.height = Math.round(h * dpr); }
      const c = this.canvas.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
      c.save();c.translate(cx,cy);
      const dial=radius*1.14;
      const enamel=c.createRadialGradient(0,0,0,0,0,dial);
      enamel.addColorStop(0,'#254657');enamel.addColorStop(.68,'#0d1c2a');enamel.addColorStop(.87,'#162f3e');enamel.addColorStop(.89,'#071420');enamel.addColorStop(1,'#0b1829');
      c.fillStyle=enamel;c.beginPath();c.arc(0,0,dial,0,7);c.fill();
      c.strokeStyle='#f4cb89';c.lineWidth=radius*.007;
      for(const r of [1.025,.759]){c.beginPath();c.arc(0,0,dial*r,0,7);c.stroke();}
      c.font='600 '+dial*.108+'px Georgia';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#ffdda2';
      for(const hour of ['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI']){
        c.fillText(hour,0,-dial*.817);c.rotate(Math.PI/6);
      }
      c.strokeStyle=F.rgb(ac,.4);c.beginPath();c.arc(0,0,dial,0,7);c.stroke();
      for(let i=0;i<60;i++){
        c.rotate(Math.PI/30);c.fillStyle=i%5?F.rgb(fg,.5):F.rgb(fg,.8);
        c.fillRect(-.7,-dial,1.4,dial*(i%5?.025:.067));
      }
      c.rotate(-Math.PI/2);c.strokeStyle=F.rgb(ac,.95);c.shadowBlur=1+pulse;c.shadowColor=F.rgb(ac,.4);
      c.lineWidth=3;c.beginPath();c.arc(0,0,dial,0,Math.PI*2*F.lineFraction(state,state.lines[index]));c.stroke();c.restore();
      c.save();c.translate(cx,cy);
      for(const period of [60,3600]){
        c.save();c.rotate(Math.PI*2*state.time/period);c.fillStyle=period===60?'#ff825d':'#fff4c7';
        c.beginPath();c.moveTo(-radius*.028,0);c.lineTo(0,-radius*(period===60?1.02:.59));c.lineTo(radius*.028,0);c.fill();c.restore();
      }
      c.restore();
      const theta=(state.reduced?0:Math.sin(state.time*Math.PI)*.18+impulse)*state.settings.escapement;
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
