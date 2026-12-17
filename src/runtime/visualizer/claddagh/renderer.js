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
      const dpr=F.lyricDpr(state,1.3);
      if(this.dial.width!==Math.round(w*dpr)||this.dial.height!==Math.round(h*dpr)){
        this.dial.width=Math.round(w*dpr);this.dial.height=Math.round(h*dpr);
      }
      const c=this.dial.getContext('2d'),pulse=F.stagePulse(state),ac=state.theme.accent,fg=state.theme.foreground||ac;
      const rd=state.reduced,T=rd?0:state.lyricRuntime.time,bass=rd?0:state.audio.bass||0,mid=rd?0:state.audio.mid||0;
      const frac=F.lineFraction(state,state.lines[focus]);
      if(this.focusSeen!==focus||jumped){this.focusSeen=focus;this.focusAt=T;}
      const snap=rd?0:F.clamp(1-(T-this.focusAt)/.9)**2;
      c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);c.lineCap='round';
      const breathe=1+bass*.035+pulse*.02,sway=rd?0:Math.sin(T*.13)*.045+(frac-.5)*.05;
      // [rx scale, ry scale, tilt, spin rate, ticks, ink alpha]
      const rings=[
        [1.12,.66,.2+sway*.8,-.45,120,.5],
        [1,1,-.15+sway,1,84,1],
        [.78,1.18,-.62-sway*1.4,-1.5,60,.62],
        [.52,.58,.5+sway*2,2.1,36,.48]];
      const arcSeg=(rx2,ry2,a0,a1)=>{c.beginPath();c.ellipse(0,0,rx2,ry2,0,a0,a1);c.stroke();};
      rings.forEach(([sx,sy,tilt,rate,ticks,ink],ri)=>{
        const rxr=rx*sx*breathe,ryr=ry*sy*breathe,spin=this.angle*rate+T*.05*rate;
        c.save();c.translate(cx,cy);c.rotate(tilt);
        // back half recedes, front half is nearer and brighter
        c.lineWidth=ri===1?1.4:1;
        c.strokeStyle=F.rgb(ac,.12*ink);arcSeg(rxr,ryr,Math.PI,Math.PI*2);
        c.strokeStyle=F.rgb(ri===1?fg:ac,(ri===1?.5:.3)*ink+mid*.1);arcSeg(rxr,ryr,0,Math.PI);
        if(ri===2){c.setLineDash([2,9]);c.lineDashOffset=-spin*20;c.strokeStyle=F.rgb(fg,.22);arcSeg(rxr*1.04,ryr*1.04,0,Math.PI*2);c.setLineDash([]);}
        for(let i=0;i<ticks;i++){
          const a=i*Math.PI*2/ticks-spin,sn=Math.sin(a),front=(sn+1)/2,major=i%6===0;
          const x=rxr*Math.cos(a),y=ryr*Math.sin(a),len=(major?7:3)*(.5+front*.8);
          const al=(.1+front*.45)*ink*(major?1.5:1);
          if(ri===1&&major){c.fillStyle=F.rgb(ac,Math.min(1,.2+front*.8));c.beginPath();c.arc(x,y,1.2+front*1.6,0,7);c.fill();}
          else{const nx=Math.cos(a),ny=Math.sin(a);c.strokeStyle=F.rgb(fg,Math.min(.9,al));c.lineWidth=major?1.2:.8;c.beginPath();c.moveTo(x-nx*len*.5,y-ny*len*.5);c.lineTo(x+nx*len*.5,y+ny*len*.5);c.stroke();}
        }
        // orbiting satellite with a short comet trail
        const sa=T*.35*rate+ri*1.9+(ri===1?frac*Math.PI*2:0),front=(Math.sin(sa)+1)/2;
        c.strokeStyle=F.rgb(ac,(.25+front*.5)*ink);c.lineWidth=1.6;arcSeg(rxr,ryr,sa-.5,sa);
        c.fillStyle=F.rgb(fg,.4+front*.55);c.beginPath();c.arc(rxr*Math.cos(sa),ryr*Math.sin(sa),(1.6+front*2)+(ri===1?pulse*2.5:0),0,7);c.fill();
        c.restore();
      });
      // main ring: focal alignment at the front + line progress arc
      c.save();c.translate(cx,cy);c.rotate(rings[1][2]);
      const phase=Math.PI/2+(frac-.5)*1.5;
      c.lineWidth=2.4;
      for(let i=0;i<6;i++){c.strokeStyle=F.rgb(fg,(.14+(.8-i*.13)*.9)*(i?1:1));c.beginPath();c.ellipse(0,0,rx*breathe,ry*breathe,0,phase-.18*(i+1),phase-.18*i);c.stroke();}
      c.lineWidth=1.2;c.strokeStyle=F.rgb(ac,.3+snap*.5);arcSeg(rx*breathe*1.035,ry*breathe*1.035,Math.PI/2-.42,Math.PI/2+.42);
      c.fillStyle=F.rgb(fg,.95);c.beginPath();c.arc(rx*breathe*Math.cos(phase),ry*breathe*Math.sin(phase),3.6+pulse*3+snap*3,0,7);c.fill();
      if(snap>.02){c.strokeStyle=F.rgb(ac,snap*.5);c.lineWidth=1.2;arcSeg(rx*(1+(1-snap)*.05),ry*(1+(1-snap)*.05),0,Math.PI*2);}
      c.restore();
      Object.assign(this.orbit.style, { width: rx * 2 + 'px', height: ry * 2 + 'px', left: cx - rx + 'px', top: cy - ry + 'px' });
      this.axis.style.opacity = String(.2 + Math.min(.7, Math.max(state.audio.bass, state.audio.mid)));
      for (const item of this.rows) {
        const a = Math.PI / 2 + item.index * .7 * state.settings.arc - this.angle;
        const depth=(Math.sin(a)+1)/2,active=item.index===focus,mix=Math.exp(-(((a-Math.PI/2)/.7)**2)*3);
        item.row.classList.toggle('current', active);
        const far=1-depth,blur=state.reduced?0:Math.min(2.6,far*1.9+(1-mix)*.5),dist=Math.abs(item.index-focus);
        const tang=-Math.cos(a)*9+(active?-2:0);
        Object.assign(item.row.style, { left:cx+Math.cos(a)*rx*.68+'px',top:cy+(Math.sin(a)-.46)*ry*.87-(1-mix)*ry*.25+'px',
          transform:'translate(-50%,-50%) perspective(900px) rotateX('+(far*14*(1-mix))+'deg) rotate('+tang+'deg) scale('+(.36+depth*.2+mix*.5)+')',
          opacity:dist>3?0:.22+depth*.14+mix*.64, zIndex:String(Math.round(depth*10)+(active?10:0)),
          filter:blur>.15?'blur('+blur.toFixed(2)+'px)':'none', fontSize: Math.min(50, Math.max(26, state.width * .043)) * state.playerUI.typography.lyricScale * state.settings.lyricScale + 'px', fontFamily: F.lyricFonts[state.playerUI.typography.font] });
        item.words.forEach(word => word.update(state.lyricRuntime.time,{reduced:state.reduced}));
      }
    }
    dispose() { this.root.replaceChildren(); }
  }
  Folia.visualizerRenderers.set('claddagh', CladdaghVisualizer);
})();
