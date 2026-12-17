(() => {
  const F = Folia;
  class VisualizerShell {
    constructor(runtime) {
      this.runtime = runtime;
      this.root = document.getElementById('playerRoot');
      const visualizer = document.getElementById('visualizerRoot');
      this.root.prepend(runtime.layers.root); runtime.layers.root.append(visualizer);
      document.getElementById('visualizerBackdrop').append(runtime.layers.world, runtime.layers.surfaces.background.canvas);
      document.getElementById('mainVisualizer').append(runtime.layers.lyrics);
      this.harmony = new F.HarmonyOverlay(document.getElementById('harmonyOverlay'));
    }
    update(state) {
      this.harmony.update(state);
      const brightness = state.playerUI.backgroundBrightness;
      if (brightness !== this.brightness) {
        this.brightness = brightness;
        document.getElementById('visualizerBackdrop').style.filter = 'brightness(' + brightness + ')';
      }
    }
  }
  class VisualizerCrossfade {
    constructor() { this.outgoing = null; }
    release(layer) {
      if (!layer) return;
      layer.view.dispose();
      layer.host.remove();
    }
    start(layer, incoming, state) {
      if (!layer || layer.host.hidden || state.seek || state.reduced || state.preview) {
        this.release(layer);
        return;
      }
      layer.host.setAttribute('aria-hidden', 'true');
      layer.host.inert = true;
      layer.host.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
      layer.host.style.opacity = '1';
      incoming.host.style.opacity = '0';
      this.outgoing = layer;
      this.incoming = incoming;
      this.started = state.now;
    }
    tick(state) {
      if (!this.outgoing) return;
      const t = F.clamp((state.now - this.started) / 270);
      if (state.seek || state.reduced || t === 1) {
        this.finish();
        return;
      }
      const mix = t * t * (3 - 2 * t);
      this.outgoing.host.style.opacity = (1 - mix).toFixed(3);
      this.incoming.host.style.opacity = mix.toFixed(3);
    }
    finish() {
      this.release(this.outgoing);
      if (this.incoming) this.incoming.host.style.opacity = '';
      this.outgoing = this.incoming = null;
    }
  }
  F.VisualizerCrossfade = VisualizerCrossfade;
  F.VisualizerShell = VisualizerShell;
})();
