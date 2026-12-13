const renderer=new THREE.WebGLRenderer({canvas:document.querySelector('canvas'),alpha:true,antialias:true});
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(48,1,.1,100);
const cube=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshNormalMaterial());
scene.add(cube);camera.position.z=3;
Vibe.onResize(({width,height})=>{renderer.setSize(width,height);camera.aspect=width/height;camera.updateProjectionMatrix()});
Vibe.onFrame(ms=>{cube.rotation.y=ms*.0006;cube.rotation.x=.42;renderer.render(scene,camera)});
