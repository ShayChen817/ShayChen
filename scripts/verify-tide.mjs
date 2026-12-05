import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
await mkdir('qa/tide', {recursive:true});
const browser=await chromium.launch({channel:'msedge',headless:true});
const results=[];
const base=(process.env.TEST_URL || 'http://127.0.0.1:4321').replace(/\/$/, '');
try {
 for(const viewport of [{width:1440,height:900},{width:390,height:844}]) {
  const context=await browser.newContext({viewport,isMobile:viewport.width<700,hasTouch:viewport.width<700});
  const page=await context.newPage(); const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.addInitScript(()=>{window.violations=[];document.addEventListener('securitypolicyviolation',e=>window.violations.push(e.effectiveDirective));});
  await page.goto(`${base}/zh/`,{waitUntil:'networkidle'});
  await page.waitForSelector('#ink-canvas.ready');
  await page.waitForFunction(()=>document.querySelector('.hero-wordmark svg').dataset.writing==='false');
  const {distance, leadDistance}=await page.locator('.opening-sequence').evaluate(el=>{
   const style=getComputedStyle(el);
   const base=parseFloat(style.getPropertyValue('--tide-base'));
   const tail=parseFloat(style.getPropertyValue('--tide-tail'));
   const distance=el.offsetHeight-el.querySelector('.hero').offsetHeight;
   return {distance,leadDistance:distance-el.offsetHeight*tail/(base+tail)};
  });
  assert(Math.abs((distance-leadDistance)/viewport.height-.95)<.01);
  assert(Math.abs(distance/viewport.height-3.17222)<.01);
  assert(distance>300);
  for(const fraction of [0,.2,.42,.66,.86,1.1]) {
   const y=distance*fraction;
   const split=.57*leadDistance;
   const expected=y<=split ? y/leadDistance : Math.min(1,.57+.43*(y-split)/(distance-split));
   await page.evaluate(y=>window.scrollTo({top:y,behavior:'instant'}),y);
   await page.waitForFunction(expected=>Math.abs(Number(document.querySelector('.hero').dataset.tideProgress)-expected)<.008,expected);
   const state=await page.locator('.hero').evaluate(el=>({progress:Number(el.dataset.tideProgress),lead:Number(el.dataset.leadTideProgress),top:el.getBoundingClientRect().top,centerOpacity:Number(getComputedStyle(el.querySelector('.hero-center')).opacity)}));
   assert(Math.abs(state.progress-expected)<.025,JSON.stringify(state));
   assert(Math.abs(state.lead-Math.min(y/leadDistance,1))<.025,JSON.stringify(state));
   if(fraction<1)assert(Math.abs(state.top)<2,'Hero must hold the frame');
   if(fraction===.2 && viewport.width>=700)assert(Number(await page.locator('#tide-displacement').getAttribute('scale'))>10,'Name should refract during the wave');
   if(fraction===.86)assert(await page.locator('#abstract h2').evaluate(el=>el.getBoundingClientRect().top>=innerHeight),'Keep the heading out of the third wave');
   if(fraction===1.1)assert(await page.locator('#abstract h2').evaluate(el=>el.getBoundingClientRect().top<innerHeight),'Reveal the article after the shot');
   await page.screenshot({path:`qa/tide/${viewport.width}-${fraction}.png`});
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Horizontal overflow');
  }
  await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
  await page.waitForFunction(()=>Number(document.querySelector('.hero').dataset.tideProgress)<.01);
  assert.equal(await page.locator('.hero-center').evaluate(el=>el.inert),false);
  assert(Number(await page.locator('.hero-center').evaluate(el=>getComputedStyle(el).opacity))>.99);
  assert.deepEqual(await page.evaluate(()=>window.violations),[]);
  assert.deepEqual(errors,[]);
  await page.emulateMedia({reducedMotion:'reduce'});await page.waitForTimeout(300);
  assert.equal(await page.locator('.opening-sequence').evaluate(el=>el.classList.contains('tide-enabled')),false);
  assert.equal(await page.locator('.hero').evaluate(el=>getComputedStyle(el).position),'relative');
  results.push({viewport,distance,reverse:true,reducedMotion:true,errors});
  await context.close();
 }
 console.log(JSON.stringify(results,null,2));
 await writeFile('qa/tide/results.json',JSON.stringify(results,null,2));
}finally{await browser.close();}
