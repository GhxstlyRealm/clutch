/* ================= VALORANT-MATCHED SENSITIVITY + DPI CALIBRATION =================
   Valorant turns 0.07 degrees per mouse count at sensitivity 1.0.
   On your PC:      degrees per count = 0.07 * sens
   On this device:  we measure how many browser counts one inch of mouse travel produces (devDpi),
                    then scale so one inch of travel turns you exactly as far as it does on your PC:
                    degrees per browser count = 0.07 * sens * pcDpi / devDpi                       */
const VAL_YAW=0.07;
const RAW={unadjusted:null};
function radPerCount(){const pc=+SETTINGS.pcDpi||800,dev=+SETTINGS.devDpi||pc;return(+SETTINGS.valSens||.4)*VAL_YAW*(pc/dev)*Math.PI/180;}
function cm360(){return 360/(VAL_YAW*(+SETTINGS.valSens||.4))/(+SETTINGS.pcDpi||800)*2.54;}
function edpi(){return Math.round((+SETTINGS.valSens||.4)*(+SETTINGS.pcDpi||800));}
function lockEl(el,cb){// pointer lock with raw input where supported
  const done=ok=>{RAW.unadjusted=ok;cb&&cb(ok);};
  try{const p=el.requestPointerLock({unadjustedMovement:true});
    if(p&&p.then)p.then(()=>done(true)).catch(()=>{try{const q=el.requestPointerLock();if(q&&q.then)q.then(()=>done(false)).catch(e=>cb&&cb(null,e));else done(false);}catch(e){cb&&cb(null,e);}});
    else done(false);}catch(e){try{el.requestPointerLock();done(false);}catch(e2){cb&&cb(null,e2);}}}

/* ---- calibration ---- */
const CAL={on:false,sx:0,sy:0,trials:[]};
function calOpen(){$('cal').classList.add('show');CAL.trials=[];calRender();$('calpad').textContent='Press START, then slide';}
function calClose(){$('cal').classList.remove('show');if(document.pointerLockElement===$('calpad'))document.exitPointerLock();}
function calAvg(){const s=[...CAL.trials].sort((a,b)=>a-b),n=s.length;if(!n)return 0;return n%2?s[(n-1)/2]:(s[n/2-1]+s[n/2])/2;}
function calRender(){const a=calAvg(),r=$('calres');
  if(!CAL.trials.length){r.innerHTML='No trials yet. Three trials give the most reliable result.';}
  else{const spread=CAL.trials.length>1?Math.round((Math.max(...CAL.trials)-Math.min(...CAL.trials))/a*100):0;
    const common=[400,800,1000,1200,1600,2400,3200,6400].find(c=>Math.abs(c-a)/c<.06);
    r.innerHTML=`Trials: ${CAL.trials.map(v=>Math.round(v)).join(', ')}<br><b>${Math.round(a)} counts per inch</b>${CAL.trials.length>1?` • spread ${spread}%`:''}`+
      (common?`<br>Very close to ${common} DPI, a standard mouse setting.`:'')+
      (RAW.unadjusted===false?'<br><span class="warn">Raw input is not available in this browser, so pointer acceleration can distort results. On Windows turn off “Enhance pointer precision”, or use Chrome/Edge.</span>':'');}
  $('caluse').disabled=$('calpc').disabled=!CAL.trials.length;}
function bindCal(){const pad=$('calpad');
  $('calstart').onclick=()=>{CAL.on=false;lockEl(pad,(ok,err)=>{if(ok===null)$('calpad').textContent='The browser refused mouse capture. Wait a second and press START again.';});};
  document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement===pad){CAL.on=true;CAL.sx=0;CAL.sy=0;
      pad.textContent=`Slide the mouse RIGHT exactly ${$('caldist').selectedOptions[0].textContent}, keep it straight, then CLICK`;pad.classList.add('live');}
    else if(CAL.on){CAL.on=false;pad.classList.remove('live');pad.textContent='Cancelled. Press START to try again.';}});
  document.addEventListener('mousemove',e=>{if(CAL.on&&document.pointerLockElement===pad){CAL.sx+=e.movementX;CAL.sy+=Math.abs(e.movementY);}});
  pad.addEventListener('mousedown',e=>{if(!CAL.on)return;const cm=+$('caldist').value,counts=Math.abs(CAL.sx);CAL.on=false;pad.classList.remove('live');document.exitPointerLock();
    if(counts<40){pad.textContent='Barely any movement was detected. Try again.';return;}
    if(CAL.sy>counts*.25){pad.textContent='That drifted vertically a lot. Keep the mouse against the ruler and try again.';return;}
    CAL.trials.push(counts/(cm/2.54));pad.textContent=`Trial ${CAL.trials.length}: ${Math.round(counts/(cm/2.54))} counts/inch. Press START for another.`;calRender();});
  $('caluse').onclick=()=>{SETTINGS.devDpi=Math.round(calAvg());buildSettings();applySettings();calClose();};
  $('calpc').onclick=()=>{const v=Math.round(calAvg());const common=[400,800,1000,1200,1600,2400,3200,6400].find(c=>Math.abs(c-v)/c<.06);
    SETTINGS.pcDpi=common||v;SETTINGS.devDpi=v;buildSettings();applySettings();calClose();};
  $('calclose').onclick=calClose;}

/* ---- settings code (carry your aim settings to another device) ---- */
const PORTABLE=['binds','valSens','pcDpi','fov','xc','xlen','xthick','xgap','xout','xdot','xdyn','vol','touchSens','aim'];
function exportCode(){const o={};for(const k of PORTABLE)o[k]=SETTINGS[k];return 'CL3-'+btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/=+$/,'');}
function importCode(s){try{s=s.trim().replace(/^CL3-/,'');const o=JSON.parse(decodeURIComponent(escape(atob(s))));for(const k of PORTABLE)if(k in o)SETTINGS[k]=o[k];return true;}catch(e){return false;}}
