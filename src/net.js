/* ================= ONLINE MULTIPLAYER =================
   Signalling: PeerJS public broker (free) so nobody swaps SDP by hand. Room code -> peer id.
   Transport: WebRTC data channel, direct peer-to-peer; STUN for NAT traversal, optional TURN relay.
   Authority: each player simulates their own movement; the HOST owns health, rounds, score and clock.
   The guest reports its hits to the host (favour-the-shooter), the host applies them.            */
const NET={role:null,code:'',peer:null,conn:null,bc:null,connected:false,buf:[],lastRecv:0,sendT:0,gT:0,jt:0,
  local:/[?&]net=local/.test(location.search),
  ice(){const s=[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302']},{urls:'stun:stun.cloudflare.com:3478'}];
    if(SETTINGS.turnUrl)s.push({urls:SETTINGS.turnUrl.split(',').map(x=>x.trim()).filter(Boolean),username:SETTINGS.turnUser||'',credential:SETTINGS.turnPass||''});return s;},
  genCode(){const A='ABCDEFGHJKMNPQRSTUVWXYZ23456789',r=crypto.getRandomValues(new Uint32Array(6));let c='';for(const v of r)c+=A[v%A.length];return c;},
  loadLib(){if(window.Peer)return Promise.resolve();return new Promise((res,rej)=>{const urls=['https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js','https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js'];let i=0;
    const next=()=>{if(i>=urls.length)return rej(new Error('Could not load the networking library. Online play needs an internet connection.'));const s=document.createElement('script');s.src=urls[i++];s.async=true;s.onload=()=>window.Peer?res():next();s.onerror=next;document.head.appendChild(s);};next();});},
  status(t,kind){const el=$('netstatus');if(el){el.textContent=t;el.className=kind||'';}},
  ui(){const on=!!this.role;$('hostbox').classList.toggle('active',this.role==='host');$('leave').style.display=on?'':'none';
    $('roomcode').textContent=this.role==='host'?this.code:'';$('copylink').style.display=this.role==='host'?'':'none';showMenu(UI.paused);},
  peerId(c){return'clutch3-'+c.toLowerCase();},
  async host(){this.leave(true);this.role='host';this.code=this.genCode();this.status('Creating room…','wait');this.ui();
    if(this.local){this.openBC();this.ready();return;}
    try{await this.loadLib();}catch(e){this.status(e.message,'bad');this.role=null;this.ui();return;}
    const mk=()=>{const p=this.peer=new Peer(this.peerId(this.code),{config:{iceServers:this.ice()},debug:1});
      p.on('open',()=>this.ready());
      p.on('connection',c=>{if(this.connected){c.on('open',()=>{c.send({t:'full'});setTimeout(()=>c.close(),400);});return;}this.attach(c);});
      p.on('error',e=>{if(e.type==='unavailable-id'){p.destroy();this.code=this.genCode();mk();}else this.err(e);});
      p.on('disconnected',()=>{if(this.peer===p&&!p.destroyed&&!this.connected)p.reconnect();});};
    mk();},
  ready(){this.ui();this.status('Room open. Send your friend the code or invite link. Waiting for them to join…','wait');},
  async join(code){code=(code||'').toUpperCase().replace(/[^A-Z0-9]/g,'');if(code.length!==6){this.status('Room codes are 6 characters long.','bad');return;}
    this.leave(true);this.role='guest';this.code=code;this.status('Connecting to room '+code+'…','wait');this.ui();
    clearTimeout(this.jt);this.jt=setTimeout(()=>{if(!this.connected&&this.role==='guest')this.status('Still not connected after 15s. Check the code. If it is right, the two networks are blocking a direct link: add a TURN relay under Settings › Network on BOTH devices, then retry.','bad');},15000);
    if(this.local){this.openBC();this.send({t:'hello',v:3});return;}
    try{await this.loadLib();}catch(e){this.status(e.message,'bad');this.role=null;this.ui();return;}
    const p=this.peer=new Peer({config:{iceServers:this.ice()},debug:1});
    p.on('open',()=>this.attach(p.connect(this.peerId(code),{reliable:true,serialization:'json'})));
    p.on('error',e=>this.err(e));},
  openBC(){this.bc=new BroadcastChannel('clutch-'+this.code);this.bc.onmessage=e=>{if(e.data._from!==this.role)this.onMsg(e.data);};},
  attach(c){this.conn=c;c.on('open',()=>{if(this.role==='guest')this.send({t:'hello',v:3});});c.on('data',d=>this.onMsg(d));c.on('close',()=>this.closed());c.on('error',e=>this.err(e));
    const watch=()=>{const pc=c.peerConnection;if(!pc)return setTimeout(watch,200);pc.addEventListener('iceconnectionstatechange',()=>{const s=pc.iceConnectionState;
      if(s==='failed')this.status('Direct connection failed: one of the networks blocks peer-to-peer traffic. Add a TURN relay under Settings › Network on both devices and try again.','bad');
      if(s==='disconnected'&&this.connected)this.status('Connection unstable…','wait');if(s==='connected'&&this.connected)this.status('Connected.','good');});};watch();},
  err(e){const m={'peer-unavailable':'Room not found. Check the code; the host may have closed it.','network':'Lost contact with the matchmaking server. Check your internet connection.','server-error':'Matchmaking server error. Try again in a moment.','browser-incompatible':'This browser does not support WebRTC.','socket-error':'Could not reach the matchmaking server.','socket-closed':'Matchmaking server connection closed.'}[e&&e.type]||('Network error: '+(e&&(e.message||e.type)));
    this.status(m,'bad');},
  send(m){if(this.bc)this.bc.postMessage({...m,_from:this.role});else if(this.conn&&this.conn.open){try{this.conn.send(m);}catch(e){}}},
  leave(silent){if(this.connected)this.send({t:'bye'});clearTimeout(this.jt);try{this.conn&&this.conn.close();}catch(e){}try{this.peer&&this.peer.destroy();}catch(e){}try{this.bc&&this.bc.close();}catch(e){}
    const was=this.connected;this.conn=this.peer=this.bc=null;this.connected=false;this.role=null;this.buf=[];
    if(Game.mode==='online'){Game.mode='bot';TEAMS[1].name='BOT';Game.phase='menu';Game.fighters=[makeFighter(0),makeFighter(1)];AI.reset();if(document.pointerLockElement)document.exitPointerLock();showMenu(true);}
    if(!silent)this.status(was?'Left the room.':'','');this.ui();},
  closed(){if(!this.role)return;const was=this.connected;this.leave(true);this.status(was?'Your opponent disconnected.':'Connection closed.','bad');if(was)banner('OPPONENT LEFT','THE MATCH HAS ENDED','neutral',4);},
  begin(){Game.mode='online';TEAMS[1].name='RIVAL';Game.winner=-1;Game.score=[0,0];Game.feed=[];this.buf=[];this.lastRecv=performance.now();clearTimeout(this.jt);
    this.status(this.role==='host'?'Player joined! Press DROP IN to play.':'Connected! Press DROP IN to play.','good');this.ui();},
  startMatch(){if(this.role!=='host'||!this.connected)return;this.begin();this.send({t:'start'});resetMatch();},
  onMsg(m){this.lastRecv=performance.now();const host=this.role==='host',G2=Game;
    switch(m.t){
      case'hello':if(!host||this.connected)return;this.connected=true;this.startMatch();break;
      case'start':if(host)return;this.connected=true;this.begin();Game.round=1;Game.fighters=[makeFighter(0,1),makeFighter(1,0)];for(const f of Game.fighters)f.stats={kills:0,deaths:0,shots:0,hits:0,heads:0,dmg:0};Game.phase='countdown';break;
      case'full':this.status('That room already has two players.','bad');this.leave(true);break;
      case's':this.buf.push({t:performance.now(),s:m});if(this.buf.length>60)this.buf.shift();break;
      case'shot':{const r=G2.fighters[1];if(!r||Game.mode!=='online')break;r.flash=.06;r.kick=Math.min(1.4,(r.kick||0)+1);emit({type:'shot',p:r,end:m.end,hit:m.hit,kind:m.kind});
        if(!m.hit&&m.n)spawnImpact(m.end,m.n,hexRGB(TEAMS[1].accent));break;}
      case'hit':if(host&&Game.phase==='live'){const me=G2.fighters[0],r=G2.fighters[1];if(me.alive&&r.alive&&['head','body','leg'].includes(m.part)){applyDamage(me,clamp(+m.dmg||0,0,160),r,m.part);spawnBurst(V.add([me.x,me.y,me.z],[0,1.2,0]),hexRGB(TEAMS[1].accent),6,2.5);this.sendGame();}}break;
      case'dmg':if(!host){emit({type:'hurt',o:G2.fighters[0],src:{x:m.x,z:m.z},dmg:m.dmg});}break;
      case'g':if(!host)this.applyGame(m);break;
      case'roundStart':if(!host){Game.round=m.round;Game.score=[m.score[1],m.score[0]];Game.winner=-1;startRound();}break;
      case'roundEnd':if(!host){Game.phase='end';Game.phaseT=3.2;Game.score=[m.score[1],m.score[0]];const w=m.win===-1?-1:(m.win==='guest'?0:1);Game.roundResult={win:w,why:m.why};emit({type:'roundEnd',win:w,why:m.why});}break;
      case'kill':if(!host){const k=m.killer==='guest'?0:1;Game.feed.unshift({k,v:1-k,head:m.head,item:m.item,t:Game.time});Game.feed.length=Math.min(5,Game.feed.length);
        const v=G2.fighters[1-k];if(v.alive){v.alive=false;v.deathT=0;v.hp=0;v.shield=0;}if(k===0){G2.fighters[0].stats.kills++;emit({type:'killConfirm'});}else G2.fighters[0].stats.deaths++;}break;
      case'match':if(!host){Game.phase='match';Game.winner=m.win==='guest'?0:1;emit({type:'match',win:Game.winner});}break;
      case'bye':this.closed();break;}},
  applyGame(m){const me=Game.fighters[0],r=Game.fighters[1];
    if(Game.phase==='countdown'&&m.phase==='live')emit({type:'go'});
    Game.phase=m.phase;Game.phaseT=m.phaseT;Game.clock=m.clock;Game.round=m.round;Game.score=[m.score[1],m.score[0]];
    me.hp=m.hp[1];me.shield=m.sh[1];r.hp=m.hp[0];r.shield=m.sh[0];
    if(!m.al[1]&&me.alive){me.alive=false;me.deathT=0;}if(!m.al[0]&&r.alive){r.alive=false;r.deathT=0;}},
  sendGame(){const me=Game.fighters[0],r=Game.fighters[1];this.send({t:'g',phase:Game.phase,phaseT:Game.phaseT,clock:Game.clock,round:Game.round,score:[...Game.score],hp:[me.hp,r.hp],sh:[me.shield,r.shield],al:[me.alive,r.alive]});},
  sendState(){const p=Game.fighters[0],f=v=>Math.round(v*1000)/1000;
    this.send({t:'s',x:f(p.x),y:f(p.y),z:f(p.z),vx:f(p.vx),vy:f(p.vy),vz:f(p.vz),yaw:f(p.yaw),pitch:f(p.pitch+p.recP),cr:f(p.crouch),og:p.onGround,sl:p.slot,sw:f(p.swapT),rc:f(p.recharge)});},
  // place the remote fighter ~100 ms in the past, interpolating between received snapshots
  applyRemote(r,dt){const B=this.buf;if(!B.length)return;const rt=performance.now()-100;let a=B[0],b=null;
    for(let i=B.length-1;i>=0;i--){if(B[i].t<=rt){a=B[i];b=B[i+1]||null;break;}}
    const s=a.s;let x=s.x,y=s.y,z=s.z,yaw=s.yaw,pitch=s.pitch,cr=s.cr;
    if(b){const k=clamp((rt-a.t)/Math.max(1,b.t-a.t),0,1),q=b.s;x=lerp(s.x,q.x,k);y=lerp(s.y,q.y,k);z=lerp(s.z,q.z,k);yaw=s.yaw+wrapA(q.yaw-s.yaw)*k;pitch=lerp(s.pitch,q.pitch,k);cr=lerp(s.cr,q.cr,k);}
    const L=B[B.length-1].s;Object.assign(r,{x,y,z,yaw,pitch,crouch:cr,vx:L.vx,vy:L.vy,vz:L.vz,onGround:L.og,swapT:L.sw,recharge:L.rc});
    if(r.slot!==L.sl){r.slot=L.sl;}
    r.walkPh+=Math.hypot(r.vx,r.vz)*dt/1.45*Math.PI*(r.onGround?1:0);r.kick=damp(r.kick||0,0,14,dt);r.flash=Math.max(0,r.flash-dt);
    while(B.length>2&&B[1].t<rt-200)B.shift();},
  tick(dt){if(!this.connected)return;this.sendT+=dt;if(this.sendT>=1/30){this.sendT=0;this.sendState();}
    if(this.role==='host'){this.gT+=dt;if(this.gT>=.1){this.gT=0;this.sendGame();}}
    if(performance.now()-this.lastRecv>8000)this.closed();},
};
function simulateOnline(dt,pin){Game.time+=dt;const me=Game.fighters[0],rm=Game.fighters[1],host=NET.role==='host';
  for(const f of Game.fighters)if(!f.alive)f.deathT+=dt;
  NET.applyRemote(rm,dt);
  const look={...NO_INPUT,yaw:pin.yaw,pitch:pin.pitch,crouch:pin.crouch};
  if(Game.phase==='countdown'){Game.phaseT-=dt;physics(me,look,dt);equipment(me,{slot:pin.slot,lastSlot:pin.lastSlot},dt);
    if(host&&Game.phaseT<=0){Game.phase='live';emit({type:'go'});NET.sendGame();}}
  else if(Game.phase==='live'){Game.clock=Math.max(0,Game.clock-dt);
    if(me.alive){physics(me,pin,dt);equipment(me,pin,dt);}else physics(me,{...NO_INPUT,yaw:me.yaw,pitch:me.pitch},dt);
    if(host&&Game.phase==='live'&&Game.clock<=0){const a=me.hp+me.shield,b=rm.hp+rm.shield;endRound(a>b?0:b>a?1:-1,'time');}}
  else if(Game.phase==='end'){physics(me,{...NO_INPUT,yaw:me.yaw,pitch:me.pitch},dt);me.kick=damp(me.kick,0,14,dt);
    if(host){Game.phaseT-=dt;if(Game.phaseT<=0){if(Game.winner>=0){Game.phase='match';emit({type:'match',win:Game.winner});NET.send({t:'match',win:Game.winner===0?'host':'guest'});NET.sendGame();}else{Game.round++;startRound();}}}}
  Game.noises.length=0;updateFx(dt);NET.tick(dt);}
