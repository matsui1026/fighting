import * as THREE from '../../vendor/three.module.min.js';
const L=(a,b,t)=>a+(b-a)*t;
// Side-view fight camera that keeps both fighters framed in portrait or landscape,
// plus directed shots for supers, intros and victories.
export class Cam{
  constructor(){ this.c=new THREE.PerspectiveCamera(30,1,.1,120); this.p=new THREE.Vector3(0,1.4,8); this.t=new THREE.Vector3(0,1,0); this.sh=0; this.kick=0; this.shot=null; this.roll=0; this.wr=0; this.a=1; this.deck=0; this.k=1; }
  size(w,h,deckPx){ this.a=w/h; this.w=w; this.h=h; this.deck=deckPx/h; this.c.aspect=this.a; this.portrait=this.a<1; this.c.fov=this.portrait?38:28; this.c.updateProjectionMatrix(); }
  shake(v){ this.sh=Math.max(this.sh,v); }
  fight(a,b){ // framing for live play
    const mx=(a.x+b.x)/2, d=Math.abs(a.x-b.x), hi=Math.max(a.y,b.y); const tan=Math.tan(this.c.fov*Math.PI/360);
    const vis=1-this.deck; const needW=Math.max(this.portrait?2.55:3.3,d+(this.portrait?1.55:1.9)); const needH=(this.portrait?2.7:2.75)+hi*.55; const z=Math.max(needW/2/(tan*this.a),needH/2/(tan*vis)); const hh=z*tan; // half height at the fighters' plane
    const footFrac=this.portrait?this.deck+.075:.145; const y=hh*(1-2*footFrac)+Math.max(0,hi-.6)*.25; // ground line sits just above the controls
    const lim=Math.max(0,7.4-hh*this.a); const cx=Math.max(-lim,Math.min(lim,mx)); return {p:[cx,y+.10*z*.35,z],t:[cx,y,0]}; }
  setShot(s){ this.shot=s; this.st=0; this.cut=s&&s.cut!==false; }
  update(a,b,dt=1){ this.st=(this.st||0)+dt; let g,sp=.12; const s=this.shot; const tan=Math.tan(this.c.fov*Math.PI/360);
    if(s){ const f=s.f||a,o=f===a?b:a,F=f.face,mid=(f.x+o.x)/2,u=this.st; const P=this.portrait, lift=P?this.deck*.55:0; // move subject up into the clear area
      const fr=(cx,cy,w,h,ox=0,oy=0)=>{ const z=Math.max(w/2/(tan*this.a),h/2/tan); const y=cy-lift*z*tan*(s.full?0:1); return {p:[cx+ox*z,y+oy*z,z],t:[cx,y,0]}; };
      switch(s.k){
        case 'mask': g=fr(f.x+.10*F,1.62*s.s+f.y,.95-.0012*u,1.0,.22*F,-.04); sp=.2; break;
        case 'side': g=fr(mid,1.25,3.0,2.7,.05*F,.03); break;
        case 'low': g=fr(mid+.1*F,1.25+Math.max(f.y,o.y)*.4,2.8,2.6,-.40*F,-.10); break;
        case 'face': g=fr(f.x+.08*F,1.55*s.s+f.y*.9,1.35-u*.003,1.35,.30*F,-.10); break;
        case 'wide': g=fr(mid,1.45,4.4,3.6,.02*F,.02); break;
        case 'spin': { const an=-.5*F+u*.022*F; g=fr(mid,1.35+o.y*.5,3.0,2.8,Math.sin(an),.08); break; }
        case 'sky': g=fr(f.x,1.4+f.y,2.2,2.4,-.35*F,-.35); break;
        case 'iai': g=fr(mid,1.05,4.2,2.9,0,-.02); sp=.05; break;
        case 'impact': g=fr(mid+.3*F,1.3+Math.max(0,o.y)*.35,4.2,3.5,-.10*F,-.03); sp=.22; break;
        case 'intro': g=fr(f.x+.05*F,1.25*s.s-u*.0008,1.7,2.05,(.45-u*.004)*F,-.05); sp=.12; break;
        case 'win': g=fr(f.x+.02*F,1.32*s.s,P?1.55:2.4,1.85,(.42-Math.min(u,160)*.0016)*F,-.02); sp=.05; break;
        case 'ko': g=fr(o.x,1.0+o.y*.8,3.0,2.5,.30*F,-.06); sp=.09; break;
        case 'pose': g=fr(s.x??f.x,s.y??1.05,s.w||1.9,s.h||2.35,s.ox??.35,s.oy??.02); sp=.10; break;
        default: g=this.fight(a,b);
      }
      if(this.cut&&this.st<=dt+.01){ sp=1; }
    } else g=this.fight(a,b);
    const k=1-Math.pow(1-sp,dt); this.p.set(L(this.p.x,g.p[0],k),L(this.p.y,g.p[1],k),L(this.p.z,g.p[2],k)); this.t.set(L(this.t.x,g.t[0],k),L(this.t.y,g.t[1],k),0);
    this.kick*=.84; this.sh*=.86; this.roll+=(this.wr-this.roll)*.2; this.wr*=.9; const q=this.sh*this.k; this.c.position.set(this.p.x+(Math.random()-.5)*q,this.p.y+(Math.random()-.5)*q,this.p.z*(1-this.kick*.12)); this.c.lookAt(this.t.x+(Math.random()-.5)*q*.6,this.t.y+(Math.random()-.5)*q*.6,0); this.c.rotateZ(this.roll*this.k); this.c.updateMatrixWorld(); }
  cutTo(a,b){ const g=this.fight(a,b); this.p.set(...g.p); this.t.set(...g.t); }
}
