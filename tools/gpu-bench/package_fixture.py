"""Pack only local benchmark fixtures, never browser profiles or results."""
import sys
import zipfile
from pathlib import Path
from build import ROOT, VERSIONS

HERE=Path(__file__).resolve().parent
source=Path(sys.argv[1])
with zipfile.ZipFile(sys.argv[2],'x',compression=zipfile.ZIP_DEFLATED) as archive:
    for name in ['bench.py','build.py','profile_scene.py','requirements.txt','run.cmd','README.md']:
        archive.write(HERE/name,name)
    archive.write(ROOT/'LICENSE','LICENSE')
    for version in VERSIONS:
        archive.write(source/(version+'.json'),'builds/'+version+'.json')
        for pattern in ['vibe-*','gallery.js','marketplace.html','licenses/*.txt','assets/vibe-icon.png',
                        'assets/moss-*.webp','assets/whalesong.webp']:
            for path in (source/version).glob(pattern):
                archive.write(path,Path('builds')/path.relative_to(source))
