/* ================= MOBILE / TABLET TOUCH CONTROLS + LAYOUT EDITOR + AIM ASSIST ================= */
const TOUCH={on:false,ads:false,joy:null,look:null,fireIds:new Set(),crouch:false,mx:0,my:0,dx:0,dy:0,prevTY:null,prevTP:null,assistK:0,editing:false,sel:null,drag:null};
const ASSIST={off:null,low:{slow:.25,pull:1.6,track:.3},medium:{slow:.4,pull:2.8,track:.5},high:{slow:.55,pull:4.2,track:.7}};
// default layout: centre position (fraction of the screen) and size (fraction of the shorter screen side)
const TBTN={fire:{x:.88,y:.64,s:.25,label:'FIRE'},fireL:{x:.08,y:.34,s:.16,label:'FIRE'},jump:{x:.94,y:.86,s:.16,label:'JUMP'},crouch:{x:.81,y:.88,s:.16,label:'CROUCH'},
  reload:{x:.76,y:.62,s:.13,label:'R'},swap:{x:.95,y:.38,s:.14,label:'SWAP'},ads:{x:.77,y:.42,s:.15,label:'SCOPE'},pause:{x:.5,y:.93,s:.1,label:'II'},joy:{x:.15,y:.7,s:.32,label:''}};
function tl(n){const L=SETTINGS.touchLayout&&SETTINGS.touchLayout[n];return{...TBTN[n],...(L||{})};}
function setTouch(on){on=!!on&&SETTINGS.touchMode!=='off';if(SETTINGS.touchMode==='on')on=true;if(TOUCH.on===on)return;TOUCH.on=on;document.body.classList.toggle('touch',on);
  if(on){try{if(!localStorage.getItem('clutch.touchInit')){SETTINGS.scale=.75;SETTINGS.shadows='low';localStorage.setItem('clutch.touchInit','1');saveSettings();if(typeof buildSettings==='function'){buildSettings();applySettings();}}}catch(e){}}
  if(typeof showMenu==='function'&&$('menu'))showMenu(UI.paused);}
function detectTouch(){const forced=/[?&]touch/.test(location.search);
  return forced||matchMedia('(pointer: coarse)').matches||(navigator.maxTouchPoints>0&&!matchMedia('(pointer: fine)').matches)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);}
function layoutTouch(){const st=$('stage'),r=st.getBoundingClientRect(),m=Math.min(r.width,r.height)||1;$('touch').style.setProperty('--tm',m+'px');
  $('touch').style.setProperty('--ta',SETTINGS.touchAlpha??.85);
  for(const n in TBTN){const el=n==='joy'?$('tbase'):$('touch').querySelector(`[data-b="${n}"]`);if(!el)continue;const L=tl(n);
    if(n==='joy'&&SETTINGS.joyMode!=='fixed'&&!TOUCH.editing){el.style.width=el.style.height=`calc(var(--tm) * ${L.s})`;continue;}
    el.style.left=(L.x*100)+'%';el.style.top=(L.y*100)+'%';el.style.width=el.style.height=`calc(var(--tm) * ${L.s})`;}
  $('tbase').classList.toggle('fixed',SETTINGS.joyMode==='fixed'||TOUCH.editing);}
function initTouch(){
  const L=$('touch');L.innerHTML='<div id="tbase"><div id="tknob"></div></div>'+Object.keys(TBTN).filter(n=>n!=='joy').map(n=>`<button class="tb t${n}" data-b="${n}">${TBTN[n].label}</button>`).join('');
  setTouch(detectTouch()||SETTINGS.touchMode==='on');
  // switch to touch the moment anyone touches the screen (iPads with keyboard cases report as a Mac)
  window.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&!TOUCH.on&&SETTINGS.touchMode!=='off')setTouch(true);},true);
  window.addEventListener('touchstart',()=>{if(!TOUCH.on&&SETTINGS.touchMode!=='off')setTouch(true);},{capture:true,passive:true});
  document.addEventListener('gesturestart',e=>e.preventDefault());
  const base=$('tbase'),knob=$('tknob');
  const rect=()=>$('stage').getBoundingClientRect();
  L.addEventListener('pointerdown',e=>{e.preventDefault();SFX.init();const r=rect(),x=e.clientX-r.left,y=e.clientY-r.top,btn=e.target.closest('[data-b]'),b=btn&&btn.dataset.b;
    if(TOUCH.editing){const el=btn||(e.target.closest('#tbase')?base:null);if(!el)return;const n=btn?b:'joy';editSelect(n);
      const L0=tl(n);TOUCH.drag={id:e.pointerId,n,ox:L0.x-x/r.width,oy:L0.y-y/r.height};return;}
    if(document.body.classList.contains('buy')){const lo=document.elementsFromPoint(e.clientX,e.clientY).find(el=>el.dataset&&el.dataset.p);if(lo){cycleLoadout(Game.fighters[0],+lo.dataset.p);UI.markLo&&UI.markLo();return;}}
    if(b){btn.classList.add('down');switch(b){
      case'fire':case'fireL':INPUT.fire=true;INPUT.firePressed=true;TOUCH.fireIds.add(e.pointerId);if(!TOUCH.look)TOUCH.look={id:e.pointerId,x:e.clientX,y:e.clientY};break;
      case'jump':INPUT.jumpPressed=true;break;case'crouch':TOUCH.crouch=!TOUCH.crouch;btn.classList.toggle('on',TOUCH.crouch);break;
      case'reload':INPUT.recharge=true;break;case'swap':INPUT.slot=(slotIdx(Game.fighters[0])%3)+1;break;case'ads':TOUCH.ads=!TOUCH.ads;btn.classList.toggle('on',TOUCH.ads);break;
      case'pause':showMenu(true);break;}
      btn._pid=e.pointerId;return;}
    const J=tl('joy'),fixed=SETTINGS.joyMode==='fixed',jx=J.x*r.width,jy=J.y*r.height,jr=Math.min(r.width,r.height)*J.s/2;
    const inJoy=fixed?Math.hypot(x-jx,y-jy)<jr*1.6||x<r.width*.4:x<r.width*.42;
    if(inJoy&&!TOUCH.joy){const cx=fixed?jx:x,cy=fixed?jy:y;TOUCH.joy={id:e.pointerId,x0:cx+r.left,y0:cy+r.top,R:jr*.75};
      if(!fixed){base.style.left=cx+'px';base.style.top=cy+'px';}base.classList.add('show');TOUCH.moveJoy(e.clientX,e.clientY);}
    else if(!TOUCH.look)TOUCH.look={id:e.pointerId,x:e.clientX,y:e.clientY};},{passive:false});
  TOUCH.moveJoy=(cx,cy)=>{const J=TOUCH.joy;let dx=cx-J.x0,dy=cy-J.y0;const l=Math.hypot(dx,dy);if(l>J.R){dx*=J.R/l;dy*=J.R/l;}
    TOUCH.mx=dx/J.R;TOUCH.my=dy/J.R;knob.style.transform=`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px))`;};
  window.addEventListener('pointermove',e=>{
    if(TOUCH.drag&&e.pointerId===TOUCH.drag.id){const r=rect(),d=TOUCH.drag;editSet(d.n,{x:clamp((e.clientX-r.left)/r.width+d.ox,.03,.97),y:clamp((e.clientY-r.top)/r.height+d.oy,.04,.96)});return;}
    if(TOUCH.joy&&e.pointerId===TOUCH.joy.id)TOUCH.moveJoy(e.clientX,e.clientY);
    if(TOUCH.look&&e.pointerId===TOUCH.look.id){TOUCH.dx+=e.clientX-TOUCH.look.x;TOUCH.dy+=e.clientY-TOUCH.look.y;TOUCH.look.x=e.clientX;TOUCH.look.y=e.clientY;}},{passive:true});
  const up=e=>{if(TOUCH.drag&&e.pointerId===TOUCH.drag.id){TOUCH.drag=null;saveSettings();}
    if(TOUCH.joy&&e.pointerId===TOUCH.joy.id){TOUCH.joy=null;TOUCH.mx=TOUCH.my=0;knob.style.transform='translate(-50%,-50%)';if(SETTINGS.joyMode!=='fixed')base.classList.remove('show');}
    if(TOUCH.look&&e.pointerId===TOUCH.look.id)TOUCH.look=null;
    if(TOUCH.fireIds.delete(e.pointerId)&&!TOUCH.fireIds.size)INPUT.fire=false;
    for(const b of L.querySelectorAll('.down'))if(b._pid===e.pointerId)b.classList.remove('down');};
  window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up);
  L.addEventListener('contextmenu',e=>e.preventDefault());
  // editor toolbar
  $('te-size').oninput=e=>{if(TOUCH.sel)editSet(TOUCH.sel,{s:+e.target.value});};$('te-size').onchange=()=>saveSettings();
  $('te-alpha').oninput=e=>{SETTINGS.touchAlpha=+e.target.value;layoutTouch();};$('te-alpha').onchange=()=>saveSettings();
  $('te-joy').onclick=()=>{SETTINGS.joyMode=SETTINGS.joyMode==='fixed'?'float':'fixed';saveSettings();editUI();layoutTouch();};
  $('te-reset').onclick=()=>{SETTINGS.touchLayout={};SETTINGS.touchAlpha=.85;SETTINGS.joyMode='float';saveSettings();editSelect('fire');layoutTouch();};
  $('te-done').onclick=closeEditor;
  layoutTouch();}
function editSet(n,o){SETTINGS.touchLayout=SETTINGS.touchLayout||{};SETTINGS.touchLayout[n]={...(SETTINGS.touchLayout[n]||{}),...o};layoutTouch();}
function editSelect(n){TOUCH.sel=n;for(const el of document.querySelectorAll('#touch .sel'))el.classList.remove('sel');(n==='joy'?$('tbase'):document.querySelector(`#touch [data-b="${n}"]`)).classList.add('sel');editUI();}
function editUI(){const n=TOUCH.sel;$('te-name').textContent=n==='joy'?'JOYSTICK':(TBTN[n].label==='R'?'RECHARGE':TBTN[n].label==='II'?'PAUSE':n==='fireL'?'LEFT FIRE':TBTN[n].label);
  $('te-size').value=tl(n).s;$('te-alpha').value=SETTINGS.touchAlpha??.85;$('te-joy').textContent='Joystick: '+(SETTINGS.joyMode==='fixed'?'Fixed':'Floating');}
function openEditor(){TOUCH.editing=true;document.body.classList.add('editing');$('menu').classList.remove('show');editSelect('fire');layoutTouch();
  try{if(TOUCH.on&&!document.fullscreenElement){const st=$('stage');(st.requestFullscreen||st.webkitRequestFullscreen).call(st);}}catch(e){}}
function closeEditor(){TOUCH.editing=false;TOUCH.drag=null;document.body.classList.remove('editing');for(const el of document.querySelectorAll('#touch .sel'))el.classList.remove('sel');saveSettings();layoutTouch();showMenu(true);}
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
function applyTouchLook(dt){if(!TOUCH.on)return;const as=aimAssist(dt);const k=(+SETTINGS.touchSens||1)*.0055*as.slow*adsScale();
  if(TOUCH.ads&&ITEMS[Game.fighters[0].slot].id!=='lance'){TOUCH.ads=false;const b=document.querySelector('[data-b=ads]');b&&b.classList.remove('on');}
  INPUT.yaw-=TOUCH.dx*k;INPUT.pitch=clamp(INPUT.pitch-TOUCH.dy*k,-1.45,1.45);TOUCH.dx=TOUCH.dy=0;}
