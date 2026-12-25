// The stadium stage: a round floor over a pit, cut into plates that drop late in a match. Same shape of data as world.js.
import {rng,ss,clamp} from './noise.js';
export const STAGES={ dome:{name:'星見競技場',sub:'夜のスタジアム。床の昇降台がせり上がる'}, colosseum:{name:'落日の闘技場',sub:'石柱が並ぶ古い円形闘技場。柱は壊れる'} };
const TAU=Math.PI*2;
export function makeArena(kind,seed,rad=24){ const R=rng(seed^0x77a1),r0=rad*.34,r1=rad*.68,nA=6,nB=12; const W={kind,seed,rad,SEA:-20,blast:rad+13,top:36,arena:1,r0,r1,nA,nB,cells:[],solids:[],trees:[],firs:[],rocks:[],fort:[],barriers:[],shrubs:[],spots:[],fortAt:{x:0,z:0,a:0}};
  const sec=(a,n)=>{ a%=TAU; if(a<0) a+=TAU; return Math.min(n-1,a/TAU*n|0); };
  W.cellAt=(x,z)=>{ const r=Math.hypot(x,z); if(r>=rad) return -1; if(r<r0) return 0; const a=Math.atan2(z,x); return r<r1?1+sec(a,nA):1+nA+sec(a,nB); };
  W.h=()=>0; W.grass=()=>0; W.normal=()=>[0,1,0]; W.outline=()=>rad; W.field=(x,z)=>{ const r=Math.hypot(x,z),id=W.cellAt(x,z); if(id<0) return [-1,rad-r,rad-r]; let e=Math.min(rad-r,Math.abs(r-r0),Math.abs(r-r1)); if(id>0){ const n=r<r1?nA:nB,a=((Math.atan2(z,x)/TAU*n)%1+1)%1; e=Math.min(e,Math.min(a,1-a)/n*TAU*r); } return [id,e,rad-r]; };
  // plate: inner and outer radius, first and last angle
  W.plate=id=>id===0?[0,r0,0,TAU]:id<=nA?[r0,r1,(id-1)/nA*TAU,id/nA*TAU]:[r1,rad,(id-1-nA)/nB*TAU,(id-nA)/nB*TAU];
  for(let id=0;id<1+nA+nB;id++){ const [a,b,p,q]=W.plate(id),m=(a+b)/2,c=(p+q)/2; W.cells.push({id,x:id?Math.cos(c)*m:0,z:id?Math.sin(c)*m:0,y:0,r:id?Math.max((b-a)/2,m*(q-p)/2)*1.1:r0,nb:new Set(),area:1}); }
  for(let k=0;k<4000;k++){ const a=R()*TAU,r=Math.sqrt(R())*rad,x=Math.cos(a)*r,z=Math.sin(a)*r,c=W.cellAt(x,z),d=W.cellAt(x+(R()-.5)*1.2,z+(R()-.5)*1.2); if(c>=0&&d>=0&&c!==d){ W.cells[c].nb.add(d); W.cells[d].nb.add(c); } }
  const o=[]; const s0=R()*nB|0; for(let k=0;k<nB/2;k++) o.push(1+nA+(s0+k)%nB,1+nA+(s0+k+nB/2)%nB); const s1=R()*nA|0; for(let k=0;k<nA/2;k++) o.push(1+(s1+k)%nA,1+(s1+k+nA/2)%nA); o.push(0); W.order=o;
  const put=s=>{ s.cell=W.cellAt(s.x,s.z); s.no=W.solids.length; W.solids.push(s); return s; };
  if(kind==='dome') for(let k=0;k<4;k++){ const a=(k+.5)/4*TAU,r=rad*.51; put({t:'b',x:Math.cos(a)*r,z:Math.sin(a)*r,hx:2.3,hz:2.3,a:-a,y0:-3,y1:0,lift:1,ph:k}); }
  else { for(let k=0;k<6;k++){ const a=(k+.5)/6*TAU+(R()-.5)*.25,r=rad*(.50+.10*(k&1)); put({t:'c',x:Math.cos(a)*r,z:Math.sin(a)*r,r:.78,y0:-2,y1:[5.4,2.1,4.2,1.5,5.8,2.8][k],hp:46,col:1}); } }
  W.byCell=W.cells.map(()=>[]); for(const s of W.solids) for(const c of W.cells){ let hit=c.id===s.cell; const r=(s.t==='c'?s.r:Math.hypot(s.hx,s.hz))+1.5; for(let a=0;a<20&&!hit;a++) for(const f of [.5,1]) if(W.cellAt(s.x+Math.cos(a/20*TAU)*r*f,s.z+Math.sin(a/20*TAU)*r*f)===c.id) hit=true; if(hit) W.byCell[c.id].push(s); }
  // the lifts of the dome: up in pairs, then level again
  W.step=(t,m)=>{ for(const s of W.solids) if(s.lift){ const T=32,u=((t-14+(s.ph&1)*T/2)%T+T)%T,h=t<14&&!(s.ph&1)||t<14+T/2&&(s.ph&1)?0:2.5*ss(0,2.2,u)*(1-ss(12,14.2,u)); if(h>0&&s.y1===0) m.emit('lift',{x:s.x,z:s.z,no:s.no}); s.y1=h<.01?0:h; } };
  return W; }
