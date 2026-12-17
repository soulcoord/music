(() => {
  class ClassicVisualizer extends Folia.SingleLineRenderer {
    layout(line, state, words) {
      const F=Folia,poses=F.createClassicLayout(line,state.playerUI.animationIntensity,words.length,state.settings);
      this.measure ||= document.createElement('canvas').getContext('2d');
      const typo=state.playerUI.typography,size=Math.min(72,Math.max(36,state.width*.06))*typo.lyricScale*(state.settings.lyricScale||1);
      this.measure.font=`${typo.weight} ${size}px ${F.lyricFonts[typo.font]}`;
      const widths=words.map(word=>this.measure.measureText(word.text).width),factor=state.playerUI.animationIntensity==='calm'?1.165:state.playerUI.animationIntensity==='chaotic'?1.375:1.3;
      return poses.map((pose,index)=>{
        const next=poses[index+1],currentOverflow=widths[index]*Math.max(0,pose.scale*factor-1)/2,nextOverflow=next?widths[index+1]*Math.max(0,next.scale*factor-1)/2:0;
        return {...pose,margin:Math.max(.12,(currentOverflow+nextOverflow+Math.max(0,pose.x-(next?.x||0)))/size+.08)};
      });
    }
    decorate(line, state) {
      this.line.classList.add('classic-breathing');
      this.ribbon=Folia.el('canvas',{class:'classic-ribbon',width:800,height:90,'aria-hidden':'true'},this.line);
      this.line.style.justifyContent = 'center';
      this.line.style.alignItems = state.playerUI.animationIntensity === 'calm' ? 'center' : ['flex-start', 'center', 'flex-end'][Math.floor(line.start * 2) % 3];
      this.line.style.perspective = state.playerUI.animationIntensity === 'chaotic' ? '650px' : '1000px';
    }
    animate(line,s){
      if(!line)return;
      const F=Folia,p=F.lineFraction(s,line),energy=F.stagePulse(s),ac=s.theme.accent,fg=s.theme.foreground||ac;
      const k=Math.floor(p*400)+':'+Math.round(energy*40);
      if(this.sample===k)return;
      this.sample=k;
      const c=this.ribbon.getContext('2d');
      c.clearRect(0,0,800,90);
      const sweep=18+764*p;
      for(let j=0;j<4;j++){
        c.beginPath();
        for(let x=0;x<=800;x+=4){
          const d=(x-sweep)/100;
          const wave=Math.sin(x*.016-p*12+j*.55)*(5+energy*9)+Math.cos(x*.035+j)*energy*4;
          c.lineTo(x,45+wave*Math.sin(Math.PI*x/800)*(1-Math.exp(-d*d*2)));
        }
        const g=c.createLinearGradient(0,0,800,0);
        g.addColorStop(0,F.rgb(ac,0));g.addColorStop(.32,F.rgb(ac,.8));g.addColorStop(.67,F.rgb(fg,.9));g.addColorStop(1,F.rgb(ac,0));
        c.lineWidth=j===0?2.5:1.4;c.strokeStyle=g;c.globalAlpha=1-j*.21;c.stroke();
      }
      c.globalAlpha=1;c.fillStyle=F.rgb(fg,.95);c.shadowColor=F.rgb(ac,.5);c.shadowBlur=4;
      c.beginPath();c.moveTo(sweep-20,45);c.lineTo(sweep,36);c.lineTo(sweep+20,45);c.lineTo(sweep,54);c.fill();c.shadowBlur=0;
    }
  }
  Folia.visualizerRenderers.set('classic', ClassicVisualizer);
})();
