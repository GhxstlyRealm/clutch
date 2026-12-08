/* ================= PROCEDURAL TEXTURES ================= */
const TEX={};
function cv(w,h){const c=document.createElement('canvas');c.width=w;c.height=h||w;return c;}
function hsl(h,s,l,a=1){return`hsla(${h},${s}%,${l}%,${a})`;}
// seamless value noise layer (bilinear upscale of a tiled grid)
function noiseL(x,W,H,cells,alpha,r,op='overlay'){const cw=cells,ch=Math.max(1,Math.round(cells*H/W));
  const s=cv(cw*3,ch*3),sx=s.getContext('2d'),id=sx.createImageData(cw*3,ch*3),vals=new Float32Array(cw*ch).map(()=>r());
  for(let y=0;y<ch*3;y++)for(let i=0;i<cw*3;i++){const v=vals[(y%ch)*cw+(i%cw)]*255,k=(y*cw*3+i)*4;id.data[k]=id.data[k+1]=id.data[k+2]=v;id.data[k+3]=255;}
  sx.putImageData(id,0,0);x.save();x.globalAlpha=alpha;x.globalCompositeOperation=op;x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';
  x.drawImage(s,cw,ch,cw,ch,0,0,W,H);x.restore();}
function wrapDraw(S,px,py,rad,fn){for(const ox of[-S,0,S])for(const oy of[-S,0,S]){const X=px+ox,Y=py+oy;if(X+rad<0||X-rad>S||Y+rad<0||Y-rad>S)continue;fn(X,Y);}}
function grime(x,S,r,a=.25){noiseL(x,S,S,4,a,r,'soft-light');noiseL(x,S,S,12,a*.8,r,'soft-light');noiseL(x,S,S,64,a*.6,r,'overlay');noiseL(x,S,S,256,a*.5,r,'overlay');}

function texCobble(r){const S=512,c=cv(S),x=c.getContext('2d');x.fillStyle='#544a3e';x.fillRect(0,0,S,S);noiseL(x,S,S,64,.4,r);
  const n=10,cs=S/n;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const cx=(i+.5+(j%2)*.5)*cs+r.r(-.1,.1)*cs,cy=(j+.5)*cs+r.r(-.08,.08)*cs,rad=cs*r.r(.43,.5);
    const pts=[];for(let q=0;q<10;q++){const a=q/10*TAU+r.r(-.15,.15);pts.push([Math.cos(a)*rad*r.r(.85,1.04),Math.sin(a)*rad*r.r(.78,.96)]);}
    const h=r.r(26,40),s=r.r(10,24),l=r.r(48,66);
    wrapDraw(S,cx,cy,rad*1.2,(X,Y)=>{x.save();x.translate(X,Y);x.beginPath();pts.forEach((p,q)=>q?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();
      x.fillStyle=hsl(h,s,l);x.fill();x.save();x.clip();
      const g=x.createRadialGradient(-rad*.3,-rad*.35,rad*.05,0,0,rad*1.05);g.addColorStop(0,'rgba(255,246,225,.38)');g.addColorStop(.55,'rgba(255,255,255,0)');g.addColorStop(1,'rgba(35,25,15,.55)');
      x.fillStyle=g;x.fillRect(-rad*1.3,-rad*1.3,rad*2.6,rad*2.6);x.restore();x.strokeStyle='rgba(38,30,22,.6)';x.lineWidth=3;x.stroke();x.restore();});}
  grime(x,S,r,.22);return c;}

function texPaving(r){const S=512,c=cv(S),x=c.getContext('2d');x.fillStyle='#8f8370';x.fillRect(0,0,S,S);
  const rows=4,rh=S/rows;
  for(let j=0;j<rows;j++){let px=r.r(0,S);const end=px+S;while(px<end-20){let w=r.r(.8,1.4)*rh;if(end-px-w<rh*.6)w=end-px;
      const l=r.r(70,82),h=r.r(34,42),s=r.r(18,30);const draw=X=>{x.fillStyle=hsl(h,s,l);x.fillRect(X+2,j*rh+2,w-4,rh-4);
        x.fillStyle='rgba(255,255,255,.18)';x.fillRect(X+2,j*rh+2,w-4,3);x.fillStyle='rgba(60,45,30,.25)';x.fillRect(X+2,j*rh+rh-5,w-4,3);};
      draw(px%S);if(px%S+w>S)draw(px%S-S);px+=w;}}
  grime(x,S,r,.3);return c;}

function texPlaster(r,base='#d8b88c'){const S=512,c=cv(S),x=c.getContext('2d');x.fillStyle=base;x.fillRect(0,0,S,S);
  noiseL(x,S,S,3,.35,r,'soft-light');noiseL(x,S,S,8,.3,r,'soft-light');noiseL(x,S,S,40,.18,r);noiseL(x,S,S,256,.22,r);
  for(let k=0;k<14;k++){const px=r.r(0,S),py=r.r(0,S),rad=r.r(30,110);wrapDraw(S,px,py,rad,(X,Y)=>{const g=x.createRadialGradient(X,Y,0,X,Y,rad);
    const d=r()<.5;g.addColorStop(0,d?'rgba(120,85,50,.14)':'rgba(255,240,215,.16)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(X-rad,Y-rad,rad*2,rad*2);});}
  x.strokeStyle='rgba(90,65,40,.35)';x.lineWidth=1;for(let k=0;k<5;k++){let px=r.r(0,S),py=r.r(0,S);x.beginPath();x.moveTo(px,py);for(let q=0;q<12;q++){px+=r.r(-9,9);py+=r.r(2,10);x.lineTo(px,py);}x.stroke();}
  return c;}

function texAshlar(r){const S=512,c=cv(S),x=c.getContext('2d');x.fillStyle='#e4d4b4';x.fillRect(0,0,S,S);
  const rows=6,rh=S/rows;
  for(let j=0;j<rows;j++){let px=r.r(0,S);const end=px+S;while(px<end-10){let w=r.r(1.3,2.6)*rh;if(end-px-w<rh*.9)w=end-px;
      const l=r.r(58,70),h=r.r(30,38),s=r.r(34,48);const draw=X=>{x.fillStyle=hsl(h,s,l);x.fillRect(X+3,j*rh+3,w-6,rh-6);
        const g=x.createLinearGradient(0,j*rh,0,j*rh+rh);g.addColorStop(0,'rgba(255,250,235,.25)');g.addColorStop(.2,'rgba(255,255,255,0)');g.addColorStop(1,'rgba(70,45,20,.25)');
        x.fillStyle=g;x.fillRect(X+3,j*rh+3,w-6,rh-6);};draw(px%S);if(px%S+w>S)draw(px%S-S);px+=w;}}
  grime(x,S,r,.3);return c;}

function texTrim(r){const S=256,c=cv(S),x=c.getContext('2d');x.fillStyle='#e9d9ba';x.fillRect(0,0,S,S);grime(x,S,r,.2);return c;}

function texRoof(r){const S=512,c=cv(S),x=c.getContext('2d');x.fillStyle='#4a2116';x.fillRect(0,0,S,S);
  const rows=8,cols=10,rh=S/rows,cw=S/cols;
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const X=i*cw,Y=j*rh,h=r.r(10,20),s=r.r(48,62),l=r.r(36,48);
    const g=x.createLinearGradient(X,0,X+cw,0);g.addColorStop(0,hsl(h,s,l*.55));g.addColorStop(.35,hsl(h,s,l*1.12));g.addColorStop(.55,hsl(h,s,l));g.addColorStop(1,hsl(h,s,l*.5));
    x.fillStyle=g;x.beginPath();x.moveTo(X+1,Y);x.lineTo(X+cw-1,Y);x.lineTo(X+cw-2,Y+rh-2);x.quadraticCurveTo(X+cw/2,Y+rh+3,X+2,Y+rh-2);x.closePath();x.fill();
    const v=x.createLinearGradient(0,Y,0,Y+rh);v.addColorStop(0,'rgba(20,5,0,.45)');v.addColorStop(.25,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(255,220,190,.12)');x.fillStyle=v;x.fillRect(X,Y,cw,rh);}
  noiseL(x,S,S,6,.25,r,'soft-light');noiseL(x,S,S,128,.25,r);return c;}

function texWood(r){const S=256,c=cv(S),x=c.getContext('2d');const n=4,pw=S/n;
  for(let i=0;i<n;i++){const l=r.r(28,40),h=r.r(22,30);x.fillStyle=hsl(h,45,l);x.fillRect(i*pw,0,pw,S);
    x.strokeStyle=hsl(h,40,l*.65,.5);x.lineWidth=1;for(let k=0;k<9;k++){const off=r.r(0,pw),amp=r.r(1,4),fr=r.r(.01,.03);x.beginPath();for(let y=0;y<=S;y+=8)x.lineTo(i*pw+off+Math.sin(y*fr*TAU/8+k)*amp,y);x.stroke();}
    x.fillStyle='rgba(20,10,0,.6)';x.fillRect(i*pw,0,2,S);}
  noiseL(x,S,S,64,.2,r);return c;}

function texCrate(r){const S=256,c=cv(S),x=c.getContext('2d');x.drawImage(texWood(r),0,0);
  x.save();x.translate(S/2,S/2);x.rotate(Math.PI/2);x.translate(-S/2,-S/2);x.drawImage(texWood(r),0,0);x.restore();
  const b=26;x.fillStyle='#5a3a20';for(const[a,bb,w,h]of[[0,0,S,b],[0,S-b,S,b],[0,0,b,S],[S-b,0,b,S]])x.fillRect(a,bb,w,h);
  x.save();x.translate(S/2,S/2);x.rotate(Math.PI/4);x.fillStyle='#6b4628';x.fillRect(-S*.7,-b/2,S*1.4,b);x.restore();
  x.strokeStyle='rgba(20,10,0,.55)';x.lineWidth=2;x.strokeRect(b,b,S-2*b,S-2*b);x.strokeRect(1,1,S-2,S-2);
  x.fillStyle='#2a2522';for(const[a,bb]of[[13,13],[S-13,13],[13,S-13],[S-13,S-13]]){x.beginPath();x.arc(a,bb,3,0,TAU);x.fill();}
  noiseL(x,S,S,8,.2,r,'soft-light');return c;}

function texDoor(r){const c=cv(256,512),x=c.getContext('2d');for(let i=0;i<2;i++)x.drawImage(texWood(r),0,i*256);
  x.fillStyle='rgba(60,30,15,.35)';x.fillRect(0,0,256,512);
  x.fillStyle='#2d2724';for(const y of[90,420]){x.fillRect(0,y,256,16);for(let k=0;k<6;k++){x.beginPath();x.arc(20+k*43,y+8,4,0,TAU);x.fillStyle='#4a423c';x.fill();x.fillStyle='#2d2724';}}
  x.strokeStyle='#211c19';x.lineWidth=5;x.beginPath();x.arc(200,260,14,0,TAU);x.stroke();noiseL(x,256,512,16,.2,r,'soft-light');return c;}

function texLeaves(r,hue=95){const S=256,c=cv(S),x=c.getContext('2d');
  for(let k=0;k<700;k++){const px=r.r(0,S),py=r.r(0,S),a=r.r(0,TAU),l=r.r(5,10),w=l*r.r(.35,.5),h=hue+r.r(-14,14),s=r.r(25,45),lt=r.r(22,42);
    wrapDraw(S,px,py,l,(X,Y)=>{x.save();x.translate(X,Y);x.rotate(a);x.fillStyle=hsl(h,s,lt);x.beginPath();x.ellipse(0,0,l,w,0,0,TAU);x.fill();
      x.fillStyle=hsl(h,s,lt+12,.5);x.beginPath();x.ellipse(-l*.2,-w*.2,l*.5,w*.4,0,0,TAU);x.fill();x.restore();});}
  return c;}

function texAwning(r){const S=256,c=cv(S),x=c.getContext('2d');const n=8,w=S/n;
  for(let i=0;i<n;i++){x.fillStyle=i%2?'#b54d34':'#efe3c6';x.fillRect(i*w,0,w,S);}
  noiseL(x,S,S,32,.18,r);noiseL(x,S,S,4,.2,r,'soft-light');return c;}

function texWindow(r){const c=cv(128,192),x=c.getContext('2d');const g=x.createLinearGradient(0,0,0,192);g.addColorStop(0,'#3d4f5c');g.addColorStop(1,'#1a232b');
  x.fillStyle=g;x.fillRect(0,0,128,192);x.fillStyle='rgba(200,225,240,.18)';x.beginPath();x.moveTo(10,0);x.lineTo(60,0);x.lineTo(10,90);x.closePath();x.fill();
  x.fillStyle='#e7dcc6';x.fillRect(0,0,128,8);x.fillRect(0,184,128,8);x.fillRect(0,0,8,192);x.fillRect(120,0,8,192);x.fillRect(60,0,8,192);x.fillRect(0,92,128,7);return c;}

function texShutter(r){const c=cv(128,256),x=c.getContext('2d');x.fillStyle='#bbb';x.fillRect(0,0,128,256);
  for(let y=14;y<242;y+=11){const g=x.createLinearGradient(0,y,0,y+11);g.addColorStop(0,'#fff');g.addColorStop(.7,'#bdbdbd');g.addColorStop(1,'#6a6a6a');x.fillStyle=g;x.fillRect(12,y,104,11);}
  x.fillStyle='#d8d8d8';x.fillRect(0,0,128,14);x.fillRect(0,242,128,14);x.fillRect(0,0,12,256);x.fillRect(116,0,12,256);x.fillRect(0,122,128,10);
  noiseL(x,128,256,16,.25,r);return c;}

function texSoil(r){const S=256,c=cv(S),x=c.getContext('2d');x.fillStyle='#4b3a29';x.fillRect(0,0,S,S);noiseL(x,S,S,32,.5,r);noiseL(x,S,S,128,.4,r);
  for(let k=0;k<500;k++){const px=r.r(0,S),py=r.r(0,S);x.strokeStyle=hsl(r.r(70,105),40,r.r(25,40));x.lineWidth=1.4;x.beginPath();x.moveTo(px,py);x.lineTo(px+r.r(-3,3),py-r.r(3,8));x.stroke();}
  return c;}

function texWater(r){const S=256,c=cv(S),x=c.getContext('2d');x.fillStyle='#3c7f93';x.fillRect(0,0,S,S);noiseL(x,S,S,8,.4,r,'soft-light');noiseL(x,S,S,32,.3,r);return c;}

function texGlow(){const S=128,c=cv(S),x=c.getContext('2d');const g=x.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.18,'rgba(255,255,255,.85)');g.addColorStop(.45,'rgba(255,255,255,.25)');g.addColorStop(1,'rgba(255,255,255,0)');
  x.fillStyle=g;x.fillRect(0,0,S,S);return c;}
function texScorch(r){const S=128,c=cv(S),x=c.getContext('2d');const g=x.createRadialGradient(64,64,0,64,64,60);
  g.addColorStop(0,'rgba(10,10,12,1)');g.addColorStop(.35,'rgba(25,22,22,.85)');g.addColorStop(1,'rgba(30,25,20,0)');x.fillStyle=g;x.fillRect(0,0,S,S);
  x.strokeStyle='rgba(15,15,15,.6)';x.lineWidth=2;for(let k=0;k<10;k++){const a=r.r(0,TAU);x.beginPath();x.moveTo(64,64);x.lineTo(64+Math.cos(a)*r.r(30,58),64+Math.sin(a)*r.r(30,58));x.stroke();}return c;}

function buildTextures(R){const r=RNG(7);
  const T={cobble:texCobble(r),paving:texPaving(r),plaster:texPlaster(r),plaster2:texPlaster(r,'#e2c9a3'),ashlar:texAshlar(r),trim:texTrim(r),roof:texRoof(r),
    wood:texWood(r),crate:texCrate(r),door:texDoor(r),leaves:texLeaves(r),cypress:texLeaves(r,120),awning:texAwning(r),window:texWindow(r),shutter:texShutter(r),
    soil:texSoil(r),water:texWater(r)};
  for(const k in T)TEX[k]=R.tex(T[k]);
  TEX.white=R.white;TEX.glow=R.tex(texGlow(),{linear:true,clamp:true});TEX.scorch=R.tex(texScorch(r),{linear:true,clamp:true});}
