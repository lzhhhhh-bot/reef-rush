'use strict';
const $=id=>document.getElementById(id);
const DURATION=300000, colors=['#ffbf68','#5cf6ef','#ff89bd','#98ff81','#c8a9ff','#ff8366','#8ccaff','#e5ff78','#fa9ef6','#64ffc5'];
const species='小丑鱼 柠檬蝶鱼 蓝倒吊 锦鲤 狮子鱼 绿海龟 大白鲨 黄金龙鱼 赤焰龙王 红鲷 蓝彩鲳 镰鱼 河豚 粉鱿鱼 旗鱼 龙虾 白鲸 星海魔鬼鱼 锦斑隆头鱼 皇家拟雀鲷 鲭鱼 石斑鱼 暹罗斗鱼 海豚 豹纹鲨 虎鲸 冰晶鱼王'.split(' ').map((name,i)=>{
 const value=[20,25,30,85,75,95,180,300,580,35,30,40,50,65,145,100,155,260,40,25,45,60,80,125,165,190,450][i];
 return {name,value,hp:Math.ceil(2+Math.pow(value/13,.89)),width:[87,77,96,128,111,122,201,211,250,98,82,83,84,90,175,123,162,179,96,80,105,100,110,152,174,193,222][i]};
});
const items=[['疾速','8 秒内自动收线速度翻倍',450,'bolt','#69f2ff'],['护钩','甩开对手，独占目标 4 秒',750,'shield','#9cf891'],['金网','下一尾渔获售价翻倍',800,'star','#ffe174']];
const rnd=a=>a[Math.floor(Math.random()*a.length)];
function uid(n=14){return Array.from(crypto.getRandomValues(new Uint8Array(n)),v=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[v%32]).join('')}
const me=uid();
let game,net=null,lastTick=performance.now(),cursorTime=lastTick;
function readWallet(){
 try{return JSON.parse(localStorage.getItem('reef.v1'))||{cash:0,inv:[0,0,0]}}catch{return {cash:0,inv:[0,0,0]}}
}
let wallet=readWallet();
function persist(){try{localStorage.setItem('reef.v1',JSON.stringify(wallet))}catch{}}
const find=id=>game.players.find(p=>p.id===id), selfPlayer=()=>find(me);
const clock=()=>game.ms+(game.phase==='play'?Math.max(0,performance.now()-cursorTime):0);
function player(id,name,seat,inv,ai=false){
 return {id,name,seat,inv:[...inv],ai,voice:id,online:true,mic:false,ack:0,ready:false,score:0,haul:0,steals:0,target:0,next:0,cool:0,until:[0,0,0],used:[0,0,0]};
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
 return {slot,id:++game.serial,k,hp:species[k].hp,x,t,last:''}
}
function start(phase){
 const roster=game.players.filter(p=>p.online).map(p=>({...player(p.id,p.name,p.seat,p.id===me?wallet.inv:p.inv,p.ai),mic:p.mic,ack:p.ack}));
 game={host:game.host,term:game.term,rev:game.rev,players:roster,phase,round:uid(),ms:0,serial:0,events:[]};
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
 const row=layout[f.slot][2],v=drift[row];
 let x=f.x+v*(t-f.t)/1000;
 return {x,y:.191+row*.145+.028*Math.sin(t*.0014+f.slot*1.7),dir:Math.sign(v)}
}
const target=p=>game.fish.find(f=>p.target===f.id);
function strike(p,f,power){
 if(!f||game.phase!=='play')return;
 f.hp-=power;
 if(f.hp>0){f.last=p.id;return}
 const steal=!!f.last&&f.last!==p.id;
 const value=species[f.k].value*(p.until[2]?2:1);
 p.score+=value;p.haul++;p.steals+=+steal;p.until[2]=0;
 game.events.push({id:f.id,pid:p.id,t:game.ms,k:f.k,value,steal,...position(f,game.ms)});
 if(game.events.length>12)game.events.shift();
 for(const a of game.players)if(a.target===f.id){a.target=0;a.until[1]=0}
 renew(f,true)
}
function renew(f,caught){
 const row=layout[f.slot][2],dir=position(f,game.ms).dir;
 const poolId=f.slot===5?3:[12,14].includes(f.slot)?2:[2,4,6,9,15].includes(f.slot)?1:0;
 let k=rnd(pool[poolId].filter(k=>k!==f.k));
 const x=position(f,game.ms).x;
 game.fish[f.slot]=spawn(f.slot,k,caught?x+drift[row]*1.4:dir>0?-.085:1.085,game.ms+(caught?1400:0));
 for(const p of game.players)if(p.target===f.id){p.target=0;p.until[1]=0}
}
function action(p,cmd,arg){
 if(!p||!p.online)return;
 const t=game.ms;
 if(cmd==='ready'&&game.phase==='end'){p.ready=true;return}
 if(game.phase!=='play'||t>=DURATION)return;
 if(cmd==='aim'){
  const f=game.fish.find(f=>f.id===arg);
  if(!f||f.t>t||f.id===p.target||game.players.some(a=>a.target===arg&&a.until[1]>t))return;
  p.target=arg;p.until[1]=0;p.next=Math.max(p.next,t+220)
 }else if(cmd==='pull'&&target(p)&&p.cool<=t){
  p.cool=t+3000;strike(p,target(p),4)
 }else if(cmd==='use'&&[0,1,2].includes(arg)&&p.inv[arg]>0&&!p.used[arg]&&p.target){
  p.inv[arg]--;p.used[arg]=1;p.until[arg]=arg===2?DURATION:t+(arg?4000:8000);
  if(arg===1)for(const a of game.players)if(a!==p&&a.target===p.target)a.target=0
 }
}
function tick(){
 const now=performance.now();
 if(game.host!==me||game.phase!=='play')return;
 game.ms=Math.min(DURATION,game.ms+now-lastTick);
 lastTick=cursorTime=now;
 const t=game.ms;
 if(t>=DURATION){game.phase='end';game.endTime=Date.now();return}
 for(const f of game.fish){
  const x=position(f,t).x;
  if(x<-.086||x>1.086)renew(f,false)
 }
 for(const p of game.players){
  if(!p.online)continue;
  if(p.ai&&t>(p.think||1800)){
   p.think=t+650+Math.random()*950;
   if(!p.target)action(p,'aim',rnd(game.fish.filter(f=>f.t<t&&Math.abs(position(f,t).x-.5)<.4))?.id);
   else if(Math.random()<.43)action(p,'pull')
  }
  if(p.target&&p.next<=t){p.next=t+(p.until[0]>t?175:350);strike(p,target(p),1)}
 }
}
function command(cmd,arg){
 if(!net&&game.phase==='idle'&&cmd==='aim'){game.phase='play';lastTick=cursorTime=performance.now()}
 if(net&&game.host!==me)net.command(cmd,arg);
 else {tick();action(selfPlayer(),cmd,arg);net?.snapshot()}
}
function accounting(){
 const p=selfPlayer();if(!p)return;
 if(wallet.round!==game.round){wallet.round=game.round;wallet.used=[0,0,0];persist()}
 p.used.forEach((u,i)=>{if(u&&!wallet.used[i]){wallet.used[i]=1;wallet.inv[i]=Math.max(0,wallet.inv[i]-1);persist()}});
 if(game.phase==='end'&&wallet.sold!==game.round){wallet.sold=game.round;wallet.cash+=p.score;persist()}
}
practice();
