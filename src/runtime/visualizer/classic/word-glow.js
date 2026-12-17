/* Derived character windows animate light inside original word intervals. */
(() => {
  const F = Folia, cache = new WeakMap(), segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined,{granularity:'grapheme'}) : null;
  F.graphemes = text => segmenter ? [...segmenter.segment(text)].map(item => item.segment) : Array.from(text);
  F.prepareWordGlow = word => {
    if (cache.has(word)) return cache.get(word);
    const chars = F.graphemes(word.text), sources = word.sourceWords || [word];
    let cursor = 0;
    const windows = chars.map(char => {
      const from = cursor; cursor += char.length; let end = 0, chosen = sources.at(-1), sourceStart = 0;
      for (const source of sources) { const start = end; end += source.text.length; if (from < end) { chosen = source; sourceStart = start; break; } }
      const sourceChars = F.graphemes(chosen.text), offset = F.graphemes(chosen.text.slice(0, Math.max(0, from - sourceStart))).length;
      const duration = Math.max(.001, chosen.end - chosen.start);
      const start = word.lineTimed ? word.start : chosen.start + duration * offset / Math.max(1, sourceChars.length);
      const finish = word.lineTimed ? word.end : chosen.start + duration * (offset + 1) / Math.max(1, sourceChars.length);
      return { text: char, start, end: finish };
    });
    const result = { chars, windows, timing: word.lineTimed ? 'line' : 'word-window' }; cache.set(word, result); return result;
  };
  const waiting = Object.freeze({ progress: 0, glow: 0, body: .28 });
  const settled = Object.freeze({ progress: 1, glow: 0, body: .62 });
  F.graphemeGlow = (window, time) => {
    if (!window || time < window.start) return waiting;
    const duration = Math.max(.035, window.end - window.start), progress = F.clamp((time - window.start) / duration);
    const age = time - window.start;
    const attack = Math.max(.015, Math.min(.07, duration * .25));
    const decay = Math.max(.12, duration * .8);
    if (age >= attack + decay * 6) return settled;
    const peak = age < attack ? Math.sin(age / attack * Math.PI / 2) : Math.exp(-(age - attack) / decay);
    return { progress, glow: peak, body: .62 + peak * .38 };
  };
})();
