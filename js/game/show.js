// The presentation layer: listens to the simulation and stages it.
import * as THREE from '../../vendor/three.module.min.js';
import { FighterView, buildModel } from '../gfx/view.js';
import { LIGHT, charMaterials } from '../gfx/toon.js';
import { Stage, STAGES } from '../gfx/stage.js';
import { FX, EL } from '../gfx/fx.js';
import { Post } from '../gfx/post.js';
import { Cam } from '../gfx/camera.js';
import { Animator } from '../fight/anim.js';
import { audio } from '../core/audio.js';
import { STANCE } from '../data/stances.js';
import { lerpPose } from '../gfx/rig.js';
import { wrapA } from '../fight/engine.js';
const V3=THREE.Vector3, R=Math.random;
THREE.ColorManagement.enabled=false;

export class Show{
  constructor(canvas,settings){ this.set=settings; const r=this.r=new THREE.WebGLRenderer({canvas,antialias:false,stencil:true,powerPreference:'high-performance',preserveDrawingBuffer:!!window.__shot}); r.outputColorSpace=THREE.LinearSRGBColorSpace; r.autoClear=false; r.sortObjects=true; this.post=new Post(r); this.scene=new THREE.Scene(); this.cam=new Cam(); this.fx=new FX(this.scene); this.views=[]; this.anims=[]; this.time=0; this.q=1; this.shards=[]; this.dimT=0; this.dimV=0; this.ink=0; this.inkHold=false; this.deckFrac=0; this.ui={}; this.f=null; this.avg=16; this.last=[]; this.warns=[]; this.fz=0; this.tc=new THREE.Color(); this.size(); }
  size(deck=this.deckFrac){ this.deckFrac=deck; const w=this.r.domElement.clientWidth||innerWidth,h=this.r.domElement.clientHeight||innerHeight; const base=Math.min(window.devicePixelRatio||1,this.set.quality==='high'?2.5:this.set.quality==='low'?1.25:2); const cap=Math.sqrt((this.set.quality==='high'?3.2e6:this.set.quality==='low'?.8e6:1.9e6)/(w*h)); this.dpr=Math.max(.6,Math.min(base,cap)*this.q); this.r.setPixelRatio(this.dpr); this.r.setSize(w,h,false); this.post.size(Math.round(w*this.dpr),Math.round(h*this.dpr)); this.cam.size(w,h,h*deck); LIGHT.uPx.value=w/h; this.w=w;this.h=h; }
  tune(ms){ if(this.set.quality!=='auto') return; this.avg+=(ms-this.avg)*.04; this.tq=(this.tq||0)+1; if(this.tq>100){ if(this.avg>21.5&&this.q>.52){ this.q*=.84; this.size(); this.tq=0; } else if(this.avg<17.4&&this.q<1&&this.tq>900){ this.q=Math.min(1,this.q*1.08); this.size(); this.tq=0; } } }
  stage(id){ if(this.st&&this.st.id===id) return; if(this.st) this.st.dispose(); this.st=new Stage(this.scene,id,this.set.quality==='low'?0:1); this.st.onFirework=()=>{ if(this.world) return; audio.play('firework'); }; }
  clear(){ this.views.forEach(v=>v.dispose()); this.views=[]; this.anims=[]; this.f=null; this.world=null; this.fx.clear(); this.killShards(); this.inkHold=false; this.ink=0; this.dimT=0; this.cam.setShot(null); this.post.u.uFade.value=0; this.post.u.uSat.value=1; this.warns=[]; this.last=[]; this.crackOf=null; }
  // one or more fighters on display (title, select): {id,x,z,th,alt,st}
  display(list){ this.clear(); this.f=list.map((o,i)=>({id:o.id,side:i,st:o.st||'idle',sf:0,x:o.x||0,y:0,z:o.z||0,th:o.th||0,vy:0,wk:0,stop:0,c:{el:''},hp:1,maxHp:1,meter:0})); this.f.forEach((f,i)=>{ this.views.push(new FighterView(this.scene,f.id,list[i].alt||0)); this.anims.push(new Animator()); }); this.last=[]; this.disp=true; }
  fight(world){ this.clear(); this.world=world; this.disp=false; this.f=world.f; const same=world.f[0].id===world.f[1].id&&world.f[0].alt===world.f[1].alt; for(const f of world.f){ const v=new FighterView(this.scene,f.id,f.alt||(same&&f.side)?1:0); this.views.push(v); const a=new Animator(); this.anims.push(a); this.fx.trail(v,a); } this.last=[]; this.cam.cutTo(...world.f); }
  view(f){ return this.views[this.f.indexOf(f)]; }
  boneOf(f,k,out=new V3()){ const v=this.view(f); switch(k){ case 'lh': return v.world(7,0,.05,0,out); case 'rh': return v.world(10,0,.05,0,out); case 'lf': return v.world(13,.05,-.03,0,out); case 'rf': return v.world(16,.05,-.03,0,out); case 'w': return v.world(17,0,f.id==='shion'?.9:.7,0,out); case 'wt': return v.world(17,0,f.id==='shion'?1.35:1,0,out); default: return v.world(2,0,.1,0,out); } }
  tint(e){ return EL[e][e==='ink'?1:0]; }

  // Advance the picture. k: how much time passes (slow motion < 1), stepped: did the simulation
  // move this frame, alpha: where we are between its last two states.
  frame(stepped=true,k=1,alpha=1){
    const w=this.world,fx=this.fx; this.time+=k/60; LIGHT.uTime.value=this.time; fx.cam(this.cam.c); fx.clearFrame(); const F=this.f||[];
    const frozen=w&&w.freeze>0;
    F.forEach((f,i)=>{ if(this.disp) f.sf++; const v=this.views[i],a=this.anims[i]; let L=this.last[i];
      if(stepped||!L){ const pose=a.update(f,this.time); let jx=0; if(f.stop>0&&f.stunned) jx=(f.stop%2?1:-1)*.028*Math.min(1,f.stop/6); const th=L&&!f.hidden?L.th+wrapA(f.th-L.th)*(f.st==='sup'||f.st==='locked'||f.st==='thrown'?1:.5):f.th; L=this.last[i]={pose,x:f.x-Math.sin(th)*jx,y:f.y,z:f.z+Math.cos(th)*jx,th,prev:L}; if(L.prev) L.prev.prev=null; }
      let {pose,x,y,z,th}=L; const q=L.prev; if(alpha<1&&q&&Math.hypot(q.x-x,q.z-z)<.8){ pose=lerpPose(q.pose,pose,alpha); x=q.x+(x-q.x)*alpha; y=q.y+(y-q.y)*alpha; z=q.z+(z-q.z)*alpha; th=q.th+wrapA(th-q.th)*alpha; }
      v.setPose(pose); v.hidden=!!f.hidden||!!(frozen&&w.freezer!==f&&this.cam.shot&&this.cam.shot.k==='mask'); v.wind=(this.st?this.st.d.wind:1)*.8; v.place(x,y,z,th); v.update(true);
      const u=v.u; u.uFlash.value.w*=.72; u.uCrack.value+=((this.crackOf?this.crackOf(f):0)-u.uCrack.value)*.2; const au=u.uAura.value; let A=0,c=null; if(f.mv&&f.mv.isEx){ A=.85; c=this.tint(f.c.el); } else if(f.armor){ A=.7; c='#ff9a2e'; } else if((f.st==='sup'&&f.mv&&f.mv.cam)||(w&&w.freezer===f)){ A=.6; c=this.tint(f.c.el); } else if(f.meter>=300){ A=.30+.14*Math.sin(this.time*7); c='#ffd23c'; } if(c){ this.tc.set(c); au.x=this.tc.r;au.y=this.tc.g;au.z=this.tc.b; } au.w+=(A-au.w)*.25;
      if(!w||!stepped) return; if(fx.trails[i]) fx.stepTrail(fx.trails[i],f,!frozen,L.th);
      if(!frozen&&f.st==='sup'&&f.mv.vanish&&f.hidden&&f.sf%3===0) fx.scatter(f.o.x,1+f.o.y,f.o.z,2,'feather','wind',1.3);
      if((f.st==='dash'&&f.sf%5===1||f.st==='run'&&f.sf%13===6)&&!f.air) fx.dust(f.x-f.fx*.25,.02,f.z-f.fz*.25,1,.7,f.th+Math.PI); });
    if(w&&!frozen) for(const p of w.p) fx.proj(p);
    for(const q of this.warns){ if(stepped) q.t++; const f=q.f; if(f.st!=='atk'||!f.mv.warn||f.sf>f.mv.warn[1]){ q.done=1; continue; } const u=(f.sf-f.mv.warn[0])/(f.mv.warn[1]-f.mv.warn[0]); fx.im1(f.warnX,.05,f.warnZ,(2.5-1.3*u)*(f.mv.isEx?1.4:1),'enso','bolt',{flat:1,rot:q.t*.15}); fx.im1(f.warnX,.06,f.warnZ,1.1*u,'glow','bolt',{flat:1,add:1,a:.8}); if(q.t%4===0) fx.bolt(f.warnX+(R()-.5)*.6,1.6*R()+.4,f.warnZ,f.warnX+(R()-.5)*.5,.05,f.warnZ,.03,'bolt',.1,4); } this.warns=this.warns.filter(q=>!q.done);
    if(this.fx.tailOn>0||fx.tails[0].visible){ const tf=F.find(f=>f.id==='kohaku'&&f.st==='sup'&&f.mv.cam); if(tf){ const v=this.view(tf),r=v.world(0,-.12,.02,0); fx.stepTails(r,v.th,tf.o.x,tf.o.y+1.05,tf.o.z); } else { if(fx.tailOn>30) fx.tailOn=30; const r=fx.tU.uRoot.value,q=fx.tU.uF.value; fx.stepTails(r.clone(),Math.atan2(q.y,q.x),r.x+q.x*1.4,1,r.z+q.y*1.4); } }
    if(!frozen||++this.fz%2) fx.step(k); this.stepShards(k);
    if(this.st){ const c=F[0]||{x:0,z:0}; this.st.update(fx,c.x,c.z,true,this.cam.near); this.dimV+=((frozen?.80:this.dimT)-this.dimV)*(frozen?.35:.14); this.st.dim.material.uniforms.c.value.w=this.dimV; }
    const P=this.post.u; if(!this.inkHold) this.ink=Math.max(0,this.ink-1); P.uInk.value=this.set.flash?(this.inkHold||this.ink>0?1:0):(this.inkHold?.6:0); P.uT.value=this.time; P.uCA.value*=.80; P.uBlur.value*=.82; P.uFlash.value.w*=.74;
    const [a,b]=F; if(a) this.cam.update(a,b||a,Math.max(k,.5)); }
  render(){ this.fx.flush(); this.post.render(this.scene,this.cam.c); }
  screen(x,y,z=0){ const v=new V3(x,y,z).project(this.cam.c); return [(v.x*.5+.5)*this.w,(-v.y*.5+.5)*this.h]; }
  focus(x,y,z){ const s=this.screen(x,y,z); this.post.u.uC.value.set(s[0]/this.w,1-s[1]/this.h); }
  impact(n){ if(this.set.flash) this.ink=Math.max(this.ink,n); }
  shake(v){ this.cam.shake(v*(this.set.shake?1:.15)); }
  flash(v,c='#fff'){ if(!this.set.flash) v*=.25; const q=new THREE.Color(c); this.post.u.uFlash.value.set(q.r,q.g,q.b,v); }
  lean(th){ return Math.cos(this.fx.ang(Math.cos(th),0,Math.sin(th)))>0?1:-1; }

  handle(ev){ const {fx,cam}=this, P=this.post.u; const el=f=>f.c.el, F=ev.f, PI=Math.PI;
    switch(ev.t){
      case 'swing': { const m=ev.m; if(m.lvl===5) break; const bl=['shion','okina'].includes(F.id); audio.play(bl?'blade':m.lvl<=1?'whoosh0':m.lvl===2?'whoosh1':'whoosh2',Math.min(.12,(m.hits[0]?.a||4)/60*.5)); if(m.lvl===3&&m.fx&&m.fx.some(e=>e[1]==='charge')) audio.play('charge'); break; }
      case 'hit': { const {f,o,x,y,z,lv,th}=ev, big=lv>=2; const v=this.view(o); v.u.uFlash.value.set(1,1,1,.9); const s=[.62,.85,1.15,1.35][lv]*(ev.counter?1.25:1)*(ev.sup&&!ev.fin?.8:1);
        fx.burst(x,y,z,ev.counter?'paper':'hit',s); fx.sparks(x,y,z,4+lv*4,ev.counter?'paper':'hit',.8+lv*.25,big?th:null); if(big) fx.splat(x,y,z,1+lv*.2,th); if(ev.m&&(ev.m.lvl>=3||ev.proj)) fx.element(el(f),x,y,z,.7+lv*.2,th);
        audio.play(['hit0','hit1','hit2','hit3'][lv]); if(['shion','okina'].includes(f.id)&&!ev.proj&&lv>0) fx.im1(x,y,z,1.2+lv*.4,'crescent',el(f),{rot:R()*6});
        this.shake([.03,.06,.13,.20][lv]); cam.kick=Math.max(cam.kick,[0,.12,.35,.55][lv]); if(big) cam.wr=this.lean(th)*.018*lv; if(lv>=2){ P.uCA.value=.014; this.focus(x,y,z); }
        if(ev.counter&&big){ this.impact(5); audio.play('counter'); } if(ev.counter) this.ui.word?.('返し撃ち',f.side,'counter'); if(o.side===0&&lv>=1&&!ev.sup) this.buzz(lv>=2?35:14);
        if(ev.sup){ const op=ev.op||{}; if(op.tail!==undefined){ fx.tailStrike(op.tail,o.x,o.y+1.1,o.z); fx.element('foxfire',o.x,o.y+1.1,o.z,.9,th); } if(op.slash!==undefined){ const a=op.slash*2.4; for(const d of [0,.14]) fx.p({x:o.x,y:o.y+1.05,z:o.z,s:2.6,s1:3.0,sx:1.3,rot:a+d,cell:'streak',e:'wind',life:9}); fx.p({x:o.x,y:o.y+1.05,z:o.z,s:1.5,rot:a+1.57,cell:'crescent',e:'wind',life:8}); audio.play('blade'); fx.scatter(o.x,o.y+1,o.z,3,'feather','wind',1.4); } if(op.jab!==undefined) fx.element('bolt',x,y+(R()-.5)*.5,z,.5); if(op.cut){ for(let i=0;i<3;i++) fx.p({x:o.x,y:o.y+1.1,z:o.z,s:.5+i*.2,s1:.7+i*.3,sx:9,rot:.18*this.lean(th),cell:'streak',e:i?'paper':'ink',life:26}); audio.play('ink'); }
          if(op.fin){ this.impact(9); this.shake(.42); cam.kick=1; P.uBlur.value=.34; this.focus(o.x,o.y+1,o.z); audio.play('fin'); this.flash(.55); fx.burst(o.x,o.y+1,o.z,'hit',3); fx.sparks(o.x,o.y+1,o.z,26,'hit',2); fx.splat(o.x,o.y+1,o.z,2.4,th); this.st.flash('#ffffff',.8); this.buzz(90); } }
        this.ui.hit?.(ev); break; }
      case 'block': { fx.p({x:ev.x,y:ev.y,z:ev.z,s:.4,s1:1.1,cell:'enso',e:'guard',life:12,rot:R()*6}); fx.sparks(ev.x,ev.y,ev.z,5,'guard',.7); audio.play('block'); this.shake(.03); this.ui.guard?.(F); break; }
      case 'parry': { fx.p({x:ev.x,y:ev.y,z:ev.z,s:.3,s1:2.8,cell:'enso',e:'gold',life:20}); fx.p({x:ev.x,y:ev.y,z:ev.z,s:2.4,s1:.4,cell:'spark',e:'gold',life:14,vr:.1}); fx.sparks(ev.x,ev.y,ev.z,16,'gold',1.3); audio.play('parry'); this.impact(4); this.flash(.25,'#fff6cf'); this.shake(.08); cam.kick=.5; this.ui.word?.('見切り',F.side,'parry'); this.slow?.(16,.35); this.buzz(18); break; }
      case 'dodge': { const c=this.boneOf(F,'c'); fx.p({x:c.x,y:c.y,z:c.z,s:.5,s1:2.2,cell:'enso',e:'wind',life:16,a:.9}); fx.scatter(c.x,c.y,c.z,5,'petal','paper',.7); audio.play('wind'); audio.play('ok'); this.view(F).u.uFlash.value.set(.75,1,.95,.8); this.ui.word?.('かわし',F.side,'parry'); this.slow?.(20,.40); break; }
      case 'chase': fx.ring(F.x,0,F.z,'gold',2.2); break;
      case 'gbreak': { audio.play('gbreak'); fx.shard(ev.x,ev.y,ev.z,14,'guard',1.2); fx.burst(ev.x,ev.y,ev.z,'guard',1.8); this.shake(.22); this.impact(5); this.ui.word?.('崩し',1-F.side,'break'); this.buzz(40); break; }
      case 'armor': { audio.play('hit1'); audio.play('block'); fx.burst(ev.x,ev.y,ev.z,'magma',.9); this.view(F).u.uFlash.value.set(1,.6,.2,.8); this.ui.word?.('剛体',F.side,'armor'); break; }
      case 'ex': { audio.play('ex'); const c=this.boneOf(F,'c'), e=el(F)==='ink'?'paper':el(F); fx.p({x:c.x,y:c.y,z:c.z,s:3,s1:.4,cell:'enso',e,life:14,bk:1}); fx.element(el(F),c.x,c.y,c.z,1.2); this.view(F).u.uFlash.value.set(1,.9,.5,.8); this.ui.word?.('強化',F.side,'ex'); break; }
      case 'super': { audio.play('super'); audio.duck(.25,.2); cam.setShot({k:'mask',f:F,s:this.view(F).rig.s}); this.flash(.5); this.ui.superName?.(F,ev.m); fx.element(el(F),F.x,F.y+1,F.z,2); this.buzz(30); break; }
      case 'superGo': cam.setShot(null); audio.duck(1,1.5); this.ui.superEnd?.(); break;
      case 'lock': this.dimT=.42; audio.play('hit3'); if(F.id==='kohaku') fx.tailsStart(); break;
      case 'supEnd': this.dimT=0; if(!this.keepShot) cam.setShot(null); break;
      case 'cam': cam.setShot({k:ev.k,f:F,s:this.view(F).rig.s,cut:ev.k!=='wide'&&ev.k!=='impact'}); break;
      case 'ink': this.inkHold=!!ev.on; if(ev.on){ audio.duck(0,.1); audio.play('ink'); } else { audio.duck(1,.6); this.impact(3); } break;
      case 'fx': this.fxEvent(ev); break;
      case 'warn': this.warns.push({f:F,t:0}); audio.play('charge'); break;
      case 'proj': { const k=ev.p.kind; audio.play({foxfire:'foxfire',quake:'magma',feather:'wind',petal:'petal',crescent:'ink',thunder:'bolt'}[k]); if(k==='thunder'){ this.st.flash('#fff6c8',1); this.shake(.18); } break; }
      case 'pend': { const p=ev.p; if(!p.tall) fx.sparks(p.x,Math.max(.1,p.y),p.z,5,{foxfire:'foxfire',quake:'magma',feather:'wind',petal:'petal',crescent:'ink'}[p.kind]||'hit',.7); break; }
      case 'clash': fx.burst(ev.x,ev.y,ev.z,'gold',1.3); audio.play('parry'); this.shake(.08); break;
      case 'reflect': fx.burst(ev.p.x,ev.p.y,ev.p.z,'petal',1.2); audio.play('parry'); this.ui.word?.('打ち返し',F.side,'parry'); break;
      case 'dash': audio.play('dash'); if(ev.air) fx.element('wind',F.x,F.y+1,F.z,1); else fx.dust(F.x,.02,F.z,5,1,Math.atan2(F.dz||0,F.dx||0)+PI); break;
      case 'jump': audio.play('jump'); if(ev.dbl) fx.element('wind',F.x,F.y+.4,F.z,1.1); else fx.dust(F.x,.02,F.z,5,.8); break;
      case 'land': audio.play(ev.hard?'fall':'land'); fx.dust(F.x,.02,F.z,ev.hard?12:4,ev.hard?1.4:.7); if(ev.hard){ this.shake(.12); fx.ring(F.x,0,F.z,el(F),3); fx.element(el(F),F.x,.2,F.z,1.3); } break;
      case 'fall': audio.play('fall'); fx.dust(F.x,.02,F.z,10,1.2); this.shake(.07); break;
      case 'bounce': audio.play('fall'); fx.dust(F.x,.02,F.z,12,1.4); fx.ring(F.x,0,F.z,'dust',2.6); this.shake(.12); break;
      case 'wall': { audio.play('wall'); fx.burst(F.x,F.y+1,F.z,'dust',2); fx.shard(F.x,F.y+1,F.z,8,'dust',1,'rock'); fx.sparks(F.x,F.y+1,F.z,14,'gold',1.4); this.shake(.25); this.impact(3); this.ui.word?.('綱返し',1-F.side,'break'); break; }
      case 'grab': audio.play('throw'); break;
      case 'tech': audio.play('block'); fx.burst((F.x+ev.o.x)/2,1.3,(F.z+ev.o.z)/2,'guard',1); this.ui.word?.('投げ抜け',ev.o.side,'parry'); break;
      case 'burst': { audio.play('burst'); fx.burst(F.x,F.y+1,F.z,'paper',2.6); fx.ring(F.x,F.y,F.z,'paper',5,22); this.flash(.3); this.shake(.2); this.ui.word?.('面返し',F.side,'parry'); this.view(F).u.uFlash.value.set(1,1,1,1); break; }
      case 'comboEnd': this.ui.comboEnd?.(ev); break;
    } }
  fxEvent(ev){ const f=ev.f,fx=this.fx,e=f.c.el,k=ev.k,b=ev.at?this.boneOf(f,ev.at):new V3(f.x,f.y+1,f.z),th=f.th,C=f.fx,S=f.fz, X=d=>f.x+C*d, Z=d=>f.z+S*d, ie=e==='ink'?'paper':e; switch(k){
    case 'el': fx.element(e,b.x,b.y,b.z,.9,th); audio.play(e); break;
    case 'charge': fx.p({x:b.x,y:b.y,z:b.z,s:1.5,s1:.2,cell:'enso',e:ie,life:16,vr:.2}); fx.p({x:b.x,y:b.y,z:b.z,s:.4,s1:1.3,cell:'glow',e:ie,life:16,add:1}); if(e==='foxfire'||e==='magma') fx.flame(b.x,b.y,b.z,1,e,3); if(e==='bolt') fx.element('bolt',b.x,b.y,b.z,.6); audio.play('charge'); break;
    case 'dash': fx.dust(f.x,.02,f.z,8,1.2,th+Math.PI); for(let i=0;i<7;i++){ const d=-R()*1.4,l=(R()-.5)*.7; fx.p({x:X(d)-S*l,y:f.y+.3+R()*1.4,z:Z(d)+C*l,vx:-C*.05,vz:-S*.05,s:.10,sx:9,cell:'streak',e:e==='ink'?'ink':e,life:12,rot:fx.ang(C,0,S)}); } audio.play('dash'); break;
    case 'step': fx.dust(X(.3),.02,Z(.3),5,.9); this.shake(.05); break;
    case 'dust': fx.dust(X(.8),.02,Z(.8),8,1.1); audio.play('land'); this.shake(.06); break;
    case 'gust': fx.scatter(f.x,f.y+.8,f.z,6,'feather','wind',1); fx.ring(f.x,f.y,f.z,'wind',2.4); audio.play('wind'); break;
    case 'quake': fx.dust(X(1.1),.02,Z(1.1),12,1.5); fx.shard(X(1.2),.1,Z(1.2),8,e==='magma'?'magma':'dust',1,'rock'); fx.ring(X(1.1),0,Z(1.1),'magma',3); audio.play('fall'); this.shake(.16); break;
    case 'vanish': case 'appear': { const v=k==='vanish'; fx.splat(f.x,f.y+1,f.z,v?2.2:1.8); fx.p({x:f.x,y:f.y+1,z:f.z,s:v?2.2:.4,s1:v?.3:2.4,cell:'enso',e:e==='wind'?'wind':'ink',life:15}); if(e==='wind') fx.scatter(f.x,f.y+1,f.z,13,'feather','wind',1.3); audio.play(e); break; }
    case 'pillar': for(let i=0;i<12;i++) fx.p({x:X(.15)+(R()-.5)*1.1,y:R()*.4,z:Z(.15)+(R()-.5)*1.1,vy:.08+R()*.12,s:.5+R()*.5,s1:.15,rot:R()*6,cell:i%3?'splat':'flame',e:'ink',life:20+R()*14,dr:.96}); fx.ring(f.x,0,f.z,'paper',3.4); audio.play('ink'); this.shake(.08); break;
    case 'tails': fx.element('foxfire',b.x,b.y,b.z,2); audio.play('foxfire'); break;
    case 'foxblast': for(let i=0;i<24;i++){ const d=.8+R()*3,l=(R()-.5)*.8; fx.flame(X(d)-S*l,.6+R()*1.6,Z(d)+C*l,2.2,'foxfire',1,C*.09,S*.09); } this.st.flash('#7fd0ff',1); audio.play('foxfire'); break;
    case 'quakebig': for(let i=0;i<4;i++){ fx.shard(X(.7+i*.55),.1,Z(.7+i*.55),9,'magma',1.7,'rock'); fx.flame(X(.6+i*.6),.4,Z(.6+i*.6),2.8,'magma',3); } fx.dust(X(1.2),.02,Z(1.2),22,2.2); fx.ring(X(1.2),0,Z(1.2),'magma',8,30); this.st.flash('#ff8a4a',1); audio.play('magma'); break;
    case 'gustbig': fx.ring(f.o.x,0,f.o.z,'wind',7,26); fx.scatter(f.o.x,1,f.o.z,40,'feather','wind',2.6); fx.dust(f.o.x,.02,f.o.z,16,2); this.st.flash('#9ffff0',.8); audio.play('wind'); break;
    case 'petalstorm': for(let i=0;i<46;i++){ const a=R()*6.28,q=1+R()*2.4,cx=X(.8),cz=Z(.8); fx.p({x:cx+Math.cos(a)*q,y:.3+R()*2.2,z:cz+Math.sin(a)*q,vx:-Math.sin(a)*.09,vy:(R()-.3)*.03,vz:Math.cos(a)*.09,s:.14+R()*.14,rot:R()*6,vr:.12,cell:'petal',e:'petal',life:44+R()*26,dr:.975,fade:.3}); } audio.play('petal'); break;
    case 'petalblast': fx.scatter(f.o.x,1.2,f.o.z,80,'petal','petal',3); for(let i=0;i<3;i++) fx.p({x:f.o.x,y:f.o.y+1,z:f.o.z,s:3+i,s1:4+i,rot:.5+i*.7,cell:'crescent',e:'petal',life:16}); this.st.flash('#e6b8ff',1); audio.play('petal'); break;
    case 'boltbig': for(let i=0;i<7;i++) fx.bolt(f.o.x+(R()-.5)*2.4,7,f.o.z+(R()-.5)*2.4,f.o.x+(R()-.5)*.5,.02,f.o.z,.26,'bolt',.4,11); fx.p({x:f.o.x,y:1.4,z:f.o.z,s:5,s1:2,cell:'glow',e:'bolt',life:20,add:1}); this.st.flash('#fff3a8',1.6); audio.play('bolt'); this.buzz(80); break;
    case 'inkgather': for(let i=0;i<26;i++){ const a=R()*6.28,q=1.4+R()*2; fx.p({x:f.x+Math.cos(a)*q,y:.4+R()*1.4,z:f.z+Math.sin(a)*q,vx:-Math.cos(a)*q*.045,vz:-Math.sin(a)*q*.045,s:.3,s1:.05,rot:R()*6,cell:'splat',e:'ink',life:24,dr:.98}); } audio.play('charge'); break;
    case 'inkblast': fx.splat(f.o.x,f.o.y+1,f.o.z,7,th); fx.shard(f.o.x,1,f.o.z,20,'ink',1.8); fx.ring(f.o.x,0,f.o.z,'paper',7,26); audio.play('ink'); break;
  } }
  buzz(ms){ if(this.set.vibrate&&navigator.vibrate) try{ navigator.vibrate(ms); }catch(e){} }

  // the loser's mask breaks into pieces
  shatter(f){ const v=this.view(f), M=buildModel(f.id), g=M.maskGeo; this.killShards(); const P=g.attributes.position.array,I=g.index.array; const hp=v.u.uHeadO.value, N=13, seeds=[]; for(let i=0;i<N;i++){ const a=(i/N)*6.283*1.618*3, q=.16; seeds.push([hp.x+.06+Math.cos(a)*.06,hp.y+.02+i/N*.30,hp.z+Math.sin(a)*q]); }
    const lists=seeds.map(()=>[]); for(let i=0;i<I.length;i+=3){ const x=(P[I[i]*3]+P[I[i+1]*3]+P[I[i+2]*3])/3,y=(P[I[i]*3+1]+P[I[i+1]*3+1]+P[I[i+2]*3+1])/3,z=(P[I[i]*3+2]+P[I[i+1]*3+2]+P[I[i+2]*3+2])/3; let b=0,bd=9; seeds.forEach((s,k)=>{ const d=(s[0]-x)**2+(s[1]-y)**2+(s[2]-z)**2; if(d<bd){bd=d;b=k;} }); lists[b].push(I[i],I[i+1],I[i+2]); }
    const head=new THREE.Matrix4().fromArray(v.rig.mats,4*16); lists.forEach((l,k)=>{ if(l.length<12) return; const q=new THREE.BufferGeometry(); for(const n in g.attributes) q.setAttribute(n,g.attributes[n]); q.setIndex(l); const c=new V3(); for(const i of l) c.add(new V3(P[i*3],P[i*3+1],P[i*3+2])); c.multiplyScalar(1/l.length); const mats=new Float32Array(16*18); const u={...v.u,uB3:{value:mats},uCrack:{value:1},uFlash:{value:new THREE.Vector4(1,1,1,0)}}; const mt=charMaterials(u,false); mt.main.side=THREE.DoubleSide; const m1=new THREE.Mesh(q,mt.main),m2=new THREE.Mesh(q,mt.out); m1.renderOrder=6;m2.renderOrder=5; m1.frustumCulled=m2.frustumCulled=false; v.group.add(m1,m2); const w=c.clone().applyMatrix4(head); const out=w.clone().sub(v.rig.p[4]); this.shards.push({m:[m1,m2],mt,q,mats,head,c:w,p:w.clone(),v:new V3(out.x*.10+.012+R()*.02,.035+R()*.05+out.y*.05,out.z*.13+(R()-.3)*.02),r:new THREE.Quaternion(),ax:new V3(R()-.5,R()-.5,R()-.5).normalize(),w:.10+R()*.22,g:v.group}); });
    v.setMask(false); const h=v.world(4,.1,.1,0); this.fx.burst(h.x,h.y,h.z,'paper',1.4); this.fx.shard(h.x,h.y,h.z,16,'paper',.8); this.fx.sparks(h.x,h.y,h.z,16,'paper',1.3); audio.play('shatter'); this.buzz(120); }
  stepShards(k=1){ if(!this.shards.length) return; const m=new THREE.Matrix4(),t=new THREE.Matrix4(),q=new THREE.Quaternion(),one=new V3(1,1,1); for(const s of this.shards){ s.v.y-=.0032*k; s.p.addScaledVector(s.v,k); const fl=-s.g.position.y+.05; if(s.p.y<fl){ s.p.y=fl; s.v.y*=-.32; s.v.x*=.6; s.v.z*=.6; s.w*=.45; } q.setFromAxisAngle(s.ax,s.w*k); s.r.premultiply(q); m.compose(s.p,s.r,one).multiply(t.makeTranslation(-s.c.x,-s.c.y,-s.c.z)).multiply(s.head); m.toArray(s.mats,64); } }
  killShards(){ for(const s of this.shards){ s.m.forEach(x=>x.parent&&x.parent.remove(x)); s.q.dispose(); s.mt.main.dispose(); s.mt.out.dispose(); s.mt.sh.dispose(); } this.shards=[]; this.views.forEach(v=>v.setMask(true)); }

  // mask portraits for menus and HUD
  portraits(ids,size=160){ const rt=new THREE.WebGLRenderTarget(size,size,{samples:4,stencilBuffer:true}), sc=new THREE.Scene(), cam=new THREE.PerspectiveCamera(20,1,.1,20), out={}, buf=new Uint8Array(size*size*4); const old=LIGHT.uShade.value.clone(), px=LIGHT.uPx.value, key=LIGHT.uKey.value.clone(), L=LIGHT.uL.value.clone(); LIGHT.uShade.value.setRGB(.56,.52,.80); LIGHT.uKey.value.setRGB(1,1,1); LIGHT.uL.value.set(.45,.75,.55).normalize(); LIGHT.uPx.value=1; const pr=this.r.getPixelRatio(); this.r.setClearColor(0,0);
    for(const id of ids){ const v=new FighterView(sc,id,0); const s={...STANCE[id],hd:[44,2,0]}; v.setPose(s); v.place(0,0,0,0); for(let i=0;i<30;i++) v.update(); v.u.uW.value=.013; const h=v.world(4,.03,id==='okina'?.21:id==='goura'||id==='shion'?.165:.14,0); cam.position.set(h.x+.75,h.y+.05,h.z+(id==='okina'?2.0:1.72)); cam.lookAt(h.x,h.y,h.z); this.r.setRenderTarget(rt); this.r.clear(true,true,true); this.r.render(sc,cam); this.r.readRenderTargetPixels(rt,0,0,size,size,buf); const c=document.createElement('canvas'); c.width=c.height=size; const g=c.getContext('2d'),im=g.createImageData(size,size); for(let y=0;y<size;y++) im.data.set(buf.subarray((size-1-y)*size*4,(size-y)*size*4),y*size*4); g.putImageData(im,0,0); out[id]=c.toDataURL('image/png'); v.dispose(); }
    this.r.setRenderTarget(null); rt.dispose(); LIGHT.uShade.value.copy(old); LIGHT.uKey.value.copy(key); LIGHT.uL.value.copy(L); LIGHT.uPx.value=px; return out; }
}
export { STAGES };
