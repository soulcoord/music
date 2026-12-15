/* Built-ins and backgrounds have independent registration and lifecycle. */
(() => {
  const F = Folia;
  F.extraVisualizers = F.visualizers;
  F.visualizers = new Map();
  const range = (label, value, min, max, step = .05) => ({ label, value, min, max, step, group: 'Style tuning' });
  const choice = (label, value, options) => ({label, value, options, type:'select', group:'Style tuning'});
  const tuning = {
    classic: { breathing: range('Breathing', 1, 0, 2), wordRotation: range('Word rotation', 1, 0, 1, 1) },
    cadenza: { spread: range('Fragment spread', 1, 0, 2) },
    cappella: { roundness: range('Bubble corners', 28, 0, 48, 1), avatarSource: choice('Avatar source','cover',['cover','builtin','color','custom']) },
    claddagh: { arc: range('Ring arc', 1, .2, 2) },
    diorama: { depth: range('Camera depth', 1, 0, 2.5) },
    fume: { tracking: choice('Camera tracking','smooth',['smooth','stepped']), zoom:range('Camera zoom',1,.5,1.8), textHold:range('Text hold ratio',.18,0,.5) },
    lumiere: { light: range('Light response', 1, 0, 2), smoke:range('Fog',1,0,2) },
    monet: { portrait: range('Portrait width', .48, .2, .6) },
    partita: { columns: range('Columns', 3, 1, 6, 1) },
    pendolo: { escapement: range('Escapement', 1, 0, 2), radius: range('Wheel radius', 1, .5, 1.4), arcAngle:range('Lyric arc angle',3,0,12,1) },
    sonnet: { cameraScale:range('Camera scale',1,0,2), motionScale:range('Motion scale',1,0,2), breathScale:range('Breathing',1,0,2), parallaxScale:range('Parallax',1,0,2), mgSwimScale:range('Typography swim',1,0,2), driftScale:range('Camera drift',1,0,2), caScale:range('Chromatic offset',1,0,2), ghostScale:range('Ghost image',1,0,2), transitionMotionScale:range('Transition motion',1,0,2), transitionBlurScale:range('Transition blur',1,0,2), transitionGlitchScale:range('Transition glitch',1,0,2) },
    letter: {flow:choice('排字方向','auto',['auto','horizontal']),tracking:range('字距',.13,0,.35,.01),ink:choice('墨色','ivory',['ivory','gold'])},
    still: {},
    tempera: { shots: range('Composition panels', 3, 1, 4, 1), colorMode:choice('Color mode','duo',['duo','mono','gradient']), divider:range('Divider weight',2,0,8,1) },
    tilt: { angle: range('Tilt angle', -8, -20, 20, 1), stagger: range('Character stagger', 1, 0, 2), segments:range('Segments',3,1,4,1),colorScheme:choice('Color scheme','default',['default','swap','accentAll','primaryAll']) }
  };
  F.VisualizerRegistry = {
    register(definition) {
      const settings = { lyricScale: { ...range('Style scale', 1, .6, 1.6), group: 'Typography' }, ...tuning[definition.id] };
      const defaults = Object.fromEntries(Object.entries(settings).map(([key, schema]) => [key, schema.value]));
      const saved = F.store.get('builtin.' + definition.id, {});
      const values = Object.fromEntries(Object.entries(settings).map(([key, schema]) => [key, schema.type==='select'?(schema.options.includes(saved[key])?saved[key]:schema.value):F.clamp(Number.isFinite(saved[key]) ? saved[key] : schema.value, schema.min, schema.max)]));
      const mode = { ...definition, Renderer: definition.render, settings, values, preset: 'Default',
        lyrics: 'dom', personality: 'classic', metadataPlacement: 'default', chrome: { trackInfo: true },
        family: definition.id, performanceCost: 'typography', usesWordSegmentation: true, defaultBackground: 'latent',
        camera: () => ({ x: 0, y: 0, z: 0 }), sharedTarget: () => ({ x: .58, y: .15, w: .32, h: .6 }),
        enter() {}, exit() {}, dispose() {},
        presets: { Default: defaults, Calm: { ...defaults }, Cinematic: { ...defaults, lyricScale: 1.1 }, Dense: { ...defaults, lyricScale: .85 }, Minimal: { ...defaults, lyricScale: .9 } },
        layers: { midground() {}, background() {}, scene() {}, foreground() {}, post() {} }
      };
      mode.quickControls = Object.keys(tuning[definition.id]); mode.preview = mode.Renderer;
      F.visualizers.set(mode.id, mode); return mode;
    },
    get(id) { return F.visualizers.get(id); }, values() { return F.visualizers.values(); }
  };
  for (const [id, Renderer] of F.visualizerRenderers) {
    const name = id.charAt(0).toUpperCase() + id.slice(1);
    F.VisualizerRegistry.register({ id, name, english: name, render: Renderer });
  }
  // Stable Folia order, independent of script loading order.
  F.visualizers = new Map('cadenza cappella claddagh classic diorama fume lumiere monet partita pendolo sonnet still tempera tilt letter'.split(' ').map(id => [id, F.visualizers.get(id)]));
})();
