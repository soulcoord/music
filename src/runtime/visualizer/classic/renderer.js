(() => {
  class ClassicVisualizer extends Folia.SingleLineRenderer {
    layout(line, state, words) {
      const F=Folia,poses=F.createClassicLayout(line,state.playerUI.animationIntensity,words.length,state.settings);
      return poses.map(pose=>({...pose,x:0,y:pose.y*.12,rotation:pose.rotation*.13,scale:1,margin:.095}));
    }
    decorate(line, state) {
      this.line.classList.add('classic-breathing');
      this.line.classList.toggle('long-verse',line.text.length>13);
      this.light=Folia.lyricSheet(this.root,state,state.width,state.height*.7);
      this.line.style.setProperty('--beam-size',Math.min(108,state.width*(Array.from(line.text).length<7?.083:.067),state.height*.135)*state.playerUI.typography.lyricScale*state.settings.lyricScale+'px');
      this.line.style.justifyContent = 'center';
      this.line.style.alignItems = state.playerUI.animationIntensity === 'calm' ? 'center' : ['flex-start', 'center', 'flex-end'][Math.floor(line.start * 2) % 3];
      this.line.style.perspective = state.playerUI.animationIntensity === 'chaotic' ? '650px' : '1000px';
    }
    animate(line,s){
      if(!line)return;
      const F=Folia,beat=F.stagePulse(s),c=this.light,w=s.width,h=s.height*.7;
      const p=F.lineFraction(s,line),t=s.reduced?0:s.time;
      if(this.time===t&&this.progress===p)return;
      this.time=t;this.progress=p;c.clearRect(0,0,w,h);
      const y=x=>h*(.66+.016*Math.sin(5*x/w+t*.62));
      const gradient=c.createLinearGradient(0,0,w,0);
      gradient.addColorStop(0,'#ffeac200');gradient.addColorStop(.5,'#ffedca9c');gradient.addColorStop(1,'#ffeac200');
      c.beginPath();
      for(let i=0;i<=80;i++)c.lineTo(w*i/80,y(w*i/80));
      c.strokeStyle=gradient;c.stroke();
      if(s.reduced)return;
      const x=w*(.12+.76*p),r=Math.min(w,h)*.043;
      const glow=c.createRadialGradient(x,y(x),0,x,y(x),r);
      glow.addColorStop(0,'#fff7da');glow.addColorStop(.12,'#ffda95a1');glow.addColorStop(1,'#ffdf9f00');
      c.save();c.globalAlpha=Math.sin(p*Math.PI)*(.74+.26*beat);
      c.fillStyle=glow;c.fillRect(x-r,y(x)-r,2*r,2*r);c.restore();
    }
  }
  Folia.visualizerRenderers.set('classic', ClassicVisualizer);
})();
