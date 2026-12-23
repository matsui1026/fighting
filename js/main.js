import { Game } from './game/game.js';
import { buildModel } from './gfx/view.js';
import { ROSTER, CHARS } from './data/chars.js';
import { save } from './core/save.js';
import { $, wait } from './ui/ui.js';
const step=()=>new Promise(r=>{ let d=0; const f=()=>{ if(!d){ d=1; r(); } }; requestAnimationFrame(()=>setTimeout(f,0)); setTimeout(f,120); });
async function boot(){ const bar=$('#bootBar'),msg=$('#bootMsg'); const p=v=>bar.style.transform=`scaleX(${v})`; try{
    await step(); const g=new Game(); const order=[save.last,...ROSTER.filter(i=>i!==save.last)]; let k=0; for(const id of order){ msg.textContent=`${CHARS[id].mask}を彫っています`; await step(); buildModel(id); p(++k/7); } msg.textContent='提灯に火を入れています'; await step(); Object.assign(g.ui.face,g.show.portraits(ROSTER)); p(1); try{ await Promise.race([Promise.all(['Yuji Boku','Zen Antique','Zen Kaku Gothic New'].flatMap(f=>[document.fonts.load(`40px "${f}"`,'面影'),document.fonts.load(`40px "${f}"`,'09')])),wait(4000)]); }catch(e){}
    $('#bPause').onclick=()=>g.pause(); await g.title(true); g.start(); await step(); await wait(260); $('#boot').classList.add('done'); setTimeout(()=>$('#boot').remove(),700); window.game=g; window.ready=1;
  }catch(e){ console.error(e); msg.textContent='この端末では3D描画を始められませんでした。別のブラウザで開いてみてください。'; bar.parentElement.hidden=true; } }
boot();
