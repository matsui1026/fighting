// node tools/shot.mjs url out w h : screenshot of the full page once window.ready is set
import {createRequire} from 'module'; const {chromium}=createRequire('/')('playwright');
const [,,url,out,w=1200,h=700]=process.argv; const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}); const p=await b.newPage({viewport:{width:+w,height:+h}});
p.on('console',m=>console.log('['+m.type()+']',m.text().slice(0,1500)));p.on('pageerror',e=>console.log('ERR',e.stack)); await p.goto(url); await p.waitForFunction('window.ready',{timeout:100000}).catch(e=>console.log('timeout')); const el=await p.$('canvas#o'); if(el) await el.screenshot({path:out}); else await p.screenshot({path:out}); await b.close();
