(() => {
  const F = Folia, write = F.writeVisualStyle;
  const opacity = value => String(Math.round(value * 100) / 100);
  const reveal = { waiting: { progress: 0, glow: 0, body: .28 }, active: { progress: 1, glow: 1, body: 1 }, passed: { progress: 1, glow: 0, body: 1 } };
  class GlowWord {
    constructor(word, parent, layout = {}) {
      this.word = word;
      this.root = F.el('span', { class: 'folia-glow-word', 'data-state': 'waiting' }, parent);
      this.preparedGlow = F.prepareWordGlow(word); this.graphemeProgress = new Float32Array(this.preparedGlow.chars.length);
      this.glow = F.el('span', { class: 'folia-word-glow', 'aria-hidden': 'true' }, this.root);
      this.body = F.el('span', { class: 'folia-word-body' }, this.root);
      this.glyphGlows = this.preparedGlow.chars.map(text => F.el('span', { class: 'folia-grapheme-glow', text }, this.glow));
      this.glyphBodies = this.preparedGlow.chars.map(text => F.el('span', { class: 'folia-grapheme-body', text }, this.body));
      this.root.dataset.glowTiming = this.preparedGlow.timing;
      this.motion = { x: new F.SpringValue(), y: new F.SpringValue(3), scale: new F.SpringValue(1), rotation: new F.SpringValue() };
      this.opacity = .53;
      this.layout(layout);
    }
    layout(layout) {
      this.config = layout;
      for (const [key, value] of Object.entries({ x: (layout.x || 0) + 'px', y: (layout.y || 0) + 'px', z: (layout.z || 0) + 'px', rotate: (layout.rotation || 0) + 'deg', scale: layout.scale || 1, spacing: (layout.margin ?? .12) + 'em' })) this.root.style.setProperty('--word-' + key, value);
      this.root.style.alignSelf = layout.align || 'center';
    }
    update(time, profile = {}) {
      const state = F.resolveWordState(this.word, time, profile);
      if (this.root.dataset.state !== state) this.root.dataset.state = state;
      const progress = F.clamp((time - this.word.start) / Math.max(.001, this.word.end - this.word.start));
      this.wordProgress = progress; write(this.root.style, '--word-progress', opacity(progress));
      for (let i = 0; i < this.preparedGlow.windows.length; i++) {
        const sample = profile.wordRevealMode === 'instant' ? (reveal[state] || reveal.active) : F.graphemeGlow(this.preparedGlow.windows[i], time);
        this.graphemeProgress[i] = sample.progress;
        write(this.glyphGlows[i].style, 'opacity', profile.reduced ? '0' : opacity(sample.glow));
        write(this.glyphBodies[i].style, 'opacity', opacity(sample.body));
      }
      write(this.glow.style, 'opacity', profile.reduced ? '0' : '1');
      write(this.root.style, 'transition', profile.choreography || profile.seek || profile.preparing || profile.reduced ? 'none' : '');
      if (!profile.choreography) return;
      if (!this.choreographed) {
        this.root.classList.add('choreographed-word');
        this.root.style.filter = 'none';
        this.root.style.scale = '1';
        this.root.style.translate = '0px 0px';
        this.choreographed = true;
      }
      const dt = profile.preparing ? 0 : profile.dt ?? .016, instant = profile.reduced || profile.seek || profile.wordRevealMode === 'instant';
      const waiting = state === 'waiting', passed = state === 'passed';
      const strength = profile.intensity === 'calm' ? .55 : profile.intensity === 'chaotic' ? 1.25 : 1;
      const targets = { x:0, y:waiting?3*strength:0,
        scale:waiting||passed?1:1+.045*strength, rotation:0 };
      for (const key of ['x','y','scale','rotation']) {
        if (instant || profile.preparing) this.motion[key].snap(targets[key]);
        else this.motion[key].step(targets[key], dt, profile.wordRevealMode === 'fast' ? 324 : 144, profile.wordRevealMode === 'fast' ? 35 : 23);
      }
      const targetOpacity = waiting ? .53 : passed ? .82 : 1;
      this.opacity = instant || profile.preparing ? targetOpacity : F.lerp(this.opacity, targetOpacity, 1 - Math.exp(-dt / (passed ? .32 : .105)));
      const config = this.config, motion = this.motion;
      const x = ((config.x || 0) + motion.x.value).toFixed(1), y = ((config.y || 0) + motion.y.value).toFixed(1);
      const rotation = ((config.rotation || 0) + motion.rotation.value).toFixed(1), scale = ((config.scale || 1) * motion.scale.value).toFixed(3);
      const transform = profile.reduced ? 'none' : `translate3d(${x}px,${y}px,${config.z || 0}px) rotate(${rotation}deg) scale(${scale})`;
      if (transform !== this.transform) { this.root.style.transform = transform; this.transform = transform; }
      write(this.root.style, 'opacity', opacity(this.opacity));
    }
  }
  F.GlowWord = GlowWord;
})();
