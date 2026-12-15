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
      document.getElementById('visualizerBackdrop').style.filter = 'brightness(' + state.playerUI.backgroundBrightness + ')';
    }
  }
  F.VisualizerShell = VisualizerShell;
})();
