(() => {
  const F = Folia;
  F.resolveWordState = (word, time, profile = {}) => {
    const end = profile.activeEnd ? profile.activeEnd(word) : profile.wordRevealMode === 'instant' ? (profile.renderEndTime ?? word.end) : profile.wordRevealMode === 'fast' ? Math.min(profile.renderEndTime ?? Infinity, Math.max(word.end, word.start + .12)) : word.end;
    const lookahead = profile.lookahead ?? (profile.wordRevealMode === 'instant' ? .03 : profile.wordRevealMode === 'normal' ? .15 : .08);
    if (time < word.start - lookahead) return 'waiting';
    return time <= end ? 'active' : 'passed';
  };
})();
