(() => {
  Folia.ModeStepper = class {
    constructor(parent, label, values, current, choose, open) {
      this.values = values; this.current = current; this.choose = choose;
      const row = Folia.el('div', { class: 'player-stepper' }, parent);
      label=Folia.playerText(label);Folia.el('span', { text: label }, row);
      const controls = Folia.el('div', {}, row);
      Folia.el('button', { text: '‹', 'aria-label': '上一個' + label }, controls).onclick = () => this.shift(-1);
      this.center = Folia.el('button', { class: 'stepper-current', 'aria-label': '選擇' + label }, controls);
      this.center.onclick = open;
      Folia.el('button', { text: '›', 'aria-label': '下一個' + label }, controls).onclick = () => this.shift(1);
      this.refresh();
    }
    shift(delta) { const index = this.values.findIndex(item => item.id === this.current()); this.choose(this.values[(index + delta + this.values.length) % this.values.length].id); this.refresh(); }
    refresh() { this.center.textContent = '◈  ' + Folia.playerText(this.values.find(item => item.id === this.current())?.name || this.current()); }
  };
})();
