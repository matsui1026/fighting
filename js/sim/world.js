// The island: height field, the cells it breaks into, solid props and loot spots. Pure data, no rendering.
import {rng,noise,fbm,ss,clamp,lerp} from './noise.js';
export const SEA=-30, STEP=1.2;
// name, half extents (x,z), height; from the scanned fort, scaled
export const FS=.6, FORT={ thick:[1.35,7.27,7.1], thin:[.82,7.4,7.1], thinS:[.82,3.7,7.1], end:[1.5,2.4,7.1], corner:[1.3,2.2,7.1], tower:[7.2,7.2,11.4] };
export function makeWorld(seed,opt={}){
  const R=rng(seed), rad=opt.radius||74, W={seed,rad,SEA,cells:[],solids:[],trees:[],firs:[],rocks:[],fort:[],barriers:[],logs:[],shrubs:[],spots:[]};
  const sd=seed%997; const outline=a=>rad*(1+.13*noise(Math.cos(a)*1.6+5,Math.sin(a)*1.6,sd)+.05*noise(Math.cos(a)*5,Math.sin(a)*5,sd+3)); W.outline=outline;
  // fracture sites: jittered hex grid, denser at the centre so the end game breaks in smaller bites
  const gap=opt.gap||20.5, sites=[]; for(let j=-6;j<=6;j++) for(let i=-6;i<=6;i++){ let x=(i+(j&1)*.5)*gap,z=j*gap*.87; x+=(R()-.5)*gap*.42; z+=(R()-.5)*gap*.42; const d=Math.hypot(x,z); if(d<outline(Math.atan2(z,x))-gap*.22) sites.push([x,z]); }
  W.sites=sites; const nc=sites.length;
  const warp=(x,z)=>[x+2.6*noise(x*.13,z*.13,sd+11)+.9*noise(x*.45,z*.45,sd+12), z+2.6*noise(x*.13+40,z*.13,sd+13)+.9*noise(x*.45,z*.45+31,sd+14)];
  // only a few sites can be nearest to any patch of ground: list them once per patch
  const BK=gap/2,bk=new Map(),cand=(u,v)=>{ const i=Math.floor(u/BK),j=Math.floor(v/BK),k=(i+64)*128+j+64; let l=bk.get(k); if(!l){ const cx=(i+.5)*BK,cz=(j+.5)*BK,d=sites.map((s,n)=>[Math.hypot(cx-s[0],cz-s[1]),n]).sort((a,b)=>a[0]-b[0]); const lim=d[Math.min(1,nc-1)][0]+BK*1.4143; l=d.filter(e=>e[0]<=lim).map(e=>e[1]); bk.set(k,l); } return l; };
  // signed distance to the cell's border (positive inside)
  W.field=(x,z,only,pad)=>{ const [u,v]=warp(x,z); const l=cand(u,v); let a=1e9,b=1e9,id=-1; if(only!==undefined){ a=Math.hypot(u-sites[only][0],v-sites[only][1]); for(const i of l) if(i!==only){ const x=u-sites[i][0],y=v-sites[i][1],d=Math.sqrt(x*x+y*y); if(d<b) b=d; } id=only; } else for(const i of l){ const x=u-sites[i][0],y=v-sites[i][1],d=Math.sqrt(x*x+y*y); if(d<a){ b=a; a=d; id=i; } else if(d<b) b=d; } const o=outline(Math.atan2(z,x))-Math.hypot(x,z)+1.2*noise(x*.3,z*.3,sd+21); return [id,Math.min((b-a)*.5+(pad||0),o),o]; };
  // ---- relief
  const ca=R()*6.28, fort={x:Math.cos(ca)*6,z:Math.sin(ca)*6,a:R()*6.28}; W.fortAt=fort; const hills=[]; for(let i=0;i<5;i++){ const a=ca+1+i*1.26+R()*.6,d=rad*(.42+R()*.28); hills.push([Math.cos(a)*d,Math.sin(a)*d,11+R()*9,2.4+R()*4.2]); }
  const raw=(x,z)=>{ let h=1.5*fbm(x*.022,z*.022,sd+31,3)*2+.34*fbm(x*.13,z*.13,sd+35,3); for(const [hx,hz,r,k] of hills){ const d=Math.hypot(x-hx,z-hz)/r; h+=k*Math.exp(-d*d*1.4)*(1+.18*noise(x*.2,z*.2,sd+40)); } return h; };
  const fh=1.6; W.raw=(x,z)=>{ const d=Math.hypot(x-fort.x,z-fort.z); return lerp(fh+.10*noise(x*.4,z*.4,sd+50),raw(x,z),ss(17,30,d)); };
  const N=W.N=Math.ceil(rad*1.25*2/STEP/2)*2+1, H0=W.H0=-(N-1)/2*STEP; const H=W.H=new Float32Array(N*N), C=W.C=new Int8Array(N*N), E=W.E=new Float32Array(N*N), G=W.G=new Float32Array(N*N);
  for(let j=0;j<N;j++) for(let i=0;i<N;i++){ const x=H0+i*STEP,z=H0+j*STEP,k=j*N+i; const [id,e,o]=W.field(x,z); H[k]=W.raw(x,z)-.9*ss(2.4,-1,o); C[k]=e>0?id:-1; E[k]=e; }
  // worn paths join the fort with the hills; grass thins there, on slopes and near the rim
  const paths=hills.slice(0,4).map(h=>[h[0],h[1]]); W.pathAt=(x,z)=>{ let m=1e9; for(const [px,pz] of paths){ const dx=px-fort.x,dz=pz-fort.z,L=dx*dx+dz*dz,t=clamp(((x-fort.x)*dx+(z-fort.z)*dz)/L,0,1),b=2.4*Math.sin(t*5+px); const l=Math.sqrt(L); m=Math.min(m,Math.hypot(x-fort.x-dx*t+dz/l*b,z-fort.z-dz*t-dx/l*b)); } return m; };
  for(let j=0;j<N;j++) for(let i=0;i<N;i++){ const x=H0+i*STEP,z=H0+j*STEP,k=j*N+i; const a=H[k],b=H[k+(i<N-1?1:0)],c=H[k+(j<N-1?N:0)]; const sl=Math.hypot(b-a,c-a)/STEP; let g=ss(-.62,.30,fbm(x*.055,z*.055,sd+61,3)*2+.25); g*=ss(.9,2.6,W.pathAt(x,z)+.8*noise(x*.5,z*.5,sd+65)); g*=1-ss(.45,.85,sl); g*=ss(.2,2.2,W.field(x,z)[2]+.6*noise(x*.7,z*.7,sd+66)); const fd=Math.hypot(x-fort.x,z-fort.z); g*=lerp(.25+.6*ss(-.1,.5,noise(x*.3,z*.3,sd+67)),1,ss(9,17,fd)); G[k]=g; }
  const at=(A,x,z)=>{ const u=clamp((x-H0)/STEP,0,N-1.001),v=clamp((z-H0)/STEP,0,N-1.001),i=u|0,j=v|0,f=u-i,g=v-j,k=j*N+i; return f+g<1?A[k]+(A[k+1]-A[k])*f+(A[k+N]-A[k])*g:A[k+N+1]+(A[k+N]-A[k+N+1])*(1-f)+(A[k+1]-A[k+N+1])*(1-g); }; // same diagonal as the mesh
  W.h=(x,z)=>at(H,x,z); W.grass=(x,z)=>at(G,x,z); W.normal=(x,z)=>{ const e=.6,a=W.h(x+e,z)-W.h(x-e,z),b=W.h(x,z+e)-W.h(x,z-e),l=Math.hypot(a,2*e,b); return [-a/l,2*e/l,-b/l]; };
  // fine cell lookup so walking off an edge matches what is drawn
  const M=W.M=Math.ceil(rad*2.5/.4), M0=W.M0=-M*.2, CM=W.CM=new Int8Array(M*M).fill(-1); for(let j=0;j<M;j++) for(let i=0;i<M;i++){ const x=M0+(i+.5)*.4,z=M0+(j+.5)*.4; if(Math.hypot(x,z)>rad*1.24) continue; const [id,e]=W.field(x,z); if(e>0) CM[j*M+i]=id; }
  W.cellAt=(x,z)=>{ const i=Math.floor((x-M0)/.4),j=Math.floor((z-M0)/.4); return i<0||j<0||i>=M||j>=M?-1:CM[j*M+i]; };
  // ---- order in which cells fall: outside in, ending on the cell that holds the fort
  const last=sites.map((s,i)=>[Math.hypot(s[0]-fort.x,s[1]-fort.z),i]).sort((a,b)=>a[0]-b[0]); const order=last.map(([d,i])=>[d+(R()-.5)*gap*.55*(d>gap?1:.3),i]).sort((a,b)=>b[0]-a[0]).map(o=>o[1]); W.order=order;
  for(let i=0;i<nc;i++) W.cells.push({id:i,x:sites[i][0],z:sites[i][1],y:W.h(sites[i][0],sites[i][1]),r:0,nb:new Set(),area:0});
  for(let j=1;j<M-1;j++) for(let i=1;i<M-1;i++){ const c=CM[j*M+i]; if(c<0) continue; const q=W.cells[c]; q.area++; q.r=Math.max(q.r,Math.hypot(M0+(i+.5)*.4-q.x,M0+(j+.5)*.4-q.z)); for(const o of [CM[j*M+i+1],CM[j*M+M+i]]) if(o>=0&&o!==c){ q.nb.add(o); W.cells[o].nb.add(c); } }
  // ---- fort ruin
  const fx=(lx,lz)=>{ const c=Math.cos(fort.a),s=Math.sin(fort.a); return [fort.x+lx*c+lz*s,fort.z-lx*s+lz*c]; }; const piece=(kind,lx,lz,a)=>{ const [x,z]=fx(lx,lz),ang=fort.a+a,y=W.h(x,z)-.12,cell=W.cellAt(x,z),d=FORT[kind]; if(cell<0) return; const p={kind,x,z,y,a:ang,cell}; W.fort.push(p); if(kind==='tower') W.solids.push({t:'c',x,z,r:d[0]*FS,y0:y-3,y1:y+d[2]*FS,cell,ref:p}); else W.solids.push({t:'b',x,z,hx:d[0]*FS,hz:d[1]*FS,a:ang,y0:y-3,y1:y+d[2]*FS,cell,ref:p}); };
  piece('tower',-8.4,-7.6,0); piece('thin',-8.6,2.6,0); piece('thinS',-2.0,-10.2,Math.PI/2); piece('thick',9.4,-3.0,Math.PI); piece('end',9.2,6.6,Math.PI); piece('thinS',1.5,10.0,-Math.PI/2); if(!opt.small){ const [ox,oz]=[hills[2][0]*.9,hills[2][1]*.9]; const y=W.h(ox,oz)-.3,c=W.cellAt(ox,oz); if(c>=0){ const p={kind:'thinS',x:ox,z:oz,y,a:R()*6,cell:c}; W.fort.push(p); const d=FORT.thinS; W.solids.push({t:'b',x:ox,z:oz,hx:d[0]*FS,hz:d[1]*FS,a:p.a,y0:y-3,y1:y+d[2]*FS,cell:c,ref:p}); } }
  // ---- nature: everything belongs to one cell and falls with it
  const free=(x,z,r)=>{ for(const s of W.solids){ const d=Math.hypot(x-s.x,z-s.z); if(d<r+(s.t==='c'?s.r:Math.hypot(s.hx,s.hz)*.9)) return false; } return true; };
  const scatter=(n,r,test,put)=>{ for(let k=0,t=0;k<n&&t<n*40;t++){ const a=R()*6.283,d=Math.sqrt(R())*rad*1.05,x=Math.cos(a)*d,z=Math.sin(a)*d; const [id,e,o]=W.field(x,z); if(id<0||e<r||o<r) continue; if(!free(x,z,r+.7)||!test(x,z,o)) continue; put(x,z,id); k++; } }; const area=(rad/74)**2;
  scatter(13*area,2.4,(x,z)=>W.pathAt(x,z)>3.4,(x,z,cell)=>{ const s=.95+R()*1.0,a=R()*6.28,y=W.h(x,z)-.22*s; W.rocks.push({k:'rockB',x,y,z,s,a,cell}); W.solids.push({t:'c',x,z,r:1.05*s,y0:y-2,y1:y+1.42*s,cell,rock:1}); });
  scatter(20*area,2.0,()=>true,(x,z,cell)=>{ const s=.7+R()*.9,a=R()*6.28,y=W.h(x,z)-.16*s; W.rocks.push({k:'rockA',x,y,z,s,a,cell}); W.solids.push({t:'c',x,z,r:.78*s,y0:y-2,y1:y+.62*s,cell,rock:1}); });
  const wood=(x,z)=>noise(x*.045,z*.045,sd+71)+R()*.35; scatter(34*area,1.1,(x,z)=>wood(x,z)>.10&&W.pathAt(x,z)>2.6&&W.grass(x,z)>.3,(x,z,cell)=>{ const s=1.55+R()*.75,y=W.h(x,z)-.06; W.trees.push({x,y,z,s,a:R()*6.28,cell}); W.solids.push({t:'c',x,z,r:.17*s,y0:y-1,y1:y+2.4*s,cell,tree:1}); });
  scatter(38*area,1.0,(x,z)=>wood(x+60,z)>.05&&W.pathAt(x,z)>2.4&&W.grass(x,z)>.2,(x,z,cell)=>{ const s=.78+R()*.5,y=W.h(x,z)-.05; W.firs.push({x,y,z,s,a:R()*6.28,cell}); W.solids.push({t:'c',x,z,r:.17*s,y0:y-1,y1:y+7*s,cell,tree:1}); });
  scatter(9*area,1.2,(x,z)=>W.pathAt(x,z)<5,(x,z,cell)=>{ const a=R()*6.28,y=W.h(x,z)-.05,s=1.35; W.barriers.push({x,y,z,s,a,cell}); W.solids.push({t:'b',x,z,hx:.77*s,hz:.24*s,a,y0:y-1,y1:y+.81*s,cell}); });
  scatter(90*area,.6,(x,z)=>W.grass(x,z)>.4,(x,z,cell)=>W.shrubs.push({x,y:W.h(x,z),z,s:.7+R()*.8,a:R()*6.28,cell,k:R()<.5?6:7}));
  scatter(opt.spots||78,1.0,(x,z)=>W.spots.every(s=>Math.hypot(s.x-x,s.z-z)>6),(x,z,cell)=>W.spots.push({x,z,y:W.h(x,z),cell}));
  const by=W.byCell=W.cells.map(()=>[]); for(const s of W.solids){ const c=new Set([s.cell]); const r=(s.t==='c'?s.r:Math.hypot(s.hx,s.hz))+1.5; for(let a=0;a<16;a++) for(const f of[.5,1]){ const id=W.cellAt(s.x+Math.cos(a/16*6.283)*r*f,s.z+Math.sin(a/16*6.283)*r*f); if(id>=0) c.add(id); } for(const id of c) by[id].push(s); }
  return W;
}
