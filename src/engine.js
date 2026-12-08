'use strict';
/* ================= CORE MATHS ================= */
const TAU=Math.PI*2;
const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t;
const damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const easeOut=t=>{t=clamp(t,0,1);return 1-(1-t)*(1-t)*(1-t);};
const wrapA=a=>{a=(a+Math.PI)%TAU;if(a<0)a+=TAU;return a-Math.PI;};
function RNG(seed){let a=seed>>>0;const f=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
  f.r=(lo,hi)=>lo+(hi-lo)*f(); f.i=n=>Math.floor(f()*n); f.pick=a=>a[Math.floor(f()*a.length)]; return f;}
const V={
  add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],
  mul:(a,s)=>[a[0]*s,a[1]*s,a[2]*s], dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
  cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
  len:a=>Math.hypot(a[0],a[1],a[2]), norm:a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l];},
  lerp:(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t],
  dist:(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),
};
const hexRGB=h=>{const n=parseInt(h.slice(1),16);return[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255];};
const COL=h=>hexRGB(h).map(v=>Math.pow(v,2.2)); // sRGB hex -> linear
const WHITE=[1,1,1];

/* column-major 4x4 matrices */
const M4={
  I(){return new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);},
  mul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++){const b0=b[c*4],b1=b[c*4+1],b2=b[c*4+2],b3=b[c*4+3];
    for(let r=0;r<4;r++)o[c*4+r]=a[r]*b0+a[4+r]*b1+a[8+r]*b2+a[12+r]*b3;}return o;},
  chain(...m){let o=m[0];for(let i=1;i<m.length;i++)o=M4.mul(o,m[i]);return o;},
  T(x,y,z){const m=M4.I();m[12]=x;m[13]=y;m[14]=z;return m;},
  S(x,y,z){const m=M4.I();m[0]=x;m[5]=y;m[10]=z;return m;},
  RX(a){const c=Math.cos(a),s=Math.sin(a);return new Float32Array([1,0,0,0,0,c,s,0,0,-s,c,0,0,0,0,1]);},
  RY(a){const c=Math.cos(a),s=Math.sin(a);return new Float32Array([c,0,-s,0,0,1,0,0,s,0,c,0,0,0,0,1]);},
  RZ(a){const c=Math.cos(a),s=Math.sin(a);return new Float32Array([c,s,0,0,-s,c,0,0,0,0,1,0,0,0,0,1]);},
  persp(fovy,asp,n,f){const t=1/Math.tan(fovy/2);return new Float32Array([t/asp,0,0,0,0,t,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0]);},
  ortho(l,r,b,t,n,f){return new Float32Array([2/(r-l),0,0,0,0,2/(t-b),0,0,0,0,-2/(f-n),0,-(r+l)/(r-l),-(t+b)/(t-b),-(f+n)/(f-n),1]);},
  look(e,t,up){const z=V.norm(V.sub(e,t)),x=V.norm(V.cross(up,z)),y=V.cross(z,x);
    return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-V.dot(x,e),-V.dot(y,e),-V.dot(z,e),1]);},
  basis(o,x,y,z){return new Float32Array([x[0],x[1],x[2],0,y[0],y[1],y[2],0,z[0],z[1],z[2],0,o[0],o[1],o[2],1]);},
  // local -Z points along dir, local +Y as close to `up` as possible
  alignZ(o,dir,up){const z=V.norm(V.mul(dir,-1));let x=V.cross(up,z);if(V.len(x)<1e-4)x=V.cross([1,0,0],z);x=V.norm(x);const y=V.cross(z,x);return M4.basis(o,x,y,z);},
  pt(m,p){return[m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]];},
  dir(m,p){return[m[0]*p[0]+m[4]*p[1]+m[8]*p[2],m[1]*p[0]+m[5]*p[1]+m[9]*p[2],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]];},
  // rigid inverse (rotation+translation only)
  rinv(m){const o=new Float32Array(16);o[0]=m[0];o[1]=m[4];o[2]=m[8];o[4]=m[1];o[5]=m[5];o[6]=m[9];o[8]=m[2];o[9]=m[6];o[10]=m[10];
    o[12]=-(m[0]*m[12]+m[1]*m[13]+m[2]*m[14]);o[13]=-(m[4]*m[12]+m[5]*m[13]+m[6]*m[14]);o[14]=-(m[8]*m[12]+m[9]*m[13]+m[10]*m[14]);o[15]=1;return o;},
};
// two-bone IK: returns elbow/knee position
function ik2(S,T,a,b,pole){let d=V.sub(T,S);let L=V.len(d);const dn=V.norm(d);L=clamp(L,Math.abs(a-b)+1e-3,a+b-1e-3);
  const ca=clamp((a*a+L*L-b*b)/(2*a*L),-1,1),h=a*Math.sqrt(1-ca*ca);let p=V.sub(pole,V.mul(dn,V.dot(pole,dn)));if(V.len(p)<1e-5)p=[0,-1,0];p=V.norm(p);
  return V.add(S,V.add(V.mul(dn,a*ca),V.mul(p,h)));}

/* ================= GEOMETRY BUILDER ================= */
function planarUV(p,n,s){const ax=Math.abs(n[0]),ay=Math.abs(n[1]),az=Math.abs(n[2]);
  if(ay>=ax&&ay>=az)return[p[0]/s,p[2]/s]; if(ax>=az)return[p[2]/s,p[1]/s]; return[p[0]/s,p[1]/s];}
class Geo{
  constructor(){this.v=[];this.i=[];}
  get n(){return this.v.length/12;}
  vtx(p,nr,u,w,c,e){this.v.push(p[0],p[1],p[2],nr[0],nr[1],nr[2],u,w,c[0],c[1],c[2],e||0);}
  face(p,U,W,o={}){const nr=V.norm(V.cross(U,W)),s=this.n,c=o.col||WHITE,e=o.emi||0;
    const pts=[p,V.add(p,U),V.add(V.add(p,U),W),V.add(p,W)];
    let uv; if(o.unit)uv=[[0,0],[1,0],[1,1],[0,1]];
    else{const Uh=V.norm(U),Wh=V.norm(W),k=1/(o.s||2),ou=o.uo||0,ov=o.vo||0;uv=pts.map(q=>[V.dot(q,Uh)*k+ou,V.dot(q,Wh)*k+ov]);}
    for(let k=0;k<4;k++)this.vtx(pts[k],nr,uv[k][0],uv[k][1],c,e);
    this.i.push(s,s+1,s+2,s,s+2,s+3);}
  tri(a,b,c,o={}){let nr=V.norm(V.cross(V.sub(b,a),V.sub(c,a)));
    if(o.out&&V.dot(nr,o.out)<0){const t=b;b=c;c=t;nr=V.mul(nr,-1);}
    const s=this.n;for(const p of[a,b,c]){const uv=planarUV(p,nr,o.s||2);this.vtx(p,nr,uv[0],uv[1],o.col||WHITE,o.emi);}this.i.push(s,s+1,s+2);}
  quad(a,b,c,d,o={}){this.tri(a,b,c,o);this.tri(a,c,d,o);}
  fix(i0){const v=this.v;for(let k=i0;k<this.i.length;k+=3){const A=this.i[k]*12,B=this.i[k+1]*12,Cc=this.i[k+2]*12;
      const e1=[v[B]-v[A],v[B+1]-v[A+1],v[B+2]-v[A+2]],e2=[v[Cc]-v[A],v[Cc+1]-v[A+1],v[Cc+2]-v[A+2]],g=V.cross(e1,e2);
      const nn=[v[A+3]+v[B+3]+v[Cc+3],v[A+4]+v[B+4]+v[Cc+4],v[A+5]+v[B+5]+v[Cc+5]];
      if(V.dot(g,nn)<0){const t=this.i[k+1];this.i[k+1]=this.i[k+2];this.i[k+2]=t;}}}
  xf(v0,m){const v=this.v;for(let k=v0;k<this.n;k++){const o=k*12;const p=M4.pt(m,[v[o],v[o+1],v[o+2]]),q=V.norm(M4.dir(m,[v[o+3],v[o+4],v[o+5]]));
      v[o]=p[0];v[o+1]=p[1];v[o+2]=p[2];v[o+3]=q[0];v[o+4]=q[1];v[o+5]=q[2];}}
  // run fn adding geometry, then transform by m
  at(m,fn){const v0=this.n;fn(this);this.xf(v0,m);}
}
function box(g,x0,y0,z0,x1,y1,z1,o={}){const d=[x1-x0,y1-y0,z1-z0],sk=o.skip||'';
  if(!sk.includes('px'))g.face([x1,y0,z1],[0,0,-d[2]],[0,d[1],0],o);
  if(!sk.includes('nx'))g.face([x0,y0,z0],[0,0,d[2]],[0,d[1],0],o);
  if(!sk.includes('pz'))g.face([x0,y0,z1],[d[0],0,0],[0,d[1],0],o);
  if(!sk.includes('nz'))g.face([x1,y0,z0],[-d[0],0,0],[0,d[1],0],o);
  if(!sk.includes('py'))g.face([x0,y1,z1],[d[0],0,0],[0,0,-d[2]],o);
  if(!sk.includes('ny'))g.face([x0,y0,z0],[d[0],0,0],[0,0,d[2]],o);}
// centred box helper
function cbox(g,cx,cy,cz,hx,hy,hz,o){box(g,cx-hx,cy-hy,cz-hz,cx+hx,cy+hy,cz+hz,o);}
// cylinder / cone along +y at origin
function cyl(g,r0,r1,y0,y1,seg,o={}){const s=g.n,i0=g.i.length,c=o.col||WHITE,e=o.emi||0,k=1/(o.s||1),sl=(r0-r1)/(y1-y0);
  for(let j=0;j<=seg;j++){const a=j/seg*TAU,ca=Math.cos(a),sa=Math.sin(a),n=V.norm([ca,sl,sa]),u=j/seg*TAU*Math.max(r0,r1)*k;
    g.vtx([ca*r0,y0,sa*r0],n,u,y0*k,c,e);g.vtx([ca*r1,y1,sa*r1],n,u,y1*k,c,e);}
  for(let j=0;j<seg;j++){const a=s+j*2;g.i.push(a,a+1,a+3,a,a+3,a+2);}
  if(o.caps!==false){for(const[yy,rr,ny]of[[y0,r0,-1],[y1,r1,1]]){if(rr<=0)continue;const cI=g.n;g.vtx([0,yy,0],[0,ny,0],.5,.5,c,e);
      for(let j=0;j<=seg;j++){const a=j/seg*TAU;g.vtx([Math.cos(a)*rr,yy,Math.sin(a)*rr],[0,ny,0],Math.cos(a)*rr*k,Math.sin(a)*rr*k,c,e);}
      for(let j=0;j<seg;j++)g.i.push(cI,cI+1+j,cI+2+j);}}
  g.fix(i0);}
// superquadric (e=1 ellipsoid, e~0.3 rounded box). stretch adds a cylindrical band; taper scales x/z bottom->top
function sq(g,rx,ry,rz,o={}){const nu=o.su||16,nv=o.sv||10,e1=o.e1??o.e??1,e2=o.e2??o.e??1,st=o.stretch||0,c=o.col||WHITE,e=o.emi||0,tp=o.taper||[1,1];
  const Cf=(w,m)=>{const v=Math.cos(w);return Math.sign(v)*Math.pow(Math.abs(v),m);},Sf=(w,m)=>{const v=Math.sin(w);return Math.sign(v)*Math.pow(Math.abs(v),m);};
  const rows=[];for(let j=0;j<=nv;j++){const ph=-Math.PI/2+Math.PI*j/nv;if(st>0&&Math.abs(ph)<1e-6){rows.push([0,-st]);rows.push([0,st]);}else rows.push([ph,ph<0?-st:st]);}
  const s=g.n,i0=g.i.length,H=ry+st;
  rows.forEach(([ph,off],j)=>{for(let i=0;i<=nu;i++){const th=-Math.PI+TAU*i/nu;
    let x=rx*Cf(ph,e1)*Cf(th,e2),y=ry*Sf(ph,e1)+off,z=rz*Cf(ph,e1)*Sf(th,e2);
    const t=clamp((y+H)/(2*H),0,1),sc=lerp(tp[0],tp[1],t);x*=sc;z*=sc;
    const n=V.norm([Cf(ph,2-e1)*Cf(th,2-e2)/rx,Sf(ph,2-e1)/ry,Cf(ph,2-e1)*Sf(th,2-e2)/rz]);
    g.vtx([x,y,z],n,i/nu,j/(rows.length-1),c,e);}});
  for(let j=0;j<rows.length-1;j++)for(let i=0;i<nu;i++){const a=s+j*(nu+1)+i,b=a+nu+1;g.i.push(a,b,b+1,a,b+1,a+1);}
  g.fix(i0);}
// limb from origin along -Z of length L (rounded capsule) with radii r0 (start) r1 (end)
function limb(g,L,r0,r1,o={}){const m=M4.chain(M4.RX(-Math.PI/2),M4.T(0,L/2,0));const rr=Math.max(r0,r1);
  const ry=Math.min(rr,L/2);g.at(m,gg=>sq(gg,rr,ry,rr,{...o,stretch:Math.max(0,L/2-ry),sv:o.sv||10,su:o.su||12,taper:[r0/rr,r1/rr]}));}

/* ================= RENDERER ================= */
const SH={};
SH.litV=`#version 300 es
layout(location=0) in vec3 aPos;layout(location=1) in vec3 aNor;layout(location=2) in vec2 aUV;layout(location=3) in vec3 aCol;layout(location=4) in float aEmi;
uniform mat4 uModel,uVP,uLVP;
out vec3 vW,vN,vC;out vec2 vUV;out float vE;out vec4 vL;
void main(){vec4 w=uModel*vec4(aPos,1.);vW=w.xyz;vN=mat3(uModel)*aNor;vUV=aUV;vC=aCol;vE=aEmi;vL=uLVP*w;gl_Position=uVP*w;}`;
SH.litF=`#version 300 es
precision highp float;precision highp sampler2DShadow;
in vec3 vW,vN,vC;in vec2 vUV;in float vE;in vec4 vL;
uniform sampler2D uTex;uniform sampler2DShadow uSh;
uniform vec3 uSun,uSunC,uSky,uGnd,uCam,uFog,uTint,uRimC;
uniform float uFogD,uAlpha,uSpec,uShOn,uTexel,uRim,uAO,uExp,uFlash;
uniform vec4 uPL[2];uniform vec3 uPLC[2];
out vec4 o;
float shad(vec3 n){vec3 p=vL.xyz/vL.w*.5+.5;if(p.x<0.||p.x>1.||p.y<0.||p.y>1.||p.z>1.)return 1.;
 float nl=clamp(dot(n,uSun),0.,1.);p.z-=.0006+.0018*(1.-nl);float s=0.;
 for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)s+=texture(uSh,vec3(p.xy+vec2(x,y)*uTexel,p.z));return s/9.;}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec4 t=texture(uTex,vUV);if(t.a<uAlpha)discard;
 vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;
 vec3 base=t.rgb*vC*uTint;
 float nl=max(dot(n,uSun),0.);float sh=uShOn>.5&&nl>0.?shad(n):1.;
 vec3 amb=mix(uGnd,uSky,n.y*.5+.5);
 float ao=mix(1.,mix(.55,1.,smoothstep(0.,1.5,vW.y)),uAO*(1.-abs(n.y)));
 vec3 Vd=normalize(uCam-vW);vec3 H=normalize(Vd+uSun);
 float sp=pow(max(dot(n,H),0.),40.)*uSpec*sh*nl;
 vec3 col=base*(amb*ao+uSunC*nl*sh)+uSunC*sp*.6;
 for(int i=0;i<2;i++){vec3 d=uPL[i].xyz-vW;float r=length(d);float at=uPL[i].w/(1.+r*r*.9);col+=base*uPLC[i]*at*max(dot(n,d/max(r,.001)),0.);}
 col+=uRimC*pow(1.-max(dot(n,Vd),0.),3.)*uRim;
 col=mix(col,vC*2.4,vE);
 float f=1.-exp(-length(uCam-vW)*uFogD);col=mix(col,uFog,f*(1.-vE*.7));
 col=aces(col*uExp)+uFlash;
 o=vec4(pow(col,vec3(1./2.2)),1.);}`;
SH.shV=`#version 300 es
layout(location=0) in vec3 aPos;layout(location=2) in vec2 aUV;uniform mat4 uModel,uLVP;out vec2 vUV;
void main(){vUV=aUV;gl_Position=uLVP*uModel*vec4(aPos,1.);}`;
SH.shF=`#version 300 es
precision mediump float;in vec2 vUV;uniform sampler2D uTex;uniform float uAlpha;
void main(){if(uAlpha>0.&&texture(uTex,vUV).a<uAlpha)discard;}`;
SH.skyV=`#version 300 es
const vec2 P[3]=vec2[3](vec2(-1,-1),vec2(3,-1),vec2(-1,3));out vec2 vP;
void main(){vP=P[gl_VertexID];gl_Position=vec4(vP,.9999,1.);}`;
SH.skyF=`#version 300 es
precision highp float;in vec2 vP;uniform vec3 uF,uR,uU,uSun;uniform vec2 uTan;uniform float uExp;out vec4 o;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec3 d=normalize(uF+uR*vP.x*uTan.x+uU*vP.y*uTan.y);
 float h=clamp(d.y,0.,1.);vec3 zen=vec3(.13,.32,.78),hor=vec3(.72,.78,.84);vec3 c=mix(hor,zen,pow(h,.55));
 float s=max(dot(d,uSun),0.);c+=vec3(1.,.85,.6)*(pow(s,600.)*18.+pow(s,24.)*.35);
 float cl=sin(d.x*7.+d.z*3.)*sin(d.z*9.-d.x*2.)*.5+.5;c=mix(c,vec3(.95,.95,.97),smoothstep(.55,.9,cl)*smoothstep(.08,.35,h)*.25);
 c=aces(c*uExp);o=vec4(pow(c,vec3(1./2.2)),1.);}`;
SH.fxV=`#version 300 es
layout(location=0) in vec3 aPos;layout(location=1) in vec2 aUV;layout(location=2) in vec4 aCol;uniform mat4 uVP;out vec2 vUV;out vec4 vC;
void main(){vUV=aUV;vC=aCol;gl_Position=uVP*vec4(aPos,1.);}`;
SH.fxF=`#version 300 es
precision mediump float;in vec2 vUV;in vec4 vC;uniform sampler2D uTex;out vec4 o;
void main(){vec4 t=texture(uTex,vUV);o=vec4(t.rgb*vC.rgb,t.a*vC.a);}`;

class Renderer{
  constructor(canvas){
    const gl=canvas.getContext('webgl2',{antialias:true,powerPreference:'high-performance',alpha:false,preserveDrawingBuffer:false});
    if(!gl)throw new Error('WebGL2 is not available in this browser.');
    this.gl=gl;this.canvas=canvas;
    this.aniso=gl.getExtension('EXT_texture_filter_anisotropic');
    this.P={lit:this.prog(SH.litV,SH.litF),sh:this.prog(SH.shV,SH.shF),sky:this.prog(SH.skyV,SH.skyF),fx:this.prog(SH.fxV,SH.fxF)};
    this.emptyVAO=gl.createVertexArray();
    this.setShadowSize(2048);
    // fx dynamic buffer
    this.fxVAO=gl.createVertexArray();this.fxBuf=gl.createBuffer();gl.bindVertexArray(this.fxVAO);gl.bindBuffer(gl.ARRAY_BUFFER,this.fxBuf);
    gl.bufferData(gl.ARRAY_BUFFER,4*9*6*4000,gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,36,0);
    gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,2,gl.FLOAT,false,36,12);
    gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,4,gl.FLOAT,false,36,20);
    gl.bindVertexArray(null);
    this.fxData=new Float32Array(9*6*4000);
    this.white=this.tex(Object.assign(document.createElement('canvas'),{width:4,height:4}),{fill:'#fff'});
  }
  prog(vs,fs){const gl=this.gl,mk=(t,s)=>{const sh=gl.createShader(t);gl.shaderSource(sh,s);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(sh));return sh;};
    const p=gl.createProgram();gl.attachShader(p,mk(gl.VERTEX_SHADER,vs));gl.attachShader(p,mk(gl.FRAGMENT_SHADER,fs));gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
    const cache={};return{p,u:n=>n in cache?cache[n]:(cache[n]=gl.getUniformLocation(p,n))};}
  setShadowSize(n){const gl=this.gl;if(this.shTex){gl.deleteTexture(this.shTex);gl.deleteFramebuffer(this.shFB);}
    this.shSize=n;if(!n){this.shTex=null;return;}
    const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,n,n);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
    const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,t,0);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);this.shTex=t;this.shFB=fb;
    if(!this.dummySh){this.dummySh=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.dummySh);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,1,1);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);}}
  tex(canvas,o={}){const gl=this.gl;if(o.fill){const x=canvas.getContext('2d');x.fillStyle=o.fill;x.fillRect(0,0,canvas.width,canvas.height);}
    const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
    gl.texImage2D(gl.TEXTURE_2D,0,o.linear?gl.RGBA8:gl.SRGB8_ALPHA8,gl.RGBA,gl.UNSIGNED_BYTE,canvas);gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    const w=o.clamp?gl.CLAMP_TO_EDGE:gl.REPEAT;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,w);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,w);
    if(this.aniso)gl.texParameterf(gl.TEXTURE_2D,this.aniso.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(this.aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);return t;}
  mesh(geo){const gl=this.gl,vao=gl.createVertexArray();gl.bindVertexArray(vao);
    const vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(geo.v),gl.STATIC_DRAW);
    const at=[[0,3,0],[1,3,12],[2,2,24],[3,3,32],[4,1,44]];for(const[l,n,o]of at){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,48,o);}
    const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(geo.i),gl.STATIC_DRAW);
    gl.bindVertexArray(null);return{vao,n:geo.i.length};}
}
