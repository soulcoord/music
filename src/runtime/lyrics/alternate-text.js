(() => {
  const F = Folia;
  const readable = text => typeof text === 'string' && /[\p{L}\p{N}]/u.test(text);
  F.subtitleTracks = (line, mode) => {
    if (!line || mode === 'none') return [];
    const tracks = [];
    if (['both', 'romanization'].includes(mode) && readable(line.romanization)) tracks.push({ kind: 'romanization', text: line.romanization });
    if (['both', 'translation'].includes(mode) && readable(line.translation)) tracks.push({ kind: 'translation', text: line.translation });
    return tracks;
  };
  F.resolveSubtitle = (runtime, settings) => {
    if (!settings.showText || settings.subtitle.hidden) return [];
    const mode = settings.subtitle.contentMode;
    const tracks = [runtime.activeLine, runtime.recentCompletedLine].map(line => F.subtitleTracks(line, mode)).find(rows => rows.length);
    if (tracks?.length) return tracks;
    return runtime.activeLine ? runtime.nextLines.filter(line => readable(line.text)).slice(0, 2).map(line => ({ kind: 'upcoming', text: line.text })) : [];
  };
})();
