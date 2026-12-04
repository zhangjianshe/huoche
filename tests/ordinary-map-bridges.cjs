const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH});try{
 const p=await browser.newPage({viewport:{width:1280,height:850}}),errors=[];p.on('pageerror',e=>errors.push(String(e)));
 await p.goto(pathToFileURL(path.resolve(__dirname,'../public/index.html')).href);await p.waitForFunction(()=>START_MENU.baseline&&TRAIN.cars.length>0);
 const result=await p.evaluate(()=>{
  leaveStartMenu();FACTORY_INTRO.active=false;DEPARTURE.active=false;STATE.mode='drive';STATE.lineKind='conventional';STATE.speed=0;STATE.throttle=0;STATE.brake=1;
  const saved=JSON.stringify(STATE.vehicles),models=['CR400AF','CR400BF','CRH380A'].map(s=>makeTrafficTrain(s,4));
  const ordinary=models.every(m=>m.finiteGeometry&&m.stock.length===5&&m.stock[0].role==='locomotive'&&m.stock.slice(1).every(c=>!c.vehicle.noseStyle&&!c.vehicle.cab&&!c.vehicle.emuCoach&&cabType(c.vehicle)!=='highspeed'&&['coach','freight'].includes(c.role))),untouched=saved===JSON.stringify(STATE.vehicles);models.forEach(m=>R.freeMesh(m));
  STATE.lineKind='highspeed';ensureServiceAssets();const high=makeStreamingStation(routeStation(0));STREAM.stations.set(0,high);const highZ=high.stationZ;
  STATE.lineKind='conventional';const active={sentinel:true};STREAM.route=active;ensureServiceAssets();const evicted=!STREAM.stations.has(0),routePreserved=STREAM.route===active;STREAM.route=null;
  const low=makeStreamingStation(routeStation(0)),grounded=low.foundationY===0&&!low.stationBuilding.keepTerrain&&low.stationBuilding.railGrade&&Math.abs(routeElevation(low.stationZ)-terrainGroundElevation(low.stationZ))<.05&&low.platformHeight<1&&low.stationStyle==='traditional-low-platform',lowZ=low.stationZ;R.freeMesh(low);
  STATE.lineKind='highspeed';const sections=bridgeDeckSections(18000),gap=sections.length===2?sections[1].lo-sections[0].hi:0;STATE.lineKind='conventional';ensureServiceAssets();paintMiniRouteMap();
  const miniVisible=!$('miniRoutePanel').hidden,miniKind=$('miniRoutePanel').dataset.lineKind,label=$('miniRouteLabel').textContent;STATE.trainZ+=1000;paintMiniRouteMap();const miniFollows=MINI_ROUTE_MAP.last.center===STATE.trainZ;
  drawWorld=()=>{};drawTrain=()=>{};updateStream=()=>{};return {ordinary,untouched,evicted,routePreserved,grounded,highZ,lowZ,sections,gap,miniVisible,miniKind,label,miniFollows};
 });
 assert(result.ordinary&&result.untouched&&result.evicted&&result.routePreserved&&result.grounded);assert(result.gap>1);assert(result.miniVisible&&result.miniKind==='conventional'&&result.label.includes('普速')&&result.miniFollows);
 await p.keyboard.press('m');await p.waitForFunction(()=>ROUTE_MAP.open);await p.waitForTimeout(300);
 const canvas=p.locator('#routeMapCanvas'),box=await canvas.boundingBox(),x=box.x+box.width*.65,y=box.y+box.height*.4;
 const before=await p.evaluate(()=>({zoom:ROUTE_MAP_VIEW.zoom,radius:ROUTE_MAP.last.radius,z:STATE.trainZ}));await p.mouse.move(x,y);await p.mouse.wheel(0,-450);await p.waitForTimeout(150);
 const zoom=await p.evaluate(()=>({zoom:ROUTE_MAP_VIEW.zoom,radius:ROUTE_MAP.last.radius,center:ROUTE_MAP_VIEW.centerZ}));assert(zoom.zoom>before.zoom&&zoom.radius<before.radius);
 await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+90,y+110,{steps:5});await p.mouse.up();
 const drag=await p.evaluate(()=>({center:ROUTE_MAP_VIEW.centerZ,z:STATE.trainZ,follow:ROUTE_MAP_VIEW.follow}));assert(Math.abs(drag.center-zoom.center)>100&&!drag.follow&&drag.z===before.z);
 await p.locator('#mapFollowTrain').click();assert(await p.evaluate(()=>ROUTE_MAP_VIEW.follow&&ROUTE_MAP.last.center===STATE.trainZ));
 await p.keyboard.press('Escape');await p.waitForTimeout(300);assert(await p.evaluate(()=>!ROUTE_MAP.open&&!START_MENU.visible));
 assert.deepEqual(errors,[]);console.log('Passed conventional AI trailers, grounded service-specific stations, split bridges, realtime minimap, M-map wheel zoom and left drag.',result,{before,zoom,drag});
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
