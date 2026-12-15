"""Build a portable release with source and the regression evidence."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from build import ROOT, build

if __name__ == '__main__':
    build()
    destination = ROOT / 'Folia_Player_Natural_Wall.zip'
    files = [ROOT / name for name in ['player.html', 'start_player.bat', 'README.md']]
    for folder in ['src', 'tools', 'tests', 'docs']:
        files.extend(path for path in (ROOT / folder).rglob('*')
                     if path.is_file() and '__pycache__' not in path.parts
                     and path.suffix != '.pyc' and path.name != 'player.test.html')
    with ZipFile(destination, 'w', ZIP_DEFLATED, compresslevel=6) as archive:
        for path in sorted(set(files)):
            archive.write(path, path.relative_to(ROOT).as_posix())
    with ZipFile(destination) as archive:
        if archive.testzip() is not None:
            raise RuntimeError('Archive verification failed')
        assert archive.read('player.html') == (ROOT / 'player.html').read_bytes()
    print(f'Packaged {destination.name} ({destination.stat().st_size:,} bytes)')
