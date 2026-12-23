// CPU opponent. Plays through the same input the player uses, with human-like
// reaction delay; difficulty changes how well it reads, not how hard it hits.
import { METER, PIP, EMPTY } from './engine.js';
export const LEVELS=[
  { name:'稽古', react:26, block:.18, parry:0,   aggr:.35, combo:.25, anti:.10, tech:.05, mistake:.30, burst:0 },
  { name:'並',   react:19, block:.42, parry:.04, aggr:.55, combo:.55, anti:.35, tech:.20, mistake:.14, burst:.2 },
  { name:'達人', react:13, block:.66, parry:.14, aggr:.72, combo:.82, anti:.62, tech:.45, mistake:.05, burst:.5 },
  { name:'鬼',   react:8,  block:.84, parry:.30, aggr:.85, combo:.97, anti:.85, tech:.75, mistake:0,   burst:.8 },
];
const R=Math.random;
export class AI{
  constructor(level=1){ this.L=LEVELS[level]; this.hist=[]; this.plan=null; this.t=0; this.guardT=0; this.seen=null; this.wait=20; }
  think(w,f){ const L=this.L,o=f.o, out={...EMPTY}; this.t++;
    // delayed perception
    this.hist.push({st:o.st,mv:o.mv,sf:o.sf,x:o.x,y:o.y,vy:o.vy,p:w.p.filter(p=>p.o===o).map(p=>({x:p.x,vx:p.vx,y:p.y,tall:p.tall}))}); if(this.hist.length>L.react) this.hist.shift(); const s=this.hist[0];
    const d=Math.abs(o.x-f.x), to=o.x>f.x?1:-1, near=f.c.range;
    if(w.phase!=='fight') return out;
    if(f.st==='thrown'&&f.o.sf<9&&R()<L.tech*.2) out.L=1;
    if((f.st==='hit'||f.st==='launch')&&f.combo>=3&&f.meter>=PIP&&f.hp/f.maxHp<.6&&R()<L.burst*.03){ out.G=1; return out; }
    // --- defence
    const mvk=s.st==='atk'&&s.mv?s.mv:null; const id=mvk?mvk.id+'|'+o.stats.dmg+'|'+(this.t-s.sf>>2):null;
    if(mvk&&this.seen!==mvk||mvk&&s.sf<2&&this.lastSf>s.sf){ this.seen=mvk; const reach=(mvk.hits[0]?mvk.hits[0].box[2]:0)+(mvk.mv?mvk.mv.reduce((a,m)=>a+(m[1]-m[0])*m[2]/60,0):0)+.5; if(d<reach||(mvk.dive&&d<3)){ const r=R(); if(mvk.grab){ if(R()<L.block*.5) this.plan=[{k:'J',x:-to,n:3}]; } else if(r<L.parry){ this.guardT=0; this.parryAt=1; } else if(r<L.block+L.parry) this.guardT=16+R()*14; } } if(!mvk) this.seen=null; this.lastSf=s.sf;
    for(const p of s.p) if(!p.tall&&Math.abs(p.x-f.x)<1.7&&(f.x-p.x)*p.vx>0&&this.t>(this.pjT||0)){ this.pjT=this.t+40; const r=R(); if(r<L.block) this.guardT=22; else if(r<L.block+.25) this.plan=[{k:'J',x:to,n:2}]; }
    if(o.st==='atk'&&o.mv.warn&&o.sf>o.mv.warn[1]-8&&R()<L.block*.25) this.plan=[{x:-to,dash:-to,n:2}];
    if(o.st==='sup') return out;
    if(this.parryAt&&o.st==='atk'&&o.mv.hits[0]){ if(o.sf>=o.mv.hits[0].a-4){ this.parryAt=0; this.guardT=7; } else return out; } else this.parryAt=0;
    if(this.guardT>0){ this.guardT--; out.G=1; if(o.st!=='atk'&&!w.p.some(p=>p.o===o)&&this.guardT>4) this.guardT=4; return out; }
    if(f.st==='blk'){ if(R()<.9){ out.G=1; return out; } }
    // --- continuing a combo
    if(f.st==='atk'&&f.con&&!this.did){ this.did=1; if(R()<L.combo){ const m=f.mv, hit=f.con===1; let k=null;
        if(m.id==='L1'||m.id==='L2'||m.id==='C1') k=R()<.72?'L':(R()<.5?'H':'H2'); else if(m.id==='L3') k=R()<.45?'H2':R()<.6?'H':'S'; else if(m.id==='H'||m.id==='F') k=hit&&f.meter>=METER&&R()<.8?'U':(R()<.6?'SF':'S'); else if(m.id==='U'&&hit) k='chase'; else if(m.id==='A1') k='H'; else if(m.id==='A2') k='S'; else if(m.lvl===3&&hit&&f.meter>=METER&&R()<.6&&!f.air) k='U';
        if(!hit&&(m.lvl>=2)&&R()<.7) k=null; if(k) this.plan=[{k,n:3,ex:hit&&f.meter>=PIP&&f.meter<METER&&R()<.25*L.combo}]; } }
    if(f.st!=='atk'||!f.con) this.did=0; if(f.con&&this.lastMv!==f.mv){ this.did=0; } this.lastMv=f.mv;
    if(f.st==='air'&&f.airAct===0&&s.st==='launch'&&d<1.4) { out.L=this.t%4===0?1:0; return out; }
    if(this.plan){ const p=this.plan[0]; this.press(out,p,to); if(--p.n<=0) this.plan.shift(); if(!this.plan.length) this.plan=null; return out; }
    if(!f.free&&f.st!=='air') return out;
    // --- neutral
    if(f.st==='air'){ if(d<1.4&&f.vy<1&&R()<.12) out[R()<.6?'H':R()<.5?'L':'S']=1; out.x=to; return out; }
    if(s.y>.5&&d<1.7&&s.st!=='launch'&&R()<L.anti*.10){ this.plan=[{k:R()<.6?'SD':'H2',n:3}]; return out; }
    if(--this.wait>0){ out.x=this.mvx||0; if(d>near+1.2&&this.mvx!==-to) out.x=to; if(d<near*.8&&this.mvx===to) out.x=0; return out; }
    if(d<o.c.range+.5&&o.st!=='down'&&R()<L.block*.32){ this.guardT=8+R()*16; return out; }
    this.wait=(8+R()*26)*(1.5-L.aggr); const pun=(s.st==='gb'||s.st==='stag'||(s.st==='atk'&&s.mv&&s.sf>s.mv.tot-16)); this.mvx=0; const r=R();
    if(R()<L.mistake){ this.mvx=[0,-to,to][R()*3|0]; return out; }
    if(f.meter>=METER&&d<1.5&&(pun||R()<.12*L.aggr)){ this.plan=[{k:'U',n:3}]; return out; }
    if(d<near+.35){
      if((s.st==='grd'||s.st==='blk')&&R()<.30+L.aggr*.25){ this.plan=[{k:R()<.55?'T':'F',n:3}]; return out; }
      if(R()<L.aggr||pun){ this.plan=[{k:r<.55?'L':r<.70?'C':r<.84?'H':r<.92?'F':'T',n:3}]; } else { this.mvx=r<.5?-to:0; if(r>.8) this.guardT=14; else if(r>.72) this.plan=[{x:-to,dash:-to,n:1}]; }
    } else if(d<2.6){ if(r<.34*L.aggr+.1) this.plan=[{dash:to,x:to,n:1}]; else if(r<.58) this.mvx=to; else if(r<.72) this.plan=[{k:'SF',n:3,ex:f.meter>=PIP&&R()<.2}]; else if(r<.84) this.plan=[{k:'J',x:to,n:3}]; else if(r<.90) this.mvx=-to; else this.plan=[{k:'S',n:3}]; }
    else { if(r<.42) this.plan=[{k:'S',n:3,ex:f.meter>=PIP&&R()<.15}]; else if(r<.70) this.plan=[{dash:to,x:to,n:1}]; else if(r<.80) this.plan=[{k:'J',x:to,n:3}]; else this.mvx=to; }
    return out; }
  press(out,p,to){ const first=!p.go; p.go=1; if(p.x!==undefined) out.x=p.x; if(p.dash&&first) out.dash=p.dash;
    switch(p.k){ case 'L': if(first) out.L=1; break; case 'C': out.y=-1; if(first) out.L=1; break; case 'H': if(first) out.H=1; break; case 'H2': out.y=-1; if(first) out.H=1; break; case 'F': out.x=to; if(first) out.H=1; break; case 'S': if(first) out.S=1; break; case 'SF': out.x=to; if(first) out.S=1; break; case 'SD': out.y=-1; if(first) out.S=1; break; case 'T': if(first) out.T=1; break; case 'U': if(first) out.U=1; break; case 'J': out.y=1; break; case 'chase': out.y=p.n<2?1:0; if(p.n<2) out.L=1; break; }
    if(p.ex&&p.n===1) { p.n=2; p.ex--; if(!p.w) p.w=5; } if(p.w){ if(--p.w===0){ out.S=1; p.n=1; } else p.n=2; } }
}
