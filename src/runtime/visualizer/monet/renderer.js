(() => {
  const prints=new WeakMap();
  class MonetVisualizer extends Folia.SingleLineRenderer {
    decorate(line, state) {
      this.line.classList.add('monet-rail');this.line.style.fontFamily=Folia.poemFont(state);
      const heading = Folia.el('header', { class: 'monet-heading' }, this.root);
      Folia.el('small', { text: Folia.musicName(state.track?.artist) || 'FOLIA' }, heading);
      Folia.el('strong', { text: state.track?.title || '' }, heading);
      Folia.el('small', { text: Folia.musicName(state.track?.album) }, heading);
      this.frame=Folia.el('div',{class:'monet-print','aria-hidden':'true'},this.root);
      this.painting=Folia.el('canvas',{width:700,height:820},this.frame);
      this.water=Folia.el('canvas',{width:700,height:196},this.frame);

      Folia.el('span', { class: 'monet-decoration', text: '＋  /  ' + String(state.lyricRuntime.activeLineIndex + 1).padStart(2, '0'), 'aria-hidden': 'true' }, this.root);
    }
    animate(line, state) {
      this.root.style.setProperty('--portrait-width', state.settings.portrait * 100 + '%');
      if(line&&this.frame){
        this.updatePrint(state);
        const k=Folia.lineFraction(state,line),pulse=Folia.stagePulse(state);
        this.painting.style.scale=state.reduced?'1':String(1+Math.sin(k*Math.PI)*.012+pulse*.003);
        this.line.style.setProperty('--painted',100*k+'%');
        const stamp=state.reduced?0:Math.floor(state.time*60);
        if(this.reflection!==stamp){
          this.reflection=stamp;
          const ctx=this.water.getContext('2d');
          for(let y=0;y<196;y+=3){
            const wave=Math.sin(y*.19+stamp*.021)*y*.032+Math.sin(y*1.27-stamp*.024)*8;
            ctx.drawImage(this.painting,22+wave,816-y*1.6,656,4,0,y,700,3);
          }
        }
      }
    }
    updatePrint(state){
      const F=Folia,custom=F.assets?.items.find(item=>item.type==='monet');
      const image=custom&&F.assets.images.get(custom.id);
      const source=image?.complete&&image.naturalWidth?image:F.artwork;
      const key=[F.artwork.revision,custom?.id,state.preview].join('|');
      if(this.keyArt===key&&this.source===source)return;
      this.source=source;this.keyArt=key;this.reflection=null;
      const cached=prints.get(source),out=this.painting.getContext('2d');
      out.clearRect(0,0,700,820);
      if(cached?.key===key){out.drawImage(cached.canvas,0,0);return;}
      const rand=F.random(815);
      if(source!==F.artwork){
        const scale=Math.max(700/image.width,820/image.height);
        out.drawImage(image,(700-image.width*scale)/2,(820-image.height*scale)/2,image.width*scale,image.height*scale);
      }else F.artwork.draw(out,0,0,700,820,{crop:[.08,0,.84,1]});
      const sample=document.createElement('canvas');sample.width=70;sample.height=82;
      const brush=sample.getContext('2d');brush.drawImage(this.painting,0,0,70,82);
      let pixels;
      try{pixels=brush.getImageData(0,0,70,82).data;}catch{pixels=null;}
      if(pixels){
        for(let i=0;i<(state.preview?2100:9500);i++){
          const x=rand()*700,y=rand()*820,at=4*(Math.floor(x/10)+70*Math.floor(y/10));
          const v=rand()*56-22,len=(1-i/12000)*25+6;
          out.fillStyle='rgba('+(pixels[at]+v)+','+(pixels[at+1]+v)+','+(pixels[at+2]+v)+',.63)';
          out.beginPath();out.ellipse(x,y,len,2+rand()*4,Math.sin(x*.011+y*.017)*.44+rand()*.55,0,7);out.fill();
        }
      }
      const canvas=document.createElement('canvas');canvas.width=700;canvas.height=820;
      canvas.getContext('2d').drawImage(this.painting,0,0);
      prints.set(source,{key,canvas});
    }
  }
  Folia.visualizerRenderers.set('monet', MonetVisualizer);
})();
