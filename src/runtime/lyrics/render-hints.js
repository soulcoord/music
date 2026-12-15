/* Presentation windows never rewrite the source lyric timestamps. */
(() => {
  const F = Folia;
  F.buildRenderHints = line => {
    const rawDuration = Math.max(0, line.end - line.start);
    const timingClass = rawDuration < .10 ? 'micro' : rawDuration < .18 ? 'short' : 'normal';
    const enterDuration = timingClass === 'micro' ? 0 : timingClass === 'short' ? Math.min(.06, rawDuration * .4) : Math.min(.32, rawDuration * .28);
    const exitDuration = timingClass === 'micro' ? 0 : timingClass === 'short' ? .04 : .28;
    return { rawDuration, timingClass, renderEndTime: Math.max(line.end + (timingClass === 'normal' ? .06 : 0), line.start + .067),
      lineTransitionMode: timingClass === 'micro' ? 'none' : timingClass === 'short' ? 'fast' : 'normal',
      wordRevealMode: timingClass === 'micro' ? 'instant' : timingClass === 'short' ? 'fast' : 'normal',
      enterDuration, exitDuration };
  };
  F.renderHints = line => line?.renderHints || (line ? F.buildRenderHints(line) : { enterDuration: .24, exitDuration: .28, lineTransitionMode: 'normal', wordRevealMode: 'normal' });
  F.shouldPreheatLine = (line, time, lead = .6) => !!line && line.start > time && line.start - time <= lead;
})();
