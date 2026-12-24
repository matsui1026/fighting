// Everything drawn with HTML: menus, HUD, announcements, sheets.
import { CHARS, ROSTER } from '../data/chars.js';
import { movesOf } from '../data/moves.js';
import { audio } from '../core/audio.js';
export const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
export function h(tag,attrs={},...kids){ const e=document.createElement(tag); for(const k in attrs){ const v=attrs[k]; if(k==='on') for(const n in v) e.addEventListener(n,v[n]); else if(k==='html') e.innerHTML=v; else if(k==='style') e.style.cssText=v; else if(v!==false&&v!=null) e.setAttribute(k,v===true?'':v); } for(const c of kids.flat()) if(c!=null&&c!==false) e.append(c.nodeType?c:document.createTextNode(c)); return e; }
export const btn=(label,cls,fn,snd='ok')=>h('button',{class:cls,on:{click:()=>{ audio.play(snd); fn(); }}},label);
export const DESC={
 kohaku:['まっすぐ飛ぶ狐火。離れて使う','低く駆けこんで突く','跳んできた相手を落とす','空から急降下する'],
 goura:['地面を走る岩の波','攻撃を受けても止まらない突進','体ごと回って周りを薙ぐ','落ちた場所の周りも揺らす'],
 hayate:['三枚の羽を続けて投げる','回りながら三度蹴りこむ','真上へ翔け上がる蹴り','空から斜めに襲いかかる'],
 shion:['ゆっくり進む花の輪','いちばん遠くまで届く二段突き','周りを薙ぎ、飛び道具も打ち返す','空から花の刃を降らせる'],
 raiga:['相手の足元に雷を落とす','ひと息に懐へ飛びこむ','雷をまとった二段の昇り打ち','雷とともに踏みつける'],
 okina:['斬りながら墨の刃を飛ばす','影に消えて背後から斬る','足元から黒い渦を立てる','空から斬り、墨の刃も落とす'] };

export class UI{
  constructor(){ this.scr={}; for(const k of ['title','select','hud','deck','talk','result','boon','modal','cutin','coach']) this.scr[k]=$('#'+k); this.bars=[$('.hbar.p1'),$('.hbar.p2')].map(b=>({el:b,face:b.querySelector('.face'),hp:b.querySelector('.cur'),red:b.querySelector('.red'),gd:b.querySelector('.gd'),g:b.querySelector('.gd i'),mt:[...b.querySelectorAll('.mt i')],wins:b.querySelector('.wins'),name:b.querySelector('.fname'),c:{}})); this.clock=$('#clock'); this.cb=[$('#combo1'),$('#combo2')]; this.uB=$('.b-U'); this.pg=$('.b-U .pg'); this.sB=$('.b-S'); this.gB=$('.b-G b'); this.lB=$('.b-L b'); this.face={}; this.busy=false; this.cutT=0; }
  show(k,on=true){ this.scr[k].hidden=!on; }
  only(...ks){ for(const k of ['title','select','hud','deck','talk','result','boon','modal']) this.scr[k].hidden=!ks.includes(k); }
  accent(c){ document.documentElement.style.setProperty('--el',c); }
  async wipe(fn){ const w=$('#wipe'); if(this.busy){ await fn(); return; } this.busy=true; w.className='in'; audio.play('move'); await wait(360); try{ await fn(); } finally{ await wait(60); w.className='out'; setTimeout(()=>{ w.className=''; this.busy=false; },440); } }

  // ---- HUD
  setup(fs,o={}){ fs.forEach((f,i)=>{ const b=this.bars[i]; b.c={}; b.face.src=this.face[f.id]; b.el.style.setProperty('--c',f.c.col); b.el.style.setProperty('--el',f.c.el==='ink'?'#ff4f7b':f.c.col2); b.name.textContent=o.names?.[i]||f.c.name; b.wins.innerHTML='<i></i>'.repeat(o.need||0); }); this.timer=o.timer!==false; this.clock.classList.toggle('inf',!this.timer); this.cb.forEach(c=>c.className=c.className.replace(/ on| pop/g,'')); $('#words').textContent=''; this.lab=''; this.accentBtn(fs[0]); }
  accentBtn(f){ this.sB.style.background=f.c.el==='ink'?'#5a2a66':f.c.el==='wind'?'#1f8d86':f.c.col; }
  wins(i,n){ [...this.bars[i].wins.children].forEach((e,k)=>e.classList.toggle('w',k<n)); }
  frame(w,my){ w.f.forEach((f,i)=>{ const b=this.bars[i],c=b.c, hp=f.hp/f.maxHp, red=Math.max(hp,f.red/f.maxHp); if(c.hp!==hp){ b.hp.style.transform=`scaleX(${hp})`; b.el.classList.toggle('low',hp<.25); c.hp=hp; } if(c.red!==red){ b.red.style.transform=`scaleX(${red})`; c.red=red; } const g=Math.round(f.guard); if(c.g!==g){ b.g.style.transform=`scaleX(${g/100})`; b.gd.classList.toggle('warn',g<35); c.g=g; } const m=Math.floor(f.meter); if(c.m!==m){ b.mt.forEach((e,k)=>{ const v=Math.max(0,Math.min(100,m-k*100)); e.style.setProperty('--v',v+'%'); e.classList.toggle('f',v>=100); }); if(!i){ this.pg.style.strokeDasharray=`${m} 300`; this.uB.classList.toggle('ready',m>=300); if(m>=300&&(c.m??0)<300) audio.play('ex'); } c.m=m; } });
    const t=this.timer?Math.ceil(w.time/60):'∞'; if(t!==this.ct){ this.ct=t; this.clock.firstElementChild.textContent=t; this.clock.classList.toggle('hot',this.timer&&t<=10); if(this.timer&&t<=10&&t>0&&w.phase==='fight') audio.play('tick'); }
    // the buttons always say what they will do right now
    const me=w.f[0],r=my?(Math.hypot(me.in?.mx||0,me.in?.mz||0)<.3?'':me.o&&w.rel(me)):'', mv=me.c.moves, s=me.air?mv[3]:r==='fw'?mv[1]:r==='bk'?mv[2]:mv[0], burst=(me.st==='hit'||me.st==='launch')&&me.meter>=100&&me.combo>=2&&!me.burstT, l=s+(me.gHeld?1:0)+(burst?1:0); if(l!==this.lab){ this.lab=l; this.sB.lastElementChild.textContent=s; this.lB.textContent=me.gHeld?'投':'弱'; this.gB.textContent=burst?'返':'守'; this.gB.parentElement.classList.toggle('alt',burst); } }
  hit(ev){ const i=ev.f.side,c=this.cb[i]; if(ev.n<2){ return; } c.innerHTML=`<b>${ev.n}</b>連<span>痛手 ${ev.o.cdmg}</span>`; c.classList.add('on'); c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); clearTimeout(c.t); c.t=setTimeout(()=>c.classList.remove('on'),1500); }
  word(t,side,cls){ const w=$('#words'); [...w.children].forEach(e=>{ if(e.dataset.s==side) e.remove(); }); const e=h('div',{class:'word '+(cls||'')+(side?' r':''),'data-s':side},t); w.append(e); setTimeout(()=>e.remove(),1000); }
  banner(t,sub='',cls='',sec=1.1){ const b=$('#banner'); b.textContent=''; b.append(h('div',{class:cls,style:`--t:${sec}s`},t,sub&&h('small',{},sub))); clearTimeout(this.bt); this.bt=setTimeout(()=>b.textContent='',sec*1000); }
  superName(f,m){ const c=this.scr.cutin; c.hidden=true; c.querySelector('.kan').innerHTML=[...m.n].map((x,i)=>`<span style="animation-delay:${.10+i*.07}s">${esc(x)}</span>`).join(''); c.querySelector('.yomi').textContent=m.yomi||''; c.style.setProperty('--el',f.c.el==='ink'?'#8f1b30':f.c.col); void c.offsetWidth; c.hidden=false; clearTimeout(this.cutT); this.cutT=setTimeout(()=>c.hidden=true,1150); }
  cinema(on){ if(this.cin===on) return; this.cin=on; this.scr.deck.classList.toggle('dim',on); }

  // ---- sheets
  sheet(k,...kids){ const s=this.scr[k]; s.textContent=''; const p=h('div',{class:'paper'},kids); s.append(p); s.hidden=false; p.scrollTop=0; return p; }
  close(k){ this.scr[k].hidden=true; this.scr[k].textContent=''; }
  seg(list,cur,fn){ const s=h('div',{class:'seg'}); list.forEach(([v,t,dis])=>s.append(h('button',{class:v===cur?'on':'',disabled:dis,on:{click:e=>{ audio.play('tap'); s.querySelectorAll('.on').forEach(q=>q.classList.remove('on')); e.currentTarget.classList.add('on'); fn(v); }}},t))); return s; }
  settings(set,apply,back){ const r=(t,k)=>h('label',{},t,h('input',{type:'range',min:0,max:1,step:.05,value:set[k],on:{input:e=>{ set[k]=+e.target.value; apply(k); },change:()=>audio.play('ok')}})); const g=(t,k,list)=>h('div',{class:'opt'},h('span',{},t),this.seg(list,set[k],v=>{ set[k]=v; apply(k); })); const oo=[[true,'入'],[false,'切']];
    this.sheet('modal',h('h2',{},'設定'),h('div',{class:'set'},r('音楽','bgm'),r('効果音','sfx'),g('振動','vibrate',oo),g('画面のゆれ','shake',oo),g('強い光','flash',oo),g('ボタン','size',[[.88,'小'],[1,'中'],[1.12,'大']]),g('利き手','lefty',[[false,'右'],[true,'左']]),g('画質','quality',[['low','軽い'],['auto','自動'],['high','高い']])),h('div',{class:'stack'},btn('閉じる','go',back,'back'))); }
  moves(id,back){ const M=movesOf(id),c=CHARS[id],D=DESC[id], k=(t,cl='')=>h('span',{class:'key '+cl},t), d=t=>k(t,'d'); const row=(keys,n,t)=>[h('dt',{},keys),h('dd',{},h('b',{},n),t||'')];
    this.sheet('modal',h('div',{class:'who2'},h('img',{src:this.face[id],alt:'',style:`background:${c.col}`}),h('div',{},h('h2',{},c.name+'の技'),h('p',{},c.desc))),
      h('h3',{},'技'),h('dl',{class:'mv'},row([k('技','s')],c.moves[0],D[0]),row([d('前'),k('技','s')],c.moves[1],D[1]),row([d('引'),k('技','s')],c.moves[2],D[2]),row([d('跳'),k('技','s')],c.moves[3],D[3]),row([k('奥義','u')],M.U5.n,'気が三つたまったら。近い相手に決まる'),row([k('技','s'),k('技','s')],'強化','出しはじめにもう一度押す。気をひとつ使う')),
      h('h3',{},'打撃'),h('dl',{class:'mv'},row([k('弱'),k('弱'),k('弱')],'連撃',`${M.L1.n}、${M.L2.n}、${M.L3.n}`),row([k('強','h')],M.H.n,'連撃のしめに'),row([d('前'),k('強','h')],M.F.n,'遅いが、守りを大きく削る'),row([d('引'),k('強','h')],M.U.n,'打ち上げる。当たったら弱で追う'),row([d('引'),k('弱')],M.C1.n,'足元をすくう')),
      h('h3',{},'守り'),h('dl',{class:'mv'},row([k('守','g')],'守る','当たる寸前なら「見切り」。相手が大きくよろける'),row([d('はじく')],'かわす','スティックをはじいた方へ。前なら駆けこむ'),row([k('守','g'),k('弱')],'投げ','守っている相手に効く'),row([k('守','g')],'面返し','連撃を受けている最中に。気をひとつ使って吹き飛ばす')),
      h('p',{class:'note'},'「前」は相手のほうへ、「引」は相手から離れるほうへ、スティックを倒したまま押します。'),h('div',{class:'stack'},btn('閉じる','go',back,'back'))); }
  record(sv,back){ const r=sv.rec,top=ROSTER.filter(id=>sv.use[id]).sort((a,b)=>sv.use[b]-sv.use[a]); const s=(b,t)=>h('div',{},h('b',{},b),t);
    this.sheet('modal',h('h2',{},'戦績'),h('div',{class:'stat'},s(r.fights,'試合'),s(r.wins,'勝ち'),s(r.combo,'最長の連撃')),h('div',{class:'stat'},s(r.parry,'見切り'),s(r.dodge,'かわし'),s(sv.best.wins,'百鬼夜行')),top.length?h('div',{class:'rec'},top.map(id=>h('div',{},h('img',{src:this.face[id],alt:'',style:`background:${CHARS[id].col}`}),h('span',{},CHARS[id].name+(sv.story[id]!==undefined?'　面影祭を制覇':'')),h('span',{},sv.use[id]+'試合')))):h('p',{},'まだ試合がありません。面影祭から始めてみましょう。'),h('div',{class:'stack'},btn('閉じる','go',back,'back'))); }
  talk(name,text,col){ return new Promise(ok=>{ const s=this.scr.talk; s.style.setProperty('--el',col||'#f1efe8'); $('#tName').textContent=name||''; $('#tName').hidden=!name; const p=$('#tText'); p.textContent=''; [...text].forEach((c,i)=>p.append(h('span',{style:`animation-delay:${i*22}ms`},c))); s.hidden=false; const t0=performance.now(), done=text.length*22+120; s.onclick=()=>{ if(performance.now()-t0<done&&!s.fast){ s.fast=1; p.querySelectorAll('span').forEach(q=>q.style.animation='none'); return; } s.fast=0; s.onclick=null; audio.play('tap'); s.hidden=true; ok(); }; }); }
}
export const wait=ms=>new Promise(r=>setTimeout(r,ms));
