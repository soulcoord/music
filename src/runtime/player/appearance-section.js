(() => {
  const F = Folia, el = F.playerElement;
  class AppearanceSection {
    constructor(panel, root) {
      this.panel = panel; this.rt = panel.ui.runtime; this.root = root;
      el('h3', { text: 'Appearance' }, root);
      this.style = new F.ModeStepper(root, 'Lyric style', [...F.visualizers.values()], () => this.rt.mode.id,
        id => this.rt.setMode(id), () => panel.showPicker(true));
      this.intensity = el('button', { class: 'player-intensity', 'aria-label': '動畫強度' }, root);
      this.intensity.onclick = () => { const values = ['calm', 'normal', 'chaotic']; F.playerUI.set({ animationIntensity: values[(values.indexOf(F.playerUI.value.animationIntensity) + 1) % 3] }); };
      this.quick = el('div', { class: 'player-quick-controls' }, root);
      this.background = new F.ModeStepper(root, 'Background', [...F.backgrounds.values()], () => this.rt.background.id,
        id => this.rt.background.set(id), () => F.backgroundEngine.open());
      panel.stateRange(root, 'Background brightness', .2, 1.5, .05, () => F.playerUI.value.backgroundBrightness, value => F.playerUI.set({ backgroundBrightness: value }));
      el('button', { class: 'folia-text-button', text: '匯入背景圖片／影片' }, root).onclick = () => this.rt.background.file.click();
      F.on('mode', () => this.refresh()); F.on('background', () => this.background.refresh());
      F.on('player-ui', () => this.refreshLabels()); this.refresh();
    }
    refreshLabels() { this.intensity.textContent = '動畫強度 · ' + F.playerText(F.playerUI.value.animationIntensity); }
    refresh() {
      this.style.refresh(); this.refreshLabels(); this.quick.replaceChildren();
      for (const key of this.rt.mode.quickControls) this.panel.schemaControl(this.quick, key, this.rt.mode.settings[key]);
    }
  }
  F.AppearanceSection = AppearanceSection;
})();
