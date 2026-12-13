(()=>{'use strict';const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 // Source coordinates on the 1672 x 941 city photograph.
 const windows=[[267,188],[280,202],[309,235],[324,301],[371,345],[386,407],[501,309],[515,349],[535,391],[615,412],[642,446],[716,432],[732,464],[847,476],[1559,425]];
 const lamps=[302,337,403,462,510,560,612,704,771,804,878,930,989,1130,1269,1410,1561];
 function cityMotion(ctx,t,power){
  // Soft banks of sunset haze, confined to the open sky.
  ctx.save();
  ctx.scale(1,.13);
  for(let i=0;i<19;i++){
   const x=1030+175*Math.sin(t*.042)+Math.sin(i*19)*270;
   const y=258+Math.cos(i*17)*47+(x-1030)*.04;
   const haze=ctx.createRadialGradient(x,y/.13,0,x,y/.13,130);
   haze.addColorStop(0,i%2?'#ffe3cc':'#ffb090');haze.addColorStop(1,'transparent');
   ctx.globalAlpha=.15*power;ctx.fillStyle=haze;
   ctx.fillRect(x-130,y/.13-130,260,260);
  }
  ctx.restore();
  windows.forEach(([x,y],i)=>{
   ctx.globalAlpha=power*Math.min(1,Math.max(0,.5+3*Math.sin(t*(.29+i*.023)+i*13)));
   ctx.fillStyle='#ffe09b';
   ctx.fillRect(x,y,6,3);ctx.fillRect(x+8,y,4,3);
  });
  for(let i=0;i<13;i++){
   const east=i%2===0, u=(t*(.048+.003*(i%4))+i*.381966)%1;
   const x=840+720*(east?u:1-u);
   ctx.globalAlpha=power*Math.min(1,20*u,20*(1-u));
   ctx.fillStyle=east?'#fff7c9':'#ff5830';
   ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=6;
   ctx.fillRect(x,552+(east?3:0)+Math.sin(u*3.14)*2,7,2.6);
  }
  ctx.shadowBlur=0;
  // Broken columns of reflected light, widening toward the viewer.
  for(let i=0;i<620;i++){
   const depth=(i*137%619)/619, phase=i*2.39996;
   const x=lamps[i%lamps.length]+Math.sin(phase)*(7+depth*25);
   const wave=Math.sin(x*.038+depth*44-t*2.6);
   const pulse=.5+.5*Math.cos(phase+t*2+wave);
   ctx.globalAlpha=power*(.18+.74*pulse*pulse)*(1-depth*.83);
   ctx.fillStyle=i%3?'#ffc468':'#fff0be';
   ctx.beginPath();
   ctx.ellipse(x+wave*(4+depth*6),601+depth*(x<510?65:193)+wave*3,
    (3+depth*11)*(.35+pulse),.8+depth,0,0,Math.PI*2);
   ctx.fill();
  }
 }
 window.AtmosParticles={draw(ctx,{width,height,background,effect,intensity,elapsedMs,paused=false,reducedMotion=false}){
  if(paused||reducedMotion||reduced.matches||document.hidden||window.AtmosAnimationSuspended?.())return;
  // Map reflections to the original photo, including centered cover cropping.
  const city=background==='city', t=elapsedMs/1000;
  if(effect==='galaxy'&&(city||background==='coast')){
   const scale=Math.max(width/1672,height/941);
   ctx.save();
   ctx.translate((width-1672*scale)/2,(height-941*scale)/2);
   ctx.scale(scale,scale);
   ctx.globalCompositeOperation='screen';
   if(city){
    cityMotion(ctx,t,Math.sqrt(Math.min(100,Math.max(0,intensity))/100));
    ctx.restore();return;
   }
   for(let i=0;i<Math.round(intensity*5);i++){
    const depth=(i*137%349)/349, phase=i*2.39996;
    const pulse=.5+.5*Math.sin(phase+t*2.4+(i%7)*t*.17);
    const x=530+(i*431%1100);
    const y=355+depth*390;
    ctx.fillStyle='#d5faff';
    ctx.globalAlpha=.68*pulse**3*(1-depth*.7);
    ctx.beginPath();
    ctx.ellipse(x+Math.sin(t+phase)*5,y+Math.sin(t*1.4+phase)*2,(1+depth*7)*(.4+pulse),.55+depth*.75,0,0,Math.PI*2);
    ctx.fill();
   }
   ctx.restore();return;
  }
  if(background==='future'&&effect==='rain'){
   ctx.save();
   ctx.strokeStyle='#cee6ff';
   for(let i=0;i<Math.round(intensity*1.6);i++){
    const r=.4+(i*37%113)/113;
    const d=t*r*460, y=((i*.618034%1)*(height+40)+d)%(height+40)-20;
    const x=((i*.414214%1)*(width+40)-d*.16)%(width+40);
    const left=(x+width+40)%(width+40)-20;
    ctx.lineWidth=r;ctx.globalAlpha=.21*r;
    ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(left-3.2*r,y+20*r);ctx.stroke();
   }
   ctx.restore();return;
  }
  const particles=particleFrame(effect,elapsedMs,intensity,width,height);if(!particles.length)return;
  ctx.save();try{
   for(const p of particles){ctx.globalAlpha=p.alpha;ctx.fillStyle=`hsl(${p.hue} 95% 78%)`;ctx.strokeStyle=ctx.fillStyle;
    if(p.kind==='glow'){
     const r=p.r*5,g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,r);g.addColorStop(0,`hsla(${p.hue},100%,85%,.9)`);g.addColorStop(.2,`hsla(${p.hue},95%,65%,.5)`);g.addColorStop(1,`hsla(${p.hue},90%,55%,0)`);ctx.fillStyle=g;ctx.fillRect(p.x-r,p.y-r,r*2,r*2);
    }else if(p.kind==='petal'){
     ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.angle);ctx.scale(.45+.55*Math.abs(Math.cos(p.angle*.7)),1);ctx.beginPath();ctx.moveTo(0,-p.r);ctx.bezierCurveTo(p.r*1.5,-p.r,p.r,p.r*.8,0,p.r);ctx.bezierCurveTo(-p.r,p.r*.6,-p.r*1.2,-p.r*.4,0,-p.r);ctx.fill();ctx.restore();
    }else{
     const dx=Math.cos(p.angle)*p.tail,dy=Math.sin(p.angle)*p.tail,g=ctx.createLinearGradient(p.x-dx,p.y-dy,p.x,p.y);g.addColorStop(0,`hsla(${p.hue},95%,70%,0)`);g.addColorStop(1,`hsla(${p.hue},100%,90%,.95)`);ctx.strokeStyle=g;ctx.lineWidth=p.r;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(p.x-dx,p.y-dy);ctx.lineTo(p.x,p.y);ctx.stroke();
    }
   }
  }finally{ctx.restore()}
 }};
})();
