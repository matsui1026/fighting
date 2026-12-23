import * as THREE from '../../vendor/three.module.min.js';
const L=(a,b,t)=>a+(b-a)*t, PI=Math.PI, wrap=a=>{ a=(a+PI)%(2*PI); return a<0?a+PI:a-PI; }, ss=(a,b,x)=>{ x=Math.max(0,Math.min(1,(x-a)/(b-a))); return x*x*(3-2*x); };
// Lock-on camera: rides behind the player's shoulder, swings wide when the two are
// close and tucks in behind when they are far apart. Directed shots are described in the
// attacker's own frame: along the heading, up, and out to the open side of the stance.
export class Cam{
  constructor(){ this.c=new THREE.PerspectiveCamera(40,1,.1,160); this.p=new THREE.Vector3(0,2,8); this.t=new THREE.Vector3(0,1,0); this.sh=0; this.kick=0; this.shot=null; this.roll=0; this.wr=0; this.deck=0; this.k=1; this.near=3; this.H=-PI/2; this.off=.4; this.b=5; this.ax=0; this.az=2; this.ay=0; this.jump=true; this.yaw=-PI/2; this.fovT=50; }
  size(w,h,deckPx){ this.a=w/h; this.w=w; this.h=h; this.deck=deckPx/h; this.c.aspect=this.a; this.portrait=this.a<1; this.fov(this.portrait?54:42); this.jump=true; }
  fov(v){ if(this.c.fov!==v){ this.c.fov=v; this.c.updateProjectionMatrix(); } this.tan=Math.tan(v*PI/360); }
  shake(v){ this.sh=Math.max(this.sh,v); }
  // stick "up" on the floor: mostly toward the opponent, bent a little toward the view
  get stick(){ return this.H+this.off*.4; }
  follow(a,b,dt){ const P=this.portrait; const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz), k=r=>this.jump?1:1-Math.pow(1-r,dt);
    if(d>.35) this.H+=wrap(Math.atan2(dz,dx)-this.H)*k(d<1.3?.05:.16);
    const off=L(P?.66:.74,P?.20:.30,ss(1.4,6.5,d)); this.off+=(off-this.off)*k(.07);
    const hi=Math.max(a.y,b.y), back=(P?4.9:4.5)+Math.min(1.1,Math.max(0,d-3)*.16)+hi*.55; this.b+=(back-this.b)*k(.08);
    const m=.32*(1-ss(1.6,4,d)); this.ax+=(a.x+dx*m-this.ax)*k(.17); this.az+=(a.z+dz*m-this.az)*k(.17); this.ay+=(Math.min(a.y,b.y)*.5+hi*.18-this.ay)*k(.12); this.jump=false;
    const v=this.H+this.off, cx=this.ax-Math.cos(v)*this.b, cz=this.az-Math.sin(v)*this.b, h=(P?2.02:1.92)+this.ay; const byaw=Math.atan2(b.z-cz,b.x-cx), aim=v+wrap(byaw-v)*(P?.52:.42), e=wrap(Math.atan2(a.z-cz,a.x-cx)-aim), lim=P?.13:.44, look=aim+(Math.abs(e)>lim?e-Math.sign(e)*lim:0); this.yaw=look;
    const foot=P?-(1-2*this.deck)+.13-(this.drop||0):-.74; const pitch=Math.atan2(h-this.ay*.9,this.b)+Math.atan(foot*this.tan); const r=this.b; return {p:[cx,h,cz],t:[cx+Math.cos(look)*r,h-Math.tan(pitch)*r,cz+Math.sin(look)*r],near:this.b*.72}; }
  setShot(s){ if(!s&&this.shot) this.jump=true,this.snap=true; this.shot=s; this.st=0; this.cut=s&&s.cut!==false; if(s&&s.f){ const f=s.f; s.th=s.th??f.th; } }
  update(a,b,dt=1){ this.st=(this.st||0)+dt; let g,sp=1; const s=this.shot, P=this.portrait;
    if(s){ this.fov(P?40:30); const tan=this.tan,f=s.f||a,o=f===a?b:a,u=this.st,C=Math.cos(s.th||0),S=Math.sin(s.th||0), Ox=s.k==='pose'?0:f.x, Oz=s.k==='pose'?0:f.z, mid=((o.x-Ox)*C+(o.z-Oz)*S)/2; const ps=s.k==='pose', lift=P?this.deck*(ps?1:s.k==='win'||s.k==='ko'||s.k==='intro'?.5:.32):0; const cl=ps&&P?1-this.deck:1; sp=.12;
      const W=(al,y,sd)=>[Ox+C*al-S*sd,y,Oz+S*al+C*sd];
      const fr=(cx,cy,w,h,ox=0,oy=0,sd=0)=>{ const z=Math.max(w/2/(tan*this.a),h/2/tan/cl), y=cy-lift*z*tan, q=Math.max(.05,Math.sqrt(Math.max(.02,1-ox*ox))); const sx=(s.sx||0)*z*tan*this.a; return {p:W(cx+sx+ox*z,Math.max(.18,y+oy*z),sd+z*q),t:W(cx+sx,y,sd),near:z*.72}; };
      switch(s.k){
        case 'mask': g=fr(.10,1.62*s.s+f.y,.95-.0012*u,1.0,.50,-.05); sp=.2; break;
        case 'side': g=fr(mid,1.25,3.0,2.7,.10,.03); break;
        case 'low': g=fr(mid+.1,1.25+Math.max(f.y,o.y)*.4,2.8,2.6,-.55,-.10); break;
        case 'face': g=fr(.08,1.55*s.s+f.y*.9,1.35-u*.003,1.35,.60,-.10); break;
        case 'wide': g=fr(mid,1.45,4.4,3.6,-.15,.05); break;
        case 'spin': { const an=-.7+u*.030; g=fr(mid,1.35+o.y*.5,3.0,2.8,Math.sin(an),.08); break; }
        case 'sky': g=fr(0,1.4+f.y,2.2,2.4,-.35,-.35); break;
        case 'iai': g=fr(mid,1.05,4.2,2.9,0,-.02); sp=.05; break;
        case 'impact': g=fr(mid+.3,1.3+Math.max(0,o.y)*.35,4.2,3.5,-.35,-.03); sp=.22; break;
        case 'intro': g=fr(.05,(P?1.25:1.16)*s.s-u*.0008,1.7,P?2.05:2.55*s.s,.78-u*.0045,-.05); sp=.12; break;
        case 'win': g=fr(.02,(P?1.32:1.2)*s.s,P?1.55:2.4,P?1.85:2.45*s.s,.70-Math.min(u,170)*.0028,-.02); sp=.05; break;
        case 'ko': { const an=-.5+Math.min(u,150)*.004; g=fr((o.x-Ox)*C+(o.z-Oz)*S,1.0+o.y*.8,3.0,2.5,Math.sin(an),-.04); sp=.10; break; }
        case 'pose': g=fr((s.x??0),s.y??1.05,s.w||1.9,s.h||2.35,s.ox??.35,s.oy??.02,s.z||0); sp=.10; break;
      }
      if(this.cut&&this.st<=dt+.01) sp=1;
    } else { this.fov(P?54:42); g=this.follow(a,b,dt); if(!this.snap) sp=.55; this.snap=false; }
    const k=1-Math.pow(1-sp,dt); this.p.set(L(this.p.x,g.p[0],k),L(this.p.y,g.p[1],k),L(this.p.z,g.p[2],k)); this.t.set(L(this.t.x,g.t[0],k),L(this.t.y,g.t[1],k),L(this.t.z,g.t[2],k)); this.near+=(g.near-this.near)*k;
    this.kick*=Math.pow(.84,dt); this.sh*=Math.pow(.86,dt); this.roll+=(this.wr-this.roll)*.2; this.wr*=.9; const q=this.sh*this.k, n=()=>(Math.random()-.5)*q, z=this.kick*.10; this.c.position.set(L(this.p.x,this.t.x,z)+n(),this.p.y+n(),L(this.p.z,this.t.z,z)+n()); this.c.lookAt(this.t.x+n()*.6,this.t.y+n()*.6,this.t.z+n()*.6); this.c.rotateZ(this.roll*this.k); this.c.updateMatrixWorld(); }
  cutTo(a,b){ if(b) this.H=Math.atan2(b.z-a.z,b.x-a.x); this.jump=this.snap=true; const g=this.follow(a,b||a,1); this.p.set(...g.p); this.t.set(...g.t); this.jump=true; }
}
