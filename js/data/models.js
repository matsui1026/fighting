// Bodies, costumes and masks of the six fighters, described as primitives.
import * as THREE from '../../vendor/three.module.min.js';
import { cap, ell } from '../gfx/mesher.js';

const HS=1.17; // stylised, slightly large heads keep masks readable on a phone
const hs=a=>a.map(v=>v*HS);
const hcap=(a,b,r1,r2,o={})=>cap(4,hs(a),hs(b),r1*HS,r2*HS,o);
const hell=(c,r,o={})=>ell(4,hs(c),hs(r),o);
const both=(f)=>[f(-1,0),f(1,1)]; // sg, right?
const arms=(f)=>both((sg,R)=>f(R?8:5,R?9:6,R?10:7,sg)).flat();
const legs=(f)=>both((sg,R)=>f(R?14:11,R?15:12,R?16:13,sg)).flat();

function torso(m=1,o={}){ return [
  ell(0,[0,0,0],[.112*m,.10,.145*(o.hip||m)]), ell(1,[.004,.03,0],[.098*(o.waist||m),.14,.122*(o.waist||m)]), ell(2,[0,.10,0],[.12*m,.155,.158*m]),
  ell(2,[.062*m,.135,-.072*m],[.062*m,.058*m,.082*m],{k:.03}), ell(2,[.062*m,.135,.072*m],[.062*m,.058*m,.082*m],{k:.03}),
  cap(2,[-.015,.245,-.05],[-.01,.205,-.16*m],.045*m,.05*m), cap(2,[-.015,.245,.05],[-.01,.205,.16*m],.045*m,.05*m) ]; }
function armSkin(m=1){ return arms((u,f,h)=>[ ell(u,[0,.015,0],[.064*m,.085*m,.064*m]), cap(u,[0,.02,0],[0,.27,0],.05*m,.04*m), ell(u,[-.018*m,.15,0],[.04*m,.085,.044*m],{k:.03}),
  cap(f,[0,0,0],[0,.24,0],.043*m,.031*m), ell(f,[.004,.075,0],[.043*m,.085,.044*m],{k:.03}) ]); }
function fist(m=1){ return arms((u,f,h)=>[ ell(h,[0,.045,0],[.044*m,.052*m,.05*m]), cap(h,[-.03*m,.03,.0],[-.036*m,.068*m,.012],.019*m,.017*m,{k:.015}) ]); }
function legSkin(m=1){ return legs((t,s,f)=>[ cap(t,[0,0,0],[0,.42,0],.088*m,.057*m), ell(t,[.02,.16,0],[.075*m,.15,.078*m]), cap(s,[0,0,0],[0,.40,0],.054*m,.036*m), ell(s,[-.028*m,.115,0],[.046*m,.11,.05*m],{k:.03}) ]); }
function foot(m=1){ return legs((t,s,f)=>[ cap(f,[-.035,-.042,0],[.125*m,-.052,0],.038*m,.033*m,{f:[1,.85,1.15]}), cap(f,[0,.04,0],[0,-.03,0],.037*m,.037*m) ]); }
function hakama(o={}){ const a=o.a||.108,b=o.b||.135,c=o.c||.185,h=o.h||.33; return [ ell(0,[0,-.01,0],[.128,.115,.158]), ...legs((t,s)=>[ cap(t,[0,.0,0],[0,.43,0],a,b,{f:[1,1,.95]}), cap(s,[0,0,0],[0,h,0],b,c,{cut:[0,1,0,h]}) ]) ]; }
function trousers(o={}){ return [ ell(0,[0,-.01,0],[.12,.105,.15]), ...legs((t,s)=>[ cap(t,[0,0,0],[0,.42,0],.104,.092), cap(s,[0,0,0],[0,.27,0],.092,.098,{}), cap(s,[0,.27,0],[0,.33,0],.092,.05) ]) ]; }
function sleeves(o={}){ const a=o.a||.074,b=o.b||.085,c=o.c||.125,h=o.h||.16; return arms((u,f)=>[ cap(u,[0,.0,0],[0,.27,0],a,b), ...(o.short?[]:[cap(f,[0,0,0],[0,h,0],b,c,{cut:[0,1,0,h]})]) ]); }
function obi(r=1,o={}){ return [ cap(1,[0,-.035,-.02],[0,-.035,.02],.128*r,.128*r,{f:[1,.6,1.12]}), cap(1,[0,.02,-.02],[0,.02,.02],.122*r,.122*r,{f:[1,.6,1.12]}) ]; }
const wraps=(m=1)=>arms((u,f)=>[cap(f,[0,.10,0],[0,.245,0],.045*m,.037*m)]);
const legWraps=(m=1)=>legs((t,s)=>[cap(s,[0,.12,0],[0,.40,0],.056*m,.043*m)]);
const skull=()=>[hell([-.005,.115,0],[.098,.125,.092]), cap(3,[0,-.05,0],[0,.08,0],.053,.05)];

// ---- mask painting ------------------------------------------------------
const S=512;
function canvas(){ const c=document.createElement('canvas'); c.width=c.height=S; const g=c.getContext('2d'); g.lineCap='round'; g.lineJoin='round'; g.clearRect(0,0,S,S); return [c,g]; }
const P=(a,y)=>[(a/200+.5)*S,(1-(y*HS+.06)/.36)*S];
function shape(g,pts,fill,stroke,w=4,close=true){ g.beginPath(); const p=pts.map(q=>P(...q)); const n=p.length;
  if(close){ g.moveTo((p[n-1][0]+p[0][0])/2,(p[n-1][1]+p[0][1])/2); for(let i=0;i<n;i++){ const q=p[(i+1)%n]; g.quadraticCurveTo(p[i][0],p[i][1],(p[i][0]+q[0])/2,(p[i][1]+q[1])/2); } }
  else { g.moveTo(...p[0]); for(let i=1;i<n-1;i++){ g.quadraticCurveTo(p[i][0],p[i][1],(p[i][0]+p[i+1][0])/2,(p[i][1]+p[i+1][1])/2);} g.lineTo(...p[n-1]); }
  if(fill){ g.fillStyle=fill; g.fill(); } if(stroke){ g.strokeStyle=stroke; g.lineWidth=w; g.stroke(); } }
const mir=(f)=>{ f(1); f(-1); };
const dot=(g,a,y,r,c,ry=r)=>{ const p=P(a,y); g.fillStyle=c; g.beginPath(); g.ellipse(p[0],p[1],r,ry,0,0,7); g.fill(); };

function paintFox(){ const [c,g]=canvas(); const R='#d8334a',K='#1a1426',Y='#f2b632';
  mir(s=>{ shape(g,[[16*s,.112],[30*s,.128],[52*s,.158],[40*s,.120],[28*s,.104]],K); shape(g,[[21*s,.116],[31*s,.126],[41*s,.139],[34*s,.118],[27*s,.110]],Y); dot(g,31*s,.120,4,K,9);
    shape(g,[[14*s,.108],[26*s,.092],[44*s,.098],[62*s,.128]],null,R,9,false); shape(g,[[17*s,.128],[34*s,.152],[58*s,.182]],null,R,7,false);
    shape(g,[[34*s,.070],[52*s,.064],[74*s,.080]],null,R,8,false); shape(g,[[32*s,.052],[50*s,.040],[70*s,.050]],null,R,7,false); shape(g,[[30*s,.033],[46*s,.018],[62*s,.022]],null,R,6,false);
    shape(g,[[6*s,.026],[22*s,.018],[38*s,.030]],null,K,5,false); });
  shape(g,[[0,.235],[9,.205],[0,.165],[-9,.205]],R); shape(g,[[0,.162],[4,.150],[0,.138],[-4,.150]],Y); dot(g,0,.05,16,K,9); return c; }
function paintOni(){ const [c,g]=canvas(); const K='#1d0f14',Y='#f4bd3a',W='#f6efe0';
  mir(s=>{ shape(g,[[10*s,.142],[24*s,.170],[52*s,.182],[40*s,.150],[22*s,.136]],K); shape(g,[[14*s,.112],[28*s,.132],[46*s,.124],[32*s,.100]],K); shape(g,[[19*s,.114],[29*s,.124],[40*s,.119],[31*s,.105]],Y); dot(g,29*s,.114,6,K,7);
    shape(g,[[14*s,.088],[34*s,.072],[56*s,.082]],null,'#7d1424',8,false); shape(g,[[50*s,.13],[62*s,.10],[58*s,.06]],null,'#7d1424',7,false); shape(g,[[8*s,.195],[20*s,.205],[34*s,.198]],null,'#7d1424',7,false); });
  shape(g,[[-44,.046],[-22,.058],[0,.052],[22,.058],[44,.046],[34,.006],[0,-.004],[-34,.006]],K); 
  for(let i=-3;i<=3;i++) shape(g,[[i*9-4,.048],[i*9+4,.048],[i*9+3,.032],[i*9-3,.032]],W); for(let i=-2;i<=2;i++) shape(g,[[i*10-4,.008],[i*10+4,.008],[i*10+3,.022],[i*10-3,.022]],W);
  mir(s=>{ shape(g,[[24*s,.052],[33*s,.052],[29*s,.014]],W); shape(g,[[34*s,.004],[42*s,.008],[40*s,.046]],W); }); return c; }
function paintTengu(){ const [c,g]=canvas(); const K='#0c1018',Y='#f7c62f',T='#3fc7b4';
  mir(s=>{ shape(g,[[14*s,.120],[34*s,.146],[60*s,.150],[44*s,.112],[26*s,.106]],Y); shape(g,[[22*s,.120],[36*s,.134],[50*s,.134],[40*s,.114]],K); dot(g,38*s,.125,7,'#fff',8); dot(g,38*s,.125,4,K,6);
    shape(g,[[16*s,.160],[36*s,.178],[66*s,.190]],null,T,9,false); shape(g,[[34*s,.080],[56*s,.076],[78*s,.096]],null,T,7,false); shape(g,[[34*s,.058],[54*s,.050],[70*s,.056]],null,T,6,false); }); shape(g,[[0,.225],[7,.2],[0,.165],[-7,.2]],Y); return c; }
function paintHannya(){ const [c,g]=canvas(); const K='#1b1024',Y='#f0b93a',R='#c4224a',W='#fff8ea';
  mir(s=>{ shape(g,[[12*s,.122],[26*s,.146],[50*s,.142],[38*s,.112],[24*s,.104]],K); shape(g,[[18*s,.121],[28*s,.134],[42*s,.130],[33*s,.113]],Y); dot(g,29*s,.121,5,K,6);
    shape(g,[[10*s,.150],[22*s,.168],[40*s,.163]],null,'#7a5a86',7,false); shape(g,[[14*s,.180],[26*s,.196],[44*s,.190]],null,'#c9a9c9',8,false); shape(g,[[22*s,.078],[42*s,.066],[60*s,.086]],null,'#d59ab0',9,false); });
  shape(g,[[-50,.066],[-26,.050],[0,.048],[26,.050],[50,.066],[36,.012],[0,.000],[-36,.012]],R); shape(g,[[-42,.056],[-22,.044],[0,.042],[22,.044],[42,.056],[30,.020],[0,.010],[-30,.020]],K);
  for(let i=-3;i<=3;i++) shape(g,[[i*8.5-4,.043],[i*8.5+4,.043],[i*8.5+3,.030],[i*8.5-3,.030]],Y); mir(s=>{ shape(g,[[27*s,.05],[35*s,.053],[30*s,.016]],W); shape(g,[[20*s,.010],[27*s,.014],[24*s,.044]],W); }); return c; }
function paintTiger(){ const [c,g]=canvas(); const K='#1c1410',W='#fff6e2',G='#46d3c9';
  mir(s=>{ shape(g,[[10*s,.066],[26*s,.082],[44*s,.066],[40*s,.028],[16*s,.012],[4*s,.03]],W); shape(g,[[14*s,.150],[28*s,.176],[44*s,.166],[32*s,.148]],W);
    shape(g,[[13*s,.112],[28*s,.138],[48*s,.140],[38*s,.112],[24*s,.102]],K); shape(g,[[19*s,.114],[30*s,.127],[42*s,.128],[33*s,.112]],G); dot(g,31*s,.119,4,K,8);
    [[62,.15,88,.17],[60,.118,90,.122],[56,.086,86,.074],[52,.052,78,.032]].forEach(([a,y,b,z])=>shape(g,[[a*s,y+.006],[b*s,z+.012],[b*s,z],[a*s,y-.006]],K)); shape(g,[[4*s,.050],[18*s,.032],[38*s,.044]],null,K,6,false); shape(g,[[14*s,.034],[20*s,.034],[17*s,.006]],W,K,2); });
  shape(g,[[-14,.082],[14,.082],[0,.056]],'#e0566a',K,4); [[.236,16],[.212,22],[.190,14]].forEach(([y,w])=>shape(g,[[-w,y+.006],[0,y-.004],[w,y+.006],[0,y+.006]],K)); return c; }
function paintOkina(){ const [c,g]=canvas(); const K='#221a22',L='#a98d6c';
  mir(s=>{ shape(g,[[13*s,.112],[24*s,.126],[40*s,.120],[48*s,.104]],null,K,9,false); shape(g,[[15*s,.106],[26*s,.117],[42*s,.110]],null,K,5,false);
    shape(g,[[14*s,.088],[34*s,.076],[52*s,.040]],null,L,6,false); shape(g,[[40*s,.092],[58*s,.080],[66*s,.046]],null,L,5,false); shape(g,[[52*s,.120],[64*s,.128],[76*s,.150]],null,L,5,false); shape(g,[[52*s,.108],[66*s,.106],[80*s,.112]],null,L,5,false); });
  [.176,.192,.208].forEach((y,i)=>shape(g,[[-40+i*4,y-.006],[-18,y+.006],[0,y],[18,y+.006],[40-i*4,y-.006]],null,L,5,false));
  shape(g,[[-26,.052],[0,.040],[26,.052],[0,.018]],K); shape(g,[[-12,.044],[0,.040],[12,.044],[0,.034]],'#e9d6b0'); shape(g,[[-28,.02],[0,.004],[28,.02]],null,'#b5493f',5,false); return c; }

// ---- strands ------------------------------------------------------------
const down=(b=.25,o=0)=>t=>[-b*Math.sin(t*1.5)-o*t,-t*(1-.25*b),0];
const taper=(a,b=.3)=>t=>a*(1-(1-b)*t);
const tailCurve=(up,side)=>t=>{ const a=t*2.2; return [-Math.sin(a*.75)*.62-.1*t, -.12*Math.sin(t*3)+up*t*t*1.05, side*t*.8]; };
const tailW=(r)=>t=>r*(.30+1.0*Math.sin(Math.min(1,t*1.12)*2.75))*(t>.86?Math.max(.12,(1-t)/.14):1);
const lock=(back,dn,side=0)=>t=>[-back*Math.sin(t*1.4),.12*Math.sin(t*3.1)-dn*t*t,side*t];

// ---- weapons ------------------------------------------------------------
function blade(len,w,th,curve,y0=0){ // single-edged blade along +y, edge toward +x
  const n=14,P=[],I=[]; for(let i=0;i<=n;i++){ const t=i/n,y=y0+len*t,cx=-curve*t*t, tip=t>.88?(1-t)/.12:1; P.push(cx-w*.5,y,0, cx-w*.15,y,th*tip, cx+w*(.5*tip-(1-tip)*.35),y-(1-tip)*0,0, cx-w*.15,y,-th*tip); }
  for(let i=0;i<n;i++)for(let j=0;j<4;j++){ const a=i*4+j,b=i*4+(j+1)%4,c=a+4,d=b+4; I.push(a,b,c,b,d,c); } let g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setIndex(I); g=g.toNonIndexed(); g.computeVertexNormals(); return g; }
const cyl=(r1,r2,y0,y1,seg=8)=>new THREE.CylinderGeometry(r2,r1,y1-y0,seg,1).translate(0,(y0+y1)/2,0);
function kanabo(){ const L=[]; const p=[]; const N=8; [[-.16,.026],[-.12,.034],[-.10,.024],[.18,.026],[.26,.046],[.50,.068],[.86,.088],[.93,.082],[.96,.05]].forEach(q=>p.push(new THREE.Vector2(q[1],q[0]))); L.push(new THREE.LatheGeometry(p,N).toNonIndexed()); L[0].computeVertexNormals(); return L; }
function studs(){ const out=[]; for(let r=0;r<5;r++)for(let j=0;j<8;j++){ const a=(j+.5+(r%2)*.5)/8*6.283,y=.40+r*.105,rad=.060+(y-.4)*.055; const g=new THREE.ConeGeometry(.017,.045,5); g.translate(0,.02,0); g.rotateZ(-Math.PI/2); g.translate(rad,0,0); g.rotateY(a); g.translate(0,y,0); out.push([17,g]); } return out; }
function fan(){ // feather fan / wing blade
  const n=9,P=[],I=[]; for(let i=0;i<n;i++){ const a0=(i/n-.5)*2.1,a1=((i+.9)/n-.5)*2.1,am=(a0+a1)/2,o=P.length/3,R=.36-.05*Math.abs(i-4)/4; P.push(0,.03,.008, Math.sin(a0)*R*.8,.03+Math.cos(a0)*R*.8,.006, Math.sin(am)*R,.03+Math.cos(am)*R,.006, Math.sin(a1)*R*.8,.03+Math.cos(a1)*R*.8,.006); const q=P.slice(o*3).map((v,k)=>k%3===2?-v:v); P.push(...q); I.push(o,o+2,o+1,o,o+3,o+2,o+4,o+5,o+6,o+4,o+6,o+7); }
  let g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setIndex(I); g=g.toNonIndexed(); g.computeVertexNormals(); return g; }
const hornCurve=(sg,o)=>{ const out=[]; let p=o.p.slice(); let a=o.a, r=o.r; for(let i=0;i<o.n;i++){ const q=[p[0]+Math.cos(a)*o.l*(o.fx||0),p[1]+Math.sin(a)*o.l,p[2]+Math.cos(a)*o.l*o.out]; out.push(hcap([p[0],p[1],p[2]*sg],[q[0],q[1],q[2]*sg],r,r*o.d,{k:.012})); p=q; a+=o.c; r*=o.d; } return out; };

export const MODELS={
 kohaku(){ return { body:{scale:1,wide:1}, paint:paintFox, layers:[
  /*0*/{c1:'#f2c7a4',c2:'#f6d3b2',y0:.2,y1:1.6,prims:[...torso(.96),...armSkin(.98),...fist(1.12),...skull(),...foot(1)]},
  /*1 haori*/{c1:'#ef5a2a',c2:'#ff8a3c',c3:'#ffd9a0',pat:1,ps:13,y0:.75,y1:1.45,alt:{c1:'#1d6fa8',c2:'#3aa0cf',c3:'#c9efff'},inf:.026,prims:[...torso(.98),...sleeves({a:.066,b:.078,c:.115,h:.10})]},
  /*2 hakama*/{c1:'#f7f3ea',c2:'#dfe3f2',c3:'#c9cfe6',pat:5,ps:14,y0:.1,y1:.9,alt:{c1:'#2a2140',c2:'#3a3058',c3:'#4a3f70'},prims:hakama({}) ,cell:.021},
  /*3 obi*/{c1:'#24305e',c2:'#33447f',c3:'#f2b632',pat:3,ps:16,y0:.9,y1:1.2,alt:{c1:'#d8334a',c2:'#e24d5f',c3:'#ffd98a'},prims:obi(1.13)},
  /*4 mask*/{mask:1,c1:'#f4eee6',c2:'#fffdf8',pat:20,y0:1.5,y1:1.75,cell:.0125,k:.035,prims:[hell([.022,.115,0],[.108,.128,.100]),hcap([.09,.070,0],[.205,.042,0],.056,.021,{k:.05}),hell([.055,.075,-.055],[.05,.045,.04]),hell([.055,.075,.055],[.05,.045,.04])]},
  /*5 ears*/{mask:1,c1:'#fffdf8',c2:'#e23b4e',y0:1.80,y1:1.98,cell:.0125,k:.02,prims:both(sg=>[hcap([.015,.20,.060*sg],[-.002,.345,.092*sg],.042,.008,{f:[.62,1,1]})]).flat()},
  /*6 hair*/{c1:'#f7e9d6',c2:'#ffffff',y0:1.5,y1:1.85,k:.03,alt:{c1:'#2e2647',c2:'#4c4078'},prims:[hell([-.035,.135,0],[.105,.128,.108]),hell([-.09,.08,0],[.05,.09,.075])]},
  /*7 wraps*/{c1:'#ffffff',c2:'#e9e4da',c3:'#b9b3c4',pat:5,ps:26,prims:wraps(1.12)},
  /*8 tail*/{c1:'#ffffff',c2:'#ff7a35',y0:.35,y1:.95,alt:{c1:'#ffffff',c2:'#4aa8e0'}},
  /*9 ribbon*/{c1:'#d8334a',c2:'#ef5a6a',y0:0,y1:1,alt:{c1:'#f2b632',c2:'#ffd77a'}},
  /*10 sandal*/{c1:'#24305e',c2:'#24305e',prims:legs((t,s,f)=>[cap(f,[-.05,-.072,0],[.15,-.074,0],.022,.022,{f:[1,.55,1.9]})])},
 ], strands:[ ...[[-.55,.95,0],[0,1.15,1.2],[.55,.9,2.3]].map(([z,u,ph])=>({bone:0,at:[-.10,.02,z*.10],curve:tailCurve(u,z*.62),len:.82,n:11,w:tailW(.098),flat:.92,layer:8,stiff:.13,loose:.55,g:.0004,wave:.0034,freq:2.6,ph,col:0})),
   {bone:4,at:[-.10*HS,.15*HS,.03],curve:down(.5,.2),len:.55,n:8,w:taper(.026,.7),flat:.2,layer:9,stiff:.02,g:.003,ph:1},{bone:4,at:[-.10*HS,.15*HS,-.03],curve:down(.6,.35),len:.48,n:8,w:taper(.026,.7),flat:.2,layer:9,stiff:.02,g:.003,ph:2},
   {bone:1,at:[.10,-.04,.10],curve:t=>[.08*t,-t,.12*t],len:.42,n:6,w:taper(.035,1),flat:.2,side:[0,0,1],layer:9,stiff:.05,g:.004,col:.15},
   ...[-.05,.0,.05].map((z,i)=>({bone:4,at:[-.10*HS,.10*HS,z],curve:lock(.24,.55,z*1.5),len:.34,n:6,w:t=>.042*(1-t*.9),flat:.5,layer:6.0,stiff:.12,ph:i})) ]}; },

 goura(){ return { body:{scale:1.13,wide:1.26,hipWide:1.15,arm:1.06}, paint:paintOni, layers:[
  {c1:'#a4432f',c2:'#c65a3e',y0:.4,y1:1.8,alt:{c1:'#39618a',c2:'#4f80ad'},prims:[...torso(1.32,{waist:1.25,hip:1.2}),...armSkin(1.42),...fist(1.5),...skull(),cap(3,[-.03,-.06,0],[-.01,.05,0],.08,.065),...foot(1.25),...legSkin(1.1)],k:.045},
  {c1:'#1d2a58',c2:'#31468c',c3:'#5f7fd0',pat:2,ps:11,y0:.2,y1:1,alt:{c1:'#4a1d2e',c2:'#7a2f43',c3:'#d0707f'},prims:[ell(0,[0,-.02,0],[.17,.13,.20]),...legs((t,s)=>[cap(t,[0,0,0],[0,.43,0],.135,.15),cap(s,[0,0,0],[0,.24,0],.15,.145),cap(s,[0,.24,0],[0,.31,0],.13,.07)])]},
  {c1:'#f0a62a',c2:'#ffc34a',c3:'#2a1a18',pat:6,ps:9,y0:.8,y1:1.2,prims:[cap(0,[0,.05,-.03],[0,.05,.03],.182,.182,{f:[1,.62,1.13]}),cap(0,[0,-.04,-.03],[0,-.04,.03],.185,.185,{f:[1,.6,1.13]})]},
  {c1:'#f3e4bd',c2:'#fff3d2',c3:'#c4a468',pat:5,ps:20,y0:.9,y1:1.6,k:.012,cell:.018,prims:(()=>{ const o=[]; const n=14; for(let i=0;i<n;i++){ const a=i/n*6.283,b=(i+1)/n*6.283; const q=a=>[Math.cos(a)*.185+.012,.105+Math.sin(a)*.16,Math.sin(a)*.215]; const w=a=>[Math.cos(a)*.186+.0,.105-Math.cos(a+1.57)*.17,Math.sin(a)*.225]; o.push(cap(2,w(a),w(b),.030,.030)); } return o; })()},
  {mask:1,c1:'#c41f2e',c2:'#e8433a',pat:20,y0:1.7,y1:2.0,alt:{c1:'#2c5fae',c2:'#4b8ad8'},cell:.0125,k:.03,prims:[hell([.02,.105,0],[.118,.135,.115]),hcap([.095,.158,-.055],[.10,.142,-.015],.028,.024),hcap([.095,.158,.055],[.10,.142,.015],.028,.024),hell([.12,.088,0],[.035,.030,.034]),hell([.07,.005,0],[.06,.04,.062]),hell([.075,.075,-.06],[.045,.035,.035]),hell([.075,.075,.06],[.045,.035,.035])]},
  {mask:1,c1:'#fff1cf',c2:'#f0b43a',y0:2.05,y1:2.32,cell:.0125,k:.012,prims:both(sg=>hornCurve(sg,{p:[.05,.205,.062],a:.75,l:.052,out:.62,c:.22,r:.036,d:.76,n:4})).flat()},
  {c1:'#2a1522',c2:'#5a2436',y0:1.6,y1:2.1,k:.03,prims:[hell([-.045,.125,0],[.115,.135,.122])]},
  {c1:'#3b3f4c',c2:'#5a6070',pat:9,y0:.8,y1:1.6,rigids:kanabo().map(g=>[17,g])},
  {c1:'#f0b43a',c2:'#ffd66e',pat:9,rigids:studs()},
  {c1:'#2a1522',c2:'#8a3040',y0:.2,y1:1},
  {c1:'#f7efe0',c2:'#d9cbb5',c3:'#9a8f8a',pat:5,ps:22,prims:[...wraps(1.62),...legWraps(1.25)]},
  {c1:'#fbf6ea',c2:'#ffffff',y0:0,y1:1},
 ], strands:[ ...[-.075,-.03,.02,.07].map((z,i)=>({bone:4,at:[-.10*HS,.17*HS-Math.abs(z)*.6,z],curve:lock(.42,.75,z*2.2),len:.46,n:7,w:t=>.066*(1-t*.92),flat:.6,layer:9,stiff:.13,ph:i*.7})),
   ...[-.075,.075].map((z,i)=>({bone:2,at:[.19,.02,z],curve:t=>[.02,-t,0],len:.17,n:5,w:t=>.026,flat:.15,layer:11,stiff:.05,g:.004,col:.19,ph:i})),
   {bone:0,at:[.17,.0,.02],curve:t=>[.04*t,-t,0],len:.42,n:6,w:taper(.085,1.05),flat:.12,layer:2,stiff:.06,g:.004,col:.17} ]}; },

 hayate(){ return { body:{scale:.98,wide:.94,hipWide:.95}, paint:paintTengu, layers:[
  {c1:'#e8b893',c2:'#f1c8a5',y0:.2,y1:1.6,prims:[...torso(.88),...armSkin(.88),...fist(1.0),...skull(),...foot(.98)]},
  {c1:'#14313c',c2:'#1f5a63',c3:'#37a79b',pat:8,ps:14,y0:.7,y1:1.45,alt:{c1:'#4d1636',c2:'#862a55',c3:'#e0679a'},inf:.022,prims:[...torso(.92),...sleeves({a:.06,b:.062,short:1})]},
  {c1:'#1b2130',c2:'#2c3850',c3:'#3d4d6c',pat:5,ps:18,y0:.1,y1:.9,prims:trousers()},
  {c1:'#f7c62f',c2:'#ffdd66',y0:.9,y1:1.2,prims:obi(1.06)},
  {mask:1,c1:'#1a2030',c2:'#2b3550',pat:20,y0:1.5,y1:1.8,cell:.0125,k:.03,alt:{c1:'#eceaf2',c2:'#ffffff'},prims:[hell([.018,.118,0],[.108,.126,.098]),hcap([.09,.158,-.05],[.105,.150,-.015],.020,.018),hcap([.09,.158,.05],[.105,.150,.015],.020,.018)]},
  {mask:1,c1:'#f7c62f',c2:'#e8912a',y0:1.55,y1:1.66,cell:.0115,k:.02,prims:[hcap([.085,.096,0],[.20,.074,0],.044,.026),hcap([.20,.074,0],[.262,.030,0],.026,.007),hcap([.09,.060,0],[.185,.040,0],.028,.012)]},
  {c1:'#10141f',c2:'#23455a',y0:1.5,y1:1.9,k:.025,prims:[hell([-.03,.135,0],[.106,.125,.106]),...[-.06,-.02,.02,.06].map((z,i)=>hcap([-.05,.21,z],[-.17-.03*(i%2),.275-.05*Math.abs(z)*10,z*1.7],.040,.006))]},
  {c1:'#ffffff',c2:'#dfe6ea',c3:'#99a9b8',pat:5,ps:28,prims:[...wraps(1.02),...legWraps(1.05)]},
  {c1:'#1c4a56',c2:'#0f141f',c3:'#54d6c4',pat:11,y0:.25,y1:.9,alt:{c1:'#a23a6b',c2:'#2a0f22',c3:'#ff9cc6'}},
  {c1:'#35d0ba',c2:'#1f8f8a',y0:0,y1:1,alt:{c1:'#ff8ab8',c2:'#d64f87'}},
  {c1:'#1f2c3e',c2:'#3a6478',c3:'#37a79b',rigids:[[17,fan()]],alt:{c1:'#6b1f45',c2:'#c2578a'}},
  {c1:'#0c0f18',c2:'#0c0f18',prims:[hcap([.02,.262,0],[.02,.275,0],.032,.030,{f:[1,1,1]}),...legs((t,s,f)=>[cap(f,[-.045,-.070,0],[.13,-.072,0],.022,.022,{f:[1,.6,1.8]})])]},
 ], strands:[ // feathered wings folded as a cape
   ...[-1,1].flatMap(sg=>[0,1,2,3,4].map(i=>({bone:2,at:[-.11,.20-.03*i,sg*(.05+.028*i)],curve:t=>[-(.30+.10*i)*Math.sin(t*1.5),-(.95-.12*i)*t,sg*(.10+.13*i)*t],len:.70-.06*i,n:8,w:t=>.060*(.55+.75*Math.sin(Math.min(1,t*1.05)*2.6))*(t>.88?(1-t)/.12*.9+.1:1),flat:.16,side:[.35,0,1],layer:8,stiff:.16,loose:.5,g:.0008,wave:.0014,ph:i*.6+sg,col:.13}))),
   {bone:3,at:[-.05,.02,.02],curve:down(.9,.2),len:.72,n:10,w:taper(.042,.75),flat:.16,layer:9,stiff:.015,g:.0022,ph:0,light:1.6},{bone:3,at:[-.05,.02,-.03],curve:down(1,.3),len:.60,n:9,w:taper(.040,.75),flat:.16,layer:9,stiff:.015,g:.0022,ph:2,light:1.6} ]}; },

 shion(){ return { body:{scale:.97,wide:.84,hipWide:.98}, paint:paintHannya, layers:[
  {c1:'#f7dccb',c2:'#fbe8da',y0:.2,y1:1.6,prims:[...torso(.82,{hip:.98,waist:.78}),...armSkin(.78),...fist(.86),...skull(),...foot(.86),...legSkin(.9)]},
  {c1:'#5a2f9c',c2:'#9a63d8',c3:'#f1d3ff',pat:10,ps:10,y0:.7,y1:1.45,alt:{c1:'#1b6b5f',c2:'#43a88e',c3:'#fff0c4'},inf:.022,prims:[...torso(.86,{hip:1,waist:.86}),...arms((u,f)=>[cap(u,[0,0,0],[0,.27,0],.058,.07),cap(f,[0,0,0],[0,.13,0],.07,.12,{f:[1.25,1,.8],cut:[0,1,0,.13]})])]},
  {c1:'#f3e9ff',c2:'#7a48bd',c3:'#ffffff',pat:10,ps:8,y0:.15,y1:.85,alt:{c1:'#f3fff4',c2:'#2a8570',c3:'#ffffff'},prims:[ell(0,[0,0,0],[.122,.12,.158]),...legs((t,s)=>[cap(t,[0,.0,0],[0,.43,0],.105,.13,{f:[1,1,1]}),cap(s,[0,0,0],[0,.30,0],.13,.175,{cut:[0,1,0,.30]})])],k:.09},
  {c1:'#f2b632',c2:'#ffd77a',c3:'#c4224a',pat:4,ps:15,y0:.9,y1:1.25,prims:[...obi(1.04),cap(1,[-.13,.02,-.07],[-.13,.02,.07],.055,.055)]},
  {mask:1,c1:'#efe6dc',c2:'#fffaf2',pat:20,y0:1.5,y1:1.75,cell:.0125,k:.03,prims:[hell([.02,.118,0],[.104,.124,.095]),hell([.052,.03,0],[.052,.045,.048]),hell([.112,.088,0],[.02,.032,.018]),hcap([.095,.155,-.05],[.10,.143,-.014],.02,.018),hcap([.095,.155,.05],[.10,.143,.014],.02,.018)]},
  {mask:1,c1:'#f7d584',c2:'#c78a1e',y0:1.78,y1:2.05,cell:.0115,k:.012,prims:both(sg=>hornCurve(sg,{p:[.045,.205,.050],a:1.05,l:.052,out:.55,fx:-.25,c:.16,r:.026,d:.78,n:5})).flat()},
  {c1:'#191226',c2:'#43306b',y0:1.4,y1:1.9,k:.03,prims:[hell([-.03,.135,0],[.108,.126,.106]),hell([-.085,.07,0],[.055,.11,.082])]},
  {c1:'#5b2338',c2:'#8a3550',c3:'#f2b632',y0:0,y1:1.6,rigids:[[17,cyl(.015,.015,-.62,.88)]]},
  {c1:'#dfe6f4',c2:'#ffffff',pat:9,rigids:[[17,blade(.46,.062,.010,.085,.90)]]},
  {c1:'#f2b632',c2:'#ffd77a',pat:9,rigids:[[17,cyl(.030,.030,.87,.905)],[17,cyl(.021,.021,-.64,-.58)]]},
  {c1:'#1b1329',c2:'#5b43a0',y0:.2,y1:1,alt:{c1:'#1b1329',c2:'#2c7a74'}},
  {c1:'#c4224a',c2:'#ff7f9e',y0:0,y1:1},
  {c1:'#8a55cf',c2:'#d3a8ff',c3:'#fff',pat:0,y0:0,y1:1,alt:{c1:'#2f8f7a',c2:'#a5e0c4'}},
 ], strands:[ ...[-.085,-.055,-.025,.005,.035,.065,.09].map((z,i)=>({bone:4,at:[-.095*HS+Math.abs(z)*.25,.12*HS,z],curve:down(.22,.12),len:.92-Math.abs(z)*1.4,n:12,w:t=>.036*(1-Math.pow(t,3)*.8),flat:.5,layer:10,stiff:.035,loose:.85,g:.0034,ph:i*.5,col:.145})),
   ...both((sg,R)=>({bone:R?9:6,at:[.03,.12,0],curve:t=>[t*.95,.12*t,0],len:.36,n:6,w:t=>.085*(1+.15*t),flat:.14,side:[0,1,0],layer:12,stiff:.06,g:.0042,ph:R,col:0})),
   {bone:1,at:[-.17,-.02,.03],curve:down(.3),len:.5,n:7,w:taper(.045,1),flat:.16,layer:11,stiff:.03,g:.0036,ph:.4},{bone:1,at:[-.17,-.02,-.04],curve:down(.35),len:.44,n:7,w:taper(.045,1),flat:.16,layer:11,stiff:.03,g:.0036,ph:1.4} ]}; },

 raiga(){ return { body:{scale:1.03,wide:1.10,hipWide:1.02,arm:1.02}, paint:paintTiger, layers:[
  {c1:'#c58a5c',c2:'#dca070',y0:.2,y1:1.7,prims:[...torso(1.10,{waist:1.0,hip:1}),...armSkin(1.16),...skull(),...foot(1.1),...legSkin(1.08)],k:.045},
  {c1:'#1f8f9c',c2:'#3fd0cf',c3:'#fff27a',pat:12,ps:7,y0:.2,y1:.95,alt:{c1:'#7a1f2c',c2:'#c23b3b',c3:'#ffd23c'},prims:[ell(0,[0,-.01,0],[.132,.115,.162]),...legs((t,s)=>[cap(t,[0,0,0],[0,.40,0],.118,.145,{cut:[0,1,0,.40]})])]},
  {c1:'#ffffff',c2:'#ece6da',c3:'#1c1410',pat:3,ps:20,y0:.9,y1:1.2,prims:obi(1.13)},
  {c1:'#ffffff',c2:'#efe7d6',c3:'#e0b23a',pat:5,ps:24,prims:[...arms((u,f,h)=>[cap(f,[0,.06,0],[0,.24,0],.056,.044),ell(h,[0,.045,0],[.058,.062,.062])]),...legWraps(1.22)]},
  {mask:1,c1:'#f7a51e',c2:'#ffc940',pat:20,y0:1.55,y1:1.85,alt:{c1:'#dfe6f2',c2:'#ffffff'},cell:.0125,k:.035,prims:[hell([.018,.118,0],[.112,.128,.112]),hell([.095,.052,0],[.055,.045,.058]),hell([.10,.09,0],[.05,.035,.03]),hell([.05,.07,-.07],[.05,.05,.038]),hell([.05,.07,.07],[.05,.05,.038])]},
  {mask:1,c1:'#1c1410',c2:'#ffc940',y0:1.93,y1:1.90,cell:.0125,k:.015,alt:{c1:'#1c1410',c2:'#fff'},prims:both(sg=>[hell([.0,.232,.082*sg],[.026,.045,.043])]).flat()},
  {c1:'#1c1410',c2:'#fff07a',y0:1.6,y1:1.98,k:.02,alt:{c1:'#1c1410',c2:'#ff6a4a'},prims:[hell([-.035,.13,0],[.108,.125,.114]),...[[-.02,.0],[-.075,.035],[-.075,-.035],[-.11,.0],[-.06,.075],[-.06,-.075]].map(([x,z],i)=>hcap([x,.20,z],[x*1.9-.04,.33-.02*(i%3),z*1.9],.044,.005))]},
  {c1:'#1c1410',c2:'#1c1410'},
  {c1:'#ffd23c',c2:'#ff9d1e',c3:'#1c1410',pat:6,ps:5,y0:0,y1:1,alt:{c1:'#ffffff',c2:'#c9d3e6'}},
  {c1:'#e23b4e',c2:'#ff6a5a',y0:0,y1:1,alt:{c1:'#1f8f9c',c2:'#3fd0cf'}},
  {c1:'#f7a51e',c2:'#ffc940',c3:'#1c1410',pat:6,ps:9,y0:1.3,y1:1.5,alt:{c1:'#dfe6f2',c2:'#ffffff'},k:.04,prims:[...arms((u)=>[ell(u,[-.0,.0,0],[.092,.075,.092])]),cap(2,[-.03,.25,-.15],[-.05,.27,0],.065,.075),cap(2,[-.03,.25,.15],[-.05,.27,0],.065,.075)]},
 ], strands:[ {bone:0,at:[-.12,.03,0],curve:t=>[-.62*Math.sin(t*1.7)-.12*Math.sin(t*4),-.42*Math.sin(t*2.2)+.75*t*t,.25*t],len:.95,n:12,w:t=>t>.93?.03:.037,flat:1,layer:8,stiff:.13,loose:.5,g:.0006,wave:.004,freq:3.4,col:0},
   {bone:1,at:[-.13,-.02,.03],curve:down(.35),len:.5,n:7,w:taper(.034,1),flat:.2,layer:9,stiff:.02,g:.0034},{bone:1,at:[-.13,-.02,-.03],curve:down(.5),len:.42,n:7,w:taper(.034,1),flat:.2,layer:9,stiff:.02,g:.0034,ph:1.5},
   {bone:4,at:[-.10*HS,.13*HS,.02],curve:down(.8,.2),len:.5,n:7,w:taper(.024,.8),flat:.2,layer:9,stiff:.02,g:.0028,ph:.7} ]}; },

 okina(){ return { body:{scale:1.06,wide:1.02,hipWide:1.02}, paint:paintOkina, layers:[
  {c1:'#3a3440',c2:'#5a5160',y0:.2,y1:1.6,prims:[...torso(.94),...armSkin(.86),...fist(1.02),...skull(),...foot(1)]},
  {c1:'#17131f',c2:'#3a2140',c3:'#d9a63a',pat:7,ps:7,y0:.6,y1:1.5,alt:{c1:'#e9e4da',c2:'#ffffff',c3:'#c4224a'},inf:.03,prims:[...torso(1.02),...arms((u,f)=>[cap(u,[0,0,0],[0,.27,0],.075,.10),cap(f,[0,0,0],[0,.17,0],.10,.17,{f:[1.2,1,.85],cut:[0,1,0,.17]})])]},
  {c1:'#e8dfd0',c2:'#4a2648',c3:'#d9a63a',pat:2,ps:9,y0:.1,y1:.85,alt:{c1:'#3a3440',c2:'#c4224a',c3:'#fff'},prims:hakama({a:.12,b:.155,c:.215,h:.35}),cell:.021},
  {c1:'#d9a63a',c2:'#ffd98a',c3:'#7a1d2a',pat:4,ps:15,y0:.9,y1:1.2,prims:obi(1.2)},
  {mask:1,c1:'#d9c49a',c2:'#f2e4c4',pat:20,y0:1.55,y1:1.85,cell:.0125,k:.03,prims:[hell([.02,.112,0],[.108,.130,.100]),hell([.11,.085,0],[.026,.032,.024]),hell([.07,.075,-.055],[.045,.035,.035]),hell([.07,.075,.055],[.045,.035,.035]),hell([.07,.005,0],[.045,.032,.045])]},
  {mask:1,c1:'#ffffff',c2:'#ffffff',cell:.0125,k:.012,prims:both(sg=>[hell([.105,.168,.050*sg],[.026,.026,.028])]).flat()},
  {c1:'#120f18',c2:'#2a2438',pat:0,y0:1.8,y1:2.2,k:.02,prims:[hell([-.03,.13,0],[.105,.12,.104]),hcap([-.02,.21,0],[-.045,.40,0],.088,.055,{f:[.9,1,.7]}),hcap([-.01,.215,0],[-.01,.215,.0],.108,.108,{f:[1,.28,1]})]},
  {c1:'#e6ecf6',c2:'#ffffff',pat:9,rigids:[[17,blade(1.12,.046,.009,.13,.12)]]},
  {c1:'#2a1a2c',c2:'#5a2440',c3:'#d9a63a',pat:5,ps:30,rigids:[[17,cyl(.018,.018,-.20,.10)]]},
  {c1:'#d9a63a',c2:'#ffd98a',pat:9,rigids:[[17,cyl(.050,.050,.10,.115,12)],[17,cyl(.021,.021,-.22,-.19)]]},
  {c1:'#ffffff',c2:'#d5d2e4',y0:0,y1:1},
  {c1:'#17131f',c2:'#6a2a5c',c3:'#d9a63a',pat:11,y0:.1,y1:.9,alt:{c1:'#f4efe6',c2:'#d9d2c4',c3:'#c4224a'}},
 ], strands:[ {bone:4,at:[.085*HS,-.01*HS,0],curve:t=>[.04*t,-t,0],len:.40,n:8,w:t=>.036*(1-t*.75),flat:.8,layer:10,stiff:.05,g:.003,col:0},
   ...[-.045,.045].map((z,i)=>({bone:4,at:[.06*HS,.0,z],curve:t=>[.0,-t,z*.6*t],len:.28,n:6,w:t=>.022*(1-t*.8),flat:.8,layer:10,stiff:.05,g:.003,ph:i,col:0})),
   ...[-.12,-.04,.04,.12].map((z,i)=>({bone:0,at:[-.10,.08,z],curve:down(.55,.12),len:.86,n:9,w:taper(.068,1.5),flat:.14,layer:11,stiff:.035,loose:.7,g:.0022,ph:i*.6,col:.16,light:1.4})),
   ...both((sg,R)=>({bone:R?9:6,at:[.05,.15,0],curve:t=>[t*.98,.1*t,0],len:.46,n:7,w:t=>.105*(1+.2*t),flat:.13,side:[0,1,0],layer:11,stiff:.05,g:.004,ph:R,col:0})) ]}; },
};
export const MASK_SCALE=HS;
