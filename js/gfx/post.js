// Final pass: washi grain, bokashi grade, impact frames, radial blur.
import * as THREE from '../../vendor/three.module.min.js';
import { NOISE } from './toon.js';
export class Post{
  constructor(r){ this.r=r; this.rt=new THREE.WebGLRenderTarget(4,4,{samples:4,stencilBuffer:true,depthBuffer:true,type:THREE.UnsignedByteType}); this.u={tD:{value:this.rt.texture},uR:{value:new THREE.Vector2(1,1)},uT:{value:0},uInk:{value:0},uInkA:{value:new THREE.Color('#171221')},uInkB:{value:new THREE.Color('#f3efe6')},uBlur:{value:0},uC:{value:new THREE.Vector2(.5,.5)},uCA:{value:0},uV:{value:.34},uVC:{value:new THREE.Color('#1a1440')},uFlash:{value:new THREE.Vector4(1,1,1,0)},uG:{value:1},uSat:{value:1},uFade:{value:0}};
    this.sc=new THREE.Scene(); this.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1); const m=new THREE.ShaderMaterial({uniforms:this.u,depthTest:false,depthWrite:false,vertexShader:`varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }`,fragmentShader:NOISE+`varying vec2 v; uniform sampler2D tD; uniform vec2 uR,uC; uniform float uT,uInk,uBlur,uCA,uV,uG,uSat,uFade; uniform vec3 uInkA,uInkB,uVC; uniform vec4 uFlash;
      void main(){ vec3 c; vec2 d=v-uC; if(uBlur>.001){ c=vec3(0.); float j=h21(v*uR)*.6; for(int i=0;i<7;i++) c+=texture2D(tD,uC+d*(1.-uBlur*(float(i)+j)/7.)).rgb; c/=7.; } else if(uCA>.0005){ c=vec3(texture2D(tD,v+d*uCA).r,texture2D(tD,v).g,texture2D(tD,v-d*uCA).b); } else c=texture2D(tD,v).rgb;
        float l=dot(c,vec3(.3,.55,.15)); if(uInk>.01){ float n=fbm(v*uR/uR.y*vec2(90.,24.)); float k=smoothstep(.40,.46,l+(n-.5)*.20); vec3 ik=mix(uInkA,uInkB,k); float red=smoothstep(.22,.34,c.r-max(c.g,c.b)); ik=mix(ik,vec3(.85,.16,.24),red*k*.9); c=mix(c,ik,uInk); }
        c=mix(vec3(l),c,uSat); vec2 px=v*uR/uR.y; float g=vn(px*vec2(420.,150.))*.5+vn(px*vec2(130.,520.))*.5; c*=1.+(g-.5)*.10*uG; vec2 q=(v-.5)*vec2(1.,.92); float vg=smoothstep(.30,.86,length(q)); c=mix(c,c*uVC*1.6,vg*uV); c=mix(c,uFlash.rgb,uFlash.a); c*=1.-uFade; gl_FragColor=vec4(c,1.); }`}); this.sc.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),m)); }
  size(w,h){ this.rt.setSize(w,h); this.u.uR.value.set(w,h); }
  render(scene,cam){ this.r.setRenderTarget(this.rt); this.r.clear(true,true,true); this.r.render(scene,cam); this.r.setRenderTarget(null); this.r.render(this.sc,this.cam); }
}
