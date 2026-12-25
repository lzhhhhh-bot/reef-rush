'use strict';
const brokers=['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt'];
const Room={
 send(m){
  if(!net)return;
  if(m.type==='mic'){
   net.mic=m.on;
   if(game.host===me){selfPlayer().mic=m.on;net.snapshot()}
   else net.hello();
  }else net.send(m)
 }
};
class Table {
 constructor(code,name,hosting){
  this.code=code;this.name=name;this.joined=hosting;this.mic=false;
  this.links=[];this.peers=new Map();this.seen=new Set();this.heard=new Map();
  this.seq=0;this.cmd=0;this.pending=[];this.lastState=this.created=Date.now();this.nextHello=this.nextState=0;
  if(hosting){
   game.players=[player(me,name,0,wallet.inv)];game.host=me;game.term=1;
   start('lobby')
  }else game={phase:'joining',host:'',term:0,players:[],fish:[],events:[],ms:0};
 }
 async connect(){
  const bytes=s=>new TextEncoder().encode(s);
  const digest=async s=>new Uint8Array(await crypto.subtle.digest('SHA-256',bytes(s+this.code)));
  this.key=await crypto.subtle.importKey('raw',await digest('reef.secret.v1'),'AES-GCM',false,['encrypt','decrypt']);
  this.topic='reefrush/claw2/'+Array.from((await digest('reef.topic.v1')).slice(0,16),v=>v.toString(16).padStart(2,'0')).join('');
  if(net!==this)return;
  for(const url of brokers){
   const c=mqtt.connect(url,{keepalive:15,queueQoSZero:false,clientId:'rr'+uid(),connectTimeout:11000,reconnectPeriod:4000,timerVariant:'native'});
   this.links.push(c);
   c.on('connect',()=>c.subscribe(this.topic,(e,g)=>{
    if(!e&&g?.[0]?.qos===0){c.live=true;this.nextState=this.nextHello=0}
   }));
   c.on('close',()=>c.live=false);
   c.on('error',()=>{});
   c.on('message',(t,d,p)=>{if(!p.retain&&t===this.topic)this.receive(d)})
  }
 }
 async send(m){
  if(!this.key||net!==this)return;
  const packet=JSON.stringify({...m,from:me,s:++this.seq});
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const buf=await crypto.subtle.encrypt({name:'AES-GCM',iv},this.key,new TextEncoder().encode(packet));
  const data=new Uint8Array(buf.byteLength+12);data.set(iv);data.set(new Uint8Array(buf),12);
  for(const c of this.links)if(c.live&&c.connected)c.publish(this.topic,data);
  for(const [id,l] of this.peers)if((!m.to||id===m.to)&&l.dc?.readyState==='open'&&l.dc.bufferedAmount<60000)l.dc.send(data)
 }
 async receive(data){
  if(net!==this||data.byteLength>64000)return;
  try{
   const a=new Uint8Array(data);
   const b=await crypto.subtle.decrypt({name:'AES-GCM',iv:a.slice(0,12)},this.key,a.slice(12));
   if(net!==this)return;
   const m=JSON.parse(new TextDecoder().decode(b)),id=m.from;
   if(id===me||!id||m.to&&m.to!==me)return;
   const tag=id+'.'+m.s;
   if(this.seen.has(tag))return;
   this.seen.add(tag);
   if(this.seen.size>2000)this.seen.delete(this.seen.values().next().value);
   this.route(m)
  }catch{}
 }
 // All seats maintain direct data links so losing a host does not tear down the mesh.
 peer(id,offer){
  if(!window.RTCPeerConnection)return;
  const old=this.peers.get(id);
  if(old){if(!offer||old.key===offer.key)return;old.pc.close()}
  const pc=new RTCPeerConnection({iceServers:[{urls:['stun:stun.cloudflare.com:3478','stun:stun.l.google.com:19302']}]});
  const l={pc,key:offer?.key||uid(),born:Date.now()};
  this.peers.set(id,l);
  const attach=dc=>{
   dc.binaryType='arraybuffer';l.dc=dc;
   dc.onmessage=e=>this.receive(e.data);
   dc.onopen=()=>{this.nextHello=this.nextState=0}
  };
  if(offer)pc.ondatachannel=e=>attach(e.channel);
  else attach(pc.createDataChannel('reef'));
  (async()=>{
   if(offer)await pc.setRemoteDescription(offer.desc);
   await pc.setLocalDescription(offer?await pc.createAnswer():await pc.createOffer());
   if(pc.iceGatheringState!=='complete')await new Promise(r=>setTimeout(r,1300));
   if(this.peers.get(id)===l)this.send({type:'peer',key:l.key,to:id,desc:pc.localDescription.toJSON()})
  })().catch(()=>pc.close())
 }
 route(m){
  const id=m.from,now=Date.now(),p=find(id);
  if(m.type==='full'&&(!this.joined||!selfPlayer())){leave();toast('这桌已经坐满 10 人');return}
  if(m.type==='state'){
   const g=m.g;
   if(g.host!==id||g.players.length>10||g.term<game.term)return;
   if(g.term===game.term&&(id>game.host||id===game.host&&g.rev<=game.rev))return;
   const mine=g.players.find(a=>a.id===me);
   if(!mine&&!this.joined)return;
   if(!mine&&this.joined)this.nextHello=0;
   const changed=this.joined&&game.host!==id;
   if(!this.joined||changed)for(const a of g.players)if(!this.heard.has(a.id))this.heard.set(a.id,now);
   this.lastState=now;this.heard.set(id,now);game=g;cursorTime=performance.now();
   if(mine){
    this.joined=true;this.pending=this.pending.filter(c=>c.n>mine.ack&&c.round===game.round);
    accounting();Voice.sync(game,me)
   }
   if(changed)toast('房主已转移给 '+find(id).name);
   return
  }
  if(m.type==='hello'){
   if(!this.joined)return;
   if(p||game.host===me)this.heard.set(id,now);
   if(game.host!==me)return;
   if(!p&&game.players.length>=10){this.send({type:'full',to:id});return}
   if(!p)game.players.push(player(id,clean(m.name),colors.findIndex((_,i)=>!game.players.some(a=>a.seat===i)),[0,0,0]));
   const a=find(id);
   if(m.s<=(a.hello||0))return;
   a.hello=m.s;
   let dirty=!p||!a.online||a.mic!==m.mic;
   a.online=true;a.mic=!!m.mic;
   if(!p||game.phase==='end'||game.phase==='lobby')a.inv=[0,1,2].map(i=>Math.min(99,Math.max(0,m.inv[i]|0)));
   for(const c of m.commands)if(c.round===game.round&&c.n>a.ack){
    a.ack=c.n;action(a,c.cmd,c.arg);dirty=true
   }
   if(dirty)this.snapshot();
   return
  }
  if(!p)return;
  if(m.type==='bye'){
   this.heard.set(id,0);
   if(id===game.host)this.lastState=0;
   if(game.host===me){game.players=game.players.filter(a=>a.id!==id);this.snapshot()}
  }else if(m.type==='peer'){
   const l=this.peers.get(id);
   if(m.desc.type==='offer'&&id<me)this.peer(id,m);
   else if(l?.key===m.key&&m.desc.type==='answer')l.pc.setRemoteDescription(m.desc).catch(()=>{})
  }else if(m.type==='rtc'&&m.session===me){
   const deliver=()=>{if(net===this)Voice.signal({...m,session:p.voice})};
   if(selfPlayer()?.mic||p.mic)deliver();else setTimeout(deliver,500)
  }
 }
 command(cmd,arg){
  if(!this.joined||this.pending.length>=12)return;
  this.pending.push({cmd,arg,round:game.round,n:++this.cmd});this.hello()
 }
 hello(){
  this.nextHello=Date.now()+(this.pending.length?330:950);
  this.send({type:'hello',name:this.name,mic:this.mic,inv:wallet.inv,commands:this.pending})
 }
 snapshot(){
  if(game.host!==me)return;
  this.nextState=Date.now()+(game.phase==='play'?215:850);
  game.changed=false;game.rev++;accounting();Voice.sync(game,me);
  this.send({type:'state',g:game})
 }
 pulse(){
  const now=Date.now();
  if(now>=this.nextHello){
   if(game.host!==me)this.hello();else this.nextHello=now+1000;
   for(const [id,l] of this.peers)if(!find(id)?.online||l.dc?.readyState!=='open'&&now-l.born>24000){l.pc.close();this.peers.delete(id)}
   for(const p of game.players)if(p.online&&me<p.id&&!this.peers.has(p.id))this.peer(p.id)
  }
  if(!this.joined)return;
  if(game.host!==me&&now-this.lastState>5200&&selfPlayer()){
   const next=game.players.filter(a=>a.id===me||a.id!==game.host&&a.online&&now-this.heard.get(a.id)<4700).sort((a,b)=>a.seat-b.seat)[0];
   if(next.id===me&&this.connected()){
    const old=find(game.host);
    if(old){old.online=false;old.mic=false;old.target=0}
    game.term++;game.host=me;lastTick=cursorTime;
    selfPlayer().mic=this.mic;selfPlayer().online=true;
    tick();this.snapshot();toast('你已接任房主，对局继续')
   }
  }
  if(game.host===me){
   for(const p of game.players)if(p.id!==me&&now-(this.heard.get(p.id)||0)>5300){p.online=false;p.mic=false;p.target=0}
   game.players=game.players.filter(a=>a.online||now-this.heard.get(a.id)<25000);
   if(game.changed||now>=this.nextState)this.snapshot()
  }
 }
 connected(){return this.links.some(c=>c.live)||this.direct()>0}
 direct(){return [...this.peers.values()].filter(l=>l.dc?.readyState==='open').length}
 close(){
  this.send({type:'bye'});
  setTimeout(()=>{for(const c of this.links)c.end(true);for(const l of this.peers.values())l.pc.close()},350)
 }
}
addEventListener('pagehide',()=>{if(net)net.send({type:'bye'})});
