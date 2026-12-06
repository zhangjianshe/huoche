const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const AUDIO_OBSERVATION_TIMEOUT_MS=20000;

(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:800}}),errors=[],results=[],audio={};
    page.on('pageerror',error=>errors.push(String(error.stack||error)));
    await page.addInitScript(()=>{
      // Use the game's saved low-quality settings so software-rendered CI frames
      // keep all scene geometry and weather effects without expensive shadows.
      localStorage.setItem('railwaySettingsV1',JSON.stringify({language:'zh',resolution:0,model:0,
        trees:0,sky:0,brightness:1,volume:.75,shadows:0,distance:0,adaptive:true}));
      // Observe native automation scheduling; preserve every argument and result.
      const audioTargets=new WeakMap(),setTarget=AudioParam.prototype.setTargetAtTime;
      window.__audioTargetCalls=param=>audioTargets.get(param)||[];
      AudioParam.prototype.setTargetAtTime=function(target,startTime,timeConstant){
        const result=setTarget.call(this,target,startTime,timeConstant);
        if(!audioTargets.has(this))audioTargets.set(this,[]);
        audioTargets.get(this).push({target,startTime,timeConstant});
        return result;
      };
      // Observe actual GPU uploads without replacing the game's rendering functions.
      const names=new WeakMap();
      window.__weatherUniforms={wet:null,snow:null,season:null,frames:0};
      for(const Type of [window.WebGLRenderingContext,window.WebGL2RenderingContext]){
        if(!Type)continue;
        const proto=Type.prototype,get=proto.getUniformLocation,scalar=proto.uniform1f,vector=proto.uniform3fv;
        proto.getUniformLocation=function(program,name){
          const location=get.call(this,program,name);
          if(location)names.set(location,name);
          return location;
        };
        proto.uniform1f=function(location,value){
          const result=scalar.call(this,location,value),name=location&&names.get(location);
          if(name==='uWet'){window.__weatherUniforms.wet=value;window.__weatherUniforms.frames++;}
          if(name==='uSnow')window.__weatherUniforms.snow=value;
          return result;
        };
        proto.uniform3fv=function(location,values,...rest){
          const result=vector.call(this,location,values,...rest);
          if(location&&names.get(location)==='uSeason')window.__weatherUniforms.season=Array.from(values).slice(rest[0]||0,(rest[0]||0)+3);
          return result;
        };
      }
    });
    await page.goto(pathToFileURL(path.resolve(__dirname,'../public/index.html')).href);
    await page.waitForFunction(()=>typeof START_MENU!=='undefined'&&START_MENU.baseline&&TRAIN.cars.length&&ENV.ctx&&$('loading').style.display==='none');
    // A real user gesture exercises the game's existing AudioContext unlock path.
    const title=page.locator('#railwayMenuPanel h1');
    await title.waitFor({state:'visible'});
    const titleBox=await title.boundingBox();
    assert(titleBox&&titleBox.width>0&&titleBox.height>0,'The menu title is visible for the audio-unlock click');
    await page.mouse.click(titleBox.x+titleBox.width/2,titleBox.y+titleBox.height/2);
    async function waitForAudio(label,predicate){
      try{
        await page.waitForFunction(predicate,null,{timeout:AUDIO_OBSERVATION_TIMEOUT_MS});
      }catch(error){
        if(error.name==='TimeoutError'){
          const observed=await page.evaluate(()=>({
            state:SND.ctx?.state??null,currentTime:SND.ctx?.currentTime??null,gain:ENV.rainGain?.gain.value??null,
            ready:SND.ready,weather:STATE.weather,mode:STATE.mode,
            START_MENU:{visible:START_MENU.visible,rate:START_MENU.rate},
            DEPARTURE:{active:DEPARTURE.active,phase:DEPARTURE.phase},tunnel:ENV.tunnel,muted:SND.muted,
            recentNativeRainTargets:ENV.rainGain?window.__audioTargetCalls(ENV.rainGain.gain).slice(-8):null,
            graphicsFrames:window.__weatherUniforms.frames
          }));
          console.error('Audio observation timed out: '+label,JSON.stringify(observed));
        }
        throw error;
      }
    }
    await waitForAudio('real user unlock',()=>SND.ready&&SND.ctx.state==='running'&&ENV.rainGain);
    audio.unlocked=await page.evaluate(()=>({state:SND.ctx.state,muted:SND.muted,
      realContext:SND.ctx instanceof AudioContext,realGain:ENV.rainGain instanceof GainNode,
      realNoise:ENV.rainNoise instanceof AudioBufferSourceNode,clock:SND.ctx.currentTime}));
    assert(audio.unlocked.realContext&&audio.unlocked.realGain&&audio.unlocked.realNoise&&!audio.unlocked.muted,
      'A real click unlocks the existing audio context and precipitation graph');

    async function snapshot(label){
      const before=await page.evaluate(()=>window.__weatherUniforms.frames);
      await page.waitForFunction(before=>window.__weatherUniforms.frames>=before+2,before);
      const value=await page.evaluate(()=>{
        const pixels=ENV.ctx.getImageData(0,0,ENV.canvas.width,ENV.canvas.height).data;
        let alphaPixels=0;
        for(let i=3;i<pixels.length;i+=4)if(pixels[i])alphaPixels++;
        return {mode:STATE.mode,tab:STATE.tab,scene:WORKSHOP.mode,menu:START_MENU.visible,departure:DEPARTURE.active,
          weather:STATE.weather,tunnel:ENV.tunnel,wet:CLIMATE.wet,snow:CLIMATE.snow,cover:CLIMATE.cover,
          alphaPixels,uniforms:{...window.__weatherUniforms},gl:R.gl.getError(),hall:!!WORKSHOP.mesh};
      });
      assert.equal(value.gl,0,label+': WebGL remains valid');
      assert(value.uniforms.frames>before,label+': a complete real frame uploaded climate uniforms');
      results.push({label,weather:value.weather,alphaPixels:value.alphaPixels,wet:value.uniforms.wet,snow:value.uniforms.snow,cover:value.uniforms.season?.[2]});
      return value;
    }

    async function weather(kind){
      return page.evaluate(kind=>{
        leaveStartMenu();DEPARTURE.active=false;FACTORY_INTRO.active=false;$('factoryIntro')?.remove();
        STATE.creative=true;STATE.lineKind='highspeed';STATE.speed=0;STATE.throttle=0;STATE.brake=1;STATE.trainZ=0;
        SERVICE_DRIVE.ato=false;OPER.moving=[];OPER.traffic=[];ENV.previewZ=null;
        STATE.seasonOrigin=kind==='snow'?3:1;STATE.seasonClock=1800;
        const expected=kind==='snow'?'大雪':'大雨';
        let found=false;
        // The real environment chooses weather each frame from these saved inputs.
        for(let run=0;run<100;run++){
          STATE.runs=run;
          if(seasonalWeather(seasonState().month,Math.floor(STATE.seasonClock/240)).weather===expected){found=true;break;}
        }
        if(!found)throw Error('No seasonal fixture for '+expected);
        // Begin with an already established storm, as when returning from driving.
        CLIMATE.wet=kind==='rain'?.85:0;CLIMATE.snow=kind==='snow'?.85:0;
        return expected;
      },kind);
    }

    function preserved(value,kind,expected,label){
      assert.equal(value.weather,expected,label+': the outdoor weather is preserved');
      assert(value[kind==='rain'?'wet':'snow']>.8,label+': accumulated climate is preserved');
      if(kind==='snow')assert(value.cover>.1,label+': winter cover remains stored');
    }
    function indoor(value,label){
      assert.equal(value.mode,'build',label+': build mode');
      assert.equal(value.scene,'interior',label+': the enclosed hall is really rendered');
      assert(value.hall&&!value.menu&&!value.departure,label+': an ordinary hall scene');
      assert.equal(value.alphaPixels,0,label+': precipitation canvas is fully cleared');
      assert.equal(value.uniforms.wet,0,label+': hall surfaces are dry');
      assert.equal(value.uniforms.snow,0,label+': hall surfaces have no weather snow');
      assert.equal(value.uniforms.season?.[2],0,label+': hall surfaces have no seasonal snow');
    }
    function outdoor(value,kind,label){
      assert(value.alphaPixels>0,label+': real rain/snow pixels are rendered');
      const field=kind==='rain'?'wet':'snow';
      assert(Math.abs(value.uniforms[field]-value[field])<1e-6,label+': outdoor climate reaches the shader');
      assert(Math.abs(value.uniforms.season[2]-value.cover)<.001,label+': outdoor winter cover reaches the shader');
    }

    // Winter is deliberately established before the first visible assembly-hall frame.
    const initialWeather=await weather('snow');
    await page.evaluate(()=>switchTab('parts'));
    const initial=await snapshot('initial hall');
    indoor(initial,'initial hall');preserved(initial,'snow',initialWeather,'initial hall');

    for(const kind of ['rain','snow']){
      const expected=await weather(kind);
      await page.evaluate(()=>switchTab('drive'));
      const outside=await snapshot(kind+' driving');
      assert.equal(outside.scene,'route');assert.equal(outside.tunnel,false);
      preserved(outside,kind,expected,kind+' driving');outdoor(outside,kind,kind+' driving');
      if(kind==='rain'){
        await waitForAudio('outdoor rain gain > .03',()=>SND.ctx.state==='running'&&ENV.rainGain.gain.value>.03);
        audio.driving=await page.evaluate(()=>({gain:ENV.rainGain.gain.value,clock:SND.ctx.currentTime}));
        assert(audio.driving.gain>0&&audio.driving.clock>audio.unlocked.clock,
          'The running real audio context plays the existing outdoor rain gain');
      }

      // Use the same return operation as the game's return-to-workshop controls.
      const returnRoundTripStarted=Date.now();
      const returnObservation=await page.evaluate(()=>{
        const calls=window.__audioTargetCalls(ENV.rainGain.gain),before=calls.length,uiWallStart=performance.now();
        const returnAudioClock=SND.ctx.currentTime;
        exitDrive();
        return {returnAudioClock,uiWallMs:performance.now()-uiWallStart,
          firstZeroTarget:window.__audioTargetCalls(ENV.rainGain.gain).slice(before).find(call=>call.target===0)};
      });
      if(kind==='rain'){
        audio.scheduling={...returnObservation,uiAndCDPWallMs:Date.now()-returnRoundTripStarted};
        const first=returnObservation.firstZeroTarget;
        assert(first,'Returning to the hall schedules a native zero rain target synchronously');
        audio.scheduling.audioScheduleDelay=first.startTime-returnObservation.returnAudioClock;
        assert(audio.scheduling.audioScheduleDelay>=0&&audio.scheduling.audioScheduleDelay<.1,
          'The native zero rain target is scheduled within .1 audio seconds of the return call');
        assert(first.timeConstant<=.5,'The native rain fade time constant is at most .5 seconds');
        // UI rebuilding can block JavaScript while native audio automation proceeds.
        // Give the subsequent observation its own budget; it cannot identify the
        // unobserved instant when the gain crossed the threshold during that work.
        const quietWaitStarted=Date.now();
        await waitForAudio('indoor rain gain < .003',()=>SND.ctx.state==='running'&&ENV.rainGain.gain.value<.003);
        audio.returned=await page.evaluate(()=>({gain:ENV.rainGain.gain.value,clock:SND.ctx.currentTime}));
        audio.returned.observationWaitWallMs=Date.now()-quietWaitStarted;
        assert(audio.returned.gain<.003&&audio.returned.clock>audio.driving.clock,
          'The real indoor rain gain fades below .003 after returning to the hall');
      }
      const returned=await snapshot(kind+' returned hall');
      indoor(returned,kind+' returned hall');preserved(returned,kind,expected,kind+' returned hall');

      await page.evaluate(()=>switchTab('consist'));
      const consist=await snapshot(kind+' consist hall');
      assert.equal(consist.tab,'consist');indoor(consist,kind+' consist hall');preserved(consist,kind,expected,kind+' consist hall');
      await page.setViewportSize({width:1180,height:760});
      indoor(await snapshot(kind+' resized hall'),kind+' resized hall');

      await page.evaluate(()=>{FACTORY_INTRO.active=false;$('factoryIntro')?.remove();switchTab('drive');});
      const resumed=await snapshot(kind+' resumed driving');
      preserved(resumed,kind,expected,kind+' resumed driving');outdoor(resumed,kind,kind+' resumed driving');

      await page.evaluate(()=>{
        let found=false;
        for(let z=28000;z<94000;z+=30){
          if(tunnelAt(z+TRAIN.totalLen/2)||tunnelAt(z-TRAIN.totalLen/2)){STATE.trainZ=z;found=true;break;}
        }
        if(!found)throw Error('No real route tunnel found');
        OPER.previousPlayerZ=STATE.trainZ;
      });
      const tunnel=await snapshot(kind+' tunnel');
      assert.equal(tunnel.tunnel,true);assert.equal(tunnel.alphaPixels,0,kind+': tunnel retains precipitation suppression');
      preserved(tunnel,kind,expected,kind+' tunnel');
      await page.evaluate(()=>{STATE.trainZ=0;OPER.previousPlayerZ=0;});
      outdoor(await snapshot(kind+' exited tunnel'),kind,kind+' exited tunnel');
    }

    // Menu previews override build mode with an outdoor scene, so material climate
    // remains enabled even though CSS hides the precipitation canvas in the menu.
    await page.evaluate(()=>{exitDrive();FACTORY_INTRO.active=false;$('factoryIntro')?.remove();enterStartMenu();});
    const menu=await snapshot('outdoor menu preview');
    assert(menu.menu&&menu.mode==='build'&&!menu.departure);
    preserved(menu,'snow','大雪','outdoor menu preview');outdoor(menu,'snow','outdoor menu preview');

    // Prepared departure is a stable real renderer phase. It must remain exterior
    // while the loading transition still has build mode, before switching to drive.
    await page.evaluate(()=>{leaveStartMenu();DEPARTURE.active=true;DEPARTURE.phase='prepared';DEPARTURE.start=performance.now();});
    const departure=await snapshot('outdoor departure');
    assert(departure.departure&&departure.mode==='build'&&!departure.menu);
    assert.equal(departure.scene,'cinematic');
    preserved(departure,'snow','大雪','outdoor departure');outdoor(departure,'snow','outdoor departure');
    await page.evaluate(()=>{DEPARTURE.active=false;DEPARTURE.phase='';});
    indoor(await snapshot('hall after departure'), 'hall after departure');

    assert.deepEqual(errors,[]);
    console.log('Passed real-frame rain/snow pixels, return and consist halls, resize, preserved climate, shader uploads, tunnel suppression, initial hall, menu and departure scenes.',results);
    console.log('Passed real user audio unlock, prompt native fade scheduling and observed indoor gain below .003 with a 20-second CI observation budget.',audio);
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
