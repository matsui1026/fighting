// Scripted session: node tools/play.mjs outPrefix w h scenario
import {createRequire} from 'module'; const {chromium}=createRequire('/')('playwright');
const [,,out,w=390,h=844,sc='menu']=process.argv; const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}); const ctx=await b.newContext({viewport:{width:+w,height:+h},hasTouch:true,isMobile:true,deviceScaleFactor:+(process.env.DPR||1)}); const p=await ctx.newPage(); const errs=[];
p.on('console',m=>{ const t=m.text(); if(!/GL Driver|GPU stall/.test(t)){ errs.push(t); console.log('['+m.type()+']',t.slice(0,600)); } }); p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,900)));
await p.addInitScript(q=>{ window.__shot=1; try{ if(!localStorage.getItem('omokage.v1')) localStorage.setItem('omokage.v1',JSON.stringify({set:{quality:q}})); }catch(e){} },process.env.Q||'low'); const t0=Date.now(); await p.goto('http://localhost:8123/index.html'); await p.waitForFunction('window.ready',{timeout:60000}); console.log('boot ms',Date.now()-t0); let n=0; const shot=async t=>{ await p.screenshot({path:`${out}_${String(n++).padStart(2,'0')}_${t}.png`}); }; const s=ms=>p.waitForTimeout(ms); const tap=q=>p.locator(q).first().tap();
// advance the game itself without waiting for the slow software renderer
const run=k=>p.evaluate(k=>{ const g=window.game; for(let i=0;i<k;i++) if(!g.paused) g.tick(); g.show.render(); },k);
const M=await import('./scenarios.mjs'); await M[sc]({p,shot,s,tap,run}); await b.close();
