"""One-time extraction of the working V4 data and integration layers."""
import re
from pathlib import Path

root = Path(__file__).resolve().parent.parent
old = (root / 'player.v4.backup.html').read_text(encoding='utf-8')
def script(id):
    return re.search(r'<script id="' + id + r'">(.*?)</script>', old, re.S)[1]

head = old[:old.index('  <style>')]
head = re.sub(r'<title>.*?</title>', '<title>FOLIA · V5 Stage</title>', head)
head = head.replace('maximum-scale=1, user-scalable=no', 'viewport-fit=cover')
markup = old[old.index('<body>'):old.index('  <script>', old.index('<body>'))]
markup = re.sub(r'<div class="stage-brand".*?</div>', '', markup, count=1, flags=re.S)
core = re.search(r'  <script>\s*(// --- Core & Utils ---.*?)</script>', old, re.S)[1]
# The V5 pointer timeline owns scrubbing. No legacy mouse/touch seek handlers.
a = core.index("        const progContainer = $('progressContainer');")
b = core.index("        const heroUpload", a)
core = core[:a] + core[b:]
# One rendering loop, managed by Runtime. Retain the public compatibility methods.
a = core.index('    function startAnimationLoop()')
b = core.index("    audio.addEventListener('timeupdate'", a)
core = core[:a] + '''    function startAnimationLoop() {}
    function stopAnimationLoop() {}
    function updateVisuals() {}

''' + core[b:]
core = core.replace('if(cached) {', "if(currentIndex === -1 || playlist[currentIndex] !== track) return;\n        if(cached?.text) {")
core = core.replace('            } else {\n                db.transaction(\'tracks\', \'readwrite\').objectStore(\'tracks\').clear();\n            }', '            }')
core = core.replace("audio.removeAttribute('crossorigin');", "window.FoliaV5?.audio.prepare(track);")
core = core.replace("audio.src = track.url;", "audio.src = window.FoliaV5?.audio.sourceURL(track) || track.url;")
core = core.replace("if(track.isRemote) currentImgUrl = track.picture;", "if(typeof track.picture === 'string') currentImgUrl = track.picture;")
# Preserve playback state when switching tracks while paused.
core = core.replace("        renderPlaylist();\n        loadLyrics(track);", "        renderPlaylist();\n        updatePlayState(false);\n        window.FoliaV5?.trackChanged(track);\n        loadLyrics(track);")
core = core.replace('啟動播放器.bat', 'start_player.bat')
core = core.replace("if(play) {", "if(play) {")
core = core.replace("if (details.seekTime && !isNaN(details.seekTime))", "if (Number.isFinite(details.seekTime))")
core = core.replace("if(playing) {", "if(playing) {")
core = core.replace("https://via.placeholder.com/512?text=Music", "")
# Treat play/pause events as truth, including rejected play() promises.
core += "\naudio.addEventListener('play',()=>updatePlayState(true));\naudio.addEventListener('pause',()=>updatePlayState(false));\naudio.addEventListener('error',()=>updatePlayState(false));\n"
(root/'src/core.js').write_text(core, encoding='utf-8')
for id, name in [('folia-v4-library-script','library.js'),('folia-hd-artwork-script','artwork-resolver.js'),('folia-v4-search-script','search.js')]:
    (root/'src'/name).write_text(script(id), encoding='utf-8')
bridge = re.search(r'<script id="embedded-python-bridge" type="application/octet-stream">(.*?)</script>', old, re.S)[1]
import base64
(root/'src/bridge.py').write_bytes(base64.b64decode(bridge))
# Only the working utility/drawer CSS survives; all legacy visualizer CSS is removed.
css = re.search(r'<style>(.*?)</style>', old, re.S)[1]
utilities = css[css.index('    /* --- Custom Modals'):css.index('    /* Responsive (Tablets)')]
context = re.search(r'    \.context-menu\s*\{.*?(?=    /\*|\n  </style>)', css, re.S)
if context: utilities += '\n'+context[0]
(root/'src/utilities.css').write_text(utilities, encoding='utf-8')
shell = head + '<!-- V5_STYLES -->\n</head>\n' + markup + '\n<!-- V5_SCRIPTS -->\n</body>\n</html>\n'
(root/'src/shell.html').write_text(shell, encoding='utf-8')
