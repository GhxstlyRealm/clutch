/* ================= ACCOUNT + FRIENDS UI, TOASTS, INVITES ================= */
function toast(msg,actions=[],ms=6000){const t=document.createElement('div');t.className='toast';t.innerHTML=`<span>${esc(msg)}</span>`;
  for(const[l,f]of actions){const b=document.createElement('button');b.textContent=l;b.onclick=()=>{try{f();}catch(e){}t.remove();};t.appendChild(b);}
  $('toasts').appendChild(t);setTimeout(()=>t.remove(),ms);}
function openTab(id){const b=document.querySelector(`.tabs button[data-t="${id}"]`);if(b)b.click();}
async function acceptInvite(x){try{await CLOUD.db.clearInvite(x.uid);}catch(e){}try{const ice=JSON.parse(x.ice||'[]');if(ice.length)NET.extraIce=ice;}catch(e){}
  if(document.pointerLockElement)document.exitPointerLock();showMenu(true);openTab('t-online');$('joincode').value=x.code;NET.join(x.code);}
async function inviteFriend(f){if(NET.role==='host'&&NET.connected){toast('You are already in a match.');return;}
  if(NET.role!=='host'){await NET.host();const t0=Date.now();while(NET.stg!=='room'&&!NET.failed&&Date.now()-t0<15000)await new Promise(r=>setTimeout(r,250));}
  if(NET.role!=='host'||NET.stg!=='room'){toast('Could not open a room to invite '+f.name+'.');return;}
  try{await CLOUD.db.sendInvite(f.uid,{code:NET.code,ice:NET.userIce()});toast(`Invite sent to ${f.name}. Room ${NET.code} is open: you can practise while you wait.`,[],8000);openTab('t-online');}
  catch(e){toast('Could not send the invite: '+(e.message||e));}}
const online=f=>Date.now()-(f.seen||0)<150000;
function renderSocial(){const box=$('socialbox');if(!box)return;const u=CLOUD.user;const key=CLOUD.mode+'|'+(u?u.uid:'-')+'|'+CLOUD.ready;
  if(box.dataset.key!==key){box.dataset.key=key;
    if(!CLOUD.ready)box.innerHTML='<p class="note">Connecting to the account server…</p>';
    else if(CLOUD.mode==='off')box.innerHTML=`<div class="ocard"><h3>Your name</h3><p>Shown to your opponent in online matches.</p>
      <input id="dname" maxlength="16" placeholder="Player" value="${esc(SETTINGS.name||'')}"></div>
      <div class="ocard"><h3>Accounts and friends</h3><p>${CLOUD.error?esc(CLOUD.error):'Online accounts are not switched on for this copy of the game yet. Your career is still saved on this device.'}</p></div>`;
    else if(!u)box.innerHTML=`<div class="ocard"><h3>Sign in or create an account</h3><p>Your username is how friends find you. Don't reuse a password from anywhere else.</p>
      <input id="aname" maxlength="16" placeholder="Username" autocomplete="username" spellcheck="false"><input id="apass" type="password" placeholder="Password (6+ characters)" autocomplete="current-password">
      <div class="arow"><button class="big2" id="asignin">Sign in</button><button class="ghost" id="asignup">Create account</button></div><div id="aerr" class="warn"></div></div>
      <div class="ocard"><h3>Why sign in?</h3><p>Add friends by username, see when they're online, invite them to a room in one tap, and keep your career on every device.</p></div>`;
    else box.innerHTML=`<div class="ocard"><h3>Signed in as <span class="you">${esc(u.name)}</span></h3><p>Friends can add you with this username.</p><button class="ghost" id="asignout">Sign out</button>
      <h3 style="margin-top:14px">Add a friend</h3><div class="arow"><input id="fname" maxlength="16" placeholder="Their username" spellcheck="false"><button class="big2" id="fadd">Send</button></div><div id="ferr" class="note"></div></div>
      <div class="ocard"><h3>Friend requests</h3><div id="reqlist"></div><h3 style="margin-top:12px">Friends</h3><div id="frlist"></div></div>`;
    const q=id=>box.querySelector('#'+id);
    if(q('dname'))q('dname').onchange=e=>{SETTINGS.name=e.target.value.replace(/[^A-Za-z0-9_ ]/g,'').slice(0,16);saveSettings();updateAcct();};
    const auth=async up=>{const n=q('aname').value.trim(),p=q('apass').value;q('aerr').textContent='';box.querySelectorAll('button').forEach(b=>b.disabled=true);
      try{await(up?CLOUD.db.signUp(n,p):CLOUD.db.signIn(n,p));}catch(e){q('aerr').textContent=e.message||String(e);}box.querySelectorAll('button').forEach(b=>b.disabled=false);};
    if(q('asignin')){q('asignin').onclick=()=>auth(false);q('asignup').onclick=()=>auth(true);q('apass').onkeydown=e=>{if(e.key==='Enter')auth(false);};}
    if(q('asignout'))q('asignout').onclick=()=>CLOUD.db.signOut();
    if(q('fadd'))q('fadd').onclick=async()=>{const n=q('fname').value.trim(),out=q('ferr');out.textContent='';
      try{const f=await CLOUD.db.findUser(n);if(!f)throw new Error('No player called '+n+'.');if(f.uid===u.uid)throw new Error("That's you!");
        if(CLOUD.friends.some(x=>x.uid===f.uid))throw new Error(f.name+' is already your friend.');await CLOUD.db.sendRequest(f.uid);out.textContent='Request sent to '+f.name+'.';q('fname').value='';}
      catch(e){out.textContent=e.message||String(e);}};}
  const rl=box.querySelector('#reqlist'),fl=box.querySelector('#frlist');
  if(rl){rl.innerHTML=CLOUD.requests.length?CLOUD.requests.map(r=>`<div class="frow"><b>${esc(r.name)}</b><span class="note">wants to be friends</span><button class="big2 sm" data-acc="${r.uid}">Accept</button><button class="ghost sm" data-dec="${r.uid}">Decline</button></div>`).join(''):'<p class="note">None right now.</p>';
    rl.querySelectorAll('[data-acc]').forEach(b=>b.onclick=()=>{const r=CLOUD.requests.find(x=>x.uid===b.dataset.acc);CLOUD.db.accept(r.uid,r.name).then(()=>toast('You and '+r.name+' are now friends.')).catch(e=>toast(e.message));});
    rl.querySelectorAll('[data-dec]').forEach(b=>b.onclick=()=>CLOUD.db.decline(b.dataset.dec));}
  if(fl){const fr=[...CLOUD.friends].sort((a,b)=>online(b)-online(a)||a.name.localeCompare(b.name));
    fl.innerHTML=fr.length?fr.map(f=>`<div class="frow"><i class="dot ${online(f)?'on':''}"></i><b>${esc(f.name)}</b><span class="note">${online(f)?'online':'offline'}</span>
      <button class="big2 sm" data-inv="${f.uid}">Invite</button><button class="ghost sm" data-car="${f.uid}">Career</button><button class="ghost sm" data-rem="${f.uid}">✕</button></div>`).join(''):'<p class="note">No friends yet. Add someone by their username.</p>';
    fl.querySelectorAll('[data-inv]').forEach(b=>b.onclick=()=>inviteFriend(fr.find(x=>x.uid===b.dataset.inv)));
    fl.querySelectorAll('[data-car]').forEach(b=>b.onclick=()=>{const f=fr.find(x=>x.uid===b.dataset.car);openTab('t-career');renderCareer(f.uid,f.name);});
    fl.querySelectorAll('[data-rem]').forEach(b=>b.onclick=()=>{const f=fr.find(x=>x.uid===b.dataset.rem);if(confirm('Remove '+f.name+' from your friends?'))CLOUD.db.removeFriend(f.uid);});}
  updateAcct();}
function updateAcct(){const a=$('acct');if(!a)return;const u=CLOUD.user,n=CLOUD.requests.length+CLOUD.invites.length;
  a.innerHTML=u?`<i class="dot on"></i>${esc(u.name)}${n?` <em>${n}</em>`:''}`:(CLOUD.mode==='off'?esc(SETTINGS.name||'Player'):'Sign in');}
