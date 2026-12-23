// Pose -> bone transforms. Everything is authored in "character space":
// +x = toward the opponent, +y = up, +z = toward the camera. Metres and degrees.
import * as THREE from '../../vendor/three.module.min.js';

export const B = { pelvis:0, belly:1, chest:2, neck:3, head:4, uaL:5, faL:6, haL:7, uaR:8, faR:9, haR:10, thL:11, shL:12, ftL:13, thR:14, shR:15, ftR:16, wpn:17 };
export const BONES = 18;

export const DIM = { belly:.10, chest:.16, neck:.27, head:.08, shX:0, shY:.20, shZ:.185, hipY:-.03, hipZ:.092, ua:.285, fa:.265, th:.43, sh:.42, ankle:.085 };

const D = Math.PI/180;
const V = (a)=>new THREE.Vector3(a[0],a[1],a[2]);
const t1=new THREE.Vector3(), t2=new THREE.Vector3(), t3=new THREE.Vector3(), t4=new THREE.Vector3(), t5=new THREE.Vector3();
const m1=new THREE.Matrix4(), q1=new THREE.Quaternion(), q2=new THREE.Quaternion(), q3=new THREE.Quaternion();
const X=new THREE.Vector3(1,0,0), Y=new THREE.Vector3(0,1,0), Z=new THREE.Vector3(0,0,1);

// yaw>0 turns toward the camera, pitch>0 leans forward, roll>0 leans to the camera side
export function rot(a, out){
  out.setFromAxisAngle(Y,-a[0]*D);
  q3.setFromAxisAngle(Z,-a[1]*D); out.multiply(q3);
  q3.setFromAxisAngle(X,(a[2]||0)*D); return out.multiply(q3);
}

// The neutral pose every other pose is a partial override of.
export const BASE = {
  hip:[0,.96,0], pr:[0,0,0], sp:[0,0,0], hd:[0,0,0],
  lh:[.05,1.02,-.42], rh:[.05,1.02,.42], le:[-1,-.3,-.35], re:[-1,-.3,.35],
  lf:[0,.085,-.10], rf:[0,.085,.10], lfr:[0,0], rfr:[0,0], lk:[1,0,-.15], rk:[1,0,.15],
  wd:[.6,.8,0], g2:0, gw:1, spin:0, flip:0, y:0,
};
export const KEYS = Object.keys(BASE);

export class Rig {
  constructor(body={}){
    this.s = body.scale||1; this.wide = body.wide||1; this.hipWide = body.hipWide||1; this.arm = body.arm||1;
    this.p = []; this.q = [];
    for(let i=0;i<BONES;i++){ this.p.push(new THREE.Vector3()); this.q.push(new THREE.Quaternion()); }
    this.mats = new Float32Array(16*BONES);
    this.inv = [];
    this.solve(bindPose());
    for(let i=0;i<BONES;i++) this.inv.push(new THREE.Matrix4().compose(this.p[i],this.q[i],new THREE.Vector3(1,1,1)).invert());
  }
  limbFrame(dir, pole, out){ // y along bone, x on the pole side
    t4.copy(pole).addScaledVector(dir,-pole.dot(dir));
    if(t4.lengthSq()<1e-6) t4.set(dir.y,-dir.x,.01).addScaledVector(dir,-t4.dot(dir));
    t4.normalize(); t5.crossVectors(t4,dir);
    m1.makeBasis(t4,dir,t5); return out.setFromRotationMatrix(m1);
  }
  ik(i, a, b, target, pole){ // bones i, i+1 ; writes end point to p[i+2]
    const S=this.p[i], d=t1.copy(target).sub(S); let L=d.length();
    const mx=(a+b)*.998, mn=Math.abs(a-b)*1.05+.03; const Lc=Math.min(mx,Math.max(mn,L)); d.multiplyScalar(1/(L||1));
    const ca=(a*a+Lc*Lc-b*b)/(2*a*Lc), sa=Math.sqrt(Math.max(0,1-ca*ca));
    t2.copy(pole).addScaledVector(d,-pole.dot(d));
    if(t2.lengthSq()<1e-6) t2.set(0,-1,.1).addScaledVector(d,-t2.dot(d));
    t2.normalize();
    const mid=this.p[i+1].copy(S).addScaledVector(d,ca*a).addScaledVector(t2,sa*a);
    const end=this.p[i+2].copy(S).addScaledVector(d,Lc);
    const pl=t2.clone();
    this.limbFrame(t3.copy(mid).sub(S).normalize().clone(),pl,this.q[i]);
    this.limbFrame(t3.copy(end).sub(mid).normalize().clone(),pl,this.q[i+1]);
  }
  solve(o){
    const p=this.p,q=this.q,s=this.s;
    p[0].set(o.hip[0]*s,(o.hip[1]+o.y)*s,o.hip[2]*s); rot(o.pr,q[0]); rot(o.sp,q[2]); q[1].copy(q[0]).slerp(q[2],.5);
    p[1].set(0,DIM.belly*s,0).applyQuaternion(q[0]).add(p[0]);
    p[2].set(0,DIM.chest*s,0).applyQuaternion(q[1]).add(p[1]);
    p[3].set(0,DIM.neck*s,0).applyQuaternion(q[2]).add(p[2]);
    rot(o.hd,q[4]); q[3].copy(q[2]).slerp(q[4],.5);
    p[4].set(0,DIM.head*s,0).applyQuaternion(q[3]).add(p[3]);
    const yy=o.y;
    for(let k=0;k<2;k++){
      const L=k===0, sg=L?-1:1, i=L?5:8, j=L?11:14;
      const h=L?o.lh:o.rh, e=L?o.le:o.re, f=L?o.lf:o.rf, fr=L?o.lfr:o.rfr, kn=L?o.lk:o.rk;
      const tgt=new THREE.Vector3(h[0]*s,(h[1]+yy)*s,h[2]*s);
      p[i].set(0,DIM.shY*s,sg*DIM.shZ*this.wide*s).applyQuaternion(q[2]).add(p[2]);
      t1.copy(tgt).sub(p[i]); const len=t1.length(), ex=len/((DIM.ua+DIM.fa)*s*this.arm);
      if(ex>.8) p[i].addScaledVector(t1,Math.min(.09*s,(ex-.8)*.3*s)/len);
      this.ik(i,DIM.ua*s*this.arm,DIM.fa*s*this.arm,tgt,V(e).normalize());
      q[i+2].copy(q[i+1]);
      p[j].set(0,DIM.hipY*s,sg*DIM.hipZ*this.hipWide*s).applyQuaternion(q[0]).add(p[0]);
      tgt.set(f[0]*s,(f[1]+yy)*s,f[2]*s);
      this.ik(j,DIM.th*s,DIM.sh*s,tgt,V(kn).normalize());
      rot([fr[0]*1,fr[1],0],q[j+2]);
    }
    // weapon lives in the right hand
    const wd=V(o.wd).normalize();
    if(o.g2){ // left hand grips the shaft
      const g=p[10].clone().addScaledVector(wd,o.g2*s); if(o.gw<1) g.lerp(t5.set(o.lh[0]*s,(o.lh[1]+o.y)*s,o.lh[2]*s),1-o.gw);
      this.ik(5,DIM.ua*s*this.arm,DIM.fa*s*this.arm,g,V(o.le).normalize()); q[7].copy(q[6]);
    }
    p[17].copy(p[10]).addScaledVector(t1.set(0,.05*s,0).applyQuaternion(q[10]),1);
    this.limbFrame(wd,t2.set(wd.y,-wd.x,.001).clone(),q[17]);
    if(o.spin||o.flip){
      const c=p[0].clone(); q1.setFromAxisAngle(Y,-o.spin*D); q2.setFromAxisAngle(Z,-o.flip*D); q1.premultiply(q2);
      for(let i=0;i<BONES;i++){ p[i].sub(c).applyQuaternion(q1).add(c); q[i].premultiply(q1); }
    }
    return this;
  }
  bake(){ // skin matrices
    const one=t3.set(1,1,1);
    for(let i=0;i<BONES;i++){ m1.compose(this.p[i],this.q[i],one).multiply(this.inv[i]); m1.toArray(this.mats,i*16); }
    return this.mats;
  }
  at(b, x,y,z, out){ return out.set(x,y,z).applyQuaternion(this.q[b]).add(this.p[b]); }
}

export function bindPose(){
  return {...BASE, hip:[0,.965,0], lh:[.02,1.0,-.60], rh:[.02,1.0,.60], le:[-1,.0,-.1], re:[-1,.0,.1], lf:[0,.085,-.15], rf:[0,.085,.15], lk:[1,0,0], rk:[1,0,0], wd:[0,1,0]};
}

// ---- pose helpers -------------------------------------------------------
export function mk(base, over){ const o={...base}; if(over) for(const k in over) o[k]=over[k]; return o; }
export function lerpPose(a,b,t,out={}){
  const ag=a.g2?a.gw:0, bg=b.g2?b.gw:0, ga=a.g2||b.g2, gb=b.g2||a.g2; // left hand eases on and off the grip
  for(const k of KEYS){ const u=a[k],v=b[k];
    if(typeof u==='number') out[k]=u+(v-u)*t;
    else { const r=out[k]&&out[k]!==u&&out[k]!==v&&out[k].length===u.length?out[k]:new Array(u.length); for(let i=0;i<u.length;i++) r[i]=u[i]+(v[i]-u[i])*t; out[k]=r; } }
  out.g2=ga+(gb-ga)*t; out.gw=ag+(bg-ag)*t; if(out.gw<=0){ out.g2=0; out.gw=1; }
  return out;
}
