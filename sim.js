'use strict';
const $=id=>document.getElementById(id);
const DURATION=300000, colors=['#ffbf68','#5cf6ef','#ff89bd','#98ff81','#c8a9ff','#ff8366','#8ccaff','#e5ff78','#fa9ef6','#64ffc5'];
const species='小丑鱼 柠檬蝶鱼 蓝倒吊 锦鲤 狮子鱼 绿海龟 大白鲨 黄金龙鱼 赤焰龙王 红鲷 蓝彩鲳 镰鱼 河豚 粉鱿鱼 旗鱼 龙虾 白鲸 星海魔鬼鱼 锦斑隆头鱼 皇家拟雀鲷 鲭鱼 石斑鱼 暹罗斗鱼 海豚 豹纹鲨 虎鲸 冰晶鱼王'.split(' ').map((name,i)=>{
 const value=[20,25,30,85,75,95,180,300,580,35,30,40,50,65,145,100,155,260,40,25,45,60,80,125,165,190,450][i];
 return {name,value,width:[87,77,96,128,111,122,201,211,250,98,82,83,84,90,175,123,162,179,96,80,105,100,110,152,174,193,222][i]};
});
for(const [name,value,width,desc] of extras)species.push({name,value,width,desc});
const rnd=a=>a[Math.floor(Math.random()*a.length)];
function uid(n=14){return Array.from(crypto.getRandomValues(new Uint8Array(n)),v=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[v%32]).join('')}
const me=uid();
let game,net=null,lastTick=performance.now(),cursorTime=lastTick;
function readWallet(){
 try{return JSON.parse(localStorage.getItem('reef.v1'))||{cash:0,inv:[0,0,0]}}catch{return {cash:0,inv:[0,0,0]}}
}
let wallet=readWallet();wallet.inv=goods(wallet.inv);
function persist(){try{localStorage.setItem('reef.v1',JSON.stringify(wallet))}catch{}}
const find=id=>game.players.find(p=>p.id===id), selfPlayer=()=>find(me);
const clock=()=>game.ms+(game.phase==='play'?Math.max(0,performance.now()-cursorTime):0);
function player(id,name,seat,inv,ai=false){
 return {id,name,seat,inv:[...goods(inv),...Array(items.length-SHOP).fill(0)],ai,voice:id,online:true,mic:false,ack:0,ready:false,score:0,haul:0,steals:0,target:0,hook:null,rest:0,until:tally(),used:goods(),best:0,junk:0,escapes:0,attacks:0,robbed:0,miss:0,stolenGold:0};
}
const pool=[[0,1,2,9,10,11,12,13,18,19,20,21],[3,4,5,14,15,16,22,23,24],[6,17,25],[7,8,26]];
const layout=[
 [2,.24,0],[1,.38,0],[14,.7,0],[0,.9,0],
 [5,.229,1],[7,.51,1],[4,.79,1],
 [0,.22,2],[10,.38,2],[3,.66,2],[13,.9,2],
 [12,.075,3],[6,.32,3],[2,.56,3],[17,.807,3],
 [22,.17,4],[9,.408,4],[1,.68,4],[11,.93,4]
];
function spawn(slot,k,x,t=0){
 return {slot,id:++game.serial,k,x,t,owner:''}
}
function start(phase){
 const roster=game.players.filter(p=>p.online).map(p=>({...player(p.id,p.name,p.seat,p.id===me?wallet.inv:p.inv,p.ai),mic:p.mic,ack:p.ack}));
 game={host:game.host,term:game.term,rev:game.rev,players:roster,phase,round:uid(),ms:0,serial:0,events:[],fx:[],fxId:0,schedule:plan(),hunt:60000,nextDrop:7000,rare:182000};
 game.fish=layout.map(([k,x],i)=>spawn(i,k,x));
 cursorTime=lastTick=performance.now();
}
function practice(){
 game={host:me,term:0,rev:0,players:[player(me,'我',0,wallet.inv),player('a','海盐 · 电脑',1,[0,0,0],true),player('b','水手 · 电脑',2,[0,0,0],true)]};
 start('idle')
}
// Parallel lanes share one drift per lane so schools keep their spacing.
const drift=[.048,-.028,.04,-.033,.051];
function position(f,t){
 const p=f.owner&&find(f.owner);
 if(p?.hook&&p.target===f.id)return point(p,p.hook,t);
 if(f.extra){
  const dt=(t-f.t)/1000;
  return {x:f.boss ? .5+.24*Math.sin(dt*.56):f.x+dt*f.v,y:f.y+.024*Math.sin(2*dt+f.id)+(f.rise?-.076*dt:f.sink ? .085*dt:0),dir:f.v<0?-1:1}
 }
 const row=layout[f.slot][2],v=drift[row];
 let x=f.x+v*(t-f.t)/1000;
 return {x,y:.225+row*.165+.026*Math.sin(t*.0014+f.slot*1.7),dir:Math.sign(v)}
}
// World coordinates are shared across portrait and landscape clients.
// Only the release time crosses the network. The host computes the shot.
const WIDTH=1.55, LIMIT=1.23, CYCLE=4100, OUT=.00115, EMPTY=.00152;
const stations=[.5,.35,.65,.43,.57,.27,.73,.39,.61,.535];
const origin=p=>stations[p.seat]*WIDTH;
const target=p=>p.target?game.fish.find(f=>p.target===f.id):null;
function swing(p,t){
 if(p.until[15]>t)return p.fixed;
 if(p.until[4]>t)return LIMIT*Math.sin(t*.009);
 const phase=((t-p.rest)/CYCLE+(p.phase??p.seat*.237))%1;
 return (p.until[20]>t?-1:1)*LIMIT*Math.asin(.944*Math.sin(phase*Math.PI*2))/Math.asin(.944)
}
function distance(h,t){return Math.max(0,h.d+h.speed*Math.max(0,t-h.at))}
function point(p,h,t){
 const d=distance(h,t);
 return {x:(origin(p)+Math.sin(h.a)*d)/WIDTH,y:Math.cos(h.a)*d,dir:Math.sign(Math.sin(h.a))||1}
}
function pullSpeed(p,t){return tempo(t)*(p.until[0]>t?2:p.until[13]>t?1.8:1)*(p.until[17]>t ? .6 : 1)}
function returnHook(p,t,d,f=null){
 const a=p.hook.a;
 p.target=f?.id||0;
 // A stolen fish travels toward its new winch along the intercept line.
 const rate=!f?EMPTY:forbidden(f) ? .000163:.00077/(1+species[f.k].value/136);
 p.hook={a,d,at:t,speed:-rate*pullSpeed(p,t),rate};
 if(!f)p.until[1]=0;
 game.changed=true
}
function readyHook(p,t){
 p.hook=null;p.target=0;p.until[1]=0;p.rest=t;game.changed=true
}
function land(p,f,t){
 const steal=f.stolen===true,value=price(p,f,t);
 p.score+=value;p.haul++;p.steals+=+steal;
 game.events.push({id:f.id,pid:p.id,t,k:f.k,value,steal,x:stations[p.seat],y:.09});
 if(game.events.length>12)game.events.shift();
 renew(f,true)
}
function renew(f,caught){
 if(f.extra){f.dead=true;return}
 const row=layout[f.slot][2],dir=Math.sign(drift[row]);
 const poolId=f.slot===5?3:[12,14].includes(f.slot)?2:[2,4,6,9,15].includes(f.slot)?1:0;
 const k=rnd(pool[poolId].filter(k=>k!==f.k));
 const delay=caught?1250:0;
 const x=f.x+drift[row]*(game.ms+delay-f.t)/1000;
 game.fish[f.slot]=spawn(f.slot,k,x<-.085||x>1.085?(dir>0?-.085:1.085):x,game.ms+delay)
}
function action(p,cmd,arg){
 if(!p||!p.online)return;
 const t=game.ms;
 if(cmd==='ready'&&game.phase==='end'){p.ready=true;return}
 if(game.phase!=='play'||t>=DURATION)return;
 if(cmd==='cast'&&!p.hook&&Number.isFinite(arg)){
  const release=Math.min(t,Math.max(t-650,p.rest,arg));
  let a=swing(p,release);
  if(eventAt(release)?.k===4)a+=Math.sin(release*.003)*.23;
  p.phase=((release-p.rest)/CYCLE+(p.phase??p.seat*.237))%1;
  p.hook={a,d:0,at:t,speed:OUT*tempo(t)*(p.until[23]?1.85:1),pierce:!!p.until[23]};p.until[23]=p.until[15]=0;
  game.changed=true
 }else if(cmd==='use')use(p,arg);
 else if(cmd==='chat'&&!(p.chat>t)&&Number.isInteger(arg?.i)&&banter[arg.i]){
  const q=find(arg.id);if(arg.i>=8&&(!q?.online||q===p))return;
  p.chat=t+3200;effect(banter[arg.i],p,q,arg.i===8?'egg':arg.i===9?'shoe':'say')
 }
}
// Earliest contact with the moving body, including hits between simulation steps.
function intercept(p,from,t){
 const h=p.hook,u=point(p,h,from),v=point(p,h,t);
 let best=Infinity,hit=null;
 for(const f of game.fish){
  if(f.t>t||f.dead||h.pierce&&forbidden(f)||f.guard>t)continue;
  const owner=f.owner&&find(f.owner);
  if(owner&&(!owner.hook||protectedAt(owner,t)||distance(owner.hook,t)<.145))continue;
  const q=position(f,from),r=position(f,t);
  if(r.x<0||r.x>1)continue;
  const bonus=(p.until[21]>t ? .036:0)+(p.until[6]>t&&species[f.k].width<115&&f.k<27 ? .118:0);
  const rx=.017+species[f.k].width*.00055+bonus,ry=.019+species[f.k].width*(f.extra ? .00049:.00029)+bonus;
  const x=(u.x-q.x)*WIDTH/rx,y=(u.y-q.y)/ry;
  const dx=(v.x-r.x)*WIDTH/rx-x,dy=(v.y-r.y)/ry-y;
  const b=x*dx+y*dy,c=x*x+y*y-1,a=dx*dx+dy*dy;
  const disc=b*b-a*c;
  if(c>0&&(disc<0||a===0||b>=0))continue;
  const fraction=c<=0?0:c/(-b+Math.sqrt(disc));
  if(fraction<=1&&fraction<best){best=fraction;hit=f}
 }
 if(!hit)return false;
 const moment=from+best*(t-from),old=hit.owner&&find(hit.owner);
 if(specials(p,hit,moment))return true;
 if(old){
  take(p,old,hit);
  returnHook(old,moment,distance(old.hook,moment));
  hit.guard=moment+430;
  old.lost=moment
 }
 hit.owner=p.id;
 returnHook(p,moment,distance(h,moment),hit);
 return true
}
function step(from,t){
 game.ms=t;
 oceanTick(t);
 for(const f of game.fish){
  if(f.dead)continue;
  danger(f,t);
  if(!f.owner&&f.extra&&t>=f.expires){f.dead=true;continue}
  if(f.owner&&f.pop&&t>f.pop&&find(f.owner)?.target===f.id){blast(f,t,find(f.owner));continue}
  if(f.owner){
   if(find(f.owner)?.target!==f.id)renew(f,true);
   continue
  }
  if(t>=f.t){const x=position(f,t).x;if(x<-.086||x>1.086)renew(f,false)}
 }
 for(const p of game.players){
  if(!p.online){if(p.hook)readyHook(p,t);continue}
  if(p.ai&&t>(p.playItem||8000)){
   p.playItem=t+2000;const q=rnd(game.players.filter(a=>a!==p&&a.online));
   const i=p.inv.findIndex((n,j)=>n&&!itemProblem(p,j,q,t));if(i>=0)use(p,{i,id:q?.id})
  }
  if(!p.hook){
   if(p.ai&&t>=(p.think||1200+p.seat*720)){
    action(p,'cast',t);p.think=t+2600+Math.random()*2200
   }
   continue
  }
  const h=p.hook,d=distance(h,t);
  if(h.speed>0){
   const wall=Math.min(.99/Math.cos(h.a),(h.a>0?WIDTH-origin(p):origin(p))/Math.max(.00001,Math.abs(Math.sin(h.a))));
   const stop=Math.min(t,h.at+wall/h.speed);
   if(!intercept(p,Math.max(h.at,from),stop)&&d>=wall){p.miss++;returnHook(p,stop,wall)}
  }else if(d<=0){
   const f=target(p);if(f)land(p,f,t);
   readyHook(p,t)
  }else if(-h.speed!==h.rate*pullSpeed(p,t)){
   h.d=d;h.at=t;h.speed=-h.rate*pullSpeed(p,t)
  }
 }
 if(game.fish.some(f=>f.dead))game.fish=game.fish.filter(f=>!f.dead)
}
function tick(){
 const now=performance.now();
 if(game.host!==me||game.phase!=='play')return;
 const end=Math.min(DURATION,game.ms+now-lastTick);
 lastTick=cursorTime=now;
 while(game.ms<end)step(game.ms,Math.min(end,game.ms+20));
 if(game.ms>=DURATION){game.phase='end';game.endTime=Date.now();game.changed=true}
}
function command(cmd,arg){
 if(!net&&game.phase==='idle'&&cmd==='cast'){
  selfPlayer().rest=-arg;arg=0;game.phase='play';lastTick=cursorTime=performance.now()
 }
 if(net&&game.host!==me)net.command(cmd,arg);
 else {tick();action(selfPlayer(),cmd,arg);net?.snapshot()}
}
function accounting(){
 const p=selfPlayer();if(!p)return;
 if(wallet.round!==game.round){wallet.round=game.round;wallet.used=goods();persist()}
 p.used.forEach((u,i)=>{if(u&&!wallet.used[i]){wallet.used[i]=1;wallet.inv[i]=Math.max(0,wallet.inv[i]-1);persist()}});
 if(game.phase==='end'&&wallet.sold!==game.round){wallet.sold=game.round;wallet.cash+=p.score;persist()}
}
practice();
