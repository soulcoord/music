(() => {
  const F = Folia;
  F.createClassicLayout = (line, intensity = 'normal', count = line.words.length, tuning = {}) => {
    const spread = intensity === 'chaotic' ? 48 : intensity === 'calm' ? 0 : 14;
    const rotation = tuning.wordRotation === 0 ? 0 : intensity === 'chaotic' ? 24 : intensity === 'calm' ? 0 : 5;
    return Array.from({ length: count }, (_, index) => {
      const random = F.random(F.hash(String(line.start) + ':' + index));
      return { x: (random() - .5) * spread * 2, y: (random() - .5) * spread * 2,
        rotation: (random() - .5) * rotation * 2, scale: intensity === 'calm' ? 1 : .94 + random() * .18,
        margin: .12 + random() * (intensity === 'chaotic' ? .35 : .08), align: intensity === 'chaotic' && random() > .7 ? 'flex-end' : 'center' };
    });
  };
})();
