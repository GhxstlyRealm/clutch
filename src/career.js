/* ================= CAREER: per-round tracking, saved matches, timeline UI ================= */
const CAREER={cur:null,rs:null,view:null,
  begin(){const online=Game.mode==='online';this.cur={at:Date.now(),mode:online?'online':'bot',
      opp:online?{name:NET.peerName||'Rival',uid:NET.peerUid||null}:{name:'Bot ('+(SETTINGS.diff||'normal')+')',uid:null},rounds:[],me:CLOUD.name()};this.rs=null;},
  roundStart(){if(!this.cur||Game.round===1&&this.cur.rounds.length)this.begin();const me=Game.fighters[0];
    this.rs={n:Game.round,t0:Game.time,dmg:0,taken:0,hits:0,heads:0,shots0:me.stats.shots,kill:false,hsKill:false,wbKill:false,wb:0,weapon:ITEMS[me.primary||1].name};},
  hit(e){const r=this.rs;if(!r)return;r.dmg+=e.dmg||0;r.hits++;if(e.part==='head')r.heads++;if(e.wallbang)r.wb++;if(e.kill)this.kill(e.part==='head',e.wallbang);this.build();},
  kill(head,wb){const r=this.rs;if(!r)return;r.kill=true;if(head)r.hsKill=true;if(wb)r.wbKill=true;this.build();},
  hurt(d){if(this.rs){this.rs.taken+=d||0;this.build();}},
  // the round-ending event can arrive just before the killing shot's hit event, so a closed round keeps
  // collecting events until the next round starts, and its record is rebuilt each time
  roundEnd(e){const r=this.rs;if(!r||!this.cur||r.closed)return;r.closed=true;r.res=e.win===0?'W':e.win===1?'L':'D';r.why=e.why;r.dur=Math.round(Game.time-r.t0);
    r.score=[...Game.score];r.idx=this.cur.rounds.length;this.cur.rounds.push(null);this.build();},
  build(){const r=this.rs,me=Game.fighters[0];if(!r||!r.closed||!this.cur)return;
    const rec={n:r.n,res:r.res,why:r.why,dur:r.dur,dmg:Math.round(r.dmg),taken:Math.round(r.taken),hits:r.hits,heads:r.heads,shots:me.stats.shots-r.shots0,kill:r.kill,
      died:!me.alive,hp:Math.ceil(me.hp+me.shield),weapon:r.weapon,score:r.score};
    const b=[];if(r.hsKill)b.push('Headshot kill');if(r.wbKill)b.push('Wallbang kill');else if(r.wb)b.push('Wallbang');
    if(rec.res==='W'&&rec.taken===0)b.push('Flawless');else if(rec.res==='W'&&rec.hp<=30&&rec.kill)b.push('Clutch');
    if(rec.res==='W'&&rec.dur<=15&&rec.kill)b.push('Quick round');if(rec.dmg>=150)b.push(rec.dmg+' damage');
    rec.badges=b;rec.cs=Math.round(rec.dmg+(rec.kill?150:0)+(rec.res==='W'?25:0));rec.good=b.length>0||(rec.res==='W'&&rec.dmg>=100);this.cur.rounds[r.idx]=rec;},
  async finish(result){const c=this.cur;this.cur=null;this.rs=null;if(!c)return;c.rounds=c.rounds.filter(Boolean);if(!c.rounds.length)return;const me=Game.fighters[0],R=c.rounds;
    const sum=k=>R.reduce((a,r)=>a+(r[k]||0),0);
    const rec={at:c.at,mode:c.mode,opp:c.opp,me:c.me,result,score:R[R.length-1].score,rounds:R,ot:R.length>24,
      kills:R.filter(r=>r.kill).length,deaths:R.filter(r=>r.died).length,dmg:sum('dmg'),hits:sum('hits'),heads:sum('heads'),shots:sum('shots'),
      acs:Math.round(sum('cs')/R.length),dur:sum('dur')};
    try{if(CLOUD.user)await CLOUD.db.saveMatch(rec);else{const l=localCareer();l.unshift(rec);l.length=Math.min(l.length,60);localStorage.setItem('clutch.career',JSON.stringify(l));}}
    catch(e){console.error(e);toast('Could not save this match to your career: '+(e.message||e));}
    if($('t-career').classList.contains('show'))renderCareer();},
};
function localCareer(){try{return JSON.parse(localStorage.getItem('clutch.career'))||[];}catch(e){return[];}}
async function careerMatches(uid){if(uid)return CLOUD.db.listMatches(uid);if(CLOUD.user)return CLOUD.db.listMatches(CLOUD.user.uid);return localCareer();}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function fmtDate(t){const d=new Date(t);return d.toLocaleDateString('en-GB',{day:'numeric',month:'short'})+' '+d.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});}
async function renderCareer(uid,who){const box=$('careerbox');CAREER.viewUid=uid||null;CAREER.viewWho=who||null;box.innerHTML='<p class="note">Loading…</p>';
  let list=[];try{list=await careerMatches(uid);}catch(e){box.innerHTML=`<p class="warn">Could not load the career: ${esc(e.message||e)}</p>`;return;}CAREER.list=list;
  const done=list.filter(m=>m.result!=='abandoned'),wins=done.filter(m=>m.result==='win').length,k=list.reduce((a,m)=>a+m.kills,0),d=list.reduce((a,m)=>a+m.deaths,0),
    h=list.reduce((a,m)=>a+m.hits,0),hs=list.reduce((a,m)=>a+m.heads,0),acs=list.length?Math.round(list.reduce((a,m)=>a+m.acs,0)/list.length):0;
  const owner=who?esc(who)+"'s career":CLOUD.user?esc(CLOUD.user.name)+"'s career":'Career (saved on this device)';
  box.innerHTML=`<div class="chead"><b>${owner}</b>${uid?'<button class="ghost" id="cmine">Back to mine</button>':''}${!CLOUD.user&&!uid?'<span class="note">Sign in under Friends to keep your career across devices.</span>':''}</div>
    <div class="cstats"><div><b>${list.length}</b><span>Matches</span></div><div><b>${done.length?Math.round(wins/done.length*100):0}%</b><span>Win rate</span></div>
    <div><b>${d?(k/d).toFixed(2):k}</b><span>K/D</span></div><div><b>${h?Math.round(hs/h*100):0}%</b><span>Headshot</span></div><div><b>${acs}</b><span>Avg combat score</span></div></div>
    <div class="clist">${list.length?list.map((m,i)=>`<button class="cm ${m.result}" data-i="${i}"><span class="cres">${m.result==='win'?'VICTORY':m.result==='loss'?'DEFEAT':'LEFT'}</span>
      <span class="csc">${m.score[0]} – ${m.score[1]}${m.ot?' <i>OT</i>':''}</span><span class="cop">vs ${esc(m.opp&&m.opp.name)}</span><span class="cmeta">${m.mode==='online'?'Online':'Practice'} • ${fmtDate(m.at)}</span>
      <span class="cacs">${m.acs}<small>ACS</small></span></button>`).join(''):'<p class="note">No matches yet. Finish a match and it will appear here.</p>'}</div>`;
  if(uid)$('cmine').onclick=()=>renderCareer();
  box.querySelectorAll('.cm').forEach(b=>b.onclick=()=>renderMatch(CAREER.list[+b.dataset.i]));}
function renderMatch(m){const box=$('careerbox'),R=m.rounds||[];
  box.innerHTML=`<div class="chead"><button class="ghost" id="cback">‹ Back</button><b class="${m.result}">${m.result==='win'?'VICTORY':m.result==='loss'?'DEFEAT':'LEFT EARLY'} ${m.score[0]} – ${m.score[1]}</b>
    <span class="note">vs ${esc(m.opp&&m.opp.name)} • ${m.mode==='online'?'Online':'Practice'} • ${fmtDate(m.at)}${m.ot?' • overtime':''}</span></div>
    <div class="cstats"><div><b>${m.acs}</b><span>Combat score</span></div><div><b>${m.kills} / ${m.deaths}</b><span>K / D</span></div><div><b>${m.dmg}</b><span>Damage</span></div>
    <div><b>${m.hits?Math.round(m.heads/m.hits*100):0}%</b><span>Headshot</span></div><div><b>${m.shots?Math.round(m.hits/m.shots*100):0}%</b><span>Accuracy</span></div></div>
    <div class="tl">${R.map((r,i)=>`${i===24?'<span class="tlot">OT</span>':''}<button class="tr ${r.res}${r.good?' good':''}" data-i="${i}" title="Round ${r.n}"><span>${r.n}</span><i>${r.hsKill||r.badges.includes('Headshot kill')?'◎':r.kill?'✕':r.res==='D'?'–':''}</i></button>`).join('')}</div>
    <div class="tlkey"><span><i class="kW"></i>Won</span><span><i class="kL"></i>Lost</span><span><i class="kG"></i>Strong round</span><span>✕ kill</span><span>◎ headshot kill</span></div>
    <div id="rdet" class="note">Tap a round to see what happened.</div>`;
  $('cback').onclick=()=>renderCareer(CAREER.viewUid,CAREER.viewWho);
  const show=i=>{const r=R[i];box.querySelectorAll('.tr').forEach(b=>b.classList.toggle('sel',+b.dataset.i===i));
    $('rdet').innerHTML=`<b>Round ${r.n}: ${r.res==='W'?'won':r.res==='L'?'lost':'draw'}</b> ${r.why==='time'?'(time ran out)':r.kill?'by eliminating '+esc(m.opp&&m.opp.name):r.died?'(eliminated)':''} • ${r.dur}s • ${esc(r.weapon)}<br>
      Damage dealt <b>${r.dmg}</b> • taken <b>${r.taken}</b> • hits ${r.hits}/${r.shots}${r.heads?' • '+r.heads+' headshot'+(r.heads>1?'s':''):''} • score after ${r.score[0]} – ${r.score[1]}
      ${r.badges.length?'<div class="badges">'+r.badges.map(x=>`<span>${esc(x)}</span>`).join('')+'</div>':''}`;};
  box.querySelectorAll('.tr').forEach(b=>b.onclick=()=>show(+b.dataset.i));if(R.length){let best=0;R.forEach((r,i)=>{if(r.cs>R[best].cs)best=i;});show(best);}}
