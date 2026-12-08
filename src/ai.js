/* ================= BOT AI ================= */
const DIFF={easy:{react:.55,turn:5,err:.12,head:.1,fov:1.0,burstMax:4,jit:.045},normal:{react:.4,turn:7,err:.09,head:.22,fov:1.15,burstMax:5,jit:.024},hard:{react:.24,turn:11,err:.05,head:.45,fov:1.3,burstMax:8,jit:.01}};
const AI={W:48,D:32,free:null,s:null,diff:'normal',
  init(){this.free=new Uint8Array(this.W*this.D);for(let j=0;j<this.D;j++)for(let i=0;i<this.W;i++)this.free[j*this.W+i]=this.circleFree(i+.5,j+.5,.55)?1:0;
    this.pois=[[6,5],[15,4.6],[24,7.5],[31,4.6],[42,8],[42,24],[34,27.3],[24,26.5],[14,27.5],[6,24],[24,13],[20.5,16],[27.5,16],[34,16.5],[34,10],[13.5,15.5],[6,16],[42,16],[24,20.5],[30.5,16.5]].filter(p=>this.isFree(p[0],p[1]));},
  circleFree(x,z,r){for(const c of MAP.cols){if(c.y0<1.7&&c.y1>.3&&x+r>c.x0&&x-r<c.x1&&z+r>c.z0&&z-r<c.z1)return false;}return true;},
  isFree(x,z){const i=Math.floor(x),j=Math.floor(z);return i>=0&&j>=0&&i<this.W&&j<this.D&&this.free[j*this.W+i]===1;},
  segClear(a,b,r=.42){const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz),n=Math.ceil(L/.25);for(let k=1;k<=n;k++){const t=k/n;if(!this.circleFree(a[0]+dx*t,a[1]+dz*t,r))return false;}return true;},
  nearestFree(x,z){if(this.isFree(x,z))return[Math.floor(x),Math.floor(z)];let best=null,bd=1e9;
    for(let j=0;j<this.D;j++)for(let i=0;i<this.W;i++)if(this.free[j*this.W+i]){const d=(i+.5-x)**2+(j+.5-z)**2;if(d<bd){bd=d;best=[i,j];}}return best;},
  path(from,to){const W=this.W,s=this.nearestFree(from[0],from[1]),g=this.nearestFree(to[0],to[1]);if(!s||!g)return[];
    const N=W*this.D,gs=new Float32Array(N).fill(1e9),came=new Int32Array(N).fill(-1),closed=new Uint8Array(N),open=[];const si=s[1]*W+s[0],gi=g[1]*W+g[0];
    const hf=i=>Math.hypot(i%W-g[0],Math.floor(i/W)-g[1]);gs[si]=0;open.push([hf(si),si]);
    while(open.length){let bi=0;for(let k=1;k<open.length;k++)if(open[k][0]<open[bi][0])bi=k;const cur=open[bi][1];open[bi]=open[open.length-1];open.pop();
      if(cur===gi)break;if(closed[cur])continue;closed[cur]=1;const ci=cur%W,cj=Math.floor(cur/W);
      for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const ni=ci+di,nj=cj+dj;if(ni<0||nj<0||ni>=W||nj>=this.D)continue;const n=nj*W+ni;if(!this.free[n]||closed[n])continue;
        if(di&&dj&&(!this.free[cj*W+ni]||!this.free[nj*W+ci]))continue;const c=gs[cur]+(di&&dj?1.414:1);if(c<gs[n]){gs[n]=c;came[n]=cur;open.push([c+hf(n),n]);}}}
    if(came[gi]<0&&si!==gi)return[];const pts=[];for(let c=gi;c>=0;c=came[c]){pts.push([c%W+.5,Math.floor(c/W)+.5]);if(c===si)break;}pts.reverse();
    const out=[];let a=[from[0],from[1]],k=0;while(k<pts.length){let j=pts.length-1;while(j>k&&!this.segClear(a,pts[j]))j--;out.push(pts[j]);a=pts[j];k=j+1;}
    if(this.isFree(to[0],to[1])&&this.segClear(out.length?out[out.length-1]:from,to))out.push([to[0],to[1]]);return out;},
  pickPrimary(){const r=Math.random();return r<.55?1:r<.78?6:r<.9?5:4;},
  reset(){const b=Game.fighters[1];this.s={mode:'patrol',path:[],goal:null,holdT:0,lookYaw:b?b.yaw:0,aimYaw:b?b.yaw:0,aimPitch:0,visible:false,lastSeen:null,react:0,
    errY:0,errP:0,aimHead:false,strafe:0,strafeT:0,moving:false,burst:0,burstPause:0,stuckT:0,lastPos:b?[b.x,b.z]:[0,0],seenT:-99,crouch:false,percT:0,hist:[],lookT:0,searchT:0,heardT:-9,firstGoal:true};},
  pickGoal(b,me){const s=this.s;let cands=this.pois.filter(p=>!s.hist.includes(p)&&Math.hypot(p[0]-b.x,p[1]-b.z)>5);
    if(ROUND_TIME-Game.clock>25&&Game.time-Math.max(s.heardT,s.seenT||0)>20){const h=cands.filter(p=>Math.abs(p[0]-me.x)<14);if(h.length)cands=h;}
    if(s.firstGoal){s.firstGoal=false;cands=cands.filter(p=>p[0]>20);}
    const w=cands.map(p=>1+Math.max(0,(40-Math.abs(p[0]-(s.lastSeen?s.lastSeen[0]:12))))/20);let r=Math.random()*w.reduce((a,c)=>a+c,0);
    let pick=cands[0];for(let k=0;k<cands.length;k++){r-=w[k];if(r<=0){pick=cands[k];break;}}
    s.hist.push(pick);if(s.hist.length>4)s.hist.shift();return pick;},
  go(b,target){const s=this.s;s.goal=target;s.path=this.path([b.x,b.z],target);s.stuckT=0;},
  think(b,me,dt){const s=this.s,D=DIFF[this.diff]||DIFF.normal,eye=[b.x,b.y+eyeH(b),b.z];
    const dxm=me.x-b.x,dzm=me.z-b.z,dist=Math.hypot(dxm,dzm);
    // perception
    s.percT-=dt;if(s.percT<=0){s.percT=.08;
      let vis=false;if(me.alive){const yawTo=Math.atan2(-dxm,-dzm),off=Math.abs(wrapA(yawTo-b.yaw));const hy=me.y+hipY(me);
        if(off<D.fov||dist<3.5||s.visible)vis=losClear(eye,[me.x,hy+.78,me.z])||losClear(eye,[me.x,hy+.35,me.z])||losClear(eye,[me.x,me.y+.4,me.z]);}
      if(vis&&!s.visible){s.react=D.react*(.8+Math.random()*.6);s.errY=(Math.random()-.5)*2*D.err*3;s.errP=(Math.random()-.5)*D.err*2;s.aimHead=Math.random()<D.head;s.burst=0;s.crouch=dist>9&&Math.random()<.3;}
      if(vis){s.lastSeen=[me.x,me.z];s.mode='combat';s.seenT=Game.time;}
      else if(s.visible){s.mode='search';s.searchT=6;this.go(b,s.lastSeen);s.crouch=false;}
      s.visible=vis;
      if(!vis){const n=Game.noises.filter(n=>n.team!==b.team&&Game.time-n.t<.5&&Math.hypot(n.x-b.x,n.z-b.z)<n.loud*16).pop();
        if(n&&Game.time-s.heardT>1.2){s.heardT=Game.time;const tgt=[n.x+(Math.random()-.5)*3,n.z+(Math.random()-.5)*3];s.lastSeen=tgt;
          s.lookYaw=Math.atan2(-(n.x-b.x),-(n.z-b.z));if(s.mode!=='search'||Math.random()<.5){s.mode='search';s.searchT=7;this.go(b,tgt);}}}}
    s.wobT=(s.wobT||0)-dt;if(s.wobT<=0){s.wobT=.12+Math.random()*.15;s.wobTY=(Math.random()-.5)*2*D.jit;s.wobTP=(Math.random()-.5)*2*D.jit*.8;}
    s.wobY=damp(s.wobY||0,s.wobTY||0,9,dt);s.wobP=damp(s.wobP||0,s.wobTP||0,9,dt);
    let wx=0,wz=0,walk=false,fire=false,recharge=false,crouch=s.crouch;
    const amm=b.ammo[b.slot]||0,bit=ITEMS[b.slot];
    if(s.mode==='combat'){
      const hy=me.y+hipY(me),tgt=[me.x+me.vx*.05,(s.aimHead?hy+.78:hy+.35),me.z+me.vz*.05];
      const ddx=tgt[0]-eye[0],ddz=tgt[2]-eye[2],h=Math.hypot(ddx,ddz);
      const wantY=Math.atan2(-ddx,-ddz),wantP=Math.atan2(tgt[1]-eye[1],h);
      s.errY*=Math.exp(-2.6*dt);s.errP*=Math.exp(-2.6*dt);
      const mx=D.turn*dt;s.aimYaw+=clamp(wrapA(wantY+s.errY-s.aimYaw),-mx,mx);s.aimPitch+=clamp(wantP+s.errP-s.aimPitch,-mx,mx);
      // compensate recoil so spray stays on target
      s.react-=dt;
      // movement: ADAD strafe + stop to shoot
      s.strafeT-=dt;if(s.strafeT<=0){if(s.moving){s.moving=false;s.strafeT=.3+Math.random()*.45;}else{s.moving=true;s.strafe=Math.random()<.5?-1:1;s.strafeT=.22+Math.random()*.45;}}
      const fx=ddx/(h||1),fz=ddz/(h||1);
      if(s.moving||amm===0||b.recharge>0){wx=-fz*s.strafe;wz=fx*s.strafe;if(!this.circleFree(b.x+wx*.9,b.z+wz*.9,.4)){s.strafe*=-1;wx=-wx;wz=-wz;}}
      const far=bit.id==='scatter'?6:bit.id==='lance'?28:17,near=bit.id==='scatter'?1.5:bit.id==='lance'?9:4.5;
      if(dist>far){wx+=fx*.8;wz+=fz*.8;}else if(dist<near){wx-=fx*.7;wz-=fz*.7;}
      const errAng=Math.hypot(wrapA(wantY-s.aimYaw),wantP-s.aimPitch),tol=Math.atan2(s.aimHead?.13:.22,Math.max(1,h));
      const slow=Math.hypot(b.vx,b.vz)<1.4;
      if(amm===0){recharge=true;}
      else if(s.react<=0&&errAng<tol*1.6&&(bit.id==='lance'?(Math.hypot(b.vx,b.vz)<.5&&b.ads>.9&&s.react<-.25):(slow||dist<6))){s.burstPause-=dt;if(s.burstPause<=0){fire=true;if(b.fireCD<=0&&b.recharge<=0)s.burst+=dt/.1;
        if(s.burst>3+Math.random()*D.burstMax){s.burst=0;s.burstPause=.15+Math.random()*.25;}}}
      if(fire)s.moving=false;
      if(!me.alive){s.mode='patrol';s.path=[];}
    }else{
      if(s.mode==='search'){s.searchT-=dt;if(s.searchT<=0||(!s.path.length&&s.holdT<=0)){if(!s.path.length&&s.holdT<=0&&s.searchT>0){s.holdT=1.2+Math.random();}else{s.mode='patrol';s.path=[];}}walk=s.lastSeen&&Math.hypot(s.lastSeen[0]-b.x,s.lastSeen[1]-b.z)<7;}
      if(s.mode==='patrol'&&!s.path.length&&s.holdT<=0){if(s.goal&&Math.hypot(s.goal[0]-b.x,s.goal[1]-b.z)<1.2){s.holdT=.8+Math.random()*1.8;s.crouch=Math.random()<.25;
          const ref=s.lastSeen||[12,16];s.lookYaw=Math.atan2(-(ref[0]-b.x),-(ref[1]-b.z))+(Math.random()-.5)*.8;s.goal=null;}
        else this.go(b,this.pickGoal(b,me));}
      if(s.holdT>0){s.holdT-=dt;crouch=s.crouch;if(s.holdT<=0)s.crouch=false;}
      else if(s.path.length){const wp=s.path[0];let dx=wp[0]-b.x,dz=wp[1]-b.z,L=Math.hypot(dx,dz);if(L<.4){s.path.shift();}else{wx=dx/L;wz=dz/L;
          s.lookT-=dt;if(s.lookT<=0){s.lookT=.8+Math.random()*1.4;s.lookYaw=Math.random()<.65?Math.atan2(-wx,-wz):Math.atan2(-wx,-wz)+(Math.random()<.5?-1:1)*(.6+Math.random()*.6);}}}
      const mx=4.5*dt;s.aimYaw+=clamp(wrapA(s.lookYaw-s.aimYaw),-mx,mx);s.aimPitch=damp(s.aimPitch,0,4,dt);
      if(amm<10&&b.recharge<=0&&!s.visible)recharge=true;}
    // stuck detection
    if(wx||wz){s.stuckT+=dt;if(s.stuckT>.7){const moved=Math.hypot(b.x-s.lastPos[0],b.z-s.lastPos[1]);s.stuckT=0;s.lastPos=[b.x,b.z];
        if(moved<.3){if(s.mode==='combat'){s.strafe*=-1;}else{s.path=[];s.goal=null;s.holdT=0;if(s.mode==='search')s.mode='patrol';}}}}
    else{s.stuckT=0;s.lastPos=[b.x,b.z];}
    return{wx,wz,walk,crouch,jump:false,fire,firePressed:fire,recharge,ads:s.mode==='combat'&&bit.id==='lance',yaw:s.aimYaw-(s.mode==='combat'?b.recY*.7-s.wobY:0),pitch:s.aimPitch-(s.mode==='combat'?b.recP*.75-s.wobP:0),slot:0};}
};
