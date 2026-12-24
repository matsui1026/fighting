// Turns a fighter's simulation state into a pose, with cross-fades between states.
import { mk, lerpPose, KEYS } from '../gfx/rig.js';
import { STANCE } from '../data/stances.js';

const S=Math.sin,C=Math.cos,PI=Math.PI;
const add=(a,b)=>a.map((v,i)=>v+(b[i]||0));
const ease={ o:u=>1-Math.pow(1-u,2.4), x:u=>u*u*(1.6-.6*u), l:u=>u, i:u=>u*u*(3-2*u) };
const LIMP={ lh:[-.10,1.25,-.52], rh:[-.14,1.20,.52], le:[-1,-.2,-.3], re:[-1,-.2,.3], lf:[.12,.14,-.12], rf:[-.10,.12,.12], lk:[1,0,-.1], rk:[1,0,.2] };
const armed={goura:1,shion:1,okina:1,hayate:1};

const WIN={
 kohaku:(s,t)=>mk(s,{hip:[0,.94,0],pr:[60,0,0],sp:[62,-4,0],hd:[70,-6+S(t*2)*2,0],lh:[.14,1.0,-.30],rh:[.30,1.62+S(t*2)*.01,.22],re:[.2,-1,.6],lf:[.12,.085,-.12],rf:[-.12,.085,.12],lfr:[30,0],rfr:[70,0]}),
 goura:(s,t)=>mk(s,{hip:[0,.88,0],pr:[74,0,0],sp:[78,-8+S(t*7)*2,0],hd:[72,-16+S(t*7)*3,0],lh:[.30,1.02,-.40],rh:[-.20,1.52,.44],wd:[-.7,.35,-.5],lf:[.26,.085,-.2],rf:[-.28,.085,.2],lfr:[50,0],rfr:[90,0]}),
 hayate:(s,t)=>mk(s,{hip:[0,.93,0],pr:[80,0,0],sp:[84,-2,4],hd:[60,2,-4],lh:[.12,1.0,-.16],rh:[.22,1.50+S(t*5)*.03,.34],wd:[.2,.9,.3],lf:[.10,.085,-.10],rf:[-.18,.085,.08],lfr:[40,0],rfr:[90,0]}),
 shion:(s,t)=>mk(s,{hip:[0,.95,0],pr:[70,0,0],sp:[72,2,-3],hd:[56,10,6],lh:[.20,1.42,.10],rh:[-.16,1.06,.34],wd:[-.08,1,0],g2:0,lf:[.08,.085,-.08],rf:[-.10,.085,.08],lfr:[40,0],rfr:[80,0]}),
 raiga:(s,t)=>mk(s,{hip:[0,.94,0],pr:[66,0,0],sp:[70,-12,0],hd:[60,-20,0],lh:[-.02,1.96+S(t*9)*.015,-.36],rh:[-.05,2.0+S(t*9+1)*.015,.36],le:[.2,-.6,-1],re:[.2,-.6,1],lf:[.2,.085,-.18],rf:[-.22,.085,.18],lfr:[40,0],rfr:[80,0]}),
 okina:(s,t)=>mk(s,{hip:[0,.95,0],pr:[74,0,0],sp:[76,4,0],hd:[64,6+S(t*3)*3,0],lh:[.24,1.20,-.05],rh:[-.06,.98,.32],wd:[-.75,-.45,.3],g2:0,lf:[.08,.085,-.08],rf:[-.10,.085,.08],lfr:[40,0],rfr:[80,0]}) };

export function statePose(f,t,time){ // t may be fractional
  const s=STANCE[f.id], W=armed[f.id];
  switch(f.st){
    case 'idle': case 'land0': { const b=S(time*3.1+f.side), bounce=f.id==='raiga'||f.id==='hayate'?Math.abs(S(time*5.2+f.side))*.024:0; return mk(s,{hip:[s.hip[0],s.hip[1]+b*.010+bounce,0],sp:add(s.sp,[b*1.2,b*1.2,0]),lh:add(s.lh,[0,b*.014+bounce,0]),rh:add(s.rh,[0,b*.012+bounce,0]),hd:add(s.hd,[0,-b,0])}); }
    case 'walk': { // guard-up footwork in any direction while the body stays square to the opponent
      const p=f.wk*6.6, a=.21, lx=f.lx??1, lz=f.lz??0, l1=Math.max(0,C(p)), l2=Math.max(0,C(p+PI)), q1=a*S(p), q2=a*S(p+PI); return mk(s,{hip:[s.hip[0]+.03*lx,s.hip[1]-.02+.016*C(p*2),.03*lz],lf:[s.lf[0]*.8+q1*lx,.085+l1*.10,s.lf[2]+q1*lz],rf:[s.rf[0]*.8+q2*lx,.085+l2*.10,s.rf[2]+q2*lz],lfr:[s.lfr[0],l1*14*lx],rfr:[s.rfr[0],l2*14*lx],sp:add(s.sp,[S(p)*5,3*lx,-4*lz]),lh:add(s.lh,[S(p)*-.02,.01*C(p*2),0]),rh:add(s.rh,[S(p)*.02,.01*C(p*2),0])}); }
    case 'run': { const p=f.wk*3.5, w=W?{}:{lh:[.20+.20*S(p),1.14,-.22],rh:[.02-.22*S(p),1.10,.26]}; return mk(s,{...w,hip:[.06,.83+.035*Math.abs(S(p)),0],pr:[24,10,0],sp:[24+14*S(p),20,0],hd:[16,2,0],lf:[.06-.38*C(p),.11+Math.max(0,S(p))*.26,-.09],rf:[.06+.38*C(p),.11+Math.max(0,-S(p))*.26,.10],lfr:[8,26-26*C(p)],rfr:[14,26+26*C(p)],lk:[1,0,.0],rk:[1,0,.25]}); }
    case 'step': { // slip away low, weight thrown in the direction of travel
      const u=Math.min(1,t/15), a=f.da||0, x=C(a), z=S(a), e=S(Math.min(1,u*1.05)*PI); return mk(s,{hip:[.10*x*e,s.hip[1]-.20*e+.02,.10*z*e],pr:add(s.pr,[12*z*e,0,0]),sp:add(s.sp,[14*z*e,8+(x<0?-16:12)*Math.abs(x)*e,-20*z*e]),hd:add(s.hd,[-6*z*e,0,8*z*e]),lf:[s.lf[0]*.8+(.26*x)*(1-u*.7),.085+.10*e*(x>=0?1:.4)+.05*Math.max(0,-z)*e,s.lf[2]+.24*z*(z<0?1:-.6)*e],rf:[s.rf[0]*.8-(.22*Math.abs(x)*e),.085+.12*e*Math.max(0,z),s.rf[2]+.24*z*(z>0?1:-.4)*e],lh:add(s.lh,[-.05*e,-.10*e,-.10*e]),rh:W?s.rh:add(s.rh,[-.06*e,-.08*e,.12*e])}); }
    case 'dash': { const p=t*.62, w=W?{}:{lh:[.25+.24*S(p),1.16,-.22],rh:[.02-.26*S(p),1.10,.26]}; return mk(s,{...w,hip:[.10,.80+.03*Math.abs(S(p)),0],pr:[28,16,0],sp:[26+16*S(p),32,0],hd:[20,4,0],lf:[.06-.44*C(p),.12+Math.max(0,S(p))*.30,-.09],rf:[.06+.44*C(p),.12+Math.max(0,-S(p))*.30,.10],lfr:[8,30-30*C(p)],rfr:[14,30+30*C(p)],lk:[1,0,.0],rk:[1,0,.25]}); }
    case 'jsq': return mk(s,{hip:[-.02,.60,0],sp:add(s.sp,[0,20,0]),lh:[.05,.85,-.36],rh:W?s.rh:[-.10,.85,.36]});
    case 'land': return mk(s,{hip:[0,.64,0],sp:add(s.sp,[0,22,0]),lh:add(s.lh,[-.06,-.30,-.1]),rh:add(s.rh,[-.04,-.26,.1])});
    case 'air': { const u=Math.max(-1,Math.min(1,f.vy/6)); const up=Math.max(0,u), dn=Math.max(0,-u); return mk(s,{hip:[0,.96,0],pr:add(s.pr,[0,up*4,0]),sp:add(s.sp,[0,up*6-dn*2,0]),lf:[.20+dn*.05,.42-up*.10-dn*.18,-.10],rf:[-.12-up*.1,.24+dn*.10,.12],lfr:[10,20],rfr:[40,40],lk:[1,.3,0],lh:add(s.lh,[-.05,up*.14+dn*.22,-.1-dn*.12]),rh:W?add(s.rh,[0,.1,0]):add(s.rh,[-.15,dn*.25,.12+dn*.1])}); }
    case 'grd': case 'blk': { const r=f.st==='blk'?Math.max(0,1-t/9):0; const o={hip:[-.06-r*.07,.80,0],sp:add(s.sp,[8,4-r*12,0]),hd:add(s.hd,[0,10,0]),lf:add(s.lf,[.03,0,0]),rf:add(s.rf,[-.05,0,0])};
      if(f.id==='shion') Object.assign(o,{rh:[.22,.92,.18],wd:[.05,1,.02],g2:.42}); else if(f.id==='goura') Object.assign(o,{rh:[.30,.86,.20],wd:[.10,1,-.05],g2:.55}); else if(f.id==='okina') Object.assign(o,{rh:[.26,.98,.24],wd:[.15,.95,-.40],g2:0,lh:[.36,1.42,-.02]}); else Object.assign(o,{lh:[.32-r*.08,1.40,-.02],rh:[.30-r*.08,1.30,.10],le:[.1,-1,-.5],re:[.1,-1,.5],wd:[.3,.9,-.3]}); return mk(s,o); }
    case 'parry': { const u=Math.min(1,t/3); return mk(s,{hip:[.04,.82,0],sp:[70,-4,0],hd:add(s.hd,[0,2,0]),lh:[.52,1.44+.1*u,.08],le:[0,-1,-.4],rh:W?s.rh:[.0,1.10,.32]}); }
    case 'hit': { const u=Math.min(1,t/3), k=u*Math.max(0,1-Math.max(0,t-5)/(f.stunT||16)); if(f.hi!==false) return mk(s,{hip:[-.14*k,.86-.03*k,0],sp:add(s.sp,[26*k,-34*k,10*k]),hd:add(s.hd,[30*k,-44*k,14*k]),lh:add(s.lh,[-.26*k,-.12*k,-.28*k]),rh:add(s.rh,[-.26*k,-.06*k,.26*k]),rf:add(s.rf,[-.12*k,0,.02])}); return mk(s,{hip:[-.20*k,.80,0],sp:add(s.sp,[-6*k,44*k,0]),pr:add(s.pr,[0,18*k,0]),hd:add(s.hd,[0,30*k,0]),lh:add(s.lh,[-.10*k,-.40*k,.05*k]),rh:add(s.rh,[.05*k,-.30*k,-.05*k])}); }
    case 'gb': case 'stag': { const w=time*4.2; return mk(s,{hip:[-.10+.05*S(w),.80+.02*C(w*2),0],sp:add(s.sp,[12*S(w),-8+10*C(w),8*S(w)]),hd:[34+16*S(w+.6),6+14*C(w+.6),12*S(w)],lh:[.14+.05*S(w),.86,-.30],rh:[-.02,.84,.40],lf:add(s.lf,[.03,0,0]),wd:W?[.5,-.7,.4]:s.wd,g2:0}); }
    case 'launch': { const v=Math.max(-1,Math.min(1,f.vy/7)), a=-62-24*(1-v)*.8; return mk(s,{...LIMP,wd:s.wd,g2:0,hip:[0,.96,0],y:-.50,pr:[20,-6,0],sp:[24,-10-14*v,0],hd:[24,-26,0],flip:a,lf:[.24,.26,-.14],rf:[.02,.14,.14],lh:[.10,1.5+.1*v,-.55],rh:[.0,1.45+.1*v,.55]}); }
    case 'down': return mk(s,{...LIMP,wd:[.2,.9,.4],g2:0,y:-.82,pr:[10,0,0],sp:[14,-4,0],hd:[24,-6,0],flip:-87,lf:[.10,.16,-.14],rf:[-.04,.10,.16],lh:[-.05,1.35,-.55],rh:[-.08,1.1,.50],hip:[0,.965,0]});
    case 'up': { const u=Math.min(1,t/20); const a=statePose({...f,st:'down'},0,time), b=mk(s,{hip:[0,.58,0],sp:add(s.sp,[0,26,0]),lh:[.30,.55,-.22],rh:[-.04,.75,.34],g2:0}); return u<.6?lerpPose(a,b,ease.i(u/.6)):lerpPose(b,mk(s),ease.i((u-.6)/.4)); }
    case 'thrown': case 'locked': return mk(s,{...LIMP,wd:s.wd,g2:0,hip:[0,.93,0],sp:[30,-14+S(time*34)*3,0],hd:[34,-30+S(time*30)*5,0],flip:f.tilt||0,y:f.st==='thrown'?-.05:0,lf:[.16,.12,-.13],rf:[-.08,.10,.13]});
    case 'burst': return mk(s,{hip:[0,.90,0],sp:[60,-16,0],hd:[34,-14,0],lh:[.10,1.42,-.66],rh:[.0,1.42,.66],le:[-.2,-1,0],re:[-.2,-1,0],lf:[.28,.10,-.2],rf:[-.28,.10,.2],g2:0});
    case 'win': return WIN[f.id](s,time);
    case 'intro': { const p=WIN[f.id](s,time); return p; }
    case 'lose': return mk(s,{hip:[-.06,.42,0],pr:[40,8,0],sp:[36,46,0],hd:[24,52,0],lf:[.30,.085,-.10],rf:[-.40,.10,.14],rfr:[20,60],rk:[1,-.4,.3],lh:[.22,.62,-.12],rh:[.10,.42,.30],g2:0,wd:[.8,-.1,.5]});
  }
  return mk(s);
}

export function evalKeys(m,t,from,f){ let a=[0,from],b=null; for(const k of m.keys){ if(t<=k[0]){ b=k; break; } a=k; } if(!b) return {...a[1]}; const u=Math.max(0,Math.min(1,(t-a[0])/((b[0]-a[0])||1)));
  const out=lerpPose(a[1],b[1],ease[b[2]](u));
  if(m.flurry&&t>m.flurry[0]&&t<m.flurry[1]){ const p=(t-m.flurry[0])/6, k=Math.floor(p), q=p-k, e=q<.35?ease.x(q/.35):1-ease.o((q-.35)/.65), R=k%2, yy=1.18+.28*((k*7%5)/4), zz=((k*3%4)/3-.5)*.16; const hit=[.92*e+.16*(1-e),yy*e+1.3*(1-e),zz]; out.lh=R?[.10,1.32,-.26]:hit; out.rh=R?hit:[.06,1.28,.30]; out.sp=[30+(R?-52:44)*e,14,0]; out.hip=[.04+.05*e,.80,0]; }
  return out; }

const BL={ idle:7, walk:6, run:7, dash:4, step:3, jsq:2, land:2, air:5, grd:3, blk:2, hit:2, gb:5, stag:4, launch:4, down:5, up:1, thrown:4, locked:3, parry:2, burst:3, win:16, lose:18, intro:1 };
const wrap=a=>((a+180)%360+360)%360-180;

export class Animator{
  constructor(){ this.cur=null; this.key=''; this.last=-1; this.b=1; }
  snap(){ this.cur=null; }
  // pose for a sub-frame inside the current move (used to draw smooth weapon trails)
  sub(f,t){ return f.mv?evalKeys(f.mv,t,this.from,f):this.cur; }
  update(f,time){ const key=f.st+(f.mv?f.mv.id+(f.mv.isEx?'':'')+(f.st==='sup'?'B':''):''), t=f.sf;
    if(!this.cur){ this.cur=statePose(f,t,time); this.from=this.cur; this.b=1; this.key=key; }
    if(key!==this.key||t<this.last){ this.from={}; for(const k of KEYS) this.from[k]=Array.isArray(this.cur[k])?this.cur[k].slice():this.cur[k]; this.from.gw=this.cur.gw??1; this.from.spin=wrap(this.from.spin); this.from.flip=wrap(this.from.flip); this.key=key; this.b=0; this.bl=BL[f.st]||4; }
    this.last=t;
    if((f.st==='atk'||f.st==='sup')&&f.mv) this.cur=evalKeys(f.mv,t,this.from,f);
    else { const p=statePose(f,t,time); if(f.stop<=0||this.b===0) this.b=Math.min(1,this.b+1/this.bl); this.cur=this.b<1?lerpPose(this.from,p,ease.o(this.b)):p; }
    return this.cur; }
}
