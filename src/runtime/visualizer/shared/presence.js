/* Time-driven presence keeps outgoing content alive; no per-line removal timers. */
(() => {
  const F = Folia;
  F.writeVisualStyle = (style, property, value) => {
    if (property.startsWith('--')) {
      if (style.getPropertyValue(property) !== value) style.setProperty(property, value);
    } else if (style[property] !== value) style[property] = value;
  };
  const dissolve = t => t*t*(3-2*t);
  class LyricPresenceStage {
    constructor(root) { this.root = root; this.current = null; this.outgoing = []; this.prepared = null; }
    activate(slot, now, hints, reduced = false, time) {
      if (slot === this.current) return;
      const overlap = !!this.current;
      const instant = reduced || hints.lineTransitionMode === 'none';
      const remaining = slot?.line && time != null ? Math.max(.04, slot.line.end - Math.max(time, slot.line.start)) : Infinity;
      if (this.current) {
        const old = this.current;
        old.phase = 'outgoing'; old.exited = now; old.exitMs = instant ? 0 : Math.min(old.hints?.exitDuration ?? .28, remaining * .32) * 1000;
        old.exitOpacity = old.opacity ?? 1; old.host.dataset.presence = 'outgoing'; old.host.setAttribute('aria-hidden', 'true'); old.host.inert = true;
        old.host.querySelectorAll('.current').forEach(node => node.classList.remove('current'));
        old.host.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
        this.outgoing.push(old);
      }
      this.current = slot;
      if (slot) {
        slot.hints = hints; slot.entered = now + (overlap && !instant ? (hints.enterDelay || 0) * 1000 : 0); slot.enterMs = instant ? 0 : Math.min(hints.enterDuration, remaining * .4) * 1000;
        // Match the fade lengths so the verse does not dim between adjacent lines.
        const previous=this.outgoing.at(-1);
        if(previous&&previous.exitMs&&slot.enterMs&&!hints.enterDelay)
          previous.exitMs=slot.enterMs=Math.min(previous.exitMs,slot.enterMs);
        slot.phase = slot.enterMs ? 'entering' : 'active';
        if (!slot.enterMs) { slot.opacity = 1; slot.host.style.opacity = '1'; } slot.host.hidden = false; slot.host.inert = false;
        slot.host.style.transition = 'none'; slot.host.dataset.presence = slot.phase; slot.host.removeAttribute('aria-hidden');
      }
      while (this.outgoing.length > 1) this.remove(this.outgoing.shift());
      if (instant) { this.outgoing.forEach(item => this.remove(item)); this.outgoing = []; }
    }
    remove(slot) { slot.view?.dispose(); slot.host.remove(); }
    tick(now, reduced = false) {
      const current = this.current;
      if (current && current.phase !== 'active') {
        const t = !reduced && current.enterMs ? F.clamp((now - current.entered) / current.enterMs) : 1;
        const eased = dissolve(t);
        current.opacity = eased;
        F.writeVisualStyle(current.host.style, 'opacity', eased.toFixed(4));
        F.writeVisualStyle(current.host.style, 'transform', t === 1 ? 'none' : `translateY(${((1 - eased) * 4).toFixed(2)}px)`);
        if (t === 1) { current.phase = 'active'; current.host.dataset.presence = 'active'; }
      }
      if (this.outgoing.length) this.outgoing = this.outgoing.filter(slot => {
        const t = reduced || !slot.exitMs ? 1 : F.clamp((now - slot.exited) / slot.exitMs);
        if (t >= 1) { this.remove(slot); return false; }
        const eased = t * t * (3 - 2 * t);
        F.writeVisualStyle(slot.host.style, 'opacity', (slot.exitOpacity * (1-eased)).toFixed(4));
        F.writeVisualStyle(slot.host.style, 'transform', `translateY(${(-eased * 3).toFixed(2)}px)`);
        return true;
      });
    }
    clearInactive() {
      this.outgoing.forEach(slot => this.remove(slot));
      if (this.prepared) this.remove(this.prepared);
      this.outgoing = [];
      this.prepared = null;
    }
    clear() {
      this.clearInactive();
      if (this.current) this.remove(this.current);
      this.current = null;
    }
  }
  class SpringValue {
    constructor(value = 0) { this.value = value; this.velocity = 0; }
    step(target, dt, stiffness = 200, damping = 20) {
      const delta = Math.max(0, Math.min(.1, dt)); if (!delta) return this.value;
      const decay = damping / 2, omega = Math.sqrt(Math.max(.001, stiffness - decay * decay));
      const x = this.value - target, velocity = this.velocity, e = Math.exp(-decay * delta), sin = Math.sin(omega * delta), cos = Math.cos(omega * delta);
      this.value = target + e * (x * cos + (velocity + decay * x) / omega * sin);
      this.velocity = e * (velocity * cos - (decay * velocity + stiffness * x) / omega * sin);
      return this.value;
    }
    snap(value) { this.value = value; this.velocity = 0; return value; }
  }
  F.LyricPresenceStage = LyricPresenceStage; F.SpringValue = SpringValue;
})();
