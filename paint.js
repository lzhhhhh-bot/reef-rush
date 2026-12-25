'use strict';
const ocean=$('ocean'),ctx=ocean.getContext('2d');
const images=species.map((_,i)=>{const im=new Image();im.src='f'+i+'.webp';return im});
const tau=Math.PI*2;
let W,H,scale,topY,depth,shown=[],lastAim=0,lastGrab=0;
function resize(){
 W=innerWidth;H=innerHeight;const d=Math.min(devicePixelRatio,1.7);
 ocean.width=W*d;ocean.height=H*d;ctx.setTransform(d,0,0,d,0,0);
 scale=Math.min(W/1140,H/670);
 if(W<670&&H>W)scale=Math.min(.85,W/760);
 topY=Math.max(W<=660&&H>480?118:70,H*.12);depth=H-topY-Math.max(H<500?54:90,H*.125);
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
 const locked=f.owner&&find(f.owner);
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
 if(locked&&protectedAt(locked,game.ms))circle(0,0,w*.51,'#87ffc7',2);
 ctx.save();ctx.scale(dir,1);ctx.rotate(Math.sin(a)*.062);
 ctx.drawImage(images[f.k],-w*.5,-h*.5,w*(1+.02*Math.cos(3*a)),h);ctx.restore();ctx.shadowBlur=0;
 if(locked||rare||f.extra){
  const size=Math.max(12,Math.round(15*scale)),py=-h*.45-10;
  if(f.fake&&selfPlayer()?.until[11]>game.ms)letter('假鱼',0,py,'#ff8961',size);
  else if(f.loot)letter(items[f.loot][0],0,py,'#74ffef',size);
  else if(f.k===35||f.hunter||f.k>=27&&f.k<=33)letter(f.hunter?'食人鲨':s.name,0,py,f.k===29||f.hunter?'#ff9976':'#fff6b7',size);
  else {coin(-size*1.6,py,size*.49);letter(s.value,size*.45,py,'#ffe973',size)}
 }
 ctx.restore()
}
function boardY(y){return topY+y*depth}
function aimTime(){return game.phase==='idle'?performance.now()-cursorTime:clock()}
function visualHook(p,t){
 if(p.hook)return p.hook;
 const c=p.id===me&&net?.pending.find(a=>a.cmd==='cast'&&a.round===game.round);
 return c?{a:swing(p,c.arg),at:c.arg,d:0,speed:OUT}:null
}
// Brass jaws pivot around the shackle. White bevels and navy outlines keep
// the moving tips readable even in front of bright schools.
function claw(x,y,a,size,closed){
 ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.scale(size,size);
 const grad=ctx.createLinearGradient(-6,-12,5,12);
 grad.addColorStop(0,'#fffdc3');grad.addColorStop(.35,'#ffbf26');grad.addColorStop(.63,'#fff799');grad.addColorStop(1,'#f2810e');
 ctx.lineJoin='round';ctx.strokeStyle='#48200b';ctx.lineWidth=2;
 for(const side of [-1,1]){
  ctx.save();ctx.scale(side,1);ctx.translate(4,-12);
  ctx.rotate(closed ? .13 : -.42);
  ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(11,6);ctx.lineTo(15,17);ctx.lineTo(10,26);ctx.lineTo(4,29);
  ctx.lineTo(9,17);ctx.lineTo(6,10);ctx.lineTo(-2,6);ctx.closePath();
  ctx.fillStyle=grad;ctx.fill();ctx.stroke();
  circle(10,9,2.6,'#673309');circle(10,9,1.5,'#ffef80');
  ctx.restore()
 }
 ctx.fillStyle='#1269a0';ctx.fillRect(-6,-22,12,12);ctx.strokeRect(-6,-22,12,12);
 circle(0,-12,8,'#44210a');circle(0,-12,6.5,grad);circle(0,-12,4,'#044366');circle(0,-12,2.6,'#5fffee');
 ctx.restore()
}
function rope(p,t,now){
 const mine=p.id===me,h=visualHook(p,t),held=target(p);
 if(!mine&&!h)return;
 const c=mine?'#ffd137':colors[p.seat],ax=stations[p.seat]*W,ay=topY;
 const a=h?h.a:swing(p,t);
 const dx=Math.sin(a)*W/WIDTH,dy=Math.cos(a)*depth,len=Math.hypot(dx,dy);
 const dir=Math.atan2(-dx,dy);
 const size=Math.max(.62,Math.min(1.42,scale)),rest=Math.min(66*size,depth*.108);
 const d=h?Math.max(0,distance(h,t)):0;
 const line=h?Math.max(rest,d*len):rest;
 const x=ax+dx*line/len,y=ay+dy*line/len;
 ctx.save();
 if(mine&&!h){
  // A short guide only shows bearing, never the target or predicted hit.
  for(let i=0;i<4;i++){
   const offset=rest+(32+i*12)*size;
   ctx.globalAlpha=1-i*.17;
   const gx=ax+dx*offset/len,gy=ay+dy*offset/len;
   circle(gx,gy,4*size,'#0a3846a8');circle(gx,gy,2.8*size,'#fff9a8')
  }
  ctx.globalAlpha=1
 }
 ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(x,y);ctx.lineCap='round';
 ctx.lineWidth=mine?6:3;ctx.strokeStyle='#00162ac9';ctx.stroke();
 ctx.strokeStyle=c;ctx.lineWidth=mine?4.1:1.65;ctx.stroke();
 if(mine){
  ctx.strokeStyle='#fff6bb';ctx.lineWidth=2.1;ctx.setLineDash([5,7]);ctx.lineDashOffset=now*(h?.speed>0?-.12:.076);ctx.stroke();ctx.setLineDash([]);
  const k=held?Math.min(1.6,1+species[held.k].width/410):1;
  claw(x,y,dir,size*k,!!held);
  if(h&&line>rest*1.5){
   const sx=Math.max(16,Math.min(W-16,x+23*size)),sy=y-21*size;
   circle(sx,sy,11,'#064067');circle(sx,sy,11,c,1.8);letter('我',sx,sy,c,12)
  }
  if(h?.speed>0&&(p.until[6]>t||p.until[21]>t)){
   circle(x,y,(p.until[6]>t ? .118:.048)*depth,'#93ffec99',1.5)
  }
  const r=17*size;
  circle(ax,ay,r+3,'#052740');circle(ax,ay,r,'#fcaa12');circle(ax,ay,r*.81,'#fff69d');circle(ax,ay,r*.68,'#145181');
  for(let i=0;i<6;i++){
   const b=i*tau/6+(h?line*.05:dir);
   circle(ax+Math.cos(b)*r*.5,ay+Math.sin(b)*r*.5,r*.1,'#67eaff')
  }
  circle(ax,ay,r*.31,'#ffd444');circle(ax,ay,r*.16,'#653808')
 }else{
  circle(ax,ay,9,c);letter(p.seat+1,ax,ay,'#fff',11);
  circle(x,y,9,'#042240');circle(x,y,9,c,2);letter(p.seat+1,x,y,c,11)
 }
 ctx.restore()
}
let noticed=new Set(),noticeTimer;
function splash(e,t){
 const age=(t-e.t)/1160;
 if(age>1||age<0)return;
 const x=e.x*W,y=boardY(e.y)+26,big=species[e.k].value>=200,mine=e.pid===me;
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
 letter(e.k===30?'道具入袋':(e.steal?'抢夺 ':'')+'+'+e.value,x,y-age*76,mine?'#ffeb61':'#cbfaff',big?31:21);
 ctx.restore()
}
function draw(now){
 ctx.clearRect(0,0,W,H);
 const t=clock();lastAim=aimTime();
 for(let i=0;i<47;i++){
  const x=(i*.618%1)*W+9*Math.sin(now*.0008+i),y=H-((i*131+now*(.012+.005*(i%5)))%(H+15));
  circle(x,y,i%4+1,'#cdffff50',1);circle(x-1,y-1,.94,'#f6ffff82')
 }
 shown=[];
 for(const f of [...game.fish].sort((a,b)=>Number(!!a.owner)-Number(!!b.owner))){
  const im=images[f.k];if(f.dead||t<f.t||!im.naturalWidth)continue;
  const pos=position(f,t),w=species[f.k].width*scale*(f.pop?1+.55*Math.max(0,(t-f.puff)/(f.pop-f.puff)):1);
  const o={f,x:pos.x*W,y:boardY(pos.y),w,h:w*im.naturalHeight/im.naturalWidth,dir:pos.dir};
  shown.push(o);drawFish(o,now)
 }
 festivalDraw(t,now);
 for(const p of [...game.players].sort((a,b)=>(a.id===me)-(b.id===me))){
  if(p.online&&['idle','play'].includes(game.phase))rope(p,lastAim,now)
 }
 const grabbed=selfPlayer()?.target||0;
 if(grabbed&&grabbed!==lastGrab){sweep(215,85,.12,.12);sweep(970,490,.09,.053,.03)}
 lastGrab=grabbed;
 for(const e of game.events)splash(e,t);
 requestAnimationFrame(draw)
}
function cast(){
 const p=selfPlayer();
 if(!p||view||!['idle','play'].includes(game.phase)||visualHook(p,lastAim))return;
 command('cast',lastAim);sweep(280,920,.16,.057)
}
ocean.onpointerdown=e=>{if(e.isPrimary&&e.button===0){closeDeck();cast()}};
