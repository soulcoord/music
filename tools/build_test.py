"""Make the isolated browser regression harness after building player.html."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).parent))
from build import build, ROOT
build()
html=(ROOT/'player.html').read_text(encoding='utf-8')
if html.count('const DB_NAME = "immersive-player-pro";') != 1:
    raise ValueError('Cannot isolate the browser test database')
html=html.replace('const DB_NAME = "immersive-player-pro";', 'const DB_NAME = "folia-renderer2-isolated-regression";')
html=html.replace("'folia.'+key", "'folia.QA.'+key")
html=html.replace("'foliaV5.'+key", "'foliaV5.QA.'+key")
html=html.replace('</body>','<script>\n'+'\n'.join((ROOT/'tests'/name).read_text(encoding='utf-8') for name in ['browser.js','motion-browser.js','home-browser.js','interaction-browser.js','stage-browser.js','player-ui-browser.js','delete-browser.js','composition-browser.js'])+'\n</script></body>')
(ROOT/'tests/player.test.html').write_text(html,encoding='utf-8')
print('Built isolated tests/player.test.html')
