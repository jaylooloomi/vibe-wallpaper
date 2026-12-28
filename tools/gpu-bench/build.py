"""Stage independent, pinned Marketplace builds outside the repository."""
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[2]
VERSIONS = {
    'main': '88d13a3b19f932bd92f82b238f3a3dd6b81b262c',
    'cold': '565880a1ee3914b8c2b43bcf7b17130ac6b4d434',
    'visibility': '13590dd25c165ed4f602d42966e36085e5ac2df3',
    'binary': 'b0794927cb45f893b277e7c211e0bf9b97513ef5',
}


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def build(out, local=False):
    out.mkdir(parents=True, exist_ok=False)
    for name, rev in VERSIONS.items():
        print('Building', name, rev, flush=True)
        with tempfile.TemporaryDirectory() as tmp:
            archive = Path(tmp) / 'source.zip'
            subprocess.run(['git', 'archive', '-o', str(archive), rev], cwd=ROOT, check=True)
            with zipfile.ZipFile(archive) as z:
                z.extractall(tmp)
            frontend = Path(tmp) / 'frontend'
            if local and sys.platform == 'linux':
                assert digest(frontend/'package-lock.json') == digest(ROOT/'frontend/package-lock.json')
                (frontend/'node_modules').symlink_to(ROOT/'frontend/node_modules', target_is_directory=True)
            else:
                subprocess.run([shutil.which('npm.cmd' if sys.platform == 'win32' else 'npm'),
                                'ci','--ignore-scripts','--no-audit','--no-fund'], cwd=frontend, check=True)
            subprocess.run(['node','scripts/prepare.mjs','--assets-only'], cwd=frontend, check=True)
            dest = out/name
            shutil.move(frontend/'dist', dest)
            files = {p.name:digest(p) for p in dest.glob('vibe-*')}
            for key in ['gallery.js','marketplace.html']:
                files[key] = digest(dest/key)
            (out/(name+'.json')).write_text(json.dumps(dict(commit=rev, files=files)))


if __name__ == '__main__':
    build(Path(sys.argv[1]).resolve(), '--local-deps' in sys.argv)
