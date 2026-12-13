const gl=document.querySelector('canvas').getContext('webgl2');
const program=gl.createProgram();
function attach(type,source){
 const s=gl.createShader(type);gl.shaderSource(s,'#version 300 es\n'+source);gl.compileShader(s);
 if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(program,s);
}
attach(gl.VERTEX_SHADER,'out vec2 uv;void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(uv*2.-1.,0.,1.);}');
attach(gl.FRAGMENT_SHADER,'precision highp float;in vec2 uv;uniform float t;out vec4 color;void main(){float a=sin(uv.x*8.+t)*.16+uv.y;color=vec4(.2,.5+.3*cos(a*5.),.8,1.);}');
gl.linkProgram(program);gl.useProgram(program);
const time=gl.getUniformLocation(program,'t');
Vibe.onResize(({width,height})=>{gl.canvas.width=width;gl.canvas.height=height;gl.viewport(0,0,width,height)});
Vibe.onFrame(ms=>{gl.uniform1f(time,ms*.001);gl.drawArrays(gl.TRIANGLES,0,3)});
