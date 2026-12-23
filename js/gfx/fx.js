// Particles, trails, lightning and projectiles. One instanced draw call for sprites.
import * as THREE from '../../vendor/three.module.min.js';
import { NOISE } from './toon.js';
import { Rig } from './rig.js';
const V3=THREE.Vector3, R=Math.random, rr=(a,b)=>a+(b-a)*R(), TAU=Math.PI*2;
export const EL={ foxfire:['#2f8dff','#eafcff'], magma:['#ff4a12','#ffe27a'], wind:['#14b8a0','#eafff6'], petal:['#a45cf0','#ffe6ff'], bolt:['#ffb300','#ffffff'], ink:['#140f1e','#ff3f6e'], hit:['#ffb32e','#fffdf0'], guard:['#2f6bff','#e8f4ff'], gold:['#f2a516','#fff6cf'], paper:['#d8334a','#fff7ea'], dust:['#b9ab98','#efe6d6'] };
const CC={}; const col=h=>CC[h]||(CC[h]=new THREE.Color(h));
const SP={ splat:0,streak:1,enso:2,flame:3,petal:4,feather:5,spark:6,puff:7,glow:8,shard:9,rock:10,crescent:11,burst:12,leaf:13,bar:14,snow:15 };

function atlas(){ const N=256,c=document.createElement('canvas'); c.width=c.height=N*4; const g=c.getContext('2d'); let seed=11; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  // red channel = blend toward the bright core colour, alpha = shape
  const cell=(i,fn)=>{ g.save(); g.translate((i%4)*N+N/2,(i>>2)*N+N/2); g.beginPath(); g.rect(-N/2,-N/2,N,N); g.clip(); fn(); g.restore(); }; const E='rgb(0,0,0)',M='rgb(130,0,0)',K='rgb(255,0,0)';
  const blob=(r,j,n,fill)=>{ g.fillStyle=fill; g.beginPath(); for(let i=0;i<=n;i++){ const a=i/n*TAU,q=r*(1+(i%n?rnd()-.5:0)*j); i?g.lineTo(Math.cos(a)*q,Math.sin(a)*q):g.moveTo(q,0); } g.closePath(); g.fill(); };
  cell(0,()=>{ blob(52,.35,22,E); for(let i=0;i<26;i++){ const a=rnd()*TAU,d=50+rnd()*62,r=(1-(d-50)/70)*13+2; g.save(); g.rotate(a); g.fillStyle=E; g.beginPath(); g.ellipse(d,0,r*1.9,r,0,0,TAU); g.fill(); if(rnd()<.5){ g.beginPath(); g.moveTo(30,-7); g.lineTo(d,-1); g.lineTo(d,1); g.lineTo(30,7); g.fill(); } g.restore(); } blob(26,.3,14,M); });
  cell(1,()=>{ for(let i=0;i<30;i++){ const y=(rnd()-.5)*44*(1-Math.abs(i/30-.5)*.4),x=-118+rnd()*30,l=130+rnd()*90; g.fillStyle=Math.abs(y)<9?K:Math.abs(y)<16?M:E; g.beginPath(); g.moveTo(x,y); g.quadraticCurveTo(x+l*.6,y-4-rnd()*4,x+l,y*.2); g.quadraticCurveTo(x+l*.6,y+4+rnd()*3,x,y+2); g.fill(); } });
  cell(2,()=>{ for(let i=0;i<34;i++){ const r=84+rnd()*24,a=rnd()*1.2-.6+4.4; g.strokeStyle=r>100?E:r>92?M:K; g.lineWidth=1.5+rnd()*4; g.beginPath(); g.arc(0,0,r,a,a+4.6+rnd()*1.3); g.stroke(); } });
  const flame=(s,f)=>{ g.fillStyle=f; g.beginPath(); g.moveTo(0,-112*s); g.bezierCurveTo(14*s,-60*s,64*s,-34*s,54*s,30*s); g.bezierCurveTo(48*s,78*s,-48*s,78*s,-54*s,30*s); g.bezierCurveTo(-58*s,4*s,-28*s,-8*s,-30*s,-44*s); g.bezierCurveTo(-10*s,-30*s,-2*s,-70*s,0,-112*s); g.fill(); };
  cell(3,()=>{ flame(1,E); g.translate(0,16); flame(.72,M); g.translate(0,12); flame(.44,K); });
  cell(4,()=>{ const p=(s,f)=>{ g.fillStyle=f; g.beginPath(); g.moveTo(0,78*s); g.bezierCurveTo(72*s,28*s,54*s,-66*s,14*s,-82*s); g.lineTo(0,-60*s); g.lineTo(-14*s,-82*s); g.bezierCurveTo(-54*s,-66*s,-72*s,28*s,0,78*s); g.fill(); }; p(1,M); g.translate(0,8); p(.6,K); });
  cell(5,()=>{ g.fillStyle=E; g.beginPath(); g.moveTo(0,-116); g.bezierCurveTo(44,-60,40,50,4,96); g.lineTo(-4,96); g.bezierCurveTo(-36,40,-34,-60,0,-116); g.fill(); g.fillStyle=M; g.beginPath(); g.moveTo(0,-116); g.bezierCurveTo(40,-60,30,30,2,80); g.fill(); g.strokeStyle=K; g.lineWidth=5; g.beginPath(); g.moveTo(0,-100); g.lineTo(0,118); g.stroke(); });
  const star=(n,r1,r2,f,j=0)=>{ g.fillStyle=f; g.beginPath(); for(let i=0;i<n*2;i++){ const a=i/(n*2)*TAU-Math.PI/2,q=(i%2?r2:r1*(1-rnd()*j)); g.lineTo(Math.cos(a)*q,Math.sin(a)*q); } g.closePath(); g.fill(); };
  cell(6,()=>{ star(4,122,15,M); star(4,92,12,K); });
  cell(7,()=>{ const pu=(s,f)=>{ g.fillStyle=f; for(const [x,y,r] of [[0,8,52],[-46,20,36],[46,22,38],[-22,-26,38],[26,-24,36]]){ g.beginPath(); g.arc(x*s,y*s,r*s,0,TAU); g.fill(); } }; pu(1.1,E); g.translate(-6,-8); pu(.86,M); g.translate(-8,-8); pu(.46,K); });
  cell(8,()=>{ const q=g.createRadialGradient(0,0,0,0,0,122); q.addColorStop(0,'rgba(255,0,0,1)'); q.addColorStop(.25,'rgba(160,0,0,.62)'); q.addColorStop(1,'rgba(0,0,0,0)'); g.fillStyle=q; g.fillRect(-128,-128,256,256); });
  cell(9,()=>{ g.fillStyle=E; g.beginPath(); g.moveTo(-20,-96); g.lineTo(62,20); g.lineTo(-44,88); g.closePath(); g.fill(); g.fillStyle=K; g.beginPath(); g.moveTo(-20,-96); g.lineTo(62,20); g.lineTo(-10,20); g.closePath(); g.fill(); });
  cell(10,()=>{ blob(82,.3,9,E); g.translate(-10,-14); blob(56,.3,8,M); g.translate(-8,-10); blob(24,.3,6,K); });
  cell(11,()=>{ const cr=(s,f)=>{ g.fillStyle=f; g.beginPath(); g.arc(-70,0,150*s,-.92,.92); g.arc(-122,0,166*s,.72,-.72,true); g.closePath(); g.fill(); }; cr(1,E); g.translate(4,0); g.scale(.98,.84); cr(.985,M); g.scale(1,.8); g.translate(3,0); cr(.97,K); });
  cell(12,()=>{ star(13,124,46,E,.4); star(13,96,40,M,.4); star(11,66,28,K,.3); });
  cell(13,()=>{ g.fillStyle=E; g.beginPath(); g.moveTo(0,-110); g.quadraticCurveTo(34,0,0,110); g.quadraticCurveTo(-34,0,0,-110); g.fill(); g.fillStyle=K; g.beginPath(); g.moveTo(0,-110); g.quadraticCurveTo(30,0,0,110); g.fill(); });
  cell(14,()=>{ g.fillStyle=E; g.fillRect(-128,-64,256,128); g.fillStyle=M; g.fillRect(-128,-42,256,84); g.fillStyle=K; g.fillRect(-128,-24,256,48); });
  cell(15,()=>{ g.fillStyle=K; g.beginPath(); g.arc(0,0,60,0,TAU); g.fill(); });
  const t=new THREE.CanvasTexture(c); t.anisotropy=2; t.premultiplyAlpha=false; return t; }

const MAX=720;
export class FX{
  constructor(scene){ this.scene=scene; const q=new THREE.PlaneGeometry(1,1), g=new THREE.InstancedBufferGeometry(); g.index=q.index; g.setAttribute('position',q.attributes.position); g.setAttribute('uv',q.attributes.uv);
    const A=(n,s)=>{ const a=new THREE.InstancedBufferAttribute(new Float32Array(MAX*s),s).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n,a); return a; }; this.aP=A('iP',4);this.aA=A('iA',4);this.a1=A('i1',4);this.a2=A('i2',4); this.g=g;
    this.mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,uniforms:{uT:{value:atlas()}},
      vertexShader:`attribute vec4 iP,iA,i1,i2; varying vec2 vU; varying vec4 v1,v2; void main(){ float ce=mod(iA.w,32.); vU=(vec2(mod(ce,4.),3.-floor(ce/4.))+uv*.98+.01)*.25; v1=i1;v2=i2; vec2 p=position.xy*iA.xy; float c=cos(iA.z),s=sin(iA.z); p=mat2(c,s,-s,c)*p; vec4 w=vec4(iP.xyz,1.); if(iP.w>.5) w.xyz+=vec3(p.x,.0,p.y); else { vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),u=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); w.xyz+=r*p.x+u*p.y; } gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader:`uniform sampler2D uT; varying vec2 vU; varying vec4 v1,v2; void main(){ vec4 t=texture2D(uT,vU); float a=t.a*v1.a; if(a<.01) discard; vec3 c=mix(v1.rgb,v2.rgb,smoothstep(.1,.9,t.r)); gl_FragColor=vec4(c*a,a*(1.-v2.a)); }`});
    this.mesh=new THREE.Mesh(g,this.mat); this.mesh.frustumCulled=false; this.mesh.renderOrder=12; scene.add(this.mesh);
    this.ps=[]; this.im=[]; this.trails=[]; this.tmp=new V3(); this.tmp2=new V3(); this.col=col; this.scale=1; this.initTails(); }
  // --- emitters
  p(o){ if(this.ps.length<MAX-160) this.ps.push({vx:0,vy:0,vz:0,g:0,dr:.92,s:.2,s1:null,sx:1,rot:0,vr:0,life:20,a:1,add:0,floor:0,z:0,cell:'glow',e:'hit',fade:.4,...o,t:0}); }
  im1(x,y,z,s,cell,e,o={}){ this.im.push({x,y,z,s,sx:o.sx||1,rot:o.rot||0,cell,e,a:o.a??1,add:o.add||0,flat:o.flat||0}); }
  bar(x0,y0,z0,x1,y1,z1,w,e,o={}){ this.im1((x0+x1)/2,(y0+y1)/2,(z0+z1)/2,w,'bar',e,{sx:Math.hypot(x1-x0,y1-y0)/w,rot:Math.atan2(y1-y0,x1-x0),...o}); }
  sparks(x,y,z,n,e,pw=1,dir=0){ for(let i=0;i<n;i++){ const a=dir?rr(-.9,.9)+(dir<0?Math.PI:0):R()*TAU,v=rr(.05,.17)*pw; this.p({x,y,z:z+rr(-.1,.2),vx:Math.cos(a)*v,vy:Math.sin(a)*v+.02,g:.005,s:rr(.10,.24)*pw,sx:2.2,rot:a,align:1,cell:'streak',e,life:rr(10,22),dr:.90}); } }
  burst(x,y,z,e,s=1){ const r=R()*TAU; this.p({x,y,z,s:.75*s,s1:1.35*s,rot:r,cell:'burst',e,life:8,fade:.6}); this.p({x,y,z:z-.02,s:.5*s,s1:2.0*s,rot:r+1,cell:'enso',e,life:14,fade:.7}); this.p({x,y,z:z+.02,s:1.6*s,s1:.4*s,cell:'glow',e,life:9,add:1}); }
  splat(x,y,z,s=1,dir=1){ for(let i=0;i<3*s;i++) this.p({x:x+rr(-.1,.1),y:y+rr(-.1,.1),z:z-.05,vx:dir*rr(.01,.06),vy:rr(-.01,.04),s:rr(.25,.6)*s,s1:rr(.5,.9)*s,rot:R()*TAU,cell:'splat',e:'ink',life:rr(12,22),fade:.6}); }
  flame(x,y,z,s,e,n=1,vx=0){ for(let i=0;i<n;i++) this.p({x:x+rr(-.08,.08)*s,y:y+rr(-.08,.08)*s,z:z+rr(-.1,.1),vx:vx+rr(-.012,.012),vy:rr(.012,.035),s:rr(.28,.5)*s,s1:.05,rot:rr(-.35,.35)-vx*4,cell:'flame',e,life:rr(12,22),dr:.95,fade:.8,add:e==='ink'?0:.25}); }
  dust(x,y,n=6,s=1,dir=0){ for(let i=0;i<n;i++){ const q=dir||(i%2?1:-1); this.p({x:x+rr(-.15,.15),y:y+rr(.04,.14),z:rr(-.2,.3),vx:q*rr(.01,.06)*s,vy:rr(.002,.02),s:rr(.18,.34)*s,s1:rr(.4,.62)*s,rot:rr(-.5,.5),cell:'puff',e:'dust',life:rr(16,30),a:.85,fade:.6,dr:.90}); } }
  shard(x,y,z,n,e,pw=1,cell='shard'){ for(let i=0;i<n;i++){ const a=rr(.2,2.9); this.p({x:x+rr(-.2,.2),y,z:z+rr(-.2,.3),vx:Math.cos(a)*rr(.03,.12)*pw,vy:Math.sin(a)*rr(.06,.17)*pw,g:.0075,s:rr(.08,.24)*pw,rot:R()*TAU,vr:rr(-.3,.3),cell,e,life:rr(26,46),dr:.985,fade:.25}); } }
  scatter(x,y,z,n,cell,e,pw=1){ for(let i=0;i<n;i++){ const a=R()*TAU,v=rr(.02,.12)*pw; this.p({x,y,z:z+rr(-.3,.5),vx:Math.cos(a)*v,vy:Math.sin(a)*v,g:.0006,s:rr(.10,.22),rot:R()*TAU,vr:rr(-.18,.18),cell,e,life:rr(26,60),dr:.93,fade:.3}); } }
  ring(x,y,e,s=2,life=18){ this.p({x,y:y+.03,z:0,s:.3,s1:s,cell:'enso',e,life,flat:1,fade:.7,rot:R()*6}); }
  bolt(x0,y0,z0,x1,y1,z1,w=.1,e='bolt',jag=.22,n=9){ let px=x0,py=y0; for(let i=1;i<=n;i++){ const u=i/n, j=i===n?0:jag; const x=x0+(x1-x0)*u+rr(-j,j),y=y0+(y1-y0)*u+rr(-j,j)*.4; this.bar(px,py,z0,x,y,z1,w*(1.15-.4*u),e,{add:.15}); if(R()<.22&&w>.05) this.bolt(x,y,z0,x+rr(-.6,.6),y-rr(.2,.7),z1,w*.45,e,jag*.6,4); px=x;py=y; } }
  element(el,x,y,z,s=1,dir=1){ switch(el){
    case 'foxfire': this.flame(x,y,z,1.1*s,'foxfire',5,0); this.sparks(x,y,z,4,'foxfire',s); break;
    case 'magma': this.flame(x,y,z,1.0*s,'magma',4); this.shard(x,y,z,3,'magma',s,'rock'); break;
    case 'wind': this.scatter(x,y,z,4,'feather','wind',s); this.p({x,y,z,s:.5*s,s1:1.7*s,rot:R()*6,cell:'enso',e:'wind',life:12,fade:.8,a:.8}); break;
    case 'petal': this.scatter(x,y,z,9,'petal','petal',s); break;
    case 'bolt': for(let i=0;i<3;i++){ const a=R()*TAU; this.bolt(x,y,z,x+Math.cos(a)*.9*s,y+Math.sin(a)*.9*s,z,.06*s,'bolt',.13,5); } this.sparks(x,y,z,5,'bolt',s); break;
    case 'ink': this.splat(x,y,z,s,dir); break; } }
  // --- trails: brush strokes swept by a limb or blade
  trail(view,anim){ const t={view,anim,rig:new Rig(view.def.body),pts:[]}; const N=72; t.N=N; const g=new THREE.BufferGeometry(); t.pos=new Float32Array(N*2*3); const uv=new Float32Array(N*4),idx=[]; for(let i=0;i<N;i++){ uv.set([0,0,0,1],i*4); if(i<N-1) idx.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2); } g.setAttribute('position',t.pa=new THREE.BufferAttribute(t.pos,3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv',t.ua=new THREE.BufferAttribute(uv,2).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx); t.uv=uv; t.g=g;
    t.mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,uniforms:{c1:{value:new THREE.Color()},c2:{value:new THREE.Color()},uS:{value:0}},vertexShader:`varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
      fragmentShader:NOISE+`varying vec2 vU; uniform vec3 c1,c2; uniform float uS; void main(){ float age=vU.x; float n=vn(vec2(vU.y*22.+uS,age*2.5))*.7+vn(vec2(vU.y*60.,age*5.+uS))*.3; float a=step(age*1.05,n*.75+.32-.25*pow(1.-vU.y,2.)); a*=smoothstep(0.,.10,vU.y); if(a<.02) discard; float k=smoothstep(.55,.95,vU.y)*(1.-age); vec3 c=mix(c1,c2,step(.38,k+n*.25)); float al=a*(1.-age*age)*.94; gl_FragColor=vec4(c*al,al); }`});
    t.mesh=new THREE.Mesh(g,t.mat); t.mesh.frustumCulled=false; t.mesh.renderOrder=11; this.scene.add(t.mesh); this.trails.push(t); return t; }
  stepTrail(t,f,active){ const TIP={goura:[.30,1.0],shion:[.62,1.38],hayate:[.05,.42],okina:[.16,1.26]}, s=t.rig.s;
    for(const p of t.pts) p.age+=1; t.pts=t.pts.filter(p=>p.age<11);
    if(active&&f.mv&&f.mv.tr&&f.sf>=f.mv.tr[0]&&f.sf<=f.mv.tr[1]&&!f.hidden&&f.stop<=0){ const k=f.mv.tr[2], el=EL[f.c.el]; t.mat.uniforms.c1.value.set(f.mv.isEx||f.mv.lvl>=3?el[0]:f.c.el==='ink'?'#1c1428':f.c.col); t.mat.uniforms.c2.value.set(f.mv.isEx?'#fff6cf':f.mv.lvl>=3?el[1]:'#fff8ec'); const n=4; if(k!==t.k){ t.pts=[]; t.k=k; }
      for(let i=1;i<=n;i++){ const tt=f.sf-1+i/n; t.rig.solve(t.anim.sub(f,Math.max(0,tt))); const a=new V3(),b=new V3(), fx=(t.px??f.x)+(f.x-(t.px??f.x))*i/n, fy=(t.py??f.y)+(f.y-(t.py??f.y))*i/n;
        if(k==='w'){ const q=TIP[f.id]||[0,.4]; t.rig.at(17,0,q[0]*s,0,a); t.rig.at(17,0,q[1]*s,0,b); } else { const bi={lh:7,rh:10,lf:13,rf:16}[k]; const ft=k[1]==='f'; t.rig.at(bi,ft?.07*s:0,ft?-.03*s:.05*s,0,b); a.copy(b); const L=t.lp; if(L){ const dx=b.x*f.face+fx-L.x,dy=b.y+fy-L.y,l=Math.hypot(dx,dy)||1; a.x+=dy/l*.09*f.face; a.y-=dx/l*.09; b.x-=dy/l*.09*f.face; b.y+=dx/l*.09; } }
        for(const v of [a,b]){ v.x=v.x*f.face+fx; v.y+=fy; } t.lp={x:(a.x+b.x)/2,y:(a.y+b.y)/2}; if(k==='w'||t.pts.length||i>1) t.pts.unshift({a,b,age:1-i/n}); } }
    else { t.lp=null; } t.px=f.x; t.py=f.y; if(t.pts.length>t.N) t.pts.length=t.N;
    for(let i=0;i<t.N;i++){ const p=t.pts[Math.min(i,t.pts.length-1)]; if(!p){ t.pos.fill(0); break; } t.pos.set([p.a.x,p.a.y,p.a.z,p.b.x,p.b.y,p.b.z],i*6); const u=Math.min(1,p.age/11); t.uv[i*4]=u;t.uv[i*4+2]=u; } t.mesh.visible=t.pts.length>1; t.pa.needsUpdate=true;t.ua.needsUpdate=true; t.mat.uniforms.uS.value=(f.mv?f.mv.tot:0)*.37; }
  // --- the nine spectral tails of Kohaku's super
  initTails(){ const N=9,S=22,Q=7,P=[],I=[]; for(let k=0;k<N;k++){ const o=P.length/3; for(let i=0;i<S;i++)for(let j=0;j<Q;j++) P.push(i/(S-1),j/Q*TAU,k); for(let i=0;i<S-1;i++)for(let j=0;j<Q;j++){ const a=o+i*Q+j,b=o+i*Q+(j+1)%Q; I.push(a,a+Q,b,b,a+Q,b+Q); } } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setIndex(I);
    this.tU={uRoot:{value:new V3()},uEnd:{value:Array.from({length:N},()=>new V3())},uG:{value:new Float32Array(N)},uT:{value:0},uF:{value:1}};
    const vs=(o)=>`uniform vec3 uRoot; uniform vec3 uEnd[9]; uniform float uG[9]; uniform float uT; uniform float uF; varying float vT; varying vec3 vN; vec3 cv(float t,int k){ float fk=float(k); float a=(fk-4.)*.30; vec3 e=uEnd[k]; vec3 c1=uRoot+vec3(-uF*(.9+.2*cos(a)),.5+cos(a)*1.0,sin(a)*1.2); vec3 c2=vec3(mix(uRoot.x,e.x,.35),uRoot.y+.9+cos(a)*1.4,sin(a)*1.6); float u=1.-t; vec3 p=u*u*u*uRoot+3.*u*u*t*c1+3.*u*t*t*c2+t*t*t*e; p+=vec3(sin(uT*7.+t*9.+fk),cos(uT*6.+t*8.+fk*2.),sin(uT*5.+t*7.+fk))*.06*t; return p; }
      void main(){ int k=int(position.z+.5); float t=position.x*uG[k]; vT=position.x; vec3 p=cv(t,k),q=cv(t+.02,k); vec3 T=normalize(q-p); vec3 s=normalize(cross(T,vec3(.1,.2,1.))),u=cross(s,T); float r=.13*sin(min(1.,vT*1.05)*2.9+.12)*step(.01,uG[k])${o}; vec3 n=s*cos(position.y)+u*sin(position.y); vN=n; gl_Position=projectionMatrix*viewMatrix*vec4(p+n*r,1.); }`;
    const m1=new THREE.ShaderMaterial({uniforms:this.tU,vertexShader:vs(''),fragmentShader:`varying float vT; varying vec3 vN; void main(){ float l=step(.1,dot(vN,normalize(vec3(.4,.8,.5)))); vec3 c=mix(vec3(.92,.98,1.),vec3(.18,.55,1.),smoothstep(.35,1.,vT)); c=mix(c*vec3(.62,.72,1.),c,l); gl_FragColor=vec4(c,1.); }`});
    const m2=new THREE.ShaderMaterial({uniforms:this.tU,side:THREE.BackSide,vertexShader:vs('+.022*step(.01,uG[k])'),fragmentShader:`void main(){ gl_FragColor=vec4(.05,.12,.4,1.); }`}); this.tails=[new THREE.Mesh(g,m2),new THREE.Mesh(g,m1)]; this.tails.forEach((m,i)=>{m.frustumCulled=false;m.renderOrder=7+i;m.visible=false;this.scene.add(m);}); this.tailOn=0; }
  tailsStart(){ this.tailOn=170; this.tU.uG.value.fill(0); this.tHit=new Array(9).fill(-1); }
  tailStrike(k,x,y){ this.tHit[k]=0; this.tU.uEnd.value[k].set(x,y,rr(-.1,.2)); }
  stepTails(root,face,ox,oy){ if(this.tailOn<=0){ this.tails[0].visible=this.tails[1].visible=false; return; } this.tailOn--; const G=this.tU.uG.value; this.tU.uRoot.value.copy(root); this.tU.uF.value=face; this.tU.uT.value+=1/60; const out=this.tailOn<30;
    for(let k=0;k<9;k++){ if(this.tHit[k]>=0) this.tHit[k]++; const h=this.tHit[k]; const tgt=out?0:h<0?.42:h<4?1:.86; G[k]+=(tgt-G[k])*(h>=0&&h<4?.55:.12); const e=this.tU.uEnd.value[k]; if(h<0) e.set(ox,oy,0); else { e.x+=(ox-e.x)*.1; e.y+=(oy+((k%3)-1)*.25-e.y)*.1; } } this.tails.forEach(m=>m.visible=true); }
  // --- projectiles
  proj(p,f){ const {x,y,age}=p, r=p.r, fc=p.face; switch(p.kind){
    case 'foxfire': { const s=r*(p.big?4.4:4.0); this.im1(x,y,.05,s*1.7,'glow','foxfire',{add:1,a:.8}); this.im1(x+.02*fc,y,.08,s*1.05,'flame','foxfire',{rot:fc*1.57+Math.sin(age*.6)*.15,sx:.9}); this.im1(x+fc*.1,y,.1,s*.45,'spark','foxfire',{rot:age*.2}); if(age%2===0) this.flame(x-fc*r,y,0,r*3.4,'foxfire',1,-fc*.01); break; }
    case 'quake': { const h=p.big?1.5:1; if(age%2===0){ this.shard(x,.05,.1,3,'magma',h*.9,'rock'); this.flame(x,.18,.1,1.3*h,'magma',2); this.dust(x,.05,2,h); } this.im1(x,.35*h,.1,1.5*h,'burst','magma',{rot:age}); this.im1(x,.05,0,1.8*h,'enso','magma',{flat:1,rot:age*.3}); break; }
    case 'feather': this.im1(x,y,.05,p.big?.52:.42,'feather','wind',{rot:-fc*1.57+Math.atan2(p.vy,Math.abs(p.vx))*fc}); this.im1(x-fc*.25,y,.04,.12,'streak','wind',{sx:5,rot:fc>0?0:Math.PI,a:.7}); break;
    case 'petal': { const n=p.small?4:p.big?13:9; for(let i=0;i<n;i++){ const a=age*.22+i/n*TAU, q=r*(p.small?.7:1.0)*(1+.2*Math.sin(age*.3+i*2)); this.im1(x+Math.cos(a)*q,y+Math.sin(a)*q*1.05,.1+Math.sin(a*2)*.1,p.small?.17:.24,'petal','petal',{rot:a+age*.1}); } this.im1(x,y,.02,r*2.6,'enso','petal',{rot:-age*.25,a:.9}); this.im1(x,y,.0,r*4,'glow','petal',{add:1,a:.5}); if(age%4===0) this.scatter(x,y,0,1,'petal','petal',.3); break; }
    case 'crescent': { const an=Math.atan2(p.vy,Math.abs(p.vx)); this.im1(x,y,.06,r*(p.big?4.4:4.0),'crescent','ink',{rot:fc>0?an:Math.PI-an}); if(age%2===0) this.p({x:x-fc*.2,y:y+rr(-.3,.3),z:0,vx:-fc*.01,s:rr(.15,.35),s1:.05,rot:R()*6,cell:'splat',e:'ink',life:14}); break; }
    case 'thunder': { const h=p.big?1.5:1; for(let i=0;i<(p.big?3:2);i++) this.bolt(x+rr(-.5,.5),6,.1,x+rr(-.08,.08),.02,.1,.17*h*(1-age/16),'bolt',.32,10); this.im1(x,.05,0,2.4*h,'enso','bolt',{flat:1,rot:age}); this.im1(x,1.2,0,3*h,'glow','bolt',{add:1,a:.7}); if(age<2){ this.shard(x,.1,.1,8,'bolt',1,'rock'); this.burst(x,.3,.1,'bolt',1.3*h); this.sparks(x,.4,.1,10,'bolt',1.4); } break; } } }
  // --- frame
  step(){ for(const q of this.ps){ q.t++; q.vx*=q.dr;q.vz*=q.dr; q.vy=q.vy*q.dr-q.g; q.x+=q.vx;q.y+=q.vy;q.z+=q.vz; q.rot+=q.vr; if(q.g>0.004&&q.y<.04&&q.vy<0){ q.y=.04; q.vy*=-.35; q.vx*=.6; q.vr*=.5; } if(q.align) q.rot=Math.atan2(q.vy,q.vx); } this.ps=this.ps.filter(q=>q.t<q.life); }
  clearFrame(){ this.im.length=0; }
  flush(){ let n=0; const P=this.aP.array,A=this.aA.array,a=this.a1.array,b=this.a2.array; const put=(x,y,z,flat,sx,sy,rot,cell,e,al,ad)=>{ if(n>=MAX) return; const c=EL[e]||EL.hit,c1=col(c[0]),c2=col(c[1]),i=n*4; P[i]=x;P[i+1]=y;P[i+2]=z;P[i+3]=flat; A[i]=sx;A[i+1]=sy;A[i+2]=rot;A[i+3]=SP[cell]; a[i]=c1.r;a[i+1]=c1.g;a[i+2]=c1.b;a[i+3]=al; b[i]=c2.r;b[i+1]=c2.g;b[i+2]=c2.b;b[i+3]=ad; n++; };
    for(const q of this.im) put(q.x,q.y,q.z,q.flat,q.s*q.sx,q.s,q.rot,q.cell,q.e,q.a,q.add);
    for(const q of this.ps){ const u=q.t/q.life, e=1-(1-u)*(1-u), s=q.s1===null?q.s*(1-u*.6):q.s+(q.s1-q.s)*e, al=q.a*(u>1-q.fade?(1-u)/q.fade:1); put(q.x,q.y,q.z,q.flat||0,s*q.sx,s,q.rot,q.cell,q.e,al,q.add); }
    this.g.instanceCount=n; for(const k of [this.aP,this.aA,this.a1,this.a2]){ k.needsUpdate=true; } }
  clear(){ this.ps.length=0; this.im.length=0; this.tailOn=0; for(const t of this.trails){ this.scene.remove(t.mesh); t.g.dispose(); t.mat.dispose(); } this.trails=[]; }
}
