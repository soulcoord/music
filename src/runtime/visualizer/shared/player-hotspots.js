(() => {
  const F = Folia;
  class PlayerHotspots {
    constructor(ui) {
      this.ui = ui; this.back = document.getElementById('stageBackButton'); this.guide = document.getElementById('playerPanelGuide');
      const backZone = document.getElementById('backRevealHotspot'), panelZone = document.getElementById('panelRevealHotspot');
      window.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const allowed = !ui.isOverlayOpen(),overActions=e.target.closest?.('.player-chrome-actions'),overGuide=e.target.closest?.('#playerPanelGuide'); this.set(allowed && e.clientX <= 120 && e.clientY <= 120, allowed && !overActions && (!!overGuide || e.clientX >= innerWidth - 120 && e.clientY >= innerHeight - 120)); }, { passive: true });
      window.addEventListener('pointerout', e => { if (e.pointerType !== 'touch' && !e.relatedTarget) this.set(false, false); });
      backZone.onpointerdown = e => { if (e.pointerType === 'touch') this.set(true, false); };
      backZone.onclick = () => { this.set(true, false); this.back.focus(); };
      panelZone.onpointerdown = e => { if (e.pointerType !== 'touch' || F.playerUI.value.playerPanelOpen) return; this.lastTouch=performance.now(); e.preventDefault(); this.set(false, true); clearTimeout(this.touchTimer); this.touchTimer = setTimeout(() => this.set(false, false), 1400); };
      panelZone.onclick = e => { if (performance.now()-(this.lastTouch||-10000)>500) ui.panel.open(true); };
      backZone.onfocus = () => this.set(true, false); panelZone.onfocus = () => this.set(false, true);
      F.on('player-ui', () => this.project()); this.project();
    }
    set(back, panel) { if (F.playerUI.value.playerPanelOpen) { back = false; panel = false; } const s = F.playerUI.value; if (s.backHotspotActive !== back || s.panelHotspotActive !== panel) F.playerUI.set({ backHotspotActive: back, panelHotspotActive: panel }, false); }
    project() {
      const s = F.playerUI.value;
      this.back.classList.toggle('revealed', s.backHotspotActive); this.back.inert = !s.backHotspotActive;
      this.guide.classList.toggle('revealed', s.panelHotspotActive && !s.playerPanelOpen); this.guide.inert = !s.panelHotspotActive || s.playerPanelOpen;
      document.getElementById('panelRevealHotspot').inert = s.playerPanelOpen;
    }
  }
  F.PlayerHotspots = PlayerHotspots;
})();
