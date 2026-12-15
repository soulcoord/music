(() => {
  const F = Folia;
  class HarmonyOverlay {
    constructor(root) {
      this.root = root; root.className = 'folia-harmony-overlay'; this.key = ''; this.words = [];
      this.content = F.el('div',{class:'harmony-content presence-grid'},root); this.presence = new F.LyricPresenceStage(this.content);
    }
    update(state) {
      const time = state.lyricRuntime.time, vocals = state.lyricRuntime.activeLine?.backgroundVocals || [];
      const lines = vocals.filter(line => time >= line.start && time < line.end);
      const seek = this.lastTime != null && Math.abs(time-this.lastTime)>Math.max(.5,(state.dt||.016)*4); this.lastTime = time;
      if(seek){this.presence.clear();this.key='';}
      const key = JSON.stringify(lines) + state.playerUI.subtitle.contentMode;
      if(key!==this.key){
        this.key=key;let slot=null;
        if(lines.length){
          const host=F.el('div',{class:'harmony-composition'},this.content),words=[];
          for(const line of lines){
            const row=F.el('div',{class:'harmony-line'},host);
            for(const word of line.words.length?line.words:[{text:line.text,start:line.start,end:line.end,lineTimed:true}])words.push(new F.GlowWord(word,row));
            for(const track of F.subtitleTracks(line,state.playerUI.subtitle.contentMode))F.el('small',{text:track.text},host);
          }
          slot={host,words};
        }
        this.presence.activate(slot,state.now,{enterDuration:.18,exitDuration:.24,enterDelay:.08,lineTransitionMode:'normal'},state.reduced||seek);
      }
      for(const slot of [this.presence.current,...this.presence.outgoing])for(const word of slot?.words||[])word.update(time,{reduced:state.reduced});
      this.presence.tick(state.now,state.reduced);this.words=this.presence.current?.words||[];
      this.root.hidden=!state.playerUI.showText||!state.playerUI.harmony.visible||(!this.presence.current&&!this.presence.outgoing.length);
      this.root.classList.toggle('with-background',state.playerUI.harmony.background);
    }
  }
  F.HarmonyOverlay=HarmonyOverlay;
})();
