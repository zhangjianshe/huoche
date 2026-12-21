/* Type-specific approximate silhouettes. Shared construction tools are not shared vehicle meshes. */
const CN_STOCK_SHAPES=__CN_STOCK_SHAPES__;
const CN_MODEL_MAT={metal:.08,rough:.78},CN_MODEL_DARK=[.09,.12,.14],CN_MODEL_WINDOW=[.035,.095,.13];
function cnShapeShell(b,p,z0,z1,bottom,top,width,col,slant=0,omit=null){
 const half=width/2,cy=(bottom+top)/2,ry=(top-bottom)/2;
 const section=(z,a)=>{const sn=Math.sin(a),cs=Math.cos(a),x=half*Math.sign(sn)*Math.abs(sn)**.20,y=cy+ry*Math.sign(cs)*Math.abs(cs)**.20,end=Math.sign(z-(z0+z1)/2),edge=Math.min(1,Math.max(0,(Math.abs(z-(z0+z1)/2)-(z1-z0)/2+2)/2));return [x,y,z-end*slant*edge*Math.max(0,(y-bottom)/(top-bottom))];};
 paramSurface(b,(u,t)=>section(lerp(z0,z1,u),t*Math.PI*2),Math.max(20,Math.ceil((z1-z0)*5)),32,col,CN_MODEL_MAT,true,omit);
 for(const z of [z0,z1])for(let i=0;i<32;i++){const a=section(z,i*Math.PI/16),c=section(z,(i+1)*Math.PI/16),center=[0,cy,z-Math.sign(z-(z0+z1)/2)*slant*.5];b.tri(center,a,c,col,CN_MODEL_MAT);b.tri(center,c,a,col,CN_MODEL_MAT);}
}
function cnShapeSlant(p){return {flat:.08,bevel:.23,round:.34,slope:.75,wedge:.98,wide:.48,rear:.12,center:.08}[p.cab]||.1;}
function cnShapeBogie(b,v,p,L){
 const units=p.units||1,unit=L/units,places=p.layout==='well'?[-L/2+2.2,-L/2+5,L/2-5,L/2-2.2]:Array.from({length:units},(_,i)=>[-L/2+unit*(i+.5)-unit*.32,-L/2+unit*(i+.5)+unit*.32]).flat(),spec=[];
 for(let i=0;i<places.length;i++){const original=v.bogies?.[i%Math.max(1,v.bogies.length)];if(!original)continue;const asm=JSON.parse(JSON.stringify(original)),frame=PARTS.find(q=>q.arch==='frame'&&q.st.axles===(p.axles||2));if(frame)asm.frame=frame.id;const count=p.axles||2;if(asm.wheels?.length)asm.wheels=Array.from({length:count},()=>asm.wheels[0]);if(asm.motors?.length)asm.motors=Array.from({length:count},()=>asm.motors[0]);const bg=buildBogie(asm);b.merge(bg.buf,M4.trans(0,RAIL_TOP+bg.radius,places[i]));spec.push({z:places[i],axles:count,radius:bg.radius});}
 return spec;
}
function cnShapeCab(b,p,L,center,unit,col,ends){
 const slant=cnShapeSlant(p),half=p.width/2;
 for(const end of ends){const front=center+end*(unit/2-.18),glassY=p.height-.95,frontGlass=front-end*slant*.72;
  for(const side of [-1,1]){b.box(half*.76,.67,.045,side*half*.43,glassY,frontGlass,CN_MODEL_WINDOW,{metal:.02,rough:.28},end*slant*.11,0);b.box(.024,.56,1.1,side*(half+.016),glassY,front-end*1.15,CN_MODEL_WINDOW,CN_MODEL_MAT);b.box(.035,1.85,.66,side*(half+.02),2.25,front-end*2.15,mixc(col,[.1,.12,.14],.12),CN_MODEL_MAT);for(let step=0;step<3;step++)b.box(.27,.06,.6,side*(half+.13),1.17-step*.19,front-end*2.1,[.25,.27,.27],MAT.cast);b.cyl(.12,.12,.06,side*.87,1.95,front+end*.03,[.92,.89,.67],MAT.glow,Math.PI/2,0,16);}
  b.box(1.15,.08,.055,0,p.height-.36,front-end*slant*.94,[.24,.27,.29],MAT.cast);b.box(2.2,.22,.05,0,1.55,front+end*.04,[.81,.78,.61],CN_MODEL_MAT);
 }
}
function cnShapeLoco(b,v,r,p,L){
 const col=hex2rgb(p.color),units=p.units||1,unit=L/units,half=p.width/2;
 for(let n=0;n<units;n++){const center=-L/2+unit*(n+.5),ends=units===1?[-1,1]:[n===0?-1:1];b.box(p.width,.24,unit-.32,0,1.24,center,[.17,.19,.20],MAT.cast);
  if(p.layout==='hood'){
   const cabZ=p.cab==='center'?center:center-unit*.28,cabLength=p.cab==='wide'?3.8:2.9,hoodWidth=p.cab==='wide'?2.25:1.85,hoodTop=p.cab==='wide'?3.2:2.85;
   b.box(hoodWidth,hoodTop-1.4,unit-1.3,0,(hoodTop+1.4)/2,center,col,CN_MODEL_MAT);cnShapeShell(b,p,cabZ-cabLength/2,cabZ+cabLength/2,1.45,p.height,p.width,col,cnShapeSlant(p));
   for(const side of [-1,1]){for(const z of [cabZ-cabLength*.28,cabZ+cabLength*.28])b.box(.025,.78,.70,side*(half+.012),p.height-.86,z,CN_MODEL_WINDOW,CN_MODEL_MAT);for(let z=-unit/2+.7;z<unit/2-.5;z+=1.8)b.tube([side*(half-.1),1.4,center+z],[side*(half-.1),2.2,center+z],.025,[.76,.75,.67],MAT.steel);b.tube([side*(half-.1),2.2,center-unit/2+.5],[side*(half-.1),2.2,center+unit/2-.5],.025,[.76,.75,.67],MAT.steel);}
   for(const end of [-1,1])b.box(2.1,.68,.03,0,p.height-.88,cabZ+end*(cabLength/2-.22),CN_MODEL_WINDOW,CN_MODEL_MAT);
  }else{cnShapeShell(b,p,center-unit/2+.18,center+unit/2-.18,1.45,p.height,p.width,col,cnShapeSlant(p));cnShapeCab(b,p,L,center,unit,col,ends);}
  const width=p.layout==='hood'?(p.cab==='wide'?2.25:1.85):p.width,ventY=p.layout==='hood'?2.28:2.77,roofY=p.layout==='hood'?3.22:p.height+.04;
  for(const side of [-1,1]){for(let i=0;i<p.vents;i++){const z=center+(i-(p.vents-1)/2)*(unit-6)/p.vents;b.box(.035,.78,.40,side*(width/2+.025),ventY,z,[.12,.16,.17],CN_MODEL_MAT);for(let k=0;k<5;k++)b.box(.045,.025,.37,side*(width/2+.046),ventY-.30+k*.15,z,mixc(col,[.6,.6,.57],.14),CN_MODEL_MAT);}b.box(.03,.15,unit-1.0,side*(half+.026),1.85,center,[.83,.81,.65],CN_MODEL_MAT);}
  for(let i=0;i<p.fans;i++){const z=center+(i-(p.fans-1)/2)*1.7;b.cyl(.58,.58,.12,0,roofY,z,CN_MODEL_DARK,MAT.cast,0,0,24);for(let blade=0;blade<8;blade++){const a=blade*Math.PI/4;b.tube([Math.cos(a)*.5,roofY+.08,z+Math.sin(a)*.5],[-Math.cos(a)*.5,roofY+.08,z-Math.sin(a)*.5],.015,[.43,.46,.44],MAT.steel,6);}}
  if(r.role==='diesel'){b.box(1.9,.5,unit*.36,0,.87,center,[.17,.19,.20],MAT.cast);b.cyl(.14,.14,.28,.4,roofY+.16,center-2.1,CN_MODEL_DARK,MAT.cast);}else{for(const z of [-unit*.22,unit*.22]){b.box(1.5,.15,1.45,0,p.height+.08,center+z,[.3,.33,.34],MAT.cast);for(const x of [-.5,0,.5])b.cyl(.10,.14,.23,x,p.height+.25,center+z,[.45,.28,.22],CN_MODEL_MAT,0,0,12);}b.box(1.8,.21,unit*.22,0,p.height+.13,center,[.44,.47,.47],CN_MODEL_MAT);}
 }
 if(units>1){b.box(1.7,2.1,.28,0,2.5,0,[.12,.13,.13],MAT.rubber);for(let j=0;j<7;j++)b.box(1.8,.08,.32,0,1.6+j*.27,0,[.21,.22,.22],MAT.rubber);}
}
function cnShapeCoach(b,v,p,L){
 const col=hex2rgb(p.color),stripe=hex2rgb(p.stripe),half=p.width/2,floor=passengerFloor(v),omit=point=>passengerDoorHole(v,point,L)||(ENV.cutaway&&point[0]>0&&point[1]>floor+.1);
 cnShapeShell(b,p,-L/2+.17,L/2-.17,1.40,p.height,p.width,col,0,omit);b.box(p.width-.1,.18,L-.4,0,1.36,0,[.2,.22,.23],MAT.cast);
 for(const side of [-1,1]){for(let i=0;i<p.windows;i++){const z=(i-(p.windows-1)/2)*(L-6)/p.windows;if(passengerDoorPositions(v,L).some(d=>Math.abs(d-z)<1))continue;b.box(.024,.92,p.roof==='skirt'?1.28:1.10,side*(half+.012),2.70,z,CN_MODEL_WINDOW,{metal:.02,rough:.25});if(p.roof==='round'||p.roof==='ribbed')b.box(.025,.035,1.10,side*(half+.029),2.69,z,[.47,.49,.45],MAT.alu);}for(const y of [2.04,3.31])b.box(.025,p.roof==='skirt'?.18:.09,L-.6,side*(half+.018),y,0,stripe,CN_MODEL_MAT);if(p.roof==='skirt')b.box(.06,.45,L-6,side*(half-.05),1.13,0,col,CN_MODEL_MAT);}
 if(p.roof==='aircon'||p.roof==='skirt'){for(let i=0;i<p.vents;i++){const z=(i-(p.vents-1)/2)*(L-7)/p.vents;b.box(1.7,.23,2.3,0,p.height+.06,z,[.63,.66,.65],CN_MODEL_MAT);for(let x=-.6;x<.7;x+=.15)b.box(.035,.025,1.8,x,p.height+.19,z,[.26,.30,.30],MAT.cast);}}else for(let i=0;i<p.vents;i++){const z=(i-(p.vents-1)/2)*(L-3)/p.vents;b.box(.46,.19,.5,0,p.height+.02,z,[.49,.50,.45],CN_MODEL_MAT);}
 if(p.roof==='ribbed')for(let z=-L/2+1;z<L/2;z+=.65)for(const side of [-1,1])b.box(.025,.75,.04,side*(half+.02),1.96,z,mixc(col,[.1,.1,.1],.18),CN_MODEL_MAT);
 for(const end of [-1,1]){b.box(1.0,2.15,.22,0,2.45,end*(L/2+.01),[.13,.15,.15],MAT.rubber);for(let k=0;k<4;k++)b.box(1.1,.07,.30,0,1.5+k*.52,end*(L/2+.12),[.22,.24,.23],MAT.rubber);}
 if(ENV.cutaway)for(let z=-L/2+3;z<L/2-2;z+=1.4)for(const x of [-.95,-.4,.4,.95]){b.box(.45,.12,.48,x,floor+.45,z,[.29,.40,.45],CN_MODEL_MAT);b.box(.45,.64,.1,x,floor+.8,z-.22,[.28,.39,.44],CN_MODEL_MAT);}
}
function cnShapeWagon(b,v,p,L){
 const col=hex2rgb(p.color),half=p.width/2,deck=p.layout==='well'?.70:p.layout==='hopper'?2.25:1.37,mat={metal:.06,rough:.87};
 if(p.layout==='container'){for(const x of [-half+.15,0,half-.15])b.box(.22,.3,L-.3,x,1.2,0,col,mat);for(let z=-L/2+.4;z<L/2;z+=2.2)b.box(p.width,.12,.18,0,1.22,z,col,mat);for(const z of [-L/2+.6,0,L/2-.6])for(const x of [-1.15,1.15])b.box(.18,.12,.2,x,1.42,z,[.67,.59,.34],mat);}
 else b.box(p.width,.20,L-.25,0,deck-.1,0,col,mat);
 if(p.layout==='tank'){const radius=p.width*.46;b.cyl(radius,radius,L-2.4,0,2.56,0,col,mat,Math.PI/2,0,40);for(const end of [-1,1])b.sph(radius,0,2.56,end*(L/2-1.2),col,mat,1,1,.45);for(const z of [-L*.29,L*.29]){b.box(2.8,.4,.55,0,1.60,z,[.28,.29,.28],mat);b.tor(radius+.035,.045,0,2.56,z,[.24,.27,.25],MAT.steel,0,0);}b.cyl(.32,.32,.25,0,4.0,0,[.36,.39,.35],mat);b.box(1.0,.08,2.7,0,4.0,0,[.35,.38,.35],mat);for(const side of [-1,1])for(let j=0;j<9;j++)b.box(.045,.045,.7,side*(half+.05),1.5+j*.28,j%2?.0:.02,[.45,.46,.41],MAT.steel);}
 else if(p.layout==='covered'||p.layout==='reefer'){cnShapeShell(b,p,-L/2+.1,L/2-.1,deck,p.height,p.width,col);for(const side of [-1,1]){for(let i=0;i<p.ribs;i++)b.box(.07,p.height-deck-.1,.07,side*(half+.025),(p.height+deck)/2,(i-(p.ribs-1)/2)*(L-.8)/p.ribs,mixc(col,[.15,.15,.14],.15),mat);b.box(.10,2.1,2.8,side*(half+.04),2.57,0,mixc(col,[.1,.1,.1],.12),mat);for(let k=0;k<6;k++)b.box(.12,1.9,.045,side*(half+.07),2.55,-1.25+k*.5,col,mat);}if(p.layout==='reefer'){b.box(2.3,.65,2.6,0,p.height+.26,-L*.36,[.71,.73,.67],mat);for(const side of [-1,1])for(let k=0;k<7;k++)b.box(.03,.06,1.9,side*(half+.02),2.0+k*.18,-L*.37,[.32,.37,.34],mat);}}
 else if(p.layout==='open'||p.layout==='hopper'){const h=p.height-deck;for(const side of [-1,1]){b.box(.10,h,L-.2,side*half,deck+h/2,0,col,mat);for(let i=0;i<p.ribs;i++)b.box(.09,h+.08,.12,side*(half+.06),deck+h/2,(i-(p.ribs-1)/2)*(L-.6)/p.ribs,mixc(col,[.2,.18,.15],.2),mat);b.box(.14,.12,L,side*half,p.height,0,col,mat);}for(const end of [-1,1])b.box(p.width,.0+ h,.10,0,deck+h/2,end*(L/2-.06),col,mat);if(p.layout==='hopper'){for(const z of [-L*.29,0,L*.29]){const top=[[-1.35,deck,z-1.8],[1.35,deck,z-1.8],[1.35,deck,z+1.8],[-1.35,deck,z+1.8]],low=[[-.45,.65,z-.6],[.45,.65,z-.6],[.45,.65,z+.6],[-.45,.65,z+.6]];for(let k=0;k<4;k++){const n=(k+1)%4;b.tri(top[k],top[n],low[n],col,mat);b.tri(top[k],low[n],low[k],col,mat);}b.box(.9,.15,1.2,0,.63,z,[.27,.29,.27],mat);}}if(v.cargoTonnes>0)for(let z=-L/2+1;z<L/2-.4;z+=.8)for(const x of [-.8,0,.8])b.sph(.55,x,p.height-.35,z,[.17,.17,.15],mat,1,.34,1);}
 else if(p.layout==='brakevan'){cnShapeShell(b,p,-2.7,2.7,deck,p.height,p.width,col);for(const side of [-1,1])for(const z of [-1.5,0,1.5])b.box(.03,.85,.75,side*(half+.02),2.8,z,CN_MODEL_WINDOW,mat);for(const end of [-1,1])for(const x of [-1.1,1.1])b.tube([x,deck,end*(L/2-.2)],[x,2.25,end*(L/2-.2)],.035,[.65,.64,.55],MAT.steel);}
 else{for(const side of [-1,1]){b.box(.18,.38,L-.3,side*(half-.10),deck-.22,0,col,mat);if(p.layout==='flat')for(let i=0;i<p.ribs;i++)b.box(.12,.8,.15,side*half,deck+.4,(i-(p.ribs-1)/2)*(L-1)/p.ribs,col,mat);}if(p.layout==='well')for(const end of [-1,1]){b.box(p.width,.5,5.0,0,1.1,end*(L/2-2.5),col,mat);b.box(.7,.35,3.0,0,.8,end*(L/2-5.0),col,mat);}}
 if(v.cargoTonnes>0&&['flat','container','well'].includes(p.layout)){if(v.cargoType==='steel')for(const x of [-.6,0,.6])b.box(.4,.35,L-2,x,deck+.25,0,[.33,.36,.36],MAT.steel);else{b.box(2.44,2.5,Math.min(12.2,L-1),0,deck+1.25,0,[.23,.40,.48],mat);for(const side of [-1,1])for(let z=-Math.min(6,L/2-1);z<Math.min(6,L/2-1);z+=.3)b.box(.04,2.4,.04,side*1.24,deck+1.25,z,[.3,.47,.53],mat);}}
}
function cnEmuSection(p,L,z,a,coach){
 const floor=1.30,roof=p.height,half=p.width/2,join=L/2-p.nose,t=coach?0:clamp((z-join)/p.nose,0,1),shape=p.noseShape,exponent={blunt:2.3,duck:.72,egg:1.25,beak:1.7,bullet:1.12,arrow:.87,wedge:1.0,falcon:.80,crane:1.12,power:2.8}[shape]||1;
 const tip={blunt:.66,power:.75,duck:.22,egg:.33,beak:.45,bullet:.25,arrow:.26,wedge:.38,falcon:.21,crane:.31}[shape],tipTop={blunt:2.72,power:3.05,duck:1.85,egg:2.02,beak:2.32,bullet:1.94,arrow:1.97,wedge:2.13,falcon:1.91,crane:2.10}[shape];
 const q=t**exponent,w=half*(1-(1-tip)*q),top=roof-(roof-tipTop)*(t**(shape==='duck'?.65:1.35)),bottom=floor-.36*t,cy=(top+bottom)/2,ry=(top-bottom)/2,sn=Math.sin(a),cs=Math.cos(a),round=shape==='wedge'||shape==='crane'?.44:.62;
 return [w*Math.sign(sn)*Math.abs(sn)**(t>.01?round:.24),cy+ry*Math.sign(cs)*Math.abs(cs)**(t>.01?.72:.25),z];
}
function cnShapeEMU(b,v,p,L){
 const coach=!!v.emuCoach,col=hex2rgb(p.color),accent=hex2rgb(p.stripe),section=(z,a)=>cnEmuSection(p,L,z,a,coach),mouth=point=>!coach&&point[2]>L/2-1.45&&Math.abs(point[0])<.70&&point[1]<1.83&&point[1]>.88,omit=point=>mouth(point)||passengerDoorHole(v,point,L)||(ENV.cutaway&&point[0]>0&&point[1]>passengerFloor(v)+.1),join=L/2-p.nose;
 paramSurface(b,(u,t)=>section(lerp(-L/2+.12,L/2,u),t*Math.PI*2),200,48,col,CN_MODEL_MAT,true,omit);
 for(const end of [-1,1]){const z=end<0?-L/2+.12:L/2,cy=(section(z,0)[1]+section(z,Math.PI)[1])/2;paramSurface(b,(u,t)=>{const q=section(z,t*Math.PI*2);return [q[0]*u,lerp(cy,q[1],u),z];},12,48,col,CN_MODEL_MAT,end>0,mouth);}
 if(!coach){const front=L/2,inside={metal:.12,rough:.84};for(const x of [-.70,.70])b.box(.045,.98,1.42,x,1.36,front-.72,[.13,.16,.18],inside);for(const y of [.86,1.85])b.box(1.44,.045,1.42,0,y,front-.72,[.17,.20,.21],inside);for(const x of [-.48,.48])b.box(.42,.98,.045,x,1.36,front-1.44,[.12,.15,.17],inside);for(const y of [1.0,1.72])b.box(.54,.26,.045,0,y,front-1.44,[.12,.15,.17],inside);}
 for(const side of [-1,1]){
  for(let i=0;i<p.windows;i++){const z=lerp(-L/2+3,coach?L/2-3:join-.7,(i+.5)/p.windows);if(passengerDoorPositions(v,L).some(d=>Math.abs(d-z)<.9))continue;b.box(.025,.71,coach?1.35:1.15,side*(p.width/2+.014),2.78,z,CN_MODEL_WINDOW,{metal:.02,rough:.23});}
  paramSurface(b,(u,t)=>{const z=lerp(-L/2+.2,coach?L/2-.2:L/2-.2,u),nose=coach?0:clamp((z-join)/p.nose,0,1),ribbon=p.noseShape==='falcon'?.17*Math.sin((z/L+.5)*Math.PI*1.7):0,y=2.10+ribbon-.47*nose+(t-.5)*.15;let lo=0,hi=Math.PI;for(let i=0;i<20;i++){const a=(lo+hi)/2;if(section(z,a)[1]>y)lo=a;else hi=a;}const q=section(z,(lo+hi)/2);return [side*(Math.abs(q[0])+.013),y,z];},180,3,accent,CN_MODEL_MAT,side>0,omit);
 }
 if(!coach){const z=join+p.nose*.21,top=cnEmuSection(p,L,z,0,false)[1];paramSurface(b,(u,t)=>{const zz=z+u*p.nose*.22,roof=section(zz,0)[1],angle=(t-.5)*(p.noseShape==='blunt'?1.8:1.45),pt=section(zz,angle);return [pt[0]*1.012,pt[1]+.016,zz];},18,32,CN_MODEL_WINDOW,{metal:.02,rough:.24},true);for(const side of [-1,1]){const zz=join+p.nose*.72,pt=section(zz,side*Math.PI*.55);b.box(.28,.10,.08,pt[0],pt[1]+.10,zz,[.93,.91,.74],MAT.glow);}b.box(.8,.10,.04,0,top-.54,join+p.nose*.16,[.14,.18,.19],MAT.cast);}
 b.box(2.7,.20,coach?L-.7:L-p.nose*.7,0,1.18,coach?0:-p.nose*.30,[.28,.31,.32],MAT.cast);
 for(const z of [-L*.29,coach?L*.29:-L*.03])b.box(1.75,.17,2.1,0,p.height+.04,z,[.64,.67,.67],CN_MODEL_MAT);
 if(p.roof==='power'&&!coach){for(const side of [-1,1])for(let i=0;i<9;i++)b.box(.035,.8,.42,side*(p.width/2+.025),2.9,-L*.32+i*.95,[.16,.26,.18],CN_MODEL_MAT);}
}
const cnTypeShapeBase=buildVehicle;
buildVehicle=function(v){
 const r=cnStock(v.cnStockId);if(!r)return cnTypeShapeBase(v);const p=CN_STOCK_SHAPES.shapes[r.type];if(!p)throw Error('Missing independent vehicle shape '+r.type);const m=cnTypeShapeBase(v),b=new Buf(),L=p.length;
 if(p.layout==='emu')cnShapeEMU(b,v,p,L);else if(p.layout==='coach')cnShapeCoach(b,v,p,L);else if(r.role==='wagon')cnShapeWagon(b,v,p,L);else cnShapeLoco(b,v,r,p,L);
 const bogies=cnShapeBogie(b,v,p,L);if(p.layout!=='emu'){const context=SERVICE_COUPLER_CONTEXT;SERVICE_COUPLER_CONTEXT=v;try{for(const side of [-1,1])buildCoupler(b,RAIL_TOP+.92,side*(L/2+.16),side,v.coupler?BYID[v.coupler].prm.style:1);}finally{SERVICE_COUPLER_CONTEXT=context;}}
 if(v.emuRearCab){const rotated=new Buf();rotated.merge(b,M4.rotY(Math.PI));m.buf=rotated;}else m.buf=b;
 m.len=L;m.bogies=bogies;m.modelFidelity='type-specific-visual-approximation';m.shapeProfile=r.type;m.shapeRevision=1;
 for(const part of m.movingParts||[])if(part.kind==='passenger-door'){const factor=p.width/vehicleBodyWidth(v);for(let i=0;i<part.buf.v.length;i+=13)part.buf.v[i]*=factor;}
 if(p.layout!=='emu'&&p.layout!=='coach')m.movingParts=[];
 if(r.role==='electric'){const source=m.pantos.slice(),positions=Array.from({length:p.units||1},(_,i)=>[-L/2+L/(p.units||1)*(i+.24),-L/2+L/(p.units||1)*(i+.76)]).flat();m.pantos=positions.map((z,i)=>({...source[i%Math.max(1,source.length)],x:0,y:p.height+.08,z})).filter(p=>p.buf);}else if(r.role==='diesel'||r.role==='wagon'||r.role==='coach')m.pantos=[];
 return m;
};
