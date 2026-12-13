import * as T from 'three';
import sky from 'skyTexture';
async function landscape(){
const lunar=window.sceneKey==='pack07';
const scene=new T.Scene(),cam=new T.PerspectiveCamera(52,16/9,.05,500);
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});
const canvas=renderer.domElement;
document.querySelector('#world').append(canvas);
const clock={value:0};
const bg=await new T.TextureLoader().loadAsync(sky);
const uniforms={t:clock,art:{value:bg}};
const noise=`
float hash(vec2 p){vec3 v=fract(p.xyx*vec3(.1031,.103,.0973));v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
float n(vec2 p){vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);}
float fb(vec2 p){float f=0.,a=.5;for(int i=0;i<6;i++){f+=a*n(p);p=mat2(1.54,1.31,-1.31,1.54)*p+7.;a*=.5;}return f;}
`;
function add(geometry,vertexShader,fragmentShader,opts={}){
 const m=new T.Mesh(geometry,new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,...opts}));
 m.frustumCulled=false;scene.add(m);return m;
}
const screen=`varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const skyPlane=add(new T.PlaneGeometry(346.83,195.093),screen,`
 varying vec2 st;uniform sampler2D art;uniform float t;
 void main(){
 vec3 c=texture2D(art,st).rgb;
 ${lunar?`
 vec2 v=(st-vec2(.609,.645))*vec2(1.778,1.);
 float d=length(v);
 c+=vec3(.52,.7,1.)*(.47*exp(-d*5.)+.35*exp(-abs(d-.102)*28.));
 c+=vec3(.37,.51,.95)*.055*exp(-abs(d-.174)*110.);
 `:`
 float d=length((st-vec2(.599,.474))*vec2(1.778,1.));
 c+=vec3(.13,.06,.014)*exp(-d*9.)*(.85+.15*sin(t*.55));`}
 gl_FragColor=vec4(c,1.);
 }`);
skyPlane.position.z=-200;
if(lunar){
 const moon=add(new T.SphereGeometry(3.93,128,80),`
 varying vec3 norm;void main(){norm=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,`
 varying vec3 norm;
 ${noise}
 void main(){
 vec3 N=normalize(norm);
 vec2 p=N.xy*3.6+N.z*.64;
 float base=fb(p+fb(p*2.));
 float lowland=1.-smoothstep(.41,.51,base);
 float rock=fb(21.*p)+.22*n(130.*p);
 float craters=0.;
 for(int i=0;i<3;i++){
 vec2 q=p*(3.+float(i)*5.);
 vec2 offset=fract(q)-.5;
 float r=.06+.29*pow(hash(floor(q)),5.);
 craters+=(1.-smoothstep(0.,.04,abs(length(offset)-r)))*offset.y;
 }
 float light=dot(N,normalize(vec3(-.18,.25,.95)));
 vec3 stone=mix(vec3(1.03,1.01,.99),vec3(.57,.67,.84),lowland*.67);
 vec3 c=stone*(.78+.28*rock+.09*light+.26*craters);
 gl_FragColor=vec4(c+vec3(.1,.12,.18)*pow(1.-max(0.,light),3.),1.);
 }`);
 moon.position.set(7.55,5.66,-40);
 // Wind fields at several depths, with bright edges facing the moon.
 for(let i=0;i<3;i++){
   const d=12+i*7;
   const clouds=add(new T.PlaneGeometry(d*1.8,d*.36),screen,`
   uniform float t;varying vec2 st;${noise}
   void main(){
     vec2 q=st*vec2(7.,2.3)+vec2(${i}.0*17.+t*${.028-i*.007},0.);
     float f=fb(q+fb(q*.87+t*.009));
     float density=smoothstep(.13,.67,f+.28-st.y);
     float rim=exp(-abs(f+.28-st.y-.19)*10.);
     vec3 col=mix(vec3(.105,.145,.38),vec3(.65,.62,1.),f);
     col+=rim*vec3(.52,.43,.64);
     gl_FragColor=vec4(col,density*.53*(1.-smoothstep(.65,.97,st.y)));
   }`,{transparent:true,depthWrite:false});
   clouds.position.set(0,d*(-.375+i*.052),-d);
 }
 const stars=[];
 for(let i=0;i<1200;i++)stars.push((Math.random()-.5)*58,Math.random()*21-5,-30-Math.random()*5);
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(stars,3));
 scene.add(new T.Points(geo,new T.ShaderMaterial({uniforms,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
 vertexShader:`uniform float t;varying float a;void main(){
 vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);
 float d=length((p.xy/p.w-vec2(.38,.29))*vec2(1.778,1.));
 a=smoothstep(.24,.34,d)*pow(.5+.5*sin(position.x*57.+t*(1.3+.65*cos(position.y))),4.);
 gl_Position=p;gl_PointSize=1.+3.*a;}`,
 fragmentShader:`varying float a;void main(){gl_FragColor=vec4(.74,.86,1.,a*(1.-smoothstep(.03,.5,length(gl_PointCoord-.5))));}`})));
 const streak=add(new T.PlaneGeometry(44,24),screen,`
 varying vec2 st; uniform float t;
 void main(){
 vec2 p=(st-.5)*vec2(1.83,1.);
 float k=mod(t+1.,8.)/2.7;
 vec2 v=p-vec2(.46-k*.87,.45-k*.39);
 vec2 q=mat2(.913,-.408,.408,.913)*v;
 float l=exp(-abs(q.y)*1600.-abs(q.x)*13.)*smoothstep(-.002,.001,q.x);
 float h=exp(-length(q)*340.);
 gl_FragColor=vec4(.81,.89,1.,(l+h)*(1.-smoothstep(.66,1.,k)));
 }`,{transparent:true,depthWrite:false,blending:T.AdditiveBlending});
 streak.position.z=-25;
}else{
 // Projectively spaced mesh gives more vertices to nearby swells.
 const water=add(new T.PlaneGeometry(2,2,320,180),`
 uniform float t;varying vec3 world;varying vec2 screenPos;
 void main(){
 float z=2.05/(1.04-uv.y);
 vec2 p=vec2((uv.x-.5)*z*1.85,z);
 float h=.047*sin(p.y*3.1+p.x*.82+t*1.37)+.021*sin(p.y*5.6-p.x*1.48+t*1.9)+.011*cos(p.x*3.35+p.y*9.6-t*2.23);
 world=vec3(p.x,-1.19-.063*z+h,-z);
 gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 screenPos=gl_Position.xy/gl_Position.w;
 }`,`
 varying vec3 world;varying vec2 screenPos;uniform sampler2D art;uniform float t;${noise}
 void main(){
 vec2 p=world.xz;
 vec3 N=normalize(cross(dFdx(world),dFdy(world)));
 vec3 V=normalize(-world);
 vec2 w=p*vec2(2.1,6.);
 float a=fb(w+vec2(t*.41,t*1.2));
 float b=fb(w*1.92+vec2(-t*.72,t*1.75));
 N=normalize(N+vec3(.23*(a-.5),0.,.44*(b-.5)));
 vec3 R=reflect(-V,N);
 float fresnel=pow(1.-clamp(dot(N,V),0.,1.),4.);
 vec2 uv=vec2(.5+.577*world.x/-world.z,.43+abs(R.y)*.66);
 vec3 env=texture2D(art,vec2(uv.x+N.x*.24,clamp(uv.y,.44,.99))).rgb;
 float glitter=pow(max(0.,dot(R,normalize(vec3(.172,.05,-1.)))),380.);
 float ridge=smoothstep(.23,.71,a*.39+b*.61);
 vec3 c=mix(vec3(.016,.115,.164),env,clamp(.07+.64*fresnel+.25*ridge,.0,.94));
 c+=vec3(1.,.57,.18)*glitter*2.3;
 c+=vec3(.32,.095,.01)*exp(-abs(uv.x-.599)*17.)*(.4+ridge);
 float haze=smoothstep(7.,42.,-world.z);
 c=mix(c,texture2D(art,vec2(uv.x,.415)).rgb,haze*.94);
 gl_FragColor=vec4(c,1.);
 }`,{side:T.DoubleSide});
}
function draw(ms){
 const w=Math.min(1920,innerWidth),h=Math.round(innerHeight*w/innerWidth);
 if(canvas.width!==w||canvas.height!==h){
 renderer.setSize(w,h,false);
 cam.aspect=w/h;cam.zoom=Math.max(1,cam.aspect/(16/9));cam.updateProjectionMatrix();
 }
 clock.value=ms*.001;
 renderer.render(scene,cam);
 if(!ready){
 const gl=renderer.getContext();
 if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR||renderer.info.programs.some(p=>p.diagnostics?.runnable===false))throw Error('WebGL failed');
 ready=true;parent.postMessage({rendered:window.sceneKey},'*');
 }
 requestAnimationFrame(draw);
}
let ready=false;
requestAnimationFrame(draw);
}
landscape().catch(()=>parent.postMessage({failed:window.sceneKey},'*'));
