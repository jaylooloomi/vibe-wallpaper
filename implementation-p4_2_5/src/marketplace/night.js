import * as T from 'three';
import image from './night-store.png';

async function midnight(){
  const tex=await new T.TextureLoader().loadAsync(image);
  tex.colorSpace=T.SRGBColorSpace;
  const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});
  const canvas=renderer.domElement;
  document.querySelector('#world').append(canvas);
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(48,16/9,.1,80);
  camera.position.y=1.65;
  camera.updateMatrixWorld();
  const time={value:0};
  // Project the original street art from the reference camera onto the two
  // storefront walls, recessed alley, canopy and horizontal road.
  const projector=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  const facade=new T.ShaderMaterial({
    uniforms:{projector:{value:projector},art:{value:tex},time},
    side:T.DoubleSide,
    vertexShader:`
      uniform mat4 projector;
      varying vec4 clip;
      varying vec3 pos;
      void main(){
        vec4 w=modelMatrix*vec4(position,1.);
        clip=projector*w;
        pos=w.xyz;
        gl_Position=projectionMatrix*viewMatrix*w;
      }`,
    fragmentShader:`
      uniform sampler2D art;
      uniform float time;
      varying vec4 clip;
      varying vec3 pos;
      float hash(vec2 v){return fract(sin(dot(v,vec2(87.53,43.18)))*1324.919);}
      float light(vec2 uv,vec2 p,vec2 scale){
        vec2 delta=(uv-p)/scale;
        return exp(-dot(delta,delta));
      }
      void main(){
        vec2 uv=.5+.5*clip.xy/clip.w;
        vec3 c=texture2D(art,uv).rgb;
        float t=time;
        if(pos.y<.001){
          vec2 road=pos.xz;
          float puddle=smoothstep(.008,.07,abs(road.y+9.0));
          vec2 gradient=vec2(0.);
          float splash=0.;
          for(int i=0;i<3;i++){
            vec2 tile=road*(2.2+float(i)*.8)+float(i)*17.3;
            vec2 id=floor(tile);
            float cycle=t*1.6+hash(id);
            float life=fract(cycle);
            vec2 d=fract(tile)-.25-.5*vec2(hash(id+floor(cycle)),hash(id+67.+floor(cycle)));
            float r=length(d);
            float x=r-.25*life;
            float ring=exp(-abs(x)*64.)*(1.-life);
            gradient+=ring*d/(r+.001);
            splash+=ring;
          }
          vec2 jitter=gradient*vec2(.002,.006)+vec2(.0003*sin(road.y*63.+t),.0006*cos(road.x*35.+t));
          c=mix(c,texture2D(art,uv+jitter).rgb,.78*puddle);
          c+=vec3(.13,.18,.21)*splash*(.2+sqrt(c.g));
          float trail=light(uv,vec2(.956,.323),vec2(.012,.112));
          c+=vec3(.55,.016,.06)*trail*(.6+.4*sin(t*1.8));
        }
        // A passing headlight washes across the curb; the shop sign stays stable.
        float pass=mod(t,19.)*.34-1.15;
        c+=vec3(.13,.15,.18)*light(uv,vec2(pass,.335),vec2(.138,.058))*(.15+c);
        c+=vec3(1.,.37,.086)*(.095+.008*sin(t*2.2))*
          (light(uv,vec2(.578,.617),vec2(.037,.07))+light(uv,vec2(.11,.609),vec2(.032,.052)));
        c+=vec3(.19,.008,.036)*light(uv,vec2(.909,.688),vec2(.031,.109))*(.7+.3*sin(t*2.));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  });
  function wall(x1,z1,x2,z2){
    const geo=new T.PlaneGeometry(Math.hypot(x2-x1,z2-z1),24);
    const mesh=new T.Mesh(geo,facade);
    mesh.position.set((x1+x2)/2,12,(z1+z2)/2);
    mesh.rotation.y=-Math.atan2(z2-z1,x2-x1);
    scene.add(mesh);
  }
  wall(-22,-14,2.8,-9.6);
  wall(2.8,-9.6,6,-11.4);
  wall(6,-11.4,8,-22);
  wall(-45,-35,45,-35);
  const road=new T.Mesh(new T.PlaneGeometry(100,80),facade);
  road.rotation.x=-Math.PI/2;
  road.position.z=-30;
  scene.add(road);
  // Independent ballistic rain segments in camera space, depth tested against the street.
  let seed=72;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  const drops=[],params=[];
  for(let i=0;i<6500;i++){
    const x=random()*19-9.5,y=random()*11,z=-1.45-random()*13;
    const speed=7+random()*4,alpha=.09+random()*.29;
    for(const end of [0,1]){
      drops.push(x,y,z);
      params.push(speed,alpha,end);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(drops,3));
  geo.setAttribute('rain',new T.Float32BufferAttribute(params,3));
  const rain=new T.LineSegments(geo,new T.ShaderMaterial({
    uniforms:{time},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      attribute vec3 rain;
      uniform float time;
      varying float opacity;
      void main(){
        vec3 p=position;
        p.y=mod(p.y-time*rain.x,11.)-rain.z*.013*rain.x;
        p.x+=p.y*.115+.094*sin(time*1.35+p.z*.42);
        vec4 v=projectionMatrix*viewMatrix*vec4(p,1.);
        float pool=exp(-abs(v.x/v.w-.14)*1.9);
        opacity=rain.y*(1.-rain.z)*(.48+pool)*smoothstep(1.45,3.,-p.z);
        gl_Position=v;
      }`,
    fragmentShader:`varying float opacity;void main(){gl_FragColor=vec4(.78,.88,1.,opacity);}`
  }));
  rain.frustumCulled=false;
  scene.add(rain);
  let ready=false;
  function draw(now){
    const scale=Math.min(1,1920/innerWidth);
    const w=Math.round(innerWidth*scale),h=Math.round(innerHeight*scale);
    if(canvas.width!==w||canvas.height!==h){
      renderer.setSize(w,h,false);
      camera.aspect=w/h;
      camera.zoom=Math.max(1,camera.aspect/(16/9));
      camera.updateProjectionMatrix();
    }
    time.value=now*.001;
    renderer.render(scene,camera);
    if(!ready){
      const gl=renderer.getContext();
      if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR||renderer.info.programs.some(p=>p.diagnostics?.runnable===false))throw Error('Street rendering failed');
      ready=true;
      parent.postMessage({rendered:window.sceneKey},'*');
    }
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
}
midnight().catch(()=>parent.postMessage({failed:window.sceneKey},'*'));

