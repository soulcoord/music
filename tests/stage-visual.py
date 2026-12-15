"""Check actual composited viewport corners after run-browser.cjs (requires Pillow)."""
from pathlib import Path
from PIL import Image, ImageStat
import json
import re
from math import dist

root = Path(__file__).resolve().parent
results = json.loads((root / 'motion-results.json').read_text(encoding='utf-8'))
canvas = tuple(map(int, re.findall(r'\d+', results['stage']['metrics']['canvas'])))
metrics = {}
for count in (0, 3, 4, 5, 6):
    image = Image.open(root / 'artifacts' / f'stage-sparse-{count}-desktop.png').convert('RGB')
    width, height = image.size
    boxes = [(0, 55, 64, 119), (width - 64, 55, width, 119),
             (0, height - 164, 64, height - 100),
             (width - 64, height - 164, width, height - 100)]
    patches = []
    for box in boxes:
        stats = ImageStat.Stat(image.crop(box))
        # A dark blue artwork patch can differ in several channels while none
        # exceeds eight on its own; compare the combined RGB distance.
        assert dist(stats.mean, canvas) >= 8, (count, box, 'bare canvas')
        assert max(stats.stddev) > .3, (count, box, 'flat untextured corner')
        patches.append({'meanRGB': [round(v, 2) for v in stats.mean],
                        'stddevRGB': [round(v, 2) for v in stats.stddev]})
    metrics[str(count)] = patches
    print(f'PASS {count} tracks: all four composited corners contain material beyond canvas')
(root / 'stage-visual-results.json').write_text(json.dumps(metrics, indent=2), encoding='utf-8')
