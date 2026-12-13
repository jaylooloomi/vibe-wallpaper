// Run from the repository after installing implementation-p4_2_5 dev dependencies.
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../../implementation-p4_2_5/',import.meta.url));
const {buildSync}=createRequire(root+'package.json')('esbuild');
buildSync({entryPoints:[root+'../engines/three/sdk.js'],nodePaths:[root+'node_modules'],bundle:true,minify:true,globalName:'THREE',format:'iife',legalComments:'inline',outfile:fileURLToPath(new URL('three.min.js',import.meta.url))});
