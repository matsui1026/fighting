// CPU opponent. Plays through the same input the player uses, with human-like
// reaction delay; difficulty changes how well it reads, not how hard it hits.
import { METER, PIP, EMPTY, ARENA } from './engine.js';
export const LEVELS=[
  { name:'入門', react:28, block:.16, dodge:.08, parry:0,   aggr:.32, combo:.22, anti:.10, tech:.05, mistake:.32, burst:0 },
  { name:'並',   react:20, block:.38, dodge:.20, parry:.04, aggr:.55, combo:.55, anti:.35, tech:.20, mistake:.14, burst:.2 },
  { name:'達人', react:13, block:.58, dodge:.32, parry:.14, aggr:.72, combo:.82, anti:.62, tech:.45, mistake:.05, burst:.5 },
  { name:'鬼',   react:8,  block:.70, dodge:.42, parry:.28, aggr:.85, combo:.97, anti:.85, tech:.75, mistake:0,   burst:.8 },
];
const R=Math.random, C=Math.cos, S=Math.sin;
export function levelAt(v){ const i=Math.max(0,Math.min(LEVELS.length-1,v)), a=LEVELS[Math.floor(i)], b=LEVELS[Math.ceil(i)], u=i-Math.floor(i), o={}; for(const k in a) o[k]=typeof a[k]==='number'?a[k]+(b[k]-a[k])*u:a[k]; o.react=Math.round(o.react); return o; }
export class AI{
  constructor(level=1){ this.L=levelAt(level); this.hist=[]; this.plan=null; this.t=0; this.guardT=0; this.seen=null; this.wait=20; this.ang=null; this.orbit=R()<.5?1:-1; this.lastSf=0; }
  think(w,f){ const L=this.L,o=f.o,out={...EMPTY}; this.t++; const to=f.toO(), go=(a,m=1)=>{ out.mx=C(to+a)*m; out.mz=S(to+a)*m; }; this.go=go;
    this.hist.push({st:o.st,mv:o.mv,sf:o.sf,y:o.y,p:w.p.filter(p=>p.o===o).map(p=>({x:p.x,z:p.z,vx:p.vx,vz:p.vz,tall:p.tall}))}); while(this.hist.length>L.react) this.hist.shift(); const s=this.hist[0], d=f.dist(), near=f.c.range;
    if(w.phase!=='fight'||o.st==='sup') return out;
    if(f.st==='thrown'&&o.sf<9&&R()<L.tech*.2) out.L=1;
    if((f.st==='hit'||f.st==='launch')&&f.combo>=3&&f.meter>=PIP&&f.hp/f.maxHp<.6&&R()<L.burst*.03){ out.G=1; return out; }
    // --- defence
    const mvk=s.st==='atk'&&s.mv?s.mv:null;
    if(mvk&&(this.seen!==mvk||this.lastSf>s.sf)){ const reach=(mvk.hits[0]?mvk.hits[0].box[2]:0)+(mvk.mv?mvk.mv.reduce((a,m)=>a+(m[1]-m[0])*m[2]/60,0):0)+1.0; if(d<reach||(mvk.dive&&d<3.5)){ const r=R(); if(mvk.grab){ if(R()<L.dodge) this.plan=[{ev:R()<.5?1.6:-1.6}]; } else if(r<L.parry) this.parryAt=1; else if(r<L.parry+L.dodge) this.plan=[{ev:(R()<.5?1:-1)*(1.35+R()*.9)}]; else if(r<L.block+L.parry+L.dodge) this.guardT=16+R()*14; } }
    this.seen=mvk; this.lastSf=s.sf;
    for(const p of s.p) if(!p.tall&&this.t>(this.pjT||0)){ const dx=f.x-p.x,dz=f.z-p.z,q=Math.hypot(dx,dz); if(q<2.1&&dx*p.vx+dz*p.vz>0){ this.pjT=this.t+40; const r=R(); if(r<L.dodge*1.4) this.plan=[{ev:(R()<.5?1:-1)*1.5}]; else if(r<L.block+L.dodge) this.guardT=22; else if(r<L.block+L.dodge+.15) this.plan=[{k:'J',a:0,n:2}]; } }
    if(o.st==='atk'&&o.mv.warn&&o.sf>o.mv.warn[1]-8&&R()<L.dodge*.35) this.plan=[{ev:1.6*this.orbit}];
    if(this.parryAt&&o.st==='atk'&&o.mv.hits[0]){ if(o.sf>=o.mv.hits[0].a-4){ this.parryAt=0; this.guardT=7; } else return out; } else this.parryAt=0;
    if(this.guardT>0){ this.guardT--; out.G=1; if(o.st!=='atk'&&!w.p.some(p=>p.o===o)&&this.guardT>4) this.guardT=4; return out; }
    if(f.st==='blk'&&R()<.9){ out.G=1; return out; }
    // --- continuing a combo
    if(f.mv!==this.lastMv||f.st!=='atk') this.did=0; this.lastMv=f.mv;
    if(f.st==='atk'&&f.con&&!this.did){ this.did=1; if(R()<L.combo){ const m=f.mv, hit=f.con===1; let k=null;
        if(m.id==='L1'||m.id==='L2'||m.id==='C1') k=R()<.72?'L':(R()<.5?'H':'H2'); else if(m.id==='L3') k=R()<.45?'H2':R()<.6?'H':'S'; else if(m.id==='H'||m.id==='F') k=hit&&f.meter>=METER&&R()<.8?'U':(R()<.6?'SF':'S'); else if(m.id==='U'&&hit) k='chase'; else if(m.id==='A1') k='H'; else if(m.id==='A2') k='S'; else if(m.lvl===3&&hit&&f.meter>=METER&&R()<.6&&!f.air) k='U';
        if(!hit&&m.lvl>=2&&R()<.7) k=null; if(k) this.plan=[{k,n:3,ex:hit&&f.meter>=PIP&&f.meter<METER&&R()<.25*L.combo}]; } }
    if(f.st==='air'&&f.airAct===0&&s.st==='launch'&&d<1.6){ out.L=this.t%4===0?1:0; return out; }
    if(this.plan){ const p=this.plan[0]; if(p.ev!==undefined){ go(p.ev); if(f.free||f.st==='grd'){ out.dash=1; this.plan=null; } else if((p.w=(p.w||0)+1)>12) this.plan=null; return out; } this.press(out,p,f); if(--p.n<=0) this.plan.shift(); if(!this.plan.length) this.plan=null; return out; }
    if(!f.free&&f.st!=='air') return out;
    if(f.st==='air'){ if(d<1.6&&f.vy<1&&R()<.12) out[R()<.6?'H':R()<.5?'L':'S']=1; go(0); return out; }
    if(s.y>.5&&d<1.9&&s.st!=='launch'&&R()<L.anti*.10){ this.plan=[{k:R()<.6?'SD':'H2',n:3}]; return out; }
    // --- neutral: circle, close in, or strike
    if(--this.wait>0){ if(this.ang!==null) go(this.ang); else if(d>near+1.4) go(.25*this.orbit); return out; }
    const pun=s.st==='gb'||s.st==='stag'||(s.st==='atk'&&s.mv&&s.sf>s.mv.tot-16); this.ang=null; const r=R(); if(R()<.18) this.orbit*=-1; if(Math.hypot(f.x,f.z)>ARENA-1.2&&d>1.6&&R()<.5) this.ang=.7*this.orbit;
    if(d<o.c.range+.7&&o.st!=='down'&&R()<L.block*.30&&!pun){ this.guardT=8+R()*16; return out; }
    this.wait=(8+R()*26)*(1.5-L.aggr);
    if(R()<L.mistake){ this.ang=[null,Math.PI,1.5,-1.5][R()*4|0]; return out; }
    if(f.meter>=METER&&d<1.8&&(pun||R()<.12*L.aggr)){ this.plan=[{k:'U',n:3}]; return out; }
    if(o.st==='down'){ this.ang=d>2.2?0:1.5*this.orbit; return out; }
    if(d<near+.75){
      if((s.st==='grd'||s.st==='blk')&&R()<.30+L.aggr*.25){ this.plan=[{k:R()<.55?'T':'F',n:3}]; return out; }
      if(R()<L.aggr||pun) this.plan=[{k:r<.55?'L':r<.68?'C':r<.84?'H':r<.92?'F':'T',n:3}]; else { this.ang=r<.35?Math.PI:1.5*this.orbit; if(r>.85) this.guardT=14; else if(r>.75) this.plan=[{ev:Math.PI}]; }
    } else if(d<4){ if(r<.34*L.aggr+.1) this.plan=[{k:'dash',n:1}]; else if(r<.50) this.ang=.3*this.orbit; else if(r<.66) this.ang=1.45*this.orbit; else if(r<.76&&d<2.9) this.plan=[{k:'SF',n:3,ex:f.meter>=PIP&&R()<.2}]; else if(r<.86) this.plan=[{k:'J',a:0,n:3}]; else this.plan=[{k:'S',n:3}]; }
    else { if(r<.40) this.plan=[{k:'S',n:3,ex:f.meter>=PIP&&R()<.15}]; else if(r<.68) this.plan=[{k:'dash',n:1}]; else if(r<.80) this.ang=1.3*this.orbit; else this.ang=.4*this.orbit; }
    return out; }
  press(out,p,f){ const first=!p.go; p.go=1; const g=this.go; if(p.a!==undefined) g(p.a);
    switch(p.k){ case 'L': if(first) out.L=1; break; case 'C': g(Math.PI); if(first) out.L=1; break; case 'H': if(first) out.H=1; break; case 'H2': g(Math.PI); if(first) out.H=1; break; case 'F': g(0); if(first) out.H=1; break; case 'S': if(first) out.S=1; break; case 'SF': g(0); if(first) out.S=1; break; case 'SD': g(Math.PI); if(first) out.S=1; break; case 'T': if(first) out.T=1; break; case 'U': if(first) out.U=1; break; case 'J': if(first) out.J=1; break; case 'dash': g(0); out.dash=1; break; case 'chase': if(f.sf>f.conT+4||p.n<2) out.L=1; break; }
    if(p.ex&&p.n===1){ p.n=2; p.ex--; if(!p.w) p.w=5; } if(p.w){ if(--p.w===0){ out.S=1; p.n=1; } else p.n=2; } }
}
