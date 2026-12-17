(() => {
  const F = Folia;
  class CladdaghVisualizer {
    constructor(root) {
      this.root = root; root.className = 'claddagh-ring-stage'; this.key = ''; this.rows = []; this.mounted = new Map(); this.nodes = []; this.angle = null; this.velocity = 0; this.rotationSpring=new F.SpringValue();
      this.orbit = F.el('div', { class: 'claddagh-ellipse', 'aria-hidden': 'true' }, root);
      this.dial=F.el('canvas',{'aria-hidden':'true',class:'claddagh-dial'},root);
      this.axis = F.el('div', { class: 'claddagh-axis', 'aria-hidden': 'true' }, root);
    }
    update(state) {
      const focus = state.lyricRuntime.visualLineIndex ?? state.lyricRuntime.activeLineIndex, key = state.revision + ':' + focus;
      this.root.hidden = !state.playerUI.showText;
      if (key !== this.key) {
        this.key = key;
        if (this.revision !== state.revision) { this.mounted.forEach(item => item.row.remove()); this.mounted.clear(); this.revision = state.revision; }
        for (let index = Math.max(0, focus - 4); index <= Math.min(state.lines.length - 1, focus + 4); index++) {
          if (this.mounted.has(index)) continue;
          const line = state.lines[index], row = F.el('div', { class: 'claddagh-ring-line', 'data-line-index': index }, this.root);
          const words = F.segmentLyric(line).map(word => new F.GlowWord(word, row)); this.mounted.set(index, { index, line, row, words });
        }
        for (const [index, item] of this.mounted) if (Math.abs(index - focus) > 6) { item.row.remove(); this.mounted.delete(index); }
        this.rows = [...this.mounted.values()];
        this.nodes = this.rows.map(item => item.row);
      }
      const target = focus * .7 * state.settings.arc, dt = Math.min(.033, state.dt || .016);
      const jumped=this.lastTime!=null&&Math.abs(state.lyricRuntime.time-this.lastTime)>.5;this.lastTime=state.lyricRuntime.time;
      if(this.angle===null||state.reduced||jumped)this.rotationSpring.snap(target);
      this.angle=this.rotationSpring.step(target,dt,30,9);this.velocity=this.rotationSpring.velocity;
      const w=state.width,h=state.height,rx=w*.38,ry=Math.min(h*.26,w*.33),cx=w*.5,cy=h*.375;
      const dpr=Math.min(state.dpr||1,1.5);
      if(this.dial.width!==Math.round(w*dpr)||this.dial.height!==Math.round(h*dpr)){
        this.dial.width=Math.round(w*dpr);this.dial.height=Math.round(h*dpr);
      }
      const c=this.dial.getContext('2d'),pulse=F.stagePulse(state),ac=state.theme.accent,fg=state.theme.foreground||ac;
      c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);
      c.save();c.translate(cx,cy);c.rotate(-.15);
      for(let i=0;i<3;i++){
        const radius=1-i*.103;
        c.strokeStyle=[F.rgb(ac,.55),F.rgb(ac,.25),F.rgb(ac,.16)][i];
        c.beginPath();c.ellipse(0,0,rx*radius,ry*radius,0,0,7);c.stroke();
      }
      const phase=F.lineFraction(state,state.lines[focus])*Math.PI*2;
      for(let i=0;i<84;i++){
        const a=i*Math.PI/42-this.angle;
        c.fillStyle=i%7?F.rgb(fg,.32):F.rgb(ac,.95);c.beginPath();c.arc(rx*Math.cos(a),ry*Math.sin(a),i%7?1:2.6,0,7);c.fill();
      }
      c.strokeStyle=F.rgb(ac,.95);c.fillStyle=F.rgb(fg,.95);c.lineWidth=2;c.shadowColor=F.rgb(ac,.4);c.shadowBlur=4;
      c.beginPath();c.ellipse(0,0,rx,ry,0,phase-.62,phase);c.stroke();
      c.beginPath();c.arc(rx*Math.cos(phase),ry*Math.sin(phase),4+pulse*3,0,7);c.fill();c.restore();
      Object.assign(this.orbit.style, { width: rx * 2 + 'px', height: ry * 2 + 'px', left: cx - rx + 'px', top: cy - ry + 'px' });
      this.axis.style.opacity = String(.2 + Math.min(.7, Math.max(state.audio.bass, state.audio.mid)));
      for (const item of this.rows) {
        const a = Math.PI / 2 + item.index * .7 * state.settings.arc - this.angle;
        const depth=(Math.sin(a)+1)/2,active=item.index===focus,mix=Math.exp(-(((a-Math.PI/2)/.7)**2)*3);
        item.row.classList.toggle('current', active);
        Object.assign(item.row.style, { left:cx+Math.cos(a)*rx*.68+'px',top:cy+(Math.sin(a)-.46)*ry*.87-(1-mix)*ry*.25+'px',
          transform:'translate(-50%,-50%) rotate('+((a-Math.PI/2)*16-6)+'deg) scale('+(.42+depth*.13+mix*.45)+')',
          opacity:Math.abs(item.index-focus)>3?0:.31+mix*.69, fontSize: Math.min(50, Math.max(26, state.width * .043)) * state.playerUI.typography.lyricScale * state.settings.lyricScale + 'px', fontFamily: F.lyricFonts[state.playerUI.typography.font] });
        item.words.forEach(word => word.update(state.lyricRuntime.time,{reduced:state.reduced}));
      }
    }
    dispose() { this.root.replaceChildren(); }
  }
  Folia.visualizerRenderers.set('claddagh', CladdaghVisualizer);
})();
