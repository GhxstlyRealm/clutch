/* ================= FRAME RENDERING ================= */
const SUN=V.norm([-.48,.78,-.4]);
const LIGHT={sunC:COL('#fff1dc').map(v=>v*3.1),sky:[.36,.46,.62],gnd:[.42,.33,.24],fog:[.62,.68,.74],fogD:.0065,exp:1.05};
const CAM={pos:[0,0,0],yaw:0,pitch:0,vfov:1,aspect:16/9,VP:null,camM:null,vmVP:null,fovKick:0,shake:0};
let LVP=null,FX_N=0;
function computeLVP(){const c=[24,0,16],eye=V.add(c,V.mul(SUN,60));const view=M4.look(eye,c,[0,1,0]);let mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];
  for(const x of[0,48])for(const y of[0,13])for(const z of[0,32]){const p=M4.pt(view,[x,y,z]);for(let k=0;k<3;k++){mn[k]=Math.min(mn[k],p[k]);mx[k]=Math.max(mx[k],p[k]);}}
  LVP=M4.mul(M4.ortho(mn[0]-1,mx[0]+1,mn[1]-1,mx[1]+1,-mx[2]-5,-mn[2]+5),view);}
function setLit(P,VP,fogD){const gl=R.gl;gl.useProgram(P.p);
  gl.uniformMatrix4fv(P.u('uVP'),false,VP);gl.uniformMatrix4fv(P.u('uLVP'),false,LVP);
  gl.uniform3fv(P.u('uSun'),SUN);gl.uniform3fv(P.u('uSunC'),LIGHT.sunC);gl.uniform3fv(P.u('uSky'),LIGHT.sky);gl.uniform3fv(P.u('uGnd'),LIGHT.gnd);
  gl.uniform3fv(P.u('uCam'),CAM.pos);gl.uniform3fv(P.u('uFog'),LIGHT.fog);gl.uniform1f(P.u('uFogD'),fogD);gl.uniform1f(P.u('uExp'),LIGHT.exp);
  gl.uniform3fv(P.u('uTint'),[1,1,1]);gl.uniform1f(P.u('uShOn'),R.shTex?1:0);gl.uniform1f(P.u('uTexel'),R.shSize?1/R.shSize:0);
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,R.shTex||R.dummySh);gl.uniform1i(P.u('uSh'),1);gl.uniform1i(P.u('uTex'),0);gl.activeTexture(gl.TEXTURE0);
  gl.uniform1f(P.u('uFlash'),0);
  const pl=new Float32Array(8),plc=new Float32Array(6);let k=0;for(const L of FRAME_LIGHTS.slice(0,2)){pl.set([...L.p,L.i],k*4);plc.set(L.c,k*3);k++;}
  gl.uniform4fv(P.u('uPL'),pl);gl.uniform3fv(P.u('uPLC'),plc);}
let FRAME_LIGHTS=[];
function drawDraws(P,draws,shadow){const gl=R.gl;for(const[m,M]of draws){gl.uniformMatrix4fv(P.u('uModel'),false,M);gl.bindVertexArray(m.vao);gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_INT,0);}}
const IDM=M4.I();
function drawWorld(P,shadow){const gl=R.gl;gl.uniformMatrix4fv(P.u('uModel'),false,IDM);
  for(const b of MAP.batches){const m=b.mat;gl.bindTexture(gl.TEXTURE_2D,TEX[m.tex]);gl.uniform1f(P.u('uAlpha'),m.alpha||0);
    if(!shadow){gl.uniform1f(P.u('uSpec'),m.spec||.05);}
    if(m.cull===false)gl.disable(gl.CULL_FACE);else gl.enable(gl.CULL_FACE);
    gl.bindVertexArray(b.mesh.vao);gl.drawElements(gl.TRIANGLES,b.mesh.n,gl.UNSIGNED_INT,0);}
  gl.enable(gl.CULL_FACE);}
/* fx quads */
function fxQuad(a,b,c,d,ua,ub,uc,ud,col){const D=R.fxData;if(FX_N>=4000)return;let o=FX_N*54;
  for(const[p,u]of[[a,ua],[b,ub],[c,uc],[a,ua],[c,uc],[d,ud]]){D[o++]=p[0];D[o++]=p[1];D[o++]=p[2];D[o++]=u[0];D[o++]=u[1];D[o++]=col[0];D[o++]=col[1];D[o++]=col[2];D[o++]=col[3];}FX_N++;}
function fxBill(p,s,col,rot=0){const r=[CAM.camM[0],CAM.camM[1],CAM.camM[2]],u=[CAM.camM[4],CAM.camM[5],CAM.camM[6]];const c=Math.cos(rot)*s,sn=Math.sin(rot)*s;
  const R1=V.add(V.mul(r,c),V.mul(u,sn)),U1=V.add(V.mul(r,-sn),V.mul(u,c));
  fxQuad(V.sub(V.sub(p,R1),U1),V.sub(V.add(p,R1),U1),V.add(V.add(p,R1),U1),V.add(V.sub(p,R1),U1),[0,0],[1,0],[1,1],[0,1],col);}
function fxBeam(a,b,w,col,eye){const d=V.sub(b,a);let s=V.cross(d,V.sub(eye,a));if(V.len(s)<1e-6)return;s=V.mul(V.norm(s),w/2);
  fxQuad(V.sub(a,s),V.add(a,s),V.add(b,s),V.sub(b,s),[.5,0],[.5,1],[.5,1],[.5,0],col);}
function fxDecal(p,n,s,col){let t=V.cross(n,Math.abs(n[1])<.9?[0,1,0]:[1,0,0]);t=V.mul(V.norm(t),s);const b=V.mul(V.norm(V.cross(n,t)),s);
  fxQuad(V.sub(V.sub(p,t),b),V.sub(V.add(p,t),b),V.add(V.add(p,t),b),V.add(V.sub(p,t),b),[0,0],[1,0],[1,1],[0,1],col);}
function flushFx(VP,tex,additive){const gl=R.gl;if(!FX_N)return;const P=R.P.fx;gl.useProgram(P.p);gl.uniformMatrix4fv(P.u('uVP'),false,VP);gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,additive?gl.ONE:gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.disable(gl.CULL_FACE);
  gl.bindVertexArray(R.fxVAO);gl.bindBuffer(gl.ARRAY_BUFFER,R.fxBuf);gl.bufferSubData(gl.ARRAY_BUFFER,0,R.fxData,0,FX_N*54);gl.drawArrays(gl.TRIANGLES,0,FX_N*6);
  gl.depthMask(true);gl.disable(gl.BLEND);gl.enable(gl.CULL_FACE);FX_N=0;}

let lastVm=null;
function renderFrame(dt,now){const gl=R.gl,cv=R.canvas,me=Game.fighters[0],bot=Game.fighters[1];
  const W=cv.width,H=cv.height;CAM.aspect=W/H;
  // camera
  CAM.fovKick=damp(CAM.fovKick,me.dashT>0?7:0,me.dashT>0?18:6,dt);
  let eye=[me.x,me.y+eyeH(me)-VM.land*.06,me.z],yaw=me.yaw+me.recY,pitch=me.pitch+me.recP,roll=0;
  if(!me.alive){const k=easeOut(me.deathT/.7);eye[1]=lerp(eye[1],me.y+.35,k);roll=.35*k;pitch=lerp(pitch,-.25,k);}
  CAM.shake=Math.max(0,CAM.shake-dt*3);const sh=CAM.shake*CAM.shake*.02;yaw+=(Math.random()-.5)*sh;pitch+=(Math.random()-.5)*sh;
  CAM.pos=eye;const hf=(lerp(SETTINGS.fov,32,me.ads||0)+CAM.fovKick)*Math.PI/180;CAM.vfov=2*Math.atan(Math.tan(hf/2)/CAM.aspect);
  CAM.camM=M4.chain(M4.T(...eye),M4.RY(yaw),M4.RX(pitch),M4.RZ(roll));const view=M4.rinv(CAM.camM);
  CAM.VP=M4.mul(M4.persp(CAM.vfov,CAM.aspect,.04,220),view);
  CAM.vmVP=M4.mul(M4.persp(58*Math.PI/180,CAM.aspect,.01,8),view);
  // viewmodel pose (needed for muzzle position before tracers are built)
  let vm=me.alive&&Game.phase!=='match'?vmDraws(me,CAM.camM,dt,now):null;lastVm=vm;if(vm&&(me.ads||0)>.55)vm=null;
  // lights from muzzle flashes
  FRAME_LIGHTS=[];if(me.flash>0&&vm)FRAME_LIGHTS.push({p:vm.muzzle,i:me.flash/.06*1.6,c:hexRGB(TEAMS[0].accent)});
  const botDraws=charDraws(bot,now);if(bot.flash>0&&bot.muzzle3)FRAME_LIGHTS.push({p:bot.muzzle3,i:bot.flash/.06*1.6,c:hexRGB(TEAMS[1].accent)});
  const meDraws=SETTINGS.shadows!=='off'?charDraws(me,now):null;
  while(FRAME_LIGHTS.length<2)FRAME_LIGHTS.push({p:[0,-50,0],i:0,c:[0,0,0]});
  // shadow pass
  if(R.shTex){const P=R.P.sh;gl.bindFramebuffer(gl.FRAMEBUFFER,R.shFB);gl.viewport(0,0,R.shSize,R.shSize);gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.5,3);gl.useProgram(P.p);gl.uniformMatrix4fv(P.u('uLVP'),false,LVP);gl.uniform1i(P.u('uTex'),0);gl.activeTexture(gl.TEXTURE0);
    gl.disable(gl.CULL_FACE);drawWorld(P,true);gl.disable(gl.CULL_FACE);gl.uniform1f(P.u('uAlpha'),0);drawDraws(P,botDraws);if(meDraws)drawDraws(P,meDraws);
    gl.disable(gl.POLYGON_OFFSET_FILL);gl.bindFramebuffer(gl.FRAMEBUFFER,null);}
  gl.viewport(0,0,W,H);gl.clearColor(.6,.7,.8,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  // sky
  {const P=R.P.sky;gl.useProgram(P.p);gl.disable(gl.DEPTH_TEST);gl.depthMask(false);
    gl.uniform3fv(P.u('uF'),M4.dir(CAM.camM,[0,0,-1]));gl.uniform3fv(P.u('uR'),M4.dir(CAM.camM,[1,0,0]));gl.uniform3fv(P.u('uU'),M4.dir(CAM.camM,[0,1,0]));
    const ty=Math.tan(CAM.vfov/2);gl.uniform2f(P.u('uTan'),ty*CAM.aspect,ty);gl.uniform3fv(P.u('uSun'),SUN);gl.uniform1f(P.u('uExp'),LIGHT.exp);
    gl.bindVertexArray(R.emptyVAO);gl.drawArrays(gl.TRIANGLES,0,3);gl.depthMask(true);gl.enable(gl.DEPTH_TEST);}
  // world
  const P=R.P.lit;setLit(P,CAM.VP,LIGHT.fogD);gl.activeTexture(gl.TEXTURE0);gl.uniform1f(P.u('uRim'),0);gl.uniform1f(P.u('uAO'),1);
  drawWorld(P,false);
  gl.bindTexture(gl.TEXTURE_2D,TEX.white);gl.uniform1f(P.u('uAlpha'),0);gl.uniform1f(P.u('uSpec'),.45);gl.uniform1f(P.u('uAO'),0);
  gl.uniform1f(P.u('uRim'),.55);gl.uniform3fv(P.u('uRimC'),COL(TEAMS[1].accent).map(v=>v*.6));drawDraws(P,botDraws);gl.uniform1f(P.u('uRim'),0);
  // decals + additive fx
  const fx=Game.fx;for(const d of fx.decals){const a=Math.min(1,d.life/1.5);fxDecal(d.p,d.n,d.size,[1,1,1,.85*a]);}flushFx(CAM.VP,TEX.scorch,false);
  for(const d of fx.decals){const k=d.life/d.max;if(k>.6){const a=(k-.6)/.4;fxDecal(V.add(d.p,V.mul(d.n,.002)),d.n,d.size*.8,[d.col[0],d.col[1],d.col[2],a]);}}
  for(const t of fx.tracers){const a=t.life/t.max;const w=t.w||1;fxBeam(t.a,t.b,.09*w,[t.col[0],t.col[1],t.col[2],.45*a],eye);fxBeam(t.a,t.b,.025*w,[1,1,1,.95*a],eye);}
  for(const q of fx.parts){const a=q.life/q.max;if(q.streak){const tail=V.sub(q.p,V.mul(q.v,.035));fxBeam(q.p,tail,q.size,[q.col[0],q.col[1],q.col[2],a],eye);}
    else if(q.smoke){}else fxBill(q.p,q.size*(1.4-a*.4),[q.col[0],q.col[1],q.col[2],a]);}
  if(bot.flash>0&&bot.muzzle3){const a=bot.flash/.06,c=hexRGB(TEAMS[1].accent);fxBill(bot.muzzle3,.22*a+.08,[c[0],c[1],c[2],.9*a],Math.random()*3);fxBill(bot.muzzle3,.08,[1,1,1,a]);}
  flushFx(CAM.VP,TEX.glow,true);
  for(const q of fx.parts)if(q.smoke){const a=q.life/q.max;fxBill(q.p,q.size*(2-a),[.8,.78,.75,.25*a]);}flushFx(CAM.VP,TEX.glow,false);
  // viewmodel
  if(vm){gl.clear(gl.DEPTH_BUFFER_BIT);setLit(P,CAM.vmVP,0);gl.bindTexture(gl.TEXTURE_2D,TEX.white);gl.uniform1f(P.u('uAlpha'),0);gl.uniform1f(P.u('uSpec'),.7);gl.uniform1f(P.u('uAO'),0);gl.uniform1f(P.u('uShOn'),0);gl.uniform1f(P.u('uRim'),.35);gl.uniform3fv(P.u('uRimC'),[.55,.6,.7]);
    if(me.recharge>0){gl.uniform1f(P.u('uFlash'),0);}drawDraws(P,vm.draws);
    if(me.flash>0){const a=me.flash/.06,c=hexRGB(TEAMS[0].accent);fxBill(vm.muzzle,.07*a+.03,[c[0],c[1],c[2],a],Math.random()*3);fxBill(vm.muzzle,.03,[1,1,1,a]);flushFx(CAM.vmVP,TEX.glow,true);}
    if(me.recharge>0){const it=ITEMS[me.slot],k=1-me.recharge/it.recharge;fxBill(vm.cell,.025+.02*Math.sin(now*20),[.4,1,.9,.5*k]);flushFx(CAM.vmVP,TEX.glow,true);}}
  gl.bindVertexArray(null);}
// world-space start point for local tracers: project viewmodel muzzle to screen, then push into the world at short depth
function localMuzzleWorld(){if(!lastVm)return CAM.pos;const c=M4.pt(CAM.vmVP,lastVm.muzzle),w=CAM.vmVP[3]*lastVm.muzzle[0]+CAM.vmVP[7]*lastVm.muzzle[1]+CAM.vmVP[11]*lastVm.muzzle[2]+CAM.vmVP[15];
  const nx=c[0]/w,ny=c[1]/w,ty=Math.tan(CAM.vfov/2),tx=ty*CAM.aspect;const f=M4.dir(CAM.camM,[0,0,-1]),r=M4.dir(CAM.camM,[1,0,0]),u=M4.dir(CAM.camM,[0,1,0]);
  const d=V.add(f,V.add(V.mul(r,nx*tx),V.mul(u,ny*ty)));return V.add(CAM.pos,V.mul(d,.7));}
