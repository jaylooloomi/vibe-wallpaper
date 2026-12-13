Mossmere 4.5.0 — Ethan Mollick, MIT (see LICENSE)
https://github.com/emollick/mossmere/tree/2215ef62de5fed48ce6cb1f99674911d54a13d91

From a checkout of this revision run npm ci --ignore-scripts, then from implementation-p4_2_5 run node scripts/build-mossmere.mjs <checkout>. This produces the local, bundled world.js used in 56 sandboxed replays. Marketplace covers in src/marketplace/covers are local WebGL renders of the scene IDs in moments.json at 1920 × 1080. Each scene is captured after its first rendered frame with the HUD hidden. The 768 × 432 card images come from these renders and the four original scenery PNGs. The PNGs in src/gallery remain available for the desktop artwork API. The adapter selects the replay before startup, omits the timed stop and hides HUD controls.
