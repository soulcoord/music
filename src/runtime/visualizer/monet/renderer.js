(() => {
  class MonetVisualizer extends Folia.SingleLineRenderer {
    decorate(line, state) {
      this.line.classList.add('monet-rail');
      const heading = Folia.el('header', { class: 'monet-heading' }, this.root);
      Folia.el('small', { text: Folia.musicName(state.track?.artist) || 'FOLIA' }, heading);
      Folia.el('strong', { text: state.track?.title || '' }, heading);
      Folia.el('small', { text: Folia.musicName(state.track?.album) }, heading);
      this.frame=Folia.el('div',{class:'monet-print','aria-hidden':'true'},this.root);
      this.strips=[0,1,2].map(()=>Folia.el('canvas',{width:240,height:900},this.frame));
      this.portrait=document.createElement('canvas');this.portrait.width=640;this.portrait.height=900;
      Folia.el('span', { class: 'monet-decoration', text: '＋  /  ' + String(state.lyricRuntime.activeLineIndex + 1).padStart(2, '0'), 'aria-hidden': 'true' }, this.root);
    }
    animate(line, state) {
      this.root.style.setProperty('--portrait-width', state.settings.portrait * 100 + '%');
      if(line&&this.frame){
        const k=Folia.lineFraction(state,line),pulse=Folia.stagePulse(state);
        this.frame.style.setProperty('--travel',(state.reduced?0:Math.sin(k*Math.PI)*12+pulse*6)+'px');
        this.line.style.setProperty('--painted',100*k+'%');
      }
      if (!this.portrait || this.artRevision === Folia.artwork.revision && this.assetKey === Folia.assets?.items.find(item => item.type === 'monet')?.id) return;
      const F = Folia, custom = F.assets?.items.find(item => item.type === 'monet'), image = custom && F.assets.images.get(custom.id), c = this.portrait.getContext('2d');
      c.clearRect(0, 0, 640, 900);
      if (image?.complete && image.naturalWidth) { const scale = Math.max(640 / image.width, 900 / image.height); c.drawImage(image, (640 - image.width * scale) / 2, 0, image.width * scale, image.height * scale); }
      else F.artwork.draw(c, 0, 0, 640, 900, { crop: [.15, 0, .7, 1] });
      this.strips.forEach((strip,i)=>{
        const ctx=strip.getContext('2d');
        ctx.clearRect(0,0,240,900);ctx.drawImage(this.portrait,640*i/3,0,640/3,900,0,0,240,900);
      });
      this.artRevision = F.artwork.revision; this.assetKey = custom?.id;
    }
  }
  Folia.visualizerRenderers.set('monet', MonetVisualizer);
})();
