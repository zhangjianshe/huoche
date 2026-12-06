const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const fs=require('node:fs');

(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH});
  try{
    const page=await browser.newPage({viewport:{width:1200,height:800}}),errors=[];
    page.on('pageerror',error=>errors.push(String(error)));
    await page.addInitScript(()=>{
      // Keep the normal vehicle mesh detail while bounding background, pixel
      // and shadow work for the software renderer used by GitHub runners.
      localStorage.setItem('railwaySettingsV1',JSON.stringify({language:'zh',resolution:0,model:1,
        trees:0,sky:0,brightness:1,volume:.75,shadows:0,distance:0,adaptive:false}));
    });
    await page.goto(pathToFileURL(path.resolve(__dirname,'../public/index.html')).href);
    await page.waitForFunction(()=>START_MENU.baseline&&TRAIN.cars.length>=5);
    await page.evaluate(()=>{
      leaveStartMenu();document.querySelector('#factoryIntro')?.remove();FACTORY_INTRO.active=false;
      setCreative(true);depotGo();STATE.speed=0;STATE.throttle=0;
      DEPARTURE.active=true;DEPARTURE.phase='tow';DEPARTURE.start=performance.now();
      document.body.classList.add('departing');$('departureScreen').hidden=true;
      window.noseView='threequarter';
      updateCamera=function(){
        const car=TRAIN.cars[0],z=STATE.trainZ-TRAIN.totalLen/2+car.z,target=[0,2.5,z+6],view=window.noseView;
        const camera=view==='side'?[25,3.4,z+5]:view==='front'?[0,2.8,z+30]:[12,3.4,z+23];
        R.state.target=target;R.begin(camera,M4.persp(43,R.cv.width/R.cv.height,.7,8000));R.frame(target,60);
      };
    });
    const styles=process.env.NOSE_STYLES?process.env.NOSE_STYLES.split(','):['CR400AF','CR400BF','CRH380A','CRH2A','CR400BF-Z','CR400AF-Z'];
    const profiles=[],results=[];
    const output=path.resolve(__dirname,'../archive/verification');fs.mkdirSync(output,{recursive:true});
    for(const style of styles){
      console.log('Checking nose geometry: '+style);
      await page.evaluate(style=>{DEPARTURE.start=performance.now();setNoseStyle(style);},style);
      const result=await page.evaluate(style=>{
        const vehicle=curVeh(),built=buildVehicle(vehicle),model=CLOSED_NOSE[style],front=built.len/2,join=front-Math.min(model.length,built.len*.45);
        const profile=Array.from({length:201},(_,i)=>aeroProfile(i/200,style));
        const parts=built.movingParts.filter(part=>part.kind==='door'),vertices=[];
        for(const part of parts)for(let n=0;n<part.buf.v.length;n+=13)vertices.push(part.buf.v.slice(n,n+6));
        const pole=vertices.filter(vertex=>Math.abs(vertex[2]-front)<1e-7),tipY=model.tip+.065;
        const roofY=aeroProfile(0,style)[1]+.065,roof=[];
        for(let n=0;n<built.buf.v.length;n+=13){
          const v=built.buf.v.slice(n,n+6);
          if(Math.abs(v[0])<.02&&Math.abs(v[1]-roofY)<.005&&v[2]>-front+.5&&v[2]<join-.25)roof.push(v);
        }
        const from=model.roundFrom??.82,outline=Array.from({length:100},(_,i)=>aeroProfile(from+(1-from)*i/100,style));
        const nearWidth=metres=>aeroProfile(1-metres/Math.min(model.length,built.len*.45),style)[0];
        return {
          style,profile,outline,front,
          finite:built.buf.v.every(Number.isFinite)&&parts.every(part=>part.buf.v.every(Number.isFinite)),
          doorCount:parts.length,maxFront:Math.max(...vertices.map(v=>v[2])),
          poleCount:pole.length,poleSpread:Math.max(...pole.map(v=>Math.hypot(v[0],v[1]-tipY))),
          poleNormalZ:Math.min(...pole.map(v=>v[5])),
          roofCount:roof.length,roofNormalY:Math.min(...roof.map(v=>v[4])),
          roundWidthRatio:nearWidth(.01)/nearWidth(.04),gl:R.gl.getError()
        };
      },style);
      const label=style+': ';
      assert(result.finite&&result.gl===0,label+'the whole shell and moving doors must have finite geometry and render without WebGL errors');
      assert(result.profile.slice(0,-1).every(p=>p[0]>0&&p[1]>p[2]),label+'every section before the tip must have a positive width and height');
      const end=result.profile.at(-1);
      assert(Math.abs(end[0])<1e-8&&Math.abs(end[1]-end[2])<1e-8,label+'the continuous round shell must close, without a separate flat face');
      assert(result.doorCount===2&&result.poleCount>2&&result.poleSpread<1e-5,label+'both real door meshes must meet at one closed nose extremity');
      assert(Math.abs(result.maxFront-result.front)<1e-6,label+'a cap must not protrude beyond the authored vehicle envelope');
      assert(result.poleNormalZ>.98,label+'the closed round tip must face forward rather than form a conical cusp');
      assert(result.roofCount>0&&result.roofNormalY>.8,label+'actual outer roof vertices must have outward normals');
      assert(result.roundWidthRatio>.35&&result.roundWidthRatio<.65,label+'the forward outline must round into the tip, without a flat disc or sharp cone');
      assert(result.outline.every((p,i,list)=>i===0||p[0]<list[i-1][0]),label+'the round nose must narrow continuously without a second bulge');
      profiles.push(result.profile[100]);
      results.push({style,roundWidthRatio:result.roundWidthRatio,poleNormalZ:result.poleNormalZ,roofNormalY:result.roofNormalY});
      for(const view of ['side','threequarter','front']){
        console.log('Rendering nose view: '+style+' / '+view);
        await page.evaluate(view=>{DEPARTURE.start=performance.now();window.noseView=view;},view);
        await page.waitForTimeout(140);
        await page.screenshot({timeout:120000,path:path.join(output,style+'-closed-'+view+'.png')});
        console.log('Rendered nose view: '+style+' / '+view);
      }
    }
    assert.equal(new Set(profiles.map(JSON.stringify)).size,styles.length,'the six head families must retain distinct profiles');
    assert.deepEqual(errors,[]);
    console.log('Passed continuous rounded noses, no extra cap or flat terminal face, distinct profiles, outward shell normals and real side/front/three-quarter renders.');
    console.table(results);
  }finally{
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
