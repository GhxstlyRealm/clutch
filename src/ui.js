/* ================= SETTINGS / INPUT / HUD / LOOP ================= */
const DEFAULTS={name:'',touchMode:'auto',joyMode:'float',touchAlpha:.85,touchLayout:null,binds:null,primary:1,valSens:.4,pcDpi:800,devDpi:0,touchSens:1,aim:'medium',turnUrl:'',turnUser:'',turnPass:'',fov:103,vol:.7,xc:'#2dffc8',xlen:6,xthick:2,xgap:4,xout:true,xdot:false,xdyn:true,diff:'normal',shadows:'high',scale:1,fps:true};
let SETTINGS={...DEFAULTS};
try{Object.assign(SETTINGS,JSON.parse(localStorage.getItem('clutch.settings')||'{}'));}catch(e){}
function saveSettings(){try{localStorage.setItem('clutch.settings',JSON.stringify(SETTINGS));}catch(e){}}
const $=id=>document.getElementById(id);
const TEST=/[?&]test/.test(location.search);
let R=null;
const INPUT={keys:{},fire:false,firePressed:false,jumpPressed:false,slot:0,lastSlot:false,recharge:false,yaw:-Math.PI/2,pitch:0};
const UI={hit:{t:0,kind:''},dmgInd:[],pops:[],flash:0,lastCount:-1,fpsT:0,fpsN:0,fps:0,cache:{},paused:true,started:false};

function locked(){return document.pointerLockElement===$('ov');}
function requestLock(){SFX.init();if(TOUCH.on){showMenu(false);try{const st=$('stage');if(!document.fullscreenElement&&!st.requestFullscreen&&st.webkitRequestFullscreen)st.webkitRequestFullscreen();if(!document.fullscreenElement&&st.requestFullscreen)st.requestFullscreen().then(()=>screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape').catch(()=>{})).catch(()=>{});}catch(e){}return;}lockEl($('ov'),()=>updateSensInfo());}
function bindInput(){
  document.addEventListener('keydown',e=>{if(!locked()&&!TEST)return;if(e.code==='Escape')return;if(CODEMAP[e.code]||e.code==='Space'||e.code==='Tab')e.preventDefault();if(e.repeat)return;pressCode(e.code);});
  document.addEventListener('keyup',e=>releaseCode(e.code));
  window.addEventListener('blur',releaseAll);
  document.addEventListener('pointerlockchange',()=>{if(!locked()){releaseAll();if(Game.phase!=='menu'&&!TEST&&!TOUCH.editing)showMenu(true);}else showMenu(false);});
  document.addEventListener('mousemove',e=>{if(!locked())return;const k=radPerCount()*adsScale();INPUT.yaw-=e.movementX*k;INPUT.pitch=clamp(INPUT.pitch-e.movementY*k,-1.45,1.45);});
  $('ov').addEventListener('mousedown',e=>{if(!locked()){if(Game.phase!=='menu'&&!TOUCH.on)requestLock();return;}e.preventDefault();pressCode('Mouse'+e.button);});
  window.addEventListener('mouseup',e=>releaseCode('Mouse'+e.button));
  $('ov').addEventListener('contextmenu',e=>e.preventDefault());
  $('ov').addEventListener('wheel',e=>{if(!locked())return;e.preventDefault();const me=Game.fighters[0];INPUT.slot=((slotIdx(me)-1+(e.deltaY>0?1:2))%3)+1;},{passive:false});
  document.addEventListener('fullscreenchange',()=>{if(document.fullscreenElement&&navigator.keyboard&&navigator.keyboard.lock)navigator.keyboard.lock().catch(()=>{});setTimeout(resize,50);});
}
function playerInput(){const A=ACT,tm=touchMove();
  return{f:(A.forward?1:0)-(A.back?1:0)+(tm?tm.f:0),s:(A.right?1:0)-(A.left?1:0)+(tm?tm.s:0),walk:!!(A.walk||(tm&&tm.walk)),crouch:!!(A.crouch||TOUCH.crouch),
    jump:INPUT.jumpPressed,fire:INPUT.fire,firePressed:INPUT.firePressed,slot:INPUT.slot,lastSlot:INPUT.lastSlot,recharge:INPUT.recharge,loadout:INPUT.loadout,ads:!!(INPUT.ads||TOUCH.ads),yaw:INPUT.yaw,pitch:INPUT.pitch};}
function consumeEdges(){INPUT.firePressed=false;INPUT.jumpPressed=false;INPUT.slot=0;INPUT.lastSlot=false;INPUT.recharge=false;INPUT.loadout=false;}
function slotIdx(p){return p.slot===p.primary?1:p.slot;}
function adsScale(){const me=Game.fighters[0];if(!me||!me.ads)return 1;const f=SETTINGS.fov*Math.PI/360,z=lerp(SETTINGS.fov,32,me.ads)*Math.PI/360;return Math.tan(z)/Math.tan(f);}

/* ---- settings panel ---- */
const SET_DEF=[
  ['#','Aim (matched to Valorant)'],['valSens','Valorant sensitivity','number',.001,20,.001],['pcDpi','PC mouse DPI (the DPI you use in Valorant)','number',50,32000,1],['$dpi'],
  ['#','Video and audio'],['fov','Field of view (horizontal)','range',80,115,1,v=>v+'°'],['vol','Master volume','range',0,1,.01,v=>Math.round(v*100)+'%'],
  ['xc','Crosshair colour','color'],['xlen','Crosshair size','range',0,20,1,v=>v+'px'],['xthick','Crosshair thickness','range',1,6,1,v=>v+'px'],['xgap','Crosshair gap','range',0,20,1,v=>v+'px'],
  ['xout','Crosshair outline','check'],['xdot','Centre dot','check'],['xdyn','Movement error (dynamic gap)','check'],
  ['diff','Bot difficulty','select',['easy','normal','hard']],['shadows','Shadow quality','select',['high','low','off']],['scale','Render scale','range',.5,1.5,.05,v=>Math.round(v*100)+'%'],['fps','Show FPS','check'],
  ['#','Touch (phones and tablets)'],['touchMode','Touch controls','select',['auto','on','off']],['$layout'],['touchSens','Touch look speed','range',.2,3,.05,v=>v.toFixed(2)+'×'],['aim','Mobile aim assist','select',['off','low','medium','high']],
  ['#','Network (optional TURN relay for strict networks)'],['turnUrl','TURN URL(s), or paste the ICE servers list','text'],['turnUser','TURN username','text'],['turnPass','TURN password','text'],['$code']];
function buildSettings(){const box=$('settings');box.innerHTML='';
  for(const d of SET_DEF){if(d[0]==='#'){const h=document.createElement('h4');h.textContent=d[1];box.appendChild(h);continue;}
    if(d[0]==='$dpi'){const w=document.createElement('div');w.className='dpibox';w.innerHTML=`<div><span>This device's measured DPI</span><b id="devdpi"></b></div><div class="btns"><button class="ghost" id="calbtn">Measure DPI</button><button class="ghost" id="dpireset">Same mouse as PC</button></div><div id="sensinfo"></div>`;box.appendChild(w);
      w.querySelector('#calbtn').onclick=calOpen;w.querySelector('#dpireset').onclick=()=>{SETTINGS.devDpi=0;applySettings();};continue;}
    if(d[0]==='$layout'){const w=document.createElement('div');w.className='dpibox';w.innerHTML=`<div><span>Move and resize the on-screen buttons</span></div><div class="btns"><button class="ghost" id="editlayout">Edit touch layout</button></div>`;box.appendChild(w);w.querySelector('#editlayout').onclick=openEditor;continue;}
    if(d[0]==='$code'){const w=document.createElement('div');w.className='dpibox';w.innerHTML=`<div><span>Settings code: copy your aim and crosshair to another device</span></div><div class="btns"><input id="setcode" placeholder="Paste a CL3- code"><button class="ghost" id="codecopy">Copy mine</button><button class="ghost" id="codeapply">Apply</button></div>`;box.appendChild(w);
      w.querySelector('#codecopy').onclick=()=>{const c=exportCode();$('setcode').value=c;try{navigator.clipboard.writeText(c);}catch(e){}};
      w.querySelector('#codeapply').onclick=()=>{if(importCode($('setcode').value)){buildSettings();applySettings();}else $('setcode').value='Invalid code';};continue;}
    const[key,label,type]=d,row=document.createElement('label');row.className='set';const span=document.createElement('span');span.textContent=label;row.appendChild(span);let inp,val;
    if(type==='range'){inp=document.createElement('input');inp.type='range';inp.min=d[3];inp.max=d[4];inp.step=d[5];inp.value=SETTINGS[key];val=document.createElement('b');val.textContent=d[6](+SETTINGS[key]);
      inp.oninput=()=>{SETTINGS[key]=+inp.value;val.textContent=d[6](+inp.value);applySettings();};}
    else if(type==='color'){inp=document.createElement('input');inp.type='color';inp.value=SETTINGS[key];inp.oninput=()=>{SETTINGS[key]=inp.value;applySettings();};}
    else if(type==='number'||type==='text'){inp=document.createElement('input');inp.type=type;if(type==='number'){inp.min=d[3];inp.max=d[4];inp.step=d[5];}inp.value=SETTINGS[key];if(key==='turnPass')inp.type='password';
      inp.onchange=()=>{let v=type==='number'?clamp(+inp.value||d[3],d[3],d[4]):inp.value.trim();SETTINGS[key]=v;inp.value=v;applySettings();if(key.startsWith('turn'))NET.ui();};}
    else if(type==='check'){inp=document.createElement('input');inp.type='checkbox';inp.checked=!!SETTINGS[key];inp.onchange=()=>{SETTINGS[key]=inp.checked;applySettings();};}
    else{inp=document.createElement('select');for(const o of d[3]){const op=document.createElement('option');op.value=o;op.textContent=o[0].toUpperCase()+o.slice(1);inp.appendChild(op);}inp.value=SETTINGS[key];inp.onchange=()=>{SETTINGS[key]=inp.value;applySettings();};}
    row.appendChild(inp);if(val)row.appendChild(val);box.appendChild(row);}
  const rs=document.createElement('button');rs.className='ghost';rs.textContent='Reset to defaults';rs.onclick=()=>{SETTINGS={...DEFAULTS};buildSettings();applySettings();};box.appendChild(rs);
  const pv=document.createElement('canvas');pv.id='xpreview';pv.width=120;pv.height=120;box.prepend(pv);drawCrossPreview();}
function applySettings(){SFX.setVol(SETTINGS.vol);AI.diff=SETTINGS.diff;const want=SETTINGS.shadows==='high'?2048:SETTINGS.shadows==='low'?1024:0;if(R&&R.shSize!==want)R.setShadowSize(want);
  $('fps').style.display=SETTINGS.fps?'block':'none';saveSettings();updateSensInfo();if($('touch').children.length)setTouch(SETTINGS.touchMode==='on'||(SETTINGS.touchMode!=='off'&&(detectTouch()||TOUCH.on)));resize();drawCrossPreview();}
function updateSensInfo(){const d=$('devdpi'),i=$('sensinfo');if(!d)return;d.textContent=SETTINGS.devDpi?SETTINGS.devDpi+' counts/in':'not measured (assumed '+SETTINGS.pcDpi+')';
  const ratio=SETTINGS.devDpi?(SETTINGS.pcDpi/SETTINGS.devDpi):1;
  i.innerHTML=`eDPI <b>${edpi()}</b> • <b>${cm360().toFixed(1)} cm/360°</b> (identical to Valorant at ${(+SETTINGS.valSens).toFixed(3)} @ ${SETTINGS.pcDpi} DPI)`+
   (ratio!==1?`<br>Converting this device to your PC: ×${ratio.toFixed(3)}`:'')+
   (RAW.unadjusted===true?'<br>Raw mouse input: <b>on</b>':RAW.unadjusted===false?'<br><span class="warn">Raw mouse input unavailable in this browser: turn off pointer acceleration (Windows “Enhance pointer precision”) or use Chrome/Edge.</span>':'');}
function drawCrossPreview(){const c=$('xpreview');if(!c)return;const x=c.getContext('2d');x.clearRect(0,0,120,120);x.fillStyle='#55606b';x.fillRect(0,0,120,120);drawCrosshair(x,60,60,1.6,0);}
function drawCrosshair(x,cx,cy,s,dyn){const L=SETTINGS.xlen*s,T=SETTINGS.xthick*s,Gp=(SETTINGS.xgap+dyn)*s;const rects=[];
  if(L>0)rects.push([cx-Gp-L,cy-T/2,L,T],[cx+Gp,cy-T/2,L,T],[cx-T/2,cy-Gp-L,T,L],[cx-T/2,cy+Gp,T,L]);if(SETTINGS.xdot)rects.push([cx-T/2,cy-T/2,T,T]);
  if(SETTINGS.xout){x.fillStyle='rgba(0,0,0,.85)';for(const r of rects)x.fillRect(Math.round(r[0]-s),Math.round(r[1]-s),Math.round(r[2]+2*s),Math.round(r[3]+2*s));}
  x.fillStyle=SETTINGS.xc;for(const r of rects)x.fillRect(Math.round(r[0]),Math.round(r[1]),Math.round(r[2]),Math.round(r[3]));}

/* ---- menu ---- */
function showMenu(on){UI.paused=on;$('menu').classList.toggle('show',on);$('hud').classList.toggle('dim',on);document.body.classList.toggle('playing',!on);
  const online=Game.mode==='online';$('play').textContent=online?(Game.phase==='match'?(NET.role==='host'?'REMATCH':'MATCH OVER'):'DROP IN'):Game.phase==='menu'?'PLAY VS BOT':Game.phase==='match'?'NEW MATCH':'RESUME';
  $('restart').textContent=online?(NET.role==='host'?'Restart online match':'Leave online match'):'Restart match';
  $('lbl1').textContent=TEAMS[1].name;}
function startOrResume(){if(Game.mode==='online'){if(Game.phase==='match'){if(NET.role==='host')NET.startMatch();else return;}requestLock();if(TEST)showMenu(false);return;}
  if(NET.role&&!(NET.role==='host'&&!NET.connected))NET.leave(true);
  if(Game.phase==='menu'||Game.phase==='match'){resetMatch();INPUT.yaw=Game.fighters[0].yaw;INPUT.pitch=0;}requestLock();if(TEST)showMenu(false);}
function resize(){const st=$('stage'),dpr=Math.min(window.devicePixelRatio||1,2),w=st.clientWidth,h=st.clientHeight;if(!w||!h)return;
  const gl=$('gl'),ov=$('ov'),sc=SETTINGS.scale;const W=Math.max(320,Math.round(w*dpr*sc)),H=Math.max(180,Math.round(h*dpr*sc));
  if(gl.width!==W||gl.height!==H){gl.width=W;gl.height=H;}const OW=Math.round(w*dpr),OH=Math.round(h*dpr);if(ov.width!==OW||ov.height!==OH){ov.width=OW;ov.height=OH;if($('touch').children.length)layoutTouch();}}

/* ---- event handling (audio + feedback) ---- */
function handleEvents(){const me=Game.fighters[0];
  for(const e of Game.events){const p=e.p;const mine=p&&p.team===0;
    const sp=p&&!mine?SFX.spatial({x:me.x,z:me.z,yaw:me.yaw},p.x,p.z,!losClear([me.x,me.y+eyeH(me),me.z],[p.x,p.y+1.2,p.z])):null;
    switch(e.type){
      case'shot':{if(!e.quiet)SFX.shot(e.kind,sp);const from=mine?(p.ads>.55?V.add(CAM.pos,V.add(M4.dir(CAM.camM,[0,-.08,-.5]),[0,0,0])):localMuzzleWorld()):(p.muzzle3||[p.x,p.y+1.4,p.z]);const big=e.kind==='lance';
        Game.fx.tracers.push({a:from,b:e.end,life:big?.25:e.kind==='scatter'?.07:.09,max:big?.25:e.kind==='scatter'?.07:.09,col:hexRGB(TEAMS[p.team].accent),w:big?2.2:e.kind==='scatter'?.6:1});if(mine&&!e.quiet)CAM.shake=Math.min(1,CAM.shake+(big||e.kind==='scatter'?.4:.12));break;}
      case'hit':if(mine){CAREER.hit(e);UI.hit={t:.28,kind:e.kill?'kill':e.part};SFX.hit(e.part==='head');UI.pops.push({txt:(e.wallbang?'WALLBANG ':'')+(e.part==='head'?'HEADSHOT ':'')+e.dmg,t:.9,head:e.part==='head'||e.wallbang});if(e.kill){SFX.kill();UI.pops.push({txt:'ELIMINATED',t:1.6,big:true});}}break;
      case'killConfirm':CAREER.kill(e.head);SFX.kill();UI.hit={t:.3,kind:'kill'};UI.pops.push({txt:'ELIMINATED',t:1.6,big:true});break;
      case'hurt':if(e.o.team===0){CAREER.hurt(e.dmg);SFX.hurt();UI.flash=.35;CAM.shake=Math.min(1,CAM.shake+.35);UI.dmgInd.push({x:e.src.x,z:e.src.z,t:1.4});}break;
      case'step':SFX.step(sp||{gain:1,pan:0,lp:20000},mine);break;
      case'land':if(mine)SFX.land();break;
      case'jump':if(mine)SFX.jump();break;
      case'dash':if(mine)SFX.dash();break;
      case'dashReady':if(mine)SFX.dashReady();break;
      case'equip':if(mine)SFX.equip();break;
      case'recharge':if(mine)SFX.recharge(ITEMS[p.slot].recharge||1);break;
      case'recharged':if(mine)SFX.recharged();break;
      case'empty':if(mine)SFX.empty();break;
      case'roundStart':{CAREER.roundStart();INPUT.yaw=Game.fighters[0].yaw;INPUT.pitch=0;UI.lastCount=-1;const ms=matchState(),sc=Game.score[0]+' – '+Game.score[1];
        if(ms.sudden){banner('SUDDEN DEATH','NEXT ROUND WINS THE MATCH • '+sc,'gold',3);SFX.matchPoint();}
        else if(ms.mp[0]||ms.mp[1]){banner('MATCH POINT',(ms.mp[0]&&ms.mp[1]?'BOTH SIDES':ms.mp[0]?'ONE ROUND FROM VICTORY':TEAMS[1].name+' IS ONE ROUND FROM VICTORY')+' • '+sc,'gold',3);SFX.matchPoint();}
        else if(ms.ot){banner(Game.score[0]===12&&Game.score[1]===12?'OVERTIME':'OVERTIME • ROUND '+Game.round,'WIN BY TWO • '+sc,'gold',3);SFX.matchPoint();}
        else banner('ROUND '+Game.round,'FIRST TO '+TO_WIN+' • '+sc,'neutral',2.2);break;}
      case'loadout':if(mine)SFX.equip();break;
      case'go':banner('ENGAGE','','neutral',.8);SFX.beep(true);break;
      case'roundEnd':{CAREER.roundEnd(e);const w=e.win,why=e.why==='time'?'TIME EXPIRED • MORE HP + SHIELD WINS':(w===0?'OPPONENT ELIMINATED':'YOU WERE ELIMINATED');
        if(w<0)banner('ROUND DRAW','TIME EXPIRED • EQUAL HP','neutral',3);else banner(w===0?'ROUND WON':'ROUND LOST',why,w===0?'win':'loss',3);SFX.round(w===0);break;}
      case'match':{CAREER.finish(e.win===0?'win':'loss');const s=Game.fighters[0].stats,acc=s.shots?Math.round(s.hits/s.shots*100):0,hs=s.hits?Math.round(s.heads/s.hits*100):0;
        banner(e.win===0?'VICTORY':'DEFEAT',`${Game.score[0]} – ${Game.score[1]} • K ${s.kills} / D ${s.deaths} • ACC ${acc}% • HS ${hs}%`,e.win===0?'win':'loss',99);
        setTimeout(()=>{if(document.pointerLockElement)document.exitPointerLock();else showMenu(true);},2600);break;}
    }}
  Game.events.length=0;
  if(Game.phase==='countdown'){const c=Math.ceil(Game.phaseT);if(c!==UI.lastCount&&c<=3&&c>0){UI.lastCount=c;SFX.beep(false);}}}
let bannerT=0;
function banner(big,small,kind,t){const b=$('banner');b.querySelector('.big').textContent=big;b.querySelector('.small').textContent=small;b.className='show '+kind;bannerT=t;}

/* ---- HUD ---- */
function setTxt(id,v){if(UI.cache[id]!==v){UI.cache[id]=v;$(id).textContent=v;}}
function setW(id,v){const k=id+'w';if(UI.cache[k]!==v){UI.cache[k]=v;$(id).style.width=v+'%';}}
function updateHUD(dt){const me=Game.fighters[0],bot=Game.fighters[1],it=ITEMS[me.slot];
  setTxt('s0',''+Game.score[0]);setTxt('s1',''+Game.score[1]);const cl=Math.max(0,Math.ceil(Game.phase==='countdown'?Game.phaseT:Game.clock));
  setTxt('clock',Game.phase==='countdown'?'0:0'+cl:Math.floor(cl/60)+':'+String(cl%60).padStart(2,'0'));const ms=matchState();setTxt('roundno',ms.sudden?'SUDDEN DEATH':(ms.mp[0]||ms.mp[1])?'MATCH POINT':ms.ot?'OVERTIME • WIN BY 2':'ROUND '+Game.round+' • FIRST TO '+TO_WIN);
  $('sb0').classList.toggle('mp',ms.mp[0]&&Game.phase!=='match');$('sb1').classList.toggle('mp',ms.mp[1]&&Game.phase!=='match');$('roundno').classList.toggle('gold',ms.ot||ms.mp[0]||ms.mp[1]);
  const buy=Game.phase==='countdown'&&me.alive;document.body.classList.toggle('buy',buy);if(buy){setTxt('lotime',Math.ceil(Game.phaseT)+'s');for(const el of document.querySelectorAll('#loadout [data-p]'))el.classList.toggle('on',+el.dataset.p===me.primary);}
  document.body.classList.toggle('sniper',ITEMS[me.slot].id==='lance');setTxt('slot1lbl','1 '+ITEMS[me.primary].name);
  setTxt('hp',''+Math.ceil(me.hp));setTxt('sh',''+Math.ceil(me.shield));setW('hpb',me.hp);setW('shb',me.shield*2);
  $('hpbox').classList.toggle('low',me.hp<=30);
  setTxt('botstat',`${TEAMS[1].name}  ${Math.ceil(bot.hp)} HP  •  ${Math.ceil(bot.shield)} SH`);
  setTxt('itemname',it.full);
  if(it.cells){setTxt('ammo',''+me.ammo[me.slot]);setTxt('ammomax','/ '+it.cells);
    if(me.recharge>0){setW('cellb',(1-me.recharge/it.recharge)*100);setTxt('status','RECHARGING');}else{setW('cellb',me.ammo[me.slot]/it.cells*100);setTxt('status',me.swapT>0?'EQUIPPING':me.ammo[me.slot]===0?'EMPTY • PRESS R':me.ammo[me.slot]<=Math.ceil(it.cells*.25)?'LOW ENERGY':'READY');}}
  else{setTxt('ammo',''+me.dash);setTxt('ammomax','/ 2 CHARGES');setW('cellb',me.dash>=2?100:(me.dash*50+(1-me.dashTimer/ITEMS[3].chargeTime)*50));setTxt('status',me.swapT>0?'EQUIPPING':me.dash>0?'CLICK TO DASH':'CHARGING');}
  $('equipbox').classList.toggle('charging',me.recharge>0);
  for(const el of document.querySelectorAll('#slots span'))el.classList.toggle('on',+el.dataset.s===slotIdx(me));
  const fe=Game.feed.map(f=>`<div class="${f.k===0?'you':'bot'}"><b>${TEAMS[f.k].name}</b> <i>${f.item}${f.head?' ◎':''}</i> <b>${TEAMS[f.v].name}</b></div>`).join('');
  if(UI.cache.feed!==fe){UI.cache.feed=fe;$('feed').innerHTML=fe;}
  if(bannerT>0){bannerT-=dt;if(bannerT<=0)$('banner').className='';}
  UI.fpsN++;UI.fpsT+=dt;if(UI.fpsT>.5){UI.fps=Math.round(UI.fpsN/UI.fpsT);UI.fpsN=0;UI.fpsT=0;setTxt('fps',UI.fps+' FPS');}}
function drawOverlay(dt){const c=$('ov'),x=c.getContext('2d'),W=c.width,H=c.height,s=W/1280*1.15,me=Game.fighters[0];x.clearRect(0,0,W,H);
  if(UI.paused&&!TEST)return;
  // hurt flash + low hp vignette
  UI.flash=Math.max(0,UI.flash-dt);const low=me.alive?clamp((40-me.hp)/40,0,1)*.5:0,vig=UI.flash*.9+low;
  if(vig>0){const g=x.createRadialGradient(W/2,H/2,H*.3,W/2,H/2,H*.85);g.addColorStop(0,'rgba(200,20,30,0)');g.addColorStop(1,`rgba(200,20,30,${vig*.55})`);x.fillStyle=g;x.fillRect(0,0,W,H);}
  // damage direction indicators
  UI.dmgInd=UI.dmgInd.filter(d=>(d.t-=dt)>0);for(const d of UI.dmgInd){const ang=wrapA(Math.atan2(-(d.x-me.x),-(d.z-me.z))-me.yaw);const a=-ang;
    x.save();x.translate(W/2,H/2);x.rotate(a);x.strokeStyle=`rgba(255,60,70,${Math.min(1,d.t)})`;x.lineWidth=7*s;x.beginPath();x.arc(0,0,120*s,-Math.PI/2-.32,-Math.PI/2+.32);x.stroke();x.restore();}
  if(!me.alive||Game.phase==='match')return;
  // crosshair
  const ty=Math.tan(CAM.vfov/2),dyn=SETTINGS.xdyn?Math.min(40,spreadOf(me)/ty*(H/2)/s*.8):0;
  if(me.ads>.5){const a=clamp((me.ads-.5)*2,0,1),r=Math.min(W,H)*.46;x.save();x.globalAlpha=a;x.fillStyle='#000';x.beginPath();x.rect(0,0,W,H);x.arc(W/2,H/2,r,0,TAU,true);x.fill();
    const g=x.createRadialGradient(W/2,H/2,r*.7,W/2,H/2,r);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.75)');x.fillStyle=g;x.beginPath();x.arc(W/2,H/2,r,0,TAU);x.fill();
    x.strokeStyle='rgba(10,10,10,.9)';x.lineWidth=2*s;x.beginPath();x.moveTo(W/2-r,H/2);x.lineTo(W/2-6*s,H/2);x.moveTo(W/2+6*s,H/2);x.lineTo(W/2+r,H/2);x.moveTo(W/2,H/2-r);x.lineTo(W/2,H/2-6*s);x.moveTo(W/2,H/2+6*s);x.lineTo(W/2,H/2+r);x.stroke();
    x.fillStyle=SETTINGS.xc;x.beginPath();x.arc(W/2,H/2,2.2*s,0,TAU);x.fill();x.restore();}
  else drawCrosshair(x,Math.round(W/2),Math.round(H/2),s,dyn);
  // hit marker
  if(UI.hit.t>0){UI.hit.t-=dt;const a=Math.min(1,UI.hit.t/.15),k=UI.hit.kind,col=k==='kill'?'255,70,80':k==='head'?'255,214,90':'255,255,255',L=(k==='kill'?12:8)*s,G0=(k==='kill'?8:6)*s;
    x.strokeStyle=`rgba(${col},${a})`;x.lineWidth=(k==='kill'?3:2)*s;x.beginPath();for(const[dx,dy]of[[-1,-1],[1,-1],[-1,1],[1,1]]){x.moveTo(W/2+dx*G0,H/2+dy*G0);x.lineTo(W/2+dx*(G0+L),H/2+dy*(G0+L));}x.stroke();}
  // pops
  UI.pops=UI.pops.filter(p=>(p.t-=dt)>0);let y=H/2+60*s;x.textAlign='center';
  for(const p of UI.pops){const a=Math.min(1,p.t/.3);x.font=`${p.big?800:700} ${(p.big?26:15)*s}px "Segoe UI",system-ui,sans-serif`;x.fillStyle=p.big?`rgba(255,80,90,${a})`:p.head?`rgba(255,214,90,${a})`:`rgba(255,255,255,${a})`;
    x.fillText(p.txt,W/2,y);y+=(p.big?32:20)*s;}}

/* ---- boot + loop ---- */
let lastSim=0,lastFrame=0,acc=0;
function stepSim(now){let dt=Math.min(.1,now-lastSim||.016);lastSim=now;
  const online=Game.mode==='online';
  if(Game.phase!=='menu'&&(online||!UI.paused||TEST)){if(!document.hidden)applyTouchLook(dt);acc+=dt;const step=1/120;let n=0;const idle=(UI.paused&&!TEST)||document.hidden;
    while(acc>=step&&n<12){simulate(step,idle?{...NO_INPUT,yaw:INPUT.yaw,pitch:INPUT.pitch}:playerInput());consumeEdges();acc-=step;n++;}if(n>=12)acc=0;}
  handleEvents();}
function frame(t){const now=t/1000;const dt=Math.min(.1,now-lastFrame||.016);lastFrame=now;
  try{resize();stepSim(performance.now()/1000);updateHUD(dt);renderFrame(dt,now);drawOverlay(dt);}
  catch(err){console.error(err);showError(err);return;}
  requestAnimationFrame(frame);}
// Browsers pause requestAnimationFrame in background tabs. In an online match the simulation must keep
// running (the host owns the round clock), so a worker-driven ticker takes over while the tab is hidden.
function startBgTicker(){try{const w=new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),16)'],{type:'text/javascript'})));
  w.onmessage=()=>{if(document.hidden&&Game.mode==='online'){try{stepSim(performance.now()/1000);}catch(e){console.error(e);}}};}catch(e){}}
function showError(err){const e=$('err');e.style.display='block';e.textContent='Something went wrong: '+(err&&err.message||err);}
function boot(){try{R=new Renderer($('gl'));}catch(e){showError(e);return;}
  buildTextures(R);buildMap();buildModels();AI.init();computeLVP();
  Game.fighters=[makeFighter(0),makeFighter(1)];AI.reset();
  rebuildCodemap();bindCaptureListeners();bindInput();buildSettings();applySettings();buildBinds();$('editlayout2').onclick=openEditor;$('editlayout3').onclick=openEditor;
  $('play').onclick=startOrResume;$('restart').onclick=()=>{if(Game.mode==='online'){if(NET.role==='host')NET.startMatch();else NET.leave();return;}resetMatch();INPUT.yaw=Game.fighters[0].yaw;INPUT.pitch=0;requestLock();if(TEST)showMenu(false);};
  $('restart2').onclick=()=>{if(Game.mode==='online')return;resetMatch();INPUT.yaw=Game.fighters[0].yaw;INPUT.pitch=0;$('ov').focus();};
  $('full').onclick=()=>{const st=$('stage');if(document.fullscreenElement)document.exitFullscreen();else st.requestFullscreen().catch(()=>{});};
  for(const b of document.querySelectorAll('.tabs button'))b.onclick=()=>{for(const o of document.querySelectorAll('.tabs button'))o.classList.toggle('on',o===b);for(const p of document.querySelectorAll('.tab'))p.classList.toggle('show',p.id===b.dataset.t);};
  window.addEventListener('resize',resize);if(window.ResizeObserver)new ResizeObserver(resize).observe($('stage'));
  initTouch();bindCal();
  const lp=$('lopick');lp.innerHTML=PRIMARIES.map(id=>`<button data-p="${id}"><b>${ITEMS[id].name}</b><span>${ITEMS[id].role.split(' • ')[0]}</span></button>`).join('');
  const markLo=()=>{for(const b of lp.querySelectorAll('button'))b.classList.toggle('on',+b.dataset.p===+SETTINGS.primary);$('lorole').textContent=ITEMS[SETTINGS.primary].role;};markLo();
  lp.onclick=e=>{const b=e.target.closest('button');if(!b)return;SETTINGS.primary=+b.dataset.p;saveSettings();markLo();const me=Game.fighters[0];if(me&&Game.phase==='countdown')setPrimary(me,+b.dataset.p);};
  $('loadout').addEventListener('pointerdown',e=>{const b=e.target.closest('[data-p]');if(b&&Game.phase==='countdown'){e.preventDefault();e.stopPropagation();cycleLoadout(Game.fighters[0],+b.dataset.p);markLo();}});
  UI.markLo=markLo;
  $('host').onclick=()=>NET.host();$('join').onclick=()=>NET.join($('joincode').value);$('joincode').addEventListener('keydown',e=>{if(e.key==='Enter')NET.join($('joincode').value);});
  $('leave').onclick=()=>NET.leave();$('copylink').onclick=()=>{const u=NET.inviteLink();try{navigator.clipboard.writeText(u);}catch(e){}$('copylink').textContent='Link copied!';setTimeout(()=>$('copylink').textContent='Copy invite link',1500);};
  NET.ui();CLOUD.on(renderSocial);CLOUD.on(()=>{if($('t-career').classList.contains('show')&&!CAREER.viewUid)renderCareer();});renderSocial();CLOUD.init().then(renderSocial);
  $('acct').onclick=()=>{if(document.pointerLockElement)document.exitPointerLock();showMenu(true);openTab('t-friends');};
  for(const b of document.querySelectorAll('.tabs button'))b.addEventListener('click',()=>{if(b.dataset.t==='t-career')renderCareer();if(b.dataset.t==='t-friends')renderSocial();});
  const iceP=(location.search.match(/[?&]ice=([A-Za-z0-9+/_-]+)/)||[])[1];if(iceP){try{NET.extraIce=JSON.parse(decodeURIComponent(escape(atob(iceP.replace(/-/g,'+').replace(/_/g,'/')))));}catch(e){}}
  $('diagbtn').onclick=()=>NET.diagnose();
  const rm=(location.search.match(/[?&]room=([A-Za-z0-9]{6})/)||[])[1];if(rm){$('joincode').value=rm.toUpperCase();document.querySelector('.tabs button[data-t="t-online"]').click();NET.join(rm);}
  showMenu(true);$('loading').style.display='none';
  window.CLUTCH={Game,MAP,AI,INPUT,SETTINGS,simulate,resetMatch,playerInput,consumeEdges,CAM,R,NET,TOUCH,CLOUD,CAREER};
  startBgTicker();requestAnimationFrame(frame);}
window.addEventListener('load',boot);
