/* ================= ACCOUNTS, FRIENDS, INVITES (cloud layer) =================
   FIREBASE_CONFIG: paste the web app config from the Firebase console to switch on shared accounts.
   Without it the game keeps a local profile and local career on this device.                      */
const FIREBASE_CONFIG=null;
const FB_VER='10.12.2';
const CLOUD={db:null,mode:'off',ready:false,listeners:[],unsub:[],requests:[],friends:[],invites:[],
  get user(){return this.db&&this.db.user;},
  async init(){const test=/[?&]localdb/.test(location.search);
    if(FIREBASE_CONFIG&&!test){this.mode='firebase';this.db=FireDB;try{await FireDB.init(FIREBASE_CONFIG);}catch(e){console.error(e);this.mode='off';this.db=null;this.error='Could not reach the account server: '+(e.message||e);}}
    else if(test){this.mode='local';this.db=LocalDB;LocalDB.init();}
    this.ready=true;this.authChanged();setInterval(()=>{if(this.user)this.db.heartbeat().catch(()=>{});},60000);},
  authChanged(){for(const u of this.unsub)try{u();}catch(e){}this.unsub=[];this.requests=[];this.friends=[];this.invites=[];
    if(this.user){const d=this.db;d.heartbeat().catch(()=>{});
      this.unsub.push(d.onRequests(r=>{this.requests=r;this.emit();}),d.onFriends(f=>{this.friends=f;this.emit();}),d.onInvites(i=>{const fresh=i.filter(x=>Date.now()-x.at<120000);
        for(const x of fresh)if(!this.invites.some(y=>y.uid===x.uid&&y.at===x.at))toast(`${x.name} invited you to play`,[['Join',()=>acceptInvite(x)],['Dismiss',()=>this.db.clearInvite(x.uid)]],20000);
        this.invites=fresh;this.emit();}));}
    this.emit();},
  on(fn){this.listeners.push(fn);},emit(){for(const f of this.listeners)try{f();}catch(e){console.error(e);}},
  name(){return(this.user&&this.user.name)||SETTINGS.name||'Player';},
};
const validName=n=>/^[A-Za-z0-9_]{3,16}$/.test(n);
async function sha(s){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('clutch:'+s));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');}

/* ---- local backend: one browser, several tabs (used for testing the social features without a server) ---- */
const LocalDB={kind:'local',user:null,subs:[],
  load(){try{return JSON.parse(localStorage.getItem('clutch.db'))||{};}catch(e){return{};}},
  data(){const d=this.load();for(const k of['users','names','req','fr','inv','matches'])d[k]=d[k]||{};return d;},
  save(d){localStorage.setItem('clutch.db',JSON.stringify(d));this.notify();},
  notify(){for(const s of this.subs)try{s();}catch(e){}},
  init(){window.addEventListener('storage',e=>{if(e.key==='clutch.db')this.notify();});const s=sessionStorage.getItem('clutch.session'),d=this.data();if(s&&d.users[s])this.user={uid:s,name:d.users[s].name};},
  async signUp(name,pass){if(!validName(name))throw new Error('Usernames are 3 to 16 letters, numbers or _.');if(pass.length<6)throw new Error('Passwords need at least 6 characters.');
    const d=this.data(),low=name.toLowerCase();if(d.names[low])throw new Error('That username is taken.');const uid='u'+Math.random().toString(36).slice(2,10);
    d.users[uid]={name,pass:await sha(pass),seen:Date.now()};d.names[low]=uid;this.save(d);sessionStorage.setItem('clutch.session',uid);this.user={uid,name};CLOUD.authChanged();},
  async signIn(name,pass){const d=this.data(),uid=d.names[(name||'').toLowerCase()];if(!uid||d.users[uid].pass!==await sha(pass))throw new Error('Wrong username or password.');
    sessionStorage.setItem('clutch.session',uid);this.user={uid,name:d.users[uid].name};CLOUD.authChanged();},
  async signOut(){sessionStorage.removeItem('clutch.session');this.user=null;CLOUD.authChanged();},
  async saveMatch(rec){const d=this.data(),u=this.user.uid;(d.matches[u]=d.matches[u]||[]).unshift(rec);d.matches[u].length=Math.min(d.matches[u].length,60);this.save(d);},
  async listMatches(uid){return(this.data().matches[uid]||[]).slice(0,40);},
  async findUser(name){const d=this.data(),uid=d.names[(name||'').toLowerCase()];return uid?{uid,name:d.users[uid].name}:null;},
  async sendRequest(to){const d=this.data(),me=this.user;(d.req[to]=d.req[to]||{})[me.uid]={name:me.name,at:Date.now()};this.save(d);},
  async accept(from,fromName){const d=this.data(),me=this.user,t=Date.now();(d.fr[me.uid]=d.fr[me.uid]||{})[from]={name:fromName,since:t};(d.fr[from]=d.fr[from]||{})[me.uid]={name:me.name,since:t};
    if(d.req[me.uid])delete d.req[me.uid][from];this.save(d);},
  async decline(from){const d=this.data();if(d.req[this.user.uid])delete d.req[this.user.uid][from];this.save(d);},
  async removeFriend(f){const d=this.data(),me=this.user.uid;if(d.fr[me])delete d.fr[me][f];if(d.fr[f])delete d.fr[f][me];this.save(d);},
  async sendInvite(to,p){const d=this.data(),me=this.user;(d.inv[to]=d.inv[to]||{})[me.uid]={name:me.name,code:p.code,ice:JSON.stringify(p.ice||[]),at:Date.now()};this.save(d);},
  async clearInvite(from){const d=this.data();if(d.inv[this.user.uid])delete d.inv[this.user.uid][from];this.save(d);},
  async heartbeat(){if(!this.user)return;const d=this.data();if(d.users[this.user.uid]){d.users[this.user.uid].seen=Date.now();localStorage.setItem('clutch.db',JSON.stringify(d));}},
  sub(fn){const run=()=>fn(this.data());this.subs.push(run);run();return()=>{this.subs=this.subs.filter(s=>s!==run);};},
  onRequests(cb){return this.sub(d=>cb(Object.entries(d.req[this.user.uid]||{}).map(([uid,v])=>({uid,...v}))));},
  onFriends(cb){return this.sub(d=>cb(Object.entries(d.fr[this.user.uid]||{}).map(([uid,v])=>({uid,...v,seen:(d.users[uid]||{}).seen||0}))));},
  onInvites(cb){return this.sub(d=>cb(Object.entries(d.inv[this.user.uid]||{}).map(([uid,v])=>({uid,...v}))));},
};

/* ---- Firebase backend (Auth + Firestore), loaded on demand from Google's CDN ---- */
const FireDB={kind:'firebase',user:null,
  async init(cfg){const B=`https://www.gstatic.com/firebasejs/${FB_VER}/`;
    const[A,Au,F]=await Promise.all([import(B+'firebase-app.js'),import(B+'firebase-auth.js'),import(B+'firebase-firestore.js')]);
    this.F=F;this.Au=Au;const app=A.initializeApp(cfg);this.auth=Au.getAuth(app);this.fs=F.getFirestore(app);
    await new Promise(res=>{let first=true;Au.onAuthStateChanged(this.auth,async u=>{
      if(u){let name=u.displayName;try{const s=await F.getDoc(F.doc(this.fs,'users',u.uid));if(s.exists())name=s.data().name;}catch(e){}this.user={uid:u.uid,name:name||'Player'};}else this.user=null;
      if(first){first=false;res();}else CLOUD.authChanged();});});},
  email(n){return n.toLowerCase()+'@players.clutch-game.app';},
  err(e){const c=e&&e.code||'';return new Error(c.includes('invalid-credential')||c.includes('wrong-password')||c.includes('user-not-found')?'Wrong username or password.':
    c.includes('email-already-in-use')?'That username is taken.':c.includes('weak-password')?'Passwords need at least 6 characters.':c.includes('network')?'Network problem reaching the account server.':
    c.includes('permission-denied')?'The account server refused this (check the Firestore rules).':(e.message||String(e)));},
  ref(...p){return this.F.doc(this.fs,...p);},col(...p){return this.F.collection(this.fs,...p);},
  async signUp(name,pass){if(!validName(name))throw new Error('Usernames are 3 to 16 letters, numbers or _.');const F=this.F,low=name.toLowerCase();
    try{const ex=await F.getDoc(this.ref('usernames',low));if(ex.exists())throw{code:'email-already-in-use'};
      const c=await this.Au.createUserWithEmailAndPassword(this.auth,this.email(name),pass);try{await this.Au.updateProfile(c.user,{displayName:name});}catch(e){}
      await F.setDoc(this.ref('usernames',low),{uid:c.user.uid,name});await F.setDoc(this.ref('users',c.user.uid),{name,created:Date.now(),seen:Date.now()});
      this.user={uid:c.user.uid,name};CLOUD.authChanged();}catch(e){throw this.err(e);}},
  async signIn(name,pass){try{const c=await this.Au.signInWithEmailAndPassword(this.auth,this.email(name),pass);const s=await this.F.getDoc(this.ref('users',c.user.uid));
    this.user={uid:c.user.uid,name:s.exists()?s.data().name:name};CLOUD.authChanged();}catch(e){throw this.err(e);}},
  async signOut(){await this.Au.signOut(this.auth);this.user=null;CLOUD.authChanged();},
  async saveMatch(rec){await this.F.addDoc(this.col('users',this.user.uid,'matches'),rec);},
  async listMatches(uid){const F=this.F,s=await F.getDocs(F.query(this.col('users',uid,'matches'),F.orderBy('at','desc'),F.limit(40)));return s.docs.map(d=>({id:d.id,...d.data()}));},
  async findUser(name){const s=await this.F.getDoc(this.ref('usernames',(name||'').toLowerCase()));return s.exists()?s.data():null;},
  async sendRequest(to){await this.F.setDoc(this.ref('users',to,'requests',this.user.uid),{name:this.user.name,at:Date.now()});},
  async accept(from,fromName){const F=this.F,me=this.user,t=Date.now();await F.setDoc(this.ref('users',me.uid,'friends',from),{name:fromName,since:t});
    await F.setDoc(this.ref('users',from,'friends',me.uid),{name:me.name,since:t});await F.deleteDoc(this.ref('users',me.uid,'requests',from));},
  async decline(from){await this.F.deleteDoc(this.ref('users',this.user.uid,'requests',from));},
  async removeFriend(f){await this.F.deleteDoc(this.ref('users',this.user.uid,'friends',f));await this.F.deleteDoc(this.ref('users',f,'friends',this.user.uid));},
  async sendInvite(to,p){await this.F.setDoc(this.ref('users',to,'invites',this.user.uid),{name:this.user.name,code:p.code,ice:JSON.stringify(p.ice||[]),at:Date.now()});},
  async clearInvite(from){await this.F.deleteDoc(this.ref('users',this.user.uid,'invites',from));},
  async heartbeat(){if(this.user)await this.F.setDoc(this.ref('users',this.user.uid),{seen:Date.now()},{merge:true});},
  snap(path,cb){return this.F.onSnapshot(this.col(...path),s=>cb(s.docs.map(d=>({uid:d.id,...d.data()}))),e=>console.warn(e));},
  onRequests(cb){return this.snap(['users',this.user.uid,'requests'],cb);},
  onInvites(cb){return this.snap(['users',this.user.uid,'invites'],cb);},
  onFriends(cb){const seen={},subs={};let list=[];const out=()=>cb(list.map(f=>({...f,seen:seen[f.uid]||0})));
    const un=this.snap(['users',this.user.uid,'friends'],fr=>{list=fr;for(const f of fr)if(!subs[f.uid])subs[f.uid]=this.F.onSnapshot(this.ref('users',f.uid),s=>{seen[f.uid]=s.exists()?s.data().seen||0:0;out();},()=>{});out();});
    return()=>{un();for(const k in subs)subs[k]();};},
};
