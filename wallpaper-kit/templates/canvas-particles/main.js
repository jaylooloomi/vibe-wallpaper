const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d');
Vibe.onResize(({width,height})=>{canvas.width=width;canvas.height=height});
Vibe.onFrame(ms=>{
 ctx.clearRect(0,0,innerWidth,innerHeight);ctx.fillStyle='#ffe3a1';
 for(let i=0;i<144;i++){
  ctx.beginPath();ctx.arc((i*.618%1)*innerWidth+12*Math.sin(i+ms/900),innerHeight-((i*79+ms*.024)%innerHeight),1+i%3,0,Math.PI*2);ctx.fill();
 }
});
