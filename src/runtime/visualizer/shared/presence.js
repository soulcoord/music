/* Time-driven presence keeps outgoing content alive; no per-line removal timers. */
(() => {
  const F = Folia;
  class LyricPresenceStage {
    constructor(root) { this.root = root; this.current = null; this.outgoing = []; this.prepared = null; }
    activate(slot, now, hints, reduced = false) {
      if (slot === this.current) return;
      const overlap = !!this.current;
      const instant = reduced || hints.lineTransitionMode === 'none';
      if (this.current) {
        const old = this.current;
        old.phase = 'outgoing'; old.exited = now; old.exitMs = instant ? 0 : (old.hints?.exitDuration ?? .28) * 1000;
        old.exitOpacity = old.opacity ?? 1; old.host.dataset.presence = 'outgoing'; old.host.setAttribute('aria-hidden', 'true'); old.host.inert = true;
        old.host.querySelectorAll('.current').forEach(node => node.classList.remove('current'));
        old.host.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
        this.outgoing.push(old);
      }
      this.current = slot;
      if (slot) {
        slot.hints = hints; slot.entered = now + (overlap && !instant ? (hints.enterDelay || 0) * 1000 : 0); slot.enterMs = instant ? 0 : hints.enterDuration * 1000;
        slot.phase = slot.enterMs ? 'entering' : 'active'; slot.host.hidden = false; slot.host.inert = false;
        slot.host.dataset.presence = slot.phase; slot.host.removeAttribute('aria-hidden');
      }
      while (this.outgoing.length > 2) this.remove(this.outgoing.shift());
      if (instant) { this.outgoing.forEach(item => this.remove(item)); this.outgoing = []; }
    }
    remove(slot) { slot.view?.dispose(); slot.host.remove(); }
    tick(now, reduced = false) {
      const current = this.current;
      if (current) {
        const t = current.enterMs ? F.clamp((now - current.entered) / current.enterMs) : 1;
        const eased = 1 - (1 - t) ** 3;
        current.opacity = eased;
        current.host.style.opacity = String(eased);
        current.host.style.filter = reduced || t === 1 ? 'none' : `blur(${(1 - eased) * 7}px)`;
        current.host.style.transform = t === 1 ? 'none' : `translateY(${(1 - eased) * 12}px) scale(${.94 + eased * .06})`;
        if (t === 1) { current.phase = 'active'; current.host.dataset.presence = 'active'; }
      }
      this.outgoing = this.outgoing.filter(slot => {
        const t = reduced || !slot.exitMs ? 1 : F.clamp((now - slot.exited) / slot.exitMs);
        if (t >= 1) { this.remove(slot); return false; }
        slot.host.style.opacity = String(slot.exitOpacity * (1 - t));
        slot.host.style.filter = `blur(${t * 9}px)`;
        slot.host.style.transform = `translateY(${-t * 8}px) scale(${1 + t * .035})`;
        return true;
      });
    }
    clear() { if (this.current) this.remove(this.current); this.outgoing.forEach(slot => this.remove(slot)); if (this.prepared) this.remove(this.prepared); this.current = this.prepared = null; this.outgoing = []; }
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
