const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH});
  try{
    const page=await browser.newPage();
    await page.goto(pathToFileURL(path.resolve(__dirname,'../public/index.html')).href);
    await page.waitForFunction(()=>START_MENU.baseline&&TRAIN.cars.length>0);
    const result=await page.evaluate(()=>{
      leaveStartMenu();FACTORY_INTRO.active=false;STATE.mode='drive';
      const s=routeStation(0),station=makeStreamingStation(s);STATE.trainZ=s.z;
      CAM.mode='follow';R.state.target=[0,2.4,s.z];
      R.state.cam=[-s.side*22+railwayCurve(s.z+45),9,s.z+45-(R.originZ||0)];
      const outside={building:stationBuildingOpacity(station),canopy:stationCanopyOpacity(station)};
      CAM.mode='front';const cab={building:stationBuildingOpacity(station),canopy:stationCanopyOpacity(station)};
      CAM.mode='follow';STATE.trainZ=s.z+2000;const distant=stationCanopyOpacity(station);
      const split=!!station.canopy&&!!station.stationBuilding&&station.canopy.railGrade&&station.stationBuilding.railGrade&&!station.canopy.keepTerrain&&!station.stationBuilding.keepTerrain&&station.foundationY===0;
      CAM.mode='orbit';const bx=-17*s.side+stationPath(s.z);R.state.target=[0,3,s.z];R.begin([bx,4,s.z],M4.persp(48,R.cv.clientWidth/R.cv.clientHeight,.2,8000));
      const moved=Math.abs(R.state.cam[0]-railwayCurve(s.z)-bx)>=station.stationBuildingWidth/2+1.9;
      const ratio=R.state.proj[5]/R.state.proj[0],aspect=R.cv.clientWidth/R.cv.clientHeight;
      R.freeMesh(station);
      return {outside,cab,distant,split,moved,correctAspect:Math.abs(ratio-aspect)<.0001,gl:R.gl.getError()};
    });
    assert(result.split&&result.outside.building===1&&result.outside.canopy===1&&result.moved&&result.correctAspect);
    assert.deepEqual(result.cab,{building:1,canopy:1});assert.equal(result.distant,1);assert.equal(result.gl,0);
    console.log('Passed opaque station buildings, exterior camera boundary, correct projection aspect and separate roof/building lifetime:',result);
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
