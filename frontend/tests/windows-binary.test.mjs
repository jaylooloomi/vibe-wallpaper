import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=name=>fs.readFileSync(new URL('../../desktop-host/'+name,import.meta.url),'utf8');
test('Vibe Windows default directory and binary match Cargo and lifecycle hooks',()=>{
  const config=JSON.parse(read('tauri.conf.json'));
  assert.equal(config.productName,'Vibe Wallpaper');
  assert.equal(config.identifier,'io.atmos.wallpaper');
  assert.equal(config.bundle.windows.nsis.installMode,'currentUser');
  assert.match(read('Cargo.toml'),/name = "vibe-wallpaper"\s+path = "src\/main.rs"/);
  const [before,after]=read(config.bundle.windows.nsis.installerHooks).split('!macro NSIS_HOOK_POSTINSTALL');
  for(const name of ['atmos-wallpaper.exe','vibe-wallpaper.exe'])
    assert.ok(before.includes('!insertmacro VibeCloseInstalledHost "'+name+'"'));
  assert.ok(before.includes('--quit'));
  assert.ok(!after.includes('atmos-wallpaper.exe'));
  for(const command of ['--autostart initialize','--autostart remove','--quit'])
    assert.ok(after.includes('vibe-wallpaper.exe" '+command));
});
