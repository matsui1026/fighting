// Deterministic 60 Hz simulation of a lock-on arena fight. x/z is the floor, y is up.
// No rendering in here: the presentation reads the fighters and drains `events`.
import { CHARS } from '../data/chars.js';
import { movesOf, LV } from '../data/moves.js';

export const DT=1/60, ARENA=7.6, PIP=100, METER=300;
const G=21, PI=Math.PI, clamp=(v,a,b)=>v<a?a:v>b?b:v, hyp=Math.hypot;
export const wrapA=a=>{ a=(a+PI)%(2*PI); return a<0?a+PI:a-PI; };
// mx,mz: desired movement on the floor (world space, length 0..1)
export const EMPTY={mx:0,mz:0,L:0,H:0,S:0,T:0,U:0,J:0,G:0,dash:0};
const FREE=new Set(['idle','walk','run']);

export class Fighter{
  constructor(id,side,opt={}){ this.id=id; this.side=side; this.c=CHARS[id]; this.M=movesOf(id); this.alt=opt.alt||0; this.mod={atk:1,def:1,spd:1,meter:1,leech:0,guard:1,regen:0,parry:8,startMeter:0,thorn:0,crit:0,hp:1,...(opt.mod||{})}; this.maxHp=Math.round(this.c.hp*this.mod.hp); this.hp=opt.hp?Math.min(opt.hp,this.maxHp):this.maxHp; this.meter=this.mod.startMeter; this.wins=0; this.stats={dmg:0,maxCombo:0,parry:0,sup:0,dodge:0}; this.reset(); }
  reset(){ this.x=0; this.z=this.side?-2.1:2.1; this.y=0; this.vx=0; this.vz=0; this.vy=0; this.th=this.side?PI/2:-PI/2; this.set('idle'); this.buf={L:0,H:0,S:0,T:0,U:0,J:0}; this.bd=null; this.combo=0; this.cdmg=0; this.cs=0; this.guard=100; this.gT=99; this.gUp=99; this.gHeld=false; this.inv=0; this.stop=0; this.hidden=false; this.wk=0; this.airAct=0; this.airDash=0; this.bounced=0; this.wbounced=0; this.red=this.hp; this.burstT=0; this.tilt=0; this.fin=false; this.far=true; this.armor=0; this.lx=1; this.lz=0; this.dodged=0; }
  set(s,extra){ this.st=s; this.sf=0; if(s!=='atk'&&s!=='sup'){ this.mv=null; this.armor=0; } if(extra) Object.assign(this,extra); }
  get air(){ return this.y>0.001; }
  get free(){ return FREE.has(this.st); }
  get stunned(){ return this.st==='hit'||this.st==='launch'||this.st==='gb'||this.st==='locked'||this.st==='thrown'||this.st==='stag'; }
  get fx(){ return Math.cos(this.th); } get fz(){ return Math.sin(this.th); }
  dist(){ return hyp(this.o.x-this.x,this.o.z-this.z); }
  toO(){ return Math.atan2(this.o.z-this.z,this.o.x-this.x); }
  vel(fwd,lat=0,th=this.th){ this.vx=Math.cos(th)*fwd-Math.sin(th)*lat; this.vz=Math.sin(th)*fwd+Math.cos(th)*lat; }
  damp(k){ this.vx*=k; this.vz*=k; }
}

export class World{
  constructor(a,b,opt={}){ this.f=[a,b]; a.o=b; b.o=a; this.p=[]; this.events=[]; this.t=0; this.freeze=0; this.phase='fight'; this.time=(opt.time??60)*60; this.opt=opt; this.pid=0; }
  ev(t,o={}){ this.events.push({t,...o}); }

  step(ia,ib){
    this.t++; const [a,b]=this.f; this.read(a,ia); this.read(b,ib);
    if(this.freeze>0){ this.freeze--; if(this.freezer&&this.freeze===0){ this.ev('superGo',{f:this.freezer}); this.freezer=null; } return; }
    for(const f of this.f){ if(f.stop>0){ f.stop--; continue; } this.act(f); this.move(f); f.sf++; }
    for(const f of this.f) if((f.st==='locked'||f.st==='thrown')&&f.o.st!=='sup'){ this.ev('freed',{f}); f.set('launch'); f.vy=2.5; f.gk=0; } // nobody is ever held by no one
    this.push(a,b); this.projs(); this.collide(a,b); this.collide(b,a);
    for(const f of this.f){ if(f.inv>0) f.inv--; if(f.dodged>0) f.dodged--; if(f.free||f.st==='dash'||f.st==='step'){ f.guard=Math.min(100,f.guard+.28*f.mod.guard); } if(f.red>f.hp&&!f.stunned) f.red=Math.max(f.hp,f.red-6); if(f.mod.regen&&this.phase==='fight'&&f.hp>0) f.hp=Math.min(f.maxHp,f.hp+f.mod.regen/60); if(f.burstT>0) f.burstT--; }
    if(this.phase==='fight'){ if(this.opt.training){ for(const f of this.f){ if(f.hp<=0&&!f.stunned) f.hp=1; if(f.free&&f.o.free) f.hp=Math.min(f.maxHp,f.hp+12); if(this.opt.fullMeter&&f.st!=='sup') f.meter=METER; } }
      else { if(this.time>0&&!this.f.some(f=>f.st==='sup'||f.st==='locked')) this.time--; this.judge(); } }
  }
  judge(){ const [a,b]=this.f; let w=null; if(this.f.some(f=>(f.st==='sup'&&!f.fin)||f.st==='locked')) return;
    if(a.hp<=0&&b.hp<=0) w='draw'; else if(a.hp<=0) w=b; else if(b.hp<=0) w=a; else if(this.time<=0) w=a.hp/a.maxHp===b.hp/b.maxHp?'draw':a.hp/a.maxHp>b.hp/b.maxHp?a:b;
    if(w){ this.phase='over'; this.winner=w; this.byTime=this.time<=0&&a.hp>0&&b.hp>0; this.ev('ko',{w,time:this.byTime}); } }

  read(f,i){ i=i||EMPTY; f.in=i; const live=this.phase==='fight';
    if(f.stop<=0&&this.freeze<=0) for(const k in f.buf) if(f.buf[k]>0) f.buf[k]--;
    if(live) for(const k in f.buf) if(i[k]){ f.buf[k]=k==='J'?8:11; if(k!=='J') f.bd=this.rel(f); }
    f.gEdge=false; if(i.G&&live){ if(!f.gHeld){ f.gEdge=true; f.gT=f.gUp>=9?0:50; } else f.gT++; f.gHeld=true; f.gUp=0; } else { f.gHeld=false; f.gT=99; f.gUp++; }
    if(i.dash&&live){ f.dq=6; f.qx=i.mx; f.qz=i.mz; } else if(f.dq>0) f.dq--; }
  // stick relative to the opponent: toward, back, or to a side
  rel(f){ const {mx,mz}=f.in; if(hyp(mx,mz)<.3) return ''; const a=Math.abs(wrapA(Math.atan2(mz,mx)-f.toO())); return a<1.02?'fw':a>2.05?'bk':'sd'; }
  dirs(f){ const r=this.rel(f)||f.bd||''; return {fw:r==='fw',bk:r==='bk'}; }
  faceOpp(f){ if(f.dist()>.05) f.th=f.toO(); }

  start(f,key,ex){ let m=f.M[key]; if(ex&&m.EX) m=m.EX; if(f.o.st!=='locked') this.faceOpp(f);
    f.set('atk'); f.mv=m; f.con=0; f.done=new Set(); f.pd=new Set(); for(const k in f.buf) f.buf[k]=0; f.warnX=f.o.x; f.warnZ=f.o.z; if(m.inv&&m.inv[0]<=1) f.inv=Math.max(f.inv,m.inv[1]);
    // short magnetic step so strikes land in an open arena
    f.lunge=0; const h=m.hits[0]; if(h&&!f.air&&!m.sup&&m.lvl<=3){ const reach=h.box[2]*.86+f.o.c.w, own=(m.mv||[]).reduce((s,q)=>s+Math.max(0,Math.min(q[1],h.a)-q[0])*q[2]/60,0), d=f.dist()-reach-own; const max=m.lvl<=1?1.25:m.lvl===2?1.5:1.0; if(d>0&&d<max+.8) f.lunge=Math.min(d,max)/Math.max(3,h.a-1)*60; }
    if(m.grab) f.lunge=clamp((f.dist()-m.grab[2])/5*60,0,7);
    if(m.sup){ f.meter-=METER; this.freeze=62; this.freezer=f; f.stats.sup++; this.ev('super',{f,m}); f.o.stop=0; } else if(ex){ f.meter-=PIP; this.ev('ex',{f,m}); } else this.ev('swing',{f,m}); }

  pick(f){ const b=f.buf; if(!(b.U||b.T||b.S||b.H||b.L)) return false; const {fw,bk}=this.dirs(f);
    if(b.U&&f.meter>=METER){ this.start(f,'U5'); return true; }
    if(b.T||(f.gHeld&&b.L)){ this.start(f,'T'); return true; }
    if(b.S){ this.start(f,bk?'SD':fw?'SF':'S'); return true; }
    if(b.H){ this.start(f,bk?'U':fw?'F':'H'); return true; }
    if(b.L){ this.start(f,bk?'C1':'L1'); return true; }
    return false; }
  pickAir(f){ const b=f.buf; if(b.S&&!(f.airAct&2)){ f.airAct|=2; this.start(f,'SA'); return true; } if(b.H&&!(f.airAct&4)){ f.airAct|=4; this.start(f,'A2'); return true; } if(b.L&&!(f.airAct&1)){ f.airAct|=1; this.start(f,'A1'); return true; } return false; }
  jump(f,sx,sz,vy=7.6){ f.set('air'); f.y=.02; f.vy=vy; f.vx=sx; f.vz=sz; f.airAct=0; f.airDash=0; f.buf.J=0; this.ev('jump',{f}); }
  evade(f){ // flick, or guard while the stick is held
    let {mx,mz}=f.in; if(f.dq>0&&hyp(f.qx,f.qz)>.3){ mx=f.qx; mz=f.qz; } const l=hyp(mx,mz); f.dq=0; let ax=l>.3?mx/l:-f.fx, az=l>.3?mz/l:-f.fz; const a=wrapA(Math.atan2(az,ax)-f.toO()); if(Math.abs(a)<.62&&!f.gHeld){ this.faceOpp(f); f.set('dash'); f.dx=ax; f.dz=az; this.ev('dash',{f,fwd:1}); } else { this.faceOpp(f); f.set('step'); f.dx=ax; f.dz=az; f.da=a; f.inv=Math.max(f.inv,11); f.dodged=12; this.ev('dash',{f,step:1}); } }

  act(f){
    const i=f.in, sp=f.c.spd*f.mod.spd, ml=hyp(i.mx,i.mz), fight=this.phase==='fight';
    switch(f.st){
      case 'idle': case 'walk': case 'run': {
        if(!fight){ this.faceOpp(f); f.damp(.7); if(f.st!=='idle') f.set('idle'); break; }
        if(this.pick(f)) break;
        if(f.dq>0||(f.gEdge&&ml>.45)){ this.evade(f); break; }
        if(f.buf.J){ f.set('jsq'); f.jx=i.mx; f.jz=i.mz; break; }
        if(f.gHeld){ this.faceOpp(f); f.set('grd'); f.vx=f.vz=0; break; }
        const d=f.dist(); f.far=f.far?d>3.1:d>3.7;
        if(ml>.2){ const v=(f.far?5.1:3.35)*sp*Math.min(1,.45+ml*.6), k=.28; f.vx+=(i.mx/ml*v-f.vx)*k; f.vz+=(i.mz/ml*v-f.vz)*k; const s=hyp(f.vx,f.vz);
          if(f.far){ if(f.st!=='run') f.set('run'); const t=Math.atan2(f.vz,f.vx); f.th+=wrapA(t-f.th)*.34; f.lx=1; f.lz=0; } else { if(f.st!=='walk') f.set('walk'); f.th+=wrapA(f.toO()-f.th)*.4; const c=f.fx,q=f.fz; f.lx=(f.vx*c+f.vz*q)/(s||1); f.lz=(-f.vx*q+f.vz*c)/(s||1); } f.wk+=s*DT; }
        else { f.damp(.62); f.th+=wrapA(f.toO()-f.th)*.3; if(f.st!=='idle') f.set('idle'); }
        break; }
      case 'grd': f.th+=wrapA(f.toO()-f.th)*.35; f.vx=f.vz=0; if(f.buf.L||f.buf.T){ this.start(f,'T'); break; } if(f.buf.U&&f.meter>=METER){ this.start(f,'U5'); break; } if(f.dq>0){ this.evade(f); break; } if(!f.gHeld&&f.sf>5) f.set('idle'); break;
      case 'dash': { const d=f.dist(); if(d>1.1){ const t=f.toO(); f.dx+=(Math.cos(t)-f.dx)*.18; f.dz+=(Math.sin(t)-f.dz)*.18; } const v=9.4*sp*(f.sf<4?.7:1); f.vx=f.dx*v; f.vz=f.dz*v; f.th=Math.atan2(f.dz,f.dx); f.wk+=v*DT; if(d<f.c.w+f.o.c.w+.12) f.damp(.1); if(f.sf>4&&this.pick(f)){ f.vx*=.6; f.vz*=.6; break; } if(f.buf.J){ f.set('jsq'); f.jx=f.dx*1.5; f.jz=f.dz*1.5; break; } if(f.sf>4&&f.gHeld){ this.faceOpp(f); f.set('grd'); break; } if(f.sf>=16&&(f.sf>46||ml<.4||d<1.3||this.rel(f)!=='fw')) f.set('idle'); break; }
      case 'step': { const v=(f.sf<9?8.6:f.sf<14?4:1.2)*(.6+.4*sp); f.vx=f.dx*v; f.vz=f.dz*v; f.th+=wrapA(f.toO()-f.th)*.5; if(f.sf>11&&this.pick(f)) break; if(f.sf>13&&f.dq>0){ this.evade(f); break; } if(f.sf>12&&f.gHeld){ f.set('grd'); break; } if(f.sf>=19) f.set('idle'); break; }
      case 'jsq': f.damp(.5); if(f.sf>=3){ const j=3.9*sp; this.jump(f,(f.jx||0)*j,(f.jz||0)*j); } break;
      case 'air': f.th+=wrapA(f.toO()-f.th)*.2; if(fight){ if(this.pickAir(f)) break; if(!f.airDash&&f.sf>5&&(f.dq>0||(f.id==='hayate'&&f.buf.J))){ f.airDash=1; if(f.id==='hayate'&&f.buf.J){ f.vy=6.8; f.vx=i.mx*4.4; f.vz=i.mz*4.4; f.buf.J=0; f.sf=0; f.airAct=0; this.ev('jump',{f,dbl:1}); } else { const q=ml>.3?1/ml:0; f.dq=0; const v=f.id==='hayate'?9:7; f.vx=q?i.mx*q*v:f.fx*v; f.vz=q?i.mz*q*v:f.fz*v; f.vy=1.6; this.ev('dash',{f,air:1}); } break; } f.vx+=i.mx*.10; f.vz+=i.mz*.10; const s=hyp(f.vx,f.vz); if(s>9) f.damp(9/s); } break;
      case 'land': f.damp(.6); if(f.sf>=(f.landT||4)){ f.set('idle'); f.landT=0; } break;
      case 'atk': this.atk(f); break;
      case 'sup': this.sup(f); break;
      case 'hit': f.damp(.88); if(f.sf>=f.stunT){ this.endCombo(f); f.set('idle'); } this.tryBurst(f); break;
      case 'blk': f.damp(.86); if(f.sf>=f.stunT) f.set(f.gHeld?'grd':'idle'); break;
      case 'gb': f.damp(.88); if(f.sf>=84){ f.guard=100; f.set('idle'); } break;
      case 'stag': f.damp(.86); if(f.sf>=f.stunT) f.set('idle'); break;
      case 'parry': f.vx=f.vz=0; if(this.pick(f)) break; if(f.sf>=10) f.set('idle'); break;
      case 'launch': this.tryBurst(f); break;
      case 'down': f.damp(.8); this.endCombo(f); if(f.hp<=0&&!this.opt.training) break; if(f.sf>=(f.gHeld||ml>.4?12:26)){ f.set('up'); f.inv=32; f.ux=ml>.4?i.mx/ml:0; f.uz=ml>.4?i.mz/ml:0; } break;
      case 'up': { const v=f.sf>2&&f.sf<17?4.6:0; f.vx=(f.ux||0)*v; f.vz=(f.uz||0)*v; if(f.sf>=22){ this.faceOpp(f); f.set('idle'); f.inv=6; } break; }
      case 'win': case 'lose': case 'intro': f.vx=f.vz=0; break;
      case 'burst': f.vx=f.vz=0; if(f.sf>=24) f.set(f.air?'air':'idle'); break;
    }
  }
  endCombo(f){ if(f.combo>0){ this.ev('comboEnd',{f,n:f.combo,dmg:f.cdmg}); f.o.stats.maxCombo=Math.max(f.o.stats.maxCombo,f.combo); } f.combo=0; f.cdmg=0; f.bounced=0; f.wbounced=0; }
  tryBurst(f){ if(f.gEdge&&f.meter>=PIP&&f.combo>=2&&f.hp>0&&this.phase==='fight'&&f.o.st!=='sup'&&!f.burstT){ f.meter-=PIP; f.burstT=600; this.endCombo(f); f.set('burst'); f.vx=f.vy=f.vz=0; f.inv=34; const o=f.o; if(f.dist()<2.8&&!o.hidden){ const t=f.toO(); if(o.air){ o.set('launch'); o.vy=3; o.gk=0; } else { o.set('hit'); o.stunT=26; o.hi=true; } o.vx=Math.cos(t)*8; o.vz=Math.sin(t)*8; } this.p=this.p.filter(p=>p.o===f); this.ev('burst',{f}); } }

  atk(f){ const m=f.mv,t=f.sf,i=f.in,o=f.o, fight=this.phase==='fight'; const a0=m.hits.length?m.hits[0].a:(m.proj?m.proj[0].f:99);
    // turn toward the opponent only while winding up: side-steps beat late strikes
    if(t<a0-2&&!m.tele&&o.st!=='locked'){ const tr=(m.lvl<=1?.20:m.lvl===2?.075:.085); f.th+=clamp(wrapA(f.toO()-f.th),-tr,tr); }
    if(!f.air){ let v=0; if(m.mv) for(const [a,b,q] of m.mv) if(t>=a&&t<b) v=q; if(f.lunge&&t<a0) v+=f.lunge; const gap=f.dist()-(f.c.w+o.c.w); if(gap<.10&&v>0) v*=f.con?.35:.6; if(m.mv||f.lunge) f.vel(v); else f.damp(.7); }
    f.armor=m.armor&&t>=m.armor[0]&&t<=m.armor[1]?1:0;
    if(m.inv&&t>=m.inv[0]&&t<m.inv[1]) f.inv=Math.max(f.inv,1);
    if(m.hop&&t===m.hop[0]){ f.y=Math.max(f.y,.02); f.vel(m.hop[2]); f.vy=m.hop[1]; }
    if(m.dive&&t===m.dive[0]){ const d=clamp(f.dist()/Math.max(.12,f.y/-m.dive[2]),.0,Math.abs(m.dive[1])*1.25); f.vel(Math.max(m.dive[1]*.5,d)); f.vy=m.dive[2]; }
    if(m.stall&&t>=m.stall[0]&&t<m.stall[1]){ f.damp(.9); f.vy=Math.max(f.vy*.7,.2); }
    if(m.tele){ if(t===m.tele[0]) f.hidden=true; if(t===m.tele[1]){ const q=f.toO(); f.x=o.x+Math.cos(q)*1.05; f.z=o.z+Math.sin(q)*1.05; if(hyp(f.x,f.z)>ARENA-.2){ f.x=o.x-Math.cos(q)*1.05; f.z=o.z-Math.sin(q)*1.05; } f.hidden=false; this.faceOpp(f); } }
    if(m.warn){ if(t>=m.warn[0]&&t<=m.warn[1]-7){ f.warnX=o.x; f.warnZ=o.z; } if(t===m.warn[0]) this.ev('warn',{f,m}); }
    if(m.proj) m.proj.forEach((p,k)=>{ if(t>=p.f&&!f.pd.has(k)){ f.pd.add(k); this.spawn(f,p,m,k); } });
    if(m.fx) for(const e of m.fx) if(e[0]===t) this.ev('fx',{f,k:e[1],at:e[2],m});
    // enhance: tap the special button again during start-up
    if(m.EX&&!m.sup&&i.S&&t>1&&t<=16&&f.meter>=PIP&&!f.con&&fight){ f.mv=m.EX; f.meter-=PIP; f.done=new Set(); f.buf.S=0; if(m.EX.inv) f.inv=Math.max(f.inv,m.EX.inv[1]-t); this.ev('ex',{f,m:m.EX}); return; }
    if(m.grab){ const [a,b,r]=m.grab; if(t>=a&&t<=b&&!f.con&&f.dist()<r+o.c.w*.7&&Math.abs(wrapA(f.toO()-f.th))<1&&!o.air&&o.inv<=0&&!['hit','blk','launch','down','up','thrown','locked','gb','sup'].includes(o.st)){ f.con=1; f.set('sup'); f.mv=m.B; f.x0=f.x; f.z0=f.z; f.fin=false; f.done=new Set(); o.set('thrown'); o.th=f.th+PI; o.vx=o.vy=o.vz=0; o.hidden=false; this.ev('grab',{f}); return; } }
    if(fight&&f.con){ // cancels on contact
      const b=f.buf,lv=m.lvl,{fw,bk}=this.dirs(f);
      if(b.U&&f.meter>=METER&&lv<=3&&!f.air){ this.start(f,'U5'); return; }
      if(f.con===1&&m.launch&&o.st==='launch'&&t>f.conT+3&&(b.L||b.H||b.J)){ const l=b.L,h=b.H,q=f.toO(),v=hyp(o.vx,o.vz)+1.3+Math.max(0,f.dist()-.8)*1.6; this.jump(f,Math.cos(q)*v,Math.sin(q)*v,8.1); this.ev('chase',{f}); if(l)f.buf.L=9; if(h)f.buf.H=9; return; }
      if(f.air){ if(m.air&&lv<3){ if(b.S&&!(f.airAct&2)){ f.airAct|=2; this.start(f,'SA'); return; } if(m.chain&&(b.L||b.H)&&t>=f.conT+2&&!(f.airAct&4)){ f.airAct|=4; this.start(f,'A2'); return; } } }
      else { if(b.S&&lv<=2){ this.start(f,bk?'SD':fw?'SF':'S'); return; } if(b.H&&lv<=1){ this.start(f,bk?'U':fw?'F':'H'); return; } if(b.L&&lv===1&&m.chain&&t>=f.conT+1){ this.start(f,m.chain); return; } if(f.dq>0&&lv<=2&&t>f.conT+4){ this.evade(f); return; } }
    } else if(fight&&m.chain&&m.hits.length&&t>m.hits[m.hits.length-1].b+3&&f.buf.L&&!f.air){ this.start(f,m.chain); return; }
    if(t>=m.tot){ if(f.air) f.set('air'); else f.set('idle'); } }

  sup(f){ const m=f.mv,t=f.sf,o=f.o, C=Math.cos(f.th),S=Math.sin(f.th), at=(d,l=0)=>[f.x0+C*d-S*l,f.z0+S*d+C*l], cl=q=>{ const r=hyp(q[0],q[1]); return r>ARENA?[q[0]*ARENA/r,q[1]*ARENA/r]:q; };
    f.vx=f.vy=f.vz=0; if(!f.fin) o.vx=o.vy=o.vz=0;
    if(m.hold){ // throw scene
      const H=m.hold; let a=H[0],b=H[H.length-1]; for(let k=0;k<H.length-1;k++) if(t>=H[k][0]&&t<=H[k+1][0]){ a=H[k]; b=H[k+1]; } const u=t>=H[H.length-1][0]?1:(t-a[0])/(b[0]-a[0]||1);
      if(t<m.at){ [o.x,o.z]=cl(at(a[1]+(b[1]-a[1])*u)); o.y=a[2]+(b[2]-a[2])*u; o.tilt=a[3]+(b[3]-a[3])*u; }
      if(t<9&&o.in&&(o.in.L||o.in.T)&&this.phase==='fight'){ o.set('idle'); o.y=0; o.tilt=0; [o.x,o.z]=cl(at(1.0)); f.set('stag'); f.stunT=16; f.vel(-3); this.ev('tech',{f,o}); return; }
      if(t===m.at){ o.tilt=0; o.y=clamp(o.y,.05,.4); f.fin=true; this.damage(f,o,{dmg:m.dmg,lv:3,vx:m.vx,vy:m.vy},{th:f.th}); }
      if(m.fx) for(const e of m.fx) if(e[0]===t) this.ev('fx',{f,k:e[1],at:e[2],m});
      if(t>=m.tot) f.set('idle'); return; }
    if(t===0){ f.x0=f.x; f.z0=f.z; f.fin=false; const mx=Math.max(...m.opp.map(q=>q[1]),1)+(m.cross?m.cross[2]*.55:0); const e=at(mx),r=hyp(e[0],e[1]); if(r>ARENA-.1){ f.x0-=e[0]*(r-ARENA+.1)/r; f.z0-=e[1]*(r-ARENA+.1)/r; } }
    if(m.cross&&t>=m.cross[0]){ const u=clamp((t-m.cross[0])/(m.cross[1]-m.cross[0]),0,1); [f.x,f.z]=at(m.cross[2]*u); } else { f.x+=(f.x0-f.x)*.3; f.z+=(f.z0-f.z)*.3; }
    if(m.jump){ const [a,b,h]=m.jump; const u=(t-a)/(b-a); f.y=u>0&&u<1?h*(u<.75?Math.sin(u/.75*PI/2):Math.cos((u-.75)/.25*PI/2)):0; }
    f.hidden=!!(m.vanish&&t>=m.vanish[0]&&t<m.vanish[1]);
    if(!f.fin){ const O=m.opp; let a=O[0],b=O[O.length-1]; for(let k=0;k<O.length-1;k++) if(t>=O[k][0]&&t<=O[k+1][0]){ a=O[k]; b=O[k+1]; } const u=t>=b[0]?1:(t-a[0])/(b[0]-a[0]||1), L=k=>a[k]+(b[k]-a[k])*u; const q=at(L(1)),s=t<12?.25:.6; o.x+=(q[0]-o.x)*s; o.z+=(q[1]-o.z)*s; o.y+=(L(2)-o.y)*.4; o.tilt=L(3); o.th=f.th+PI; }
    if(m.fx) for(const e of m.fx) if(e[0]===t) this.ev('fx',{f,k:e[1],at:e[2],m});
    for(const c of m.cam) if(c[0]===t) this.ev('cam',{f,k:c[1]});
    if(m.ink){ if(t===m.ink[0]) this.ev('ink',{on:1}); if(t===m.ink[1]) this.ev('ink',{on:0}); }
    for(const [fr,d,op] of m.auto) if(fr===t){ const fin=op.fin; if(fin){ f.fin=true; o.tilt=0; } this.damage(f,o,{dmg:d,lv:fin?3:1,vx:op.vx||0,vy:op.vy||0},{sup:1,fin,op,th:f.th}); if(!fin) o.st='locked'; }
    if(t>=m.tot){ f.y=0; f.set('idle'); this.ev('supEnd',{f}); } }

  spawn(f,p,m,k){ const c=f.fx,s=f.fz; const o={id:++this.pid,o:f,x:f.x+c*p.x,z:f.z+s*p.x,y:f.y+p.y,th:f.th,vx:c*p.vx,vz:s*p.vx,vy:p.vy||0,sp:p.vx,r:p.r,life:Math.round(p.life*1.15),kind:p.kind,n:p.n||1,gap:p.gap||6,cd:0,hit:p.hit,big:p.big,small:p.small,ground:p.ground,age:0,m,home:p.kind==='foxfire'?.014:p.kind==='petal'?.022:p.kind==='crescent'?.009:0};
    if(m.air&&p.vy<0){ const q=f.dist(), t=Math.max(.15,o.y/-p.vy), v=clamp(q/t*(.55+.2*k),1.5,10); o.vx=c*v; o.vz=s*v; }
    if(p.target){ o.x=f.warnX; o.z=f.warnZ; o.y=.9; o.tall=1; } this.p.push(o); this.ev('proj',{p:o,f}); }
  projs(){ for(const p of this.p){ p.age++; if(p.stop>0){ p.stop--; continue; } const o=p.o.o;
      if(p.home&&p.age<60&&!o.hidden){ const t=Math.atan2(o.z-p.z,o.x-p.x), d=wrapA(t-p.th); if(Math.abs(d)<1.2){ p.th+=clamp(d,-p.home,p.home); const v=hyp(p.vx,p.vz); p.vx=Math.cos(p.th)*v; p.vz=Math.sin(p.th)*v; } }
      p.x+=p.vx*DT; p.y+=p.vy*DT; p.z+=p.vz*DT; p.life--; if(p.cd>0)p.cd--;
      if(p.y<.05&&!p.ground){ p.life=0; p.dead=1; this.ev('pend',{p}); }
      if(p.life>0&&p.cd<=0&&this.phase==='fight'&&p.hit){
        const hb=this.hurt(o); const d=hyp(o.x-p.x,o.z-p.z); if(o.dodged>0&&o.inv>0&&d<p.r+o.c.w+.2&&!p.dg){ p.dg=1; this.dodge(o); }
        if(hb){ const y0=p.tall||p.ground?0:p.y-p.r,y1=p.tall?3.2:p.y+p.r;
          if(o.st==='atk'&&o.mv.reflect&&o.sf>=o.mv.reflect[0]&&o.sf<=o.mv.reflect[1]&&!p.tall&&d<1.5){ this.turn(p,o,1.25); this.ev('reflect',{p,f:o}); continue; }
          if(d<p.r+hb.r&&y1>hb.y0&&y0<hb.y1){ const r=this.resolve(p.o,o,p.hit,{x:p.tall?o.x:p.x,y:clamp(p.tall?1:p.y,hb.y0,hb.y1),z:p.tall?o.z:p.z,proj:p,id:p.m}); if(r==='parry'){ this.turn(p,o,1.3); p.cd=4; } else { p.n--; p.cd=p.gap; p.stop=3; if(p.n<=0&&!p.tall) p.life=0; } } } } }
    for(let i=0;i<this.p.length;i++)for(let j=i+1;j<this.p.length;j++){ const a=this.p[i],b=this.p[j]; if(a.o===b.o||a.tall||b.tall||a.life<=0||b.life<=0) continue; if(hyp(a.x-b.x,a.z-b.z)<a.r+b.r+.1&&Math.abs(a.y-b.y)<a.r+b.r+.2){ a.n--;b.n--; if(a.n<=0)a.life=0; if(b.n<=0)b.life=0; this.ev('clash',{x:(a.x+b.x)/2,y:(a.y+b.y)/2,z:(a.z+b.z)/2}); } }
    this.p=this.p.filter(p=>{ const k=p.life>0&&hyp(p.x,p.z)<ARENA+3; if(!k&&!p.dead) this.ev('pend',{p}); return k; }); }
  turn(p,o,k){ const v=hyp(p.vx,p.vz)*k; p.o=o; p.th=Math.atan2(o.o.z-p.z,o.o.x-p.x); p.vx=Math.cos(p.th)*v; p.vz=Math.sin(p.th)*v; p.vy=Math.abs(p.vy)*.2; p.life=Math.max(p.life,90); p.n=Math.max(1,p.n); }
  dodge(o){ if(o.dgT===this.t) return; o.dgT=this.t; o.stats.dodge++; o.meter=Math.min(METER,o.meter+22*o.mod.meter); this.ev('dodge',{f:o}); }

  hurt(f){ if(f.inv>0||f.hidden||['sup','down','thrown','locked','up','burst','win','lose'].includes(f.st)) return null; const w=f.c.w, s=w>.36?1.12:1;
    if(f.st==='launch') return {r:.5,y0:f.y,y1:f.y+1.15}; if(f.st==='atk'&&f.mv.low) return {r:w+.02,y0:0,y1:1.15*s}; if(f.air) return {r:w+.06,y0:f.y+.25,y1:f.y+1.65*s}; return {r:w+.02,y0:0,y1:1.72*s}; }
  // attack boxes live in the attacker's frame: depth ahead x height, with a lateral half-width
  inBox(f,o,b,wd,r){ const dx=o.x-f.x,dz=o.z-f.z,c=f.fx,s=f.fz,d=dx*c+dz*s,l=Math.abs(-dx*s+dz*c); return d+r>b[0]&&d-r*.6<b[2]&&l<wd+r; }
  collide(f,o){ if(f.st!=='atk'||f.stop>0) return; const m=f.mv; for(let k=0;k<m.hits.length;k++){ const h=m.hits[k]; if(f.sf<h.a||f.sf>h.b+1||f.done.has(k)) continue; const wd=h.w??(m.wide??(m.lvl===2?.34:.42));
      if(o.dodged>0&&o.inv>0&&this.inBox(f,o,h.box,wd+.5,.4)&&!f.done.has('d')){ f.done.add('d'); this.dodge(o); }
      const hb=this.hurt(o); if(!hb||!this.inBox(f,o,h.box,wd,hb.r)) continue; const y0=f.y+h.box[1],y1=f.y+h.box[3];
      if(y1>hb.y0&&y0<hb.y1){ f.done.add(k); const cy=clamp((Math.max(y0,hb.y0)+Math.min(y1,hb.y1))/2,hb.y0+.1,hb.y1),t=f.toO(); this.resolve(f,o,h,{x:o.x-Math.cos(t)*hb.r*.7,y:cy,z:o.z-Math.sin(t)*hb.r*.7,id:m}); } } }

  resolve(f,o,h,at){ const L=LV[h.lv], pj=at.proj, m=at.id, th=pj&&!pj.tall?pj.th:(h.box&&h.box[0]<-.5)||pj?Math.atan2(o.z-f.z,o.x-f.x):f.th; at.th=th;
    const guardable=(o.st==='grd'||o.st==='blk'||(o.gHeld&&FREE.has(o.st)))&&!o.air;
    if((guardable||(o.gHeld&&o.gT<=o.mod.parry&&['dash','parry','land'].includes(o.st)))&&!h.unb){
      if(o.gT<=o.mod.parry&&o.st!=='blk'){ this.faceOpp(o); o.set('parry'); o.inv=12; o.meter=Math.min(METER,o.meter+45*o.mod.meter); o.stats.parry++; o.stop=8; if(!pj){ if(f.air){ f.set('launch'); f.vy=3.5; f.gk=0; } else { f.set('stag'); f.stunT=42; } f.vel(-3.2); f.stop=16; f.con=0; } this.ev('parry',{f:o,...at}); o.gT=60; return 'parry'; }
      o.set('blk'); o.stunT=L.bs; o.vel(L.push*.9,0,th); if(!pj||pj.age<2){ f.con=2; f.conT=f.sf; } const gd=(h.gd||L.gd)*(m.lvl===5?1.6:1)/o.mod.guard; o.guard-=gd; if(m.lvl>=3) o.hp=Math.max(1,o.hp-Math.round(h.dmg*.10)); f.meter=Math.min(METER,f.meter+L.m*.5*f.mod.meter); o.meter=Math.min(METER,o.meter+L.m*.6*o.mod.meter); const st=Math.round(L.stop*.75); if(!pj) f.stop=st; o.stop=st;
      if(o.guard<=0){ o.guard=0; o.set('gb'); o.vel(2,0,th); o.stop=16; if(!pj)f.stop=16; this.ev('gbreak',{f:o,...at}); } else this.ev('block',{f:o,lv:h.lv,...at}); return 'block'; }
    if(o.st==='atk'&&o.armor&&m.lvl<5){ const d=Math.round(h.dmg*.55*f.mod.atk/o.mod.def); o.hp=Math.max(1,o.hp-d); o.red=Math.max(o.red,o.hp); o.stop=6; if(!pj)f.stop=L.stop; if(!pj){ f.con=2; f.conT=f.sf; } this.ev('armor',{f:o,dmg:d,...at}); return 'armor'; }
    if(!pj||f.st==='atk'&&f.mv===m){ f.con=1; f.conT=f.sf; }
    this.damage(f,o,h,{...at,m});
    if(h.lock){ this.faceOpp(f); f.set('sup'); f.mv=m.B; o.set('locked'); o.tilt=0; o.hidden=false; o.stop=0; f.stop=0; this.ev('lock',{f}); }
    return 'hit'; }

  damage(f,o,h,at){ const L=LV[h.lv], pj=at.proj, th=at.th??f.th; const inCombo=o.combo>0, counter=o.st==='atk'&&!inCombo&&!at.sup; const n=++o.combo;
    if(n===1) o.cs=0; let sc=at.sup?Math.max(.55,1-.06*o.cs):n<3?1:Math.max(.28,1-.105*(n-2)); if(!at.sup) o.cs=n;
    let d=h.dmg*sc*(counter?1.25:1)*f.mod.atk*(f.c.atk||1)/o.mod.def; const crit=f.mod.crit&&Math.random()<f.mod.crit; if(crit) d*=1.6; d=Math.max(1,Math.round(d)); const before=o.hp; o.hp=Math.max(0,o.hp-d); o.cdmg+=d; f.stats.dmg+=d; if(f.mod.leech) f.hp=Math.min(f.maxHp,f.hp+d*f.mod.leech); if(o.mod.thorn&&f.hp>1) f.hp=Math.max(1,f.hp-d*o.mod.thorn);
    if(!at.sup) f.meter=Math.min(METER,f.meter+(L.m+d*.05)*f.mod.meter); o.meter=Math.min(METER,o.meter+d*.11*o.mod.meter);
    const ko=o.hp<=0&&before>0, st=L.stop+(counter?5:0)+(ko&&!at.sup?10:0); if(!at.sup){ if(!pj) f.stop=st; o.stop=st; }
    if(o.st!=='locked') o.th=pj?th+PI:Math.atan2(f.z-o.z,f.x-o.x);
    const airb=o.air||o.st==='launch', vy=h.vy, ground=!airb&&!vy&&!(h.gb&&counter)&&!ko&&!at.sup;
    if(at.sup&&!at.fin){ o.stop=0; }
    else if(ground){ const gs=o.st==='gb'?8:0; o.set('hit'); o.stunT=L.stun+(counter?7:0)+gs-clamp(n-8,0,6); o.hv=h.lv; o.hi=(at.y||1)>1.15; o.vel((h.vx??L.push)*(1+Math.min(.8,n*.05)),0,th); }
    else { o.set('launch'); o.tilt=0; o.gk=Math.min(14,n*.75); o.y=Math.max(o.y,.05); if(h.spike&&airb&&!ko){ o.vy=-9.5; o.vel(2,0,th); } else { o.vy=vy||(h.gb&&!airb?5.2:ko?5.6:4.0-Math.min(1.6,n*.10)); if(airb&&vy) o.vy=vy*(1-Math.min(.35,n*.02)); o.vel(h.vx??(ko?3.6:1.9),0,th); } o.gb=h.gb; o.wb=h.wb||(at.op&&at.op.fin); }
    this.ev('hit',{f,o,dmg:d,lv:h.lv,n,counter,crit,ko,th,sup:at.sup,fin:at.fin,op:at.op,x:at.x??o.x-Math.cos(th)*.15,y:at.y??o.y+1.1,z:at.z??o.z-Math.sin(th)*.15,m:at.m||f.mv,proj:pj}); }

  move(f){ const s=f.st; if(s==='sup'||s==='locked'||s==='thrown') return;
    f.x+=f.vx*DT; f.z+=f.vz*DT;
    if(f.y>0||f.vy>0){
      let g=G; const m=f.mv; if(s==='launch') g=17+f.gk; if(s==='burst') g=0; if(m){ if(m.dive&&f.sf>=m.dive[0]) g=0; else if(m.stall&&f.sf>=m.stall[0]&&f.sf<m.stall[1]) g=3; }
      f.vy-=g*DT; f.y+=f.vy*DT;
      if(f.y<=0){ f.y=0;
        if(s==='launch'){ if(f.gb&&!f.bounced){ f.bounced=1; f.y=.02; f.vy=5.4; f.damp(.6); f.gb=0; this.ev('bounce',{f}); } else { f.vy=0; f.set('down'); this.ev('fall',{f}); } }
        else { f.vy=0; if(s==='atk'&&m.air){ const hard=!!m.dive; f.set('land'); f.landT=m.land||5; this.ev('land',{f,hard}); if(m.landHit) this.shock(f,m.landHit,m); } else if(s==='atk'){ f.vx=f.vz=0; f.sf=Math.max(f.sf,m.tot-16); this.ev('land',{f}); } else if(s==='air'){ f.set('land'); f.landT=3; this.ev('land',{f}); } } } }
    const r=hyp(f.x,f.z); if(r>ARENA){ const nx=f.x/r,nz=f.z/r; f.x=nx*ARENA; f.z=nz*ARENA; const vn=f.vx*nx+f.vz*nz; if(vn>0){ if(s==='launch'&&f.wb&&!f.wbounced&&vn>2.4){ f.wbounced=1; f.vx=-nx*3; f.vz=-nz*3; f.vy=5.6; f.stop=8; f.wb=0; this.ev('wall',{f}); } else { f.vx-=nx*vn; f.vz-=nz*vn; } } } }
  shock(f,h,m){ const o=f.o,hb=this.hurt(o); if(!hb||hb.y0>=h.box[3]) return; if(f.dist()<Math.max(h.box[2],-h.box[0])+hb.r*.5) this.resolve(f,o,h,{x:o.x,y:.4,z:o.z,id:m}); }
  push(a,b){ const na=['sup','locked','thrown'].includes(a.st)||['sup','locked','thrown'].includes(b.st); if(na||a.st==='down'||b.st==='down'||a.hidden||b.hidden||Math.abs(a.y-b.y)>1.1) return; const w=a.c.w+b.c.w; let dx=b.x-a.x,dz=b.z-a.z,d=hyp(dx,dz); if(d>=w) return; if(d<1e-3){ dx=a.fx; dz=a.fz; d=1; } const e=(w-Math.min(d,w))/2/d; a.x-=dx*e; a.z-=dz*e; b.x+=dx*e; b.z+=dz*e; for(const p of [a,b]){ const r=hyp(p.x,p.z); if(r>ARENA){ p.x*=ARENA/r; p.z*=ARENA/r; } } }
}
