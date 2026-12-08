/* ================= GAMEPLAY ================= */
const ITEMS={
  1:{id:'rifle',name:'VANTA',full:'VANTA PULSE RIFLE',role:'Rifle • all-rounder',pen:1.6,cells:25,rate:.1,auto:true,recharge:2.0,equip:.6,speed:5.0,
     dmg:{head:[160,148,136],body:[40,35,30],leg:[34,29,25]},sp:{move:.04,walk:.006,air:.13,crouch:.75,bloom:.0045,bloomMax:.032}},
  2:{id:'pistol',name:'SPARK',full:'SPARK SIDEARM',pen:.7,cells:12,rate:.16,auto:false,recharge:1.5,equip:.38,speed:5.4,
     dmg:{head:[78,66,55],body:[26,22,18],leg:[22,19,16]},sp:{move:.026,walk:.004,air:.09,crouch:.8,bloom:.007,bloomMax:.022}},
  3:{id:'glide',name:'GLIDE',full:'GLIDE THRUSTER',equip:.25,speed:5.9,charges:2,chargeTime:4},
  4:{id:'lance',name:'LANCE',full:'LANCE MARKSMAN',role:'Marksman • one-shot body, right-click scope',pen:3.6,cells:5,rate:1.35,auto:false,recharge:3.0,equip:.95,speed:4.6,kick:1.6,
     dmg:{head:[255,255,255],body:[150,150,150],leg:[120,120,120]},sp:{move:.11,walk:.03,air:.2,crouch:.9,bloom:0,bloomMax:0}},
  5:{id:'scatter',name:'SCATTER',full:'SCATTER PUMP SHOTGUN',role:'Shotgun • 8 pellets, deadly up close',pen:.35,cells:6,rate:.9,auto:false,recharge:2.4,equip:.55,speed:5.2,kick:1.4,pellets:8,cone:.06,bands:[8,16],
     dmg:{head:[38,18,6],body:[19,9,3],leg:[15,7,2]},sp:{move:.015,walk:.004,air:.04,crouch:1,bloom:0,bloomMax:0}},
  6:{id:'wasp',name:'WASP',full:'WASP SMG',role:'SMG • fast, accurate on the move',pen:.9,cells:30,rate:.067,auto:true,recharge:1.9,equip:.45,speed:5.4,kick:.6,
     dmg:{head:[78,64,52],body:[27,23,19],leg:[22,19,16]},sp:{move:.018,walk:.004,air:.07,crouch:.85,bloom:.006,bloomMax:.04}},
};
const PRIMARIES=[1,6,5,4];
function fullAmmo(){const a={};for(const k in ITEMS)if(ITEMS[k].cells)a[k]=ITEMS[k].cells;return a;}
function setPrimary(p,id){if(!PRIMARIES.includes(id)||p.primary===id)return;const holding=p.slot===p.primary;p.primary=id;p.ammo[id]=ITEMS[id].cells;
  if(holding){p.slot=id;p.swapT=ITEMS[id].equip;p.recharge=0;p.shots=0;emit({type:'equip',p});}}
// match rules: first to 13; at 12-12 overtime (win by two); 15-15 -> sudden death
function matchWinner(sc){const[a,b]=sc;if(a<12||b<12)return a>=13?0:b>=13?1:-1;if(Math.max(a,b)>=16)return a>b?0:1;return Math.abs(a-b)>=2?(a>b?0:1):-1;}
function matchState(sc=Game.score){const ot=sc[0]>=12&&sc[1]>=12,sudden=sc[0]===15&&sc[1]===15;
  return{ot,sudden,mp:[0,1].map(t=>{const n=[...sc];n[t]++;return matchWinner(n)===t;})};}
const PHYS={acc:62,counter:85,dec:72,air:16,grav:17,jump:5.25,radius:.3,step:.45,mantle:.38,dash:11.5,dashTime:.2};
const ROUND_TIME=100,TO_WIN=13;
const Game={mode:'bot',fighters:[],score:[0,0],round:1,phase:'menu',phaseT:0,clock:ROUND_TIME,events:[],feed:[],fx:{tracers:[],parts:[],decals:[],lights:[]},winner:-1,time:0,noises:[],roundResult:null};

function makeFighter(team,spawn){const s=MAP.spawns[spawn??team];return{team,x:s.x,y:0,z:s.z,vx:0,vy:0,vz:0,yaw:s.yaw,pitch:0,onGround:true,crouch:0,crouchIn:false,
  hp:100,shield:50,alive:true,deathT:0,slot:1,primary:1,prevSlot:2,swapT:.35,ammo:fullAmmo(),ads:0,recharge:0,fireCD:0,shots:0,lastShot:9,bloom:0,recP:0,recY:0,kick:0,
  dash:2,dashTimer:0,dashT:0,landT:0,coyote:0,jumpBuf:0,walkPh:0,stepAcc:0,flash:0,muzzle3:null,
  stats:Game.fighters[team]?.stats||{kills:0,deaths:0,shots:0,hits:0,heads:0,dmg:0}};}
function resetMatch(){Game.winner=-1;Game.score=[0,0];Game.round=1;Game.feed=[];Game.fighters=[];Game.fighters=[makeFighter(0),makeFighter(1)];
  for(const f of Game.fighters)f.stats={kills:0,deaths:0,shots:0,hits:0,heads:0,dmg:0};startRound();}
function localSpawn(){return Game.mode==='online'&&NET.role==='guest'?1:0;}
function startRound(){const ls=localSpawn();Game.fighters=[makeFighter(0,ls),makeFighter(1,1-ls)];
  for(const f of Game.fighters){const pr=f.team===0?(+SETTINGS.primary||1):(Game.mode==='online'?1:AI.pickPrimary());f.primary=f.slot=PRIMARIES.includes(pr)?pr:1;}
  Game.phase='countdown';Game.phaseT=3.5;Game.clock=ROUND_TIME;Game.roundResult=null;
  const fx=Game.fx;fx.tracers.length=0;fx.parts.length=0;fx.decals.length=0;Game.noises.length=0;if(typeof AI!=='undefined')AI.reset();emit({type:'roundStart'});if(Game.mode==='online'&&NET.role==='host'){NET.send({t:'roundStart',round:Game.round,score:[...Game.score]});NET.sendGame();}}
function emit(e){Game.events.push(e);}

/* ---- collision ---- */
function fH(p){return lerp(1.86,1.3,p.crouch);}
function overlap(x,y,z,h){const r=PHYS.radius;for(const c of MAP.cols)if(x+r>c.x0&&x-r<c.x1&&z+r>c.z0&&z-r<c.z1&&y+h>c.y0+1e-4&&y<c.y1-1e-4)return c;return null;}
function moveH(p,ax,d){if(!d)return;const h=fH(p),nx=p.x+(ax===0?d:0),nz=p.z+(ax===2?d:0);const c=overlap(nx,p.y,nz,h);
  if(!c){p.x=nx;p.z=nz;return;}
  const lim=p.onGround?PHYS.step:PHYS.mantle,top=c.y1;
  if(top>p.y&&top-p.y<=lim&&!overlap(nx,top+.002,nz,h)){p.x=nx;p.z=nz;p.y=top+.002;if(p.vy<0)p.vy=0;return;}
  const r=PHYS.radius,ox=p.x,oz=p.z;
  if(ax===0){p.x=d>0?c.x0-r-1e-4:c.x1+r+1e-4;p.vx=0;}else{p.z=d>0?c.z0-r-1e-4:c.z1+r+1e-4;p.vz=0;}
  if(overlap(p.x,p.y,p.z,h)){p.x=ox;p.z=oz;}}
function canStand(p){return !overlap(p.x,p.y,p.z,1.86);}

/* ---- movement ---- */
function physics(p,inp,dt){
  p.yaw=inp.yaw;p.pitch=clamp(inp.pitch,-1.45,1.45);
  if(inp.crouch)p.crouchIn=true;else if(p.crouchIn&&canStand(p))p.crouchIn=false;
  p.crouch=clamp(p.crouch+(p.crouchIn?1:-1)*dt/.12,0,1);
  const it=ITEMS[p.slot];let sp=it.speed;if(p.ads>.5)sp*=.55;if(inp.walk)sp*=.52;if(p.crouchIn)sp=Math.min(sp,it.speed*.36);if(p.landT>0)sp*=.7;
  let wx,wz;if(inp.wx!==undefined){wx=inp.wx;wz=inp.wz;}else{const f=inp.f||0,s=inp.s||0,sy=Math.sin(p.yaw),cy=Math.cos(p.yaw);wx=-sy*f+cy*s;wz=-cy*f-sy*s;}
  const wl=Math.hypot(wx,wz);if(wl>1e-3){wx/=wl;wz/=wl;}else{wx=wz=0;}
  p.dashT=Math.max(0,p.dashT-dt);p.landT=Math.max(0,p.landT-dt);
  if(p.dashT<=0){
    if(p.onGround){const tx=wx*sp,tz=wz*sp,dx=tx-p.vx,dz=tz-p.vz,dl=Math.hypot(dx,dz);
      const opposing=wl>0&&(p.vx*wx+p.vz*wz)<0;const rate=(wl>0?(opposing?PHYS.counter:PHYS.acc):PHYS.dec)*dt;
      if(dl<=rate){p.vx=tx;p.vz=tz;}else{p.vx+=dx/dl*rate;p.vz+=dz/dl*rate;}}
    else if(wl>0){const before=Math.hypot(p.vx,p.vz);p.vx+=wx*PHYS.air*dt;p.vz+=wz*PHYS.air*dt;const after=Math.hypot(p.vx,p.vz),cap=Math.max(before,sp);if(after>cap){p.vx*=cap/after;p.vz*=cap/after;}}
  }
  if(inp.jump)p.jumpBuf=.13;else p.jumpBuf=Math.max(0,p.jumpBuf-dt);
  p.coyote=p.onGround?.1:Math.max(0,p.coyote-dt);
  if(p.jumpBuf>0&&p.coyote>0&&p.dashT<=0){p.vy=PHYS.jump;p.onGround=false;p.coyote=0;p.jumpBuf=0;emit({type:'jump',p});}
  p.vy=p.dashT>0?Math.max(p.vy,.3):p.vy-PHYS.grav*dt;
  const sub=Math.ceil(Math.max(Math.abs(p.vx),Math.abs(p.vz))*dt/.12)||1;
  for(let k=0;k<sub;k++){moveH(p,0,p.vx*dt/sub);moveH(p,2,p.vz*dt/sub);}
  const h=fH(p),ny=p.y+p.vy*dt,c=overlap(p.x,Math.max(0,ny),p.z,h);const wasAir=!p.onGround,vyIn=p.vy;
  if(ny<=0&&!c){p.y=0;land();}else if(c){if(p.vy<=0){p.y=c.y1+.001;land();}else{p.y=c.y0-h-.001;p.vy=0;}}else{p.y=ny;p.onGround=false;}
  function land(){if(wasAir&&vyIn<-3.2){p.landT=.13;emit({type:'land',p,v:-vyIn});}p.vy=0;p.onGround=true;}
  const hs=Math.hypot(p.vx,p.vz);p.walkPh+=hs*dt/1.45*Math.PI*(p.onGround?1:0);
  if(p.onGround&&hs>3.3){p.stepAcc+=hs*dt;if(p.stepAcc>1.75){p.stepAcc=0;emit({type:'step',p});Game.noises.push({x:p.x,z:p.z,team:p.team,t:Game.time,loud:.6});}}else p.stepAcc=Math.min(p.stepAcc,1.2);
}

/* ---- equipment ---- */
function spreadOf(p){const it=ITEMS[p.slot];if(!it.sp)return 0;const s=it.sp,hs=Math.hypot(p.vx,p.vz);let e=0;
  if(!p.onGround)e+=s.air;else if(hs>3.0)e+=s.move*(hs/5);else if(hs>.6)e+=s.walk*(hs/2.6);
  if(it.id==='lance')e=e*(p.ads>.9?1:1.5)+.045*(1-p.ads);
  e+=p.bloom;if(p.crouch>.5&&p.onGround)e*=s.crouch;return e;}
function equipment(p,inp,dt){const it0=ITEMS[p.slot];
  p.fireCD-=dt;p.swapT=Math.max(0,p.swapT-dt);p.lastShot+=dt;p.kick=damp(p.kick,0,14,dt);p.flash=Math.max(0,p.flash-dt);
  if(p.lastShot>.32){p.shots=0;}
  if(p.lastShot>.12){p.recP=damp(p.recP,0,7,dt);p.recY=damp(p.recY,0,7,dt);p.bloom=damp(p.bloom,0,5,dt);}
  if(p.dash<2){p.dashTimer-=dt;if(p.dashTimer<=0){p.dash++;p.dashTimer=ITEMS[3].chargeTime;emit({type:'dashReady',p});}}
  let want=inp.slot===1?p.primary:inp.slot;if(inp.lastSlot)want=p.prevSlot;
  if(want&&want!==p.slot){p.prevSlot=p.slot;p.slot=want;p.swapT=ITEMS[want].equip;p.recharge=0;p.shots=0;emit({type:'equip',p});}
  const it=ITEMS[p.slot];
  const adsT=(inp.ads&&it.id==='lance'&&p.swapT<=0&&p.recharge<=0&&p.alive)?1:0;p.ads=clamp(p.ads+(adsT?1:-1)*dt/(adsT?.18:.1),0,1);
  if(p.recharge>0){p.recharge-=dt;if(p.recharge<=0){p.recharge=0;p.ammo[p.slot]=it.cells;emit({type:'recharged',p});}}
  if(it.cells){const amm=p.ammo[p.slot];
    if(inp.recharge&&p.recharge<=0&&amm<it.cells&&p.swapT<=0){p.recharge=it.recharge;emit({type:'recharge',p});}
    const trig=it.auto?inp.fire:inp.firePressed;
    if(trig&&p.fireCD<=0&&p.swapT<=0&&p.recharge<=0){if(amm>0)shoot(p);else if(inp.firePressed||!it.auto){p.recharge=it.recharge;emit({type:'empty',p});emit({type:'recharge',p});}}
    if(p.ammo[p.slot]===0&&p.recharge<=0&&p.swapT<=0&&p.fireCD<=0){p.recharge=it.recharge;emit({type:'recharge',p});}
  }else if(it.id==='glide'&&inp.firePressed&&p.swapT<=0&&p.dash>0){
    let dx=inp.wx!==undefined?inp.wx:(-Math.sin(p.yaw)*(inp.f||0)+Math.cos(p.yaw)*(inp.s||0)),dz=inp.wz!==undefined?inp.wz:(-Math.cos(p.yaw)*(inp.f||0)-Math.sin(p.yaw)*(inp.s||0));
    let l=Math.hypot(dx,dz);if(l<.1){dx=-Math.sin(p.yaw);dz=-Math.cos(p.yaw);l=1;}
    p.vx=dx/l*PHYS.dash;p.vz=dz/l*PHYS.dash;p.vy=Math.max(p.vy,1.2);p.dashT=PHYS.dashTime;p.onGround=false;
    if(p.dash===2)p.dashTimer=ITEMS[3].chargeTime;p.dash--;emit({type:'dash',p});}
}
function rayCapsule(o,d,a,b,r,tmax){// approx: closest approach between ray and segment
  const u=d,v=V.sub(b,a),w=V.sub(o,a),A=1,B=V.dot(u,v),Cc=V.dot(v,v),D=V.dot(u,w),E=V.dot(v,w),den=A*Cc-B*B;
  let s,t;if(den<1e-8){s=0;t=Cc>0?E/Cc:0;}else{s=(B*E-Cc*D)/den;t=(A*E-B*D)/den;}
  t=clamp(t,0,1);const q=V.add(a,V.mul(v,t));s=V.dot(V.sub(q,o),u);if(s<0)return null;
  const pc=V.add(o,V.mul(u,s)),dd=V.dist(pc,q);if(dd>r)return null;const tt=s-Math.sqrt(r*r-dd*dd);return tt>0&&tt<tmax?tt:null;}
function rayFighter(o,d,f,tmax){if(!f.alive)return null;const hb=hitboxes(f);let best=null;
  const oc=V.sub(o,hb.head.c),bq=V.dot(oc,d),cq=V.dot(oc,oc)-hb.head.r*hb.head.r,disc=bq*bq-cq;
  if(disc>=0){const t=-bq-Math.sqrt(disc);if(t>0&&t<tmax)best={t,part:'head'};}
  const tb=rayCapsule(o,d,hb.body.a,hb.body.b,hb.body.r,best?best.t:tmax);if(tb!==null&&(!best||tb<best.t))best={t:tb,part:'body'};
  const tl=rayCapsule(o,d,hb.legs.a,hb.legs.b,hb.legs.r,best?best.t:tmax);if(tl!==null&&(!best||tl<best.t))best={t:tl,part:'leg'};
  return best;}
// ---- wall penetration ("wallbangs") ----
// effective thickness = distance travelled inside a collider x material resistance; each item has a penetration budget (metres of wood)
const RESIST={crate:1,stall:1,barrel:1.2,pot:2,balcony:2.5,portico:2.5,column:3,planter:3,lowwall:3,spawnwall:3,fountain:3,arch:3,bldg:3};
function rayBox2(o,d,c){let t0=-1e9,t1=1e9,a0=-1,a1=-1,s0=0,s1=0;const mn=[c.x0,c.y0,c.z0],mx=[c.x1,c.y1,c.z1];
  for(let a=0;a<3;a++){if(Math.abs(d[a])<1e-9){if(o[a]<mn[a]||o[a]>mx[a])return null;continue;}const inv=1/d[a];let ta=(mn[a]-o[a])*inv,tb=(mx[a]-o[a])*inv,sa=-1,sb=1;if(ta>tb){[ta,tb]=[tb,ta];sa=1;sb=-1;}
    if(ta>t0){t0=ta;a0=a;s0=sa;}if(tb<t1){t1=tb;a1=a;s1=sb;}if(t0>t1)return null;}
  if(t1<=0)return null;const n0=[0,0,0],n1=[0,0,0];if(a0>=0)n0[a0]=s0;if(a1>=0)n1[a1]=s1;return{t0:Math.max(0,t0),t1,n0,n1};}
function pierce(o,d,power,tmax){let stop=tmax,stopN=null;if(d[1]<0){const tf=-o[1]/d[1];if(tf<stop){stop=tf;stopN=[0,1,0];}}
  const hits=[];for(const c of MAP.cols){const h=rayBox2(o,d,c);if(h&&h.t0<stop)hits.push({...h,c});}hits.sort((a,b)=>a.t0-b.t0);
  const walls=[];let pw=power;for(const h of hits){if(h.t0>=stop)break;const res=RESIST[h.c.tag]??Infinity,eff=(Math.min(h.t1,stop)-h.t0)*res;
    if(!(eff<pw)||walls.length>=3){stop=h.t0;stopN=h.n0;break;}pw-=eff;walls.push({tIn:h.t0,tOut:h.t1,nIn:h.n0,nOut:h.n1,f:.35+.5*Math.max(0,1-eff/power)});}
  return{stop,stopN,walls};}
function aimDir(yaw,pitch){return[-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)];}
function shoot(p){const it=ITEMS[p.slot];p.ammo[p.slot]--;p.fireCD=it.rate;p.lastShot=0;p.shots++;p.stats.shots++;p.kick=Math.min(1.8,p.kick+(it.kick||1));p.flash=.06;
  const sp=spreadOf(p),eye=[p.x,p.y+eyeH(p),p.z],n=it.pellets||1,online=Game.mode==='online',col=hexRGB(TEAMS[p.team].accent);
  let tot=0,part=null,target=null,hitPos=null,wallbang=false;const shots=[];
  for(let k=0;k<n;k++){const cone=(it.cone||0)+sp,a=Math.random()*TAU,rr=Math.sqrt(Math.random())*cone;
    const d=aimDir(p.yaw+p.recY+Math.cos(a)*rr,p.pitch+p.recP+Math.sin(a)*rr);
    const pr=pierce(eye,d,it.pen||0,150),tw=pr.stop;let best=null;
    for(const o of Game.fighters){if(o===p||!o.alive)continue;const h=rayFighter(eye,d,o,tw);if(h&&(!best||h.t<best.t))best={...h,o};}
    const tEnd=best?best.t:tw,end=V.add(eye,V.mul(d,tEnd)),through=pr.walls.filter(w=>w.tOut<=tEnd+1e-3);
    const wh=!best&&pr.stopN?{n:pr.stopN}:null;shots.push({end,best,wh,through,d,eye});
    if(best){const bd=it.bands||[15,30],band=best.t<bd[0]?0:best.t<bd[1]?1:2;let dm=it.dmg[best.part][band];for(const w of through)dm*=w.f;tot+=dm;if(through.length)wallbang=true;
      if(!part||best.part==='head'||(part==='leg'&&best.part==='body'))part=best.part;target=best.o;hitPos=end;}}
  // recoil + bloom
  const c=p.shots;
  if(it.id==='rifle'){p.recP+=c<3?.0045:c<10?.011:.004;p.recY+=c<7?(Math.random()-.5)*.003:Math.sin(c*.62)*.011;p.recP=Math.min(p.recP,.17);}
  else if(it.id==='wasp'){p.recP+=c<4?.003:.0055;p.recY+=Math.sin(c*.9)*.006;p.recP=Math.min(p.recP,.12);}
  else if(it.id==='scatter'){p.recP+=.045;p.recY+=(Math.random()-.5)*.01;}
  else if(it.id==='lance'){p.recP+=.065;p.recY+=(Math.random()-.5)*.006;}
  else{p.recP+=.016;p.recY+=(Math.random()-.5)*.006;}
  if(p.shots>2&&it.sp.bloom)p.bloom=Math.min(it.sp.bloomMax,p.bloom+it.sp.bloom);
  tot=Math.round(tot);
  if(target){p.stats.hits++;if(part==='head')p.stats.heads++;
    if(online&&NET.role==='guest'){NET.send({t:'hit',part,dmg:tot});emit({type:'hit',p,o:target,part,dmg:tot,pos:hitPos,kill:false,wallbang});}
    else{applyDamage(target,tot,p,part);if(online)NET.send({t:'dmg',dmg:tot,part,x:p.x,z:p.z});emit({type:'hit',p,o:target,part,dmg:tot,pos:hitPos,kill:!target.alive,wallbang});}
    spawnBurst(hitPos,part==='head'?[1,.85,.4]:col,part==='head'?16:10,3.2);}
  const r3=v=>Math.round(v*1000)/1000;
  shots.forEach((q,k)=>{if(!q.best&&q.wh)spawnImpact(q.end,q.wh.n,col,k>0);
    const wb=[];for(const w of q.through){const a=V.add(q.eye,V.mul(q.d,w.tIn)),b=V.add(q.eye,V.mul(q.d,w.tOut));wb.push([...a.map(r3),...w.nIn],[...b.map(r3),...w.nOut]);}
    for(const w of wb)spawnImpact(w.slice(0,3),w.slice(3),col,true);
    emit({type:'shot',p,end:q.end,hit:!!q.best,kind:it.id,quiet:k>0});
    if(online)NET.send({t:'shot',end:q.end.map(r3),hit:!!q.best,kind:it.id,n:!q.best&&q.wh?q.wh.n:null,q:k>0,wb:wb.length?wb:undefined});});
  Game.noises.push({x:p.x,z:p.z,team:p.team,t:Game.time,loud:1.6});}
function applyDamage(o,dmg,src,part){let left=dmg;const sh=Math.min(o.shield,left);o.shield-=sh;left-=sh;o.hp=Math.max(0,o.hp-left);src.stats.dmg+=dmg;
  o.hurtFrom={x:src.x,z:src.z,t:Game.time};emit({type:'hurt',o,src,dmg});
  if(o.hp<=0&&o.alive){o.alive=false;o.deathT=0;o.stats.deaths++;src.stats.kills++;Game.feed.unshift({k:src.team,v:o.team,head:part==='head',item:ITEMS[src.slot].name,t:Game.time});
    Game.feed.length=Math.min(Game.feed.length,5);if(Game.mode==='online')NET.send({t:'kill',killer:src.team===0?'host':'guest',head:part==='head',item:ITEMS[src.slot].name});endRound(src.team,'elim');}}
function endRound(win,why){if(Game.phase!=='live')return;Game.phase='end';Game.phaseT=3.2;if(win>=0)Game.score[win]++;
  Game.roundResult={win,why};const mw=matchWinner(Game.score);if(mw>=0){Game.winner=mw;Game.phaseT=3.4;}emit({type:'roundEnd',win,why});
  if(Game.mode==='online'){NET.send({t:'roundEnd',win:win<0?-1:win===0?'host':'guest',why,score:[...Game.score]});NET.sendGame();}}

/* ---- effects ---- */
function spawnImpact(p,n,col,small){const fx=Game.fx;if(small){fx.decals.push({p:V.add(p,V.mul(n,.004)),n,life:5,max:5,size:.06,col});for(let k=0;k<3;k++)fx.parts.push({p:[...p],v:V.add(V.mul(n,2),[(Math.random()-.5)*2,Math.random()*1.5,(Math.random()-.5)*2]),life:.25,max:.4,size:.02,col,grav:9,streak:true});return;}fx.decals.push({p:V.add(p,V.mul(n,.004)),n,life:6,max:6,size:.11+Math.random()*.04,col});
  for(let k=0;k<9;k++){const v=V.add(V.mul(n,1.5+Math.random()*2.5),[(Math.random()-.5)*3,Math.random()*2,(Math.random()-.5)*3]);
    fx.parts.push({p:[...p],v,life:.25+Math.random()*.3,max:.5,size:.025,col:k<4?[1,1,1]:col,grav:9,streak:true});}
  fx.parts.push({p:V.add(p,V.mul(n,.02)),v:[0,0,0],life:.12,max:.12,size:.35,col,grav:0});
  fx.parts.push({p:V.add(p,V.mul(n,.05)),v:V.mul(n,.4),life:.6,max:.6,size:.18,col:[.55,.5,.45],grav:-.3,smoke:true});}
function spawnBurst(p,col,n,spd){for(let k=0;k<n;k++){const v=[(Math.random()-.5)*spd,(Math.random()-.2)*spd,(Math.random()-.5)*spd];
  Game.fx.parts.push({p:[...p],v,life:.3+Math.random()*.25,max:.55,size:.03,col,grav:6,streak:true});}
  Game.fx.parts.push({p:[...p],v:[0,0,0],life:.14,max:.14,size:.45,col,grav:0});}
function updateFx(dt){const fx=Game.fx;
  fx.tracers=fx.tracers.filter(t=>(t.life-=dt)>0);fx.decals=fx.decals.filter(d=>(d.life-=dt)>0);
  fx.parts=fx.parts.filter(q=>{q.life-=dt;if(q.life<=0)return false;q.v[1]-=q.grav*dt;q.p[0]+=q.v[0]*dt;q.p[1]+=q.v[1]*dt;q.p[2]+=q.v[2]*dt;
    if(q.p[1]<.01&&q.v[1]<0){q.p[1]=.01;q.v[1]*=-.3;q.v[0]*=.6;q.v[2]*=.6;}return true;});
  if(fx.parts.length>900)fx.parts.splice(0,fx.parts.length-900);if(fx.decals.length>120)fx.decals.splice(0,fx.decals.length-120);}

/* ---- main simulation step ---- */
const NO_INPUT={f:0,s:0};
function simulate(dt,playerInput){if(Game.mode==='online')return simulateOnline(dt,playerInput);Game.time+=dt;const me=Game.fighters[0],bot=Game.fighters[1];
  for(const f of Game.fighters)if(!f.alive)f.deathT+=dt;
  if(Game.phase==='countdown'){Game.phaseT-=dt;for(const f of Game.fighters){const inp=f.team===0?{...NO_INPUT,yaw:playerInput.yaw,pitch:playerInput.pitch,crouch:playerInput.crouch}:{...NO_INPUT,yaw:f.yaw,pitch:f.pitch};physics(f,inp,dt);if(f.team===0){if(playerInput.loadout)cycleLoadout(f);equipment(f,{slot:playerInput.slot,lastSlot:playerInput.lastSlot},dt);}else f.swapT=Math.max(0,f.swapT-dt);}
    if(Game.phaseT<=0){Game.phase='live';emit({type:'go'});}}
  else if(Game.phase==='live'){Game.clock-=dt;
    const binp=AI.think(bot,me,dt);
    for(const[f,inp]of[[me,playerInput],[bot,binp]]){if(!f.alive){physics(f,{...NO_INPUT,yaw:f.yaw,pitch:f.pitch},dt);continue;}physics(f,inp,dt);if(Game.phase==='live')equipment(f,inp,dt);}
    if(Game.phase==='live'&&Game.clock<=0){Game.clock=0;const a=me.hp+me.shield,b=bot.hp+bot.shield;endRound(a>b?0:b>a?1:-1,'time');}}
  else if(Game.phase==='end'){Game.phaseT-=dt;for(const f of Game.fighters){physics(f,{...NO_INPUT,yaw:f.yaw,pitch:f.pitch},dt);f.kick=damp(f.kick,0,14,dt);}
    if(Game.phaseT<=0){if(Game.winner>=0){Game.phase='match';emit({type:'match',win:Game.winner});}else{Game.round++;startRound();}}}
  Game.noises=Game.noises.filter(n=>Game.time-n.t<3);
  updateFx(dt);}

function cycleLoadout(p,id){const i=PRIMARIES.indexOf(p.primary);const nx=id||PRIMARIES[(i+1)%PRIMARIES.length];SETTINGS.primary=nx;saveSettings();setPrimary(p,nx);emit({type:'loadout',p});}
