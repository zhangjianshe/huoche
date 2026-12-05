const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH});
  try{
    const page=await browser.newPage({viewport:{width:1100,height:800}}),errors=[];
    page.on('pageerror',e=>errors.push(String(e)));
    await page.goto(pathToFileURL(path.resolve(__dirname,'../public/index.html')).href);
    await page.waitForFunction(()=>START_MENU.baseline&&TRAIN.cars.length>0);
    await page.evaluate(()=>{leaveStartMenu();FACTORY_INTRO.active=false;DEPARTURE.active=false;STATE.mode='drive';STATE.speed=0;STATE.throttle=0;STATE.brake=1;OPER.moving=[];OPER.traffic=[];OPER.incident=null;drawWorld=()=>{};drawTrain=()=>{};window.testStream=updateStream;updateStream=()=>{};});
    const routes=await page.evaluate(async()=>{
      const all=Array.from({length:50},(_,i)=>routeStation(i)),stations=[all.find(s=>s.size===0&&!s.seaExcluded),all.find(s=>s.size===2&&!s.seaExcluded)],out=[];
      for(const s of stations){ROUTE.stations=[s];STREAM.route={...s,track:1,x:0};STREAM.request=null;STREAM.transition=null;RAIL_NETWORK.active=null;STATE.trainZ=s.z-40;CONTROL.direction=1;
        $('dispatchTrack').value='2';const before=stationPath(STATE.trainZ);requestRoute();out.push({size:s.size,accepted:!!STREAM.request&&STREAM.route.track===1,before,after:stationPath(STATE.trainZ)});
      }
      const s=stations[0];ROUTE.stations=[s];STREAM.route=null;STREAM.request=null;STATE.trainZ=s.z-2000;OPER.moving=[];$('dispatchTrack').value='1';requestRoute();const queued=!!STREAM.request;
      STATE.trainZ=s.z-300;await new Promise(r=>setTimeout(r,1050));const granted=!STREAM.request&&STREAM.route?.track===1;
      STREAM.transition=null;STATE.trainZ=s.z-500;RAIL_NETWORK.active=railJunction(s.index);const crossing=routeGeometryConflict(s,5.2,true);RAIL_NETWORK.active=null;
      return {out,queued,granted,crossing:!!crossing};
    });
    assert(routes.out.every(r=>r.accepted&&r.before===r.after));assert(routes.queued&&routes.granted&&routes.crossing);
    const equipment=await page.evaluate(()=>{
      const head=STATE.vehicles[STATE.consist[0]];STATE.speed=35;setCouplerTarget(head,false);const refused=!setCouplerTarget(head,true)&&!head.couplerDeployed,requestRefused=!requestCoupling();STATE.speed=0;
      const ai=makeTrafficTrain('CRH380A',3),finite=ai.finiteGeometry,closed=ai.stock.every(c=>!c.vehicle.couplerDeployed&&!c.vehicle.coupledFront),unique=ai.stock.every(c=>!STATE.vehicles[c.vehicle.id]);R.freeMesh(ai);
      const seals=[];for(const style of ['CRH380A','CR400AF','CR400BF','CR400BF-Z']){head.noseStyle=style;const m=buildVehicle(head),part=m.movingParts.find(p=>p.kind==='housing'),seal=part.bulkhead,v=part.buf.v,indices=part.buf.i;
        const triangles=[];for(let i=0;i<indices.length;i+=3){const q=indices.slice(i,i+3).map(k=>v.slice(k*13,k*13+3));if(q.every(p=>Math.abs(p[2]-seal.z)<1e-6))triangles.push(q);}
        const inside=(p,t)=>{const area=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]),a=area(t[0],t[1],p),b=area(t[1],t[2],p),c=area(t[2],t[0],p);return (a>=-1e-8&&b>=-1e-8&&c>=-1e-8)||(a<=1e-8&&b<=1e-8&&c<=1e-8);};
        const blocked=Array.from({length:16},(_,i)=>{const a=i*Math.PI/8,p=[Math.cos(a)*seal.width*.30,seal.y+Math.sin(a)*seal.height*.30];return triangles.some(t=>inside(p,t));}).every(Boolean);
        seals.push({style,blocked,finite:v.every(Number.isFinite),triangles:triangles.length});
      }return {refused,requestRefused,finite,closed,unique,seals};
    });
    assert(equipment.refused&&equipment.requestRefused&&equipment.finite&&equipment.closed&&equipment.unique);assert(equipment.seals.every(s=>s.blocked&&s.finite&&s.triangles>=192));
    await page.evaluate(()=>{STATE.trainZ=12500;STATE.speed=0;OPER.traffic=[{id:'map-near',x:-5.2,z:13000,dir:-1,speed:30,name:'对向列车'},{id:'map-far',x:0,z:24000,dir:1,speed:10,name:'前行 AA 次'}];});
    await page.keyboard.press('m');await page.waitForFunction(()=>ROUTE_MAP.open);
    const map=await page.evaluate(()=>{STATE.trainZ=12500;OPER.traffic=[{id:'map-near',x:-5.2,z:13000,dir:-1,speed:30,name:'对向列车'},{id:'map-far',x:0,z:24000,dir:1,speed:10,name:'前行 AA 次'}];paintRouteMap();const a=ROUTE_MAP.last;STATE.trainZ+=1000;OPER.traffic[0].z+=100;paintRouteMap();const b=ROUTE_MAP.last;ROUTE_MAP.nextPaint=Infinity;return {a,b};});
    assert.equal(map.a.min,2500);assert.equal(map.a.max,22500);assert.equal(map.b.min,map.a.min+1000);assert.equal(map.b.max,map.a.max+1000);assert.equal(map.a.actors.length,1);assert.equal(map.b.actors[0].z,13100);assert(map.a.stations.every(s=>s.z>=map.a.min&&s.z<=map.a.max));
    await page.screenshot({path:path.resolve(__dirname,'../archive/verification/live-route-map.png')});
    await page.keyboard.press('Escape');await page.waitForFunction(()=>!ROUTE_MAP.open);assert(!await page.locator('#routeMapDialog').evaluate(e=>e.open));assert(!await page.evaluate(()=>START_MENU.visible));
    // Audio timing is independent of CPU-only scene rendering in CI.
    await page.evaluate(()=>{requestAnimationFrame=()=>0;});await page.waitForTimeout(100);
    const fade=await page.evaluate(async()=>{const audio={volume:1},p=fadeTrack(audio,0,800);await new Promise(r=>setTimeout(r,150));const middle=audio.volume;await p;return {middle,end:audio.volume};});assert(fade.middle>0&&fade.middle<1);assert.equal(fade.end,0);
    assert.deepEqual(errors,[]);console.log('Passed occupied small/large station route guards, delayed authorization, moving coupler refusal, opaque chambers, AI stock isolation, sliding live map and smooth audio fade.',{routes,equipment,map:{min:map.b.min,max:map.b.max},fade});
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
