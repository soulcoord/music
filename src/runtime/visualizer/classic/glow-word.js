(() => {
  const F = Folia;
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
      const seed = F.hash(word.text + ':' + word.start);
      this.entry = { x: Math.sin(seed) * 80, y: Math.cos(seed * .7) * 50, rotation: (seed % 2 ? 1 : -1) * 20 };
      this.motion = { x: new F.SpringValue(this.entry.x), y: new F.SpringValue(this.entry.y), scale: new F.SpringValue(.5), rotation: new F.SpringValue(this.entry.rotation) };
      this.opacity = 0; this.blur = 10; this.passedRotation = (seed % 71) - 35;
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
      this.wordProgress = progress; this.root.style.setProperty('--word-progress', progress.toFixed(4));
      for (let i = 0; i < this.preparedGlow.windows.length; i++) {
        const sample = profile.wordRevealMode === 'instant' ? {progress:state==='waiting'?0:1,glow:state==='active'?1:0,body:state==='waiting'?.28:1} : F.graphemeGlow(this.preparedGlow.windows[i], time);
        this.graphemeProgress[i] = sample.progress;
        this.glyphGlows[i].style.opacity = profile.reduced ? '0' : sample.glow.toFixed(3);
        this.glyphBodies[i].style.opacity = sample.body.toFixed(3);
      }
      this.glow.style.opacity = profile.reduced ? '0' : '1';
      if (!profile.choreography) return;
      this.root.classList.add('choreographed-word');
      const dt = profile.preparing ? 0 : profile.dt ?? .016, instant = profile.reduced || profile.seek || profile.wordRevealMode === 'instant';
      const waiting = state === 'waiting', passed = state === 'passed';
      const strength = profile.intensity === 'calm' ? .55 : profile.intensity === 'chaotic' ? 1.25 : 1;
      const tail = passed ? F.clamp((time - this.word.end) / 5) : 0;
      const targets = { x: waiting ? this.entry.x * strength : 0, y: waiting ? this.entry.y * strength : 0,
        scale: waiting ? .5 : passed ? 1 : 1 + .3 * strength,
        rotation: waiting ? this.entry.rotation * strength : this.passedRotation * tail * strength };
      for (const key of ['x','y','scale','rotation']) {
        if (instant || profile.preparing) this.motion[key].snap(targets[key]);
        else this.motion[key].step(targets[key], dt, profile.wordRevealMode === 'fast' ? 420 : 200, profile.wordRevealMode === 'fast' ? 32 : 20);
      }
      const targetOpacity = waiting ? .02 : passed ? .78 : 1, targetBlur = waiting ? 9 : 0;
      this.opacity = instant || profile.preparing ? targetOpacity : F.lerp(this.opacity, targetOpacity, 1 - Math.exp(-dt / (passed ? .6 : .045)));
      this.blur = instant || profile.preparing ? targetBlur : F.lerp(this.blur, targetBlur, 1 - Math.exp(-dt / .14));
      const config = this.config, motion = this.motion;
      this.root.style.transform = `translate3d(${(config.x || 0) + motion.x.value}px,${(config.y || 0) + motion.y.value}px,${config.z || 0}px) rotate(${(config.rotation || 0) + motion.rotation.value}deg) scale(${(config.scale || 1) * motion.scale.value})`;
      this.root.style.opacity = String(this.opacity); this.root.style.scale = '1';
      if (!profile.spatial) this.root.style.translate = '0px 0px';
      this.root.style.filter = this.blur < .02 ? 'none' : `blur(${this.blur.toFixed(2)}px)`;
    }
  }
  F.GlowWord = GlowWord;
})();
