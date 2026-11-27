const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:390,height:844}});
 let server=null;let testURL=process.env.TEST_URL;
 if(!testURL){const http=require('node:http'),path=require('node:path');const root=path.resolve(__dirname,'..');server=http.createServer((req,res)=>{const rel=new URL(req.url,'http://local').pathname;const target=path.resolve(root,'.'+(rel==='/'?'/index.html':rel));if(!target.startsWith(root+path.sep)){res.writeHead(403);res.end();return;}fs.readFile(target,(err,bytes)=>{if(err){res.writeHead(404);res.end();return;}res.setHeader('Content-Type',target.endsWith('.js')?'text/javascript':target.endsWith('.css')?'text/css':target.endsWith('.html')?'text/html':'application/octet-stream');res.end(bytes);});});await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));testURL='http://127.0.0.1:'+server.address().port+'/';}
 const errors=[];page.on('pageerror',err=>errors.push(err.message));
 const out=process.env.TEST_OUTPUT||'/tmp/slova-check';fs.mkdirSync(out,{recursive:true});
 await page.goto(testURL);
 await page.evaluate(()=>document.fonts.ready);
 await page.screenshot({path:out+'/home.png',fullPage:true});
 await page.locator('#rules-button').click();assert(await page.locator('#rules').isVisible());await page.locator('[data-close="rules"]').last().click();
 await page.locator('[data-count="3"]').click();assert(await page.locator('#name2').isVisible());
 await page.locator('#name0').fill('Первый');await page.locator('#name1').fill('Второй');await page.locator('#name2').fill('первый');
 await page.locator('#start-form button[type="submit"]').click();assert.equal(await page.evaluate(()=>state),null);
 await page.locator('#name2').fill('Третий');await page.locator('[data-seconds="60"]').click();
 await page.locator('#start-form button[type="submit"]').click();assert.equal(await page.evaluate(()=>state.stage),'ready');
 assert(!await page.locator('#app').innerText().then(t=>t.includes('электростанция')));
 // Deterministic fixture, preserving actual start/turn flow.
 await page.evaluate(()=>{state.base='электростанция';persist();render();});
 await page.locator('#begin-turn').click();assert.equal(await page.evaluate(()=>state.stage),'play');
 assert.equal(await page.locator('[data-letter]').count(),14);
 async function answer(word){await page.locator('#word-input').fill(word);await page.locator('#word-form button').click();}
 await answer('кот');assert.equal(await page.evaluate(()=>current().words.length),1);
 await answer('КОТ');assert.equal(await page.evaluate(()=>current().words.length),1);assert((await page.locator('#feedback').innerText()).includes('уже есть'));
 await answer('лотос');assert((await page.locator('#feedback').innerText()).includes('Не хватает букв'));
 await answer('электростанция');assert((await page.locator('#feedback').innerText()).includes('не засчитывается'));
 await answer('керт');assert((await page.locator('#feedback').innerText()).includes('Нет в игровом словаре'));
 await page.locator('#clear').click();
 for(const letter of ['л','е','с']){const index=await page.evaluate(c=>[...state.base].findIndex(x=>x===c),letter);await page.locator(`[data-letter="${index}"]`).click();}
 assert.equal(await page.locator('#word-input').inputValue(),'лес');await page.locator('#word-form button').click();assert.equal(await page.evaluate(()=>current().words.length),2);
 const deadline=await page.evaluate(()=>state.deadline);await page.reload();assert.equal(await page.evaluate(()=>state.deadline),deadline);assert.equal(await page.evaluate(()=>current().words.length),2);
 await page.screenshot({path:out+'/play.png',fullPage:true});
 await page.locator('#finish-turn').click();await page.locator('#confirm-cancel').click();assert.equal(await page.evaluate(()=>state.stage),'play');
 await page.locator('#finish-turn').click();await page.locator('#confirm-ok').click();assert.equal(await page.evaluate(()=>state.turn),1);
 assert(!await page.locator('#app').innerText().then(t=>t.includes('кот')));assert.equal(await page.locator('#word-input').count(),0);
 await page.locator('#begin-turn').click();await answer('кот');assert.equal(await page.evaluate(()=>current().words.length),1);
 // Absolute deadline expiry prevents a last-second answer and advances once only.
 await page.evaluate(()=>{state.deadline=Date.now()-1;persist();document.querySelector('#word-input').value='лес';submitWord();});
 assert.equal(await page.evaluate(()=>state.turn),2);assert.equal(await page.evaluate(()=>state.players[1].words.length),1);
 await page.locator('#begin-turn').click();await answer('рост');
 await page.evaluate(()=>{state.deadline=Date.now()-1;persist();});await page.reload();
 assert.equal(await page.evaluate(()=>state.stage),'results');assert.equal(await page.locator('.result-card').count(),3);
 assert.deepEqual(await page.evaluate(()=>state.players.map(p=>p.words.length)),[2,1,1]);
 assert((await page.locator('.result-head h1').innerText()).includes('Первый'));
 await page.locator('#missed summary').click();await page.locator('#missed-words li').first().waitFor();assert(await page.locator('#missed-words li').count()>0);
 await page.screenshot({path:out+'/results.png',fullPage:true});
 await page.reload();assert.equal(await page.evaluate(()=>state.stage),'results');
 await page.locator('#play-again').click();await page.locator('#confirm-cancel').click();assert.equal(await page.evaluate(()=>state.stage),'results');
 await page.locator('#play-again').click();await page.locator('#confirm-ok').click();assert.equal(await page.evaluate(()=>state),null);
 await page.locator('[data-count="2"]').click();await page.locator('#start-form button[type="submit"]').click();assert.equal(await page.evaluate(()=>state.players.length),2);
 await page.locator('#begin-turn').click();await page.evaluate(()=>{state.deadline=Date.now()-1;tick();tick();});assert.equal(await page.evaluate(()=>state.turn),1);
 await page.locator('#begin-turn').click();await page.evaluate(()=>{state.deadline=Date.now()-1;tick();});assert.equal(await page.locator('.result-card').count(),2);assert((await page.locator('h1').innerText()).includes('Слова ещё'));
 for(const width of [320,360,390,768,1440]){await page.setViewportSize({width,height:844});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow results '+width);}
 await page.evaluate(()=>localStorage.clear());await page.reload();
 for(const width of [320,390,768,1440]){await page.setViewportSize({width,height:844});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow setup '+width+' '+JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('body *')].map(e=>({tag:e.tagName,cls:e.className,right:e.getBoundingClientRect().right,width:e.getBoundingClientRect().width})).filter(e=>e.right>innerWidth+1).slice(0,8))));}
 await page.setViewportSize({width:1440,height:1000});await page.screenshot({path:out+'/desktop.png',fullPage:true});
 await page.evaluate(()=>localStorage.setItem(KEY,'{broken'));await page.reload();assert(await page.locator('#start-form').isVisible());
 await page.locator('#name0').fill('<img src=x onerror=x()>');await page.locator('#start-form button[type="submit"]').click();assert.equal(await page.locator('#app img').count(),0);
 assert.deepEqual(errors,[]);
 console.log('PASS: 2/3 players, names, timers, valid/duplicate/invalid words, click letters, absolute deadlines, reload, concealed opponent answers, per-player duplicate policy, early end/cancel, tie/zero scores, results, solutions, restart, escaping, corrupt save, mobile/desktop widths.');
 await browser.close();if(server)await new Promise(resolve=>server.close(resolve));
})().catch(err=>{console.error(err);process.exit(1)});
