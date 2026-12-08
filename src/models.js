/* ================= CHARACTER + EQUIPMENT MODELS ================= */
const TEAMS=[
  {name:'YOU',accent:'#36e8d0',armour:'#e4e8ee',suit:'#26394a',skin:'#c99a7a',glove:'#22272e',hair:'#1d1a18'},
  {name:'BOT',accent:'#ff4d5e',armour:'#eee6e1',suit:'#4b2732',skin:'#b98466',glove:'#2a2224',hair:'#2a1c16'},
];
const WPN={// shared, gun-local geometry anchors (origin = top of grip, -Z forward)
  1:{muzzle:[0,.06,-.61],wristR:[0,-.085,.085],wristL:[-.035,-.075,-.25],cell:[0,-.03,-.135],cellL:[-.03,-.09,-.13],lh:-.31,vm:[.2,-.225,-.43]},
  2:{muzzle:[0,.042,-.21],wristR:[0,-.085,.075],wristL:[-.045,-.085,.07],cell:[0,-.065,.03],cellL:[-.03,-.11,.04],vm:[.17,-.185,-.42]},
  4:{muzzle:[0,.052,-.86],wristR:[0,-.085,.085],wristL:[-.035,-.075,-.3],cell:[0,-.03,-.1],cellL:[-.03,-.09,-.1],lh:-.36,vm:[.19,-.215,-.46]},
  5:{muzzle:[0,.072,-.64],wristR:[0,-.085,.085],wristL:[-.035,-.07,-.27],cell:[0,.03,-.34],cellL:[-.035,-.07,-.27],lh:-.34,vm:[.2,-.22,-.42],pumpGrip:true},
  6:{muzzle:[0,.05,-.37],wristR:[0,-.085,.08],wristL:[-.035,-.085,-.15],cell:[0,-.07,-.075],cellL:[-.03,-.1,-.08],lh:-.21,vm:[.18,-.2,-.4]},
  3:{muzzle:[0,.018,-.09],wristR:[0,-.085,.075],wristL:[-.26,-.06,.05],cell:[0,.018,-.087],cellL:[-.26,-.06,.05]},
};
const MODELS={teams:[]};
function rounded(g,x,y,z,rx,ry,rz,o={},m){const M=m?M4.chain(M4.T(x,y,z),m):M4.T(x,y,z);g.at(M,gg=>sq(gg,rx,ry,rz,{e:o.e??.35,su:o.su||14,sv:o.sv||10,col:o.col,emi:o.emi}));}
function zcyl(g,x,y,z0,z1,r0,r1,o={}){g.at(M4.chain(M4.T(x,y,z0),M4.RX(-Math.PI/2)),gg=>cyl(gg,r0,r1,0,z0-z1,o.seg||14,{col:o.col,emi:o.emi}));}

function buildWeapon(kind,acc){const g=new Geo(),cell=new Geo();const dark=COL('#20252d'),mid=COL('#454e5b'),panel=COL('#dfe4ea'),A=COL(acc);
  if(kind===1){
    rounded(g,0,.045,-.07,.032,.048,.165,{col:dark,e:.3});
    rounded(g,0,.097,-.17,.031,.027,.2,{col:panel,e:.45});
    rounded(g,0,.04,-.34,.029,.034,.12,{col:mid,e:.4});
    zcyl(g,0,.06,-.42,-.575,.013,.012,{col:dark});
    zcyl(g,0,.06,-.56,-.6,.023,.021,{col:A,emi:.9});
    zcyl(g,0,.06,-.47,-.49,.02,.02,{col:mid});
    for(const s of[-1,1]){cbox(g,s*.032,.097,-.19,.003,.007,.11,{col:A,emi:.85});cbox(g,s*.03,.05,-.32,.002,.006,.06,{col:A,emi:.85});}
    rounded(g,0,.143,-.05,.015,.021,.045,{col:dark,e:.35});cbox(g,0,.15,-.094,.009,.009,.003,{col:COL('#ff3b3b'),emi:1});
    rounded(g,0,-.045,.035,.02,.055,.028,{col:dark,e:.5},M4.RX(.28));
    cbox(g,0,-.015,-.03,.006,.004,.035,{col:dark});
    rounded(g,0,.038,.2,.026,.042,.11,{col:mid,e:.45});rounded(g,0,.03,.315,.03,.055,.018,{col:dark,e:.5});
    rounded(g,0,.077,.16,.02,.012,.07,{col:panel,e:.5});
    g.at(M4.T(0,.02,-.3),gg=>cyl(gg,.017,.015,-.095,0,10,{col:dark}));
    rounded(cell,0,0,0,.022,.058,.034,{col:dark,e:.45});cbox(cell,0,-.005,-.035,.016,.038,.003,{col:A,emi:1});
  }else if(kind===2){
    rounded(g,0,.043,-.075,.022,.026,.108,{col:panel,e:.35});
    rounded(g,0,.013,-.065,.02,.018,.088,{col:dark,e:.4});
    zcyl(g,0,.043,-.175,-.21,.017,.016,{col:A,emi:.9});
    for(const s of[-1,1])cbox(g,s*.022,.05,-.1,.002,.005,.05,{col:A,emi:.85});
    rounded(g,0,-.035,.02,.019,.054,.027,{col:dark,e:.5},M4.RX(.32));
    cbox(g,0,-.005,-.035,.005,.004,.03,{col:dark});cbox(g,0,.072,.02,.006,.005,.008,{col:dark});
    rounded(cell,0,0,0,.016,.026,.018,{col:dark,e:.5});for(const s of[-1,1])cbox(cell,s*.017,0,0,.002,.018,.01,{col:A,emi:1});
  }else if(kind===4){// LANCE marksman
    rounded(g,0,.045,-.05,.03,.05,.2,{col:dark,e:.3});rounded(g,0,.04,-.38,.028,.034,.15,{col:panel,e:.4});
    zcyl(g,0,.052,-.5,-.8,.014,.012,{col:dark});zcyl(g,0,.052,-.79,-.86,.024,.022,{col:A,emi:.9});zcyl(g,0,.052,-.6,-.62,.018,.018,{col:mid});
    zcyl(g,0,.13,.06,-.24,.026,.026,{col:dark,seg:16});zcyl(g,0,.13,-.21,-.25,.034,.034,{col:mid,seg:16});zcyl(g,0,.13,.04,.08,.03,.03,{col:mid,seg:16});
    cbox(g,0,.13,-.252,.022,.022,.002,{col:A,emi:1});for(const z of[-.15,0])cbox(g,0,.095,z,.012,.018,.012,{col:dark});
    cbox(g,.04,.06,.03,.025,.006,.006,{col:mid});rounded(g,.065,.06,.03,.01,.01,.01,{col:A,emi:.9,e:1});
    for(const sd of[-1,1])cbox(g,sd*.03,.045,-.12,.002,.006,.13,{col:A,emi:.85});
    rounded(g,0,-.045,.035,.02,.055,.028,{col:dark,e:.5},M4.RX(.28));cbox(g,0,-.015,-.03,.006,.004,.035,{col:dark});
    rounded(g,0,.03,.25,.03,.055,.15,{col:panel,e:.4});rounded(g,0,.03,.4,.032,.065,.018,{col:dark,e:.5});rounded(g,0,.07,.2,.02,.012,.07,{col:dark,e:.5});
    rounded(cell,0,0,0,.024,.045,.04,{col:dark,e:.45});cbox(cell,0,-.005,-.041,.016,.03,.003,{col:A,emi:1});
  }else if(kind===5){// SCATTER pump shotgun
    rounded(g,0,.045,-.04,.036,.052,.15,{col:dark,e:.3});zcyl(g,0,.072,-.15,-.62,.022,.021,{col:mid,seg:16});zcyl(g,0,.072,-.6,-.64,.026,.026,{col:A,emi:.9,seg:16});
    zcyl(g,0,.03,-.15,-.55,.016,.016,{col:dark});for(let k=0;k<4;k++)cbox(g,0,.095,-.25-k*.09,.006,.004,.03,{col:A,emi:.9});
    rounded(g,0,.1,-.03,.012,.012,.06,{col:panel,e:.5});cbox(g,0,.118,-.6,.004,.008,.004,{col:A,emi:1});
    rounded(g,0,-.045,.035,.021,.056,.029,{col:dark,e:.5},M4.RX(.3));cbox(g,0,-.015,-.03,.006,.004,.035,{col:dark});
    rounded(g,0,.03,.21,.032,.05,.13,{col:panel,e:.4});rounded(g,0,.025,.34,.034,.06,.02,{col:dark,e:.5});
    for(const sd of[-1,1])for(let k=0;k<3;k++)rounded(g,sd*.037,.03,.07+k*.03,.006,.012,.012,{col:COL('#d8b25a'),e:.8});
    rounded(cell,0,0,0,.032,.03,.085,{col:panel,e:.45});for(let k=0;k<5;k++)cbox(cell,0,-.031,-.06+k*.03,.03,.002,.004,{col:dark});
  }else if(kind===6){// WASP SMG
    rounded(g,0,.045,-.05,.03,.048,.13,{col:panel,e:.35});zcyl(g,0,.05,-.16,-.33,.021,.02,{col:dark,seg:14});zcyl(g,0,.05,-.32,-.37,.017,.017,{col:A,emi:.9});
    for(let k=0;k<4;k++)cbox(g,0,.073,-.19-k*.035,.012,.003,.008,{col:A,emi:.9});rounded(g,0,.105,-.04,.012,.014,.05,{col:dark,e:.4});
    g.at(M4.T(0,.0,-.21),gg=>cyl(gg,.016,.014,-.085,0,10,{col:dark}));
    rounded(g,0,-.04,.03,.019,.05,.026,{col:dark,e:.5},M4.RX(.25));cbox(g,0,-.012,-.025,.005,.004,.03,{col:dark});
    for(const sd of[-1,1])cbox(g,sd*.018,.02,.17,.004,.008,.1,{col:dark});cbox(g,0,.02,.27,.025,.035,.008,{col:dark});
    rounded(cell,0,0,0,.016,.075,.022,{col:dark,e:.45});cbox(cell,0,0,-.023,.01,.05,.002,{col:A,emi:1});
  }else{
    rounded(g,0,-.03,.03,.018,.048,.024,{col:dark,e:.5},M4.RX(.2));
    rounded(g,0,.018,-.035,.032,.032,.04,{col:mid,e:.55});
    zcyl(g,0,.018,-.06,-.085,.045,.04,{col:dark,seg:18});
    for(let k=0;k<6;k++){const a=k/6*TAU;g.at(M4.chain(M4.T(0,.018,-.05),M4.RZ(a),M4.T(0,.05,0)),gg=>cbox(gg,0,0,0,.005,.014,.03,{col:panel}));}
    for(const s of[-1,1])cbox(g,s*.033,.02,-.02,.002,.006,.03,{col:A,emi:.9});
    rounded(cell,0,0,0,.026,.026,.012,{col:A,emi:1,e:1});
  }
  return{g,cell};}
function buildHands(kind,t){const r=new Geo(),l=new Geo(),gl=COL(t.glove),ac=COL(t.accent);
  // right hand wraps the grip
  if(kind!==3){rounded(r,0,-.048,.048,.04,.05,.046,{col:gl,e:.6},M4.RX(.28));rounded(r,.004,-.05,.0,.043,.042,.022,{col:gl,e:.6},M4.RX(.28));
    rounded(r,-.034,-.012,.03,.013,.013,.04,{col:gl,e:.8},M4.RX(-.2));cbox(r,.042,-.05,.05,.002,.02,.02,{col:ac,emi:.8});}
  else{rounded(r,0,-.045,.04,.04,.05,.045,{col:gl,e:.6},M4.RX(.2));rounded(r,0,-.045,0,.042,.04,.025,{col:gl,e:.6});cbox(r,.042,-.045,.045,.002,.02,.02,{col:ac,emi:.8});}
  if(kind!==2&&kind!==3){const lz=WPN[kind].lh||-.31,ly=kind===5?.0:kind===6?-.03:0;rounded(l,-.012,-.04+ly,lz,.042,.035,.055,{col:gl,e:.6});rounded(l,.025,-.03+ly,lz,.016,.03,.05,{col:gl,e:.7});rounded(l,-.03,-.02+ly,lz+.02,.012,.03,.012,{col:gl,e:.8});}
  else if(kind===2){rounded(l,-.035,-.05,.035,.03,.05,.045,{col:gl,e:.6},M4.RX(.28));rounded(l,-.03,-.005,.01,.012,.012,.04,{col:gl,e:.8});}
  else{rounded(l,-.26,-.025,-.01,.04,.022,.05,{col:gl,e:.6},M4.RZ(.4));rounded(l,-.25,-.02,-.06,.035,.015,.03,{col:gl,e:.7},M4.RZ(.4));}
  return{r,l};}
function buildTeam(t){const m={};const AR=COL(t.armour),SU=COL(t.suit),AC=COL(t.accent),SK=COL(t.skin),GL=COL(t.glove),HA=COL(t.hair),DK=COL('#2b2f36');
  let g=new Geo();rounded(g,0,0,0,.17,.12,.12,{col:SU,e:.6});rounded(g,0,.04,-.02,.18,.05,.13,{col:DK,e:.5});cbox(g,0,.04,-.15,.03,.025,.005,{col:AC,emi:1});m.pelvis=R.mesh(g);
  g=new Geo();rounded(g,0,.13,0,.15,.13,.11,{col:SU,e:.7});rounded(g,0,.36,-.005,.215,.19,.135,{col:AR,e:.55});rounded(g,0,.34,-.01,.22,.12,.14,{col:DK,e:.6});
  rounded(g,0,.38,.15,.14,.17,.06,{col:DK,e:.5});cbox(g,0,.38,.212,.08,.012,.004,{col:AC,emi:1});cbox(g,0,.36,-.15,.035,.035,.008,{col:AC,emi:1});
  for(const s of[-1,1]){rounded(g,s*.225,.47,0,.085,.065,.095,{col:AR,e:.6});cbox(g,s*.29,.47,0,.004,.02,.05,{col:AC,emi:.9});}
  g.at(M4.T(0,.5,0),gg=>cyl(gg,.058,.055,0,.1,12,{col:SK}));m.torso=R.mesh(g);
  g=new Geo();rounded(g,0,.14,0,.112,.13,.122,{col:SK,e:.9,su:18,sv:12});rounded(g,0,.205,.015,.122,.085,.132,{col:HA,e:.8});rounded(g,0,.15,-.095,.098,.03,.04,{col:AC,emi:1,e:.5});
  for(const s of[-1,1])rounded(g,s*.115,.14,0,.02,.035,.03,{col:DK});m.head=R.mesh(g);
  g=new Geo();limb(g,.29,.06,.05,{col:SU});g.at(M4.T(0,0,-.03),gg=>sq(gg,.075,.07,.075,{col:AR,e:.6}));m.upper=R.mesh(g);
  g=new Geo();limb(g,.27,.05,.042,{col:SU});rounded(g,0,0,-.17,.052,.05,.08,{col:AR,e:.5});cbox(g,0,.048,-.17,.012,.003,.05,{col:AC,emi:1});m.fore=R.mesh(g);
  g=new Geo();limb(g,.45,.09,.066,{col:SU});rounded(g,0,.02,-.18,.1,.075,.12,{col:DK,e:.6});m.thigh=R.mesh(g);
  g=new Geo();limb(g,.44,.066,.05,{col:SU});rounded(g,0,.05,-.02,.06,.05,.06,{col:AR,e:.6});rounded(g,0,.04,-.24,.06,.035,.15,{col:AR,e:.55});m.shin=R.mesh(g);
  g=new Geo();rounded(g,0,-.035,-.06,.058,.05,.13,{col:DK,e:.5});cbox(g,0,-.07,-.06,.06,.012,.13,{col:COL('#15181c')});m.foot=R.mesh(g);
  m.w={};for(const k of[1,2,3,4,5,6]){const w=buildWeapon(k,t.accent),h=buildHands(k,t);m.w[k]={gun:R.mesh(w.g),cell:R.mesh(w.cell),hr:R.mesh(h.r),hl:R.mesh(h.l)};}
  return m;}
function buildModels(){MODELS.teams=TEAMS.map(buildTeam);}

/* ---- pose helpers ---- */
const HIP_STAND=.95,HIP_CROUCH=.62;
function hipY(p){return lerp(HIP_STAND,HIP_CROUCH,p.crouch);}
function eyeH(p){return lerp(1.64,1.24,p.crouch);}
// gun pose offsets from equip/recharge/kick (shared by 1st and 3rd person)
function gunAnim(p){const it=ITEMS[p.slot];let drop=0,roll=0,pit=0,cellOff=0,lw=0,pump=0;
  if(it.pellets&&p.fireCD>0&&p.recharge<=0){const k=1-p.fireCD/it.rate;if(k>.15&&k<.85)pump=Math.sin(Math.PI*(k-.15)/.7);}
  if(p.swapT>0){const e=1-p.swapT/it.equip;drop=1-easeOut(e);}
  if(p.recharge>0&&it.recharge){const e=1-p.recharge/it.recharge;const k=Math.sin(Math.PI*clamp(e*1.05,0,1));roll=.55*k;pit=-.12*k;lw=Math.sin(Math.PI*clamp((e-.1)/.75,0,1));cellOff=lw;}
  if(it.pellets)cellOff=0;return{drop,roll,pit,cellOff,lw,pump};}
function charDraws(p,now){const T=MODELS.teams[p.team],out=[];const yaw=p.yaw;
  let root=M4.chain(M4.T(p.x,p.y,p.z),M4.RY(yaw));
  const dk=p.alive?0:easeOut(p.deathT/.55);if(dk>0)root=M4.chain(root,M4.T(0,0,.25*dk),M4.RX(1.5*dk));
  const lv=M4.dir(M4.RY(-yaw),[p.vx,0,p.vz]),spd=Math.hypot(lv[0],lv[2]);const dirL=spd>.05?[lv[0]/spd,lv[2]/spd]:[0,-1];
  const mv=clamp(spd/4,0,1),ph=p.walkPh;let hy=hipY(p)-Math.abs(Math.sin(ph))*.035*mv+Math.sin(now*1.7)*.006*(1-mv);
  const pelvis=M4.chain(root,M4.T(0,hy,0),M4.RY(Math.sin(ph)*.12*mv));
  const chest=M4.chain(pelvis,M4.T(0,.08,0),M4.RX(-.18*p.crouch-.06*mv),M4.RX(p.pitch*.4),M4.RY(-Math.sin(ph)*.1*mv));
  const head=M4.chain(chest,M4.T(0,.56,0),M4.RX(p.pitch*.45+.06*p.crouch));
  const fwd=M4.dir(root,[0,0,-1]);
  out.push([T.pelvis,pelvis],[T.torso,chest],[T.head,head]);
  for(const s of[-1,1]){const fp=ph+(s>0?0:Math.PI);let foot;
    if(!p.onGround&&p.alive)foot=[s*.13,hy-.6,s>0?-.14:.08];
    else{const st=.36*mv,off=Math.sin(fp)*st,lift=Math.max(0,Math.cos(fp))*.15*mv;const bz=p.crouch>.5?(s>0?-.2:.16):(s>0?-.05:.06);
      foot=[s*.13+dirL[0]*off,.09+lift,bz+dirL[1]*off];}
    const H=M4.pt(pelvis,[s*.1,-.05,0]),F=M4.pt(root,foot),K=ik2(H,F,.45,.44,V.add(fwd,M4.dir(root,[s*.15,0,0])));
    out.push([T.thigh,M4.alignZ(H,V.sub(K,H),fwd)],[T.shin,M4.alignZ(K,V.sub(F,K),fwd)],[T.foot,M4.chain(M4.T(...F),M4.RY(yaw))]);}
  const an=gunAnim(p),W=WPN[p.slot],kick=p.kick||0;
  const gun=M4.chain(chest,M4.T(.1,.36-an.drop*.15,-.22+kick*.04),M4.RX(p.pitch*.6+an.pit-an.drop*.9+kick*.06),M4.RZ(an.roll));
  const wm=T.w[p.slot];out.push([wm.gun,gun],[wm.hr,gun]);
  const cellM=M4.chain(gun,M4.T(W.cell[0],W.cell[1]-an.cellOff*.07,W.cell[2]+an.pump*.075),M4.RX(.15));out.push([wm.cell,cellM]);
  const lwrist=V.add(V.lerp(W.wristL,W.cellL,an.lw),[0,0,an.pump*.075]),lhand=M4.chain(gun,M4.T(...V.sub(lwrist,W.wristL)));out.push([wm.hl,lhand]);
  for(const s of[-1,1]){const S=M4.pt(chest,[s*.2,.44,0]),Wr=M4.pt(gun,s>0?W.wristR:lwrist);const pole=M4.dir(chest,[s*.7,-1,.35]);
    const E=ik2(S,Wr,.29,.27,pole);const up=M4.dir(chest,[0,1,0]);out.push([T.upper,M4.alignZ(S,V.sub(E,S),up)],[T.fore,M4.alignZ(E,V.sub(Wr,E),up)]);}
  p.muzzle3=M4.pt(gun,W.muzzle);
  return out;}
// viewmodel: returns draws (world-space matrices, rendered with vm projection)
const VM={swayX:0,swayY:0,bobPh:0,land:0,lastYaw:0,lastPitch:0};
function vmDraws(p,cam,dt,now){const T=MODELS.teams[p.team],out=[],W=WPN[p.slot],an=gunAnim(p);
  const dy=wrapA(p.yaw-VM.lastYaw),dp=p.pitch-VM.lastPitch;VM.lastYaw=p.yaw;VM.lastPitch=p.pitch;
  VM.swayX=damp(VM.swayX,clamp(dy*2.2,-.06,.06),10,dt);VM.swayY=damp(VM.swayY,clamp(dp*2.2,-.05,.05),10,dt);
  const spd=Math.hypot(p.vx,p.vz),mv=p.onGround?clamp(spd/5,0,1):0;VM.bobPh=p.walkPh;
  VM.land=damp(VM.land,p.landT>0?1:0,p.landT>0?30:8,dt);
  const bx=Math.sin(VM.bobPh)*.012*mv,by=-Math.abs(Math.cos(VM.bobPh))*.01*mv+Math.sin(now*1.6)*.0025-VM.land*.035+(p.onGround?0:.012);
  const anchor=W.vm||[.2,-.2,-.47];
  const kick=p.kick||0,crouchShift=p.crouch*-.012;
  const gun=M4.chain(cam,M4.T(anchor[0]+bx+VM.swayX*.25,anchor[1]+by-an.drop*.22+crouchShift+VM.swayY*.2,anchor[2]+kick*.045),
    M4.RY(VM.swayX*1.1+.075),M4.RX(-VM.swayY*.8+kick*.07+an.pit-an.drop*.9),M4.RZ(an.roll-.07+VM.swayX*.6+Math.sin(VM.bobPh)*.02*mv));
  const wm=T.w[p.slot];out.push([wm.gun,gun],[wm.hr,gun]);
  const cellM=M4.chain(gun,M4.T(W.cell[0],W.cell[1]-an.cellOff*.07,W.cell[2]+an.pump*.075),M4.RX(.15));out.push([wm.cell,cellM]);
  const lwrist=V.add(V.lerp(W.wristL,W.cellL,an.lw),[0,0,an.pump*.075]);out.push([wm.hl,M4.chain(gun,M4.T(...V.sub(lwrist,W.wristL)))]);
  const up=M4.dir(cam,[0,1,0]);
  for(const s of[-1,1]){const S=M4.pt(cam,[s*.24,-.46,.16]),Wr=M4.pt(gun,s>0?W.wristR:lwrist),pole=M4.dir(cam,[s*.9,-1,.2]);
    const E=ik2(S,Wr,.3,.28,pole);out.push([T.fore,M4.alignZ(E,V.sub(Wr,E),up)]);}
  return{draws:out,muzzle:M4.pt(gun,W.muzzle),cell:M4.pt(cellM,[0,0,0])};}
// hitboxes derived from the same proportions as the rendered model
function hitboxes(p){const hy=p.y+hipY(p),c=p.crouch,fwd=[-Math.sin(p.yaw),0,-Math.cos(p.yaw)];const lean=.1*c;
  const ch=[p.x+fwd[0]*lean,hy+.42,p.z+fwd[2]*lean];
  return{head:{c:[p.x+fwd[0]*lean*1.6,hy+.78-.04*c,p.z+fwd[2]*lean*1.6],r:.15},
    body:{a:[p.x,hy-.02,p.z],b:ch,r:.23},legs:{a:[p.x,p.y+.12,p.z],b:[p.x,hy-.08,p.z],r:.19}};}
