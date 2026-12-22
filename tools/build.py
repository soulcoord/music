"""Bundle the modular source into the portable, bridge-compatible player.html."""
from pathlib import Path
import base64
import ast

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'src'
def build():
    html = (SRC/'shell.html').read_text(encoding='utf-8')
    for marker in ('<!-- FOLIA_STYLES -->','<!-- FOLIA_SCRIPTS -->'):
        if html.count(marker) != 1:
            raise ValueError(f'Expected exactly one {marker}')
    styles = '\n'.join((SRC/p).read_text(encoding='utf-8') for p in ['utilities.css','runtime/stage.css','runtime/spaces.css','runtime/polish.css','runtime/wall.css','runtime/experience.css','runtime/actions.css','runtime/player/player.css','runtime/home/home.css','runtime/home/stage-backdrop.css','runtime/ux.css','runtime/home/current-song-world.css','runtime/visualizer/styles.css'])
    html = html.replace('<!-- FOLIA_STYLES -->', '<style id="folia-style">\n'+styles+'\n</style>')
    scripts = ['vendor/opencc.js','vendor/jsmediatags.js','runtime/core.js','runtime/player/labels.js','runtime/visualizer/shared/presence.js',
               *['runtime/home/'+name+'.js' for name in 'spatial-surface drag-controller block-templates wall-seam wall-geometry natural-geometry card-depth poster-card card-hover card-world stage-backdrop lyric-backdrop player-bar flip-plan transitions home'.split()],
               'runtime/wall.js','runtime/music/music-service.js','core.js','library.js','artwork-resolver.js','search.js',
               'runtime/theme.js','runtime/audio.js','runtime/typography.js','runtime/lyrics/render-hints.js','runtime/lyrics/model.js','runtime/music/lyrics-resolver.js','runtime/lyrics/scene-analyzer.js','runtime/lyrics/runtime.js','runtime/lyrics/alternate-text.js','runtime/player/state.js','runtime/motion.js','runtime/particles.js',
               'runtime/renderer.js','runtime/visualizers.js','runtime/direction.js','runtime/gestures.js','runtime/experience.js','runtime/optics.js','runtime/art-direction.js',
               'runtime/visualizer/classic/word-glow.js','runtime/visualizer/classic/segmentation.js','runtime/visualizer/classic/timing.js','runtime/visualizer/classic/layout.js','runtime/visualizer/classic/glow-word.js','runtime/visualizer/renderer.js','runtime/visualizer/shared/canvas-text.js','runtime/visualizer/letter/moonlight.js','runtime/visualizer/letter/silhouettes.js','runtime/visualizer/letter/inkwash.js',
               *['runtime/visualizer/'+mode+'/renderer.js' for mode in 'cadenza cappella claddagh classic diorama fume lumiere monet partita pendolo sonnet still tempera tilt letter'.split()],
               'runtime/visualizer/registry.js','runtime/background/tide.js','runtime/background/registry.js','runtime/visualizer/shared/harmony-overlay.js','runtime/visualizer/shared/player-hotspots.js','runtime/visualizer/shell.js',
               'runtime/player/mode-stepper.js','runtime/player/appearance-section.js','runtime/player/panel.js','runtime/ui.js',
               'runtime/spaces.js','runtime/preferences.js','runtime/language.js','runtime/runtime.js','runtime/home/playlist-browser.js','runtime/home/current-song-world.js','runtime/ux.js']
    blocks = []
    for path in scripts:
        source = (SRC/path).read_text(encoding='utf-8')
        if '</script' in source.lower(): raise ValueError(f'Unsafe inline script in {path}')
        blocks.append(f'<script data-module="{path}">\n{source}\n</script>')
    source = (SRC/'bridge.py').read_bytes()
    tree = ast.parse(source)
    info = {node.targets[0].id: ast.literal_eval(node.value) for node in tree.body
            if isinstance(node, ast.Assign) and isinstance(node.targets[0], ast.Name)
            and node.targets[0].id in ('VERSION', 'BUILD')}
    stamp = f"version:{info['VERSION']},build:'{info['BUILD']}'"
    if stamp not in (SRC/'runtime/core.js').read_text(encoding='utf-8'):
        raise ValueError('Bridge and runtime build identifiers differ')
    bridge = base64.b64encode(source).decode()
    blocks.append('<script id="embedded-python-bridge" type="application/octet-stream">'+bridge+'</script>')
    html = html.replace('<!-- FOLIA_SCRIPTS -->','\n'.join(blocks))
    (ROOT/'player.html').write_bytes(html.encode('utf-8'))
    print(f'Built player.html ({len(html.encode("utf-8")):,} bytes, {len(scripts)} modules)')
if __name__ == '__main__': build()

