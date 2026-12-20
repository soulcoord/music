(() => {
  class CappellaVisualizer extends Folia.SingleLineRenderer {
    decorate(line, state) {
      this.line.classList.add('cappella-bubble');
      const F = Folia, index = state.lyricRuntime.activeLineIndex;
      const speakers = [...new Set(state.lines.map(item => item.speaker).filter(speaker => speaker && !/duet|group|合唱/i.test(speaker)))];
      const role=(line,index)=> /duet|group|合唱/i.test(line.speaker) || line.duet ? 'duet' : line.speaker ? speakers.indexOf(line.speaker) % 2 ? 'right' : 'left' : index % 2 ? 'right' : 'left';
      const side=role(line,index);
      this.line.dataset.role = side;
      if(state.width<600)this.line.style.fontSize=Math.min(30,state.width*.58/Math.min(line.text.length,10))*state.playerUI.typography.lyricScale*state.settings.lyricScale+'px';
      this.line.dataset.voice = side === 'duet' ? 'duet' : side === 'right' ? 'B' : 'A';
      const rail = F.el('div', { class: 'cappella-conversation' }, this.root);
      for (let i = Math.max(0, index - 2); i < index; i++) {
        const previous = state.lines[i], row = F.el('div', { class: 'cappella-history', text: previous.text }, rail);
        row.dataset.role = role(previous,i);
      }
      rail.append(this.line);
      rail.dataset.side=side;
      const equalizer=F.el('span',{class:'voice-meter','aria-hidden':'true'},this.line);
      this.bars=Array.from({length:25},()=>F.el('i',{},equalizer));
      const avatar = F.el('div', { class: 'cappella-avatar', 'aria-hidden': 'true' }, this.line);
      const custom = F.assets?.items.find(item => item.type === (side === 'right' ? 'roleB' : 'roleA'));
      if (state.settings.avatarSource === 'custom' && custom) F.el('img', { src: custom.source, alt: '' }, avatar);
      else if ((state.settings.avatarSource === 'cover' || (state.settings.avatarSource === 'custom' && !custom)) && F.artwork.image) {
        const canvas = F.el('canvas', { width: 80, height: 80 }, avatar); F.artwork.draw(canvas.getContext('2d'), 0, 0, 80, 80);
      } else if (state.settings.avatarSource === 'builtin') avatar.textContent = side === 'duet' ? '♫' : side === 'right' ? 'B' : 'A';
      if (line.speaker) F.el('small', { class: 'cappella-speaker', text: line.speaker }, this.line);
      const emote = F.assets?.items.find(item => item.type === (side === 'right' ? 'emoteB' : 'emoteA'));
      if (emote) F.el('img', { class: 'cappella-emote', src: emote.source, alt: line.emotion || '' }, this.line);
    }
    animate(line,s){
      if(!line)return;
      this.line.style.setProperty('--bubble-radius',s.settings.roundness+'px');
      const a=s.audio,p=Folia.stagePulse(s),t=Folia.lineFraction(s,line);
      const bands=[a.bass,a.lowMid,a.mid,a.highMid,a.treble];
      this.bars.forEach((bar,i)=>{
        const v=s.reduced||s.paused?.2:Math.min(1,(bands[i%5]||0)*.7+p*.3);
        bar.style.transform='scaleY('+(.18+v*(.34+.2*Math.sin(i*1.4+t*7)))+')';
        bar.style.opacity=.4+.45*Folia.clamp((t-i/25)*5+.5);
      });
    }
  }
  Folia.visualizerRenderers.set('cappella', CappellaVisualizer);
})();
