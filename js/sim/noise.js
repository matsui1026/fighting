export const rng=s=>{ let a=s>>>0; return()=>{ a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return((t^t>>>14)>>>0)/4294967296; }; };
export const clamp=(x,a,b)=>x<a?a:x>b?b:x, lerp=(a,b,t)=>a+(b-a)*t, ss=(a,b,x)=>{ x=clamp((x-a)/(b-a),0,1); return x*x*(3-2*x); };
const h2=(x,y,s)=>{ let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(s,974634777)|0; n=Math.imul(n^n>>>13,1274126177); return((n^n>>>16)>>>0)/4294967296; };
export function noise(x,y,s=0){ const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*f*(f*(f*6-15)+10),v=g*g*g*(g*(g*6-15)+10); return lerp(lerp(h2(i,j,s),h2(i+1,j,s),u),lerp(h2(i,j+1,s),h2(i+1,j+1,s),u),v)*2-1; }
export const fbm=(x,y,s=0,o=4)=>{ let r=0,a=.5; for(let i=0;i<o;i++){ r+=a*noise(x,y,s+i); x=x*2.03+17.1; y=y*2.03-9.7; a*=.5; } return r; };
export const angd=(a,b)=>{ let d=(b-a)%(Math.PI*2); if(d>Math.PI) d-=Math.PI*2; if(d<-Math.PI) d+=Math.PI*2; return d; };
