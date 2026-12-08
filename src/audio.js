/* ================= AUDIO (synthesised WebAudio) ================= */
const SFX={ctx:null,master:null,noise:null,vol:.7,
  init(){if(this.ctx){if(this.ctx.state!=='running')this.ctx.resume();return;}
    try{const C=window.AudioContext||window.webkitAudioContext;this.ctx=new C();this.master=this.ctx.createGain();this.master.gain.value=this.vol;
      const comp=this.ctx.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=4;this.master.connect(comp);comp.connect(this.ctx.destination);
      const b=this.ctx.createBuffer(1,this.ctx.sampleRate,this.ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;this.noise=b;}catch(e){this.ctx=null;}},
  setVol(v){this.vol=v;if(this.master)this.master.gain.value=v;},
  ok(){return this.ctx&&this.ctx.state==='running';},
  out(pan=0,lp=20000){const c=this.ctx;let node=this.master;
    if(lp<19000){const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=lp;f.connect(node);node=f;}
    if(pan){const p=c.createStereoPanner();p.pan.value=clamp(pan,-1,1);p.connect(node);node=p;}return node;},
  tone(f,d,{type='sine',vol=.2,f2=null,pan=0,lp=20000,delay=0,attack=.004}={}){if(!this.ok())return;const c=this.ctx,t=c.currentTime+delay,o=c.createOscillator(),g=c.createGain();
    o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),t+d);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+attack);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(g);g.connect(this.out(pan,lp));o.start(t);o.stop(t+d+.02);},
  hiss(d,{vol=.2,bp=1500,q=1,bp2=null,pan=0,lp=20000,delay=0,type='bandpass'}={}){if(!this.ok())return;const c=this.ctx,t=c.currentTime+delay,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();
    s.buffer=this.noise;s.playbackRate.value=.8+Math.random()*.4;f.type=type;f.frequency.setValueAtTime(bp,t);if(bp2)f.frequency.exponentialRampToValueAtTime(bp2,t+d);f.Q.value=q;
    g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(f);f.connect(g);g.connect(this.out(pan,lp));s.start(t,Math.random()*.5);s.stop(t+d+.02);},
  // spatial params relative to listener
  spatial(listener,x,z,occluded){const dx=x-listener.x,dz=z-listener.z,dist=Math.hypot(dx,dz);const rel=wrapA(Math.atan2(-dx,-dz)-listener.yaw);
    return{pan:-Math.sin(rel)*.85,gain:1/(1+dist/7)*(occluded?.55:1),lp:occluded?1400:Math.max(2500,18000-dist*400)};},
  shot(kind,sp){const v=sp?sp.gain:1,pan=sp?sp.pan:0,lp=sp?sp.lp:20000;
    if(kind==='rifle'){this.hiss(.11,{vol:.45*v,bp:2200,q:.8,bp2:600,pan,lp});this.tone(170,.1,{type:'sine',vol:.55*v,f2:55,pan,lp});this.tone(1300,.07,{type:'sawtooth',vol:.07*v,f2:320,pan,lp:Math.min(lp,5000)});this.tone(2600,.04,{type:'square',vol:.03*v,f2:1800,pan,lp});}
    else if(kind==='lance'){this.hiss(.5,{vol:.6*v,bp:1200,q:.5,bp2:200,pan,lp});this.tone(110,.45,{vol:.8*v,f2:35,pan,lp});this.tone(2400,.25,{type:'sawtooth',vol:.08*v,f2:300,pan,lp:Math.min(lp,6000)});this.tone(700,.6,{type:'sine',vol:.08*v,f2:1400,pan,lp,delay:.05});}
    else if(kind==='scatter'){this.hiss(.28,{vol:.7*v,bp:900,q:.4,bp2:250,pan,lp});this.tone(90,.25,{vol:.7*v,f2:40,pan,lp});this.hiss(.08,{vol:.15*v,bp:2500,q:2,pan,lp,delay:.45});this.tone(380,.05,{type:'square',vol:.05*v,pan,lp,delay:.5});}
    else if(kind==='wasp'){this.hiss(.07,{vol:.32*v,bp:3000,q:.9,bp2:1200,pan,lp});this.tone(230,.06,{vol:.35*v,f2:90,pan,lp});this.tone(1800,.05,{type:'sawtooth',vol:.05*v,f2:600,pan,lp:Math.min(lp,5000)});}
    else{this.hiss(.09,{vol:.35*v,bp:3200,q:1,bp2:900,pan,lp});this.tone(260,.08,{vol:.4*v,f2:90,pan,lp});this.tone(2100,.09,{type:'triangle',vol:.1*v,f2:700,pan,lp});}},
  hit(head){if(head){this.tone(1900,.16,{type:'triangle',vol:.22});this.tone(2850,.2,{type:'sine',vol:.14,delay:.015});}else this.tone(1350,.06,{type:'triangle',vol:.16,f2:1100});},
  kill(){[880,1320,1760].forEach((f,i)=>this.tone(f,.22,{type:'triangle',vol:.16,delay:i*.06}));},
  hurt(){this.tone(120,.14,{type:'sine',vol:.4,f2:60});this.hiss(.12,{vol:.2,bp:400,q:.7});},
  step(sp,self){const v=self?.08:.3*sp.gain;this.hiss(.06,{vol:v,bp:520+Math.random()*200,q:1.2,pan:self?0:sp.pan,lp:self?20000:sp.lp});this.tone(80,.05,{vol:v*.8,f2:50,pan:self?0:sp.pan});},
  land(){this.tone(95,.12,{vol:.3,f2:45});this.hiss(.09,{vol:.12,bp:300});},
  jump(){this.hiss(.07,{vol:.06,bp:700});},
  dash(){this.hiss(.32,{vol:.3,bp:500,bp2:3200,q:1.4});this.tone(240,.3,{type:'sine',vol:.15,f2:780});},
  equip(){this.tone(2200,.03,{type:'square',vol:.05});this.hiss(.12,{vol:.08,bp:1800,bp2:900,delay:.03});this.tone(1500,.03,{type:'square',vol:.05,delay:.18});},
  recharge(d){this.tone(300,d*.9,{type:'sine',vol:.05,f2:900,attack:.05});this.hiss(.08,{vol:.08,bp:2400,delay:.05});},
  recharged(){this.tone(1400,.06,{type:'square',vol:.06});this.tone(2100,.09,{type:'triangle',vol:.08,delay:.05});},
  empty(){this.tone(1800,.03,{type:'square',vol:.06});},
  beep(hi){this.tone(hi?1320:880,hi?.25:.1,{type:'triangle',vol:.15});},
  round(win){const s=win?[523,659,784,1046]:[392,330,262,196];s.forEach((f,i)=>this.tone(f,.35,{type:'triangle',vol:.14,delay:i*.09}));},
  matchPoint(){[523,659,784].forEach((f,i)=>this.tone(f,.5,{type:'triangle',vol:.12,delay:i*.12}));this.tone(1046,.9,{type:'sine',vol:.1,delay:.36});},
  dashReady(){this.tone(1600,.05,{type:'sine',vol:.05});},
};
