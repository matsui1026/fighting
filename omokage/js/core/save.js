// Progress and settings, kept on this device only.
const KEY='omokage.v1';
const reduce=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion:reduce)').matches;
const DEF={ set:{bgm:.7,sfx:.9,quality:'auto',flash:!reduce,shake:!reduce,vibrate:true,size:1,lefty:false}, last:'kohaku', foe:'goura', stage:'yoimiya', level:1, first:true, story:{}, best:{wins:0,id:''}, rec:{fights:0,wins:0,combo:0,parry:0,dodge:0,sup:0}, use:{} };
function merge(a,b){ const o={...a}; if(b&&typeof b==='object') for(const k in b) o[k]=a[k]&&typeof a[k]==='object'&&!Array.isArray(a[k])?merge(a[k],b[k]):b[k]; return o; }
let d=DEF; try{ d=merge(DEF,JSON.parse(localStorage.getItem(KEY)||'{}')); }catch(e){ d=merge(DEF,{}); }
export const save=d;
export function store(){ try{ localStorage.setItem(KEY,JSON.stringify(d)); }catch(e){} }
export const okinaOpen=()=>Object.keys(d.story).length>0||d.best.wins>=5;
