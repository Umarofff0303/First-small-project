const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const base = process.env.TEST_URL || 'http://localhost:5173';
const shots = process.env.SHOT_DIR || path.join(__dirname,'../test-results');
fs.mkdirSync(shots,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH || '/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
 try {
 const context=await browser.newContext({viewport:{width:1440,height:1300},deviceScaleFactor:1});
 const page=await context.newPage(); const errors=[],failures=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error') errors.push(m.text())});
 page.on('response',r=>{if(r.status()>=400) failures.push(r.url())});
 await page.goto(base); await page.locator('#model-status[data-state=ready]').waitFor({timeout:30000});
 assert.equal(await page.locator('#recognize').isDisabled(),true);
 assert.equal(await page.locator('#prediction').textContent(),'?');
 const box=await page.locator('#drawing').boundingBox();
 async function draw(strokes) {
  await page.locator('#clear').click();
  for(const points of strokes){
   await page.mouse.move(box.x+points[0][0]*box.width,box.y+points[0][1]*box.height);await page.mouse.down();
   for(const [x,y] of points.slice(1)) await page.mouse.move(box.x+x*box.width,box.y+y*box.height,{steps:3});
   await page.mouse.up();
  }
 }
 const ellipse=(cx,cy,rx,ry,start=0,end=2*Math.PI)=>Array.from({length:49},(_,i)=>{const a=start+(end-start)*i/48;return[cx+Math.cos(a)*rx,cy+Math.sin(a)*ry]});
 const paths=[
 [ellipse(.5,.5,.22,.32)],
 [[[.45,.23],[.53,.17],[.53,.82]]],
 [[[.28,.28],[.38,.17],[.59,.17],[.7,.27],[.65,.4],[.3,.79],[.72,.79]]],
 [[[.3,.22],[.51,.16],[.69,.26],[.64,.39],[.49,.48],[.64,.52],[.7,.66],[.61,.8],[.4,.82],[.29,.75]]],
 [[[.6,.18],[.29,.59],[.75,.59]],[[.6,.18],[.6,.84]]],
 [[[.7,.19],[.34,.19],[.3,.46],[.54,.43],[.7,.54],[.7,.68],[.6,.8],[.39,.82],[.28,.73]]],
 [[[.65,.19],[.48,.23],[.33,.41],[.28,.64],[.33,.79],[.5,.84],[.66,.76],[.69,.61],[.59,.5],[.42,.49],[.3,.6]]],
 [[[.26,.2],[.73,.2],[.45,.82]]],
 [ellipse(.5,.35,.16,.18),ellipse(.5,.65,.2,.2)],
 [ellipse(.5,.35,.19,.19),[[.68,.34],[.63,.58],[.48,.82]]]
 ];
 const manual=[];
 for(let digit=0;digit<10;digit++){
  await draw(paths[digit]);await page.locator('#recognize').click();
  await page.waitForFunction(()=>document.querySelector('#prediction').textContent!=='?');
  manual.push({drawn:digit,predicted:await page.locator('#prediction').textContent(),confidence:await page.locator('#confidence').textContent()}); console.log('Pointer digit',JSON.stringify(manual.at(-1)));
 }
 // Clear, undo, redo and live prediction use the real pointer-driven canvas.
 await page.locator('#undo').click();
 assert.equal(await page.locator('#prediction').textContent(),'?');
 await page.locator('#redo').click();
 await page.locator('#clear').click();assert.equal(await page.locator('#recognize').isDisabled(),true);
 await page.locator('#live-mode').check();await draw(paths[7]);
 await page.waitForFunction(()=>document.querySelector('#prediction').textContent!=='?');
 assert.equal(await page.locator('#prediction').textContent(),'7');
 await page.locator('#live-mode').uncheck();
 assert.equal(await page.locator('.history-item').count(),8);
 await page.locator('.history-item').last().click();assert((await page.locator('#prediction-note').textContent()).includes('Tarixdagi'));
 await page.locator('#clear-history').click();assert.equal(await page.locator('.history-item').count(),0);
 await page.locator('#about-button').click();assert.equal(await page.locator('#about-dialog').evaluate(x=>x.open),true);await page.keyboard.press('Escape');
 await draw(paths[7]);await page.locator('#recognize').click();await page.waitForFunction(()=>document.querySelector('#prediction').textContent!=='?');
 await page.waitForTimeout(500);await page.screenshot({path:path.join(shots,'desktop.png'),fullPage:true});
 // Independently compare browser TensorFlow.js results to NumPy operations on Keras weights.
 const fixtures=JSON.parse(fs.readFileSync(path.join(__dirname,'mnist-samples.json')));
 const audit=await page.evaluate(async fixtures=>{
  const {DigitModel}=await import('./js/model.js');const {preprocess}=await import('./js/preprocess.js');
  const net=new DigitModel();await net.load();const backend=tf.getBackend();let rawCorrect=0,processedCorrect=0,maxError=0;
  const perDigit=Array.from({length:10},()=>({tested:0,correct:0}));
  for(const sample of fixtures){
   const raw=await net.predict(new Float32Array(sample.pixels.map(x=>x/255)));
   if(+raw.digit===sample.label)rawCorrect++;
   raw.probabilities.forEach((x,i)=>maxError=Math.max(maxError,Math.abs(x-sample.reference[i])));
   const small=document.createElement('canvas');small.width=small.height=28;const c=small.getContext('2d');const image=c.createImageData(28,28);
   sample.pixels.forEach((x,i)=>{image.data[i*4]=image.data[i*4+1]=image.data[i*4+2]=x;image.data[i*4+3]=255});c.putImageData(image,0,0);
   const large=document.createElement('canvas');large.width=large.height=480;const l=large.getContext('2d');l.fillStyle='black';l.fillRect(0,0,480,480);l.drawImage(small,70,40,310,310);
   const input=preprocess(large);if(JSON.stringify(input.shape)!=='[1,28,28,1]')throw Error('Input shape');
   const result=await net.predict(input.pixels);perDigit[sample.label].tested++;
   if(+result.digit===sample.label){processedCorrect++;perDigit[sample.label].correct++}
  }
  const before=tf.memory().numTensors;for(let i=0;i<25;i++)await net.predict(new Float32Array(fixtures[0].pixels.map(x=>x/255)));
  const after=tf.memory().numTensors;
  // Explicit CPU path is a supported fallback, checked against the same independent reference.
  await tf.setBackend('cpu');await tf.ready();
  const cpu=await net.predict(new Float32Array(fixtures[0].pixels.map(x=>x/255)));
  const cpuError=Math.max(...cpu.probabilities.map((x,i)=>Math.abs(x-fixtures[0].reference[i])));
  net.model.dispose();return{backend,rawCorrect,processedCorrect,maxError,cpuError,perDigit,tensorsBefore:before,tensorsAfter:after};
 },fixtures);
 assert.equal(audit.rawCorrect,100);assert(audit.processedCorrect>=95);assert(audit.maxError<1e-4);assert(audit.cpuError<1e-4);assert.equal(audit.tensorsBefore,audit.tensorsAfter);
 // Centering is independent of placement, and blank inputs never generate predictions.
 const preprocessing=await page.evaluate(async()=>{
  const {preprocess}=await import('./js/preprocess.js');
  const c=document.createElement('canvas');c.width=c.height=480;const ctx=c.getContext('2d');ctx.fillStyle='#000';ctx.fillRect(0,0,480,480);const blank=preprocess(c);
  const draw=(x,y)=>{ctx.fillStyle='#000';ctx.fillRect(0,0,480,480);ctx.fillStyle='#fff';ctx.fillRect(x,y,35,200);return preprocess(c).pixels};
  const a=draw(30,40),b=draw(300,200);return{blank,isSame:a.every((v,i)=>v===b[i]),normalized:a.every(v=>v>=0&&v<=1)};
 });assert.equal(preprocessing.blank,null);assert(preprocessing.isSame);assert(preprocessing.normalized);
 // Mobile layout and real touch pointer events.
 const mobileContext=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const mobile=await mobileContext.newPage();mobile.on('pageerror',e=>errors.push(e.message));
 await mobile.goto(base);await mobile.locator('#model-status[data-state=ready]').waitFor();
 const mobileBox=await mobile.locator('#drawing').boundingBox();const cdp=await mobileContext.newCDPSession(mobile);
 const x=mobileBox.x+mobileBox.width*.5,y=mobileBox.y+mobileBox.height*.25;
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
 for(let i=1;i<=12;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y+i*mobileBox.height*.04}]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 assert.equal(await mobile.locator('#recognize').isEnabled(),true);await mobile.locator('#recognize').click();await mobile.waitForFunction(()=>document.querySelector('#prediction').textContent!=='?');
 assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await mobile.waitForTimeout(500);await mobile.screenshot({path:path.join(shots,'mobile.png'),fullPage:true});
 // Failed weights show an error, never a fabricated result, and retry succeeds.
 const broken=await context.newPage();let block=true;
 await broken.route('**/web_model/*.bin',route=>block?route.fulfill({status:404,body:'Missing test weight'}):route.continue());
 await broken.goto(base);await broken.locator('#model-status[data-state=error]').waitFor();assert.equal(await broken.locator('#prediction').textContent(),'?');
 block=false;await broken.locator('#retry').click();await broken.locator('#model-status[data-state=ready]').waitFor();
 assert.deepEqual(errors,[]);assert.deepEqual(failures,[]);
 const report={manualPointerDrawings:manual,mnist:audit,preprocessing,mouse:true,touch:true,undoRedo:true,clear:true,liveMode:true,history:true,retry:true,mobileOverflow:false,consoleErrors:errors,failedRequests:failures};
 fs.writeFileSync(path.join(shots,'browser-report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
