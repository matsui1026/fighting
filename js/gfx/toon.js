// Woodblock-print toon shading: flat key/shade planes, bokashi gradients,
// traditional patterns, brush-weight outlines and planar ink shadows.
import * as THREE from '../../vendor/three.module.min.js';

export const LIGHT = { // shared by every character material; stages rewrite the values
  uL:{value:new THREE.Vector3(.45,.75,.55).normalize()}, uKey:{value:new THREE.Color(1,1,1)}, uShade:{value:new THREE.Color(.52,.5,.78)},
  uRim:{value:new THREE.Color(1,.9,.8)}, uInk:{value:new THREE.Color(.07,.06,.13)}, uTime:{value:0}, uPx:{value:1}, uShadowC:{value:new THREE.Vector4(.07,.06,.2,.55)},
};

export const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}
`;
const PATTERN = `
// 1 seigaiha 2 asanoha 3 ichimatsu 4 uroko 5 stripes 6 tiger 7 clouds 8 feathers 9 metal 10 dots(petal) 11 hem band 12 lightning
float pat(float id, vec2 p){
  if(id<.5) return 0.;
  if(id<1.5){ float m=0.; for(int k=0;k<2;k++){ vec2 q=p; q.y*=2.; float r=floor(q.y)-float(k); vec2 c=vec2(floor(q.x-mod(r,2.)*.5)+.5+mod(r,2.)*.5, r); float d=length(vec2(q.x-c.x,(q.y-c.y)*.5))*2.; if(d<1.){ float s=fract(d*3.); m=step(.62,s); break; } } return m; }
  if(id<2.5){ p*=1.2; vec2 s=vec2(1.,1.732); vec2 a=mod(p,s)-s*.5,b=mod(p+s*.5,s)-s*.5; vec2 g=dot(a,a)<dot(b,b)?a:b; float an=atan(g.y,g.x); float sec=mod(an,1.0472)-.5236; float r=length(g); float l=min(abs(sin(sec))*r, abs(r*cos(sec)-.5)); float l2=abs(sin(mod(an+.5236,1.0472)-.5236))*r; return step(min(l,l2),.032); }
  if(id<3.5){ vec2 c=floor(p*1.6); return mod(c.x+c.y,2.); }
  if(id<4.5){ p*=1.4; float r=floor(p.y); vec2 f=vec2(fract(p.x+mod(r,2.)*.5)-.5,fract(p.y)); return step(abs(f.x)*2.,1.-f.y); }
  if(id<5.5) return step(.6,fract(p.x*1.6));
  if(id<6.5){ float w=vn(p*vec2(1.2,2.2))*1.6; float s=abs(fract(p.y*1.1+w*.7+abs(fract(p.x*.5)-.5)*1.2)-.5); return step(s,.13+.06*vn(p*3.)); }
  if(id<7.5){ float f=fbm(p*.9); return step(.5,f)*step(fract(f*9.),.55); }
  if(id<8.5){ p*=1.3; float r=floor(p.y); vec2 f=vec2(fract(p.x+mod(r,2.)*.5)-.5,fract(p.y)); float d=length(vec2(f.x*1.7,(f.y-.75)*1.0)); return max(step(abs(d-.72),.07),step(abs(f.x),.03)*step(f.y,.6)); }
  if(id<9.5) return 0.;
  if(id<10.5){ p*=1.1; vec2 c=floor(p),f=fract(p)-.5; f-=(vec2(h21(c),h21(c+9.))-.5)*.35; float a=atan(f.y,f.x)+h21(c+3.)*6.; float r=.26+.09*cos(a*5.); return step(length(f),r)*step(.35,h21(c+5.)); }
  if(id<11.5) return 0.;
  { p*=.9; float z=abs(fract(p.x+floor(fract(p.y*.8)*3.)*.22)-.5); return step(z,.09); }
}`;

const SKIN_V = `
#ifdef STRAND
  attribute float aT;
#else
  uniform mat4 uB3[18]; attribute vec4 aBone; attribute vec4 aWt;
#endif
attribute float aLayer; uniform vec3 uA[NL]; uniform vec3 uBc[NL]; uniform vec3 uC[NL]; uniform vec4 uP[NL];
void skin(out vec3 p,out vec3 n){
#ifdef STRAND
  p=position; n=normal;
#else
  mat4 m=uB3[int(aBone.x)]*aWt.x+uB3[int(aBone.y)]*aWt.y+uB3[int(aBone.z)]*aWt.z+uB3[int(aBone.w)]*aWt.w;
  p=(m*vec4(position,1.)).xyz; n=mat3(m)*normal;
#endif
}`;

const mainV = SKIN_V+`
flat varying vec3 cA; flat varying vec3 cB; flat varying vec3 cC; flat varying vec4 cP; flat varying float vLay;
varying vec3 vN; varying vec3 vW; varying vec3 vB; varying vec3 vBN; varying float vT;
void main(){ vec3 p,n; skin(p,n); int l=int(aLayer+.5); cA=uA[l];cB=uBc[l];cC=uC[l];cP=uP[l];vLay=aLayer;
  vB=position; vBN=normal;
#ifdef STRAND
  vT=aT;
#else
  vT=position.y;
#endif
  vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; vN=mat3(modelMatrix)*n; gl_Position=projectionMatrix*viewMatrix*w; }`;

const mainF = NOISE+PATTERN+`
uniform vec3 uL,uKey,uShade,uRim; uniform float uTime; uniform vec4 uFlash; uniform vec4 uAura; uniform float uDis; uniform float uCrack; uniform sampler2D uMask; uniform sampler2D uCrackT; uniform vec3 uHeadO; uniform float uHeadS;
flat varying vec3 cA; flat varying vec3 cB; flat varying vec3 cC; flat varying vec4 cP; flat varying float vLay;
varying vec3 vN; varying vec3 vW; varying vec3 vB; varying vec3 vBN; varying float vT;
void main(){
  if(uDis>0.){ float f=fbm(vW.xy*9.+vW.z*3.); if(f<uDis*.95) discard; }
  vec3 N=normalize(vN); vec3 V=normalize(cameraPosition-vW);
  float grain=vn(vB.xy*vec2(90.,26.)+vB.z*60.);
  float nl=dot(N,uL)+(grain-.5)*.10;
  vec3 base=mix(cA,cB,smoothstep(cP.z,cP.w,vT+(grain-.5)*.03));
#ifndef STRAND
  if(cP.x>19.5){ // painted mask, cylindrical projection around the head
    vec3 q=(vB-uHeadO)/uHeadS; float u=atan(q.z,q.x+.02)/3.4907+.5; vec4 t=texture2D(uMask,vec2(u,(q.y+.06)/.36)); base=mix(base,t.rgb,t.a);
    if(uCrack>0.){ float k=texture2D(uCrackT,vec2(u,(q.y+.06)/.36)).r; float e=1.-uCrack; base=mix(base,vec3(.05,.03,.09),smoothstep(e-.02,e+.05,k)*step(.02,uCrack)*step(.03,k)); }
  } else if(cP.x>10.5&&cP.x<11.5){ base=mix(base,cC,step(vT,cP.z+(cP.w-cP.z)*.16)); }
  else if(cP.x>.5){ vec3 an=abs(vBN); vec2 uv=an.z>an.x*.8?vB.xy:vB.zy; base=mix(base,cC,pat(cP.x,uv*cP.y)); }
#else
  if(cP.x>10.5&&cP.x<11.5){ base=mix(base,cC,step(.86,vT)); } else if(cP.x>4.5&&cP.x<6.5) base=mix(base,cC,step(.62,fract(vT*cP.y+grain*.08)));
#endif
  float lit=smoothstep(-.02,.05,nl-.02);
  vec3 c=mix(base*uShade,base*uKey,lit); c*=mix(.8,1.,smoothstep(-.7,-.55,nl));
  if(cP.x>8.5&&cP.x<9.5){ float s=dot(reflect(-V,N),uL); c=mix(c,vec3(1.),smoothstep(.55,.62,s)*.75); c=mix(c,base*1.25,smoothstep(.1,.16,s)*.35); }
  float fr=1.-max(dot(N,V),0.); float rim=smoothstep(.60,.68,fr)*smoothstep(-.1,.35,N.y*.5+dot(N.xz,-uL.xz)*.6+.15);
  c=mix(c,uRim,rim*.55);
  c=mix(c,uAura.rgb,uAura.a*smoothstep(.25,.95,fr+.12*sin(uTime*18.+vW.y*14.)));
  c=mix(c,uFlash.rgb,uFlash.a);
  gl_FragColor=vec4(c,1.); }`;

const outV = SKIN_V+NOISE+`
uniform float uPx,uW,uTime; varying float vS;
void main(){ vec3 p,n; skin(p,n); vec4 w=modelMatrix*vec4(p,1.); vec3 wn=normalize(mat3(modelMatrix)*n); vS=w.y+w.x;
  vec4 c=projectionMatrix*viewMatrix*w; vec2 d=(projectionMatrix*viewMatrix*vec4(wn,0.)).xy; d.x*=uPx; d=normalize(d+1e-5); d.x/=uPx;
  float b=.72+.75*vn(position.xy*13.+position.z*9.); c.xy+=d*uW*b*(1.+c.w*.12); c.z+=.0004*c.w; gl_Position=c; }`;
const outF = NOISE+`uniform vec3 uInk; uniform float uDis; uniform vec4 uAura; varying float vS; void main(){ if(uDis>.02) discard; gl_FragColor=vec4(mix(uInk,uAura.rgb*.6,uAura.a*.5),1.); }`;
const shV = SKIN_V+`uniform vec3 uL; uniform float uFloor; void main(){ vec3 p,n; skin(p,n); vec4 w=modelMatrix*vec4(p,1.); float h=max(w.y-uFloor,0.); w.xz-=uL.xz/uL.y*h*.8; w.y=uFloor+.012; gl_Position=projectionMatrix*viewMatrix*w; }`;
const shF = `uniform vec4 uShadowC; uniform float uDis; void main(){ if(uDis>.5) discard; gl_FragColor=uShadowC; }`;

export const NL=16;
export function charUniforms(layers){
  const A=[],Bc=[],C=[],P=[]; const col=h=>new THREE.Color(h);
  for(let i=0;i<NL;i++){ const l=layers[i]||{c1:'#fff'}; A.push(col(l.c1));Bc.push(col(l.c2||l.c1));C.push(col(l.c3||l.c1)); P.push(new THREE.Vector4(l.pat||0,l.ps||8,l.y0??0,l.y1??1)); }
  return { uA:{value:A},uBc:{value:Bc},uC:{value:C},uP:{value:P}, uFlash:{value:new THREE.Vector4(1,1,1,0)}, uAura:{value:new THREE.Vector4(1,1,1,0)}, uDis:{value:0}, uCrack:{value:0}, uMask:{value:null}, uCrackT:{value:null}, uHeadO:{value:new THREE.Vector3()}, uHeadS:{value:1}, uW:{value:.0042}, uFloor:{value:0} };
}
export function charMaterials(u, strand){
  const defs={NL}; if(strand) defs.STRAND=1;
  const uniforms={...LIGHT,...u};
  const main=new THREE.ShaderMaterial({vertexShader:mainV,fragmentShader:mainF,uniforms,defines:defs});
  const out=new THREE.ShaderMaterial({vertexShader:outV,fragmentShader:outF,uniforms,defines:defs,side:THREE.BackSide});
  const sh=new THREE.ShaderMaterial({vertexShader:shV,fragmentShader:shF,uniforms,defines:defs,transparent:true,depthWrite:false,side:THREE.DoubleSide,
    stencilWrite:true,stencilFunc:THREE.NotEqualStencilFunc,stencilRef:1,stencilZPass:THREE.ReplaceStencilOp,stencilFail:THREE.KeepStencilOp,stencilZFail:THREE.KeepStencilOp});
  return {main,out,sh};
}
