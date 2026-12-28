"""Pack only local benchmark fixtures, never browser profiles or results."""
import hashlib
import sys
import zipfile
from pathlib import Path
from build import ROOT, VERSIONS

HERE=Path(__file__).resolve().parent
source=Path(sys.argv[1])
runtime=Path(sys.argv[3])
files={}
for entry in (HERE/'windows.sha256').read_text().splitlines():
    checksum,name=entry.split()
    path=runtime/name
    if hashlib.sha256(path.read_bytes()).hexdigest()!=checksum:
        raise ValueError('Runtime checksum mismatch: '+name)
    files[name]=path
with zipfile.ZipFile(sys.argv[2],'x',compression=zipfile.ZIP_DEFLATED) as archive:
    for path in files.values():
        with zipfile.ZipFile(path) as z:
            for name in z.namelist():
                if name.endswith('/') or name=='python312._pth':
                    continue
                if '..' in Path(name).parts or name.startswith('/'):
                    raise ValueError(name)
                archive.writestr('runtime/'+name,z.read(name))
    archive.writestr('runtime/python312._pth',b'python312.zip\n.\n..\n')
    for name in ['portable.py','onepage.py','windows.sha256','bench.py' ,'build.py','profile_scene.py','requirements.txt','run.cmd','README.md']:
        if name=='run.cmd':
            archive.writestr(name,(HERE/name).read_text().replace('\n','\r\n'))
        else:
            archive.write(HERE/name,name)
    archive.write(ROOT/'LICENSE','LICENSE')
    for version in VERSIONS:
        archive.write(source/(version+'.json'),'builds/'+version+'.json')
        for pattern in ['vibe-*','gallery.js','marketplace.html','licenses/*.txt','assets/vibe-icon.png',
                        'assets/moss-panorama.webp','assets/moss-dawn.webp','assets/moss-winter.webp','assets/moss-firelight.webp','assets/moss-cloudwake.webp','assets/moss-pack0[124].webp','assets/whalesong.webp']:
            for path in (source/version).glob(pattern):
                archive.write(path,Path('builds')/path.relative_to(source))
