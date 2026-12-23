// Deterministic 60 Hz fight simulation. No rendering in here: everything the
// presentation needs is read from the fighters or pushed to `events`.
import { CHARS } from '../data/chars.js';
import { movesOf, LV } from '../data/moves.js';

export const DT=1/60, WALL=6.0, MAXSEP=4.7, PIP=100, METER=300;
const G=21, sign=Math.sign, clamp=(v,a,b)=>v<a?a:v>b?b:v;
export const EMPTY={x:0,y:0,L:0,H:0,S:0,T:0,U:0,G:0,dash:0};
const FREE=new Set(['idle','walk','crouch']);

export class Fighter{
  constructor(id,side,opt={}){ this.id=id; this.side=side; this.c=CHARS[id]; this.M=movesOf(id); this.alt=opt.alt||0; this.mod={atk:1,def:1,spd:1,meter:1,leech:0,guard:1,regen:0,parry:7,startMeter:0,thorn:0,crit:0,hp:1,...(opt.mod||{})}; this.maxHp=Math.round(this.c.hp*this.mod.hp); this.hp=opt.hp?Math.min(opt.hp,this.maxHp):this.maxHp; this.meter=this.mod.startMeter; this.wins=0; this.reset(); }
  reset(){ this.x=this.side?1.35:-1.35; this.y=0; this.vx=0; this.vy=0; this.face=this.side?-1:1; this.set('idle'); this.buf={L:0,H:0,S:0,T:0,U:0,J:0}; this.bx=0; this.by=0; this.combo=0; this.cdmg=0; this.guard=100; this.gT=99; this.gUp=99; this.gHeld=false; this.inv=0; this.stop=0; this.hidden=false; this.wk=0; this.airAct=0; this.airDash=0; this.bounced=0; this.wbounced=0; this.lastX=0; this.tap={d:0,t:99}; this.stats=this.stats||{dmg:0,maxCombo:0,parry:0,sup:0}; this.red=this.hp; this.burstT=0; }
  set(s,extra){ this.st=s; this.sf=0; if(s!=='atk'&&s!=='sup'){ this.mv=null; } this.armorHit=0; if(extra) Object.assign(this,extra); }
  get air(){ return this.y>0.001; }
  get free(){ return FREE.has(this.st); }
  get stunned(){ return this.st==='hit'||this.st==='launch'||this.st==='gb'||this.st==='locked'||this.st==='thrown'||this.st==='stag'; }
}

export class World{
  constructor(a,b,opt={}){ this.f=[a,b]; a.o=b; b.o=a; this.p=[]; this.events=[]; this.t=0; this.freeze=0; this.slow=0; this.phase='fight'; this.time=(opt.time??60)*60; this.opt=opt; this.pid=0; }
  ev(t,o={}){ this.events.push({t,...o}); }

  step(ia,ib){
    this.t++; const [a,b]=this.f; this.read(a,ia); this.read(b,ib);
    if(this.freeze>0){ this.freeze--; if(this.freezer&&this.freeze===0){ this.ev('superGo',{f:this.freezer}); this.freezer=null; } return; }
    for(const f of this.f){ if(f.stop>0){ f.stop--; continue; } this.act(f); this.move(f); f.sf++; }
    this.push(a,b); this.projs(); this.collide(a,b); this.collide(b,a);
    for(const f of this.f){ if(f.inv>0) f.inv--; if(f.free||f.st==='dash'){ f.guard=Math.min(100,f.guard+.28*f.mod.guard); } if(f.red>f.hp&&!f.stunned) f.red=Math.max(f.hp,f.red-6); if(f.mod.regen&&this.phase==='fight'&&f.hp>0) f.hp=Math.min(f.maxHp,f.hp+f.mod.regen/60); if(f.burstT>0) f.burstT--; }
    if(this.phase==='fight'){ if(this.opt.training){ for(const f of this.f) if(!f.stunned&&f.free&&f.o.free){ f.hp=Math.min(f.maxHp,f.hp+12); if(this.opt.fullMeter) f.meter=METER; } }
      else { if(this.time>0&&!this.f.some(f=>f.st==='sup'||f.st==='locked')) this.time--; this.judge(); } }
  }
  judge(){ const [a,b]=this.f; let w=null; if(this.f.some(f=>f.st==='sup'||f.st==='locked')) return;
    if(a.hp<=0&&b.hp<=0) w='draw'; else if(a.hp<=0) w=b; else if(b.hp<=0) w=a; else if(this.time<=0) w=a.hp/a.maxHp===b.hp/b.maxHp?'draw':a.hp/a.maxHp>b.hp/b.maxHp?a:b;
    if(w){ this.phase='over'; this.winner=w; this.byTime=this.time<=0&&a.hp>0&&b.hp>0; this.ev('ko',{w,time:this.byTime}); } }

  read(f,i){ i=i||EMPTY; f.in=i;
    const live=this.phase==='fight'; for(const k in f.buf) if(f.buf[k]>0&&f.stop<=0&&this.freeze<=0) f.buf[k]--;
    if(live) for(const k of ['L','H','S','T','U']) if(i[k]){ f.buf[k]=10; f.bx=i.x; f.by=i.y; }
    f.gEdge=false; if(i.G&&live){ if(!f.gHeld){ f.gEdge=true; f.gT=f.gUp>=10?0:50; } else f.gT++; f.gHeld=true; f.gUp=0; } else { f.gHeld=false; f.gT=99; f.gUp++; }
    // double-tap dash
    f.tap.t++; f.dash=0; if(i.dash) f.dash=i.dash; if(i.x!==f.lastX){ if(i.x!==0){ if(f.tap.d===i.x&&f.tap.t<14){ f.dash=i.x; f.tap.d=0; } else { f.tap.d=i.x; f.tap.t=0; } } f.lastX=i.x; }
    if(i.y>0&&!(f.lastY>0)) f.buf.J=7; f.lastY=i.y; if(!live) f.dash=0;
  }

  start(f,key,ex){ let m=f.M[key]; if(ex&&m.EX) m=m.EX; if(!f.air||f.st!=='atk') this.faceOpp(f); if(f.air) this.faceOpp(f);
    f.set('atk'); f.mv=m; f.con=0; f.done=new Set(); f.pd=new Set(); f.buf.L=f.buf.H=f.buf.S=f.buf.T=f.buf.U=0; f.warnX=f.o.x; if(m.inv&&m.inv[0]<=1) f.inv=Math.max(f.inv,m.inv[1]);
    if(m.sup){ f.meter-=METER; this.freeze=62; this.freezer=f; f.stats.sup++; this.ev('super',{f,m}); f.o.stop=0; } else if(ex){ f.meter-=PIP; this.ev('ex',{f,m}); } else this.ev('swing',{f,m});
  }
  faceOpp(f){ const d=f.o.x-f.x; if(Math.abs(d)>.05) f.face=d>0?1:-1; }

  // direction held now, or at the moment the buffered button went down
  dirs(f){ const i=f.in; const dn=i.y<0||(f.by<0&&i.y<=0); return {dn, fw:!dn&&(i.x*f.face>0||(i.x===0&&f.bx*f.face>0))}; }
  pick(f){ // attacks available from neutral
    const b=f.buf,{fw,dn}=this.dirs(f);
    if(b.U&&f.meter>=METER){ this.start(f,'U5'); return true; }
    if(b.T||(f.gHeld&&b.L)){ this.start(f,'T'); return true; }
    if(b.S){ this.start(f,dn?'SD':fw?'SF':'S'); return true; }
    if(b.H){ this.start(f,dn?'U':fw?'F':'H'); return true; }
    if(b.L){ this.start(f,dn?'C1':'L1'); return true; }
    return false; }
  pickAir(f){ const b=f.buf; if(b.S&&!(f.airAct&2)){ f.airAct|=2; this.start(f,'SA'); return true; } if(b.H&&!(f.airAct&4)){ f.airAct|=4; this.start(f,'A2'); return true; } if(b.L&&!(f.airAct&1)){ f.airAct|=1; this.start(f,'A1'); return true; } return false; }
  jump(f,dx,vy=7.4){ f.set('air'); f.y=.02; f.vy=vy; f.vx=dx; f.airAct=0; f.airDash=0; f.buf.J=0; this.ev('jump',{f}); }

  act(f){
    const i=f.in, sp=f.c.spd*f.mod.spd; const fight=this.phase==='fight';
    switch(f.st){
      case 'idle': case 'walk': case 'crouch': {
        this.faceOpp(f); if(!fight){ f.vx=0; if(f.st!=='idle') f.set('idle'); break; }
        if(this.pick(f)) break;
        if(f.dash){ const fwd=f.dash*f.face>0; f.set(fwd?'dash':'bdash'); f.dd=f.dash; if(!fwd) f.inv=8; this.ev('dash',{f,fwd}); break; }
        if(f.buf.J&&i.y>0||f.buf.J&&f.sf>2&&f.buf.J>4){ f.set('jsq'); f.jd=i.x; break; }
        if(f.gHeld){ f.set('grd'); f.vx=0; break; }
        if(i.y<0){ if(f.st!=='crouch') f.set('crouch'); f.vx=0; break; }
        if(i.x){ if(f.st!=='walk') f.set('walk'); f.vx=i.x*(i.x*f.face>0?2.35:1.85)*sp; f.wk+=f.vx*f.face*DT; } else { if(f.st!=='idle') f.set('idle'); f.vx=0; }
        break; }
      case 'grd': this.faceOpp(f); f.vx=0; if(f.buf.L||f.buf.T){ this.start(f,'T'); break; } if(f.buf.U&&f.meter>=METER){ this.start(f,'U5'); break; } if(!f.gHeld&&f.sf>5){ f.set('idle'); } break;
      case 'dash': f.vx=f.dd*7.2*sp*(f.sf<9?1:.55); if(f.sf>5&&this.pick(f)) { f.vx*=.6; break; } if(f.sf>5&&f.buf.J&&i.y>0){ f.set('jsq'); f.jd=f.dd*1.3; break; } if(f.sf>5&&f.gHeld){ f.set('grd'); break; } if(f.sf>=15){ if(i.x===f.dd&&f.sf<40){ f.sf=8; f.wk+=.16; } else f.set('idle'); } break;
      case 'bdash': f.vx=f.dd*6.2*sp*(f.sf<8?1:.35); if(f.sf>=18) f.set('idle'); break;
      case 'jsq': f.vx=0; if(f.sf>=3) this.jump(f,(f.jd||i.x)*3.1*sp*(Math.abs(f.jd)>1?1.35:1)); break;
      case 'air': if(fight){ if(this.pickAir(f)) break; if(f.id==='hayate'&&!f.airDash&&f.sf>5&&(f.dash||(f.buf.J&&i.y>0&&f.sf>9))){ f.airDash=1; if(f.dash){ f.vx=f.dash*8; f.vy=1.4; this.ev('dash',{f,fwd:1,air:1}); } else { f.vy=6.6; f.vx=i.x*3.4; f.buf.J=0; f.sf=0; this.ev('jump',{f,dbl:1}); } break; } f.vx+=i.x*.05; f.vx=clamp(f.vx,-8,8); } break;
      case 'land': f.vx*=.6; if(f.sf>=(f.landT||4)) { f.set('idle'); f.landT=0; } break;
      case 'atk': this.atk(f); break;
      case 'sup': this.sup(f); break;
      case 'hit': f.vx*=.88; if(f.sf>=f.stunT){ this.endCombo(f); f.set('idle'); } this.tryBurst(f); break;
      case 'blk': f.vx*=.86; if(f.sf>=f.stunT) f.set(f.gHeld?'grd':'idle'); break;
      case 'gb': f.vx*=.88; if(f.sf>=84){ f.guard=100; f.set('idle'); } break;
      case 'stag': f.vx*=.86; if(f.sf>=f.stunT) f.set('idle'); break;
      case 'parry': f.vx=0; if(this.pick(f)) break; if(f.sf>=10) f.set('idle'); break;
      case 'launch': this.tryBurst(f); break;
      case 'down': f.vx*=.8; this.endCombo(f); if(f.hp<=0) break; if(f.sf>=(f.gHeld||i.x?14:26)){ f.set('up'); f.inv=30; } break;
      case 'up': f.vx=f.sf<18?i.x*3.4*(f.sf>3?1:0):0; if(f.sf>=22){ f.set('idle'); f.inv=5; } break;
      case 'thrown': case 'locked': break;
      case 'win': case 'lose': case 'intro': f.vx=0; break;
      case 'burst': f.vx=0; if(f.sf>=24) f.set(f.air?'air':'idle'); break;
    }
  }
  endCombo(f){ if(f.combo>0){ this.ev('comboEnd',{f,n:f.combo,dmg:f.cdmg}); f.o.stats.maxCombo=Math.max(f.o.stats.maxCombo,f.combo); } f.combo=0; f.cdmg=0; f.bounced=0; f.wbounced=0; }
  tryBurst(f){ if(f.gEdge&&f.meter>=PIP&&f.combo>=2&&f.hp>0&&this.phase==='fight'&&f.o.st!=='sup'&&!f.burstT){ f.meter-=PIP; f.burstT=600; this.endCombo(f); f.set('burst'); f.vy=0; f.vx=0; f.inv=34; const o=f.o; if(o.st!=='sup'&&Math.abs(o.x-f.x)<2.6){ o.set('hit'); o.stunT=26; o.vx=(o.x>f.x?1:-1)*8; if(o.air){ o.set('launch'); o.vy=3; o.gk=0; } } this.p=this.p.filter(p=>p.o===f); this.ev('burst',{f}); } }

  atk(f){ const m=f.mv,t=f.sf,i=f.in; const fight=this.phase==='fight';
    if(m.mv&&!f.air){ f.vx=0; for(const [a,b,v] of m.mv) if(t>=a&&t<b){ f.vx=v*f.face; const gap=Math.abs(f.o.x-f.x)-(f.c.w+f.o.c.w); if(gap<.10&&(f.o.x-f.x)*f.face>0&&f.con) f.vx*=.35; } } else if(!f.air) f.vx*=.7;
    if(m.armor&&t>=m.armor[0]&&t<=m.armor[1]) f.armor=1; else f.armor=0;
    if(m.inv&&t>=m.inv[0]&&t<m.inv[1]) f.inv=Math.max(f.inv,1);
    if(m.hop&&t===m.hop[0]){ f.y=Math.max(f.y,.02); f.vy=m.hop[1]; f.vx=m.hop[2]*f.face; f.hopd=1; }
    if(m.dive&&t===m.dive[0]){ f.vx=m.dive[1]*f.face; f.vy=m.dive[2]; } 
    if(m.stall&&t>=m.stall[0]&&t<m.stall[1]){ f.vx*=.9; f.vy=Math.max(f.vy*.7,.2); }
    if(m.tele){ if(t===m.tele[0]) f.hidden=true; if(t===m.tele[1]){ const o=f.o; let nx=o.x+(o.x-f.x>0?1:-1)*1.05; if(Math.abs(nx)>WALL-.2) nx=o.x-(o.x-f.x>0?1:-1)*1.05; f.x=nx; f.hidden=false; this.faceOpp(f); } }
    if(m.warn&&t>=m.warn[0]&&t<=m.warn[1]-7) f.warnX=f.o.x;
    if(m.warn&&t===m.warn[0]) this.ev('warn',{f,m});
    if(m.proj) m.proj.forEach((p,k)=>{ if(t>=p.f&&!f.pd.has(k)){ f.pd.add(k); this.spawn(f,p,m); } });
    if(m.fx) for(const e of m.fx) if(e[0]===t) this.ev('fx',{f,k:e[1],at:e[2],m});
    // enhance: tap the special button again during start-up
    if(m.EX&&!m.sup&&f.in.S&&t>1&&t<=16&&f.meter>=PIP&&!f.con&&fight){ f.mv=m.EX; f.meter-=PIP; f.done=new Set(); f.buf.S=0; if(m.EX.inv) f.inv=Math.max(f.inv,m.EX.inv[1]-t); this.ev('ex',{f,m:m.EX}); return; }
    if(m.grab){ const [a,b,r]=m.grab,o=f.o; if(t>=a&&t<=b&&!f.con&&Math.abs(o.x-f.x)<r+o.c.w*.6&&(o.x-f.x)*f.face>-.1&&!o.air&&o.inv<=0&&!['hit','blk','launch','down','up','thrown','locked','gb'].includes(o.st)){ f.con=1; const B=m.B; f.set('sup'); f.mv=B; f.x0=f.x; f.thr=1; f.done=new Set(); o.set('thrown'); o.face=-f.face; o.vx=o.vy=0; o.hidden=false; this.ev('grab',{f}); return; } }
    if(fight&&f.con){ // cancels on contact
      const b=f.buf,lv=m.lvl,{fw,dn}=this.dirs(f);
      if(b.U&&f.meter>=METER&&lv<=3&&!f.air){ this.start(f,'U5'); return; }
      if(f.con===1&&m.launch&&f.o.st==='launch'&&t>f.conT+3&&(b.L||b.H||i.y>0)){ const l=b.L,h=b.H; this.jump(f,Math.max(2.2,Math.abs(f.o.vx)+1.2)*f.face,8.0); if(l)f.buf.L=9; if(h)f.buf.H=9; return; }
      if(f.air){ if(m.air&&lv<3){ if(b.S&&!(f.airAct&2)){ f.airAct|=2; this.start(f,'SA'); return; } if(m.chain&&(b.L||b.H)&&t>=f.conT+2&&!(f.airAct&4)){ f.airAct|=4; this.start(f,'A2'); return; } } }
      else { if(b.S&&lv<=2){ this.start(f,dn?'SD':fw?'SF':'S'); return; } if(b.H&&lv<=1){ this.start(f,dn?'U':fw?'F':'H'); return; } if(b.L&&lv===1&&m.chain&&t>=f.conT+1){ this.start(f,m.chain); return; } }
    } else if(fight&&m.chain&&m.hits.length&&t>m.hits[m.hits.length-1].b+3&&f.buf.L&&!f.air){ this.start(f,m.chain); return; }
    if(t>=m.tot){ f.armor=0; if(f.air) f.set('air'); else f.set('idle'); f.hopd=0; }
  }

  sup(f){ const m=f.mv,t=f.sf,o=f.o;
    f.vx=f.vy=0; o.vx=o.vy=0;
    if(m.hold){ // throw scene
      let a=m.hold[0],b=m.hold[m.hold.length-1]; for(let k=0;k<m.hold.length-1;k++) if(t>=m.hold[k][0]&&t<=m.hold[k+1][0]){ a=m.hold[k]; b=m.hold[k+1]; } const u=t>=m.hold[m.hold.length-1][0]?1:(t-a[0])/(b[0]-a[0]||1);
      if(t<m.at){ o.x=clamp(f.x0+f.face*(a[1]+(b[1]-a[1])*u),-WALL,WALL); o.y=a[2]+(b[2]-a[2])*u; o.tilt=a[3]+(b[3]-a[3])*u; }
      if(t<9&&o.in&&(o.in.L||o.in.T)&&this.phase==='fight'){ o.set('idle'); o.y=0; o.tilt=0; o.vx=0; f.set('stag'); f.stunT=16; f.vx=-3*f.face; o.x=f.x+f.face*1.0; this.ev('tech',{f,o}); return; }
      if(t===m.at){ o.tilt=0; o.y=Math.max(.05,Math.min(.4,o.y)); this.damage(f,o,{dmg:m.dmg,lv:3,vx:m.vx,vy:m.vy},{noscale:0}); o.vx=m.vx*f.face; }
      if(m.fx) for(const e of m.fx) if(e[0]===t) this.ev('fx',{f,k:e[1],at:e[2],m});
      if(t>=m.tot) f.set('idle'); return; }
    if(t===0){ const mx=Math.max(...m.opp.map(q=>q[1]),1)+(m.cross?m.cross[2]*.55:0); f.x0=clamp(f.x,-WALL+(f.face<0?mx:0),WALL-(f.face>0?mx:0)); f.ox=o.x; f.fin=false; }
    f.x+=(f.x0-f.x)*.3; if(m.cross&&t>=m.cross[0]){ const u=clamp((t-m.cross[0])/(m.cross[1]-m.cross[0]),0,1); f.x=f.x0+f.face*m.cross[2]*u; }
    if(m.jump){ const [a,b,h]=m.jump; const u=(t-a)/(b-a); f.y=u>0&&u<1?h*(u<.75?Math.sin(u/.75*Math.PI/2):Math.cos((u-.75)/.25*Math.PI/2)):0; }
    f.hidden=!!(m.vanish&&t>=m.vanish[0]&&t<m.vanish[1]);
    if(!f.fin){ let a=m.opp[0],b=m.opp[m.opp.length-1]; for(let k=0;k<m.opp.length-1;k++) if(t>=m.opp[k][0]&&t<=m.opp[k+1][0]){ a=m.opp[k]; b=m.opp[k+1]; } const u=t>=b[0]?1:(t-a[0])/(b[0]-a[0]||1), L=(k)=>a[k]+(b[k]-a[k])*u; const tx=f.x0+f.face*L(1); o.x+=(tx-o.x)*(t<12?.25:.6); o.y+=(L(2)-o.y)*.4; o.tilt=L(3); o.face=-f.face; }
    if(m.fx) for(const e of m.fx) if(e[0]===t) this.ev('fx',{f,k:e[1],at:e[2],m});
    for(const c of m.cam) if(c[0]===t) this.ev('cam',{f,k:c[1]});
    if(m.ink){ if(t===m.ink[0]) this.ev('ink',{on:1}); if(t===m.ink[1]) this.ev('ink',{on:0}); }
    for(const [fr,d,op] of m.auto) if(fr===t){ const fin=op.fin; if(fin){ f.fin=true; o.tilt=0; } this.damage(f,o,{dmg:d,lv:fin?3:1,vx:op.vx||0,vy:op.vy||0},{sup:1,fin,op}); if(!fin) o.st='locked'; }
    if(t>=m.tot){ f.y=0; f.set('idle'); this.ev('supEnd',{f}); }
  }

  spawn(f,p,m){ const o={id:++this.pid,o:f,x:f.x+p.x*f.face,y:f.y+p.y,vx:p.vx*f.face,vy:p.vy||0,r:p.r,life:p.life,kind:p.kind,n:p.n||1,gap:p.gap||6,cd:0,hit:p.hit,big:p.big,small:p.small,ground:p.ground,face:f.face,age:0,m}; if(p.target){ o.x=clamp(f.warnX,-WALL,WALL); o.y=.9; o.tall=1; } this.p.push(o); this.ev('proj',{p:o,f}); }
  projs(){ for(const p of this.p){ p.age++; if(p.stop>0){ p.stop--; continue; } p.x+=p.vx*DT; p.y+=p.vy*DT; p.life--; if(p.cd>0)p.cd--; const o=p.o.o;
      if(p.y<.05&&!p.ground){ p.life=0; p.dead=1; this.ev('pend',{p}); }
      if(p.life>0&&p.cd<=0&&this.phase==='fight'&&p.hit){
        const hb=this.hurt(o); if(hb){ const h=p.tall?3.2:p.r, x0=p.x-p.r,x1=p.x+p.r,y0=p.tall?0:p.ground?0:p.y-h,y1=p.y+h;
          if(o.st==='atk'&&o.mv.reflect&&o.sf>=o.mv.reflect[0]&&o.sf<=o.mv.reflect[1]&&!p.tall&&Math.abs(p.x-o.x)<1.5){ p.o=o; p.vx*=-1.25; p.vy=-p.vy; p.face*=-1; p.life=Math.max(p.life,70); this.ev('reflect',{p,f:o}); continue; }
          if(x1>hb[0]&&x0<hb[2]&&y1>hb[1]&&y0<hb[3]){ const r=this.resolve(p.o,o,p.hit,{x:clamp(p.x,hb[0],hb[2]),y:clamp(p.tall?1:p.y,hb[1],hb[3]),proj:p,id:p.m}); if(r==='parry'){ p.o=o; p.vx*=-1.3; p.face*=-1; p.life=90; p.cd=4; } else { p.n--; p.cd=p.gap; p.stop=3; if(p.n<=0&&!p.tall){ p.life=0; } } } } }
    }
    for(let i=0;i<this.p.length;i++)for(let j=i+1;j<this.p.length;j++){ const a=this.p[i],b=this.p[j]; if(a.o===b.o||a.tall||b.tall||a.life<=0||b.life<=0) continue; if(Math.abs(a.x-b.x)<a.r+b.r&&Math.abs(a.y-b.y)<a.r+b.r+.15){ a.n--;b.n--; if(a.n<=0)a.life=0; if(b.n<=0)b.life=0; this.ev('clash',{x:(a.x+b.x)/2,y:(a.y+b.y)/2}); } }
    this.p=this.p.filter(p=>{ const k=p.life>0&&Math.abs(p.x)<9; if(!k&&!p.dead) this.ev('pend',{p}); return k; });
  }
  hurt(f){ if(f.inv>0||f.hidden||['down','thrown','locked','up','burst','win','lose'].includes(f.st)) return null; const w=f.c.w, s=f.c.w>.36?1.12:1;
    if(f.st==='launch') return [f.x-.5,f.y,f.x+.5,f.y+1.15]; if(f.st==='crouch'||(f.st==='atk'&&f.mv.low)) return [f.x-w-.02,0,f.x+w+.02,1.15*s]; if(f.air) return [f.x-w-.05,f.y+.25,f.x+w+.05,f.y+1.65*s];
    const e=f.st==='atk'&&f.sf>3?.14:0; return [f.x-w-(f.face<0?e:0),0,f.x+w+(f.face>0?e:0),1.72*s]; }

  collide(f,o){ if(f.st!=='atk'||f.stop>0) return; const m=f.mv; for(let k=0;k<m.hits.length;k++){ const h=m.hits[k]; if(f.sf<h.a||f.sf>h.b+1||f.done.has(k)) continue; const hb=this.hurt(o); if(!hb) continue; const s=f.c.w>.36?1:1; const x0=f.x+(f.face>0?h.box[0]:-h.box[2]*s),x1=f.x+(f.face>0?h.box[2]*s:-h.box[0]),y0=f.y+h.box[1],y1=f.y+h.box[3];
      if(x1>hb[0]&&x0<hb[2]&&y1>hb[1]&&y0<hb[3]){ f.done.add(k); const cx=clamp((Math.max(x0,hb[0])+Math.min(x1,hb[2]))/2,hb[0],hb[2]), cy=clamp((Math.max(y0,hb[1])+Math.min(y1,hb[3]))/2,hb[1]+.1,hb[3]); this.resolve(f,o,h,{x:cx,y:cy,id:m}); } } }

  resolve(f,o,h,at){ const L=LV[h.lv], pj=at.proj, dir=pj?sign(pj.vx)||(o.x>f.x?1:-1):f.face; const m=at.id;
    const guardable=(o.st==='grd'||(o.st==='blk')||(o.gHeld&&FREE.has(o.st)))&&!o.air;
    if((guardable||(o.gHeld&&o.gT<=o.mod.parry&&['dash','parry','land'].includes(o.st)))&&!h.unb){
      if(o.gT<=o.mod.parry&&o.st!=='blk'){ this.faceOpp(o); o.set('parry'); o.inv=12; o.meter=Math.min(METER,o.meter+45*o.mod.meter); o.stats.parry++; o.stop=8; if(!pj){ f.set('stag'); f.stunT=40; f.vx=-3.2*f.face; f.stop=16; if(f.air){ f.set('launch'); f.vx=-2.5*f.face; f.vy=3.5; f.gk=0; } } this.ev('parry',{f:o,...at}); o.gT=60; if(!pj) f.con=0; return 'parry'; }
      o.set('blk'); o.stunT=L.bs; o.vx=dir*L.push*.9; f.con=2; f.conT=f.sf; const gd=(h.gd||L.gd)*(m.lvl===5?1.6:1)/o.mod.guard; o.guard-=gd; if(m.lvl>=3){ o.hp=Math.max(1,o.hp-Math.round(h.dmg*.10)); } f.meter=Math.min(METER,f.meter+L.m*.5*f.mod.meter); o.meter=Math.min(METER,o.meter+L.m*.6*o.mod.meter); const st=Math.round(L.stop*.75); if(!pj) f.stop=st; o.stop=st; this.edge(f,o,dir,L.push*.6);
      if(o.guard<=0){ o.guard=0; o.set('gb'); o.vx=dir*2; o.stop=16; if(!pj)f.stop=16; this.ev('gbreak',{f:o,...at}); } else this.ev('block',{f:o,lv:h.lv,dir,...at}); return 'block'; }
    if(o.st==='atk'&&o.armor&&m.lvl<5){ const d=Math.round(h.dmg*.55*f.mod.atk/o.mod.def); o.hp=Math.max(1,o.hp-d); o.red=Math.max(o.red,o.hp); o.stop=6; if(!pj)f.stop=L.stop; f.con=2; f.conT=f.sf; this.ev('armor',{f:o,dmg:d,...at}); return 'armor'; }
    f.con=1; f.conT=f.sf; if(h.lock){ this.faceOpp(f); }
    this.damage(f,o,h,{...at,dir,m}); 
    if(h.lock&&o.hp>=0){ const B=m.B; f.set('sup'); f.mv=B; o.st='locked'; o.sf=0; o.tilt=0; o.hidden=false; this.ev('lock',{f}); if(o.air===false) o.y=0; }
    return 'hit'; }
  edge(f,o,dir,p){ // push the attacker when the defender is cornered
    if(!f.air&&Math.abs(o.x)>WALL-.5&&sign(o.x)===dir) f.vx=-dir*p; }

  damage(f,o,h,at){ const L=LV[h.lv], pj=at.proj, dir=at.dir??f.face; const inCombo=o.combo>0; const counter=o.st==='atk'&&!inCombo&&!at.sup; const n=++o.combo;
    let sc=at.sup?Math.max(.55,1-.06*Math.max(0,o.cs||0)):n<3?1:Math.max(.28,1-.105*(n-2)); if(!at.sup&&n===1) o.cs=0; if(at.sup&&!inCombo) o.cs=0; if(!at.sup) o.cs=n;
    let d=h.dmg*sc*(counter?1.25:1)*f.mod.atk/o.mod.def; if(f.mod.crit&&Math.random()<f.mod.crit) d*=1.6; d=Math.max(1,Math.round(d)); const before=o.hp; o.hp=Math.max(0,o.hp-d); o.cdmg+=d; f.stats.dmg+=d; if(f.mod.leech) f.hp=Math.min(f.maxHp,f.hp+d*f.mod.leech); if(o.mod.thorn&&f.hp>1) f.hp=Math.max(1,f.hp-d*o.mod.thorn);
    if(!at.sup){ f.meter=Math.min(METER,f.meter+(L.m+d*.05)*f.mod.meter); } o.meter=Math.min(METER,o.meter+d*.11*o.mod.meter);
    const ko=o.hp<=0&&before>0; const st=L.stop+(counter?5:0)+(ko&&!at.sup?10:0); if(!at.sup){ if(!pj) f.stop=st; o.stop=st; }
    if(!pj||Math.abs(f.x-o.x)>.1) o.face=(f.x>o.x?1:-1);
    const airb=o.air||o.st==='launch', vy=h.vy, ground=!airb&&!vy&&!(h.gb&&counter)&&!ko&&!(at.sup);
    if(at.sup&&!at.fin){ o.stop=0; }
    else if(ground){ const gs=o.st==='gb'?8:0; o.set('hit'); o.stunT=L.stun+(counter?7:0)+gs-Math.min(6,Math.max(0,n-8)); o.hv=h.lv; o.hi=(at.y||1)>1.15; o.vx=dir*(h.vx??L.push)*(1+Math.min(.8,n*.05)); this.edge(f,o,dir,L.push); }
    else { o.set('launch'); o.tilt=0; o.gk=Math.min(14,n*.75); o.y=Math.max(o.y,.05); if(h.spike&&airb&&!ko){ o.vy=-9.5; o.vx=dir*2; } else { o.vy=vy||(h.gb&&!airb?5.2:ko?5.6:4.0-Math.min(1.6,n*.10)); if(airb&&vy) o.vy=vy*(1-Math.min(.35,n*.02)); o.vx=dir*(h.vx??(ko?3.6:1.9)); } o.gb=h.gb; o.wb=h.wb||(at.op&&at.op.fin); }
    this.ev('hit',{f,o,dmg:d,lv:h.lv,n,counter,ko,dir,sup:at.sup,fin:at.fin,op:at.op,x:at.x??o.x-dir*.15,y:at.y??o.y+1.1,m:at.m||f.mv,proj:pj}); }

  move(f){ const s=f.st; if(s==='sup'||s==='locked'||s==='thrown') return;
    f.x+=f.vx*DT;
    if(f.y>0||f.vy>0){
      let g=G; const m=f.mv; if(s==='launch') g=17+f.gk; if(s==='burst') g=0; if(m){ if(m.dive&&f.sf>=m.dive[0]) g=0; else if(m.stall&&f.sf>=m.stall[0]&&f.sf<m.stall[1]) g=3; }
      f.vy-=g*DT; f.y+=f.vy*DT;
      if(f.y<=0){ f.y=0;
        if(s==='launch'){ if(f.gb&&!f.bounced){ f.bounced=1; f.y=.02; f.vy=5.4; f.vx*=.6; f.gb=0; this.ev('bounce',{f}); } else { f.vy=0; f.set('down'); this.ev('fall',{f}); } }
        else { f.vy=0; const m=f.mv; if(s==='atk'&&m.air){ if(m.landHit){ f.set('land'); f.landT=m.land; this.shock(f,m.landHit,m); } else { f.set('land'); f.landT=m.land||5; } this.ev('land',{f,hard:!!m.dive}); } else if(s==='atk'){ f.hopd=0; f.vx=0; f.sf=Math.max(f.sf,m.tot-16); this.ev('land',{f}); } else { f.set('land'); f.landT=3; this.ev('land',{f}); } }
      }
    }
    if(Math.abs(f.x)>WALL){ f.x=sign(f.x)*WALL; if(s==='launch'&&f.wb&&!f.wbounced&&Math.abs(f.vx)>3){ f.wbounced=1; f.vx=-f.vx*.38; f.vy=5.6; f.stop=8; f.wb=0; this.ev('wall',{f}); } else if(s!=='atk') f.vx=0; }
  }
  shock(f,h,m){ const o=f.o,hb=this.hurt(o); if(!hb) return; const x0=f.x+(f.face>0?h.box[0]:-h.box[2]),x1=f.x+(f.face>0?h.box[2]:-h.box[0]); if(x1>hb[0]&&x0<hb[2]&&hb[1]<h.box[3]) this.resolve(f,o,h,{x:o.x,y:.4,id:m}); }
  push(a,b){ const na=['sup','locked','thrown'].includes(a.st)||['sup','locked','thrown'].includes(b.st); if(!na&&a.st!=='down'&&b.st!=='down'&&!a.hidden&&!b.hidden&&Math.abs(a.y-b.y)<1.1){ const w=a.c.w+b.c.w,d=b.x-a.x; if(Math.abs(d)<w){ const s=d===0?(a.side?-1:1):sign(d), e=(w-Math.abs(d))/2; a.x-=s*e; b.x+=s*e; for(const [p,q] of [[a,b],[b,a]]) if(Math.abs(p.x)>WALL){ const ov=Math.abs(p.x)-WALL; p.x=sign(p.x)*WALL; q.x-=sign(p.x)*ov; } } }
    const sep=Math.abs(a.x-b.x); if(sep>MAXSEP&&!na){ const e=sep-MAXSEP; const s=sign(b.x-a.x); const va=-s*a.vx,vb=s*b.vx; if(va>vb+.1) a.x+=s*e; else if(vb>va+.1) b.x-=s*e; else { a.x+=s*e/2; b.x-=s*e/2; } }
    a.x=clamp(a.x,-WALL,WALL); b.x=clamp(b.x,-WALL,WALL); }
}
