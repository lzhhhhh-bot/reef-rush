'use strict';
const icons={
 music:'M9 18V5l12-3v14M9 9l12-3M9 18a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0M21 16a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0',
 group:'M15 21v-2a6 6 0 0 0-12 0v2 M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M16 4q6 3 0 6 M17 14q5 1 5 6',
 time:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 6v6l4 2',
 cup:'M6 3h12v6a6 6 0 0 1-12 0z M6 5H2q0 7 5 7M18 5h4q0 7-5 7M12 15v5m-5 1h10',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 4 3q-1 .5-1 2 M12 17v.1',
 book:'M12 6Q7 3 2 5v15q5-2 10 0 5-2 10 0V5q-5-2-10 1v14',
 hook:'M18 7v8a7 7 0 0 1-14 0v-5l4 4M20.5 4.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
 net:'M15 16l6 6M19 9.5a8.5 7.5 -35 1 1-16 0 8.5 7.5 -35 1 1 16 0M5 6l9 9M9 3l9 9M4 12l9-9M7 16L18 5',
 bolt:'M14 2L4 14h7l-1 8 10-13h-7z',
 star:'M12 2l3.1 6.5L22 10l-5 5 1.2 7-6.2-3.5L5.8 22 7 15l-5-5 7-1.5z',
 shield:'M12 2l9 4q0 12-9 16Q3 18 3 6zM8 12l3 3 5-6',
 mic:'M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5 10a7 7 0 0 0 14 0M12 17v5m-4 0h8',
 sound:'M2 9h4l6-5v16l-6-5H2zM16 8q4 4 0 8M19 5q7 7 0 14'
};
const icon=(name,mute=false)=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[name]+'"/>'+(mute?'<path d="M2 2L22 22" stroke="#ff835c" stroke-width="3"/>':'')+'</svg>';
for(const i of document.querySelectorAll('[data-icon]'))i.innerHTML=icon(i.dataset.icon);
let sound=true,audio,mix,bed,music=wallet.music!==false,ducked=false;
const tide=new Audio('tide.mp3'),catchFx=new Audio('catch.mp3');
tide.loop=true;tide.preload='auto';catchFx.preload='auto';
let unlocked=false;
function musicUI(){
 $('music').innerHTML=icon('music',!music);
 $('music').title=music?'关闭背景音乐':'开启背景音乐';
 $('music').setAttribute('aria-label',$('music').title);
 $('music').setAttribute('aria-pressed',String(music));
}
function volume(){
 const level=ducked?.083:.30;
 if(mix)mix.gain.setTargetAtTime(level,audio.currentTime,.12);
 else tide.volume=level;
 if(unlocked&&sound&&music&&!document.hidden){if(tide.paused)tide.play().catch(()=>{})}
 else tide.pause()
}
function unlock(){
 if(!audio&&window.AudioContext){
  audio=new AudioContext();
  if(location.protocol!=='file:'){
   mix=audio.createGain();bed=audio.createMediaElementSource(tide);bed.connect(mix).connect(audio.destination);
   fetch('catch.mp3').then(r=>r.arrayBuffer()).then(b=>audio.decodeAudioData(b)).then(b=>catchFx.decoded=b).catch(()=>{})
  }
 }
 if(audio?.state==='suspended')audio.resume().catch(()=>{});
 unlocked=true;volume()
}
document.addEventListener('pointerdown',unlock,true);
document.addEventListener('keydown',unlock,true);
document.addEventListener('visibilitychange',volume);
$('music').onclick=()=>{music=!music;wallet.music=music;persist();musicUI();volume()};
musicUI();
function sweep(hz,end,dur,level,delay=0){
 if(!audio||!sound)return;
 const t=audio.currentTime+delay,o=audio.createOscillator(),g=audio.createGain();
 o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(end,t+dur);
 g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(level,t+.009);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
 o.connect(g).connect(audio.destination);o.start(t);o.stop(t+dur)
}
function catchSound(e,big,mine){
 if(!sound||!audio||document.hidden)return;
 const rate=big?.85:e.steal?1.25:1,level=mine?.67:.23;
 if(catchFx.decoded){
  const cue=audio.createBufferSource(),g=audio.createGain();cue.buffer=catchFx.decoded;
  cue.playbackRate.value=rate;g.gain.value=level;cue.connect(g).connect(audio.destination);cue.start()
 }else{
  catchFx.volume=level;catchFx.currentTime=0;catchFx.playbackRate=rate;catchFx.play().catch(()=>{})
 }
 if(e.steal)sweep(480,1650,.22,.085,.24);
 if(big)tone([587,740,880,1175,1480,1760,2349]);
 else tone(e.steal?[622,932,1244,1865]:[880,1320])
}
function tone(notes){
 if(!audio||!sound)return;
 notes.forEach((hz,i)=>{
  const t=audio.currentTime+i*.074,o=audio.createOscillator(),g=audio.createGain();
  o.frequency.value=hz;g.gain.setValueAtTime(.044,t);g.gain.exponentialRampToValueAtTime(.0001,t+.19);
  o.connect(g).connect(audio.destination);o.start(t);o.stop(t+.2)
 })
}
function soundUI(){
 $('sound').innerHTML=icon('sound',!sound);$('sound').title=sound?'关闭音效和收听':'恢复音效和收听';
 Voice.setSound(sound);volume()
}
$('sound').onclick=()=>{sound=!sound;soundUI();toast(sound?'已恢复收听':'已静音，麦克风状态不变')};
soundUI();
let tm,view='',lastPhase='',lastRound='',micOn=false;
function toast(t){clearTimeout(tm);$('toast').textContent=t;tm=setTimeout(()=>$('toast').textContent='',2900)}
function micUI(active,on,busy){
 micOn=on;
 for(const id of ['mic','roomMic']){
  const b=$(id);if(!b)continue;
  const text=busy?'取消授权请求':on?'闭麦':'开麦';
  b.hidden=!active;b.title=text;b.setAttribute('aria-label',text);b.setAttribute('aria-pressed',String(on));
  b.classList.toggle('on',on);
  const html=icon('mic',!on)+(id==='roomMic'?text:'');
  if(b.dataset.text!==text){b.innerHTML=html;b.dataset.text=text}
  b.onclick=()=>Voice.toggle()
 }
}
Voice.init(micUI,toast,true);
const clean=v=>[...String(v||'').replace(/[^\p{L}\p{N} _.-]/gu,'').trim()].slice(0,8).join('')||'渔友';
function show(id,title,body,canClose=true){
 view=id;$('modal').hidden=false;
 $('panel').innerHTML=(canClose?'<button class="close" id="close" aria-label="关闭">×</button>':'')+'<h2>'+title+'</h2>'+body;
 $('panel').scrollTop=0;
 if(canClose)$('close').onclick=hide;
}
function hide(){view='';$('modal').hidden=true;$('panel').replaceChildren()}
$('modal').onclick=e=>{if(e.target===$('modal'))$('close')?.click()};
const list=()=>[...game.players].sort((a,b)=>b.score-a.score||a.seat-b.seat);
function rows(short=false){
 return list().slice(0,short?3:10).map((p,i)=>{
  const mine=p.id===me;
  return '<div class="'+(short?'':'player')+(mine?' mine':'')+'"><i class="num" style="--accent:'+(mine?'#ffdb51':colors[p.seat])+'">'+(short?i+1:Number(p.seat)+1)+'</i><em>'+clean(p.name)+(mine&&net?' · 我':'')+'</em>'+
  (!short&&net&&p.id===game.host?'<small>房主</small>':'')+
  (!p.online?'<small>暂离</small>':p.mic?'<i title="开麦中">'+icon('mic')+'</i>':'')+
  (!short&&p.ready?'<small>就绪</small>':'')+'<strong>'+Number(p.score)+'</strong></div>'
 }).join('')
}
function login(code=''){
 show('login','好友联机','<p>每桌最多 10 人 · 每局 5 分钟</p><input id="name" aria-label="昵称" maxlength="8" placeholder="输入昵称"><button class="gold wide" id="create">创建好友房</button><hr><input id="code" aria-label="房间码" maxlength="100" placeholder="粘贴邀请链接或房间码"><button id="join" class="wide">加入房间</button><p>进房默认闭麦，可随时开麦。房间码仅分享给好友。</p>');
 $('code').value=code;$('name').value=wallet.name||'渔友'+Math.floor(100+Math.random()*900);
 $('create').onclick=()=>enter(uid(12),true);
 $('join').onclick=()=>enter($('code').value.split('#join=').at(-1).trim().toUpperCase(),false);
}
async function enter(code,hosting){
 if(!/^[A-Z2-9]{12}$/.test(code))return toast('请输入 12 位房间码');
 if(!crypto.subtle||!window.mqtt)return toast('请用浏览器打开 HTTPS 游戏地址');
 wallet.name=clean($('name').value);persist();
 net=new Table(code,wallet.name,hosting);document.body.classList.add('multi');
 lastPhase='';hide();
 try{await net.connect()}catch{leave();toast('连接失败，请重试')}
}
function leave(){
 Voice.stop();net?.close();net=null;hide();document.body.classList.remove('multi');
 if(location.hash)try{history.replaceState(null,'',location.pathname+location.search)}catch{}
 practice();lastPhase='';lastAim=0
}
function askExit(){
 show('quit','退出房间？','<p>退出将停止语音，本局未结算的鱼不会出售。若你是房主，其他玩家会接管对局。</p><button class="wide gold" id="confirmExit">退出房间</button>');
 $('confirmExit').onclick=leave
}
function room(){
 const waiting=game.phase==='lobby',host=game.host===me;
 show('room',waiting?'好友渔场':'我的房间','<small>房间码</small><div class="code">'+net.code+'</div><div class="row"><button id="copy">复制邀请</button><button id="roomMic"></button></div><div class="list" id="who"></div><p id="linkInfo"></p>'+
 (waiting?'<button id="begin" class="gold wide">'+(host?'开始捕鱼':'等待房主开始')+'</button>':'<button class="wide gold" id="back">返回渔场</button>')+
 '<button class="wide" id="quit">退出房间</button>',!waiting);
 $('copy').onclick=async()=>{
  const link=location.protocol==='file:'?net.code:location.href.split('#')[0]+'#join='+net.code;
  try{await navigator.clipboard.writeText(link);toast('已复制邀请，发给好友即可加入')}catch{toast('请长按复制房间码')}
 };
 if(waiting){
  $('begin').disabled=!host;
  $('begin').onclick=()=>{if(game.host===me){start('play');net.snapshot();hide()}}
 }else $('back').onclick=hide;
 $('quit').onclick=askExit;Voice.sync(game,me)
}
function shop(){
 const p=selfPlayer(),win=list()[0];
 show('shop','渔获结算','<p>第一名 · <b>'+clean(win.name)+'　'+Number(win.score)+'</b><br>你捕获 '+Number(p.haul)+' 尾，抢鱼 '+Number(p.steals)+' 次，已卖出 <b>+'+Number(p.score)+'</b></p><div id="who" class="list"></div><h3>补给商店　<b id="cash"></b></h3>'+
 items.map(([name,desc,cost,k,c],i)=>'<div class="store"><i style="color:'+c+'">'+icon(k)+'</i><div><b>'+name+'</b> × <span id="qty'+i+'"></span><small>'+desc+'</small></div><button id="buy'+i+'">'+cost+' 金</button></div>').join('')+
 '<p>下局手动使用，每种每局限用一次</p><button class="wide gold" id="next"></button>'+(net?'<div class="row"><button id="roomMic"></button><button id="quit">退出房间</button></div>':''),false);
 if(net){$('quit').onclick=askExit;Voice.sync(game,me)}
 items.forEach((item,i)=>$('buy'+i).onclick=()=>{
  if(wallet.cash<item[2]||wallet.inv[i]>=99||p.ready)return;
  wallet.cash-=item[2];wallet.inv[i]++;persist();tone([620,950]);updateShop();net?.hello()
 });
 $('next').onclick=()=>{
  if(!net){practice();hide();return}
  if(game.host!==me){command('ready');return}
  if(!game.players.every(a=>a.id===me||!a.online||a.ready)&&Date.now()-game.endTime<30000)return;
  start('play');net.snapshot();hide()
 };
 updateShop()
}
function updateShop(){
 $('cash').textContent=wallet.cash+' 金';
 items.forEach((item,i)=>{
  $('qty'+i).textContent=wallet.inv[i];
  $('buy'+i).disabled=wallet.cash<item[2]||wallet.inv[i]>=99||selfPlayer().ready
 });
 const host=game.host===me,wait=Math.ceil((30000-Date.now()+game.endTime)/1000);
 const busy=host&&wait>0&&game.players.some(a=>a.id!==me&&!a.ai&&a.online&&!a.ready);
 $('next').disabled=busy||!host&&selfPlayer().ready;
 $('next').textContent=busy?'等待好友选购 · '+wait+' 秒':host?'再来一局':selfPlayer().ready?'等待房主开始':'已买好，准备下一局'
}

$('online').onclick=()=>net?room():login();
$('lines').onclick=room;$('exit').onclick=askExit;
$('ranks').onclick=()=>show('rank','渔获榜','<div id="who" class="list">'+rows()+'</div><p>编号对应捕鱼绳，按渔获总价排名</p>');
$('book').onclick=()=>show('book','海洋图鉴','<div class="atlas">'+species.map((s,i)=>'<div><img src="f'+i+'.webp">'+s.name+'<b>'+s.value+' 金</b></div>').join('')+'</div>');
$('help').onclick=()=>show('help','捕鱼玩法','<p><b>看准摆角出钩</b><br>金爪左右摆动。轻点海面任意位置、按「出钩」或空格，抓钩沿当前角度直行。碰到第一条鱼就夹住，触底或碰壁则空钩返回。</p><p><b>半路截鱼</b><br>大鱼回收得慢，预判对手的回收路线，直接钩中鱼就能抢走。靠近绞盘后不能再抢，拉回绞盘才计分。</p><p><b>卖鱼买道具</b><br>每局 5 分钟，结束后自动卖鱼，金币可购买下局使用的补给。金币和道具保存在本机。</p><p><b>好友房语音</b><br>点击麦克风开关语音，切到后台会闭麦。扬声器控制收听和音效，联网时请保持页面在前台。</p>');
$('powers').innerHTML=items.map(([n,d,v,k,c],i)=>'<button class="skill" id="item'+i+'" style="--t:'+c+'" title="'+d+'"><i>'+icon(k)+'</i>'+n+'<small></small></button>').join('');
items.forEach((it,i)=>$('item'+i).onclick=()=>{
 const p=selfPlayer();if(!p)return;
 if(p.used[i])return toast('这件道具本局已经使用');
 if(!wallet.inv[i])return toast(it[1]+'，结算后可在商店购买');
 if(!p.target)return toast('钩到鱼后才能使用');
 command('use',i)
});
$('pull').onpointerdown=e=>{if(e.isPrimary&&e.button===0)cast()};
$('pull').onclick=e=>{if(!e.detail)cast()};
addEventListener('keydown',e=>{
 if(e.key==='Escape')$('close')?.click();
 if(e.code==='Space'&&!view&&!e.repeat){e.preventDefault();cast()}
});
function setHtml(id,s){const el=$(id);if(el&&el._prev!==s){el._prev=s;el.innerHTML=s}}
function hud(){
 const phase=game.phase,p=selfPlayer(),multi=!!net;
 const speaking=micOn||game.players.some(a=>a.mic&&a.online);if(speaking!==ducked){ducked=speaking;volume()}
 if(phase!==lastPhase||game.round!==lastRound){
  lastPhase=phase;lastRound=game.round;noticed.clear();$('notice').textContent='';
  if(phase==='joining'){
   show('joining','正在加入好友房','<p id="status">正在连接渔场…</p><button class="wide" id="cancel">取消</button>',false);$('cancel').onclick=leave
  }else if(phase==='lobby')room();
  else if(phase==='end'&&p){accounting();shop();tone([660,784,988,1320])}
  else if(phase==='play'&&multi)hide()
 }
 if(!p){
  if(net?.joined&&view!=='returning'){
   show('returning','正在恢复席位','<p>等待房主同步…</p><button id="cancel" class="wide">退出房间</button>',false);
   $('cancel').onclick=leave
  }
  if($('status')&&Date.now()-net.created>9000)$('status').textContent=net.connected()?'还没收到房主回应，请核对房间码':'线路正在重连，请检查网络';
  return
 }
 if(view==='returning'){hide();lastPhase=''}
 if(!multi)accounting();
 if(phase==='lobby'&&!view)room();
 if(phase==='end'&&!view)shop();
 if(view==='shop')updateShop();
 if(view==='room'&&$('begin')&&$('begin').disabled===(game.host===me))room();
 if($('who'))setHtml('who',rows());
 const t=clock(),sec=Math.ceil(Math.max(0,DURATION-t)/1000);
 $('time').textContent=[Math.floor(sec/60),sec%60].map(n=>String(n).padStart(2,0)).join(':');
 $('mode').textContent=multi?'好友房 · '+(game.host===me?'房主':(p.seat+1)+' 号'):'单人练习';
 $('count').textContent=game.players.filter(a=>a.online).length+(multi?'/10':' 人');
 $('score').textContent=p.score;$('haul').textContent=p.haul+' 尾';
 setHtml('rows',rows(true));$('online').querySelector('span').textContent=multi?'房间':'好友联机';
 $('lines').hidden=$('exit').hidden=!multi;
 if(net){
  const n=net.links.filter(c=>c.live).length;
  $('lines').textContent=(net.direct()?'直连 · ':'')+n+' 条中继';
  if($('linkInfo'))$('linkInfo').textContent='直连 '+net.direct()+' 人 · '+(n?'中继 '+n+'/2 在线':'中继连接中…')+' · 上限 10 人';
 }
 const f=target(p),h=visualHook(p,t);
 const busy=!!h;
 const status=f?species[f.k].name+' · '+(p.until[1]>t?'护钩中':f.stolen?'截获回收':'回收中'):h?.speed>0?'出钩中':p.lost&&t-p.lost<1250?'鱼被截走了！':busy?'空钩回收':'看准摆角 · 轻点出钩';
 $('tips').textContent=phase==='idle'?'看准摆角 · 轻点海面出钩':phase!=='play'?'':net&&game.host!==me&&Date.now()-net.lastState>2600?'正在恢复连接…':status;
 $('pull').disabled=busy;
 $('pull').querySelector('b').textContent=busy?h.speed>0?'放线':'回收':'出钩';
 items.forEach((_,i)=>{
  const b=$('item'+i),active=p.until[i]>t;
  b.classList.toggle('active',active);
  b.querySelector('small').textContent=active?i===2?'×2':Math.ceil((p.until[i]-t)/1000)+'s':wallet.inv[i]
 })
}
setInterval(()=>{tick();net?.pulse()},50);
setInterval(hud,100);hud();requestAnimationFrame(draw);
if(location.hash.startsWith('#join='))login(location.hash.slice(6));
