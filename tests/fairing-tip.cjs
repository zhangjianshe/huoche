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
      const records=buf=>Array.from({length:buf.v.length/13},(_,i)=>({point:buf.v.slice(i*13,i*13+3),normal:buf.v.slice(i*13+3,i*13+6)}));
      const bounds=points=>({
        min:points.reduce((a,p)=>a.map((v,i)=>Math.min(v,p[i])),[Infinity,Infinity,Infinity]),
        max:points.reduce((a,p)=>a.map((v,i)=>Math.max(v,p[i])),[-Infinity,-Infinity,-Infinity])
      });
      const transform=(matrix,point)=>[0,1,2].map(i=>matrix[i]*point[0]+matrix[i+4]*point[1]+matrix[i+8]*point[2]+matrix[i+12]);
      const key=point=>point.map(value=>Math.round(value/epsilon)).join(',');
      const normalDot=(a,b)=>a.reduce((sum,value,i)=>sum+value*b[i],0)/(Math.hypot(...a)*Math.hypot(...b));
      // Intersect the actual door triangles with a plane, independent of the
      // longitudinal sampling density or the profile's particular coefficients.
      const meshHalfWidth=(doors,z)=>{
        let half=0,crossings=0;
        for(const door of doors){
          const points=vertices(door),indices=door.buf.i;
          for(let i=0;i<indices.length;i+=3)for(const [a,b]of [[0,1],[1,2],[2,0]]){
            const p=points[indices[i+a]],q=points[indices[i+b]],da=p[2]-z,db=q[2]-z;
            if(Math.abs(da)<epsilon){half=Math.max(half,Math.abs(p[0]));crossings++;}
            if(da*db<0){const t=da/(da-db);half=Math.max(half,Math.abs(p[0]+(q[0]-p[0])*t));crossings++;}
          }
        }
        if(!crossings)throw Error('Door mesh does not cross the nose section '+z);
        return half;
      };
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
        const doorVertices=doors.map(vertices),allDoorPoints=doorVertices.flat();
        const tip=allDoorPoints.filter(point=>Math.abs(point[2]-front)<epsilon),tipBounds=bounds(tip);
        const frontOvershoot=Math.max(...allDoorPoints.map(point=>point[2]))-front;
        const tipSpan=Math.hypot(tipBounds.max[0]-tipBounds.min[0],tipBounds.max[1]-tipBounds.min[1]);
        const lastCentimetre=meshHalfWidth(doors,front-.01),lastFourCentimetres=meshHalfWidth(doors,front-.04);
        const widthRatio=lastCentimetre/lastFourCentimetres;
        const nose=Math.min(CLOSED_NOSE[style].length,built.len*.45);
        const expectedHingeZ=front-nose*(style==='CR400AF-Z'?.10:.13);
        const bodyRing=records(built.buf).filter(record=>Math.abs(record.point[2]-expectedHingeZ)<epsilon);
        let hingeError=0,seamMatches=0,minSeamNormalDot=1;
        const seams=[];
        doors.forEach((door,i)=>{
          const points=doorVertices[i],hingeRing=points.filter(point=>Math.abs(point[2]-expectedHingeZ)<epsilon);
          const half=Math.max(...hingeRing.map(point=>Math.abs(point[0])));
          const expected=[door.side*half*.9,RAIL_TOP+.92,expectedHingeZ];
          hingeError=Math.max(hingeError,...door.hinge.map((value,k)=>Math.abs(value-expected[k])));
          // Compare matching real vertices on the fixed shell and moving door.
          // Their angular grids differ, so use their shared sample positions.
          for(const record of records(door.buf).filter(record=>Math.abs(record.point[2]-expectedHingeZ)<epsilon)){
            const matches=bodyRing.filter(body=>Math.hypot(...body.point.map((value,k)=>value-record.point[k]))<epsilon);
            if(matches.length){
              seamMatches++;
              minSeamNormalDot=Math.min(minSeamNormalDot,Math.max(...matches.map(body=>normalDot(body.normal,record.normal))));
            }
          }
          seams.push([...new Set(points.filter(point=>Math.abs(point[0])<epsilon).map(key))].sort());
        });
        const model=CLOSED_NOSE[style],from=model.roundFrom??.82,step=1e-5;
        let maxEntrySlopeGap=0;
        // The underside has a separate handoff to preserve equipment clearance.
        for(const [at,fields]of [[from,[0,1]],[model.cap,[2]]]){
          const a=closedNoseProfile(style,at-step),p=closedNoseProfile(style,at),b=closedNoseProfile(style,at+step);
          for(const field of fields){
            const left=(p[field]-a[field])/(step*nose),right=(b[field]-p[field])/(step*nose);
            maxEntrySlopeGap=Math.max(maxEntrySlopeGap,Math.abs(right-left));
          }
        }
        const topByZ=new Map();
        for(const point of allDoorPoints){const k=Math.round(point[2]/epsilon),old=topByZ.get(k);if(!old||point[1]>old[1])topByZ.set(k,point);}
        const outline=[...topByZ.values()].sort((a,b)=>a[2]-b[2]),meshSlopes=[];
        for(let i=1;i<outline.length;i++)meshSlopes.push((outline[i][1]-outline[i-1][1])/(outline[i][2]-outline[i-1][2]));
        const maxMeshSlopeIncrease=Math.max(...meshSlopes.slice(1).map((slope,i)=>slope-meshSlopes[i]));
        let afzOutline=null;
        if(style==='CR400AF-Z'){
          const slopes=Array.from({length:513},(_,i)=>{
            const t=.30+(.995-.30)*i/512;
            return (closedNoseProfile(style,t+step)[1]-closedNoseProfile(style,t-step)[1])/(2*step*nose);
          });
          afzOutline={maxSlope:Math.max(...slopes),maxIncrease:Math.max(...slopes.slice(1).map((slope,i)=>slope-slopes[i])),
            maxAngleStep:Math.max(...slopes.slice(1).map((slope,i)=>Math.abs(Math.atan(slope)-Math.atan(slopes[i]))))};
        }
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
          style,frontOvershoot,tipSpan,tipVertices:tip.length,widthRatio,lastCentimetre,lastFourCentimetres,
          hingeError,seamMatches,minSeamNormalDot,maxEntrySlopeGap,maxMeshSlopeIncrease,afzOutline,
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
      assert(Math.abs(result.frontOvershoot)<1e-6&&result.tipVertices>2&&result.tipSpan<1e-6,label+'the shared shell must close at the original front without an extra cap or disc');
      assert(result.lastCentimetre>0&&result.lastFourCentimetres>result.lastCentimetre&&result.widthRatio>=.35&&result.widthRatio<=.65,
        label+'actual final mesh sections must form a round tip, without a broad disc or linear cone');
      assert(result.maxEntrySlopeGap<.003,label+'upper, width and underside handoffs must preserve their incoming tangents');
      assert(result.maxMeshSlopeIncrease<.01,label+'the real door top outline must turn progressively down into the tip');
      if(result.afzOutline){
        assert(result.afzOutline.maxSlope<0&&result.afzOutline.maxIncrease<.001,label+'the AF-Z upper outline from .30 to .995 must descend and turn progressively steeper');
        assert(result.afzOutline.maxAngleStep<.06,label+'the AF-Z upper tangent must change continuously without a shelf or sudden drop');
      }
      assert(result.hingeError<1e-6&&result.maxHingeMotion<1e-6,label+'original hinges must stay fixed throughout opening');
      assert(result.seamClosed,label+'the two closed door halves must share their entire centre seam');
      assert(result.seamMatches>=16&&result.minSeamNormalDot>.995,label+'fixed shell and door mesh must share positions and smooth seam normals');
      assert(result.finite,label+'door, chamber and coupler geometry must stay finite at every sampled opening progress');
      assert(result.maxHousingMotion<1e-6&&result.chamberClosed,label+'opaque chamber and bulkhead must remain fixed behind the doors');
      assert(result.housingVertices>1000&&result.couplerVertices>100&&result.minRodOverlap>.2,label+'telescoping shank must remain connected to its chamber');
    }
    assert.deepEqual(errors,[]);
    console.log('Passed continuous rounded nose meshes, AF-Z upper tangent progression, shell/door seam normals, fixed hinges and connected coupler chambers for all six head families.');
    console.table(results.map(({style,widthRatio,minSeamNormalDot,maxEntrySlopeGap,maxMeshSlopeIncrease,minRodOverlap})=>({style,widthRatio,minSeamNormalDot,maxEntrySlopeGap,maxMeshSlopeIncrease,minRodOverlap})));
  }finally{
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
