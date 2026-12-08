/* ================= MAP: "SOLACE" MEDITERRANEAN COURTYARD ================= */
const MATS={
  cobble:{tex:'cobble'},paving:{tex:'paving'},plaster:{tex:'plaster'},plaster2:{tex:'plaster2'},ashlar:{tex:'ashlar'},trim:{tex:'trim',spec:.08},
  roof:{tex:'roof',spec:.12},wood:{tex:'wood'},crate:{tex:'crate'},door:{tex:'door'},window:{tex:'window',spec:.9},shutter:{tex:'shutter'},
  soil:{tex:'soil'},water:{tex:'water',spec:1.2},white:{tex:'white',spec:.25},
  leaves:{tex:'leaves',alpha:.5,cull:false},cypress:{tex:'cypress',alpha:.5,cull:false},awning:{tex:'awning',cull:false},cloth:{tex:'white',cull:false},
};
const MAP={W:48,D:32,cols:[],blocks:[],geos:{},spawns:[{x:4,z:16,yaw:-Math.PI/2},{x:44,z:16,yaw:Math.PI/2}]};
const G=m=>MAP.geos[m]||(MAP.geos[m]=new Geo());
function solid(x0,y0,z0,x1,y1,z1,tag){MAP.cols.push({x0:Math.min(x0,x1),y0:Math.min(y0,y1),z0:Math.min(z0,z1),x1:Math.max(x0,x1),y1:Math.max(y0,y1),z1:Math.max(z0,z1),tag});}
let FRAME=null;
function withFrame(M,fn){const snap={};for(const k in MAP.geos)snap[k]=MAP.geos[k].n;const prev=FRAME;FRAME=M;fn();FRAME=prev;
  for(const k in MAP.geos)MAP.geos[k].xf(snap[k]||0,M);}
function lsolid(x0,y0,z0,x1,y1,z1,tag){const a=M4.pt(FRAME,[x0,y0,z0]),b=M4.pt(FRAME,[x1,y1,z1]);solid(a[0],a[1],a[2],b[0],b[1],b[2],tag);}
function insideBlock(x,z,self){return MAP.blocks.some(b=>b!==self&&x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1);}
const C_IRON=COL('#2b2520'),C_TERRA=COL('#b4603e'),C_TERRA2=COL('#9c4c30');

/* ---------- props ---------- */
function crate(x,z,s=1.1,y=0,rot=0){const h=s;G('crate');withFrame(M4.chain(M4.T(x+s/2,y,z+s/2),M4.RY(rot)),()=>box(G('crate'),-s/2,0,-s/2,s/2,h,s/2,{unit:true}));
  const e=rot?s*0.62:s/2;solid(x+s/2-e,y,z+s/2-e,x+s/2+e,y+h,z+s/2+e,'crate');}
function barrel(x,z){const g=G('wood');g.at(M4.T(x,0,z),gg=>{cyl(gg,.3,.33,0,.45,14,{s:1,caps:false});cyl(gg,.33,.3,.45,.92,14,{s:1});});
  const w=G('white');w.at(M4.T(x,0,z),gg=>{for(const y of[.12,.78])cyl(gg,.315,.315,y,y+.05,14,{col:C_IRON,caps:false});cyl(gg,.34,.34,.43,.48,14,{col:C_IRON,caps:false});});
  solid(x-.33,0,z-.33,x+.33,.92,z+.33,'barrel');}
function foliage(x,y,z,rx,ry,rz,mat='leaves',core='#3f5a2c'){G('white').at(M4.T(x,y,z),g=>sq(g,rx*.8,ry*.8,rz*.8,{col:COL(core),su:12,sv:8}));
  G(mat).at(M4.T(x,y,z),g=>sq(g,rx,ry,rz,{su:14,sv:9}));}
function pot(x,z,r=.38,h=.55,plant='bush'){G('white').at(M4.T(x,0,z),g=>{cyl(g,r*.75,r,0,h,16,{col:C_TERRA});cyl(g,r+.04,r+.04,h-.07,h,16,{col:C_TERRA2});});
  G('soil').at(M4.T(x,0,z),g=>cyl(g,r*.95,r*.95,h-.05,h-.04,12,{s:.5}));
  if(plant==='bush'){foliage(x,h+.32,z,r*1.15,.4,r*1.15);foliage(x+.12,h+.62,z-.05,r*.75,.3,r*.75);}
  else if(plant==='cypress'){G('wood').at(M4.T(x,0,z),g=>cyl(g,.07,.05,h,h+.6,6));foliage(x,h+2.2,z,.55,1.9,.55,'cypress','#22381f');foliage(x,h+3.7,z,.32,.8,.32,'cypress','#22381f');}
  else if(plant==='flowers'){foliage(x,h+.25,z,r*1.1,.3,r*1.1);for(let k=0;k<7;k++){const a=k*2.4;G('white').at(M4.T(x+Math.cos(a)*r*.7,h+.42,z+Math.sin(a)*r*.7),g=>sq(g,.06,.05,.06,{col:COL(k%2?'#e0465c':'#f2a3c0'),su:6,sv:4}));}}
  solid(x-r,0,z-r,x+r,h+.3,z+r,'pot');}
function lantern(x,y,z){G('white').at(M4.T(x,y,z),g=>{cbox(g,0,.16,0,.1,.02,.1,{col:C_IRON});cbox(g,0,0,0,.075,.14,.075,{col:COL('#ffd08a'),emi:.75});cbox(g,0,-.16,0,.09,.02,.09,{col:C_IRON});cbox(g,0,.26,0,.015,.1,.015,{col:C_IRON});});}
function column(x,z,h){const a=G('ashlar'),t=G('trim');box(a,x-.34,0,z-.34,x+.34,.38,z+.34,{s:1});
  t.at(M4.T(x,0,z),g=>{cyl(g,.31,.27,.38,.5,18,{s:1});cyl(g,.24,.205,.5,h-.42,18,{s:1,caps:false});cyl(g,.21,.3,h-.42,h-.28,18,{s:1});});
  box(t,x-.36,h-.28,z-.36,x+.36,h,z+.36,{s:1});solid(x-.34,0,z-.34,x+.34,h,z+.34,'column');}
function bunting(a,b,sag,n){const cols=['#c4473a','#e9c46a','#2a9d8f','#f4f1de','#3d6b8c'];
  for(let k=0;k<n;k++){const t0=(k+.15)/n,t1=(k+.85)/n,tm=(k+.5)/n;const P=t=>{const p=V.lerp(a,b,t);p[1]-=sag*4*t*(1-t);return p;};
    const p0=P(t0),p1=P(t1),pm=P(tm);G('cloth').tri(p0,p1,[pm[0],pm[1]-.32,pm[2]],{col:COL(cols[k%cols.length])});}
  for(let k=0;k<24;k++){const P=t=>{const p=V.lerp(a,b,t);p[1]-=sag*4*t*(1-t);return p;};const p0=P(k/24),p1=P((k+1)/24);
    G('white').tri(p0,p1,[p1[0],p1[1]-.015,p1[2]],{col:C_IRON});G('white').tri(p0,[p1[0],p1[1]-.015,p1[2]],[p0[0],p0[1]-.015,p0[2]],{col:C_IRON});}}

/* ---------- roofs ---------- */
function gableRoof(b){const x0=b.x0,z0=b.z0,x1=b.x1,z1=b.z1,h=b.h;const axis=b.ridge||((x1-x0)>=(z1-z0)?'x':'z');
  const cx=(x0+x1)/2,cz=(z0+z1)/2,A=(axis==='x'?(x1-x0):(z1-z0))/2,B=(axis==='x'?(z1-z0):(x1-x0))/2,ov=.38,rise=Math.min(2.1,B*.62),yE=h-ov*rise/B,th=.14;
  const M=axis==='x'?M4.T(cx,0,cz):M4.chain(M4.T(cx,0,cz),M4.RY(Math.PI/2));
  withFrame(M,()=>{const r=G('roof'),L=2*(A+ov);
    for(const s of[-1,1]){// s=-1 north(-z) slope
      const eave=[-(A+ov),yE,s*(B+ov)],ridge=[-(A+ov),h+rise,0];const W=V.sub(ridge,eave);
      // top surface: U along +x, W up-slope; orient outward
      let p=eave,U=[L,0,0];if(V.dot(V.cross(U,W),[0,1,0])<0){p=V.add(eave,U);U=[-L,0,0];}
      r.face(p,U,W,{s:2});
      let p2=V.add(eave,[0,-th,0]),U2=[L,0,0];if(V.dot(V.cross(U2,W),[0,1,0])>0){p2=V.add(p2,U2);U2=[-L,0,0];}
      r.face(p2,U2,W,{s:2,col:COL('#8a6e5a')});
      // fascia
      r.quad([-(A+ov),yE,s*(B+ov)],[A+ov,yE,s*(B+ov)],[A+ov,yE-th,s*(B+ov)],[-(A+ov),yE-th,s*(B+ov)],{out:[0,0,s],col:COL('#7a3a26')});
      // verge edges
      for(const e of[-1,1])r.quad([e*(A+ov),yE,s*(B+ov)],[e*(A+ov),h+rise,0],[e*(A+ov),h+rise-th,0],[e*(A+ov),yE-th,s*(B+ov)],{out:[e,0,0],col:COL('#7a3a26')});}
    r.at(M4.chain(M4.T(0,h+rise+.02,0),M4.RZ(Math.PI/2)),g=>cyl(g,.11,.11,-(A+ov+.02),A+ov+.02,10,{s:.5}));
    const w=G(b.mat||'plaster');for(const e of[-1,1]){const xx=e*A;if((axis==='x'&&((e<0&&x0<=0.01)||(e>0&&x1>=47.99)))||(axis==='z'&&((e<0&&z1>=31.99)||(e>0&&z0<=0.01))))continue;
      w.tri([xx,h,-B],[xx,h,B],[xx,h+rise,0],{out:[e,0,0],s:3,col:b.col});}
  });}
function hipRoof(b){const x0=b.x0,z0=b.z0,x1=b.x1,z1=b.z1,h=b.h,ov=.4;const ex0=x0-ov,ex1=x1+ov,ez0=z0-ov,ez1=z1+ov,hx=(x1-x0)/2,hz=(z1-z0)/2,cx=(x0+x1)/2,cz=(z0+z1)/2;
  const m=Math.min(hx,hz),rise=Math.min(2.4,m*.75),yE=h-ov*rise/m,yr=h+rise,r=G('roof');
  const rx=hx>hz?hx-hz:0,rz=hz>hx?hz-hx:0;const R0=[cx-rx,yr,cz-rz],R1=[cx+rx,yr,cz+rz];
  const c00=[ex0,yE,ez0],c10=[ex1,yE,ez0],c11=[ex1,yE,ez1],c01=[ex0,yE,ez1];
  r.quad(c00,c10,hx>=hz?R1:R0,R0,{out:[0,1,-1],s:2});r.quad(c11,c01,R0,hx>=hz?R1:R1,{out:[0,1,1],s:2});
  r.quad(c10,c11,R1,hx>=hz?R1:R0,{out:[1,1,0],s:2});r.quad(c01,c00,R0,R0,{out:[-1,1,0],s:2});
  r.quad(c00,c10,[ex1,yE-.14,ez0],[ex0,yE-.14,ez0],{out:[0,0,-1],col:COL('#7a3a26')});r.quad(c11,c01,[ex0,yE-.14,ez1],[ex1,yE-.14,ez1],{out:[0,0,1],col:COL('#7a3a26')});
  r.quad(c10,c11,[ex1,yE-.14,ez1],[ex1,yE-.14,ez0],{out:[1,0,0],col:COL('#7a3a26')});r.quad(c01,c00,[ex0,yE-.14,ez0],[ex0,yE-.14,ez1],{out:[-1,0,0],col:COL('#7a3a26')});
  r.quad(c00,c01,c11,c10,{out:[0,-1,0],col:COL('#8a6e5a')});
  cbox(G('trim'),cx,yr+.25,cz,.12,.3,.12,{s:1});}
function flatRoof(b,sk){const t=G('trim'),x0=b.x0,z0=b.z0,x1=b.x1,z1=b.z1,h=b.h,w=G(b.mat||'plaster');
  for(const[a0,c0,a1,c1]of[[x0,z0,x1,z0+.25],[x0,z1-.25,x1,z1],[x0,z0,x0+.25,z1],[x1-.25,z0,x1,z1]])box(w,a0,h,c0,a1,h+.7,c1,{s:3,col:b.col});
  box(G('roof'),x0-.06,h+.7,z0-.06,x1+.06,h+.82,z1+.06,{s:2});}

/* ---------- facades ---------- */
const SHUTTERS=['#4f7f6a','#3d6b8c','#7f9a6b','#6d4b33','#4c6f86','#8a5a3c'];
function windowEl(r,u,yb,w,h,opt){const t=G('trim');G('window').face([u-w/2,yb,.012],[w,0,0],[0,h,0],{unit:true});
  box(t,u-w/2-.14,yb-.12,0,u+w/2+.14,yb,.16,{s:1});box(t,u-w/2-.12,yb+h,0,u+w/2+.12,yb+h+.18,.09,{s:1});
  box(t,u-w/2-.1,yb,0,u-w/2,yb+h,.07,{s:1});box(t,u+w/2,yb,0,u+w/2+.1,yb+h,.07,{s:1});
  if(opt.shutter){const c=COL(opt.shutter);box(G('shutter'),u-w/2-.1-w*.5,yb,.02,u-w/2-.1,yb+h,.055,{unit:true,col:c});box(G('shutter'),u+w/2+.1,yb,.02,u+w/2+.1+w*.5,yb+h,.055,{unit:true,col:c});}
  if(opt.bars){for(let k=1;k<6;k++)box(G('white'),u-w/2+k*w/6-.012,yb,.05,u-w/2+k*w/6+.012,yb+h,.075,{col:C_IRON});box(G('white'),u-w/2,yb+h*.5,.05,u+w/2,yb+h*.5+.025,.075,{col:C_IRON});}
  if(opt.flowers){box(G('white'),u-w/2,yb-.36,.02,u+w/2,yb-.14,.26,{col:C_TERRA});
    for(let k=0;k<4;k++){const px=u-w/2+.14+k*(w-.28)/3;G('leaves').at(M4.T(px,yb-.08,.15),g=>sq(g,.17,.13,.12,{su:10,sv:6}));
      G('white').at(M4.T(px+.04,yb-.02,.2),g=>sq(g,.05,.04,.05,{col:COL(r()<.5?'#d6344d':'#f08fb0'),su:6,sv:4}));}}}
function doorEl(r,u){const w=1.25,h=2.35,t=G('trim');box(G('door'),u-w/2,0,0,u+w/2,h,.05,{unit:true});
  box(t,u-w/2-.2,0,0,u-w/2,h,.11,{s:1});box(t,u+w/2,0,0,u+w/2+.2,h,.11,{s:1});box(t,u-w/2-.26,h,0,u+w/2+.26,h+.3,.13,{s:1});
  box(t,u-.12,h-.02,0,u+.12,h+.36,.16,{s:1});box(G('ashlar'),u-w/2-.3,0,0,u+w/2+.3,.12,.42,{s:1});if(r()<.6)lantern(u+w/2+.45,h+.05,.14);}
function balconyEl(r,u,yb,w){windowEl(r,u,yb,1.1,2.05,{});const t=G('trim'),d=.85;box(t,u-w/2,yb-.16,0,u+w/2,yb,d,{s:1});
  for(const cx of[u-w/2+.25,u,u+w/2-.25])box(t,cx-.08,yb-.48,0,cx+.08,yb-.16,.5,{s:1});
  const ir=G('white');box(ir,u-w/2,yb+.96,d-.07,u+w/2,yb+1.01,d-.01,{col:C_IRON});
  for(const e of[-1,1])box(ir,u+e*w/2-.03*e-.015,yb+.96,0,u+e*w/2-.03*e+.015,yb+1.01,d,{col:C_IRON});
  for(let x=u-w/2+.06;x<u+w/2;x+=.13)box(ir,x-.011,yb,d-.05,x+.011,yb+.97,d-.03,{col:C_IRON});
  for(const e of[-1,1]){for(let z=.1;z<d;z+=.13)box(ir,u+e*w/2-.04*e-.011,yb,z-.011,u+e*w/2-.04*e+.011,yb+.97,z+.011,{col:C_IRON});}
  for(const e of[-1,1]){const px=u+e*(w/2-.32);G('white').at(M4.T(px,yb,.45),g=>cyl(g,.13,.17,0,.3,10,{col:C_TERRA}));G('leaves').at(M4.T(px,yb+.46,.45),g=>sq(g,.24,.26,.24,{su:10,sv:7}));}
  // hanging plant spill
  G('leaves').at(M4.T(u-w/2+.4,yb-.1,d-.02),g=>sq(g,.35,.28,.08,{su:10,sv:6}));
  lsolid(u-w/2,yb-.5,0,u+w/2,yb+1.01,d,'balcony');}
function ivyEl(r,u,top){for(let k=0;k<5;k++){const px=u+r.r(-.9,.9),py=r.r(.4,top),rx=r.r(.5,.9),ry=r.r(.3,.55);G('leaves').at(M4.T(px,py,.05),g=>sq(g,rx,ry,.1,{su:10,sv:7}));}}

function facades(b,r){const faces=[];const{x0,z0,x1,z1,h}=b;
  if(z1<31.99)faces.push({o:[x0,0,z1],t:[1,0,0],n:[0,0,1],L:x1-x0});
  if(z0>0.01)faces.push({o:[x1,0,z0],t:[-1,0,0],n:[0,0,-1],L:x1-x0});
  if(x1<47.99)faces.push({o:[x1,0,z1],t:[0,0,-1],n:[1,0,0],L:z1-z0});
  if(x0>0.01)faces.push({o:[x0,0,z0],t:[0,0,1],n:[-1,0,0],L:z1-z0});
  const floors=Math.max(1,Math.floor((h-.6)/3.1));
  for(const f of faces){if(f.L<2.2)continue;const M=M4.basis(f.o,f.t,[0,1,0],f.n);const n=Math.max(1,Math.floor((f.L-1.4)/2.8));const sp=(f.L-1.4)/n;
    const shut=r.pick(SHUTTERS);let balc=f.L>6&&floors>1&&r()<.75?1+r.i(n):-1;let doors=0;
    withFrame(M,()=>{for(let k=0;k<n;k++){const u=.7+(k+.5)*sp;
      const wp=V.add(V.add(f.o,V.mul(f.t,u)),V.mul(f.n,.6));if(insideBlock(wp[0],wp[2],b)||wp[0]<.5||wp[0]>47.5||wp[2]<.5||wp[2]>31.5)continue;
      if(b.noGround!==true){const q=r();if(q<.28&&doors<2&&sp>1.9){doorEl(r,u);doors++;}else if(q<.68)windowEl(r,u,1.05,.95,1.35,{bars:true});else if(q<.85)ivyEl(r,u,2.6);}
      for(let fl=1;fl<floors;fl++){const yb=fl*3.1+.25;if(yb+1.5>h-.2)break;
        if(fl===1&&k===balc-1&&sp>1.9){balconyEl(r,u,fl*3.1+.05,Math.min(sp-.25,2.2));continue;}
        if(r()<.82)windowEl(r,u,yb,.95,1.5,{shutter:r()<.85?shut:null,flowers:r()<.35});}}});}}

function building(b){MAP.blocks.push(b);const r=RNG(b.seed||Math.floor(b.x0*131+b.z0*17+b.h*7));b.col=b.tint?COL(b.tint):WHITE;
  const{x0,z0,x1,z1,h}=b;let sk='ny';if(x0<=.01)sk+='nx';if(x1>=47.99)sk+='px';if(z0<=.01)sk+='nz';if(z1>=31.99)sk+='pz';
  const wm=b.mat||'plaster';box(G(wm),x0,0,z0,x1,h,z1,{s:wm==='ashlar'?2:3,col:b.col,skip:sk+(b.roof==='flat'?'':'py')});
  solid(x0,0,z0,x1,h+(b.roof==='flat'?.8:0),z1,'bldg');
  box(G('ashlar'),x0-.05,0,z0-.05,x1+.05,.8,z1+.05,{s:2,skip:sk});
  const t=G('trim');const floors=Math.max(1,Math.floor((h-.6)/3.1));
  for(let f=1;f<floors;f++){const y=f*3.1-.06;box(t,x0-.06,y,z0-.06,x1+.06,y+.16,z1+.06,{s:2,skip:sk});}
  if(b.roof!=='flat'){box(t,x0-.14,h-.26,z0-.14,x1+.14,h-.08,z1+.14,{s:2,skip:sk.replace('ny','')});box(t,x0-.08,h-.36,z0-.08,x1+.08,h-.26,z1+.08,{s:2,skip:sk});}
  if(wm!=='ashlar'){const q=G('ashlar');for(const[cx,cz]of[[x0,z0],[x1,z0],[x0,z1],[x1,z1]]){if(cx<=.01||cx>=47.99||cz<=.01||cz>=31.99)continue;
      for(let y=.8,k=0;y<h-.5;y+=.34,k++){const l=k%2?.32:.5;const sx=cx===x0?1:-1,sz=cz===z0?1:-1;box(q,Math.min(cx,cx+sx*l)-.03,y,Math.min(cz,cz+sz*(k%2?.5:.32))-.03,Math.max(cx,cx+sx*l)+.03,y+.32,Math.max(cz,cz+sz*(k%2?.5:.32))+.03,{s:1});}}}
  if(b.roof==='hip')hipRoof(b);else if(b.roof==='flat')flatRoof(b,sk);else gableRoof(b);
  facades(b,r);}

/* ---------- arched wall (local frame: x along wall 0..L, z thickness 0..t) ---------- */
function archWall(M,L,t,H,cx,r,spring,mat,opt={}){withFrame(M,()=>{const g=G(mat),tr=G('trim'),apex=spring+r;
  if(cx-r>.01){box(g,0,0,0,cx-r,H,t,{s:2,skip:opt.skipEnds?'nxny':'ny'});lsolid(0,0,0,cx-r,H,t,'arch');}
  if(cx+r<L-.01){box(g,cx+r,0,0,L,H,t,{s:2,skip:opt.skipEnds?'pxny':'ny'});lsolid(cx+r,0,0,L,H,t,'arch');}
  box(g,cx-r,apex,0,cx+r,H,t,{s:2,skip:'ny'+(opt.noTop?'py':'')+(opt.skipEnds?'':'')});lsolid(cx-r,apex,0,cx+r,H,t,'arch');
  const N=14;for(const sd of[-1,1]){const corner=[cx+sd*r,apex];const a0=sd<0?Math.PI:0;
    for(let k=0;k<N;k++){const a=lerp(a0,Math.PI/2,k/N),b=lerp(a0,Math.PI/2,(k+1)/N);const pa=[cx+r*Math.cos(a),spring+r*Math.sin(a)],pb=[cx+r*Math.cos(b),spring+r*Math.sin(b)];
      g.tri([corner[0],corner[1],t],[pa[0],pa[1],t],[pb[0],pb[1],t],{out:[0,0,1],s:2});g.tri([corner[0],corner[1],0],[pa[0],pa[1],0],[pb[0],pb[1],0],{out:[0,0,-1],s:2});
      const am=(a+b)/2;g.quad([pa[0],pa[1],0],[pb[0],pb[1],0],[pb[0],pb[1],t],[pa[0],pa[1],t],{out:[-Math.cos(am),-Math.sin(am),0],s:2});}
    for(let k=0;k<3;k++){const ya=spring+r*k/3,yb=spring+r*(k+1)/3,ym=(ya+yb)/2,dx=Math.sqrt(Math.max(0,r*r-(ym-spring)**2));
      lsolid(sd<0?cx-r:cx+dx,ya,0,sd<0?cx-dx:cx+r,yb,t,'arch');}}
  const NV=11;for(let k=0;k<NV;k++){const a=Math.PI*(k+.5)/NV,rr=r+.17,key=k===(NV-1)/2;
    tr.at(M4.chain(M4.T(cx+rr*Math.cos(a),spring+rr*Math.sin(a),t/2),M4.RZ(a)),gg=>box(gg,-(key?.24:.17),-(key?.16:.1),-t/2-.06,(key?.24:.17),(key?.16:.1),t/2+.06,{s:1}));}
  for(const sd of[-1,1])box(tr,cx+sd*r-.22,spring-.18,-.07,cx+sd*r+.22,spring,t+.07,{s:1});
  box(tr,-.05,H-.2,-.08,L+.05,H,t+.08,{s:1});});}

/* ---------- build the map ---------- */
function buildMap(){
  MAP.cols.length=0;MAP.blocks.length=0;MAP.geos={};
  // boundary safety
  solid(-5,-1,-5,0,30,37);solid(48,-1,-5,53,30,37);solid(-5,-1,-5,53,30,0);solid(-5,-1,32,53,30,37);
  // ground
  G('cobble').face([0,0,32],[48,0,0],[0,0,-32],{s:2});
  G('paving').face([18.6,.006,20.4],[10.8,0,0],[0,0,-9.2],{s:3});
  G('paving').face([2.5,.006,19.2],[5.5,0,0],[0,0,-6.4],{s:3});G('paving').face([40,.006,19.2],[5.5,0,0],[0,0,-6.4],{s:3});
  const tr=G('trim');for(const[a,b,c,d]of[[18.4,11.8,29.6,12.05],[18.4,20.4,29.6,20.65],[18.4,11.8,18.65,20.65],[29.35,11.8,29.6,20.65]])box(tr,a,0,b,c,.035,d,{s:1,skip:'ny'});
  for(const[a,b,c,d]of[[2.4,12.6,8.1,12.85],[2.4,19.2,8.1,19.45],[7.85,12.6,8.1,19.45],[39.9,12.6,45.6,12.85],[39.9,19.2,45.6,19.45],[39.9,12.6,40.15,19.45]])box(tr,a,0,b,c,.035,d,{s:1,skip:'ny'});
  // perimeter
  const B=[
    {x0:0,z0:0,x1:12,z1:2.5,h:7,mat:'plaster',tint:'#fff3e4'},{x0:12,z0:0,x1:21,z1:2,h:9,mat:'plaster2'},{x0:21,z0:0,x1:30,z1:2.5,h:6.5,mat:'ashlar'},
    {x0:30,z0:0,x1:39,z1:2,h:8.5,mat:'plaster',tint:'#ffe9d6'},{x0:39,z0:0,x1:48,z1:2.5,h:7,mat:'plaster2',tint:'#fff6ea'},
    {x0:0,z0:29.5,x1:11,z1:32,h:6.5,mat:'plaster2'},{x0:11,z0:30,x1:20,z1:32,h:8,mat:'plaster',tint:'#ffeedd'},{x0:20,z0:28.5,x1:27,z1:32,h:11,mat:'ashlar',roof:'hip'},
    {x0:27,z0:30,x1:37,z1:32,h:7,mat:'plaster',tint:'#fff1e2'},{x0:37,z0:29.5,x1:48,z1:32,h:6,mat:'plaster2'},
    {x0:0,z0:2.5,x1:2.5,z1:15,h:7.5,mat:'plaster',tint:'#ffefe0'},{x0:0,z0:15,x1:2,z1:29.5,h:6.5,mat:'ashlar',roof:'flat'},
    {x0:45.5,z0:2.5,x1:48,z1:17,h:7,mat:'plaster2'},{x0:46,z0:17,x1:48,z1:29.5,h:7.5,mat:'plaster',roof:'flat',tint:'#ffeedd'},
    // interior
    {x0:10,z0:7,x1:19,z1:13,h:7,mat:'plaster',tint:'#fff0dc'},{x0:29,z0:7,x1:33,z1:13,h:7.5,mat:'plaster2',ridge:'z'},{x0:35,z0:7,x1:39,z1:13,h:6.5,mat:'ashlar',roof:'flat'},
    {x0:10,z0:19.5,x1:19,z1:25,h:6,mat:'plaster2',tint:'#fff4e8'},{x0:29,z0:19.5,x1:38,z1:25,h:6.5,mat:'plaster',tint:'#ffe8d2'},
  ];
  for(const b of B)building(b);
  // mid wall with arch + cap roof + fountain
  archWall(M4.T(19,0,10.5),10,1.5,4.6,5,1.5,2.3,'plaster',{});
  gableRoof({x0:19,z0:10.5,x1:29,z1:12,h:4.6,ridge:'x',mat:'plaster'});
  box(G('trim'),20.2,0,12,22.2,.6,12.75,{s:1});box(G('trim'),20.35,.6,12.05,22.05,.66,12.7,{s:1,col:COL('#d8c7a6')});G('water').face([20.4,.52,12.65],[1.6,0,0],[0,0,-.55],{s:1});
  solid(20.2,0,12,22.2,.66,12.75,'fountain');G('trim').at(M4.T(21.2,1.4,12.1),g=>sq(g,.22,.3,.12,{su:10,sv:8}));
  G('white').at(M4.chain(M4.T(21.2,1.3,12.1),M4.RX(-Math.PI/2)),g=>cyl(g,.03,.03,0,.25,8,{col:COL('#8c7a55')}));
  // north lane bridge (arch over passage) + windows
  archWall(M4.chain(M4.T(16.2,0,2),M4.RY(-Math.PI/2)),5,2.2,6.4,2.5,2.5,2.0,'plaster2',{});
  gableRoof({x0:14,z0:2,x1:16.2,z1:7,h:6.4,ridge:'z',mat:'plaster2'});
  for(const[ox,tx,nx]of[[16.2,1,1],[14,-1,-1]])withFrame(M4.basis([ox,0,nx>0?4.5+.5:4.5-.5],[0,0,-tx],[0,1,0],[nx,0,0]),()=>{windowEl(RNG(3),0,4.95,.8,1.0,{shutter:'#3d6b8c'});});
  // alley arch NE
  archWall(M4.T(33,0,7),2,.6,5.2,1,1,2.6,'ashlar',{});
  // portico in front of SE building
  for(const x of[30.4,33.6,36.8])column(x,18.1,3.1);
  box(G('trim'),29.4,3.1,17.5,37.8,3.32,19.5,{s:1});solid(29.4,3.1,17.5,37.8,3.32,19.5,'portico');
  G('roof').face([29.3,3.32,17.35],[8.6,0,0],[0,.62,2.15],{s:2});G('roof').face([37.9,3.2,17.35],[-8.6,0,0],[0,.62,2.15],{s:2,col:COL('#8a6e5a')});
  lantern(31.9,2.7,19.35);lantern(35.2,2.7,19.35);
  // west market stall against SW building
  const w=G('wood');box(w,11.2,0,17.7,14.8,.95,18.5,{s:1});solid(11.2,0,17.7,14.8,.95,18.5,'stall');
  for(const x of[11.25,14.75])box(w,x-.06,0,17.45,x+.06,2.55,17.57,{s:1});
  G('awning').face([11,2.5,17.2],[4,0,0],[0,.45,2.3],{s:1});G('awning').face([15,2.5,17.2],[-4,0,0],[0,.45,2.3],{s:1});
  for(let k=0;k<6;k++)G('awning').tri([11+k*.667,2.5,17.2],[11+(k+1)*.667,2.5,17.2],[11+(k+.5)*.667,2.32,17.2],{});
  for(let k=0;k<4;k++){const bx=11.4+k*.85;box(G('crate'),bx,.95,17.8,bx+.6,1.15,18.4,{unit:true});
    const fc=COL(['#e9862e','#d63b2b','#e8c547','#8fb34a'][k]);for(let q=0;q<9;q++)G('white').at(M4.T(bx+.1+(q%3)*.2,1.2,17.9+Math.floor(q/3)*.2),g=>sq(g,.075,.07,.075,{col:fc,su:8,sv:6}));}
  // central planter with olive tree
  const a=G('ashlar');box(a,22.5,0,14.6,25.5,.65,15,{s:1});box(a,22.5,0,17.2,25.5,.65,17.6,{s:1});box(a,22.5,0,15,22.9,.65,17.2,{s:1});box(a,25.1,0,15,25.5,.65,17.2,{s:1});
  box(G('trim'),22.42,.65,14.52,25.58,.75,17.68,{s:1});G('soil').face([22.9,.6,17.2],[2.2,0,0],[0,0,-2.2],{s:1});solid(22.5,0,14.6,25.5,.75,17.6,'planter');
  const tk=G('wood');const T0=[24,.6,16.1];
  tk.at(M4.T(...T0),g=>{cyl(g,.26,.2,0,1.3,10,{s:.5,col:COL('#8d7f6e')});});
  tk.at(M4.chain(M4.T(24,1.85,16.1),M4.RZ(.35)),g=>cyl(g,.2,.13,0,1.3,9,{s:.5,col:COL('#8d7f6e')}));
  tk.at(M4.chain(M4.T(24,1.8,16.1),M4.RZ(-.45),M4.RX(.2)),g=>cyl(g,.18,.1,0,1.4,9,{s:.5,col:COL('#8d7f6e')}));
  tk.at(M4.chain(M4.T(24,1.9,16.1),M4.RX(-.5)),g=>cyl(g,.15,.09,0,1.2,8,{s:.5,col:COL('#8d7f6e')}));
  for(const[x,y,z,rx,ry]of[[23.4,3.2,16.1,1.1,.75],[24.7,3.35,16.2,1.05,.7],[24.1,3.8,15.5,1.0,.65],[24,3.5,16.9,1.0,.65],[24.1,4.2,16.1,.8,.55],[23,2.8,15.6,.6,.45],[25.1,2.9,16.7,.6,.45]])
    foliage(x,y,z,rx,ry,rx*.9,'leaves','#56683e');
  // cypress & pots
  pot(3.4,3.5,.45,.6,'cypress');pot(44.5,28.4,.45,.6,'cypress');pot(3.3,28.4,.45,.6,'cypress');pot(44.6,3.6,.45,.6,'cypress');
  pot(9.4,7.6,.35,.5,'bush');pot(19.6,7.5,.35,.5,'flowers');pot(28.4,7.5,.35,.5,'bush');pot(9.5,25.6,.35,.5,'flowers');pot(38.6,25.6,.35,.5,'bush');
  pot(19.5,19.9,.32,.48,'flowers');pot(28.5,12.4,.32,.48,'bush');pot(34,6.4,.3,.45,'flowers');pot(26.9,28,.33,.5,'bush');pot(10.3,13.5,.3,.45,'flowers');
  // cover
  crate(5.8,11.3);crate(5.9,11.4,.9,1.1,.2);crate(6.1,20.1);crate(7.2,4.2);crate(21,4.1);crate(22.15,4.3,.9);crate(21.1,4.2,.9,1.1,-.15);
  crate(40.4,5.1);crate(13.4,26.6);crate(35,26.8);crate(36.15,27,.9);crate(33.1,14.1);crate(41.1,11.3);crate(40.9,19.8);crate(41,19.9,.9,1.1,.25);crate(27.3,25.6);
  box(G('ashlar'),21.5,0,22.6,26.5,1.05,23.3,{s:1});box(G('trim'),21.42,1.05,22.52,26.58,1.15,23.38,{s:1});solid(21.5,0,22.6,26.5,1.15,23.3,'lowwall');
  // spawn screens: garden walls that block spawn-to-spawn sightlines
  for(const[x0,x1]of[[8.3,8.9],[39.1,39.7]]){box(G('ashlar'),x0,0,14.3,x1,2.3,17.7,{s:2});box(G('trim'),x0-.06,2.3,14.24,x1+.06,2.42,17.76,{s:1});solid(x0,0,14.3,x1,2.42,17.7,'spawnwall');
    foliage((x0+x1)/2,2.55,15.2,.45,.3,.6);foliage((x0+x1)/2,2.5,16.8,.4,.28,.55);G('leaves').at(M4.T(x0<20?x1+.02:x0-.02,1.4,16),g=>sq(g,.08,.8,1.2,{su:10,sv:7}));}
  barrel(9,27.5);barrel(9.75,27.95);barrel(31.4,4.1);barrel(44,26.9);barrel(17.4,13.9);
  // bunting
  bunting([9,5.2,2.5],[9,5.2,7],.7,9);bunting([38.2,5,25],[38.2,5,29.5],.6,9);bunting([19,4.6,12],[29,4.6,19.5],1.2,15);bunting([3,4.8,13],[8,4.8,9],.6,7);
  lantern(24,3.25,12.12);
  // build GPU meshes
  MAP.batches=[];for(const k in MAP.geos){const g=MAP.geos[k];if(!g.i.length)continue;MAP.batches.push({mat:MATS[k],key:k,mesh:R.mesh(g)});}
  MAP.tris=Object.values(MAP.geos).reduce((s,g)=>s+g.i.length/3,0);MAP.geos={};}

/* ---------- ray / collision queries ---------- */
function rayAABB(o,d,c,tmax){let t0=0,t1=tmax,nAxis=-1,nSign=0;const mn=[c.x0,c.y0,c.z0],mx=[c.x1,c.y1,c.z1];
  for(let a=0;a<3;a++){if(Math.abs(d[a])<1e-9){if(o[a]<mn[a]||o[a]>mx[a])return null;continue;}
    const inv=1/d[a];let ta=(mn[a]-o[a])*inv,tb=(mx[a]-o[a])*inv,s=-1;if(ta>tb){const t=ta;ta=tb;tb=t;s=1;}
    if(ta>t0){t0=ta;nAxis=a;nSign=s;}if(tb<t1)t1=tb;if(t0>t1)return null;}
  if(nAxis<0)return null;const n=[0,0,0];n[nAxis]=nSign;return{t:t0,n};}
function rayWorld(o,d,tmax){let best=null;
  if(d[1]<0){const t=-o[1]/d[1];if(t>0&&t<tmax)best={t,n:[0,1,0]};}
  for(const c of MAP.cols){const h=rayAABB(o,d,c,best?best.t:tmax);if(h&&(!best||h.t<best.t))best=h;}
  return best;}
function losClear(a,b){const d=V.sub(b,a),L=V.len(d);if(L<1e-3)return true;const h=rayWorld(a,V.mul(d,1/L),L);return !h;}
