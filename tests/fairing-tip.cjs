const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');

(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH});
  try{
    const page=await browser.newPage({viewport:{width:1200,height:800}}),errors=[];
    page.on('pageerror',error=>errors.push(String(error)));
    await page.goto(pathToFileURL(path.resolve(__dirname,'../public/index.html')).href);
    await page.waitForFunction(()=>START_MENU.baseline&&TRAIN.cars.length>0);
    const results=await page.evaluate(()=>{
      const source=STATE.vehicles[STATE.consist[0]],epsilon=1e-6;
      const vertices=part=>Array.from({length:part.buf.v.length/13},(_,i)=>part.buf.v.slice(i*13,i*13+3));
      const bounds=points=>({
        min:points.reduce((a,p)=>a.map((v,i)=>Math.min(v,p[i])),[Infinity,Infinity,Infinity]),
        max:points.reduce((a,p)=>a.map((v,i)=>Math.max(v,p[i])),[-Infinity,-Infinity,-Infinity])
      });
      const transform=(matrix,point)=>[0,1,2].map(i=>matrix[i]*point[0]+matrix[i+4]*point[1]+matrix[i+8]*point[2]+matrix[i+12]);
      const key=point=>point.map(value=>Math.round(value/epsilon)).join(',');
      return ['CRH380A','CRH2A','CR400AF','CR400BF','CR400BF-Z','CR400AF-Z'].map((style,index)=>{
        const vehicle=JSON.parse(JSON.stringify(source));
        vehicle.id='fairing-tip-check-'+index;
        vehicle.noseStyle=style;
        vehicle.couplerDeployed=false;
        COUPLER_ANIM.set(vehicle.id,{progress:0});
        const built=buildVehicle(vehicle),front=built.len/2;
        const doors=built.movingParts.filter(part=>part.kind==='door');
        const housing=built.movingParts.find(part=>part.kind==='housing');
        const coupler=built.movingParts.find(part=>part.kind==='coupler');
        if(doors.length!==2||!housing||!coupler)throw Error(style+': incomplete fairing mechanism');
        const doorVertices=doors.map(vertices),cap=doorVertices.flat().filter(point=>point[2]>=front-epsilon);
        const capBounds=bounds(cap),depth=capBounds.max[2]-front;
        const forwardBand=bounds(cap.filter(point=>point[2]>=capBounds.max[2]-.01-epsilon));
        const widthRatio=(forwardBand.max[0]-forwardBand.min[0])/(capBounds.max[0]-capBounds.min[0]);
        const heightRatio=(forwardBand.max[1]-forwardBand.min[1])/(capBounds.max[1]-capBounds.min[1]);
        const nose=Math.min(CLOSED_NOSE[style].length,built.len*.45);
        const expectedHingeZ=front-nose*(style==='CR400AF-Z'?.10:.13);
        let hingeError=0,rimPaired=true;
        const seams=[];
        doors.forEach((door,i)=>{
          const points=doorVertices[i],hingeRing=points.filter(point=>Math.abs(point[2]-expectedHingeZ)<epsilon);
          const half=Math.max(...hingeRing.map(point=>Math.abs(point[0])));
          const expected=[door.side*half*.9,RAIL_TOP+.92,expectedHingeZ];
          hingeError=Math.max(hingeError,...door.hinge.map((value,k)=>Math.abs(value-expected[k])));
          // Each terminal-rim point must occur on both the side shell and its cap.
          const counts=new Map();
          for(const point of points.filter(point=>Math.abs(point[2]-front)<epsilon)){
            const pointKey=key(point);
            counts.set(pointKey,(counts.get(pointKey)||0)+1);
          }
          rimPaired=rimPaired&&counts.size>20&&[...counts.values()].every(count=>count===2);
          seams.push([...new Set(points.filter(point=>Math.abs(point[0])<epsilon).map(key))].sort());
        });
        const housingPoints=vertices(housing),couplerPoints=vertices(coupler);
        let finite=true,maxHingeMotion=0,maxHousingMotion=0,minRodOverlap=Infinity;
        for(const progress of [0,.2,.43,.7,1]){
          couplerAnimation(vehicle).progress=progress;
          for(const [i,door] of doors.entries()){
            const matrix=couplerPartMatrix(door,vehicle);
            finite=finite&&matrix.every(Number.isFinite)&&doorVertices[i].every(point=>transform(matrix,point).every(Number.isFinite));
            maxHingeMotion=Math.max(maxHingeMotion,Math.hypot(...transform(matrix,door.hinge).map((value,k)=>value-door.hinge[k])));
          }
          const chamberMatrix=couplerPartMatrix(housing,vehicle),rodMatrix=couplerPartMatrix(coupler,vehicle);
          finite=finite&&housingPoints.every(point=>transform(chamberMatrix,point).every(Number.isFinite));
          finite=finite&&couplerPoints.every(point=>transform(rodMatrix,point).every(Number.isFinite));
          for(const point of housingPoints){
            maxHousingMotion=Math.max(maxHousingMotion,Math.hypot(...transform(chamberMatrix,point).map((value,k)=>value-point[k])));
          }
          const barrel=[housing.barrel.start,housing.barrel.end].map(z=>transform(chamberMatrix,[0,RAIL_TOP+.92,z])[2]);
          const rod=[coupler.rod.start,coupler.rod.end].map(z=>transform(rodMatrix,[0,RAIL_TOP+.92,z])[2]);
          minRodOverlap=Math.min(minRodOverlap,Math.min(barrel[1],rod[1])-Math.max(barrel[0],rod[0]));
        }
        COUPLER_ANIM.delete(vehicle.id);
        return {
          style,depth,widthRatio,heightRatio,hingeError,rimPaired,
          seamClosed:JSON.stringify(seams[0])===JSON.stringify(seams[1]),
          finite:finite&&[...doors,housing,coupler].every(part=>part.buf.v.every(Number.isFinite)),
          maxHingeMotion,maxHousingMotion,minRodOverlap,
          chamberClosed:housing.bulkhead.z<housing.barrel.end&&housing.barrel.end<expectedHingeZ&&housing.bulkhead.width>.5&&housing.bulkhead.height>.5,
          housingVertices:housing.buf.v.length/13,couplerVertices:coupler.buf.v.length/13
        };
      });
    });
    for(const result of results){
      const label=result.style+': ';
      assert(result.depth>.025&&result.depth<=.045,label+'fairing must end in a shallow rounded cap within 4.5 cm');
      assert(result.widthRatio>=.45&&result.heightRatio>=.45,label+'frontmost centimetre must remain broad without a central pointed bump');
      assert(result.hingeError<1e-6&&result.maxHingeMotion<1e-6,label+'original hinges must stay fixed throughout opening');
      assert(result.rimPaired&&result.seamClosed,label+'cap rims and the two closed door halves must meet');
      assert(result.finite,label+'door, chamber and coupler geometry must stay finite at every sampled opening progress');
      assert(result.maxHousingMotion<1e-6&&result.chamberClosed,label+'opaque chamber and bulkhead must remain fixed behind the doors');
      assert(result.housingVertices>1000&&result.couplerVertices>100&&result.minRodOverlap>.2,label+'telescoping shank must remain connected to its chamber');
    }
    assert.deepEqual(errors,[]);
    console.log('Passed shallow rounded fairing tips, complete cap seams, fixed hinges and connected coupler chambers for all six head families.');
    console.table(results.map(({style,depth,widthRatio,heightRatio,minRodOverlap})=>({style,depth,widthRatio,heightRatio,minRodOverlap})));
  }finally{
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
