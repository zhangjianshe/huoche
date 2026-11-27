const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const path=require('node:path');const {pathToFileURL}=require('node:url');const assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});try{
const page=await browser.newPage({viewport:{width:1400,height:900}}),errors=[];page.on('pageerror',e=>errors.push(String(e)));
if(process.env.GAME_URL)await page.route('**/audio/**',route=>route.abort());
await page.goto(process.env.GAME_URL||pathToFileURL(path.resolve(__dirname,'../public/index.html')).href);await page.waitForFunction(()=>typeof TRAIN!=='undefined'&&TRAIN.cars.length>0);
await page.waitForTimeout(500);
const state=await page.evaluate(()=>({gl:R.gl.getError(),vehicles:Object.keys(STATE.vehicles).length,rendered:TRAIN.cars.length}));assert.equal(state.gl,0);assert(state.vehicles>0&&state.rendered>0);
await page.evaluate(()=>{setCreative(true);STATE.fund=0;saveGame();setCreative(false);loadGame();});assert.equal(await page.evaluate(()=>STATE.creative),true);
await page.locator('#glcanvas').click();await page.waitForTimeout(500);
if(process.env.GAME_URL)assert.equal(await page.evaluate(()=>KSP_MUSIC.fallback),true);
assert.deepEqual(errors,[]);console.log('Passed: boot, WebGL, creative mode, save/load and audio startup.');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
