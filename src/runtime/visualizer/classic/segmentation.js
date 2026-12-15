/* Layout units retain source timestamps; untimed text remains line-timed. */
(() => {
  const F = Folia, cache = new WeakMap(), segmenter = typeof Intl.Segmenter==='function'?new Intl.Segmenter('zh-Hant',{granularity:'word'}):null;
  F.segmentLyric = line => {
    if(cache.has(line))return cache.get(line);
    const raw = segmenter
      ? [...segmenter.segment(line.text)].map(item => item.segment)
      : F.TextLayout.tokens(line.text);
    const units = [];
    for (let i = 0; i < raw.length; i++) {
      let text = raw[i];
      if (/^[很不最更再也還正]$/u.test(text) && raw[i + 1] && /\p{L}/u.test(raw[i + 1])) text += raw[++i];
      if (/^[\p{P}\s]+$/u.test(text) && units.length) units[units.length - 1] += text;
      else units.push(text);
    }
    if (!line.words.length) {const result=units.map(text => ({ text, start: line.start, end: line.end, lineTimed: true }));cache.set(line,result);return result;}
    if (line.words.map(word => word.text).join('') !== line.text) return line.words;
    let offset = 0;
    const spans = line.words.map(word => { const from = offset; offset += word.text.length; return { ...word, from, to: offset }; });
    offset = 0;
    const result=units.map(text => {
      const from = offset; offset += text.length;
      const timing = spans.filter(word => word.to > from && word.from < offset);
      return { text, start: timing[0]?.start ?? line.start, end: timing.at(-1)?.end ?? line.end, sourceWords: timing };
    });cache.set(line,result);return result;
  };
})();
