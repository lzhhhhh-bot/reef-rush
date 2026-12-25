'use strict';
Object.assign(icons,{
 cut:'M9 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0M9 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0M8 8l13 12M8 16L21 4',
 ink:'M12 2Q3 13 5 17a8 8 0 0 0 14 0Q21 13 12 2M8 15l2 3',
 magnet:'M3 3v10a9 9 0 1 0 18 0V3h-6v10a3 3 0 0 1-6 0V3zM3 8h6m6 0h6',
 swap:'M3 7h18l-5-5M21 17H3l5 5',
 fish:'M3 12Q11 1 18 11l4-4v10l-4-4Q11 23 3 12M8 11v1',
 blast:'M4 14a7 7 0 1 0 14 0 7 7 0 1 0-14 0M15 8l3-4m0-2v2l4 1',
 light:'M9 20h6m-6-4q-10-12 3-14 13 2 3 14z',
 anchor:'M15 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M12 8v13M6 11h12M3 15q9 13 18 0',
 bag:'M4 7h16l2 14H2zM8 10V6a4 4 0 1 1 8 0v4',
 bottle:'M9 3h6m-5 0v6l-5 6q-2 6 2 6h10q4 0 2-6l-5-6V3M6 15h12',
 chat:'M3 4h18v13H10l-6 4V4M8 9h8M8 13h5'
});
function portrait(p){
 const face=[0,1,2,3,4,5,6,9,12,13][p.seat];
 return '<span class="portrait" style="--seat:'+colors[p.seat]+'"><img src="f'+face+'.webp" alt=""></span>'
}
function champion(p){
 return '<div class="winner">'+Array.from({length:19},(_,i)=>'<i class="coin" style="left:'+i*5.4+'%;animation-delay:'+((i*37)%21)/14+'s"></i>').join('')+portrait(p)+'<b>'+clean(p.name)+' · '+Number(p.score)+' 金</b><small>'+titles(p)+'</small></div>'
}
let deck=-1,pick=null,warned=0;
$('powers').innerHTML=['商店','打捞','互动'].map((label,i)=>'<button class="skill" id="deck'+i+'" style="--t:'+['#ffdc62','#74ffef','#ff9dbc'][i]+'"><i>'+icon(['bag','bottle','chat'][i])+'</i>'+label+'<small></small></button>').join('');
function closeDeck(){deck=-1;pick=null;$('tray').hidden=true}
function openDeck(i,action=null){
 deck=i;pick=action;$('tray').hidden=false;
 $('trayHead').textContent=pick?'选择对手 · '+(i===2?banter[pick.i]:items[pick.i][0]):['商店购买 · 每种每局限用一次','局内打捞 · 仅本局有效','快捷嘲讽 · 投掷'][i];
 $('hint').textContent=pick?'点对方名字立即使用':i===0?'结算卖鱼后购买，未用的留到下局':i===1?'捞漂流瓶、接海盗掉落或获得末位救济':'投掷只做表情，不影响捕鱼';
 drawDeck();$('trayBody').scrollTop=0
}
function drawDeck(){
 if(deck<0)return;
 const p=selfPlayer();if(!p)return closeDeck();
 let html='';
 if(pick){
  for(const other of game.players)if(other.id!==me&&other.online){
   const f=target(other);
   html+='<button data-seat="'+other.seat+'">'+portrait(other)+'<b>'+clean(other.name)+'</b><small>'+(protectedAt(other,game.ms)?'保护中 · ':'')+(f?species[f.k].name:'空钩')+'</small></button>'
  }
  if(!html)html='<small>暂时没有在线对手</small>'
 }else if(deck===2){
  html=banter.map((s,i)=>'<button class="talk" data-say="'+i+'">'+s+'</button>').join('')
 }else{
  const ids=Array.from({length:SHOP},(_,i)=>i+deck*SHOP);
  ids.sort((a,b)=>(p.inv[b]>0&& !p.used[b])-(p.inv[a]>0&& !p.used[a]));
  for(const i of ids){
   const [n,d,,k,c]=items[i],count=p.inv[i];
   html+='<button data-use="'+i+'" class="'+(!count||p.used[i]?'empty':'')+'"><i style="color:'+c+'">'+icon(k)+'</i><b>'+n+' '+(p.used[i]?'已用':'×'+count)+'</b><small>'+d+'</small></button>'
  }
 }
 setHtml('trayBody',html)
}
$('trayBody').onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 const p=selfPlayer(),t=game.ms;
 const warn=s=>$('hint').textContent=s;
 if(game.phase!=='play')return warn('先出钩开始捕鱼');
 const i=pick?.i??Number(b.dataset.say??b.dataset.use);
 const q=game.players.find(a=>a.seat===Number(b.dataset.seat));
 if(deck===2){
  if(p.chat>t)return warn('稍等 '+Math.ceil((p.chat-t)/1000)+' 秒再发');
  if(i>=8&&!pick)return openDeck(deck,{i});
  command('chat',{i,id:q?.id})
 }else{
  if(!p.inv[i])return warn(deck?'本局还没捞到，试试漂流瓶':'可在结算商店中购买');
  if(items[i][5]&&!pick)return openDeck(deck,{i});
  const error=itemProblem(p,i,q,t);if(error)return warn(error);
  command('use',{i,id:q?.id})
 }
 closeDeck()
};
$('fold').onclick=()=>pick?openDeck(deck):closeDeck();
for(let i=0;i<3;i++)$('deck'+i).onclick=()=>deck===i?closeDeck():openDeck(i);
function festivalHud(p,t){
 if(p.failed&&p.failed.t!==warned&&t-p.failed.t<1800){warned=p.failed.t;toast(p.failed.reason+'，道具已保留')}
 drawDeck();
 for(let i=0;i<3;i++){
  const b=$('deck'+i);
  b.classList.toggle('active',deck===i);
  b.querySelector('small').textContent=i===2?p.chat>t?Math.ceil((p.chat-t)/1000):'':p.inv.slice(i*SHOP,(i+1)*SHOP).reduce((n,v,j)=>n+(i||!p.used[j]?v:0),0)
 }
 const active=game.phase==='play',e=eventAt(t),boss=game.boss,b=game.bounty,lead=b&&find(b.id);
 const warn=game.schedule?.find(a=>t>=a.at-5000&&t<a.at);
 $('mode').textContent=active?phaseName(t):net?'好友渔场':'单人练习';
 const line=warn?seaEvents[warn.k][0]+' · '+Math.ceil((warn.at-t)/1000)+' 秒后':e?seaEvents[e.k][0]+' '+(e.k===1?(boss?.dead?'已击退':'剩 '+(boss?.hp||0)+' 击'):'')+' · '+Math.ceil((e.at+seaEvents[e.k][2]-t)/1000)+'s':'';
 $('wave').textContent=active?line:'';
 $('wanted').textContent=active&&lead&&!b.taken?'通缉 '+clean(lead.name)+' · '+Math.max(0,Math.ceil((b.end-t)/1000))+'s':'';
 $('statusFx').textContent=active?[p.safe>t?'保护 '+Math.ceil((p.safe-t)/1000)+'s':'',...p.until.map((v,i)=>v>t?items[i][0]+(v>=DURATION?'':Math.ceil((v-t)/1000)+'s'):'')].filter(Boolean).slice(-3).join(' · '):'';
 const rate=active&&t>=270000?1.2:1;
 if(tide.playbackRate!==rate)tide.playbackRate=rate;
 const recent=game.fx?.filter(a=>t-a.t<2400&&a.kind!=='legend')||[];
 const msg=recent.filter(a=>a.a===p.seat||a.b===p.seat).at(-1)||recent.at(-1);
 if(!msg||!active){$('feed').hidden=true;return}
 const a=game.players.find(p=>p.seat===msg.a),q=game.players.find(p=>p.seat===msg.b);
 $('feed').hidden=false;
 const label=String(msg.msg).replace(/[<>&]/g,'');
 setHtml('feed',(a?portrait(a)+clean(a.name)+' ':'')+'<b>'+label+'</b>'+(q?' '+clean(q.name)+portrait(q):''))
}
let fxRound,heardFx=0;
function festivalDraw(t,now){
 if(game.phase!=='play')return;
 const mep=selfPlayer(),e=eventAt(t);
 if(!mep)return;
 if(fxRound!==game.round){fxRound=game.round;heardFx=0}
 if(e?.k===2){
  for(let j=0;j<30;j++){
   const x=W*((j*.618)%1),y=H-((t*.13+j*135)%depth);
   circle(x,y,2+j%5,'#ffda8659')
  }
 }
 if(e?.k===6){
  const x=(.08+(t-e.at)/25000)*W,w=138*scale;
  if(images[36].naturalWidth)ctx.drawImage(images[36],x-w/2,boardY(.19)-w*.7,w,w*.82)
 }
 if(e?.k===4)for(let j=0;j<17;j++){
  const x=W*(.5+.62*Math.sin(t*.003+j*.81)),y=boardY((j%7)*.12+.17);
  ctx.fillStyle='#bffeff88';ctx.fillRect(x,y,41*scale,2)
 }
 if(e?.k===5&&mep.until[11]<=t){
  const h=mep.hook,spot=h?point(mep,h,t):{x:stations[mep.seat],y:.16};
  const g=ctx.createRadialGradient(spot.x*W,boardY(spot.y),0,spot.x*W,boardY(spot.y),Math.min(W,H)*.41);
  g.addColorStop(0,'#00102a00');g.addColorStop(1,'#00071de8');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  for(const o of shown)if(species[o.f.k].value>=200)drawFish(o,now)
 }
 if(mep.until[5]>t&&mep.until[11]<=t)for(let j=1;j<=13;j++)circle(W*(.5+.27*Math.sin(j*2.51)),H*(.5+.21*Math.cos(j*2)),Math.min(W,H)*(.09+.055*Math.sin(j)),'#120d2de6');
 if(game.bounty&&!game.bounty.taken){
  const p=find(game.bounty.id);if(p)letter('赏',stations[p.seat]*W,topY+32,'#ffd05b',15)
 }
 for(const m of game.fx){
  const age=t-m.t;if(age<0||age>2300)continue;
  if(m.n>heardFx){
   heardFx=m.n;
   if(m.kind==='combo'){sweep(550,90,.47,.15);sweep(310,64,.55,.11,.24);tone([370,294,220,110])}
   if(m.kind==='steal')tone([440,880,1175]);
   if(m.kind==='boom')sweep(190,31,.54,.22);
   if(m.kind==='item')tone([550,824])
  }
  if(m.kind==='boom'&&age<520){
   const x=m.pos.x*W,y=boardY(m.pos.y);
   circle(x,y,age*.35*scale,'#ffaf4b',4);circle(x,y,age*.18*scale,'#fff68670')
  }
  if(['egg','shoe'].includes(m.kind)&&age<1250){
   const u=Math.min(1,age/730),x=W*(stations[m.a]*(1-u)+stations[m.b]*u),y=topY+50+107*Math.sin(u*Math.PI);
   ctx.save();ctx.translate(x,y);ctx.rotate(u*tau*2);
   if(m.kind==='egg'){circle(0,0,u===1?23:13,'white');circle(0,1,8,'#ffbc18')}
   else{ctx.fillStyle='#ff876b';ctx.beginPath();ctx.roundRect(-12,-24,24,48,11);ctx.fill();ctx.strokeStyle='#6a261a';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-10,5);ctx.lineTo(0,-12);ctx.lineTo(10,5);ctx.stroke()}
   ctx.restore()
  }
  if(m.kind==='legend'&&age<1650){
   const im=images[m.pos?.k??35],w=Math.min(300,W*.60),x=W/2,y=H*.46;
   ctx.save();ctx.globalAlpha=Math.min(1,age/150,(1650-age)/380);
   ctx.fillStyle='#021a4396';ctx.fillRect(0,y-w*.36,W,w*.74);
   const h=w*im.naturalHeight/im.naturalWidth;
   if(im.naturalWidth)ctx.drawImage(im,x-w/2,y-h*.53,w,h);
   letter(clean(game.players.find(p=>p.seat===m.a)?.name)+' · '+m.msg,x,y+w*.32,'#ffe559',W<600?15:22);ctx.restore()
  }
 }
}
hud();requestAnimationFrame(draw);
setInterval(()=>{tick();net?.pulse()},50);
setInterval(hud,100);
$('sea').inert=false;
if(location.hash.startsWith('#join='))login(location.hash.slice(6));
