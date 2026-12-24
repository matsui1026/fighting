// Visible side of a fighter: skinned body, cloth/hair strands, mask state.
import * as THREE from '../../vendor/three.module.min.js';
import { Rig, BASE, DIM, B } from './rig.js';
import { meshLayer, rigid, merge } from './mesher.js';
import { charMaterials, charUniforms } from './toon.js';
import { MODELS } from '../data/models.js';

const cache={};
const V3=THREE.Vector3;

export function buildModel(id){ // geometry is cached per character
  if(cache[id]) return cache[id];
  const def=MODELS[id](), rig=new Rig(def.body), parts=[], maskParts=[];
  def.layers.forEach((l,i)=>{
    if(l.prims){ const m=meshLayer(rig,l.prims,{k:l.k??.05,cell:(l.cell||.02)*rig.s,inflate:l.inf||0}); (l.mask?maskParts:parts).push({m,layer:i}); }
    (l.rigids||[]).forEach(([bone,geo])=>(l.mask?maskParts:parts).push({m:rigid(rig,bone,geo),layer:i}));
  });
  const geo=merge(parts), maskGeo=maskParts.length?merge(maskParts):null;
  const tex=new THREE.CanvasTexture(def.paint()); tex.anisotropy=4; tex.generateMipmaps=true;
  return cache[id]={def,geo,maskGeo,tex};
}

let crackT=null;
function crackTexture(){
  if(crackT) return crackT; const S=512,c=document.createElement('canvas'); c.width=c.height=S; const g=c.getContext('2d'); g.fillStyle='#000'; g.fillRect(0,0,S,S);
  let seed=7; const R=()=>(seed=(seed*16807)%2147483647)/2147483647; g.lineCap='round'; g.lineJoin='round'; g.globalCompositeOperation='lighten';
  const branch=(x,y,a,len,w,v)=>{ if(len<14||v<30) return; g.strokeStyle=`rgb(${v},${v},${v})`; g.lineWidth=w; g.beginPath(); g.moveTo(x,y); const n=Math.ceil(len/16); for(let i=0;i<n;i++){ a+=(R()-.5)*1.1; x+=Math.cos(a)*16; y+=Math.sin(a)*16; g.lineTo(x,y); if(R()<.33) branch(x,y,a+(R()<.5?-1:1)*(.6+R()*.6),len*.55,w*.65,v-34); } g.stroke(); };
  [[300,150,1.2,230],[300,150,-2.4,150],[196,260,.3,190],[250,330,-1.4,180],[330,300,2.6,160],[256,200,.1,170]].forEach(([x,y,a,l],i)=>branch(x,y,a,l,6.5,250-i*28));
  crackT=new THREE.CanvasTexture(c); return crackT;
}

const RS=6;
class Strands { // every ribbon, tail and lock of hair of one fighter, one draw call
  constructor(defs, u, scale){
    this.scale=scale; this.list=defs.map(d=>({...d,n:d.n||8,pts:[],prev:[]}));
    let nv=0; this.list.forEach(s=>{s.o=nv;nv+=s.n*RS+1;}); this.N=nv;
    const g=this.geo=new THREE.BufferGeometry(); this.P=new Float32Array(nv*3);this.Nr=new Float32Array(nv*3); const T=new Float32Array(nv),L=new Float32Array(nv),idx=[];
    this.list.forEach((s,si)=>{ for(let i=0;i<s.n;i++)for(let j=0;j<RS;j++){ T[s.o+i*RS+j]=i/(s.n-1);L[s.o+i*RS+j]=s.layer; } const tip=s.o+s.n*RS; T[tip]=1;L[tip]=s.layer;
      for(let i=0;i<s.n-1;i++)for(let j=0;j<RS;j++){ const a=s.o+i*RS+j,b=s.o+i*RS+(j+1)%RS,c=a+RS,d=b+RS; idx.push(a,c,b,b,c,d); }
      for(let j=0;j<RS;j++) idx.push(s.o+(s.n-1)*RS+j,tip,s.o+(s.n-1)*RS+(j+1)%RS); });
    g.setAttribute('position',this.pa=new THREE.BufferAttribute(this.P,3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal',this.na=new THREE.BufferAttribute(this.Nr,3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aT',new THREE.BufferAttribute(T,1)); g.setAttribute('aLayer',new THREE.BufferAttribute(L,1)); g.setIndex(idx);
    const m=charMaterials(u,true); this.mats=m; this.meshes=[new THREE.Mesh(g,m.sh),new THREE.Mesh(g,m.out),new THREE.Mesh(g,m.main)]; this.meshes[0].renderOrder=2;this.meshes[1].renderOrder=5;this.meshes[2].renderOrder=6; this.meshes.forEach(q=>q.frustumCulled=false);
    this.ready=false; this.t=Math.random()*9;
  }
  step(rig, grp, th, wind, hidden){ const hc=Math.cos(th),hs=Math.sin(th), rotH=v=>{ const x=v.x; v.x=x*hc-v.z*hs; v.z=x*hs+v.z*hc; return v; };
    const a=new V3(),d=new V3(),r=new V3(),tan=new V3(),sd=new V3(),up=new V3(),c0=new V3(),c1=new V3(),S=this.scale; this.t+=1/60;
    const toW=v=>{ rotH(v); v.x+=grp.x; v.y+=grp.y; v.z+=grp.z; return v; };
    toW(c0.copy(rig.p[0])); toW(c1.copy(rig.p[3]));
    for(const s of this.list){
      const seg=s.len*S/(s.n-1), rootQ=rig.q[s.bone]; toW(rig.at(s.bone,s.at[0]*S,s.at[1]*S,s.at[2]*S,a));
      const tele=this.ready&&s.pts[0].distanceToSquared(a)>1.2;
      if(!this.ready||tele){ for(let i=0;i<s.n;i++){ const t=i/(s.n-1), c=s.curve(t); d.set(c[0]*s.len*S,c[1]*s.len*S,c[2]*s.len*S).applyQuaternion(rootQ); rotH(d); s.pts[i]=a.clone().add(d); s.prev[i]=s.pts[i].clone(); } }
      s.pts[0].copy(a);
      for(let i=1;i<s.n;i++){ const p=s.pts[i],q=s.prev[i],t=i/(s.n-1);
        let vx=(p.x-q.x)*.93,vy=(p.y-q.y)*.93,vz=(p.z-q.z)*.9; q.copy(p); const vm=Math.hypot(vx,vy,vz); if(vm>.25){vx*=.25/vm;vy*=.25/vm;vz*=.25/vm;}
        const wv=Math.sin(this.t*(s.freq||3)-i*.55+(s.ph||0))*(s.wave??.0016);
        p.x+=vx+wind*.0011*(1+Math.sin(this.t*2.3-i*.4+(s.ph||0))*.8)*(s.light??1)+wv*.6; p.y+=vy-(s.g??.0035)+wv; p.z+=vz+wv*.8;
        const c=s.curve(t); d.set(c[0]*s.len*S,c[1]*s.len*S,c[2]*s.len*S).applyQuaternion(rootQ); rotH(d); r.copy(a).add(d); const k=(s.stiff??.1)*(1-t*(s.loose??.75)); p.lerp(r,k); }
      for(let it=0;it<3;it++)for(let i=1;i<s.n;i++){ const p=s.pts[i],q=s.pts[i-1]; d.copy(p).sub(q); const l=d.length()||1e-6; p.copy(q).addScaledVector(d,seg/l);
        if(s.col!==0){ // keep off the torso
          const yy=Math.min(1,Math.max(0,(p.y-c0.y)/(c1.y-c0.y||1))), cx=c0.x+(c1.x-c0.x)*yy, cz=c0.z+(c1.z-c0.z)*yy, rr=(s.col||.12)*S; if(p.y>c0.y-.5&&p.y<c1.y+.1){ const ex=p.x-cx,ez=p.z-cz,e=Math.hypot(ex,ez); if(e<rr){ p.x=cx+ex/(e||1)*rr; p.z=cz+ez/(e||1)*rr; } } }
        if(p.y<.02+grp.floor) p.y=.02+grp.floor; }
      // geometry
      for(let i=0;i<s.n;i++){ const t=i/(s.n-1), p=s.pts[i]; tan.copy(s.pts[Math.min(s.n-1,i+1)]).sub(s.pts[Math.max(0,i-1)]).normalize();
        sd.set(...(s.side||[0,0,1])).applyQuaternion(rootQ); rotH(sd); sd.addScaledVector(tan,-sd.dot(tan)); if(sd.lengthSq()<1e-4) sd.set(.1,0,1).addScaledVector(tan,-tan.z); sd.normalize(); up.crossVectors(sd,tan);
        const w=hidden?0:s.w(t)*S, th=hidden?0:w*(s.flat??1);
        for(let j=0;j<RS;j++){ const an=j/RS*Math.PI*2, cs=Math.cos(an),sn=Math.sin(an), o=(s.o+i*RS+j)*3; this.P[o]=p.x+sd.x*cs*w+up.x*sn*th;this.P[o+1]=p.y+sd.y*cs*w+up.y*sn*th;this.P[o+2]=p.z+sd.z*cs*w+up.z*sn*th;
          let nx=sd.x*cs*th+up.x*sn*w,ny=sd.y*cs*th+up.y*sn*w,nz=sd.z*cs*th+up.z*sn*w; const l=Math.hypot(nx,ny,nz)||1; this.Nr[o]=nx/l;this.Nr[o+1]=ny/l;this.Nr[o+2]=nz/l; }
        if(i===s.n-1){ const o=(s.o+s.n*RS)*3; this.P[o]=p.x+tan.x*w;this.P[o+1]=p.y+tan.y*w;this.P[o+2]=p.z+tan.z*w;this.Nr[o]=tan.x;this.Nr[o+1]=tan.y;this.Nr[o+2]=tan.z; } }
    }
    this.ready=true; this.pa.needsUpdate=true; this.na.needsUpdate=true;
  }
}

export class FighterView {
  constructor(scene, id, alt=0){
    const M=buildModel(id); this.id=id; this.scene=scene; this.def=M.def; this.rig=new Rig(M.def.body); this.group=new THREE.Group(); this.group.matrixAutoUpdate=true;
    const layers=M.def.layers.map(l=>({...l,...(alt&&l.alt?l.alt:{})}));
    this.u=charUniforms(layers); this.u.uB3={value:this.rig.mats}; this.u.uMask.value=M.tex; this.u.uCrackT.value=crackTexture();
    const hb=new Rig(M.def.body); this.u.uHeadO.value.copy(hb.p[B.head]); this.u.uHeadS.value=hb.s;
    const m=charMaterials(this.u,false); this.mats=m;
    const add=(g,mat,ro)=>{ const q=new THREE.Mesh(g,mat); q.frustumCulled=false; q.renderOrder=ro; this.group.add(q); return q; };
    add(M.geo,m.sh,2); add(M.geo,m.out,5); add(M.geo,m.main,6);
    this.mask=[]; if(M.maskGeo){ this.mask=[add(M.maskGeo,m.sh,2),add(M.maskGeo,m.out,5),add(M.maskGeo,m.main,6)]; } this.maskGeo=M.maskGeo;
    this.strands=new Strands(M.def.strands||[],this.u,M.def.body.scale||1); this.strands.meshes.forEach(x=>scene.add(x));
    scene.add(this.group); this.wind=1; this.floor=0; this.hidden=false;
  }
  setMask(on){ this.mask.forEach(m=>m.visible=on); }
  setPose(pose){ this.rig.solve(pose); }
  // heading th: the fighter looks along (cos th, sin th) on the floor
  place(x,y,z,th){ this.x=x;this.y=y;this.z=z;this.th=th;this.hc=Math.cos(th);this.hs=Math.sin(th); this.group.position.set(x,y,z); this.group.rotation.y=-th; }
  // world position of a local point on a bone
  world(bone,x=0,y=0,z=0,out=new V3()){ const s=this.rig.s; this.rig.at(bone,x*s,y*s,z*s,out); const q=out.x; out.x=q*this.hc-out.z*this.hs+this.x; out.y+=this.y; out.z=q*this.hs+out.z*this.hc+this.z; return out; }
  update(sim=true){ this.rig.bake(); if(sim) this.strands.step(this.rig,{x:this.x,y:this.y,z:this.z,floor:this.floor},this.th,this.wind,this.hidden); this.group.visible=!this.hidden; this.strands.meshes.forEach(m=>m.visible=!this.hidden); }
  dispose(){ this.scene.remove(this.group); this.strands.meshes.forEach(m=>this.scene.remove(m)); this.strands.geo.dispose(); [...Object.values(this.mats),...Object.values(this.strands.mats)].forEach(m=>m.dispose()); }
}
