/* ================= MOBILE TOUCH CONTROLS + AIM ASSIST ================= */
const TOUCH={on:false,ads:false,joy:null,look:null,fireIds:new Set(),crouch:false,mx:0,my:0,dx:0,dy:0,prevTY:null,prevTP:null,assistK:0};
const ASSIST={off:null,low:{slow:.25,pull:1.6,track:.3},medium:{slow:.4,pull:2.8,track:.5},high:{slow:.55,pull:4.2,track:.7}};
function initTouch(){const forced=/[?&]touch/.test(location.search);
  TOUCH.on=forced||matchMedia('(pointer: coarse)').matches||(navigator.maxTouchPoints>0&&!matchMedia('(pointer: fine)').matches);
  document.body.classList.toggle('touch',TOUCH.on);if(!TOUCH.on)return;
  try{if(!localStorage.getItem('clutch.touchInit')){SETTINGS.scale=.75;SETTINGS.shadows='low';localStorage.setItem('clutch.touchInit','1');}}catch(e){}
  const L=$('touch'),base=$('tbase'),knob=$('tknob'),R0=58;
  const rect=()=>$('stage').getBoundingClientRect();
  L.addEventListener('pointerdown',e=>{e.preventDefault();SFX.init();if(document.body.classList.contains('buy')){const lo=document.elementsFromPoint(e.clientX,e.clientY).find(el=>el.dataset&&el.dataset.p);if(lo){cycleLoadout(Game.fighters[0],+lo.dataset.p);UI.markLo&&UI.markLo();return;}}const r=rect(),x=e.clientX-r.left,y=e.clientY-r.top,btn=e.target.closest('[data-b]'),b=btn&&btn.dataset.b;
    if(b){btn.classList.add('down');switch(b){
      case'fire':case'fireL':INPUT.fire=true;INPUT.firePressed=true;TOUCH.fireIds.add(e.pointerId);if(!TOUCH.look)TOUCH.look={id:e.pointerId,x:e.clientX,y:e.clientY};break;
      case'jump':INPUT.jumpPressed=true;break;case'crouch':TOUCH.crouch=!TOUCH.crouch;btn.classList.toggle('on',TOUCH.crouch);break;
      case'reload':INPUT.recharge=true;break;case'swap':INPUT.slot=(slotIdx(Game.fighters[0])%3)+1;break;case'ads':TOUCH.ads=!TOUCH.ads;btn.classList.toggle('on',TOUCH.ads);break;case'pause':showMenu(true);break;}
      btn._pid=e.pointerId;return;}
    if(x<r.width*.42&&!TOUCH.joy){TOUCH.joy={id:e.pointerId,x0:e.clientX,y0:e.clientY};base.style.left=x+'px';base.style.top=y+'px';base.classList.add('show');knob.style.transform='translate(-50%,-50%)';}
    else if(!TOUCH.look)TOUCH.look={id:e.pointerId,x:e.clientX,y:e.clientY};},{passive:false});
  window.addEventListener('pointermove',e=>{if(TOUCH.joy&&e.pointerId===TOUCH.joy.id){let dx=e.clientX-TOUCH.joy.x0,dy=e.clientY-TOUCH.joy.y0;const l=Math.hypot(dx,dy);if(l>R0){dx*=R0/l;dy*=R0/l;}
      TOUCH.mx=dx/R0;TOUCH.my=dy/R0;knob.style.transform=`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px))`;}
    if(TOUCH.look&&e.pointerId===TOUCH.look.id){TOUCH.dx+=e.clientX-TOUCH.look.x;TOUCH.dy+=e.clientY-TOUCH.look.y;TOUCH.look.x=e.clientX;TOUCH.look.y=e.clientY;}},{passive:true});
  const up=e=>{if(TOUCH.joy&&e.pointerId===TOUCH.joy.id){TOUCH.joy=null;TOUCH.mx=TOUCH.my=0;base.classList.remove('show');}
    if(TOUCH.look&&e.pointerId===TOUCH.look.id)TOUCH.look=null;
    if(TOUCH.fireIds.delete(e.pointerId)&&!TOUCH.fireIds.size)INPUT.fire=false;
    for(const b of L.querySelectorAll('.down'))if(b._pid===e.pointerId)b.classList.remove('down');};
  window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up);
  L.addEventListener('contextmenu',e=>e.preventDefault());}
function touchMove(){if(!TOUCH.on)return null;const m=Math.hypot(TOUCH.mx,TOUCH.my);if(m<.12)return{f:0,s:0,walk:false};return{f:-TOUCH.my,s:TOUCH.mx,walk:m<.55};}
// Aim assist (touch only): slowdown near a visible target, gentle pull while you are moving or aiming, and target tracking.
function aimAssist(dt){const out={slow:1};const S=ASSIST[SETTINGS.aim];TOUCH.assistK=0;
  if(!TOUCH.on||!S||UI.paused||Game.phase!=='live')return out;const me=Game.fighters[0],o=Game.fighters[1];if(!me.alive||!o||!o.alive){TOUCH.prevTY=null;return out;}
  const eye=[me.x,me.y+eyeH(me),me.z],hb=hitboxes(o),t=V.lerp(hb.body.a,hb.body.b,.62);
  const d=V.sub(t,eye),h=Math.hypot(d[0],d[2]),dist=Math.hypot(h,d[1]);if(dist>45)return out;
  const ty=Math.atan2(-d[0],-d[2]),tp=Math.atan2(d[1],h),dyaw=wrapA(ty-INPUT.yaw),dp=tp-INPUT.pitch,ang=Math.hypot(dyaw*Math.cos(INPUT.pitch),dp);
  const cone=Math.atan2(1.0,dist)+.03;
  if(ang>cone||!(losClear(eye,t)||losClear(eye,hb.head.c))){TOUCH.prevTY=null;return out;}
  const k=1-ang/cone;TOUCH.assistK=k;out.slow=1-S.slow*k;
  const active=Math.hypot(TOUCH.mx,TOUCH.my)>.12||!!TOUCH.look||INPUT.fire;
  if(active){const a=Math.min(1,S.pull*dt*(.4+.6*k));INPUT.yaw+=dyaw*a;INPUT.pitch+=dp*a*.6;
    if(TOUCH.prevTY!==null){INPUT.yaw+=wrapA(ty-TOUCH.prevTY)*S.track;INPUT.pitch+=(tp-TOUCH.prevTP)*S.track*.5;}}
  TOUCH.prevTY=ty;TOUCH.prevTP=tp;return out;}
function applyTouchLook(dt){if(!TOUCH.on)return;const as=aimAssist(dt);const k=(+SETTINGS.touchSens||1)*.0055*as.slow*adsScale();if(TOUCH.ads&&ITEMS[Game.fighters[0].slot].id!=='lance'){TOUCH.ads=false;const b=document.querySelector('[data-b=ads]');b&&b.classList.remove('on');}
  INPUT.yaw-=TOUCH.dx*k;INPUT.pitch=clamp(INPUT.pitch-TOUCH.dy*k,-1.45,1.45);TOUCH.dx=TOUCH.dy=0;}
