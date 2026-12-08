/* ================= REBINDABLE CONTROLS (PC) ================= */
const ACTIONS=[
  ['forward','Move forward',['KeyW','ArrowUp']],['back','Move back',['KeyS','ArrowDown']],['left','Strafe left',['KeyA','ArrowLeft']],['right','Strafe right',['KeyD','ArrowRight']],
  ['walk','Walk (quiet)',['ShiftLeft','ShiftRight']],['crouch','Crouch',['ControlLeft','KeyC']],['jump','Jump',['Space','']],
  ['fire','Fire / dash',['Mouse0','']],['alt','Scope (Lance) / quick Glide',['Mouse2','']],['reload','Recharge',['KeyR','']],
  ['slot1','Primary weapon',['Digit1','']],['slot2','Spark sidearm',['Digit2','']],['slot3','Glide thruster',['Digit3','']],
  ['last','Last item',['KeyQ','']],['loadout','Cycle loadout (countdown)',['KeyB','']],
];
const ACT={};let HELD=new Set(),CODEMAP={},CAPTURE=null;
function binds(){const b={};for(const[a,,d]of ACTIONS){const s=SETTINGS.binds&&SETTINGS.binds[a];b[a]=Array.isArray(s)&&s.length===2?s.slice():d.slice();}return b;}
function rebuildCodemap(){CODEMAP={};const b=binds();for(const a in b)for(const c of b[a])if(c)(CODEMAP[c]=CODEMAP[c]||[]).push(a);
  const lk=$('lokey');if(lk)lk.textContent=keyName(b.loadout[0]||b.loadout[1])||'–';}
function keyName(c){if(!c)return'';const M={Mouse0:'Mouse 1',Mouse2:'Mouse 2',Mouse1:'Mouse 3',Mouse3:'Mouse 4',Mouse4:'Mouse 5',ShiftLeft:'L-Shift',ShiftRight:'R-Shift',ControlLeft:'L-Ctrl',ControlRight:'R-Ctrl',
  AltLeft:'L-Alt',AltRight:'R-Alt',MetaLeft:'L-Cmd',MetaRight:'R-Cmd',Space:'Space',ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',CapsLock:'Caps',Backquote:'`',Tab:'Tab',Enter:'Enter',Backspace:'Backspace'};
  if(M[c])return M[c];if(c.startsWith('Key'))return c.slice(3);if(c.startsWith('Digit'))return c.slice(5);if(c.startsWith('Numpad'))return'Num '+c.slice(6);return c;}
function recomputeHeld(){for(const[a]of ACTIONS)ACT[a]=false;for(const c of HELD)for(const a of CODEMAP[c]||[])ACT[a]=true;}
function pressCode(c){if(HELD.has(c))return;HELD.add(c);const acts=CODEMAP[c]||[];
  for(const a of acts){if(!ACT[a])edgeAction(a,true);ACT[a]=true;}return acts.length>0;}
function releaseCode(c){if(!HELD.delete(c))return;const before={...ACT};recomputeHeld();for(const a in before)if(before[a]&&!ACT[a])edgeAction(a,false);}
function releaseAll(){const was=[...HELD];HELD.clear();recomputeHeld();for(const c of was)for(const a of CODEMAP[c]||[])edgeAction(a,false);INPUT.fire=false;INPUT.ads=false;}
function edgeAction(a,down){const me=Game.fighters[0];
  if(down){switch(a){case'jump':INPUT.jumpPressed=true;break;case'reload':INPUT.recharge=true;break;case'slot1':INPUT.slot=1;break;case'slot2':INPUT.slot=2;break;case'slot3':INPUT.slot=3;break;
      case'last':INPUT.lastSlot=true;break;case'loadout':INPUT.loadout=true;break;case'fire':INPUT.fire=true;INPUT.firePressed=true;break;
      case'alt':if(me&&ITEMS[me.slot].id==='lance')INPUT.ads=true;else INPUT.slot=3;break;}}
  else{if(a==='fire')INPUT.fire=false;if(a==='alt')INPUT.ads=false;}}
/* ---- keybind editor UI ---- */
function buildBinds(){const box=$('binds');if(!box)return;const b=binds();
  box.innerHTML=ACTIONS.map(([a,label])=>`<div class="bindrow"><span>${label}</span>${[0,1].map(i=>`<button class="bindbtn" data-a="${a}" data-i="${i}">${keyName(b[a][i])||'<i>unbound</i>'}</button>`).join('')}</div>`).join('')+
    `<div class="bindfoot"><span>Click a slot, then press a key or mouse button. Esc cancels, Backspace clears.</span><button class="ghost" id="bindreset">Reset keybinds</button></div>`;
  box.querySelectorAll('.bindbtn').forEach(btn=>btn.onclick=e=>{e.preventDefault();startCapture(btn);});
  $('bindreset').onclick=()=>{SETTINGS.binds=null;saveSettings();rebuildCodemap();buildBinds();};}
function startCapture(btn){if(CAPTURE)CAPTURE.btn.classList.remove('cap');CAPTURE={a:btn.dataset.a,i:+btn.dataset.i,btn,t:performance.now()};btn.classList.add('cap');btn.textContent='Press a key…';}
function finishCapture(code){const{a,i}=CAPTURE;CAPTURE=null;if(code===null){buildBinds();return;}
  const b=binds();if(code){for(const k in b)for(let j=0;j<2;j++)if(b[k][j]===code&&!(k===a&&j===i))b[k][j]='';}
  b[a][i]=code;SETTINGS.binds=b;saveSettings();rebuildCodemap();buildBinds();}
function bindCaptureListeners(){
  window.addEventListener('keydown',e=>{if(!CAPTURE)return;e.preventDefault();e.stopImmediatePropagation();
    if(e.code==='Escape')finishCapture(null);else if(e.code==='Backspace'||e.code==='Delete')finishCapture('');else finishCapture(e.code);},true);
  window.addEventListener('mousedown',e=>{if(!CAPTURE||performance.now()-CAPTURE.t<150)return;if(e.target.closest&&!e.target.closest('.bindbtn')&&e.button===0){finishCapture(null);return;}
    e.preventDefault();e.stopImmediatePropagation();finishCapture('Mouse'+e.button);},true);
  window.addEventListener('contextmenu',e=>{if(CAPTURE||(e.target.closest&&e.target.closest('.bindbtn')))e.preventDefault();},true);}
