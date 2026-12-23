// Smooth organic meshes from signed-distance primitives (naive surface nets),
// with skin weights derived from the same primitives.
import * as THREE from '../../vendor/three.module.min.js';

// primitives are given in the local space of a bone
export const cap=(bone,a,b,r1,r2=r1,o={})=>({t:0,bone,a,b,r1,r2,...o});
export const ell=(bone,c,r,o={})=>({t:1,bone,a:c,r,...o});

const v=new THREE.Vector3(), w=new THREE.Vector3(), n=new THREE.Vector3();

function prep(rig, prims){
  const s=rig.s;
  return prims.map(p=>{
    const q={...p, iq:rig.q[p.bone].clone().invert(), o:rig.p[p.bone], s};
    const f=p.f||[1,1,1]; // non-uniform flattening of capsules
    const R=p.t===0?Math.max(p.r1,p.r2)*Math.max(...f):Math.max(...p.r);
    q.f=f; q.k=p.k;
    const c=[p.a,p.t===0?p.b:p.a].map(a=>rig.at(p.bone,a[0]*s,a[1]*s,a[2]*s,new THREE.Vector3()));
    q.box=new THREE.Box3().setFromPoints(c).expandByScalar(R*s);
    if(p.t===0){ const d=[p.b[0]-p.a[0],p.b[1]-p.a[1],p.b[2]-p.a[2]]; q.d=d; q.l2=d[0]*d[0]+d[1]*d[1]+d[2]*d[2]||1e-9; }
    return q;
  });
}
function dist(p,x,y,z){
  const s=p.s,o=p.o,q=p.iq;
  // inverse-rotate into the bone frame
  const px=x-o.x,py=y-o.y,pz=z-o.z; const {x:qx,y:qy,z:qz,w:qw}=q;
  const ix=qw*px+qy*pz-qz*py, iy=qw*py+qz*px-qx*pz, iz=qw*pz+qx*py-qy*px, iw=-qx*px-qy*py-qz*pz;
  const lx=(ix*qw+iw*-qx+iy*-qz-iz*-qy)/s, ly=(iy*qw+iw*-qy+iz*-qx-ix*-qz)/s, lz=(iz*qw+iw*-qz+ix*-qy-iy*-qx)/s;
  let d;
  if(p.t===0){
    const ax=lx-p.a[0],ay=ly-p.a[1],az=lz-p.a[2],b=p.d;
    let t=(ax*b[0]+ay*b[1]+az*b[2])/p.l2; t=t<0?0:t>1?1:t;
    const f=p.f, dx=(ax-b[0]*t)/f[0],dy=(ay-b[1]*t)/f[1],dz=(az-b[2]*t)/f[2];
    d=(Math.sqrt(dx*dx+dy*dy+dz*dz)-(p.r1+(p.r2-p.r1)*t))*Math.min(f[0],f[1],f[2]);
  } else {
    const dx=lx-p.a[0],dy=ly-p.a[1],dz=lz-p.a[2],r=p.r;
    const k0=Math.sqrt((dx/r[0])**2+(dy/r[1])**2+(dz/r[2])**2), k1=Math.sqrt((dx/r[0]**2)**2+(dy/r[1]**2)**2+(dz/r[2]**2)**2)||1e-6;
    d=k0*(k0-1)/k1; if(k0<1e-3) d=-Math.min(r[0],r[1],r[2]);
  }
  if(p.cut){ const c=p.cut; const e=(lx*c[0]+ly*c[1]+lz*c[2])-c[3]; if(e>d) d=e; }
  return d*s;
}
const smin=(a,b,k)=>{ const h=Math.max(k-Math.abs(a-b),0)/k; return Math.min(a,b)-h*h*k*.25; };

function field(ps,k,x,y,z){ let d=9; for(const p of ps){ const e=dist(p,x,y,z); d=p.sub?-smin(-d,e,.01):smin(d,e,p.k||k); } return d; }

// Returns {pos,nor,idx,si,sw}
export function meshLayer(rig, prims, {k=.05, cell=.02, inflate=0}={}){
  const ps=prep(rig,prims), add=ps.filter(p=>!p.sub);
  const bb=new THREE.Box3(); add.forEach(p=>bb.union(p.box)); bb.expandByScalar(k+cell*2+inflate);
  const nx=Math.ceil((bb.max.x-bb.min.x)/cell)+1, ny=Math.ceil((bb.max.y-bb.min.y)/cell)+1, nz=Math.ceil((bb.max.z-bb.min.z)/cell)+1;
  const F=new Float32Array(nx*ny*nz).fill(1), O=bb.min;
  for(const p of ps){
    const pk=p.sub?.01:(p.k||k), m=pk+cell*2+inflate;
    const x0=Math.max(0,Math.floor((p.box.min.x-m-O.x)/cell)),x1=Math.min(nx-1,Math.ceil((p.box.max.x+m-O.x)/cell));
    const y0=Math.max(0,Math.floor((p.box.min.y-m-O.y)/cell)),y1=Math.min(ny-1,Math.ceil((p.box.max.y+m-O.y)/cell));
    const z0=Math.max(0,Math.floor((p.box.min.z-m-O.z)/cell)),z1=Math.min(nz-1,Math.ceil((p.box.max.z+m-O.z)/cell));
    for(let z=z0;z<=z1;z++)for(let y=y0;y<=y1;y++){ let i=x0+nx*(y+ny*z); for(let x=x0;x<=x1;x++,i++){ const d=dist(p,O.x+x*cell,O.y+y*cell,O.z+z*cell); F[i]=p.sub?-smin(-F[i],d,.01):smin(F[i],d,pk); } }
  }
  if(inflate) for(let i=0;i<F.length;i++) F[i]-=inflate;
  const vid=new Int32Array(nx*ny*nz).fill(-1), pos=[];
  const E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]], sx=1,sy=nx,sz=nx*ny;
  const off=[0,sx,sy,sx+sy,sz,sx+sz,sy+sz,sx+sy+sz], c=new Float32Array(8);
  for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){
    const i=x+nx*(y+ny*z); let m=0; for(let j=0;j<8;j++){ c[j]=F[i+off[j]]; if(c[j]<0)m|=1<<j; }
    if(m===0||m===255) continue;
    let ax=0,ay=0,az=0,cn=0;
    for(const [a,b] of E){ if(((m>>a)&1)===((m>>b)&1)) continue; const t=c[a]/(c[a]-c[b]); ax+=(a&1)+((b&1)-(a&1))*t; ay+=((a>>1)&1)+(((b>>1)&1)-((a>>1)&1))*t; az+=(a>>2)+((b>>2)-(a>>2))*t; cn++; }
    vid[i]=pos.length/3; pos.push(O.x+(x+ax/cn)*cell,O.y+(y+ay/cn)*cell,O.z+(z+az/cn)*cell);
  }
  const idx=[];
  const quad=(a,b,c2,d,f)=>{ if(a<0||b<0||c2<0||d<0) return; f?idx.push(a,c2,b,a,d,c2):idx.push(a,b,c2,a,c2,d); };
  for(let z=1;z<nz-1;z++)for(let y=1;y<ny-1;y++)for(let x=1;x<nx-1;x++){
    const i=x+nx*(y+ny*z), s0=F[i]<0;
    if(s0!==(F[i+sx]<0)) quad(vid[i],vid[i-sy],vid[i-sy-sz],vid[i-sz],!s0);
    if(s0!==(F[i+sy]<0)) quad(vid[i],vid[i-sz],vid[i-sz-sx],vid[i-sx],!s0);
    if(s0!==(F[i+sz]<0)) quad(vid[i],vid[i-sx],vid[i-sx-sy],vid[i-sy],!s0);
  }
  // project to the true surface, normals and weights
  const N=pos.length/3, nor=new Float32Array(N*3), si=new Float32Array(N*4), sw=new Float32Array(N*4), h=.004;
  const fld=(x,y,z)=>field(ps,k,x,y,z)-inflate;
  for(let i=0;i<N;i++){
    let x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2];
    for(let it=0;it<2;it++){
      const a=fld(x+h,y-h,z-h),b=fld(x-h,y-h,z+h),c3=fld(x-h,y+h,z-h),d=fld(x+h,y+h,z+h);
      n.set(a-b-c3+d,-a-b+c3+d,-a+b-c3+d); const l=n.length()||1; n.multiplyScalar(1/l);
      if(it===0){ const e=Math.max(-cell,Math.min(cell,fld(x,y,z))); x-=n.x*e*.9;y-=n.y*e*.9;z-=n.z*e*.9; }
    }
    pos[i*3]=x;pos[i*3+1]=y;pos[i*3+2]=z; nor[i*3]=n.x;nor[i*3+1]=n.y;nor[i*3+2]=n.z;
    const best=new Map(); let dm=9;
    for(const p of add){ const d=dist(p,x,y,z), b=p.wb??p.bone; if(!best.has(b)||best.get(b)>d) best.set(b,d); if(d<dm)dm=d; }
    const arr=[...best].map(([b,d])=>[b,Math.exp(-(d-dm)*38/rig.s)]).sort((a,b)=>b[1]-a[1]).slice(0,4); let t=0; arr.forEach(a=>t+=a[1]);
    for(let j=0;j<4;j++){ si[i*4+j]=arr[j]?arr[j][0]:0; sw[i*4+j]=arr[j]?arr[j][1]/t:0; }
  }
  return {pos:new Float32Array(pos),nor,idx,si,sw};
}

// Hard-surface geometry rigidly bound to one bone, given in that bone's local space
export function rigid(rig, bone, geo){
  const g=geo, P=g.attributes.position, s=rig.s, N=P.count, pos=new Float32Array(N*3), nor=new Float32Array(N*3), si=new Float32Array(N*4), sw=new Float32Array(N*4);
  if(!g.attributes.normal) g.computeVertexNormals();
  for(let i=0;i<N;i++){
    v.fromBufferAttribute(P,i); rig.at(bone,v.x*s,v.y*s,v.z*s,w); pos[i*3]=w.x;pos[i*3+1]=w.y;pos[i*3+2]=w.z;
    n.fromBufferAttribute(g.attributes.normal,i).applyQuaternion(rig.q[bone]); nor[i*3]=n.x;nor[i*3+1]=n.y;nor[i*3+2]=n.z; si[i*4]=bone; sw[i*4]=1;
  }
  return {pos,nor,idx:g.index?Array.from(g.index.array):Array.from({length:N},(_,i)=>i),si,sw};
}

export function merge(parts){ // parts: [{m, layer}]
  let nv=0,ni=0; parts.forEach(({m})=>{nv+=m.pos.length/3;ni+=m.idx.length;});
  const pos=new Float32Array(nv*3),nor=new Float32Array(nv*3),si=new Float32Array(nv*4),sw=new Float32Array(nv*4),la=new Float32Array(nv),idx=new Uint32Array(ni);
  let o=0,q=0; for(const {m,layer} of parts){ const c=m.pos.length/3; pos.set(m.pos,o*3);nor.set(m.nor,o*3);si.set(m.si,o*4);sw.set(m.sw,o*4);la.fill(layer,o,o+c); for(let i=0;i<m.idx.length;i++) idx[q+i]=m.idx[i]+o; o+=c;q+=m.idx.length; }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.BufferAttribute(nor,3));
  g.setAttribute('aBone',new THREE.BufferAttribute(si,4)); g.setAttribute('aWt',new THREE.BufferAttribute(sw,4)); g.setAttribute('aLayer',new THREE.BufferAttribute(la,1));
  g.setIndex(new THREE.BufferAttribute(idx,1)); return g;
}
