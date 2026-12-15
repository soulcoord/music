(() => {
  const F = Folia;
  F.BackgroundRegistry = {
    register(definition) { F.backgrounds.set(definition.id, definition); },
    get(id) { return F.backgrounds.get(id); }, values() { return F.backgrounds.values(); }
  };
  const legacy = F.backgrounds;
  F.backgrounds = new Map();
  for (const [id, source, name] of [
    ['tide','common','Tide'], ['common', 'common', 'Common'], ['latent', 'reveal', 'Latent'], ['monet', 'monet', 'Monet'],
    ['nomand', 'wander', 'Nomand'], ['sora', 'sora', 'Sora'], ['url', 'embedded', 'Custom image']
  ]) F.BackgroundRegistry.register({ ...legacy.get(source), id, name, english: name, render: (c, s) => F.backgroundEngine.paint(c, { ...s, background: id }), quickControls: ['brightness'] });
  F.backgroundAliases = { reveal: 'latent', wander: 'nomand', embedded: 'url' };
})();
