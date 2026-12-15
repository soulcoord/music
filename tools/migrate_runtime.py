"""One-time, reviewable migration from the layered V5 adapter UI."""
from pathlib import Path
import re, shutil
ROOT=Path(__file__).resolve().parent.parent
SRC=ROOT/'src'
(ROOT/'backups').mkdir(exist_ok=True)
shutil.copy2(ROOT/'player.html',ROOT/'backups/player.before-renderer2.html')
if (SRC/'v5').exists():
    (SRC/'v5').rename(SRC/'runtime')
def rename(text):
    for a,b in [('window.FoliaV4Library','Folia.library'),('window.FoliaV4Search','Folia.search'),('FoliaV5','Folia'),('v25Lattice','foliaLattice'),('v25ScenePicker','foliaGallery'),('v3Bravais','foliaLibrary'),('v4Bravais','foliaLibrary'),('v4Search','foliaSearch'),('v4Detail','foliaDetail'),('v4Meta','foliaMeta'),('v4Import','foliaImport'),('v4Edit','foliaEdit'),('v4-lattice','folia-lattice'),('v4-','folia-'),('v5-','folia-'),('v5/','runtime/'),('V5_STYLES','FOLIA_STYLES'),('V5_SCRIPTS','FOLIA_SCRIPTS')]:
        text=text.replace(a,b)
    return re.sub(r'\bv5([A-Z])',r'folia\1',text)
for folder in [SRC,ROOT/'tests']:
    for p in folder.rglob('*'):
        if p.suffix in ['.js','.css','.html','.cjs'] and p.name!='player.test.html':p.write_text(rename(p.read_text(encoding='utf-8-sig')),encoding='utf-8')
for p in [ROOT/'tools/build.py',ROOT/'tools/build_test.py']:
    p.write_text(rename(p.read_text(encoding='utf-8')),encoding='utf-8')
shell=(SRC/'shell.html').read_text(encoding='utf-8')
def remove_div(text,needle):
    start=text.index(needle);depth=0
    for m in re.finditer(r'<div\b[^>]*>|</div\s*>',text[start:],re.I):
        depth+= -1 if m[0].startswith('</') else 1
        if depth==0:return text[:start]+text[start+m.end():]
    raise ValueError(needle)
track=re.search(r'<div class="track-info">.*?</div>\s*</div>\s*</div>',shell,re.S)[0]
track=track.rsplit('</div>',1)[0]
for needle in ['<div class="background-layer"','<div class="v2-ambient"','<div class="v2-grain"','<div class="vignette"','<div class="visual-area"','<div class="lyrics-area"','<div class="stage-tools"','<div class="drawer" id="searchDrawer"']:
    shell=remove_div(shell,needle)
# Volume is a real Interface element, not a hidden legacy stage wrapper.
shell=shell.replace('class="stage-volume vol-wrap"','id="volumeControl" class="folia-volume"')
shell=shell.replace('<div class="app-container">','<div id="interfaceSource">'+track)
# Keep saved playlists, but integrate their content and controls into Lattice.
shell=remove_div(shell,'<div class="list-content" id="viewQueue"')
shell=shell.replace('<div class="drawer" id="playlistDrawer">','<section id="savedPlaylistSource" hidden>')
start=shell.index('<section id="savedPlaylistSource"');end=shell.index('  <!-- Search Drawer -->',start)
part=shell[start:end];part=part.rsplit('</div>',1)[0]+'</section>\n'
part=re.sub(r'<div class="drawer-header">.*?</div>\s*</div>','',part,count=1,flags=re.S)
shell=shell[:start]+part+shell[end:]
shell=shell.replace('<title>FOLIA · V5 Stage</title>','<title>FOLIA · Music Stage</title>')
shell=re.sub(r'\s*<link href="https://fonts.googleapis.com[^>]+>','',shell)
shell=re.sub(r'\s*<script src="https://cdn.jsdelivr.net/[^>]+></script>','',shell)
(SRC/'shell.html').write_text(shell,encoding='utf-8')
core=(SRC/'core.js').read_text(encoding='utf-8')
core=core.replace("    const albumComp = $('albumComp');",'')
a=core.index('        const bg = currentImgUrl');b=core.index('        currentLineText',a);core=core[:a]+core[b:]
core=core.replace("            albumComp.classList.add('playing');",'').replace("            albumComp.classList.remove('playing');",'')
core=core.replace("        const wrapper = $('lyricsWrapper');",'')
core=re.sub(r'\s*wrapper.innerHTML = .*?;','',core)
a=core.index('    function renderLyricsDOM()');b=core.index('    // --- Animation Loop ---',a)
core=core[:a]+"    function renderLyricsDOM() { Folia.timeline?.sync(lyricsData,Number.isFinite(audio.duration)?audio.duration:0); Folia.emit('lyrics',lyricsData); }\n\n"+core[b:]
a=core.index('    async function searchSongs()');b=core.index('    async function fetchAndSaveRemoteTrack',a);core=core[:a]+core[b:]
core=re.sub(r"^.*\$\('(?:doSearchBtn|searchKeyword|listBtn|settingsBtn|searchBtn)'\).*\n",'',core,flags=re.M)
core=core.replace("            toggleDrawer('searchDrawer', false);",'')
a=core.index('    function renderPlaylist()');b=core.index('    function switchPlaylistTab',a)
core=core[:a]+"    function renderPlaylist() { $('trackCount').textContent=playlist.length; Folia.emit('queue',{index:currentIndex}); }\n\n"+core[b:]
a=core.index('    function switchPlaylistTab');b=core.index('    async function loadSavedPlaylists',a)
core=core[:a]+"    function switchPlaylistTab(tab) { Folia.spaces?.showQueueTab(tab); }\n\n"+core[b:]
# Remove an unreachable legacy context menu branch and old drawer coupling.
a=core.index("                } else if (trackItem.closest('#searchResults'))")
b=core.index('\n            } ',a)
core=core[:a]+"                }"+core[b:]
core=core.replace("                toggleDrawer('playlistDrawer', false);","                Folia.spaces?.lattice(false);")
core=core.replace("toggleDrawer('playlistDrawer', false)","Folia.spaces?.lattice(false)")
(SRC/'core.js').write_text(core,encoding='utf-8')
