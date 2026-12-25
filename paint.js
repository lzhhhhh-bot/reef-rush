'use strict';
const ocean=$('ocean'),ctx=ocean.getContext('2d');
const images=species.map((_,i)=>{const im=new Image();im.src='f'+i+'.webp';return im});
const tau=Math.PI*2;
let W,H,scale,base,shown=[],angle=0,hover=0;
function resize(){
 W=innerWidth;H=innerHeight;const d=Math.min(devicePixelRatio,1.7);
 ocean.width=W*d;ocean.height=H*d;ctx.setTransform(d,0,0,d,0,0);
 scale=Math.min(W/1140,H/670);
 if(W<670&&H>W)scale=Math.min(.85,W/760);
 const r=$('base').getBoundingClientRect();
 base={x:r.left+r.width*.5,y:r.top+r.width*.56}
}
addEventListener('resize',resize);resize();
function circle(x,y,r,color,stroke=0){
 ctx.beginPath();ctx.arc(x,y,r,0,tau);
 if(stroke){ctx.strokeStyle=color;ctx.lineWidth=stroke;ctx.stroke()}else{ctx.fillStyle=color;ctx.fill()}
}
function letter(s,x,y,c,size){
 ctx.font='900 '+size+'px "Microsoft YaHei",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
 ctx.strokeStyle='#04223cd9';ctx.lineWidth=3.5;ctx.strokeText(s,x,y);ctx.fillStyle=c;ctx.fillText(s,x,y)
}
function sparkle(x,y,r){
 ctx.beginPath();ctx.moveTo(x-r,y);ctx.lineTo(x-r*.18,y-r*.19);ctx.lineTo(x,y-r*1.3);ctx.lineTo(x+r*.2,y-r*.18);ctx.lineTo(x+r,y);ctx.lineTo(x+r*.18,y+r*.17);ctx.lineTo(x,y+r*1.3);ctx.lineTo(x-r*.2,y+r*.18);ctx.closePath();ctx.fillStyle='#fffcc2';ctx.fill()
}
function coin(x,y,r){
 circle(x,y,r,'#c67308');circle(x,y-1,r*.91,'#fff182');circle(x,y-1,r*.68,'#ffa510');ctx.fillStyle='#fff6a7';ctx.fillRect(x-r*.14,y-r*.58,r*.28,r)
}
function drawFish(o,now){
 const {f,x,y,w,h,dir}=o,s=species[f.k],rare=s.value>=200;
 const locked=game.players.some(p=>p.target===f.id);
 ctx.save();ctx.translate(x,y);
 const a=now*.002+f.id;
 if(rare){
  const r=w*(.64+Math.sin(a)*.04);
  const glow=ctx.createRadialGradient(0,0,0,0,0,r);
  const color=f.k===17?'#df73ff':f.k===26?'#78f4ff':'#ffb817';
  glow.addColorStop(0,color+'ed');glow.addColorStop(.48,color+'60');glow.addColorStop(1,color+'00');
  circle(0,0,r,glow);
  for(let i=0;i<15;i++){
   const u=(i*.37+now*.00053)%1;
   sparkle(-dir*w*(u*1.04-.41),Math.sin(i*21+a)*h*.54,(1-u)*w*.036)
  }
 }
 if(hover===f.id){ctx.shadowBlur=13;ctx.shadowColor='#fff'}
 ctx.save();ctx.scale(dir,1);ctx.rotate(Math.sin(a)*.062);
 ctx.drawImage(images[f.k],-w*.5,-h*.5,w*(1+.02*Math.cos(3*a)),h);ctx.restore();ctx.shadowBlur=0;
 if(locked||rare||hover===f.id){
  const size=Math.max(12,Math.round(15*scale)),py=-h*.45-10;
  coin(-size*1.6,py,size*.49);letter(s.value,size*.45,py,'#ffe973',size);
 }
 if(locked||f.hp<s.hp){
  const len=Math.max(38,Math.min(w*.85,86)),y=h*.47+5;
  ctx.fillStyle='#002440';ctx.fillRect(-len/2-2,y-2,len+4,9);
  ctx.fillStyle=f.hp<=4?'#ff8f47':'#70fbdb';ctx.fillRect(-len/2,y,len*f.hp/s.hp,5)
 }
 ctx.restore()
}
function rope(p,o,t){
 const mine=p.id===me,c=mine?'#ffda39':colors[p.seat];
 const ax=mine?base.x:p.seat%2?W-13:13,ay=mine?base.y:H*(.28+Math.floor(p.seat/2)*.114);
 ctx.save();ctx.beginPath();ctx.moveTo(ax,ay);ctx.quadraticCurveTo((ax+o.x)/2,(ay+o.y)/2+23+5*Math.sin(t*.005),o.x,o.y);
 ctx.lineCap='round';ctx.lineWidth=mine?7:3;ctx.strokeStyle='#00162abd';ctx.stroke();
 ctx.strokeStyle=c;ctx.lineWidth=mine?4.5:1.6;ctx.stroke();
 if(mine){
  ctx.strokeStyle='#ffffe4';ctx.lineWidth=2.3;ctx.setLineDash([5,8]);ctx.lineDashOffset=t*.04;ctx.stroke();ctx.setLineDash([]);
  angle=Math.atan2(o.x-ax,ay-o.y);
  const r=Math.min(47,Math.max(18,o.w*.285));
  circle(o.x,o.y,r,'#522a1f99',5);circle(o.x,o.y,r,c,2);
  for(let i=0;i<4;i++){const a=i*Math.PI/2+t*.002;circle(o.x+Math.cos(a)*r,o.y+Math.sin(a)*r,3,'#ffffec')}
  circle(o.x,o.y,5,'#fff');circle(o.x,o.y,3,'#ff9f14');
  const x=o.x+r*.85,y=o.y-r*.72;circle(x,y,12,'#095078');circle(x,y,12,c,2);letter('我',x,y,c,13)
 }else{
  circle(ax,ay,11,c);letter(p.seat+1,ax,ay,'#fff',13);circle(o.x,o.y,5,c,2)
 }
 ctx.restore()
}
let noticed=new Set(),noticeTimer;
function splash(e,t){
 const age=(t-e.t)/1160;
 if(age>1||age<0)return;
 const x=e.x*W,y=e.y*H,big=species[e.k].value>=200,mine=e.pid===me;
 if(!noticed.has(e.id)){
  noticed.add(e.id);
  if(mine||big)catchSound(e,big,mine);
  if(big||mine&&e.steal){
   $('notice').textContent=(mine?'你':find(e.pid)?.name||'渔友')+(e.steal?' 抢到 ':' 捕获 ')+species[e.k].name+' +'+e.value;
   clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('notice').textContent='',1700)
  }
 }
 ctx.save();ctx.globalAlpha=Math.min(1,(1-age)*3);
 for(let i=0;i<(big?26:9);i++){
  const r=(big?125:64)*Math.sin(age*2.2)*(.56+(i%5)*.1);
  const a=i*2.4;coin(x+r*Math.cos(a),y+r*Math.sin(a)+age*age*65-25*age,big?7:4)
 }
 letter((e.steal?'抢夺 ':'')+'+'+e.value,x,y-age*76,mine?'#ffeb61':'#cbfaff',big?31:21);
 ctx.restore()
}
function draw(now){
 ctx.clearRect(0,0,W,H);
 const t=clock();
 for(let i=0;i<47;i++){
  const x=(i*.618%1)*W+9*Math.sin(now*.0008+i),y=H-((i*131+now*(.012+.005*(i%5)))%(H+15));
  circle(x,y,i%4+1,'#cdffff50',1);circle(x-1,y-1,.94,'#f6ffff82')
 }
 shown=[];
 for(const f of game.fish){
  const im=images[f.k];if(t<f.t||!im.naturalWidth)continue;
  const pos=position(f,t),w=species[f.k].width*scale;
  const o={f,x:pos.x*W,y:pos.y*H+(game.phase==='play'?0:5*Math.sin(now*.0016+f.id)),w,h:w*im.naturalHeight/im.naturalWidth,dir:pos.dir};
  shown.push(o);drawFish(o,now)
 }
 for(const p of [...game.players].sort((a,b)=>(a.id===me)-(b.id===me))){
  const o=shown.find(o=>o.f.id===p.target);if(o)rope(p,o,now)
 }
 $('gun').style.transform='rotate('+angle+'rad)';
 for(const e of game.events)splash(e,t);
 requestAnimationFrame(draw)
}
function hit(e){
 let closest=1.03,best;
 for(const o of shown){
  const d=Math.hypot((e.clientX-o.x)/Math.max(24,o.w*.55),(e.clientY-o.y)/Math.max(23,o.h*.58));
  if(d<closest){closest=d;best=o.f}
 }
 return best
}
ocean.onpointermove=e=>{hover=hit(e)?.id||0;if(!selfPlayer()?.target)angle=Math.atan2(e.clientX-base.x,base.y-e.clientY)};
ocean.onpointerdown=e=>{
 const f=hit(e);if(!f)return;
 if(game.players.some(p=>p.id!==me&&p.target===f.id&&p.until[1]>game.ms))return toast('这条鱼有护钩保护');
 command('aim',f.id);sweep(300,980,.145,.057)
};
