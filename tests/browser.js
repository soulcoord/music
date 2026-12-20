/* Isolated browser suite: generated WAV, separate library and preferences. */
(() => {
  const F = Folia, errors = [];
  window.addEventListener('error', event => errors.push(event.message));
  window.addEventListener('unhandledrejection', event => errors.push(String(event.reason)));
  const box = F.el('section', { id: 'qaResults' }, document.body);
  box.style.cssText = 'position:fixed;z-index:900;left:15px;top:75px;max-height:55vh;width:430px;max-width:90vw;overflow:auto;padding:20px;background:#101820;color:#d6e9df;font:12px monospace';
  F.el('strong', { text: 'ISOLATED PLAYER REGRESSION' }, box);
  const runButton = F.el('button', { id: 'qaRun', text: 'Run regression suite' }, box); const results = F.el('ol', { id: 'qaList' }, box);
  const wait = (condition, limit = 5000) => new Promise((resolve, reject) => { const start = performance.now(); const next = () => { if (condition()) resolve(); else if (performance.now() - start > limit) reject(Error('Timed out')); else setTimeout(next, 30); }; next(); });
  const frames = async () => { await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))); };
  const assert = (value, message) => { if (!value) throw Error(message); };
  const test = async (name, run) => { try { await run(); F.el('li', { 'data-result': 'pass', text: 'PASS ' + name }, results); } catch (error) { F.el('li', { 'data-result': 'fail', text: 'FAIL ' + name + ' — ' + error.message }, results); } };
  const wav = () => { const rate = 16000, n = 30 * rate, buffer = new ArrayBuffer(44 + n * 2), view = new DataView(buffer), text = (at, value) => Array.from(value).forEach((char, i) => view.setUint8(at + i, char.charCodeAt(0))); text(0, 'RIFF'); view.setUint32(4, 36 + n * 2, true); text(8, 'WAVEfmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true); view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true); text(36, 'data'); view.setUint32(40, n * 2, true); for (let i = 0; i < n; i++) view.setInt16(44 + i * 2, Math.sin(i / rate * Math.PI * 240) * 5000, true); return new Blob([buffer], { type: 'audio/wav' }); };
  const sample = [
    { start: 2, end: 6, text: 'I love you', translation: '我愛你', romanization: 'wo ai ni', speaker: 'A', words: [{ text: 'I ', start: 2, end: 3 }, { text: 'love ', start: 3, end: 5 }, { text: 'you', start: 5, end: 6 }], backgroundVocals: [{ start: 3, end: 5, text: 'oh oh', translation: '和聲', words: [{ text: 'oh ', start: 3, end: 4 }, { text: 'oh', start: 4, end: 5 }] }] },
    { start: 10, end: 14, text: '讓時間慢慢安靜', speaker: 'B' },
    { start: 16, end: 20, text: '讓音樂成為世界', speaker: 'A' },
    { start: 22, end: 27, text: '一起走向明天', speaker: 'duet' }
  ];
  async function fixture(lines = sample, time = 4) { parseLyrics(JSON.stringify(lines)); audio.currentTime = time; await frames(); await wait(() => Math.abs(F.runtime.state.lyricRuntime.time - F.playback.lyricTime(time)) < .02); }
  window.foliaQAFixture = fixture; window.foliaQASample = sample;
  window.runFoliaQA = async () => {
    runButton.disabled = true; results.replaceChildren(); await dbPromise;
    const fetchBefore = window.fetch;
    const blob = wav(), picture = F.artwork.procedural({ title: 'Visual QA', artist: 'Folia' }).toDataURL('image/jpeg');
    playlist = Array.from({ length: 7 }, (_, index) => ({ id: 'parity-qa-' + index, title: 'Visual QA ' + index, artist: 'Test tone', album: 'QA album', picture, blob, url: URL.createObjectURL(blob) }));
    const db = await dbPromise;
    await new Promise((resolve, reject) => { const tx = db.transaction(['tracks', 'lyrics_cache'], 'readwrite'); playlist.forEach(track => tx.objectStore('tracks').put(track)); tx.objectStore('lyrics_cache').put({ id: playlist[0].title + playlist[0].artist, text: JSON.stringify(sample) }); tx.oncomplete = resolve; tx.onerror = () => reject(tx.error); });
    document.getElementById('emptyState').classList.add('hidden'); audio.volume = .01;
    F.spaces.play(); await loadTrack(0, false); await wait(() => audio.readyState >= 2); audio.pause(); await fixture(); F.runtime.setMode('classic'); await frames(); await wait(()=>{const r=F.runtime.layers.root.getBoundingClientRect();return r.width===innerWidth&&r.height===innerHeight;});
    await test('full viewport stage and default Classic', () => { const rect = F.runtime.layers.root.getBoundingClientRect(); assert(rect.width === innerWidth && rect.height === innerHeight, 'stage size '+rect.width+'x'+rect.height+' / '+innerWidth+'x'+innerHeight); assert(F.runtime.mode.id === 'classic', 'default mode'); });
    await test('Classic renders one active line, with translation outside the renderer', () => { assert(document.querySelectorAll('#mainVisualizer .current').length === 1, 'active line count'); assert(!document.querySelector('#mainVisualizer [data-offset]'), 'context stack'); assert(!document.querySelector('#mainVisualizer').textContent.includes('我愛你'), 'translation mixed in'); });
    await test('waiting / active / passed have separate body and glow nodes', () => { const words = [...document.querySelectorAll('#mainVisualizer .folia-glow-word')]; assert(words.map(word => word.dataset.state).join(',') === 'passed,active,waiting', 'word lifecycle'); assert(words.every(word => word.querySelector('.folia-word-glow') && word.querySelector('.folia-word-body')), 'two layers'); });
    await test('saved subtitle preferences cannot restore the removed bottom overlay', async () => { F.playerUI.set({ subtitle: { contentMode: 'both', hidden:false } }); await frames(); assert(!document.querySelector('#subtitleOverlay,.folia-subtitle-overlay'), 'bottom subtitles returned'); assert(document.querySelector('#mainVisualizer .current'), 'main lyrics removed'); });
    await test('harmony is independent, timed and placed above main lyrics', async () => { assert(!document.getElementById('harmonyOverlay').hidden, 'missing harmony'); assert(document.querySelector('#harmonyOverlay .folia-glow-word'), 'harmony not timed'); await fixture(sample, 5.6); assert(document.getElementById('harmonyOverlay').hidden, 'harmony exceeded its own end'); });
    await test('explicit line ends retain gap timing after bottom subtitles are removed', async () => { await fixture(sample, 8); assert(!F.runtime.state.lyricRuntime.activeLine, 'line persisted into gap'); assert(F.runtime.state.lyricRuntime.recentCompletedLine?.text===sample[0].text, 'runtime completion lost'); });
    await test('upcoming credits no longer appear as small bottom subtitles', async () => { const lines = sample.map(line => ({ ...line, translation: '', romanization: '' }));lines[1].text='作詞：測試';lines[2].text='作曲：測試';await fixture(lines, 4);assert(!document.querySelector('#playerRoot').textContent.includes('作詞：測試'), 'upcoming credit leaked'); });
    await test('untimed lyrics retain line timing instead of invented word timing', async () => { await fixture(sample, 11); assert(document.querySelector('#foliaActiveLine').dataset.timing === 'line', 'timing type'); assert(F.runtime.lyrics.view.words.every(word => word.word.start === 10 && word.word.end === 14), 'fabricated timings'); });
    await test('deterministic layout survives mode changes and backward seeks', async () => { await fixture(); const settled=()=>!F.runtime.lyrics.crossfade.outgoing&&!F.runtime.lyrics.view.presence?.outgoing.length;await wait(settled); const signature = () => [...document.querySelectorAll('#mainVisualizer .folia-glow-word')].map(word => ['--word-x','--word-y','--word-rotate','--word-scale','--word-spacing'].map(key=>word.style.getPropertyValue(key)).join(',')).join('|'), first = signature(); F.runtime.setMode('partita'); await frames(); F.runtime.setMode('classic'); await frames(); await wait(settled); assert(first && signature() === first, 'layout reshuffled'); });
    await test('offset-aware lyric seek applies the inverse clock transform', async () => { F.playerUI.set({ lyricOffset: .5 }); F.playback.seekToLyricTime(10); assert(Math.abs(audio.currentTime - 9.5) < .01, 'wrong playback seek'); await frames(); assert(F.runtime.state.lyricRuntime.activeLine?.start === 10, 'wrong lyric after seek'); F.playerUI.set({ lyricOffset: 0 }); });
    await test('chrome visibility still controls transport without recreating subtitles', async () => { F.playerUI.set({ playerChromeHidden: true }, false); await frames();assert(F.runtime.ui.root.inert,'hidden controls active');F.playerUI.set({ playerChromeHidden: false }, false); await frames();assert(!F.runtime.ui.root.inert&&!document.getElementById('subtitleOverlay'),'chrome or subtitle state'); });
    await test('style stepper preserves independently selected background', async () => { F.backgroundEngine.set('sora'); F.runtime.ui.panel.open(true); F.runtime.ui.panel.appearance.style.shift(1); await frames(); assert(F.backgroundEngine.id === 'sora', 'style changed background'); });
    await test('intensity is a first-level cyclic control', async () => { F.playerUI.set({ animationIntensity: 'calm' }); F.runtime.ui.panel.appearance.intensity.click(); assert(F.playerUI.value.animationIntensity === 'normal', 'normal missing'); F.runtime.ui.panel.appearance.intensity.click(); assert(F.playerUI.value.animationIntensity === 'chaotic', 'chaotic missing'); F.runtime.ui.panel.appearance.intensity.click(); assert(F.playerUI.value.animationIntensity === 'calm', 'cycle missing'); F.playerUI.set({ animationIntensity: 'normal' }); });
    await test('picker uses actual renderers and stops its clock when closed', async () => { F.runtime.ui.gallery(true); await frames(); assert(F.runtime.ui.panel.previews.length === 15, 'picker count'); assert(F.runtime.ui.panel.previews.every(preview => preview.view instanceof preview.mode.Renderer), 'fake thumbnails'); F.runtime.ui.gallery(false); const last = F.runtime.ui.panel.lastPreview; await new Promise(resolve => setTimeout(resolve, 140)); assert(F.runtime.ui.panel.lastPreview === last, 'hidden preview clock'); });
    await test('all 15 independent renderers run without errors', async () => { await fixture(); for (const id of F.visualizers.keys()) { F.runtime.setMode(id); await frames(); assert(F.runtime.lyrics.view instanceof F.visualizers.get(id).Renderer, 'wrong renderer: ' + id); const gl = F.runtime.lyrics.view.gl; if (gl) assert(gl.getError() === gl.NO_ERROR, 'WebGL error: ' + id); } assert(new Set([...F.visualizers.values()].map(mode => mode.Renderer)).size === 15, 'renderer aliases'); });
    await test('Still has exactly three static rows and no word animation', async () => { F.runtime.setMode('still'); await frames(); assert(document.querySelectorAll('.still-reading-stage>div').length === 3, 'three rows'); assert(!document.querySelector('.still-reading-stage .folia-glow-word'), 'animated words in Still'); });
    await test('Sonnet and Tempera own Canvas directors; Diorama and Lumiere own different GL scenes', () => { assert(F.visualizers.get('sonnet').Renderer.prototype.prepare, 'no Sonnet director'); assert(F.visualizers.get('tempera').Renderer.prototype.compile, 'no Tempera compiler'); assert(F.visualizers.get('diorama').Renderer.prototype.anchor, 'no 3D scene'); assert(F.visualizers.get('lumiere').Renderer.prototype.raster, 'no lighting mask'); });
    await test('both GPU renderers retain readable lyrics without WebGL', () => {
      const original = HTMLCanvasElement.prototype.getContext;
      for (const id of ['diorama', 'lumiere']) {
        const root = document.createElement('div'); document.getElementById('stageExtensions').append(root);
        let view;
        try {
          HTMLCanvasElement.prototype.getContext = function(type, ...options) { return type === 'webgl' ? null : original.call(this, type, ...options); };
          view = new (F.visualizers.get(id).Renderer)(root);
        } finally { HTMLCanvasElement.prototype.getContext = original; }
        view.update({ ...F.runtime.state, mode: id, settings: F.visualizers.get(id).values });
        assert(!view.fallback.hidden && view.fallback.textContent === 'I love you', 'fallback missing: ' + id); view.dispose(); root.remove();
      }
    });
    await test('panel lyrics use the shared offset-aware seek', async () => { F.playerUI.set({ lyricOffset: .4 }); F.runtime.ui.lyricsFocus(true); document.querySelectorAll('.panel-lyric-line')[1].click(); assert(Math.abs(audio.currentTime - 9.6) < .01, 'browser seek ignored offset'); F.playerUI.set({ lyricOffset: 0 }); F.runtime.ui.panel.open(false); });
    await test('seek preview cancellation preserves playback position', () => { const time = audio.currentTime; F.runtime.ui.preview(20); F.runtime.ui.cancelSeek(); assert(audio.currentTime === time, 'cancel committed seek'); });
    await test('queue reorder preserves now-playing track', () => { const id = playlist[currentIndex].id; moveTrack(0, 3); assert(playlist[currentIndex].id === id, 'playing track changed'); });
    await test('library filters existing tracks without a network search', async () => { await F.spaces.library(); const input=document.querySelector('#musicLibraryList input'); input.value='Visual QA'; input.dispatchEvent(new Event('input')); await wait(() => document.querySelectorAll('.library-song-row').length === 7); F.spaces.play(); });
    await test('reduced motion keeps all renderers usable', async () => { storeMotion = F.store.get('motion', 'system'); F.store.set('motion', 'reduced'); F.runtime.updateMotion(); for (const id of ['classic','cadenza','diorama','lumiere','sonnet','tempera','still','letter']) { F.runtime.setMode(id); await frames(); } F.store.set('motion', storeMotion); F.runtime.updateMotion(); assert(!errors.length, errors.join('; ')); });
    await test('generated audio plays and pauses', async () => { await audio.play(); await wait(() => !audio.paused); audio.pause(); assert(audio.duration === 30, 'test media duration'); });
    F.runtime.setMode('classic'); F.backgroundEngine.set('latent'); F.runtime.ui.panel.open(false); await fixture();
    window.fetch = fetchBefore; runButton.disabled = false; window.foliaQAComplete = true;
    return { passed: results.querySelectorAll('[data-result=pass]').length, failed: [...results.querySelectorAll('[data-result=fail]')].map(row => row.textContent), errors };
  };
  let storeMotion;
  runButton.onclick = () => window.runFoliaQA();
})();
