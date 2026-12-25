'use strict';
// The first three indices stay compatible with the original local wallet.
const SHOP=12;
const items=[
 ['疾速','8 秒内带鱼回收速度翻倍',450,'bolt'],
 ['护钩','护住钩上的鱼 4 秒，免疫截鱼和攻击',750,'shield'],
 ['金网','下一尾渔获售价翻倍',800,'star'],
 ['剪刀','剪断对手的线，让鱼逃回海里',560,'cut','enemy'],
 ['电鳗','让对手的摆角失控 3 秒',380,'bolt','enemy'],
 ['墨鱼汁','遮挡对手部分视野 4 秒',320,'ink','enemy'],
 ['强力磁铁','10 秒内吸住钩尖附近的小鱼',480,'magnet'],
 ['交换钩','互换两人正在回收的渔获',850,'swap','enemy'],
 ['假黄金鱼','放一条伪装成黄金龙鱼的破鞋',350,'fish'],
 ['炸药包','炸掉钩上的垃圾，立即重新出钩',180,'blast'],
 ['反制装置','15 秒内反弹下一次对手攻击',500,'shield'],
 ['深潜灯','20 秒夜视，清除墨汁并识破假鱼',260,'light'],
 ['气泡盾','接下来 6 秒保护自己和鱼线',0,'shield'],
 ['涡轮卷轴','6 秒内收线加速 80%',0,'bolt'],
 ['潮汐哨','引来一群锦鲤',0,'fish'],
 ['定向锚','锁住当前摆角 2 秒，方便出钩',0,'anchor'],
 ['脱钩器','立刻舍弃本钩，重新瞄准',0,'cut'],
 ['海胆刺','对手 5 秒内回收减速 40%',0,'ink','enemy'],
 ['幸运贝','下一尾渔获额外奖励 150 金',0,'star'],
 ['净水珠','解除负面状态并获得 3 秒保护',0,'light'],
 ['逆转舵','让对手的摆动方向反转 6 秒',0,'swap','enemy'],
 ['大力钳','12 秒内增大抓取范围',0,'magnet'],
 ['寻宝图','召来一只宝箱，谁都能抓',0,'book'],
 ['闪电叉','下一钩高速出击，穿过垃圾',0,'bolt']
].map(([n,d,v,k,type],i)=>[n,d,v,k,['#65f2ff','#a9f589','#ffe571','#ffa989','#d8aaff'][i%5],type]);
const goods=(v=[])=>Array.from({length:SHOP},(_,i)=>Math.min(99,Math.max(0,v[i]|0)));
const tally=()=>items.map(()=>0);
const extras=[
 ['破鞋',1,70,'只值 1 金，回收很慢'],['铁砧',0,87,'又沉又不值钱'],['水雷',0,67,'引爆会震飞附近的钩子'],
 ['漂流瓶',0,70,'随机一件局内道具'],['神秘宝箱',0,94,'50～1000 金，也可能是垃圾'],
 ['美人鱼',100,143,'赠送祝福或诅咒'],['帝王蟹',200,111,'剪断靠近的鱼线'],['宝藏河豚',420,88,'回收时膨胀，拖久可能爆炸'],
 ['深海巨兽',0,220,'全桌合力，按命中分奖'],['海盗船',0,174,'随机投下金币、道具、水雷'],['青花古董',260,68,'地震后从海底升起'],['海盗金币',130,64,'海盗船的战利品']
];
const seaEvents=[
 ['黄金鱼潮','高速黄金鱼出没',15000],['深海巨兽','反复出钩合击，最后一击加奖',36000],
 ['海底地震','宝箱和青花古董上浮',20000],['鲨鱼来袭','保护你的渔获',20000],
 ['逆流风暴','出钩会被洋流推偏',18000],['黑暗深海','靠钩尖照明，寻找发光鱼',18000],
 ['海盗船','抢掉落，小心水雷',21000],['捕捞狂欢','全员出钩回收加倍',18000]
];
const banter=['谢谢老板送鱼！','这条我先看见的！','下次一定钩中','来剪我呀！','别卷了，都是鱼','住手，自己人！','我在清理海底','这也能空？','扔鸡蛋','扔拖鞋'];
const forbidden=f=>f&&(f.k===27||f.k===28||f.fake);
const protectedAt=(p,t)=>Math.max(p.until[1],p.until[12],p.safe||0)>t;
const eventAt=(t=game.ms)=>game.schedule?.find(e=>e.at<=t&&e.at+seaEvents[e.k][2]>t);
const tempo=t=>eventAt(t)?.k===7?2:1;
const phaseName=t=>['自由捕捞','鱼潮来袭','混乱海域','深海争夺','疯狂捕捞 · ×1.5','最终决战 · ×1.5'][t>=270000?5:Math.floor(t/60000)];
function plan(){
 const bag=[0,2,3,4,5,6,7];
 return [60000,123000,180000,240000].map(at=>({at,k:at===180000?1:bag.splice(Math.floor(Math.random()*bag.length),1)[0]}))
}
function effect(msg,p=null,q=null,kind='note',pos=null){
 game.fx.push({n:++game.fxId,t:game.ms,msg,a:p?.seat,b:q?.seat,kind,pos});
 if(game.fx.length>10)game.fx.shift();
 game.changed=true
}
function addSea(k,x,y,v=0,life=19000,props={}){
 const f={k,x,y,v,t:game.ms,id:++game.serial,owner:'',extra:true,expires:game.ms+life,...props};
 if(k===30&&!('loot' in props)&&Math.random()<.68)f.loot=randomLoot();
 game.fish.push(f);game.changed=true;return f
}
function nearSeat(p){return Math.max(.1,Math.min(.9,stations[p.seat]+(Math.random()-.5)*.44))}
const randomLoot=()=>SHOP+Math.floor(Math.random()*(items.length-SHOP));
function gift(p,why,i=randomLoot()){
 p.inv[i]++;effect(why+' · '+items[i][0],p)
}
function drop(p,release=true){
 const t=game.ms,f=target(p);
 if(f){
  if(release){
   const pos=position(f,t);
   if(!f.extra)renew(f,true);else f.dead=true;
   addSea(f.k,pos.x,Math.max(.16,pos.y),pos.x<.5 ? .068 : -.068,11000,{fake:f.fake,loot:f.loot,guard:t+350})
  }else renew(f,true)
 }
 readyHook(p,t);p.lost=t
}
function redirect(p,f,pos){
 const x=(pos.x-stations[p.seat])*WIDTH;
 p.hook={a:Math.atan2(x,pos.y)};
 f.owner=p.id;f.guard=game.ms+400;
 returnHook(p,game.ms,Math.hypot(x,pos.y),f)
}
function take(p,q,f,voluntary=true){
 const t=game.ms;
 if((f.k<27&&!f.fake)||f.k===34){
  f.stolen=voluntary;
  if(!voluntary)return;
  f.victim=q.id;
  q.escapes++;q.robbed+=species[f.k].value;
  if(t-q.lastLoss<18000)q.streak++;else q.streak=1;
  q.lastLoss=t;
  effect('截走 '+species[f.k].name,p,q,q.streak>=2?'combo':'steal');
  const b=game.bounty;
  if(b?.id===q.id&&t<b.end&&!b.taken){b.taken=true;p.score+=100;effect('悬赏到手 +100',p)}
 }
}
function itemProblem(p,i,q,t){
 if(!items[i]||!p.inv[i])return '还没有这件道具';
 if(i<SHOP&&p.used[i])return '本局已经用过';
 if(p.itemCd>t)return '道具冷却中';
 if(p.until[i]>t)return '效果还在持续';
 if(items[i][5]){
  if(!q?.online||q===p)return '请选择其他在线玩家';
  if(protectedAt(q,t))return '对方正在保护中';
  if((i===3||i===7)&&!target(q))return '对方还没钩到鱼';
 }
 if([0,1,2,7].includes(i)&&!target(p))return '自己先钩到鱼';
 if(i===9&&!forbidden(target(p)))return '只能炸掉垃圾';
 if(i===16&&!p.hook)return '请先出钩';
 if(i===15&&p.hook)return '摆钩时才能定向';
 return ''
}
function use(p,arg){
 let i=arg?.i??arg,q=find(arg?.id),t=game.ms;
 if(!Number.isInteger(i))return;
 const problem=itemProblem(p,i,q,t);
 if(problem){p.failed={t,reason:problem};return}
 p.inv[i]--;if(i<SHOP)p.used[i]=1;
 p.itemCd=t+900;
 let a=p,reflected=false;
 if(items[i][5]){
  p.attacks++;
  if(q.until[10]>t){
   q.until[10]=0;reflected=true;[a,q]=[q,p]
  }
  q.safe=t+5200;
 }
 switch(i){
  case 0:case 1:case 2:case 6:case 10:case 11:case 12:case 13:case 15:case 18:case 21:case 23:
   if(i===15)p.fixed=swing(p,t);
   if(i===11)p.until[5]=0;
   p.until[i]=t+({0:8000,1:4000,6:10000,10:15000,11:20000,12:6000,13:6000,15:2000,21:12000}[i]||DURATION);break;
  case 3:if(q.hook)drop(q);else q.until[4]=t+3000;break;
  case 4:case 5:case 17:case 20:
   q.until[i]=t+({4:3000,5:4000,17:5000,20:6000})[i];break;
  case 7:{
   const one=target(a),two=target(q),x=position(one,t),y=position(two,t);
   take(a,q,two);take(q,a,one,false);redirect(a,two,y);redirect(q,one,x);break
  }
  case 8:addSea(7,.04,.39,.049,18000,{fake:true,prank:p.id});break;
  case 9:effect('清除垃圾',p,null,'boom',position(target(p),t));drop(p,false);break;
  case 16:drop(p,false);break;
  case 14:for(let j=0;j<4;j++)addSea(3,.1+j*.17,.34+.1*j,.048,14500);break;
  case 19:for(const j of [4,5,17,20])p.until[j]=0;p.safe=Math.max(p.safe||0,t+3000);break;
  case 22:addSea(31,nearSeat(p),.46,.01,16000);break
 }
 effect((reflected?'反弹 · ':'')+items[i][0],a,items[i][5]?q:null,'item')
}
function blast(f,t,source){
 const spot=position(f,t);
 effect('轰！',source,null,'boom',spot);
 for(const p of game.players){
  if(!p.hook||p===source||protectedAt(p,t))continue;
  const o=point(p,p.hook,t);
  if(Math.hypot((o.x-spot.x)*WIDTH,o.y-spot.y)<.27)drop(p)
 }
 renew(f,true);readyHook(source,t)
}
function beastHit(p,f,t){
 const boss=game.boss;
 if(!boss||boss.dead||boss.escaped)return;
 boss.hits[p.id]=(boss.hits[p.id]||0)+1;boss.hp--;
 if(!boss.hp){
  f.dead=boss.dead=true;
  for(const a of game.players){
   const coins=Math.floor(boss.pool*(boss.hits[a.id]||0)/boss.max)+(p===a?250:0);
   a.score+=coins;a.dividend=coins
  }
  effect('终结巨兽！贡献分红 + 尾刀 250',p,null,'legend')
 }
}
function specials(p,f,t){
 if(f.k===29){blast(f,t,p);return true}
 if(f.k===35){beastHit(p,f,t);returnHook(p,t,distance(p.hook,t));return true}
 if(f.k===34&&!f.puff){f.puff=t;f.pop=t+1400+Math.random()*2350}
 return false
}
function price(p,f,t){
 if(f.fake){f.k=27;effect('黄金鱼变破鞋！',p,find(f.prank),'combo')}
 let amount=species[f.k].value;
 if(f.k===31){
  amount=Math.random()<.22?1:50+Math.floor(Math.random()*951);
  if(amount===1){f.k=27;effect('箱底一只破鞋',p)}
  else effect('开箱 '+amount+' 金',p)
 }
 if(f.k===30)gift(p,'漂流瓶',f.loot);
 if(f.k===32){
  if(Math.random()<.55||protectedAt(p,t)){p.until[13]=t+10000;effect('美人鱼祝福 · 加速',p)}
  else {p.until[20]=t+6000;effect('美人鱼诅咒 · 反向',p)}
 }
 if(forbidden(f))p.junk++;
 const fish=!forbidden(f)&&f.k!==30;
 const value=Math.round(amount*(t>=240000&&fish?1.5:1)*(fish&&p.until[2]?2:1))+(fish&&p.until[18]?150:0);
 if(fish){
  p.until[2]=p.until[18]=0;
  p.best=Math.max(p.best,value);
  if(f.stolen)p.stolenGold+=value
 }
 if([8,26].includes(f.k))effect(species[f.k].name+' +'+value,p,null,'legend',{k:f.k});
 return value
}
function startWave(e,t){
 e.done=true;
 if(e.k===1){
  const n=game.players.filter(a=>a.online).length,hp=2+n;
  game.boss={hp,max:hp,pool:550*n,hits:{}};
  addSea(35,.5,.37,0,36000,{boss:true})
 }
 if(e.k===3)for(let j=0;j<2;j++)addSea(6,j ? .92 : .08,.28+j*.24,j?-.064:.064,20000,{hunter:true});
 effect(seaEvents[e.k][0]+' · '+seaEvents[e.k][1])
}
function wavePulse(e,t){
 const age=t-e.at;
 if(e.k===0)addSea(7,0,.21+Math.random()*.6,.155,Math.min(7000,15000-age));
 if(e.k===2)addSea(rnd([31,37]),.12+Math.random()*.76,.98,0,9000,{rise:true});
 if(e.k===6)addSea(rnd([29,30,30,38,38]),.08+age/25000,.21,.004,7500,{sink:true});
 e.next=t+(e.k===0?1250:2100)
}
function danger(f,t){
 if(f.dead)return;
 if(f.k!==33&&!f.hunter||f.cool>t||f.owner)return;
 const x=position(f,t);
 for(const p of game.players){
  if(!p.target||protectedAt(p,t))continue;
  const o=position(target(p),t);
  if(Math.hypot((o.x-x.x)*WIDTH,o.y-x.y)<.115){
   drop(p,!f.hunter);effect(f.hunter?'被鲨鱼吞了！':'帝王蟹剪线！',p);
   f.cool=t+2200;break
  }
 }
}
function oceanTick(t){
 for(const e of game.schedule){
  if(!e.warned&&t>=e.at-5000){e.warned=true;effect('5 秒后 · '+seaEvents[e.k][0])}
  if(!e.done&&t>=e.at)startWave(e,t)
 }
 const e=eventAt(t);
 if(game.boss&&!game.boss.dead&&!game.boss.escaped&&!game.fish.some(f=>f.boss&&!f.dead)){
  game.boss.escaped=true;effect('巨兽逃走了！')
 }
 if(e&&(!e.next||t>=e.next))wavePulse(e,t);
 if(t>=game.nextDrop){
  const k=game.nextDrop===7000||game.players.length>4&&Math.random()<.28?30:rnd(t<120000?[30,30,31,27,34]:[27,28,29,30,30,31,31,32,33,34]);
  addSea(k,.11+Math.random()*.78,.25+Math.random()*.56,Math.random()*.04-.02,21500);
  game.nextDrop=t+(t<120000?9300:5500)*(game.players.length>4 ? .68:1)
 }
 if(t>=game.rare&&!(t>=270000&&!game.finale)){
  addSea(t>=270000?rnd([8,26]):rnd([7,17,26]),.13+Math.random()*.74,.4+Math.random()*.33,.02,13000);
  game.rare=t+12000
 }
 if(t>=270000&&!game.finale){
  game.finale=true;game.rare=t+8500;effect('最终决战 · 传说鱼降临');
  addSea(8,.22,.44,.035,30000);addSea(26,.82,.68,-.036,30000)
 }
 const b=game.bounty;
 if(b&&t>=b.end){
  const p=find(b.id);
  if(!b.taken&&p?.online){p.score+=200;effect('守住悬赏 +200',p)}
  game.bounty=null
 }
 if(t>=game.hunt){
  game.hunt+=60000;
  const rank=game.players.filter(p=>p.online).sort((a,b)=>b.score-a.score||a.seat-b.seat);
  if(rank.length>1){
   game.bounty={id:rank[0].id,end:t+30000,taken:false};
   gift(rank.at(-1),'末位救济');effect('通缉令 · 截鱼奖 100',rank[0])
  }
 }
}
function titles(p){
 const ps=game.players,top=key=>p[key]>0&&p[key]===Math.max(...ps.map(a=>a[key]));
 const tags=[];
 if(top('score'))tags.push('祖安海贼王');
 if(p.stolenGold>p.score*.7)tags.push('不劳而获');
 if(!p.steals&&p.haul)tags.push('纯爱战神');
 for(const [k,n] of [['junk','海底保洁员'],['miss','空军司令'],['robbed','慈善赌王'],['attacks','牢底坐穿'],['best','天选之子']])if(top(k))tags.push(n);
 if(p.escapes>=2&&top('escapes'))tags.push('水产养殖户');
 return tags.join(' · ')||'见习船员'
}
