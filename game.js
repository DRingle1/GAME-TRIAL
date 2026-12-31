(()=>{if(window.__PETWORLD_NO_WEBGL__)return;if(!window.THREE){const box=document.createElement('div');box.style.cssText='position:fixed;z-index:99999;inset:0;background:#14251e;color:white;display:flex;align-items:center;justify-content:center;text-align:center;padding:24px;font:16px Arial';box.textContent='Не удалось загрузить Three.js ни с одного сервера. Проверь подключение к интернету и попробуй открыть файл ещё раз. Если ошибка повторится, нужен запуск через веб-хостинг или локальная копия библиотеки.';document.body.appendChild(box);console.warn('Для игры нужен интернет: не загрузилась 3D-библиотека.');return}
const scene=new THREE.Scene();let currentWorld='surface',starWorldUnlocked=false,sharedWorldSeedV1=0,sharedWorldEpochV1=Date.now();try{starWorldUnlocked=localStorage.getItem('petWorldStarGateV1')==='true'}catch(e){console.warn('Portal progress could not be loaded.',e)}scene.background=new THREE.Color(0x66c7f5);scene.fog=new THREE.Fog(0x66c7f5,560,1450);
const camera=new THREE.PerspectiveCamera(58,innerWidth/innerHeight,.1,1500);camera.position.set(0,17,22);
let renderer;try{renderer=new THREE.WebGLRenderer({antialias:true, alpha:false, powerPreference:'default', failIfMajorPerformanceCaveat:false});const mobileView=matchMedia('(max-width: 800px)').matches;renderer.setPixelRatio(Math.min(devicePixelRatio||1,mobileView?1.25:1.75));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputEncoding=THREE.sRGBEncoding;renderer.info.autoReset=true;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.06;renderer.setClearColor(0x53b9ed,1);renderer.setSize(innerWidth,innerHeight);document.body.appendChild(renderer.domElement)}catch(err){console.error('Не удалось запустить 3D-графику.',err);const d=document.createElement('div');d.style.cssText='position:fixed;inset:0;z-index:100000;background:#14251e;color:white;display:grid;place-items:center;padding:24px;text-align:center;font:16px Arial';d.textContent='Chrome не смог создать WebGL Renderer: '+(err&&err.message?err.message:'ошибка графики')+'. Проверь аппаратное ускорение и перезапусти Chrome.';document.body.appendChild(d);return}
const hemiLight=new THREE.HemisphereLight(0xd9f4ff,0x35512b,.72);scene.add(hemiLight);const fillLight=new THREE.AmbientLight(0xffffff,.13);scene.add(fillLight);let sun=new THREE.DirectionalLight(0xffe8c2,.9);sun.position.set(-25,48,20);sun.castShadow=true;sun.shadow.mapSize.set(matchMedia('(max-width: 800px)').matches?768:1280,matchMedia('(max-width: 800px)').matches?768:1280);sun.shadow.radius=2;sun.shadow.camera.left=-115;sun.shadow.camera.right=115;sun.shadow.camera.top=115;sun.shadow.camera.bottom=-115;sun.shadow.camera.near=1;sun.shadow.camera.far=190;sun.shadow.bias=-0.00035;scene.add(sun);
// Atmospheric sky layer: soft drifting clouds by day and subtle stars at night.
const skyStarsGeo=new THREE.BufferGeometry(),skyStarPositions=[];
for(let i=0;i<190;i++){const a=Math.random()*Math.PI*2, y=.12+Math.random()*.78, r=420, h=Math.sqrt(1-y*y);skyStarPositions.push(Math.cos(a)*h*r,y*r,Math.sin(a)*h*r);}
skyStarsGeo.setAttribute('position',new THREE.Float32BufferAttribute(skyStarPositions,3));
const skyStars=new THREE.Points(skyStarsGeo,new THREE.PointsMaterial({color:0xd9edff,size:1.55,sizeAttenuation:false,transparent:true,opacity:.82,depthWrite:false}));skyStars.visible=false;skyStars.frustumCulled=false;scene.add(skyStars);
// Moon glow and fireflies add depth without heavy post-processing.
const moon=new THREE.Mesh(new THREE.SphereGeometry(13,20,16),new THREE.MeshBasicMaterial({color:0xe6efff,transparent:true,opacity:0,depthWrite:false}));moon.position.set(-285,205,-355);scene.add(moon);
const moonGlowCanvas=document.createElement('canvas');moonGlowCanvas.width=128;moonGlowCanvas.height=128;const mg=moonGlowCanvas.getContext('2d');const grad=mg.createRadialGradient(64,64,5,64,64,62);grad.addColorStop(0,'rgba(205,225,255,.42)');grad.addColorStop(1,'rgba(205,225,255,0)');mg.fillStyle=grad;mg.fillRect(0,0,128,128);const moonGlow=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(moonGlowCanvas),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));moonGlow.position.copy(moon.position);moonGlow.scale.set(105,105,1);scene.add(moonGlow);
const sunOrb=new THREE.Mesh(new THREE.SphereGeometry(13,20,16),new THREE.MeshBasicMaterial({color:0xffe0a0,transparent:true,opacity:0,depthWrite:false}));scene.add(sunOrb);
function updateCelestialBodiesV1(dayPhase,daylight,nightMix,sunArc){
 const angle=dayPhase*Math.PI*2;
 const skyX=Math.cos(angle)*285,skyY=sunArc*205,skyZ=Math.sin(angle)*355;
 sun.position.set(Math.cos(angle)*58,sunArc*60,Math.sin(angle)*58);
 sun.intensity=.05+daylight*.85;
 hemiLight.intensity=.17+daylight*.55;
 fillLight.intensity=.06+daylight*.1;
 sunOrb.position.set(skyX,skyY,skyZ);
 sunOrb.material.opacity=daylight;
 sunOrb.material.color.setHex(daylight<.42?0xf2a36e:0xffe4a1);
 moon.position.set(-skyX,-skyY,-skyZ);
 moon.material.opacity=nightMix*.92;
 moonGlow.position.copy(moon.position);
 moonGlow.material.opacity=nightMix*.7;
 moon.visible=true;
 moonGlow.visible=true;
 skyStars.visible=nightMix>.005;
 skyStars.material.opacity=.82*nightMix;
}
const fireflyGeo=new THREE.BufferGeometry(),fireflyPositions=new Float32Array(72*3),fireflySeeds=[];for(let i=0;i<72;i++){const a=Math.random()*Math.PI*2,r=35+Math.random()*125;fireflyPositions[i*3]=Math.cos(a)*r;fireflyPositions[i*3+1]=1+Math.random()*8;fireflyPositions[i*3+2]=Math.sin(a)*r;fireflySeeds.push({phase:Math.random()*6.28,speed:.5+Math.random()*.9,baseY:fireflyPositions[i*3+1]});}fireflyGeo.setAttribute('position',new THREE.BufferAttribute(fireflyPositions,3));const fireflies=new THREE.Points(fireflyGeo,new THREE.PointsMaterial({color:0xc9ff9b,size:2.2,transparent:true,opacity:.0,blending:THREE.AdditiveBlending,depthWrite:false,sizeAttenuation:false}));scene.add(fireflies);
// Soft pollen motes add depth in daylight without expensive particle simulation.
const pollenGeo=new THREE.BufferGeometry(),pollenPos=new Float32Array(54*3),pollenSeed=[];
for(let pi=0;pi<54;pi++){const a=Math.random()*Math.PI*2,r=18+Math.random()*155;pollenPos[pi*3]=Math.cos(a)*r;pollenPos[pi*3+1]=1+Math.random()*13;pollenPos[pi*3+2]=Math.sin(a)*r;pollenSeed.push({phase:Math.random()*6.28,drift:.12+Math.random()*.32,baseY:pollenPos[pi*3+1]});}
pollenGeo.setAttribute('position',new THREE.BufferAttribute(pollenPos,3));
const pollen=new THREE.Points(pollenGeo,new THREE.PointsMaterial({color:0xfff0b5,size:1.05,sizeAttenuation:true,transparent:true,opacity:.25,depthWrite:false}));pollen.frustumCulled=false;scene.add(pollen);

const cloudGeo=new THREE.SphereGeometry(1,9,7),cloudMat=new THREE.MeshLambertMaterial({color:0xf5fbff,transparent:true,opacity:.76,depthWrite:false});
const skyClouds=[];
for(let i=0;i<12;i++){const g=new THREE.Group(),angle=i/12*Math.PI*2,r=155+(i%3)*24;g.position.set(Math.cos(angle)*r,43+(i%4)*5,Math.sin(angle)*r);g.userData.drift=.012+(i%4)*.003;for(let j=0;j<5;j++){const puff=new THREE.Mesh(cloudGeo,cloudMat);puff.scale.set(5+(j%3)*2,2.1+(j%2)*.7,3.8+(j%2));puff.position.set((j-2)*3.2,(j%2)*.45,(j%3-1)*1.5);puff.castShadow=false;puff.receiveShadow=false;g.add(puff);}scene.add(g);skyClouds.push(g);}
const mat=(c)=>new THREE.MeshStandardMaterial({color:c,roughness:.76,metalness:.015});const green=mat(0x168334),dark=mat(0x104f25),soil=mat(0x8a542d),wood=mat(0x9a6034),stone=mat(0x737d87),gold=mat(0xf0b92e),leaf=mat(0x268b3b),red=mat(0xd94a3f);
function box(x,y,z,sx,sy,sz,m){let o=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;scene.add(o);return o}
function sphere(x,y,z,r,m){let o=new THREE.Mesh(new THREE.SphereGeometry(r,16,12),m);o.position.set(x,y,z);o.castShadow=true;scene.add(o);return o}
// Floating location labels. The previous build called label() without defining it,
// which stopped the script before the first render and caused a black screen.
function label(text,x,z){
  const c=document.createElement('canvas');c.width=1024;c.height=256;
  const ctx=c.getContext('2d');ctx.fillStyle='rgba(20,35,25,0.88)';
  if(ctx.roundRect){ctx.beginPath();ctx.roundRect(16,16,992,224,32);ctx.fill()}else{ctx.fillRect(16,16,992,224)}
  ctx.font='bold 92px Arial';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillStyle='#ffffff';ctx.fillText(String(text),512,128,940);
  const tex=new THREE.CanvasTexture(c);tex.minFilter=THREE.LinearMipmapLinearFilter;tex.magFilter=THREE.LinearFilter;tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false,fog:false}));
  sprite.userData.setText=(value)=>{ctx.clearRect(0,0,1024,256);ctx.fillStyle='rgba(20,35,25,0.9)';if(ctx.roundRect){ctx.beginPath();ctx.roundRect(16,16,992,224,32);ctx.fill()}else{ctx.fillRect(16,16,992,224)}ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 68px Arial';let lines=String(value).split('\n');lines.forEach((line,i)=>ctx.fillText(line,512,lines.length===1?128:86+i*80,940));tex.needsUpdate=true};
  sprite.position.set(x,3.8,z);sprite.scale.set(5.2,1.3,1);scene.add(sprite);return sprite;
}
const island=new THREE.Mesh(new THREE.CylinderGeometry(900,920,5,160),mat(0x3cae43));island.position.y=-2.5;island.receiveShadow=true;scene.add(island);
for(let i=0;i<95;i++){let x=(Math.random()-.5)*350,z=(Math.random()-.5)*350;if(Math.hypot(x,z)>184)continue;let patch=new THREE.Mesh(new THREE.CircleGeometry(1.4+Math.random()*3,9),mat(0x697b76));patch.rotation.x=-Math.PI/2;patch.position.set(x,.012,z);patch.scale.set(1+Math.random(),.7+Math.random(),1);scene.add(patch)}
const water=new THREE.Mesh(new THREE.CylinderGeometry(880,900,1.8,128),mat(0x398fb7));water.position.y=-5.4;scene.add(water);
const wallMat=mat(0x8b9aa2),wallCapMat=mat(0xf4cb62),towerMat=mat(0x536b78),flagMat=mat(0xff7048);for(let i=0;i<160;i++){let a=i/160*Math.PI*2;let x=Math.cos(a)*176,z=Math.sin(a)*176;let wall=box(x,2.0,z,7.2,3.8,3.2,wallMat);wall.rotation.y=Math.PI/2-a;let cap=box(x,4.0,z,7.6,.45,3.6,wallCapMat);cap.rotation.y=Math.PI/2-a;if(i%10===0){let tower=box(x,3.0,z,3.8,6,3.8,towerMat);let flag=box(x,6.6,z,1.5,2.2,.2,flagMat);flag.rotation.z=-.2}}
// Six small expandable garden plots, arranged beside the central path
const farms=[];
function buildFarmPlot(f){
  if(f.parts) f.parts.forEach(o=>scene.remove(o)); f.parts=[];
  const w=f.expansionLevel>=2?52:(f.expanded?36:24), d=f.expansionLevel>=2?44:(f.expanded?32:22);
  scene.traverse(o=>{if(o.userData&&o.userData.isIslandDecor&&Math.abs(o.position.x-f.x)<w/2+9&&Math.abs(o.position.z-f.z)<d/2+9)scene.remove(o);});
  const add=(o)=>{scene.add(o);f.parts.push(o)};
  let base=new THREE.Mesh(new THREE.BoxGeometry(w,.34,d),wood);base.position.set(f.x,.12,f.z);add(base);
  let dirt=new THREE.Mesh(new THREE.BoxGeometry(w-.5,.2,d-.5),mat(0x80502c));dirt.position.set(f.x,.39,f.z);add(dirt);
  const railMat=mat(0x9b6538),postMat=mat(0x704326);
  for(const [x,z,sx,sz] of [[f.x,f.z-d/2,w,.28],[f.x-w/2,f.z,.28,d],[f.x+w/2,f.z,.28,d],[f.x-w/4-1.0,f.z+d/2,w/2-2,.28],[f.x+w/4+1.0,f.z+d/2,w/2-2,.28]]){for(const h of [.62,1.42]){let rail=new THREE.Mesh(new THREE.BoxGeometry(sx,.2,sz),railMat);rail.position.set(x,h,z);add(rail)}let length=Math.max(sx,sz),steps=Math.max(2,Math.floor(length/2.7));for(let n=0;n<=steps;n++){let px=x+(sx>sz?(n/steps-.5)*sx:0),pz=z+(sz>=sx?(n/steps-.5)*sz:0);let picket=new THREE.Mesh(new THREE.BoxGeometry(.24,1.65,.24),postMat);picket.position.set(px,1.0,pz);add(picket)}}
  for(let side of [-1,1])for(let t=-1;t<=1;t+=2){let post=box(f.x+side*w/2,1.4,f.z+t*d/2,.55,2.8,.55,postMat);f.parts.push(post)}
  // Open entrance: side posts and a top beam, with no blocking panel.
  for(const gx of [-2.7,2.7]){let gp=new THREE.Mesh(new THREE.BoxGeometry(.42,2.0,.42),postMat);gp.position.set(f.x+gx,1.0,f.z+d/2);add(gp)}
  let arch=new THREE.Mesh(new THREE.BoxGeometry(5.8,.28,.42),railMat);arch.position.set(f.x,2.05,f.z+d/2);add(arch);
  let sign=box(f.x+w/2+1.6,2.0,f.z,2.3,1.5,.28,mat(0x4b7650));add(sign);sign.userData={type:'farmExpand',farm:f};
  f.w=w;f.d=d;
}
for(let i=0;i<6;i++){let side=i%2===0?-1:1,row=Math.floor(i/2),f={x:side*43,z:-42+row*39,unlocked:true,expanded:false,expansionLevel:0,parts:[]};farms.push(f);buildFarmPlot(f)}
// Small decorative flower patches (shared materials keep mobile rendering smooth).
const flowerMats=[mat(0xffd45e),mat(0xff78a8),mat(0x9b8cff),mat(0xffffff)],treeMats=[mat(0x238744),mat(0x347e39),mat(0x4b9b42)];const flowerStemGeo=new THREE.CylinderGeometry(.025,.035,.28,6),flowerBloomGeo=new THREE.SphereGeometry(.11,8,6);
function isFarmClearance(x,z,extra=8){return farms.some(f=>Math.abs(x-f.x)<(f.w||24)/2+extra&&Math.abs(z-f.z)<(f.d||22)/2+extra)}
function isMainPath(x,z){return (Math.abs(x)<9&&z>-125&&z<70)||(Math.abs(z-53)<8&&x>-32&&x<42)}
for(let i=0;i<420;i++){let x=(Math.random()-.5)*360,z=(Math.random()-.5)*360;if(Math.hypot(x,z)>188||isFarmClearance(x,z,10)||isMainPath(x,z))continue;let stem=new THREE.Mesh(flowerStemGeo,leaf);stem.position.set(x,.14,z);stem.userData.isIslandDecor=true;scene.add(stem);let bloom=new THREE.Mesh(flowerBloomGeo,flowerMats[i%flowerMats.length]);bloom.position.set(x,.31,z);bloom.scale.set(1,.7,1);bloom.userData.isIslandDecor=true;scene.add(bloom)}
// Richer, less washed-out scenery: colored grass clearings, low rocks, trees and lanterns.
const groundMats=[mat(0x168b35),mat(0x39ad43),mat(0x779c32),mat(0x858e91),mat(0x248b68),mat(0x4c9f39),mat(0x9baf43),mat(0x2d9d86)];
for(let i=0;i<85;i++){let x=(Math.random()-.5)*350,z=(Math.random()-.5)*350;if(Math.hypot(x,z)>181||isFarmClearance(x,z,12)||isMainPath(x,z))continue;let patch=new THREE.Mesh(new THREE.CircleGeometry(3+Math.random()*5,12),groundMats[i%groundMats.length]);patch.rotation.x=-Math.PI/2;patch.position.set(x,.025,z);patch.userData.isIslandDecor=true;scene.add(patch);if(i%3===0){let trunk=new THREE.Mesh(new THREE.CylinderGeometry(.22,.32,2.1,7),wood);trunk.position.set(x,1.05,z);trunk.userData.isIslandDecor=true;scene.add(trunk);let crown=new THREE.Mesh(new THREE.SphereGeometry(1.35,10,8),treeMats[i%3]);crown.position.set(x,2.65,z);crown.scale.set(1.15,1.05,1.1);crown.castShadow=true;crown.userData.isIslandDecor=true;scene.add(crown)}}
// Landmark scenery: a pond, stone paths, benches, lanterns and small rock gardens in open areas.
const pond=new THREE.Mesh(new THREE.CircleGeometry(10,40),new THREE.MeshStandardMaterial({color:0x2d9eae,roughness:.22,metalness:.18,transparent:true,opacity:.88}));pond.rotation.x=-Math.PI/2;pond.position.set(-92,.045,86);pond.userData.isIslandDecor=true;scene.add(pond);const pondRim=new THREE.Mesh(new THREE.RingGeometry(9.7,11.1,40),mat(0xb9c9a0));pondRim.rotation.x=-Math.PI/2;pondRim.position.set(-92,.08,86);pondRim.userData.isIslandDecor=true;scene.add(pondRim);
for(let i=0;i<16;i++){let a=i/16*Math.PI*2,x=-92+Math.cos(a)*11.5,z=86+Math.sin(a)*11.5;if(isFarmClearance(x,z,12))continue;let rock=new THREE.Mesh(new THREE.DodecahedronGeometry(.7+Math.random()*.55,0),mat(i%2?0x777e7a:0x9b9b8d));rock.position.set(x,.45,z);rock.rotation.set(Math.random(),Math.random(),Math.random());rock.castShadow=true;rock.userData.isIslandDecor=true;scene.add(rock)}
for(const [x,z] of [[-72,12],[72,12],[-82,-95],[82,-95],[-110,10],[110,10]]){if(isFarmClearance(x,z,14))continue;let base=box(x,.35,z,3.8,.35,1.1,wood),seat=box(x,.75,z,3.8,.35,.85,mat(0x9b6239));for(let side of [-1,1])box(x+side*1.55,.38,z,.22,.75,.9,mat(0x68462d));let post=box(x,2.1,z-1.2,.18,3.3,.18,mat(0x493a2b));let lamp=sphere(x,3.9,z-1.2,.42,mat(0xffd98a));let light=new THREE.PointLight(0xffd18a,.5,11);light.position.set(x,3.8,z-1.2);[base,seat,post,lamp,light].forEach(o=>o.userData.isIslandDecor=true);scene.add(base,seat,post,lamp,light)}
for(let i=0;i<7;i++){let x=-145+i*46,z=104+(i%2)*12;if(isFarmClearance(x,z,14)||isMainPath(x,z))continue;let trunk=new THREE.Mesh(new THREE.CylinderGeometry(.35,.55,3.2,8),wood);trunk.position.set(x,1.6,z);trunk.userData.isIslandDecor=true;scene.add(trunk);for(let j=0;j<3;j++){let crown=new THREE.Mesh(new THREE.SphereGeometry(2.2-j*.25,12,9),treeMats[(i+j)%3]);crown.position.set(x+(j-1)*.8,3.4+j*.65,z+(j%2)*.55);crown.castShadow=true;crown.userData.isIslandDecor=true;scene.add(crown)}}
for(let i=0;i<18;i++){let a=i/18*Math.PI*2,x=Math.cos(a)*145,z=Math.sin(a)*145;let glow=new THREE.PointLight(i%2?0xffd98a:0x9be8ff,.45,13);glow.position.set(x,2.8,z);scene.add(glow);let lamp=box(x,2.3,z,.22,2.8,.22,wood);sphere(x,3.8,z,.28,mat(i%2?0xffd66b:0x8beaff))}
// Gentle living-world details: low-cost butterflies and pond ripples.
const butterflyWingsMat=[new THREE.MeshBasicMaterial({color:0xffd36b,side:THREE.DoubleSide}),new THREE.MeshBasicMaterial({color:0x9fe8ff,side:THREE.DoubleSide}),new THREE.MeshBasicMaterial({color:0xffa4d0,side:THREE.DoubleSide})];
const butterflyBodyMat=new THREE.MeshBasicMaterial({color:0x493b32});
const butterflies=[];
for(let bi=0;bi<14;bi++){
  const g=new THREE.Group(),body=new THREE.Mesh(capsuleGeometry(.035,.22,3,5),butterflyBodyMat);body.rotation.x=Math.PI/2;g.add(body);
  const wings=[];for(const side of [-1,1]){const wing=new THREE.Mesh(new THREE.SphereGeometry(.16,8,6),butterflyWingsMat[bi%butterflyWingsMat.length]);wing.scale.set(1.05,.12,1.45);wing.position.set(side*.13,0,0);g.add(wing);wings.push(wing)}
  const a=Math.random()*Math.PI*2,r=35+Math.random()*115;g.position.set(Math.cos(a)*r,1.4+Math.random()*3,Math.sin(a)*r);g.userData={phase:Math.random()*6.28, speed:.35+Math.random()*.35, radius:r, angle:a, wings};g.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false}});scene.add(g);butterflies.push(g);
}
const pondRipples=[];for(let ri=0;ri<3;ri++){const ring=new THREE.Mesh(new THREE.RingGeometry(1,1.16,32),new THREE.MeshBasicMaterial({color:0xc8f4e9,transparent:true,opacity:.22,side:THREE.DoubleSide,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.set(-92,.07+ri*.002,86);ring.userData.phase=ri/3;scene.add(ring);pondRipples.push(ring)}
// Lightweight meadow dressing: instanced grass and tiny flowers, with no extra draw-call per blade.
const meadowGrassMat=new THREE.MeshStandardMaterial({color:0x54a94a,roughness:1,side:THREE.DoubleSide});
const meadowFlowerMats=[new THREE.MeshBasicMaterial({color:0xffe58a}),new THREE.MeshBasicMaterial({color:0xffa6c8}),new THREE.MeshBasicMaterial({color:0xd9c4ff})];
const grassGeo=new THREE.ConeGeometry(.075,.62,4);grassGeo.translate(0,.31,0);
const grassInstances=new THREE.InstancedMesh(grassGeo,meadowGrassMat,420);grassInstances.frustumCulled=false;
const flowerGeo=new THREE.SphereGeometry(.105,6,5);const flowerInstances=meadowFlowerMats.map(m=>{const mesh=new THREE.InstancedMesh(flowerGeo,m,42);mesh.frustumCulled=false;scene.add(mesh);return mesh});
const meadowDummy=new THREE.Object3D(),flowerCounts=[0,0,0];let grassCount=0;
for(let mi=0;mi<140;mi++){const a=Math.random()*Math.PI*2,r=72+Math.random()*145,x=Math.cos(a)*r,z=Math.sin(a)*r;
  if(Math.hypot(x,z)>226)continue;
  if(Math.abs(x)<34&&z>35&&z<82)continue;
  if(farms.some(f=>Math.hypot(x-f.x,z-f.z)<17))continue;
  for(let blade=0;blade<3&&grassCount<420;blade++){meadowDummy.position.set(x+(Math.random()-.5)*1.5,.04,z+(Math.random()-.5)*1.5);meadowDummy.rotation.set(0,Math.random()*Math.PI, (Math.random()-.5)*.22);const sc=.65+Math.random()*.8;meadowDummy.scale.set(sc,sc,sc);meadowDummy.updateMatrix();grassInstances.setMatrixAt(grassCount++,meadowDummy.matrix);}
  if(mi%2===0){const type=Math.floor(Math.random()*3),idx=flowerCounts[type]++;if(idx<42){meadowDummy.position.set(x+(Math.random()-.5)*1.8,.48,z+(Math.random()-.5)*1.8);meadowDummy.scale.setScalar(.7+Math.random()*.75);meadowDummy.rotation.set(0,Math.random()*6.28,0);meadowDummy.updateMatrix();flowerInstances[type].setMatrixAt(idx,meadowDummy.matrix);}}
}
grassInstances.count=grassCount;grassInstances.instanceMatrix.needsUpdate=true;flowerInstances.forEach((m,i)=>{m.count=flowerCounts[i];m.instanceMatrix.needsUpdate=true});scene.add(grassInstances);
// V25 scenic pass: a small grove, layered stones and drifting leaves. Instancing keeps it mobile-friendly.
const groveTrees=[];
const barkMat=new THREE.MeshStandardMaterial({color:0x80502f,roughness:.96});
const leafMats=[new THREE.MeshStandardMaterial({color:0x3f914c,roughness:.92}),new THREE.MeshStandardMaterial({color:0x58a957,roughness:.92}),new THREE.MeshStandardMaterial({color:0x78b95d,roughness:.92})];
const grovePositions=[];
for(let ti=0;ti<34;ti++){
  const a=ti/34*Math.PI*2+(Math.random()-.5)*.16,r=158+Math.random()*65,x=Math.cos(a)*r,z=Math.sin(a)*r;
  if(farms.some(f=>Math.hypot(x-f.x,z-f.z)<25))continue;
  if(Math.abs(x)<20&&z>32&&z<90)continue;
  const g=new THREE.Group();g.position.set(x,0,z);const sc=.78+Math.random()*.55;g.scale.setScalar(sc);
  const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.28,.42,3.3,7),barkMat);trunk.position.y=1.55;g.add(trunk);
  for(let k=0;k<4;k++){const crown=new THREE.Mesh(new THREE.SphereGeometry(1.55-k*.12,9,7),leafMats[(ti+k)%leafMats.length]);crown.position.set((k%2?1:-1)*.72,3.05+(k===3?.8:0),((k===0||k===3)?-.58:.58));crown.scale.set(1.05,.88,1);g.add(crown)}
  g.userData={phase:Math.random()*6.28,amp:.018+Math.random()*.018};g.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false}});scene.add(g);groveTrees.push(g);grovePositions.push([x,z]);
}
const stoneGeo=new THREE.DodecahedronGeometry(1,0),stoneMat=new THREE.MeshStandardMaterial({color:0x87938b,roughness:1});
const stoneInstances=new THREE.InstancedMesh(stoneGeo,stoneMat,92),stoneDummy=new THREE.Object3D();let stoneCount=0;
for(let si=0;si<150&&stoneCount<92;si++){const a=Math.random()*Math.PI*2,r=112+Math.random()*116,x=Math.cos(a)*r,z=Math.sin(a)*r;if(farms.some(f=>Math.hypot(x-f.x,z-f.z)<15))continue;if(Math.abs(x)<32&&z>35&&z<84)continue;stoneDummy.position.set(x,.12,z);stoneDummy.rotation.set(Math.random()*2,Math.random()*6,Math.random()*2);const q=.18+Math.random()*.38;stoneDummy.scale.set(q,q*.55,q*.8);stoneDummy.updateMatrix();stoneInstances.setMatrixAt(stoneCount++,stoneDummy.matrix)}
stoneInstances.count=stoneCount;stoneInstances.instanceMatrix.needsUpdate=true;stoneInstances.frustumCulled=false;scene.add(stoneInstances);
const leafGeo=new THREE.BufferGeometry(),leafPos=new Float32Array(54*3),leafSeeds=[];
for(let li=0;li<54;li++){const t=grovePositions[li%Math.max(1,grovePositions.length)]||[0,0];leafPos[li*3]=t[0]+(Math.random()-.5)*13;leafPos[li*3+1]=1+Math.random()*5;leafPos[li*3+2]=t[1]+(Math.random()-.5)*13;leafSeeds.push({phase:Math.random()*6.28,speed:.35+Math.random()*.65,originX:leafPos[li*3],originZ:leafPos[li*3+2]})}
leafGeo.setAttribute('position',new THREE.BufferAttribute(leafPos,3));const driftingLeaves=new THREE.Points(leafGeo,new THREE.PointsMaterial({color:0xc2e99b,size:.16,transparent:true,opacity:.58,depthWrite:false,sizeAttenuation:true}));driftingLeaves.frustumCulled=false;scene.add(driftingLeaves);

const player=new THREE.Group(),playerArms=[],playerLegs=[],playerHands=[];
const shirt=mat(0x397de0),skin=mat(0xf0c69a),pants=mat(0x263b68),shoe=mat(0x242a32);
const pantsAccent=mat(0x42618a),shoeUpper=mat(0x343e4c);
const torso=new THREE.Mesh(new THREE.CylinderGeometry(.42,.31,.96,16,2),shirt);
torso.position.y=1.35;torso.castShadow=true;torso.receiveShadow=true;player.add(torso);
const headMesh=new THREE.Mesh(new THREE.SphereGeometry(.35,20,16),skin);
headMesh.position.y=2.12;headMesh.scale.set(.96,1.06,.9);headMesh.castShadow=true;headMesh.receiveShadow=true;player.add(headMesh);
const neck=new THREE.Mesh(new THREE.CylinderGeometry(.14,.17,.27,12),skin);
neck.position.y=1.84;player.add(neck);
for(const side of [-1,1]){
 const ear=new THREE.Mesh(new THREE.SphereGeometry(.065,10,8),skin);
 ear.position.set(side*.335,2.11,0);ear.scale.set(.8,1.15,.62);player.add(ear);
}
const mouth=new THREE.Mesh(new THREE.BoxGeometry(.105,.018,.014),mat(0x743f37));
mouth.position.set(0,1.98,.325);player.add(mouth);
const hair=new THREE.Mesh(new THREE.SphereGeometry(.37,20,14,0,Math.PI*2,0,Math.PI/2),mat(0x4a3022));
hair.position.set(0,2.22,-.015);hair.scale.set(1.02,.92,.96);player.add(hair);
const eyeMat=mat(0x242424);
for(const side of [-1,1]){
 const eye=new THREE.Mesh(new THREE.SphereGeometry(.035,10,8),eyeMat);
 eye.position.set(side*.13,2.16,.322);player.add(eye);
 const brow=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,.105,6),mat(0x38251c));
 brow.position.set(side*.13,2.225,.32);brow.rotation.z=side*.12;player.add(brow);
}
const nose=new THREE.Mesh(new THREE.SphereGeometry(.045,10,8),skin);
nose.position.set(0,2.095,.34);nose.scale.set(.8,1,.75);player.add(nose);
const beltDetail=new THREE.Mesh(new THREE.BoxGeometry(.62,.12,.57),mat(0x1e2b3c));
beltDetail.position.set(0,.82,0);player.add(beltDetail);
for(const side of [-1,1]){
 const arm=new THREE.Mesh(new THREE.CylinderGeometry(.12,.145,.78,12,2),shirt);
 playerArms.push(arm);arm.position.set(side*.59,1.38,0);arm.rotation.z=side*.12;arm.castShadow=true;player.add(arm);
 const hand=new THREE.Mesh(new THREE.DodecahedronGeometry(.12,1),skin);
 playerHands.push(hand);hand.position.set(0,-.44,.04);hand.scale.set(.9,1,.82);arm.add(hand);
 const legPivot=new THREE.Group();legPivot.position.set(side*.23,.82,0);playerLegs.push(legPivot);player.add(legPivot);
 const leg=new THREE.Mesh(new THREE.CylinderGeometry(.18,.135,.72,14,2),pants);
 leg.position.y=-.36;leg.castShadow=true;leg.receiveShadow=true;legPivot.add(leg);
 const seam=new THREE.Mesh(new THREE.BoxGeometry(.025,.43,.018),pantsAccent);
 seam.position.set(side*-.105,-.36,.137);legPivot.add(seam);
 const knee=new THREE.Mesh(new THREE.SphereGeometry(.12,12,8),pantsAccent);
 knee.position.set(0,-.39,.12);knee.scale.set(1,.68,.28);legPivot.add(knee);
 const sole=new THREE.Mesh(new THREE.BoxGeometry(.28,.055,.4),shoe);
 sole.position.set(0,-.755,.105);sole.castShadow=true;legPivot.add(sole);
 const foot=new THREE.Mesh(new THREE.SphereGeometry(.17,14,10),shoeUpper);
 foot.position.set(0,-.675,.13);foot.scale.set(1,.62,1.35);foot.castShadow=true;legPivot.add(foot);
}
scene.add(player);
// Layered, matte outfit details keep the explorer's silhouette clean and readable.
const avatarStyle=new THREE.Group();
const avatarMat=(c,r=.94)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:0});
const jacketTrim=avatarMat(0x9bdcff),jacketDark=avatarMat(0x2454a0),shirtLight=avatarMat(0x78b8f5),beltGold=avatarMat(0xf0c65c),hairLight=avatarMat(0x65452e);
function avatarPart(geo,material,x,y,z,sx=1,sy=1,sz=1){const o=new THREE.Mesh(geo,material);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=true;o.receiveShadow=true;avatarStyle.add(o);return o;}
avatarPart(new THREE.BoxGeometry(.035,.61,.025),jacketTrim,0,1.38,.405);
for(const yy of [1.62,1.43,1.24])avatarPart(new THREE.SphereGeometry(.022,8,6),beltGold,.045,yy,.42,.8,.8,.45);
avatarPart(new THREE.BoxGeometry(.18,.09,.04),shirtLight,0,1.86,.23);
avatarPart(new THREE.BoxGeometry(.39,.48,.16),jacketDark,0,1.4,-.39);
avatarPart(new THREE.BoxGeometry(.24,.06,.025),beltGold,0,1.16,-.48);
avatarPart(new THREE.BoxGeometry(.15,.16,.035),beltGold,0,.83,.31);
const avatarCollar=avatarPart(new THREE.TorusGeometry(.18,.035,8,18),jacketTrim,0,1.88,.015,1,1,.82);
avatarCollar.rotation.x=Math.PI/2;
avatarPart(new THREE.SphereGeometry(.11,12,8),hairLight,-.12,2.31,.22,1.2,.62,.65);
avatarPart(new THREE.SphereGeometry(.11,12,8),hairLight,.09,2.33,.22,1.2,.62,.65);
const capeMat=avatarMat(0x385c85);capeMat.side=THREE.DoubleSide;
avatarPart(new THREE.CylinderGeometry(.39,.55,.78,12,1,true,Math.PI/2,Math.PI),capeMat,0,1.27,-.12);
avatarPart(new THREE.BoxGeometry(.26,.08,.08),beltGold,0,1.53,.39);
avatarPart(new THREE.OctahedronGeometry(.045),avatarMat(0x36b8d2,.8),0,1.53,.44);
avatarPart(new THREE.BoxGeometry(.20,.17,.12),jacketDark,.35,.83,.2);
for(let side of [-1,1]){
 avatarPart(new THREE.CylinderGeometry(.14,.15,.12,10),jacketTrim,side*.59,1.04,.015);
 avatarPart(new THREE.SphereGeometry(.014,8,6),avatarMat(0xffffff),side*.13,2.16,.35,1,1,.5);
 avatarPart(new THREE.BoxGeometry(.12,.07,.08),jacketTrim,side*.59,1.05,.015,1,1,1);
}
for(const side of [-1,1]){
 avatarPart(new THREE.SphereGeometry(.035,10,8),beltGold,side*.51,1.66,.145);
}
player.add(avatarStyle);
const playerPickaxe=new THREE.Group();
playerPickaxe.visible=false;
playerPickaxe.position.set(0,0,.1);playerPickaxe.scale.setScalar(.82);
playerPickaxe.rotation.z=-.22;
const pickaxeWood=mat(0x875127),pickaxeGrip=mat(0x4a2d1b),pickaxeSteel=mat(0xb9c7d0),pickaxeEdge=mat(0xe4eef2);
const pickaxeHandle=new THREE.Mesh(new THREE.CylinderGeometry(.045,.06,.82,10),pickaxeWood);
pickaxeHandle.position.y=-.12;pickaxeHandle.castShadow=true;playerPickaxe.add(pickaxeHandle);
const pickaxeGripBand=new THREE.Mesh(new THREE.CylinderGeometry(.061,.061,.17,10),pickaxeGrip);
pickaxeGripBand.position.y=-.08;playerPickaxe.add(pickaxeGripBand);
const pickaxeHead=new THREE.Mesh(new THREE.BoxGeometry(.78,.15,.17),pickaxeSteel);
pickaxeHead.position.set(0,.29,0);pickaxeHead.castShadow=true;playerPickaxe.add(pickaxeHead);
for(const side of [-1,1]){
 const point=new THREE.Mesh(new THREE.ConeGeometry(.105,.28,6),pickaxeEdge);
 point.position.set(side*.48,.29,0);point.rotation.z=side===1?-Math.PI/2:Math.PI/2;point.castShadow=true;playerPickaxe.add(point);
}
const pickaxeCap=new THREE.Mesh(new THREE.CylinderGeometry(.075,.075,.09,10),pickaxeGrip);
pickaxeCap.position.y=-.56;playerPickaxe.add(pickaxeCap);
playerHands[1].add(playerPickaxe);
// Soft contact shadows help characters feel grounded without extra shadow-map cost.
const playerShadow=new THREE.Mesh(new THREE.CircleGeometry(1,24),new THREE.MeshBasicMaterial({color:0x183126,transparent:true,opacity:.22,depthWrite:false}));playerShadow.rotation.x=-Math.PI/2;playerShadow.scale.set(1.05,.72,1);playerShadow.position.y=.025;scene.add(playerShadow);
const SAFE_START={x:-43,y:0,z:-28};player.position.set(SAFE_START.x,SAFE_START.y,SAFE_START.z);
const pet=new THREE.Group();let petFur=mat(0xe8c58a),petDark=mat(0x9c6a45),petEye=mat(0x29221d);let pb=new THREE.Mesh(new THREE.SphereGeometry(.52,24,18),petFur);pb.scale.set(1.25,.8,1);pb.position.y=.48;pb.castShadow=true;pet.add(pb);let ph=new THREE.Mesh(new THREE.SphereGeometry(.34,24,18),petFur);ph.position.set(0,.9,.28);ph.castShadow=true;pet.add(ph);const petEars=[],petLegs=[];for(let side of [-1,1]){let ear=new THREE.Mesh(new THREE.SphereGeometry(.14,16,12),petDark);ear.position.set(side*.25,1.17,.23);ear.scale.set(.8,1.4,.65);pet.add(ear);petEars.push(ear);let eye=new THREE.Mesh(new THREE.SphereGeometry(.045,12,8),petEye);eye.position.set(side*.13,.96,.58);pet.add(eye)}const petTail=new THREE.Mesh(new THREE.SphereGeometry(.16,14,10),petDark);petTail.scale.set(.75,.75,2.1);petTail.position.set(0,.56,-.63);pet.add(petTail);for(const x of [-.3,.3])for(const z of [-.28,.28]){const leg=new THREE.Mesh(new THREE.CylinderGeometry(.095,.12,.38,10),petDark);leg.position.set(x,.19,z);pet.add(leg);petLegs.push(leg)}pet.userData.animParts={body:pb,head:ph,ears:petEars,tail:petTail,legs:petLegs};scene.add(pet);pet.position.set(player.position.x+1,0,player.position.z+1);
const petShadow=new THREE.Mesh(new THREE.CircleGeometry(1,20),new THREE.MeshBasicMaterial({color:0x183126,transparent:true,opacity:.2,depthWrite:false}));petShadow.rotation.x=-Math.PI/2;petShadow.scale.set(.72,.48,1);petShadow.position.y=.022;scene.add(petShadow);
// Central slow egg conveyor leading to the shared service square
const conveyorParts=[];
const conveyorStart=-112, conveyorEnd=47, conveyorLength=conveyorEnd-conveyorStart;
box(0,.55,(conveyorStart+conveyorEnd)/2,4.6,.72,conveyorLength,wood);
box(0,.94,(conveyorStart+conveyorEnd)/2,3.8,.12,mat(0x4a5555));
for(let z=conveyorStart;z<=conveyorEnd;z+=1.35)conveyorParts.push(box(0,1.04,z,3.65,.10,.18,stone));
for(let side of [-1,1])box(side*2.15,1.15,(conveyorStart+conveyorEnd)/2,.22,.85,conveyorLength,gold);
const eggLooks=[{name:'Обычный',color:0xf4e8c7,cost:800,weight:55},{name:'Необычный',color:0x9be2e4,cost:4500,weight:22},{name:'Редкий',color:0x78a9e8,cost:10000,weight:12},{name:'Сверхредкий',color:0x9c78e8,cost:13000,weight:6},{name:'Эпический',color:0xe75bc2,cost:30000,weight:3},{name:'Легендарный',color:0xffb52e,cost:100000,weight:1.3},{name:'Мифический',color:0xc56bff,cost:500000,weight:.5},{name:'Космический',color:0x4e5dff,cost:1200000,weight:.15},{name:'Токсический',color:0x72d34a,cost:3000000,weight:.05}];
function randomEgg(){let weights=eggLooks.map(v=>v.name==='Редкий'?1/12:(v.weight/88)*(11/12));if(Date.now()<(window.eggLuckUntil||0)){weights=weights.map((w,i)=>w*(i>=4?2.4:1));}let total=weights.reduce((a,b)=>a+b,0),roll=Math.random()*total;for(let i=0;i<eggLooks.length;i++){roll-=weights[i];if(roll<=0)return eggLooks[i]}return eggLooks[0]}
function eggTag(e,look){if(e.userData.tag){scene.remove(e.userData.tag);e.userData.tag.material.map.dispose()}const c=document.createElement('canvas');c.width=512;c.height=176;const x=c.getContext('2d');x.fillStyle='rgba(13,28,34,.91)';x.beginPath();x.roundRect(5,5,502,166,22);x.fill();const rarityColors={'Обычный':'#d9e3e5','Необычный':'#75e7ff','Редкий':'#78a9e8','Сверхредкий':'#b28aff','Эпический':'#ff75dc','Легендарный':'#ffd34d','Мифический':'#d69aff','Космический':'#8aa5ff','Токсический':'#9cf06b'};x.textAlign='center';x.font='bold 29px Arial';x.fillStyle=rarityColors[look.name]||'#fff';x.fillText('РЕДКОСТЬ: '+look.name.toUpperCase(),256,58);x.font='bold 27px Arial';x.fillStyle='#ffffff';x.fillText('ЯЙЦО · '+look.cost+' 🪙',256,118);const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false}));sp.scale.set(4.8,1.65,1);sp.position.set(e.position.x,3.75,e.position.z);scene.add(sp);e.userData.tag=sp}
function makeConveyorEgg(look,z){
  const root=new THREE.Group();root.position.set(0,1.93,z);
  const shellMat=new THREE.MeshStandardMaterial({color:look.color,roughness:.34,metalness:.035});
  const rimMat=new THREE.MeshStandardMaterial({color:0xf5e7c7,roughness:.48});
  // Lathed profile: broad lower half and a tapered crown, so every egg stands upright.
  const profile=[new THREE.Vector2(0,-.82),new THREE.Vector2(.27,-.78),new THREE.Vector2(.48,-.59),new THREE.Vector2(.59,-.28),new THREE.Vector2(.61,.02),new THREE.Vector2(.54,.34),new THREE.Vector2(.39,.62),new THREE.Vector2(.20,.82),new THREE.Vector2(0,.91)];
  const shell=new THREE.Mesh(new THREE.LatheGeometry(profile,24),shellMat);shell.castShadow=true;shell.receiveShadow=true;root.add(shell);
  const foot=new THREE.Mesh(new THREE.CylinderGeometry(.34,.38,.10,24),rimMat);foot.position.y=-.79;foot.castShadow=true;root.add(foot);
  const crown=new THREE.Mesh(new THREE.SphereGeometry(.12,12,8),new THREE.MeshStandardMaterial({color:0xffffff,roughness:.25,emissive:look.color,emissiveIntensity:.12}));crown.scale.set(.72,.5,.72);crown.position.y=.83;root.add(crown);
  // Small decorative shell markings make rarities easier to distinguish at a glance.
  const markMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.42,transparent:true,opacity:.78});
  for(let k=0;k<3;k++){const mark=new THREE.Mesh(new THREE.SphereGeometry(.055,8,6),markMat);const a=k*2.094;mark.position.set(Math.cos(a)*.47,.05+((k%2)*.2),Math.sin(a)*.47);mark.scale.set(.8,1.45,.35);root.add(mark);}
  root.userData={type:'egg',cost:look.cost,rarity:look.name};scene.add(root);return root;
}
const eggs=[];for(let i=0;i<8;i++){let look=randomEgg(),e=makeConveyorEgg(look,conveyorStart+4+i*18);eggTag(e,look);eggs.push(e)}
// Shared service square at the end of the conveyor
function stall(x,z,body,roof,title,type){box(x,.7,z,4,1.4,3,body);let r=box(x,1.65,z,4.4,.25,3.4,roof);r.position.y=1.65;label(title,x,z-1.7);let marker=sphere(x,.9,z, .22,gold);marker.visible=false;marker.userData={type:'service',service:type};return marker}
const services=[];
services.push(stall(-21,57,wood,mat(0x9b382c),'КУЗНИЦА','forge'));
services.push(stall(-7,57,mat(0x496b9c),mat(0x8fc7e8),'МАГАЗИН','items'));
services.push(stall(7,57,green,mat(0xe4c45c),'СЕМЕНА','seeds'));
services.push(stall(21,57,mat(0x76513b),gold,'РЫНОК','market'));
// NPCs stand clearly in front of each service counter.
function makeNPC(x,z,shirtColor,serviceType){const g=new THREE.Group(),shirt=mat(shirtColor),hairMat=mat(0x49301f),eye=mat(0x211c19),apron=mat(0xe6d6ad),shoeMat=mat(0x302b2a);const torso=new THREE.Mesh(new THREE.SphereGeometry(.5,22,16),shirt);torso.position.y=1.25;torso.scale.set(1.02,1.12,.62);torso.castShadow=true;torso.receiveShadow=true;g.add(torso);const apronMesh=new THREE.Mesh(new THREE.BoxGeometry(.54,.62,.045),apron);apronMesh.position.set(0,1.12,.265);g.add(apronMesh);const apronPocket=new THREE.Mesh(new THREE.BoxGeometry(.24,.17,.035),mat(0xc8b27f));apronPocket.position.set(0,1.02,.3);g.add(apronPocket);for(const y of [1.27,1.43]){const button=new THREE.Mesh(new THREE.SphereGeometry(.035,8,6),mat(0xf3d275));button.position.set(0,y,.31);g.add(button);}const head=new THREE.Mesh(new THREE.SphereGeometry(.36,24,18),skin);head.position.y=2.05;head.castShadow=true;g.add(head);const nose=new THREE.Mesh(new THREE.SphereGeometry(.055,10,8),skin);nose.position.set(0,2.02,.34);g.add(nose);const mouth=new THREE.Mesh(new THREE.BoxGeometry(.13,.025,.025),mat(0x633b32));mouth.position.set(0,1.91,.345);g.add(mouth);const hair=new THREE.Mesh(new THREE.SphereGeometry(.37,16,10),hairMat);hair.scale.set(1,.48,1);hair.position.set(0,2.29,-.015);g.add(hair);const cap=new THREE.Mesh(new THREE.CylinderGeometry(.28,.34,.12,16),mat(0x344d63));cap.position.y=2.48;g.add(cap);for(const side of [-1,1]){const e=new THREE.Mesh(new THREE.SphereGeometry(.045,10,8),eye);e.position.set(side*.13,2.08,.32);g.add(e);const arm=new THREE.Mesh(new THREE.CylinderGeometry(.12,.15,.78,10),shirt);arm.position.set(side*.58,1.28,0);arm.rotation.z=side*.16;g.add(arm);const hand=new THREE.Mesh(new THREE.SphereGeometry(.13,12,10),skin);hand.position.set(side*.61,.91,.02);g.add(hand);const leg=new THREE.Mesh(new THREE.CylinderGeometry(.13,.17,.68,12),pants);leg.position.set(side*.22,.42,0);g.add(leg);const foot=new THREE.Mesh(new THREE.BoxGeometry(.3,.16,.42),shoeMat);foot.position.set(side*.22,.1,.07);g.add(foot)}g.position.set(x,0,z);g.rotation.y=Math.PI;g.userData={type:"npc",service:serviceType};scene.add(g);return g}
makeNPC(-21,53,0x9b382c,'forge');makeNPC(-7,53,0x496b9c,'items');makeNPC(7,53,0x3e9b46,'seeds');makeNPC(21,53,0x76513b,'market');
// Trash bin beside the service shops: discard the currently selected inventory item.
const trash=box(26,0.8,51,1.1,1.6,1.1,mat(0x59666c));trash.userData={type:'trash'};box(26,1.65,51,1.25,.18,1.2,mat(0x303b40));label('МУСОРКА',26,48.8);
// Mine entrance: walk to the portal and press Action to teleport into a proper underground room.
const caveDark=mat(0x101923),caveStone=mat(0x59636b),torchMat=mat(0xffa52b),oreMats={'Камень':mat(0x727d86),'Уголь':mat(0x303943),'Железо':mat(0xaeb8c2),'Дамасская руда':mat(0x557ec1),'Медь':mat(0xb96b42),'Олово':mat(0xb9c2c8),'Золото':mat(0xf4c542),'Алмаз':mat(0x65e7f2)};
box(38,1.7,79,10,5.8,1.2,caveStone);box(38,1.0,78.2,4.8,3.8,.3,caveDark);box(34.8,3.4,78.9,1.8,1.8,1.4,caveStone);box(41.2,3.4,78.9,1.8,1.8,1.4,caveStone);box(38,4.5,78.9,8.2,1.5,1.5,caveStone);sphere(34.6,2,77.7,.42,torchMat);sphere(41.4,2,77.7,.42,torchMat);label('ВХОД В ШАХТУ',38,75.2);
const minePortal=sphere(38,1.2,77.4,1.05,mat(0x43d9db));minePortal.userData={type:'portal',to:'mine'};
// Large underground chamber with walls, lit crystals, mineable stone boulders and hidden ore pockets.
const caveFloor=box(38,-8.4,104,140,.8,140,mat(0x514b45));caveFloor.castShadow=false;box(38,-3.6,34,140,9,1.4,caveStone);box(38,-3.6,174,140,9,1.4,caveStone);box(-32,-3.6,104,1.4,9,140,caveStone);box(108,-3.6,104,1.4,9,140,caveStone);
for(let i=0;i<8;i++){let x=25+(i%4)*8,z=88+Math.floor(i/4)*24;let crystal=new THREE.Mesh(new THREE.OctahedronGeometry(.75),mat([0x4bd5e8,0x8b7bdf,0x55c98b][i%3]));crystal.position.set(x,-5.7,z);crystal.rotation.y=i;scene.add(crystal);}
// Cave roof, timber supports, stalactites and luminous crystal clusters.
// Убрана сплошная плита над камерой шахты: она перекрывала обзор подземелья.
for(let z of [52,78,104,130,156]){for(let x of [-18,94]){box(x,-4.1,z,.8,7.2,.8,wood);box(x,-.7,z,1.5,.55,1.5,wood)}} // Убраны поперечные балки над проходом шахты
// Убраны низкие шипы/сталактиты, чтобы не мешали камере и движению.
for(let i=0;i<12;i++){let x=12+Math.random()*52,z=78+Math.random()*52;let crystal=new THREE.Mesh(new THREE.OctahedronGeometry(.35+Math.random()*.35),mat([0x39d9e8,0x9a75ff,0x54d69b][i%3]));crystal.position.set(x,-7.2,z);crystal.rotation.set(Math.random(),Math.random(),Math.random());scene.add(crystal)}
// Faceted rock shelves break up the square room walls and make the mine feel like a cavern.
const cavernRockMat=new THREE.MeshStandardMaterial({color:0x50565c,roughness:.98});
for(let i=0;i<36;i++){
  const side=i%4,segment=Math.floor(i/4),rock=new THREE.Mesh(new THREE.DodecahedronGeometry(1.65+Math.random()*1.2,1),cavernRockMat);
  if(side===0){rock.position.set(-28,-7.35,44+segment*14);rock.scale.set(1.2,1.55,1.8);}
  else if(side===1){rock.position.set(104,-7.35,44+segment*14);rock.scale.set(1.2,1.55,1.8);}
  else if(side===2){rock.position.set(-22+segment*14,-7.35,39);rock.scale.set(1.8,1.55,1.2);}
  else{rock.position.set(-22+segment*14,-7.35,169);rock.scale.set(1.8,1.55,1.2);}
  rock.rotation.set(Math.random()*.35,Math.random()*Math.PI,Math.random()*.25);
  rock.castShadow=false;rock.receiveShadow=true;scene.add(rock);
}
for(let [x,z] of [[13,80],[63,80],[13,128],[63,128]]){let lamp=new THREE.PointLight(0x63dff0,1.25,19);lamp.position.set(x,-4.8,z);scene.add(lamp);sphere(x,-4.8,z,.18,torchMat)}
const mineNodes=[];
function makeMineRock(x,z,hiddenKind='Камень'){let rock=sphere(x,-7.7,z,1.15+Math.random()*.35,oreMats[hiddenKind]||oreMats['Камень']);rock.castShadow=false;rock.receiveShadow=false;rock.scale.set(1.2,.9,1);rock.userData={type:'mineRock',hp:1,hiddenKind};mineNodes.push(rock);return rock;}
for(let i=0;i<220;i++){let x=-25+Math.random()*126,z=42+Math.random()*124,roll=Math.random(),kind=roll<.46?'Камень':roll<.67?'Уголь':roll<.82?'Железо':roll<.90?'Медь':roll<.96?'Олово':roll<.985?'Золото':roll<.997?'Алмаз':'Дамасская руда';makeMineRock(x,z,kind)}
const oreVeinColors={'Камень':0x9ca9b5,'Уголь':0x65707a,'Железо':0xc6d4df,'Дамасская руда':0x819dff,'Медь':0xff985b,'Олово':0xe1edf2,'Золото':0xffdf63,'Алмаз':0x75fff1};
const oreVeinGeometry=new THREE.OctahedronGeometry(.19,0),oreVeinMeshes={},oreVeinDummy=new THREE.Object3D();
for(const [kind,color] of Object.entries(oreVeinColors)){
  const count=mineNodes.filter(rock=>rock.userData.hiddenKind===kind).length*3;
  if(!count)continue;
  const material=new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.16,roughness:.38,metalness:.18});
  const veins=new THREE.InstancedMesh(oreVeinGeometry,material,count);veins.count=0;veins.frustumCulled=false;scene.add(veins);oreVeinMeshes[kind]=veins;
}
for(const rock of mineNodes){rock.visible=false;rock.userData.veinSlots=[];
  const veins=oreVeinMeshes[rock.userData.hiddenKind];if(!veins)continue;
  const radius=rock.geometry.parameters.radius||1.2;
  for(let i=0;i<3;i++){
    const angle=i*Math.PI*2/3+Math.random()*.3;
    oreVeinDummy.position.set(rock.position.x+Math.cos(angle)*radius*rock.scale.x*.42,rock.position.y+radius*rock.scale.y*.82,rock.position.z+Math.sin(angle)*radius*rock.scale.z*.42);
    oreVeinDummy.rotation.set(.25,angle,angle*.4);oreVeinDummy.scale.set(.8,1.45,.8);oreVeinDummy.updateMatrix();
    rock.userData.veinSlots.push({mesh:veins,index:veins.count});veins.setMatrixAt(veins.count,oreVeinDummy.matrix);veins.count++;
  }
}
for(const veins of Object.values(oreVeinMeshes)){veins.instanceMatrix.needsUpdate=true;veins.visible=false;}
const mineExit=sphere(38,-7.1,82.5,2.7,mat(0x43d9db));mineExit.userData={type:'portal',to:'surface'};label('ВЫХОД',38,82);
// Underground critters patrol the cave; approaching them triggers a harmless encounter/reward.
const mineMobPalettes=[[0x798c4b,0xc3d39a,0xd7f9a5],[0xa46e52,0xe2ba91,0xffd49c],[0x776aab,0xc9b8ee,0xd9d3ff]];
const mineMobEyes=mat(0xfff1cc),mineMobPupils=mat(0x171820),mineMobClaws=mat(0x413b3d);
const mineMobs=[];
for(let i=0;i<18;i++){
  const family=i%mineMobPalettes.length,[fur,belly,glow]=mineMobPalettes[family],bodyMat=mat(fur),bellyMat=mat(belly),glowMat=mat(glow),g=new THREE.Group();
  const body=new THREE.Mesh(new THREE.SphereGeometry(.55,20,14),bodyMat);body.scale.set(1.22,.78,1.05);body.position.y=.36;body.castShadow=true;g.add(body);
  const chest=new THREE.Mesh(new THREE.SphereGeometry(.37,16,12),bellyMat);chest.scale.set(.86,.82,.4);chest.position.set(0,.29,.43);g.add(chest);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.31,18,14),bodyMat);head.position.set(0,.63,.39);head.castShadow=true;g.add(head);
  const muzzle=new THREE.Mesh(new THREE.SphereGeometry(.16,12,10),bellyMat);muzzle.scale.set(1,.72,.72);muzzle.position.set(0,.52,.67);g.add(muzzle);
  for(const side of [-1,1]){
    const eye=new THREE.Mesh(new THREE.SphereGeometry(.075,10,8),mineMobEyes);eye.position.set(side*.14,.72,.64);g.add(eye);
    const pupil=new THREE.Mesh(new THREE.SphereGeometry(.036,8,6),mineMobPupils);pupil.position.set(side*.14,.72,.7);g.add(pupil);
    const ear=new THREE.Mesh(new THREE.ConeGeometry(.12,.34,8),family===2?glowMat:bodyMat);ear.position.set(side*.22,.95,.32);ear.rotation.z=side*-.22;g.add(ear);
  }
  if(family===0)for(const side of [-1,1]){const horn=new THREE.Mesh(new THREE.ConeGeometry(.08,.27,7),glowMat);horn.position.set(side*.13,1.03,.34);g.add(horn);}
  for(const x of [-.32,.32])for(const z of [-.29,.3]){const leg=new THREE.Mesh(new THREE.CylinderGeometry(.065,.085,.27,8),mineMobClaws);leg.position.set(x,.12,z);g.add(leg);}
  const tail=new THREE.Mesh(new THREE.ConeGeometry(.1,.42,8),bodyMat);tail.position.set(0,.37,-.63);tail.rotation.x=-1.05;g.add(tail);
  for(let spot=0;spot<3;spot++){const mark=new THREE.Mesh(new THREE.SphereGeometry(.055,8,6),glowMat);mark.position.set((spot-1)*.2,.73,-.08);g.add(mark);}
  g.position.set(-20+Math.random()*116,-7.8,48+Math.random()*112);g.userData={type:'mineMob',hp:7,combatCooldown:0};g.visible=false;scene.add(g);mineMobs.push(g);
}
// Twelve larger boss arenas with several distinct silhouettes and colors.
const bosses=[];const bossProjectiles=[];
const bossTypes=[
 {name:'Пушистый слизень',color:0x78d86b,scale:.72,kind:0,hp:36},{name:'Каменный жук',color:0xa38560,scale:.84,kind:1,hp:54},
 {name:'Лесной голем',color:0x4c8b45,scale:1.0,kind:0,hp:90},{name:'Каменный титан',color:0x818b91,scale:1.25,kind:1,hp:120},
 {name:'Лавовый зверь',color:0xd85b32,scale:1.12,kind:2,hp:110},{name:'Кристальный страж',color:0x54b8d5,scale:1.05,kind:3,hp:115},
 {name:'Пустынный скорпион',color:0xc99a42,scale:1.1,kind:4,hp:125},{name:'Лунный волк',color:0x7774b8,scale:1.0,kind:5,hp:180},
 {name:'Грибной великан',color:0xc56a9d,scale:1.18,kind:0,hp:210},{name:'Железный рыцарь',color:0x69757d,scale:1.2,kind:1,hp:240},
 {name:'Грозовой дракон',color:0x5577c8,scale:1.3,kind:2,hp:260},{name:'Ледяной медведь',color:0x8bd5e8,scale:1.25,kind:3,hp:230},
 {name:'Песчаный червь',color:0xb58a52,scale:1.35,kind:4,hp:280},{name:'Теневой страж',color:0x4b3b69,scale:1.4,kind:5,hp:300}
];
function capsuleGeometry(radius,length,capSegments,radialSegments){
 // Совместимая капсула для Three.js r128: профиль строится через LatheGeometry.
 const pts=[], half=Math.max(0,length)/2, steps=Math.max(3,capSegments||6), sides=Math.max(6,radialSegments||12);
 for(let i=steps;i>=0;i--){const a=Math.PI/2+(Math.PI/2)*(i/steps);pts.push(new THREE.Vector2(radius*Math.cos(a),-half-radius*Math.sin(a)));}
 pts.push(new THREE.Vector2(radius,half));
 for(let i=0;i<=steps;i++){const a=(Math.PI/2)*(1-i/steps);pts.push(new THREE.Vector2(radius*Math.cos(a),half+radius*Math.sin(a)));}
 return new THREE.LatheGeometry(pts,sides);
}
function makeBossModel(info,x,z){
 const g=new THREE.Group(),bodyMat=mat(info.color),darkMat=mat(new THREE.Color(info.color).multiplyScalar(.62)),eyeMat=mat(0xffe6a1),sc=info.scale;
 const torso=new THREE.Mesh(new THREE.SphereGeometry(.78,24,16),bodyMat);torso.scale.set(1.08,1.05,.78);torso.position.y=1.48;g.add(torso);
 const chest=new THREE.Mesh(new THREE.BoxGeometry(1.42,.72,.18),darkMat);chest.position.set(0,1.72,.61);g.add(chest);
 const belt=new THREE.Mesh(new THREE.CylinderGeometry(.78,.78,.18,20),darkMat);belt.position.y=.92;g.add(belt);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.59,28,20),bodyMat);head.position.set(0,2.68,.12);g.add(head);
 const muzzle=new THREE.Mesh(new THREE.SphereGeometry(.22,16,12),darkMat);muzzle.scale.set(1,.58,.55);muzzle.position.set(0,2.43,.62);g.add(muzzle);
 const mouth=new THREE.Mesh(new THREE.BoxGeometry(.25,.055,.04),mat(0x261b1b));mouth.position.set(0,2.40,.79);g.add(mouth);
 for(let side of [-1,1]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.105,14,10),eyeMat);eye.position.set(side*.24,2.75,.64);g.add(eye);const brow=new THREE.Mesh(new THREE.BoxGeometry(.28,.09,.09),darkMat);brow.position.set(side*.24,2.91,.65);brow.rotation.z=side*-.16;g.add(brow);const ear=new THREE.Mesh(new THREE.SphereGeometry(.16,12,10),darkMat);ear.position.set(side*.56,2.68,.08);g.add(ear);const shoulder=new THREE.Mesh(new THREE.SphereGeometry(.36,16,12),darkMat);shoulder.position.set(side*.91,1.95,0);g.add(shoulder);const arm=new THREE.Mesh(capsuleGeometry(.19,.88,6,12),bodyMat);arm.position.set(side*1.12,1.35,0);arm.rotation.z=side*-.22;g.add(arm);const hand=new THREE.Mesh(new THREE.SphereGeometry(.23,14,10),darkMat);hand.position.set(side*1.2,.72,.08);g.add(hand);const leg=new THREE.Mesh(capsuleGeometry(.22,.65,6,12),darkMat);leg.position.set(side*.42,.43,0);g.add(leg);const boot=new THREE.Mesh(new THREE.BoxGeometry(.48,.22,.68),darkMat);boot.position.set(side*.42,.12,.16);g.add(boot)}
 if(info.kind===0){for(let side of [-1,1]){let horn=new THREE.Mesh(new THREE.ConeGeometry(.22,.9,8),darkMat);horn.position.set(side*.42,3.35,.05);horn.rotation.z=side*-.3;g.add(horn)}}
 if(info.kind===1||info.kind===3){for(let i=0;i<5;i++){let spike=new THREE.Mesh(new THREE.ConeGeometry(.18,.7,7),darkMat);spike.position.set((i-2)*.34,2.0,-.65);spike.rotation.x=-.6;g.add(spike)}}
 if(info.kind===2){let tail=new THREE.Mesh(new THREE.ConeGeometry(.32,1.6,8),darkMat);tail.position.set(0,1.05,-1.0);tail.rotation.x=-1.0;g.add(tail);}
 if(info.kind===4){for(let side of [-1,1]){let claw=new THREE.Mesh(new THREE.ConeGeometry(.2,.8,8),darkMat);claw.position.set(side*1.25,.45,.25);claw.rotation.z=side*.8;g.add(claw)}}
 if(info.kind===5){let cape=new THREE.Mesh(new THREE.ConeGeometry(1.0,1.9,7),darkMat);cape.position.set(0,1.3,-.55);g.add(cape)}
 // Distinct silhouettes: wings, extra limbs, armor, fins and segmented tails.
 if(info.kind===2){for(let side of [-1,1]){let wing=new THREE.Mesh(new THREE.ConeGeometry(.72,2.1,7),darkMat);wing.position.set(side*1.25,2.05,-.35);wing.rotation.z=side*-.85;wing.rotation.x=-.35;g.add(wing)}}
 if(info.kind===3){for(let side of [-1,1]){let crystal=new THREE.Mesh(new THREE.OctahedronGeometry(.42),mat(0x9bf4ff));crystal.position.set(side*.92,2.55,-.12);g.add(crystal)}}
 if(info.kind===4){for(let j=0;j<3;j++){let leg=new THREE.Mesh(capsuleGeometry(.12,.9,4,8),darkMat);leg.position.set((j-1)*.52,.68,-.5);leg.rotation.z=(j-1)*.48;g.add(leg)}let tail=new THREE.Mesh(new THREE.ConeGeometry(.25,2.1,9),darkMat);tail.position.set(0,1.45,-1.35);tail.rotation.x=-1.05;g.add(tail)}
 if(info.kind===5){let hood=new THREE.Mesh(new THREE.ConeGeometry(.68,.95,9),darkMat);hood.position.set(0,3.35,.02);g.add(hood);let glow=new THREE.Mesh(new THREE.SphereGeometry(.15,12,8),mat(0xc69cff));glow.position.set(0,2.72,.69);g.add(glow)}
 if(info.name.includes('Гриб')){let cap=new THREE.Mesh(new THREE.SphereGeometry(1.15,20,12),mat(0xe98bb9));cap.scale.y=.35;cap.position.y=3.12;g.add(cap);for(let j=0;j<7;j++){let dot=new THREE.Mesh(new THREE.SphereGeometry(.09,8,6),mat(0xffe6f4));dot.position.set(Math.sin(j*6.28/7)*.7,3.28,Math.cos(j*6.28/7)*.7);g.add(dot)}}
 if(info.name.includes('Голубь с токсичным зелёным подарком')){let gift=new THREE.Mesh(new THREE.BoxGeometry(.8,.8,.65),mat(0x24b84a));gift.position.set(0,1.45,-.75);g.add(gift);let ribbon=new THREE.Mesh(new THREE.BoxGeometry(.14,.84,.68),mat(0xd8ff55));ribbon.position.set(0,1.45,-.75);g.add(ribbon);let bow=new THREE.Mesh(new THREE.TorusGeometry(.22,.07,6,12),mat(0xd8ff55));bow.position.set(0,1.92,-.75);g.add(bow)}if(info.name.includes('Дракон')){for(let side of [-1,1]){let horn=new THREE.Mesh(new THREE.ConeGeometry(.18,.95,8),mat(0x273b76));horn.position.set(side*.38,3.35,-.1);horn.rotation.z=side*-.35;g.add(horn)}}
 g.scale.setScalar(sc);g.position.set(x,0,z);g.userData.limbs=[];g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.geometry.type==='CylinderGeometry'&&o.position.y>1.0&&Math.abs(o.position.x)>0.8)g.userData.limbs.push(o)}});scene.add(g);return g;
}
for(let i=0;i<bossTypes.length;i++){let a=Math.random()*Math.PI*2,r=122+Math.random()*42,x=Math.cos(a)*r,z=Math.sin(a)*r;let arena=new THREE.Mesh(new THREE.CylinderGeometry(13,14,.7,32),mat(0x648b55));arena.position.set(x,-.1,z);arena.receiveShadow=true;scene.add(arena);let b=makeBossModel(bossTypes[i],x,z);b.userData={type:'boss',hp:bossTypes[i].hp,maxHp:bossTypes[i].hp,bossName:bossTypes[i].name,ability:i%4,attackCooldown:0,baseY:0,homeX:x,homeZ:z,arena};bosses.push(b);let tag=label(bossTypes[i].name.toUpperCase(),x,z-13);tag.position.y=5.1;b.userData.nameTag=tag}
// Cave bosses guarding rare crystals, including the acid boss that unlocks bronze tools.
for(let i=0;i<4;i++){let info=[{name:'ПОДЗЕМНЫЙ КОЛОСС',color:0x66727d,scale:1.8,kind:1,hp:900},{name:'КРИСТАЛЬНЫЙ ДРАКОН',color:0x55cce0,scale:1.7,kind:3,hp:1100},{name:'ЛАВОВЫЙ ТИТАН',color:0xc94b27,scale:2,kind:2,hp:1400},{name:'КИСЛОТНЫЙ БОСС',color:0x9bd52d,scale:1.75,kind:0,hp:1050}][i],x=[21,55,38,12][i],z=[112,112,91,92][i],b=makeBossModel(info,x,z);b.position.y=-7.7;b.userData={type:'boss',hp:info.hp,maxHp:info.hp,bossName:info.name,ability:i,attackCooldown:0,strikeCooldown:0,baseY:-7.7,mineBoss:true,homeX:x,homeZ:z};bosses.push(b);let tag=label(info.name,x,z-3);tag.position.y=-2.2;b.userData.nameTag=tag}
for(const info of [{name:'РУДНЫЙ ГОЛЕМ',color:0xb47c4b,scale:2.1,kind:1,hp:1800},{name:'КРИСТАЛЬНЫЙ СТРАЖ',color:0x62dce8,scale:1.9,kind:3,hp:2300}]){let x=info.name==='РУДНЫЙ ГОЛЕМ'?-12:88,z=info.name==='РУДНЫЙ ГОЛЕМ'?145:145,b=makeBossModel(info,x,z);b.position.y=-7.7;b.userData={type:'boss',hp:info.hp,maxHp:info.hp,bossName:info.name,ability:5,attackCooldown:0,strikeCooldown:0,baseY:-7.7,mineBoss:true,homeX:x,homeZ:z};bosses.push(b);let tag=label(info.name,x,z-3);tag.position.y=-2.2;b.userData.nameTag=tag}
// Empty reserved districts for future multiplayer farms; no fake farm behind the map.
// Trees removed as requested.
const crops=[];let seedStock=28;const seedStocks={'Морковь':8,'Клубника':6,'Томат':5,'Арбуз':4,'Подсолнух':3,'Виноград':2};let nextSeedRestock=Date.now()+240000;setInterval(()=>{if(Date.now()>=nextSeedRestock){for(const k in seedStocks)seedStocks[k]=Math.min(12,seedStocks[k]+(k==='Морковь'?5:2));seedStock=Object.values(seedStocks).reduce((a,b)=>a+b,0);nextSeedRestock=Date.now()+300000;if(document.getElementById('modal').style.display==='block'&&document.getElementById('mt').textContent==='🌱 Магазин семян')openService('seeds')}},1000);let coins=1200,diamonds=3,petDamage=1,playerHP=100,inventory={'Морковь семена':2,'Клубника семена':2,Яблоко:2,'Уголь':0,'Железо':0,'Дамасская руда':0,'Медь':0,'Олово':0,'Золото':0,'Алмаз':0,'Медный слиток':0,'Оловянный слиток':0,'Железный слиток':0,'Золотой слиток':0,'Бронзовый слиток':0,'Стальной слиток':0,'Дамасский слиток':0,'Каменная кирка':1,'Бронзовая кирка':0,'Железная кирка':0,'Золотая кирка':0,'Стальная кирка':0,'Дамасская кирка':0,'Вкусняшка':0,'Яйцо':0,'Лейка':0,'Удобрение':0,'Спринклер':0};let selected='Морковь семена';let currentTarget=null;let petHP=14,petEnergy=5,petEquipped=true,petCarried=false,activePetName='Щенок',activePetEmoji='🐶',activePetAbility='';const petRoster=[{name:'Щенок',emoji:'🐶',damage:1,hp:14,rarity:'Обычный',uid:'starter'}];const petBeds=[];let wasNight=false;
function updateUI(){document.getElementById('coins').textContent=coins+' · 💎 '+diamonds;let totalPower=petRoster.reduce((sum,p)=>sum+(Number(p.damage)||petDamage)*10+Math.sqrt(Math.max(1,Number(p.hp)||14))*2,0);document.getElementById('powerValue').textContent=totalPower;document.getElementById('hp').textContent=playerHP+'/100';const icons={'Морковь':'🥕','Морковь семена':'🥕','Клубника семена':'🍓','Клубника':'🍓','Яблоко':'🍎','Томат':'🍅','Арбуз':'🍉','Подсолнух':'🌻','Виноград':'🍇','Семена':'🌱','Камень':'🪨','Уголь':'⚫','Железо':'⛓️','Медь':'🟠','Олово':'⚪','Золото':'🟡','Алмаз':'💎','Медный слиток':'🟠','Оловянный слиток':'⚪','Железный слиток':'🔩','Золотой слиток':'🟡','Бронзовый слиток':'🟤','Стальной слиток':'⚙️','Дамасский слиток':'🔷','Аптечка':'🧰','Аптечка питомца':'💚','Редкая вкусняшка':'🍬','Вкусняшка':'🍬','Кокос':'🥥','Малина':'🫐','Черника':'🫐','Драгон фрукт':'🐉','Ананас':'🍍','Сахарный тростник':'🎋','Помело':'🍈','Дыня':'🍈','Манго':'🥭','Абрикос':'🍑','Перец':'🌶️','Тыква':'🎃','Кабачок':'🥒','Конфетное дерево':'🍭','Клубника · Золотые':'✨🍓','Клубника · Сияющие':'🌟🍓','Клубника · Сочные':'💧🍓','Клубника · Кристальные':'💎🍓','Дамасская руда':'🔷','Эссенция':'✨','Кристалл':'🔮','Кристалл босса':'💠','Кирка':'⛏️','Кухня':'🍳','Кровать':'🛏️','Лейка':'🚿','Удобрение':'🧪','Спринклер':'💦','Кристалл мутации':'✨','Стимулятор размера':'📏','Яйцо':'🥚','Фруктовый салат':'🥗','Тропический смузи':'🥤','Арбузная тарелка':'🍉','Сладкий пирог':'🥧'};let entries=Object.entries(inventory).filter(([k,v])=>v>0);if(!entries.some(([k])=>k===selected))selected=entries[0]?.[0]||'Морковь семена';let icon=k=>icons[k]||'📦';document.getElementById('hotbar').innerHTML=entries.slice(0,9).map(([k,v])=>`<button class="${k===selected?'active':''}" data-item="${k}" onclick="selectItem(this.dataset.item)"><span>${icon(k)}</span>${k}<b>×${v}</b></button>`).join('');let bag=document.getElementById('bagBtn');bag.style.display=entries.length>9?'block':'none';document.getElementById('bagPanel').innerHTML='<b>🎒 Инвентарь</b><br>'+entries.map(([k,v])=>`<button onclick="selectItem('${k}')">${icon(k)} ${k} ×${v}</button>`).join('');let fatigue=Math.round((1-petEnergy/5)*100);document.getElementById('petCards').innerHTML=petRoster.map((p,i)=>`<div class="pet-card"><div class="pet-avatar">${p.emoji}</div><div><b>${p.name}${p.name===activePetName?' · выбран':''}</b><div class="pet-stats">❤️ HP: ${p.hp??petHP}<br>⚔️ Урон: ${p.damage??petDamage}<br>⭐ ${p.rarity||'Обычный'}${p.ability?' · ✨ '+p.ability:''}<br>💤 Усталость: ${fatigue}%<br>${p.name===activePetName&&petEquipped?'Экипирован':'В коллекции'}</div></div><button onclick="choosePet(${i})">${p.name===activePetName&&petEquipped?'✓ Активен':'Экипировать'}</button><button onclick="feedPet()">🍎 Покормить</button></div>`).join('');}window.toggleBag=()=>{let e=document.getElementById('bagPanel');e.style.display=e.style.display==='block'?'none':'block'};window.togglePetPanel=()=>{let e=document.getElementById('sidePets');e.classList.toggle('open');document.getElementById('petToggle').textContent=e.classList.contains('open')?'🐾 Питомцы ▴':'🐾 Питомцы ▾'};window.togglePet=()=>{petEquipped=!petEquipped;if(!petEquipped)petCarried=false;pet.visible=petEquipped;updateUI()};window.toggleCarryPet=()=>{petEquipped=true;petCarried=!petCarried;pet.visible=true;updateUI()};window.carryPet=(i)=>{let p=petRoster[i];if(!p)return;if(petCarried&&p.name===activePetName){petCarried=false;pet.visible=true;updateUI();return}window.choosePet(i);petEquipped=true;petCarried=true;pet.visible=true;updateUI()};function rebuildSpeciesPet(p){
 if(pet.userData.speciesGroup){pet.remove(pet.userData.speciesGroup);pet.userData.speciesGroup=null;}
 const g=new THREE.Group(),dark=mat(0x252329),light=mat(0xf5eee2),pink=mat(0xe98e9a),fur=petFur;
 const add=(geo,m,x,y,z,sx=1,sy=1,sz=1,rx=0,rz=0)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.x=rx;o.rotation.z=rz;o.castShadow=true;g.add(o);return o;};
 const e=p.emoji||'🐶',n=(p.name||'').toLowerCase();
 if(['🐦','🕊️','🐦‍⬛','🦆','🦢','🐓'].some(icon=>e.includes(icon))||n.includes('вороб')||n.includes('голуб')||n.includes('чайк')||n.includes('лебед')||n.includes('утк')||n.includes('петух')){const wingMat=fur;add(new THREE.SphereGeometry(.34,18,14),fur,0,.66,0,1.2,.82,1.35);add(new THREE.SphereGeometry(.23,16,12),fur,0,1.02,.22,1,1,.95);for(const x of [-1,1]){const wing=add(new THREE.SphereGeometry(.22,14,10),wingMat,x*.34,.72,-.02,1.5,.34,1.1,0,x*.2);wing.userData.birdWing=true;}add(new THREE.ConeGeometry(.095,.22,8),mat(0xffb33e),0,.98,.48,1,1,1,Math.PI/2);for(let k=-1;k<=1;k++)add(new THREE.ConeGeometry(.09,.32,7),fur,k*.12,.58,-.48,1,1,1,Math.PI/2);for(const x of [-.13,.13])add(new THREE.CylinderGeometry(.025,.03,.24,7),mat(0x9b6540),x,.16,.02);g.userData.birdSpecies=true;}else if(e==='🐼'||n.includes('панд')){add(new THREE.SphereGeometry(.19,16,12),dark,-.16,.94,.52,1,.75,.22);add(new THREE.SphereGeometry(.19,16,12),dark,.16,.94,.52,1,.75,.22);for(const x of [-.25,.25])add(new THREE.SphereGeometry(.16,14,10),dark,x,1.18,.22,1,1,1);}
 else if(e==='🐱'||n.includes('кот')){for(const x of [-.22,.22])add(new THREE.ConeGeometry(.15,.42,12),fur,x,1.25,.25,1,1,1,0,x<0?-.18:.18);add(new THREE.SphereGeometry(.055,10,8),pink,0,.82,.59,1,1,.5);}
 else if(e==='🦊'||n.includes('лис')){add(new THREE.ConeGeometry(.19,.48,14),mat(0xf4eee2),0,.84,.61,1,1,1,Math.PI/2);add(new THREE.SphereGeometry(.24,14,10),mat(0xf2eee6),0,.53,-.78,1.3,1.1,1.5);}
 else if(e==='🐰'||n.includes('крол')){for(const x of [-.16,.16])add(new THREE.SphereGeometry(.105,12,10),light,x,1.42,.22,.85,2.4,.75,x<0?-.1:.1);}
 else if(e==='🐲'||n.includes('дракон')){for(const x of [-.22,.22])add(new THREE.ConeGeometry(.12,.38,10),mat(0x8be56a),x,1.28,.05,1,1,1,0,x<0?-.3:.3);for(const x of [-.42,.42])add(new THREE.ConeGeometry(.28,.65,3),mat(0x48a66a),x,.88,-.08,1,1,1,0,x<0?-.65:.65);}
 else {for(const x of [-.23,.23])add(new THREE.SphereGeometry(.15,12,10),fur,x,1.12,.16,1.05,1.15,.85);}
 // Distinct silhouettes and face details for every species.
 const eyeMat=mat(0x171719), noseMat=mat(0x30252a), inner=mat(0xf0a0a9);
 add(new THREE.SphereGeometry(.052,12,10),eyeMat,-.13,.99,.565,.9,1.1,.55);
 add(new THREE.SphereGeometry(.052,12,10),eyeMat,.13,.99,.565,.9,1.1,.55);
 if(e==='🐼'||n.includes('панд')){
   add(new THREE.SphereGeometry(.105,14,10),noseMat,0,.82,.62,1.2,.7,.65);
   for(const x of [-.31,.31])add(new THREE.SphereGeometry(.13,14,10),dark,x,.51,.28,1,.75,.7);
   add(new THREE.SphereGeometry(.12,12,8),light,0,.59,.52,1.25,.7,.6);
 } else if(e==='🐱'||n.includes('кот')){
   add(new THREE.ConeGeometry(.085,.17,12),pink,0,.82,.62,1,1,1,Math.PI);
   for(const x of [-1,1]){add(new THREE.BoxGeometry(.22,.018,.018),light,x*.27,.79,.55,1,1,1,0,x*.22);add(new THREE.BoxGeometry(.2,.018,.018),light,x*.28,.84,.55,1,1,1,0,-x*.18)}
   add(new THREE.SphereGeometry(.11,12,8),fur,0,.58,-.78,.8,.8,1.8);
 } else if(e==='🦊'||n.includes('лис')){
   add(new THREE.ConeGeometry(.16,.42,12),mat(0xffead0),0,.81,.62,1,1,1,Math.PI/2);
   add(new THREE.ConeGeometry(.21,.62,12),mat(0xf0eee8),0,.54,-.84,1,1,1,Math.PI/2);
   add(new THREE.SphereGeometry(.12,12,8),mat(0x252329),0,.77,.81,1,1,.7);
 } else if(e==='🐰'||n.includes('крол')){
   add(new THREE.SphereGeometry(.09,12,8),pink,0,.82,.61,1,1,.7);
   add(new THREE.BoxGeometry(.1,.12,.04),light,-.055,.68,.59,1,1,1,.08);add(new THREE.BoxGeometry(.1,.12,.04),light,.055,.68,.59,1,1,1,.08);
   add(new THREE.SphereGeometry(.13,12,8),light,0,.48,-.69,1,1,1);
 } else if(e==='🐲'||n.includes('дракон')){
   add(new THREE.ConeGeometry(.12,.28,10),mat(0xffb52e),0,.79,.63,1,1,1,Math.PI/2);
   for(const x of [-.35,.35]){add(new THREE.ConeGeometry(.12,.32,8),mat(0x267d49),x,.56,-.1,1,1,1,0,x*.8);add(new THREE.ConeGeometry(.1,.22,8),mat(0xffb52e),x,.45,-.35,1,1,1,0,x*.5)}
   add(new THREE.ConeGeometry(.13,.35,8),mat(0x3c8d55),0,.98,-.53,1,1,1,Math.PI/2);
 } else {
   add(new THREE.SphereGeometry(.13,12,8),mat(0xf0d4b0),0,.79,.61,1.1,.8,.8);
   for(const x of [-.25,.25])add(new THREE.SphereGeometry(.13,12,8),petDark,x,1.14,.13,1,1.4,.8);
   add(new THREE.SphereGeometry(.105,12,8),noseMat,0,.8,.69,1.1,.8,.8);
   add(new THREE.SphereGeometry(.14,12,8),fur,0,.49,-.72,.9,.9,1.4);
 }
 // Small toes make the feet readable at game-camera distance.
 for(const x of [-.3,.3])for(const z of [-.31,.31])add(new THREE.SphereGeometry(.055,8,6),dark,x,.12,z,1.1,.7,1.25);
 pet.add(g);pet.userData.speciesGroup=g;
}
window.choosePet=(i)=>{let p=petRoster[i];if(!p)return;petCarried=false;petEquipped=true;activePetName=p.name;activePetEmoji=p.emoji;let colors={'🐱':0xf0a34d,'🦊':0xef7838,'🐰':0xf3eee5,'🐼':0xe8e5dc,'🐲':0x53c96d,'🐶':0xdca96c,'🐦':0x4c9fe8,'🕊️':0xf4f5ff,'🐦‍⬛':0x66728c,'🐿️':0xc47a35,'🦎':0x59c96b,'🐟':0x45b8d8,'🐠':0xff9b43,'🦆':0xf0d24e,'🐸':0x58c65a,'🦢':0xf5f7ff,'🦌':0xb98550,'🐗':0x93634a,'🐹':0xd5a36d,'🐀':0x9b9ba8,'🐷':0xf39cae,'🐖':0xe8899d,'🦖':0x4dba70,'🐭':0xb2a3a0,'🦏':0x8c9ca8,'🦒':0xe8b84e,'🐻‍❄️':0xe8f2f4,'🦝':0x8d8c91,'🐢':0x4caa69,'🦍':0x55515b,'🪳':0x9b783d,'🐪':0xc69b58,'🦙':0xf0d7b8,'🐄':0xf1eee8,'🐓':0xc84a3e,'🐍':0x4bbd83,'🐹🦖':0x73a96b};petFur.color.setHex(colors[p.emoji]||0xe8c58a);let accents={'🐱':0xc87938,'🦊':0xa94725,'🐰':0xd6c9bf,'🐼':0x292a30,'🐲':0x267d49,'🐶':0x8d5b39,'🐦':0x2868b0,'🕊️':0xd7dce8,'🐦‍⬛':0x333b50,'🐿️':0x80502e,'🦎':0x287e43,'🐟':0x236e9a,'🐠':0xc65a2d,'🐸':0x287b3c,'🦢':0xdce6f2,'🐷':0xc85f7b,'🐢':0x286a4a,'🐄':0x34343a,'🐓':0x783c34};petDark.color.setHex(accents[p.emoji]||0x8b684d);rebuildSpeciesPet(p);if(pet.userData.giftGroup){pet.remove(pet.userData.giftGroup);pet.userData.giftGroup=null}if(String(p.name).includes('подарком')){let giftGroup=new THREE.Group(),gift=new THREE.Mesh(new THREE.BoxGeometry(.48,.48,.42),mat(0x20c64a));gift.position.set(0,.72,-.34);gift.castShadow=true;let ribbon=new THREE.Mesh(new THREE.BoxGeometry(.1,.5,.44),mat(0xdfff52));ribbon.position.copy(gift.position);giftGroup.add(gift);giftGroup.add(ribbon);pet.add(giftGroup);pet.userData.giftGroup=giftGroup}pet.visible=petEquipped;updateUI()};window.feedPet=()=>{let food=['Яблоко','Морковь','Клубника','Томат','Арбуз','Виноград'].find(k=>(inventory[k]||0)>0);if(food){inventory[food]--;petHP=Math.min(5,petHP+1);petEnergy=Math.min(5,petEnergy+1.25);updateUI()}else say('Нужна еда: яблоко, морковь, клубника или другой урожай')};
// Soft ambient soundtrack and quiet ASMR egg taps (starts after the first user gesture).
let audioCtx=null,musicOn=true,musicNodes=[],musicMaster=null,volumeLevel=.42;function ensureAudio(){if(!audioCtx){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;audioCtx=new AC();const master=audioCtx.createGain();musicMaster=master;master.gain.value=volumeLevel;master.connect(audioCtx.destination);[174.61,220,261.63].forEach((hz,i)=>{const osc=audioCtx.createOscillator(),gain=audioCtx.createGain(),filter=audioCtx.createBiquadFilter();osc.type='sine';osc.frequency.value=hz;gain.gain.value=[.018,.012,.008][i];filter.type='lowpass';filter.frequency.value=520;osc.connect(filter);filter.connect(gain);gain.connect(master);osc.start();musicNodes.push({osc,gain})});}if(audioCtx.state==='suspended')audioCtx.resume();musicNodes.forEach(n=>n.gain.gain.setTargetAtTime(musicOn?[.018,.012,.008][musicNodes.indexOf(n)]:0,audioCtx.currentTime,.5));}window.setVolume=(v)=>{volumeLevel=Math.max(0,Math.min(1,Number(v)/100));document.getElementById('volumeValue').textContent=Math.round(volumeLevel*100)+'%';if(musicMaster)musicMaster.gain.setTargetAtTime(musicOn?volumeLevel:0,audioCtx.currentTime,.08)};window.toggleSettings=()=>document.getElementById('settingsPanel').classList.toggle('open');let graphicsLevel='high';window.setGraphics=(level)=>{graphicsLevel=['high','medium','low'].includes(level)?level:'high';const mobile=matchMedia('(max-width: 800px)').matches;const ratio=graphicsLevel==='high'?(mobile?1.3:1.8):graphicsLevel==='medium'?(mobile?1.15:1.5):(mobile?.85:1.05);renderer.setPixelRatio(Math.min(devicePixelRatio||1,ratio));renderer.shadowMap.enabled=graphicsLevel!=='low';renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.setSize(innerWidth,innerHeight);if(renderer.shadowMap.enabled){sun.shadow.mapSize.set(graphicsLevel==='high'?(mobile?896:1280):640,graphicsLevel==='high'?(mobile?896:1280):640);sun.shadow.needsUpdate=true;}};
window.toggleMusic=()=>{musicOn=!musicOn;ensureAudio();document.getElementById('soundBtn').textContent=musicOn?'♫ Музыка: вкл':'♫ Музыка: выкл';let sm=document.getElementById('settingsMusicBtn');if(sm)sm.textContent=musicOn?'♫ Музыка: выключить':'♫ Музыка: включить';if(audioCtx){if(musicMaster)musicMaster.gain.setTargetAtTime(musicOn?volumeLevel:0,audioCtx.currentTime,.2);musicNodes.forEach((n,i)=>n.gain.gain.setTargetAtTime(musicOn?[.018,.012,.008][i]:0,audioCtx.currentTime,.35))}};function eggASMR(step){ensureAudio();if(!audioCtx)return;const t=audioCtx.currentTime;const osc=audioCtx.createOscillator(),g=audioCtx.createGain(),f=audioCtx.createBiquadFilter();osc.type='triangle';osc.frequency.setValueAtTime(step===3?520:680,t);osc.frequency.exponentialRampToValueAtTime(150,t+.09);f.type='lowpass';f.frequency.value=1800;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.07,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+.13);osc.connect(f);f.connect(g);g.connect(audioCtx.destination);osc.start(t);osc.stop(t+.14);const n=Math.floor(audioCtx.sampleRate*.12),buf=audioCtx.createBuffer(1,n,audioCtx.sampleRate),data=buf.getChannelData(0);for(let i=0;i<n;i++)data[i]=(Math.random()*2-1)*Math.pow(1-i/n,3);const noise=audioCtx.createBufferSource(),ng=audioCtx.createGain(),nf=audioCtx.createBiquadFilter();noise.buffer=buf;nf.type='bandpass';nf.frequency.value=step===3?900:1400;ng.gain.setValueAtTime(.0001,t);ng.gain.exponentialRampToValueAtTime(.035,t+.004);ng.gain.exponentialRampToValueAtTime(.0001,t+.11);noise.connect(nf);nf.connect(ng);ng.connect(audioCtx.destination);noise.start(t);noise.stop(t+.12);}
let hatchTaps=0,hatchReady=false;const hatchPets=[{name:'Котёнок',emoji:'🐱',chance:30},{name:'Лисёнок',emoji:'🦊',chance:25},{name:'Кролик',emoji:'🐰',chance:20},{name:'Панда',emoji:'🐼',chance:15},{name:'Дракончик',emoji:'🐲',chance:2},{name:'Щенок',emoji:'🐶',chance:8}];function rollHatchPet(){const tier=window.currentEggTier||'Обычный';let list=petDefs.filter(p=>p[4]===tier);if(!list.length)list=petDefs.filter(p=>p[4]==='Обычный');const chosen=list[Math.floor(Math.random()*list.length)]||petDefs[0];return {name:chosen[0],emoji:chosen[1],damage:chosen[2],hp:chosen[3],rarity:chosen[4],chance:1/Math.max(1,list.length)}}function openHatch(){if((inventory['Яйцо']||0)<1){say('У тебя нет яиц');return}ensureAudio();hatchTaps=0;hatchReady=false;document.getElementById('hatchEgg').textContent='🥚';document.getElementById('hatchEggWrap').classList.remove('reveal');document.getElementById('hatchText').classList.remove('hatch-info');document.getElementById('hatchCount').classList.remove('hatch-info');document.getElementById('hatchLuck').classList.remove('hatch-info');document.getElementById('eggCracks').className='';document.getElementById('hatchPet').textContent='';document.getElementById('hatchText').textContent='Нажимай на яйцо!';document.getElementById('hatchCount').textContent='Тапы: 0/3';document.getElementById('hatchLuck').textContent='';document.getElementById('hatchClose').style.display='none';document.getElementById('hatchOverlay').classList.add('show')}window.closeHatch=(e)=>{if(e)e.stopPropagation();if(!hatchReady)return;document.getElementById('hatchOverlay').classList.remove('show');updateUI()};window.tapHatch=(e)=>{if(hatchReady||e.target.id==='hatchClose'||e.target.closest('#hatchClose'))return;if(e.target.closest('#hatchCard')&&e.target.id!=='hatchEgg'&&!e.target.closest('#hatchEggWrap'))return;hatchTaps++;eggASMR(hatchTaps);let egg=document.getElementById('hatchEgg'),cracks=document.getElementById('eggCracks');egg.classList.remove('hit');void egg.offsetWidth;egg.classList.add('hit');cracks.className=hatchTaps===1?'level1':hatchTaps>=2?'level2':'';document.getElementById('hatchCount').textContent='Треснуло: '+Math.min(hatchTaps,3)+'/3';if(hatchTaps>=3){hatchReady=true;inventory['Яйцо']=Math.max(0,(inventory['Яйцо']||0)-1);let found=rollHatchPet();petRoster.push({...found,uid:'pet_'+Date.now()+'_'+petRoster.length,stored:true});let added=true;petEnergy=5;let colors={'🐱':0xe9a45e,'🦊':0xd66a32,'🐰':0xe9e5dc,'🐼':0xddd9d0,'🐲':0x54a95a,'🐶':0xe8c58a};document.getElementById('hatchEggWrap').classList.add('reveal');document.getElementById('hatchText').classList.add('hatch-info');document.getElementById('hatchCount').classList.add('hatch-info');document.getElementById('hatchLuck').classList.add('hatch-info');document.getElementById('hatchPet').textContent=found.emoji;document.getElementById('hatchText').textContent='🎉 Тебе выпал '+found.name+'!';document.getElementById('hatchCount').textContent='Питомец добавлен в инвентарь питомцев — выбери его в меню 🐾';document.getElementById('hatchLuck').textContent='Редкость: '+(found.rarity||window.currentEggTier||'Обычный')+' · шанс: 1 из '+Math.max(1,Math.round(1/Math.max(.000001,found.chance||1)));document.getElementById('hatchClose').style.display='block';updateUI()}};
window.selectItem=(k)=>{selected=k;if(k==='Яйцо'){openHatch();return}updateUI()};
function modal(title,html){document.getElementById('mt').textContent=title;document.getElementById('mb').innerHTML=html;document.getElementById('modal').style.display='block'}window.closeModal=()=>document.getElementById('modal').style.display='none';
function near(o,d=3.5){return player.position.distanceTo(o.position)<d}
window.__petWorldFindTargetImpl=function(){let best=null,dist=999;const add=(o,hint,act)=>{let d=player.position.distanceTo(o.position);if(d<dist&&d<(o.userData.type==='portal'?6:4.8)){best={o,hint,act};dist=d}};scene.traverse(o=>{if(['ore','egg','boss','portal','mineRock','mineMob','farmExpand','trash','npc'].includes(o.userData.type))add(o,o.userData.type==='ore'?'Добыть: '+o.userData.kind:o.userData.type==='egg'?'Яйцо '+(o.userData.rarity||'')+' — '+o.userData.cost+' монет':o.userData.type==='boss'?'Питомец атакует босса автоматически':o.userData.type==='portal'?(o.userData.to==='mine'?'Войти в шахту':o.userData.to==='star'?(starWorldUnlocked?'Портал в Звёздный мир':'Портал в Звёздный мир · нужен кристальный ключ'):'Выйти из шахты'):o.userData.type==='mineRock'?'Зажми, чтобы добывать киркой · шахта' :o.userData.type==='trash'?'Выбросить выбранный предмет':o.userData.type==='npc'?'Поговорить с продавцом':'Подойти к пещерному мобу',()=>{if(o.userData.type==='farmExpand'){let f=o.userData.farm;{const cost=f.expansionLevel>=2?Infinity:(f.expanded?15000:4500);if(f.expansionLevel>=2){say('Ферма уже максимального размера')}else if(coins>=cost){coins-=cost;f.expanded=true;f.expansionLevel=(f.expansionLevel||0)+1;buildFarmPlot(f);say(f.expansionLevel===1?'Ферма расширена!':'Ферма расширена до максимума!');updateUI()}else say('Нужно '+cost+' монет для расширения')}}else if(o.userData.type==='npc'){openService(o.userData.service)}else if(o.userData.type==='trash'){if(selected&&(inventory[selected]||0)>0){if(confirm('Выбросить '+selected+' ×'+inventory[selected]+'?')){inventory[selected]=0;updateUI();say('Предмет выброшен')}else say('Отмена')}else say('Выбери предмет в инвентаре')}else interact(o)})});for(const c of crops){let d=player.position.distanceTo(c.mesh.position);if(d<5&&d<dist){dist=d;best={hint:'Осмотреть '+c.kind,act:()=>window.inspectCrop(c)}}}services.forEach(o=>{let d=player.position.distanceTo(o.position);if(d<9&&d<dist){dist=d;best={hint:({forge:'Кузница — поговорить с кузнецом',items:'Магазин предметов',seeds:'Магазин семян — поговорить с продавцом',market:'Рынок — поговорить с торговцем'})[o.userData.service],act:()=>openService(o.userData.service)}}});crops.forEach(c=>{let d=player.position.distanceTo(c.mesh.position);if(d<3&&d<dist){dist=d;best={hint:c.ready?'Собрать урожай':'Растёт: '+Math.ceil(Math.max(0,c.growthSeconds-(performance.now()-c.time)/1000))+' сек. осталось',act:()=>{if(c.ready){let fruitQty=Math.max(1,Math.floor((c.fruitCount||1)*Math.max(1,c.sizeMultiplier||1)*(c.mutation==='Большой'?1.35:1)));let fruitMutation=rollFruitMutationV40();if(fruitMutation){let specialName=c.kind+' · '+fruitMutation[0];inventory[specialName]=(inventory[specialName]||0)+fruitQty;inventory[c.kind]=(inventory[c.kind]||0)+Math.max(0,fruitQty-1);say('Мутация плодов: '+fruitMutation[0]+'!')}else inventory[c.kind]=(inventory[c.kind]||0)+fruitQty;if(c.mutation&&c.mutation!=='Обычное')say('Урожай с мутацией: '+c.mutation);scene.remove(c.mesh);if(c.tag)scene.remove(c.tag);crops.splice(crops.indexOf(c),1);updateUI()}else say('Ещё не созрело')}}}});for(const c of crops){if(!c.ready||!c.fruitMeshes)continue;for(let i=c.fruitMeshes.length-1;i>=0;i--){const f=c.fruitMeshes[i];if(!f||!f.parent)continue;const wp=new THREE.Vector3();f.getWorldPosition(wp);const d=player.position.distanceTo(wp);if(d<3.6&&d<dist){dist=d;best={hint:'🍎 Собрать '+c.kind,act:()=>{const fruitMutation=rollFruitMutationV40();if(fruitMutation){const mutatedFruit=c.kind+' · '+fruitMutation[0];inventory[mutatedFruit]=(inventory[mutatedFruit]||0)+1;say('Мутация плодов: '+fruitMutation[0]+'!')}else inventory[c.kind]=(inventory[c.kind]||0)+1;c.mesh.remove(f);c.fruitMeshes.splice(c.fruitMeshes.indexOf(f),1);updateUI();say('Собрано: '+c.kind+' ×1');if(c.fruitMeshes.length===0){scene.remove(c.mesh);if(c.tag)scene.remove(c.tag);const ix=crops.indexOf(c);if(ix>=0)crops.splice(ix,1);}}};}}}if(dist<9){currentTarget=best}else currentTarget=null}
window.findTarget=findTarget;
let toastTimer=0;function say(t,duration=2300){const el=document.getElementById('toast');if(!el)return;el.textContent=String(t);el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),duration);}
function teleportMine(to){if(to==='mine'){currentWorld='mine';player.position.set(38,-7.7,80);say('Ты в шахте! Ломай камни — за ними спрятаны руды.')}else if(to==='star'){currentWorld='star';secondWorldGroup.visible=true;player.position.set(480,0,454);say('Добро пожаловать на Звёздные острова! Собирай кристаллы и остерегайся хранителя.')}else{const leavingStar=currentWorld==='star';if(leavingStar)secondWorldGroup.visible=false;currentWorld='surface';player.position.set(leavingStar?82:38,0,leavingStar?91:71);say('Ты вернулся на остров.')}for(const b of bosses){const inWorld=bossWorldOf(b)===currentWorld;b.visible=inWorld;if(b.userData.nameTag)b.userData.nameTag.visible=inWorld;if(b.userData.arena)b.userData.arena.visible=inWorld;}for(const rock of mineNodes)rock.visible=currentWorld==='mine';for(const mob of mineMobs)mob.visible=currentWorld==='mine';for(const veins of Object.values(oreVeinMeshes))veins.visible=currentWorld==='mine';pet.position.set(player.position.x+1,player.position.y,player.position.z+1);}
const teleportMineBeforeWaterV1=teleportMine;
teleportMine=function(to){const surfaceRespawn=to==='surface'&&currentWorld==='surface'&&Date.now()-(Number(window.lastBossContactAtV1)||0)<1500;const result=teleportMineBeforeWaterV1(to);water.visible=currentWorld!=='mine';for(const boss of bosses)if(boss.userData.scenery)boss.userData.scenery.visible=!!boss.parent&&bossWorldOf(boss)===currentWorld;if(surfaceRespawn){petRoster.forEach(function(record){record.xp=(Number(record.xp)||0)+1;});updateUI();say('После боя каждый питомец получил +1 XP.');}return result;};
function oreCry(kind){try{let C=window.AudioContext||window.webkitAudioContext;if(!C)return;let a=window.__oreAudio||(window.__oreAudio=new C()),osc=a.createOscillator(),gain=a.createGain();let tones={'Камень':170,'Уголь':240,'Железо':390,'Медь':330,'Олово':420,'Золото':520,'Алмаз':760,'Дамасская руда':620};osc.frequency.value=tones[kind]||300;osc.type='triangle';gain.gain.setValueAtTime(.055,a.currentTime);gain.gain.exponentialRampToValueAtTime(.001,a.currentTime+.18);osc.connect(gain);gain.connect(a.destination);osc.start();osc.stop(a.currentTime+.19)}catch(e){}}
function mineDurationFor(kind){let base={'Камень':16000,'Уголь':22000,'Медь':30000,'Олово':32000,'Железо':44000,'Золото':62000,'Алмаз':85000,'Дамасская руда':115000}[kind]||16000;let tier=['Каменная кирка','Бронзовая кирка','Железная кирка','Золотая кирка','Стальная кирка','Дамасская кирка'].findIndex(k=>(inventory[k]||0)>0);return Math.round(base*Math.pow(.88,Math.max(0,tier)))}
function breakMineRock(o){
 if(!o||!o.parent||o.userData.type!=='mineRock')return;
 const u=o.userData,kind=u.hiddenKind||'Камень';
 const pickaxeOrder=['Каменная кирка','Медная кирка','Бронзовая кирка','Железная кирка','Золотая кирка','Стальная кирка','Дамасская кирка','Алмазная кирка'];
 const tier=pickaxeOrder.reduce((best,name,index)=>(inventory[name]||0)>0?Math.max(best,index):best,-1);
 const required={'Камень':0,'Уголь':0,'Медь':0,'Олово':0,'Железо':2,'Золото':3,'Алмаз':4,'Дамасская руда':5}[kind]??0;
 if(tier<required){say('Для этой руды нужна '+(pickaxeOrder[required]||'улучшенная кирка'));return}
 oreCry(kind);u.hp=0;
 if(kind==='Камень'){
  const stoneGain=5+(Date.now()<activeWeatherUntil?activeWeatherBonus.stone:0);
  inventory['Камень']=(inventory['Камень']||0)+stoneGain;say('Камень добыт: +'+stoneGain);
 }else{
  inventory['Камень']=(inventory['Камень']||0)+2;
  const nug=sphere(o.position.x,-7.1,o.position.z,.48,oreMats[kind]);
  nug.userData={type:'ore',kind};mineNodes.push(nug);say('Найдена руда: '+kind);
 }
 if(u.veinSlots){
  oreVeinDummy.position.set(0,0,0);oreVeinDummy.rotation.set(0,0,0);oreVeinDummy.scale.setScalar(0);oreVeinDummy.updateMatrix();
  for(const slot of u.veinSlots){slot.mesh.setMatrixAt(slot.index,oreVeinDummy.matrix);slot.mesh.instanceMatrix.needsUpdate=true}
 }
 scene.remove(o);mineNodes.splice(mineNodes.indexOf(o),1);updateUI();
}
window.findTarget=window.findTarget||function(){return null};
window.doCurrentInteraction=()=>{window.findTarget();if(currentTarget&&currentTarget.act)currentTarget.act()};
function interact(o){let u=o.userData;if(u.type==='ore'){inventory[u.kind]=(inventory[u.kind]||0)+1;if(o.parent)o.parent.remove(o);const oreIndex=mineNodes.indexOf(o);if(oreIndex>=0)mineNodes.splice(oreIndex,1);say('Добыто: '+u.kind);updateUI()}else if(u.type==='egg'){if(coins>=u.cost){coins-=u.cost;inventory['Яйцо']++;window.currentEggTier=u.rarity||'Обычный';selected='Яйцо';scene.remove(o);if(u.tag)scene.remove(u.tag);say('Яйцо куплено! Нажми на яйцо в инвентаре, чтобы открыть.');updateUI()}else say('Не хватает монет')}else if(u.type==='portal'){if(u.to==='star'&&!starWorldUnlocked){if((inventory['Кристалл босса']||0)<1||(inventory['Кристалл']||0)<5){say('Портал требует 1 кристалл босса и 5 обычных кристаллов. Победи босса и собери кристаллы в шахте.');return}inventory['Кристалл босса']--;inventory['Кристалл']-=5;starWorldUnlocked=true;starGateLabel.userData.setText('ПОРТАЛ ОТКРЫТ\nВХОД БЕСПЛАТНЫЙ');try{localStorage.setItem('petWorldStarGateV1','true')}catch(e){console.warn('Portal progress could not be saved.',e)}updateUI()}teleportMine(u.to)}else if(u.type==='mineRock'){say('Зажми на камне, чтобы добывать киркой')}else if(u.type==='mineMob'){u.hp--;say('Питомец прогнал пещерного моба!');if(u.hp<=0){scene.remove(o);inventory['Камень']=(inventory['Камень']||0)+1;updateUI()}}else if(u.type==='boss'){say('Подойди поближе — питомец сам атакует босса.')}}

let planting=false,lastPlantAt=0;
const farmRaycaster=new THREE.Raycaster(),farmNdc=new THREE.Vector2(),farmPlane=new THREE.Plane(new THREE.Vector3(0,1,0),-.5);
function plantOnFarm(screenX,screenY){
 if(selected==='Яйцо'){openHatch();return true}
 if(!selected||!selected.endsWith(' семена'))return false;
 if(planting||Date.now()-lastPlantAt<360)return true;
 const seedKey=selected;if((inventory[seedKey]||0)<1){say('Выбери семена внизу');return true;}
 if(typeof screenX!=='number'||typeof screenY!=='number')return false;
 farmNdc.set((screenX/innerWidth)*2-1,-(screenY/innerHeight)*2+1);farmRaycaster.setFromCamera(farmNdc,camera);
 const hit=new THREE.Vector3();if(!farmRaycaster.ray.intersectPlane(farmPlane,hit))return false;
 const f=farms.find(q=>q.w&&q.d&&(!q.world||q.world===currentWorld)&&Math.abs(hit.x-q.x)<q.w/2-1.0&&Math.abs(hit.z-q.z)<q.d/2-1.0);
 if(!f||player.position.distanceTo(new THREE.Vector3(f.x,player.position.y,f.z))>27)return false;
 if(f.ownerId==='other'){say('Это участок другого игрока. Сажать можно только на своём участке.');return true;}
 planting=true;lastPlantAt=Date.now();setTimeout(()=>planting=false,280);
 const cropKey=selected.replace(' семена',''),cols=5,rows=4,cellW=(f.w-3)/cols,cellD=(f.d-3)/rows;
 let chosen=null,best=Infinity;
 for(let rz=0;rz<rows;rz++)for(let cx=0;cx<cols;cx++){
  const slot=rz*cols+cx;if(crops.some(c=>c.farm===f&&c.slot===slot))continue;
  const x=f.x+(cx-(cols-1)/2)*cellW,z=f.z+(rz-(rows-1)/2)*cellD,d=(x-hit.x)**2+(z-hit.z)**2;
  if(d<best){best=d;chosen={x,z,slot}}
 }
 if(!chosen){say('На ферме нет свободного места');return true;}
 const x=chosen.x,z=chosen.z,plant=new THREE.Group(),cropKind=cropKey;
 const cropInfo=(cropCatalog||[]).find(q=>q[0]===cropKind)||[cropKind,'🌱',500,1];
 const fruitColors={'Морковь':0xf18a27,'Клубника':0xe93655,'Малина':0xd92d75,'Черника':0x394db5,'Кокос':0x9b7049,'Драгон фрукт':0xe74791,'Ананас':0xd5a62b,'Виноград':0x7650b8,'Конфетное дерево':0xff76c9,'Сахарный тростник':0x65b95a,'Помело':0x9bc65b,'Арбуз':0x369c55,'Дыня':0xe6a34a,'Манго':0xf39b28,'Абрикос':0xf39b68,'Перец':0xd94a36,'Тыква':0xe87824,'Кабачок':0x5d9c4a};
 const fruitColor=fruitColors[cropKind]||0xf1a64a;
 const stem=new THREE.Mesh(new THREE.CylinderGeometry(.07,.12,1.05,10),leaf);stem.position.y=.52;plant.add(stem);
 const bushy=['Клубника','Малина','Черника','Виноград','Перец','Кабачок'].includes(cropKind);
 for(const side of [-1,1]){const lf=new THREE.Mesh(new THREE.SphereGeometry(.28,12,10),dark);lf.scale.set(1.45,.32,.78);lf.position.set(side*.27,.72,0);plant.add(lf)}
 const fruitCountBase=({'Морковь':1,'Клубника':5,'Малина':6,'Черника':7,'Кокос':2,'Драгон фрукт':2,'Ананас':1,'Виноград':8,'Конфетное дерево':4,'Сахарный тростник':3,'Помело':2,'Арбуз':1,'Дыня':2,'Манго':3,'Абрикос':4,'Перец':4,'Тыква':1,'Кабачок':2})[cropKind]||2;
 const fruitMeshes=[];for(let j=0;j<fruitCountBase;j++){let a=j*2.399,rad=bushy?.34:.22,fruitGeo=cropKind==='Морковь'?new THREE.ConeGeometry(.17,.72,10):new THREE.SphereGeometry(cropKind==='Арбуз'||cropKind==='Тыква'?.34:.19,12,10),fruit=new THREE.Mesh(fruitGeo,mat(fruitColor));fruit.position.set(Math.cos(a)*rad,cropKind==='Морковь'?.34:.88+(j%3)*.13,Math.sin(a)*rad);if(cropKind==='Морковь'){fruit.rotation.x=Math.PI;fruit.scale.set(.9,1.05,.9);}if(cropKind==='Ананас')fruit.scale.set(.8,1.8,.8);plant.add(fruit);fruitMeshes.push(fruit)}
 if(cropKind==='Кокос'||cropKind==='Драгон фрукт'||cropKind==='Манго'){let crown=new THREE.Mesh(new THREE.ConeGeometry(.38,.7,8),leaf);crown.position.y=1.35;plant.add(crown)}
 plant.position.set(x,.5,z);plant.scale.set(.015,.015,.015);scene.add(plant);
 // Geometric size roll: no hard cap, but every additional size tier is rarer.
 let sizeLevel=0;while(sizeLevel<18&&Math.random()<(sizeLevel===0?.34:Math.max(.008,.20/(1+sizeLevel*.72))))sizeLevel++;
 let sizeMultiplier=Math.pow(1.24,sizeLevel),growthSeconds=22+Math.min(360,sizeLevel*8);
 let crop={mesh:plant,time:performance.now(),kind:cropKind,ready:false,farm:f,slot:chosen.slot,sizeMultiplier,growthSeconds,fruitCount:fruitCountBase,baseFruitCount:fruitCountBase,fruitMeshes,mass:sizeMultiplier,rarity:cropRarities[cropKind]||'Обычный',growthParts:{stem:plant.children[0],leaves:plant.children.slice(1,3),fruits:fruitMeshes.map(m=>({mesh:m,base:m.scale.clone()}))}};
 crop.tag=makeCropTag(crop);crops.push(crop);updateUI();return true;
}
function makeCropTag(c){const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=300;const ctx=canvas.getContext('2d');const tex=new THREE.CanvasTexture(canvas);tex.minFilter=THREE.LinearMipmapLinearFilter;tex.magFilter=THREE.LinearFilter;tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false}));sprite.scale.set(4.2,1.22,1);sprite.position.set(c.mesh.position.x,c.mesh.position.y+2,c.mesh.position.z);scene.add(sprite);c.tag=sprite;c.tagCanvas=canvas;c.tagCtx=ctx;c.tagTex=tex;return sprite}
function refreshCropTag(c,now){if(c.lastTagAt&&now-c.lastTagAt<400)return;c.lastTagAt=now;let elapsed=(now-c.time)/(1000*c.growthSeconds/((Date.now()<activeWeatherUntil?activeWeatherBonus.growth:1)));let remaining=Math.max(0,Math.ceil(c.growthSeconds*(1-Math.min(1,elapsed))));let status=elapsed>=1?'ГОТОВО К СБОРУ':('Рост: '+remaining+' сек.');let ctx=c.tagCtx;if(!ctx)return;ctx.clearRect(0,0,1024,300);ctx.fillStyle='rgba(20,35,22,.86)';if(ctx.roundRect){ctx.beginPath();ctx.roundRect(16,16,992,268,40);ctx.fill()}else ctx.fillRect(16,16,992,268);ctx.textAlign='center';ctx.fillStyle='#fff';ctx.font='bold 68px Arial';ctx.fillText(c.kind,512,100,940);ctx.font='bold 54px Arial';ctx.fillStyle=elapsed>=1?'#aaff8a':'#ffe6a3';ctx.fillText(status,512,182,940);ctx.fillStyle='#c9e8c1';ctx.font='48px Arial';ctx.fillText('Размер ×'+c.sizeMultiplier.toFixed(2)+' · '+(c.mutation||'Обычное'),512,248,940);c.tag.position.set(c.mesh.position.x,c.mesh.position.y+2.25*c.sizeMultiplier,c.mesh.position.z);c.tag.scale.set(4.2*Math.min(2,c.sizeMultiplier),1.22*Math.min(2,c.sizeMultiplier),1);c.tagTex.needsUpdate=true}
window.inspectCrop=function(c){if(!c)return;let elapsed=(performance.now()-c.time)/(1000*c.growthSeconds);let left=Math.max(0,Math.ceil(c.growthSeconds*(1-Math.min(1,elapsed))));say(c.kind+' · '+(c.ready?'Готово к сбору':'Осталось '+left+' сек.')+' · размер ×'+c.sizeMultiplier.toFixed(2));};

function openService(type){
 if(type==='seeds'){modal('🌱 Магазин семян',`<p>Общий запас: <b>${seedStock}</b></p><p class="small">Ресток каждые 4 минуты</p><div class="shop-grid"><div class="shop-item"><span class="pic">🥕</span><b>Морковь</b><p>В наличии: ${seedStocks['Морковь']}</p><p>Быстро растёт</p><button onclick="buySeedType('Морковь',220)">Купить · 220</button></div><div class="shop-item"><span class="pic">🍓</span><b>Клубника</b><p>В наличии: ${seedStocks['Клубника']}</p><p>Средний рост</p><button onclick="buySeedType('Клубника',360)">Купить · 360</button></div><div class="shop-item"><span class="pic">🍅</span><b>Томат</b><p>В наличии: ${seedStocks['Томат']}</p><p>Несколько плодов</p><button onclick="buySeedType('Томат',520)">Купить · 520</button></div><div class="shop-item"><span class="pic">🍉</span><b>Арбуз</b><p>В наличии: ${seedStocks['Арбуз']}</p><p>Крупный урожай</p><button onclick="buySeedType('Арбуз',900)">Купить · 900</button></div><div class="shop-item"><span class="pic">🌻</span><b>Подсолнух</b><p>В наличии: ${seedStocks['Подсолнух']}</p><p>Редкое растение</p><button onclick="buySeedType('Подсолнух',1200)">Купить · 1200</button></div><div class="shop-item"><span class="pic">🍇</span><b>Виноград</b><p>В наличии: ${seedStocks['Виноград']}</p><p>Редкий урожай</p><button onclick="buySeedType('Виноград',1600)">Купить · 1600</button></div></div>`)}
 if(type==='items'){shop();return}
 if(type==='forge'){modal('🔥 Кузница и печь',`<p>Камень: ${inventory['Камень']||0} · Уголь: ${inventory['Уголь']||0} · Медь: ${inventory['Медь']||0} · Олово: ${inventory['Олово']||0} · Железо: ${inventory['Железо']||0} · Золото: ${inventory['Золото']||0}</p><p class="small">Обмен камня: 25 → 1 уголь · 35 → 1 медь · 40 → 1 олово · 55 → 1 железо · 85 → 1 золото · 180 → 1 алмаз</p><button onclick="tradeOre('Уголь',25)">Купить уголь за камень</button><button onclick="tradeOre('Медь',35)">Купить медь за камень</button><button onclick="tradeOre('Олово',40)">Купить олово за камень</button><button onclick="tradeOre('Железо',55)">Купить железо за камень</button><button onclick="tradeOre('Золото',85)">Купить золото за камень</button><button onclick="tradeOre('Алмаз',180)">Купить алмаз за камень</button><hr><p><b>Печь — переплавка</b></p><button onclick="smelt('Медный слиток','Медь',3)">3 меди + 1 уголь → медный слиток</button><button onclick="smelt('Оловянный слиток','Олово',3)">3 олова + 1 уголь → оловянный слиток</button><button onclick="smelt('Железный слиток','Железо',3)">3 железа + 1 уголь → железный слиток</button><button onclick="smelt('Золотой слиток','Золото',3)">3 золота + 1 уголь → золотой слиток</button><button onclick="smeltBronze()">1 оловянный слиток + 1 медный слиток + 1 уголь → бронза</button><button onclick="smeltSteel()">5 железа + 5 угля → стальной слиток</button><button onclick="smeltDamascus()">5 стальных слитков → дамасский слиток</button><hr><p><b>Кирки по порядку</b></p><p>Создавай кирки в кузнице. Каждая следующая требует предыдущую кирку, слитки и победу над боссом — кирки нельзя просто купить.</p><button onclick="upgradePick('Бронзовая кирка','Бронзовый слиток',4,'Кислотный босс')">Скрафтить бронзовую · 4 бронзы + каменная кирка + кислотный босс</button><button onclick="upgradePick('Железная кирка','Железный слиток',6,'Кристальный дракон')">Скрафтить железную · 6 железа + бронзовая кирка + кристальный дракон</button><button onclick="upgradePick('Золотая кирка','Золотой слиток',8,'Лавовый титан')">Скрафтить золотую · 8 золота + железная кирка + лавовый титан</button><button onclick="upgradePick('Стальная кирка','Стальной слиток',10,'Подземный колосс')">Скрафтить стальную · 10 стали + золотая кирка + подземный колосс</button><button onclick="upgradePick('Дамасская кирка','Дамасский слиток',3,'Теневой страж')">Скрафтить дамасскую · 3 дамасских + стальная кирка + теневой страж</button>`)}
 if(type==='market'){modal('Рынок',`<p>Торговая площадь игроков.</p><p>Здесь будут объявления других игроков и обмен товарами в онлайн-режиме.</p><p class="small">Продажи растений за монеты отключены. Монеты выдаются за победы над боссами.</p>`)}
}
window.tradeOre=(kind,cost)=>{if((inventory['Камень']||0)<cost){say('Не хватает камня');return}inventory['Камень']-=cost;inventory[kind]=(inventory[kind]||0)+1;updateUI();openService('forge');say('Обмен успешно выполнен')};window.buySeedType=(kind,cost)=>{if((seedStocks[kind]||0)<1){say('Эти семена закончились — жди ресток');return}if(coins<cost){say('Не хватает монет');return}coins-=cost;seedStocks[kind]--;seedStock=Object.values(seedStocks).reduce((a,b)=>a+b,0);inventory[kind+' семена']=(inventory[kind+' семена']||0)+1;selected=kind+' семена';updateUI();say('Куплены семена: '+kind);openService('seeds')};window.buySeeds=()=>buySeedType('Морковь',220);

window.smelt=(out,ore,qty)=>{if((inventory[ore]||0)<qty||(inventory['Уголь']||0)<1){say('Не хватает руды или угля');return}inventory[ore]-=qty;inventory['Уголь']--;inventory[out]=(inventory[out]||0)+1;updateUI();openService('forge');say('Получен '+out)};
window.smeltBronze=()=>{if((inventory['Медный слиток']||0)<1||(inventory['Оловянный слиток']||0)<1||(inventory['Уголь']||0)<1){say('Нужны медный слиток, оловянный слиток и уголь');return}inventory['Медный слиток']--;inventory['Оловянный слиток']--;inventory['Уголь']--;inventory['Бронзовый слиток']=(inventory['Бронзовый слиток']||0)+1;updateUI();openService('forge')};
window.smeltSteel=()=>{if((inventory['Железо']||0)<5||(inventory['Уголь']||0)<5){say('Нужно 5 железа и 5 угля');return}inventory['Железо']-=5;inventory['Уголь']-=5;inventory['Стальной слиток']=(inventory['Стальной слиток']||0)+1;updateUI();openService('forge')};
window.smeltDamascus=()=>{if((inventory['Стальной слиток']||0)<5){say('Нужно 5 стальных слитков');return}inventory['Стальной слиток']-=5;inventory['Дамасский слиток']=(inventory['Дамасский слиток']||0)+1;updateUI();openService('forge')};
window.upgradePick=(name,ingot,qty,boss)=>{let order=['Бронзовая кирка','Железная кирка','Золотая кирка','Стальная кирка','Дамасская кирка'],idx=order.indexOf(name);let previous=idx===0?'Каменная кирка':order[idx-1];if((inventory[previous]||0)<1){say('Для крафта нужна '+previous);return}if((inventory[ingot]||0)<qty){say('Не хватает слитков');return}if(!window.defeatedBosses||!window.defeatedBosses.has(boss.toLowerCase())){say('Сначала победи босса: '+boss);return}inventory[ingot]-=qty;inventory[previous]=Math.max(0,(inventory[previous]||0)-1);for(const k of ['Каменная кирка','Бронзовая кирка','Железная кирка','Золотая кирка','Стальная кирка','Дамасская кирка'])if(k!==name)inventory[k]=0;inventory[name]=(inventory[name]||0)+1;updateUI();openService('forge');say('Улучшена кирка: '+name)};
const pickaxeLevelRequirementsV1={'Бронзовая кирка':5,'Железная кирка':10,'Золотая кирка':15,'Стальная кирка':20,'Дамасская кирка':30};
const upgradePickBeforeLevelV1=window.upgradePick;
window.upgradePick=function(name,ingot,qty,boss){
 const requiredLevel=pickaxeLevelRequirementsV1[name];
 if(requiredLevel&&playerLevel<requiredLevel){say(name+' откроется на уровне '+requiredLevel+'.');return;}
 return upgradePickBeforeLevelV1(name,ingot,qty,boss);
};
function shop(){modal('🛒 Магазин предметов',`<div class="shop-grid"><div class="shop-item"><span class="pic">⛏️</span><b>Каменная кирка</b><p>Стартовая кирка уже есть</p></div><div class="shop-item"><span class="pic">🍳</span><b>Кухня</b><button onclick="buy('Кухня',2400)">Купить · 2400</button></div><div class="shop-item"><span class="pic">🛏️</span><b>Лежанка питомца</b><button onclick="buy('Кровать',4200)">Купить · 1700</button></div><div class="shop-item"><span class="pic">🚿</span><b>Лейка</b><button onclick="buy('Лейка',1800)">Купить · 950</button></div><div class="shop-item"><span class="pic">🧪</span><b>Удобрение</b><button onclick="buy('Удобрение',1600)">Купить · 800</button></div><div class="shop-item"><span class="pic">💦</span><b>Спринклер</b><button onclick="buy('Спринклер',7000)">Купить · 2600</button></div></div>`)}
window.buyPetPower=()=>{if(diamonds<3){say('Нужно 3 кристалла');return}diamonds-=3;petDamage=(petDamage||1)+1;updateUI();shop()};window.buy=(name,cost)=>{if(coins<cost){say('Не хватает монет');return}coins-=cost;inventory[name]=(inventory[name]||0)+1;if(name==='Кровать'){let f=farms.reduce((a,b)=>player.position.distanceTo(new THREE.Vector3(a.x,0,a.z))<player.position.distanceTo(new THREE.Vector3(b.x,0,b.z))?a:b,farms[0]);let bed=box(f.x,.35,f.z+f.d/2-1.6,1.8,.5,1.2,mat(0x9a6ac4));bed.userData.type='bed';petBeds.push(bed)}updateUI();say(name+' куплено!');};
// Pet recovery is handled only by the explicit manual bed-rest state below.

// Little island critters and rare, durable treasure chests.
const islandMobs=[];for(let i=0;i<18;i++){let g=new THREE.Group(),m=new THREE.Mesh(new THREE.SphereGeometry(.42,12,10),mat([0xe5a34b,0x76b7d5,0xb47ac5,0x8ab45b][i%4]));m.scale.set(1.25,.75,1);g.add(m);g.position.set((Math.random()-.5)*300,0,(Math.random()-.5)*300);let mr=Math.hypot(g.position.x,g.position.z);if(mr>172){g.position.x*=172/mr;g.position.z*=172/mr}if(mr<65){g.position.x+=95}g.userData={type:'islandMob',hp:1};scene.add(g);islandMobs.push(g)}
const treasureChests=[],coinPilesV1=[];
const coinPileGeometryV1=new THREE.CylinderGeometry(.42,.42,.12,16),coinPileMaterialV1=new THREE.MeshStandardMaterial({color:0xf4c548,metalness:.78,roughness:.27,emissive:0x5b3d08,emissiveIntensity:.18});
function spawnCoinPileV1(world,x,z){
 const group=new THREE.Group(),coinCount=3+(coinPilesV1.length%4);
 for(let i=0;i<coinCount;i++){
  const coin=new THREE.Mesh(coinPileGeometryV1,coinPileMaterialV1);
  coin.position.set((i%3-1)*.34,.12+Math.floor(i/3)*.14,(Math.floor(i/3)%2)*.24-.12);
  coin.rotation.z=(i%2)*.24;coin.castShadow=true;group.add(coin);
 }
 group.position.set(x,world==='mine'?-7.7:0,z);group.visible=currentWorld===world;
 group.userData={type:'coinPile',world:world,hp:3,maxHp:3,coins:12+Math.floor(Math.random()*29),xp:5,hitCooldown:0,phase:Math.random()*6.28};
 scene.add(group);coinPilesV1.push(group);return group;
}
const surfaceCoinPilePointsV1=[[-136,-24],[-118,55],[-95,-121],[-72,126],[-38,-154],[12,-140],[46,151],[83,125],[112,61],[142,12],[128,-81],[71,-54],[38,27],[-20,112],[-53,61],[-104,-48],[7,84],[100,-128]];
for(const point of surfaceCoinPilePointsV1)spawnCoinPileV1('surface',point[0],point[1]);
for(const point of [[-18,62],[12,76],[45,58],[71,82],[89,125],[18,148],[53,143],[-8,122]])spawnCoinPileV1('mine',point[0],point[1]);
const treasureChestTiers=[
 {name:'Редкий сундук',rarity:'Редкий',coins:50,xp:45,hp:42,wood:0x7b4a2d,metal:0x8da7b7,weight:.62},
 {name:'Эпический сундук',rarity:'Эпический',coins:100,xp:90,hp:75,wood:0x593d83,metal:0xc39dff,weight:.30},
 {name:'Мифический сундук',rarity:'Мифический',coins:200,xp:180,hp:120,wood:0x6a2d53,metal:0xffcf61,weight:.08}
];
function spawnTreasureChestV1(){
 const roll=Math.random();
 const tier=treasureChestTiers.find(function (entry,index) {
  const previous=treasureChestTiers.slice(0,index).reduce(function (sum,item) { return sum+item.weight; },0);
  return roll>=previous&&roll<previous+entry.weight;
 })||treasureChestTiers[treasureChestTiers.length-1];
 const chest=new THREE.Group();
 const woodMaterial=mat(tier.wood),metalMaterial=mat(tier.metal),darkMaterial=mat(0x38251c);
 const body=new THREE.Mesh(new THREE.BoxGeometry(1.35,.72,1.02),woodMaterial);
 body.position.y=.48;body.castShadow=true;body.receiveShadow=true;chest.add(body);
 const lidPivot=new THREE.Group();lidPivot.position.set(0,.82,-.46);
 const lid=new THREE.Mesh(new THREE.BoxGeometry(1.4,.28,.96),woodMaterial);
 lid.position.set(0,.05,.46);lid.castShadow=true;lidPivot.add(lid);chest.add(lidPivot);
 for(const x of [-.42,0,.42]){
  const band=new THREE.Mesh(new THREE.BoxGeometry(.11,.76,1.06),metalMaterial);
  band.position.set(x,.49,0);band.castShadow=true;chest.add(band);
 }
 const lock=new THREE.Mesh(new THREE.SphereGeometry(.13,12,10),metalMaterial);
 lock.position.set(0,.68,.54);lock.castShadow=true;chest.add(lock);
 const keyhole=new THREE.Mesh(new THREE.BoxGeometry(.045,.1,.02),darkMaterial);
 keyhole.position.set(0,.67,.66);chest.add(keyhole);
 const glow=new THREE.Mesh(new THREE.TorusGeometry(.24,.035,8,18),new THREE.MeshBasicMaterial({color:tier.metal,transparent:true,opacity:.72}));
 glow.position.set(0,1.19,0);glow.rotation.x=Math.PI/2;chest.add(glow);
 let x=(Math.random()-.5)*320,z=(Math.random()-.5)*320;
 const radius=Math.hypot(x,z);
 if(radius>172){x*=172/radius;z*=172/radius;}
 if(radius<70)x+=100;
 chest.position.set(x,0,z);
 chest.userData={type:'treasureChest',tier:tier,coins:tier.coins,xp:tier.xp,hp:tier.hp,maxHp:tier.hp,hitCooldown:0,lid:lidPivot,glow:glow,phase:Math.random()*6.28};
 scene.add(chest);
 const tag=label(tier.rarity+' сундук · '+tier.coins+' монет',x,z);
 tag.position.y=2.9;
 tag.userData.setText(tier.rarity+' сундук · '+tier.coins+' монет\nHP '+tier.hp+'/'+tier.hp);
 chest.userData.tag=tag;
 treasureChests.push(chest);
 return chest;
}
for(let i=0;i<10;i++)spawnTreasureChestV1();
const secondWorldGroup=new THREE.Group();secondWorldGroup.visible=false;scene.add(secondWorldGroup);
const starFloor=new THREE.Mesh(new THREE.CylinderGeometry(67,72,2.4,64),new THREE.MeshStandardMaterial({color:0x2c8a83,roughness:.88}));starFloor.position.set(480,-1.2,480);starFloor.receiveShadow=true;starFloor.castShadow=false;secondWorldGroup.add(starFloor);
for(const point of [[450,452],[514,445],[535,475],[517,519],[478,536],[440,502],[458,480],[500,490]])spawnCoinPileV1('star',point[0],point[1]);
const starRockMaterial=new THREE.MeshStandardMaterial({color:0x344c64,roughness:.92}),starCrystalMaterials=[0x5cf2ff,0xa27bff,0x82ffca].map(color=>new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.42,roughness:.28,metalness:.2}));
for(let i=0;i<12;i++){
 const angle=i*Math.PI/6,r=38+(i%3)*4,x=480+Math.cos(angle)*r,z=480+Math.sin(angle)*r;
 const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.28,.48,3.8,8),starRockMaterial);trunk.position.set(x,1.8,z);secondWorldGroup.add(trunk);
 for(let branch=0;branch<3;branch++){const crystal=new THREE.Mesh(new THREE.OctahedronGeometry(.9+((i+branch)%2)*.35),starCrystalMaterials[(i+branch)%starCrystalMaterials.length]);crystal.position.set(x+Math.cos(angle+branch*2.1)*.8,3.9+branch*.45,z+Math.sin(angle+branch*2.1)*.8);crystal.rotation.set(.3*branch,angle+branch,.2);crystal.castShadow=false;secondWorldGroup.add(crystal);}
}
for(let i=0;i<14;i++){
 const angle=i*Math.PI*2/14,r=12+(i%4)*10,x=480+Math.cos(angle)*r,z=480+Math.sin(angle)*r;
 const node=new THREE.Mesh(new THREE.OctahedronGeometry(.52+(i%3)*.1),starCrystalMaterials[i%starCrystalMaterials.length]);node.position.set(x,.8,z);node.rotation.set(.2,i,.1);node.userData={type:'ore',kind:'Кристалл'};secondWorldGroup.add(node);
}
for(let i=0;i<8;i++){
 const angle=i*Math.PI/4,r=22+(i%2)*8,g=new THREE.Group();
 const body=new THREE.Mesh(new THREE.SphereGeometry(.48,14,10),starCrystalMaterials[i%starCrystalMaterials.length]);body.scale.set(1.2,.72,1);body.position.y=.48;g.add(body);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.28,12,10),starRockMaterial);head.position.set(0,.82,.35);g.add(head);
 for(const side of [-1,1]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.05,8,6),new THREE.MeshBasicMaterial({color:0xffffff}));eye.position.set(side*.12,.88,.59);g.add(eye);}
 g.position.set(480+Math.cos(angle)*r,0,480+Math.sin(angle)*r);g.userData={type:'islandMob',hp:5,combatCooldown:0,starCreature:true};secondWorldGroup.add(g);islandMobs.push(g);
}
const starExitPortal=new THREE.Mesh(new THREE.TorusGeometry(2.1,.28,12,32),new THREE.MeshStandardMaterial({color:0x8cfff3,emissive:0x278f9b,emissiveIntensity:1.1}));starExitPortal.position.set(480,2.1,430);starExitPortal.userData={type:'portal',to:'surface'};secondWorldGroup.add(starExitPortal);const starExitLabel=label('ПОРТАЛ НА ГЛАВНЫЙ ОСТРОВ',480,426);starExitLabel.position.y=5.1;secondWorldGroup.add(starExitLabel);
const starExitLabel=label('ПОРТАЛ НА ОСТРОВ',480,430);starExitLabel.position.y=4.2;secondWorldGroup.add(starExitLabel);
const starEntrancePortal=new THREE.Mesh(new THREE.TorusGeometry(2.1,.28,12,32),new THREE.MeshStandardMaterial({color:0x75fff1,emissive:0x208b88,emissiveIntensity:1.1}));starEntrancePortal.position.set(82,2.1,87);starEntrancePortal.userData={type:'portal',to:'star'};scene.add(starEntrancePortal);for(const side of [-1,1]){const pillar=box(82+side*2.35,1.65,87,.36,3.3,.42,mat(0x426c78));const rune=sphere(82+side*2.35,3.55,87,.28,mat(0x8dfff0));pillar.userData.type='portalDecor';rune.userData.type='portalDecor';}const starGateLabel=label('ПОРТАЛ ВО 2-Й МИР · 1 КРИСТАЛЛ БОССА + 5 КРИСТАЛЛОВ',82,82);starGateLabel.position.y=5.2;if(starWorldUnlocked)starGateLabel.userData.setText('ПОРТАЛ ОТКРЫТ\nВХОД БЕСПЛАТНЫЙ');
let gardenWorldUnlocked=false,gardenWelcomeGiftGiven=false;
try{gardenWorldUnlocked=localStorage.getItem('petWorldCloudGardenV1')==='true'}catch(e){console.warn('Cloud garden progress could not be loaded.',e)}
const gardenWorldGroup=new THREE.Group();gardenWorldGroup.visible=false;scene.add(gardenWorldGroup);
const gardenCenter={x:-500,z:-500};
for(const point of [[-538,-515],[-520,-538],[-490,-536],[-462,-516],[-459,-484],[-481,-462],[-514,-464],[-540,-482]])spawnCoinPileV1('garden',point[0],point[1]);
const gardenIsland=new THREE.Mesh(new THREE.CylinderGeometry(72,79,4.2,48),new THREE.MeshStandardMaterial({color:0x79c967,roughness:.9}));gardenIsland.position.set(gardenCenter.x,-2.1,gardenCenter.z);gardenIsland.receiveShadow=false;gardenIsland.castShadow=false;gardenWorldGroup.add(gardenIsland);
const gardenCloudMaterial=new THREE.MeshStandardMaterial({color:0xf4fbff,roughness:1});
for(const [x,z,s] of [[-65,-34,1],[-28,-68,.8],[29,-68,.9],[66,-28,1],[-65,32,.8],[58,45,.85]]){
 const cloud=new THREE.Group();
 for(let i=0;i<3;i++){const puff=new THREE.Mesh(new THREE.SphereGeometry(3.2,8,6),gardenCloudMaterial);puff.position.set((i-1)*2.8,Math.sin(i)*.45,(i%2)*1.5);puff.scale.set(1.25,.62,.8);cloud.add(puff);}
 cloud.position.set(gardenCenter.x+x,7,gardenCenter.z+z);cloud.scale.setScalar(s);gardenWorldGroup.add(cloud);
}
for(const [color,radius] of [[0xff8a91,6],[0xffd76b,5.25],[0x8be4ff,4.5],[0xb99cff,3.75]]){
 const arch=new THREE.Mesh(new THREE.TorusGeometry(radius,.2,8,32,Math.PI),new THREE.MeshStandardMaterial({color,roughness:.55}));
 arch.position.set(gardenCenter.x,3.1,gardenCenter.z+54);gardenWorldGroup.add(arch);
}
const gardenPathMaterial=new THREE.MeshStandardMaterial({color:0xf2dda0,roughness:.95});
for(const side of [-1,1]){const path=new THREE.Mesh(new THREE.BoxGeometry(2.4,.08,34),gardenPathMaterial);path.position.set(gardenCenter.x+side*16,.06,gardenCenter.z);gardenWorldGroup.add(path);}
const gardenFlowers=[0xff8fc8,0xffd76b,0x9be8ff].map(color=>new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.13,roughness:.58}));
const gardenFlowerGeometry=new THREE.SphereGeometry(.2,8,6),gardenFlowerDummy=new THREE.Object3D();
for(let kind=0;kind<gardenFlowers.length;kind++){
 const flowers=new THREE.InstancedMesh(gardenFlowerGeometry,gardenFlowers[kind],18);flowers.castShadow=false;flowers.receiveShadow=false;
 for(let i=0;i<18;i++){const angle=(i*17+kind*11)*Math.PI/180,r=27+(i%5)*7;gardenFlowerDummy.position.set(gardenCenter.x+Math.cos(angle)*r,.28,gardenCenter.z+Math.sin(angle)*r);gardenFlowerDummy.scale.set(.75+(i%3)*.2,1,.75+(i%3)*.2);gardenFlowerDummy.updateMatrix();flowers.setMatrixAt(i,gardenFlowerDummy.matrix);}
 flowers.instanceMatrix.needsUpdate=true;gardenWorldGroup.add(flowers);
}
const gardenTreeMaterials=[0x72c95b,0x9bdb69,0x6abf7b].map(color=>new THREE.MeshStandardMaterial({color,roughness:.9}));
const gardenFruitMaterial=new THREE.MeshStandardMaterial({color:0xff9ec5,emissive:0x9c3764,emissiveIntensity:.14,roughness:.45});
for(let i=0;i<9;i++){
 const angle=i*Math.PI*2/9,r=51,x=gardenCenter.x+Math.cos(angle)*r,z=gardenCenter.z+Math.sin(angle)*r;
 const tree=new THREE.Group(),trunk=new THREE.Mesh(new THREE.CylinderGeometry(.28,.4,3.2,7),wood),crown=new THREE.Mesh(new THREE.SphereGeometry(2.2,10,8),gardenTreeMaterials[i%gardenTreeMaterials.length]);
 trunk.position.y=1.6;crown.position.y=3.65;crown.scale.set(1.25,1.05,1.15);tree.add(trunk,crown);
 for(let fruit=0;fruit<3;fruit++){const berry=new THREE.Mesh(new THREE.SphereGeometry(.2,8,6),gardenFruitMaterial),a=fruit*2.1;berry.position.set(Math.cos(a)*1.6,3.2+(fruit%2)*.55,Math.sin(a)*1.5);tree.add(berry);}
 tree.position.set(x,0,z);tree.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false}});gardenWorldGroup.add(tree);
}
const gardenPetalMaterials=[0xff83c8,0xffdb68,0x8be4ff,0xa6f178].map(color=>new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.35,roughness:.32}));
function spawnGardenPetal(slot){
 const angle=(slot/8)*Math.PI*2,r=35+(slot%3)*7;
 const petal=new THREE.Mesh(new THREE.OctahedronGeometry(.43,0),gardenPetalMaterials[slot%gardenPetalMaterials.length]);
 petal.position.set(gardenCenter.x+Math.cos(angle)*r,.85,gardenCenter.z+Math.sin(angle)*r);
 petal.rotation.set(.2,angle,.1);petal.userData={type:'ore',kind:'Радужный лепесток',gardenPetalSlot:slot};
 gardenWorldGroup.add(petal);
}
for(let i=0;i<8;i++)spawnGardenPetal(i);
const gardenGuide=new THREE.Group(),guideBody=new THREE.Mesh(new THREE.SphereGeometry(.48,12,10),new THREE.MeshStandardMaterial({color:0x9bdc7a,roughness:.8})),guideHat=new THREE.Mesh(new THREE.ConeGeometry(.48,.8,8),new THREE.MeshStandardMaterial({color:0xffd76b,roughness:.85}));
guideBody.position.y=.6;guideBody.scale.set(1,.9,.8);guideHat.position.y=1.35;gardenGuide.add(guideBody,guideHat);gardenGuide.position.set(gardenCenter.x,0,gardenCenter.z-10);gardenGuide.userData={type:'npc',service:'garden'};gardenWorldGroup.add(gardenGuide);
const gardenGuideLabel=label('САДОВЫЙ ДУХ',gardenCenter.x,gardenCenter.z-10);gardenGuideLabel.position.y=3.2;gardenWorldGroup.add(gardenGuideLabel);
const gardenFarms=[
 {x:gardenCenter.x-26,z:gardenCenter.z+4,unlocked:true,expanded:false,expansionLevel:0,parts:[],world:'garden'},
 {x:gardenCenter.x+26,z:gardenCenter.z+4,unlocked:true,expanded:false,expansionLevel:0,parts:[],world:'garden'}
];
for(const farm of gardenFarms){farms.push(farm);buildFarmPlot(farm);for(const part of farm.parts)part.visible=false;}
const gardenGatePortal=new THREE.Mesh(new THREE.TorusGeometry(1.5,.22,10,24),new THREE.MeshStandardMaterial({color:0xff9fd2,emissive:0x923a69,emissiveIntensity:.55}));
gardenGatePortal.position.set(480,1.6,530);gardenGatePortal.userData={type:'portal',to:'garden',gate:'garden'};secondWorldGroup.add(gardenGatePortal);
const gardenGateLabel=label(gardenWorldUnlocked?'САД ОТКРЫТ · ВХОД БЕСПЛАТНЫЙ':'6 КРИСТАЛЛОВ → ОБЛАЧНЫЙ САД',480,535);gardenGateLabel.position.y=4.2;secondWorldGroup.add(gardenGateLabel);
const gardenReturnPortal=new THREE.Mesh(new THREE.TorusGeometry(1.5,.22,10,24),new THREE.MeshStandardMaterial({color:0x8be4ff,emissive:0x326e9b,emissiveIntensity:.5}));
gardenReturnPortal.position.set(gardenCenter.x,1.6,gardenCenter.z+61);gardenReturnPortal.userData={type:'portal',to:'star',returnGarden:true};gardenWorldGroup.add(gardenReturnPortal);
const gardenReturnLabel=label('НАЗАД НА ЗВЁЗДНЫЕ ОСТРОВА',gardenCenter.x,gardenCenter.z+61);gardenReturnLabel.position.y=4.2;gardenWorldGroup.add(gardenReturnLabel);
if(gardenWorldUnlocked)gardenGateLabel.userData.setText('САД ОТКРЫТ\nВХОД БЕСПЛАТНЫЙ');
const starBossInfo={name:'ЗВЁЗДНЫЙ ХРАНИТЕЛЬ',color:0x58c9db,scale:1.55,kind:3,hp:2600},starBoss=makeBossModel(starBossInfo,480,480);starBoss.userData={type:'boss',hp:starBossInfo.hp,maxHp:starBossInfo.hp,bossName:starBossInfo.name,ability:3,attackCooldown:0,strikeCooldown:0,baseY:0,homeX:480,homeZ:480,world:'star'};bosses.push(starBoss);const starBossTag=label(starBossInfo.name,480,477);starBossTag.position.y=5;starBoss.userData.nameTag=starBossTag;
window.defeatedBosses=window.defeatedBosses||new Set();function bossUpdate(dt,now){for(const b of bosses){if(!b.parent)continue;let d=player.position.distanceTo(b.position);if(!bossWorldMatches(b))continue;if(d<24)window.activeBossName=b.userData.bossName;b.userData.attackCooldown=Math.max(0,(b.userData.attackCooldown||0)-dt);b.userData.strikeCooldown=Math.max(0,(b.userData.strikeCooldown||0)-dt);let power=window.getTeamPower?window.getTeamPower():petRoster.filter(p=>equippedPetIds?.has(p.uid)).reduce((sum,p)=>sum+(p.damage||1)*3.5+Math.sqrt(Math.max(1,p.hp||14))*2.5,0);let fighter=petRoster.find(p=>equippedPetIds?.has(p.uid));if(d<21&&fighter&&petEquipped&&!petCarried&&petEnergy>0&&pet.visible&&!petResting&&b.userData.attackCooldown<=0){let activeFighter=petRoster.find(p=>p.name===activePetName&&equippedPetIds?.has(p.uid))||fighter;let strengthRatio=Math.max(.2,Math.min(1,power/Math.max(1,b.userData.minPower||1)));let hit=(b.userData.mineBoss?2:1)*(activeFighter?.damage||petDamage)*strengthRatio*(1+Math.min(.5,(playerLevel-1)*.025))*(activePetAbility.includes('+18%')?1.18:activePetAbility.includes('+22%')?1.22:activePetAbility.includes('+12%')?1.12:1);if(activePetAbility.includes('Крепкая шкура'))window.petBossDamageReduction=.15;else window.petBossDamageReduction=0;if(activePetAbility.includes('Второе дыхание'))petEnergy=Math.min(5,petEnergy+.006);b.userData.hp=Math.max(0,b.userData.hp-hit);if(b.userData.hpBar){let q=Math.max(0,b.userData.hp/b.userData.maxHp);b.userData.hpBar.userData.fill.scale.x=q;b.userData.hpBar.userData.fill.position.x=-(1-q)*b.userData.hpBar.userData.full/2;}b.userData.hitFlash=1;petEnergy=Math.max(0,petEnergy-.045);activeFighter.energy=petEnergy;b.userData.attackCooldown=14;b.scale.multiplyScalar(1.035);setTimeout(()=>{if(b.parent)b.scale.setScalar(b.userData.baseScale||1)},90);pet.rotation.y=Math.atan2(b.position.x-pet.position.x,b.position.z-pet.position.z);pet.userData.attackTimer=1.35;pet.userData.attackDirection=(Math.random()<.5?-1:1);pet.userData.attackLunge=1;pet.userData.attackImpact=1;if(typeof secondPetModel!=='undefined'&&secondPetModel.visible)secondPetModel.userData.attackTimer=1.35;if(b.userData.hp<=0){window.defeatedBosses.add(String(b.userData.bossName||'').toLowerCase());let reward=b.userData.reward||Math.max(160,Math.round(160+b.userData.maxHp*1.6));coins+=reward;inventory['Кристалл босса']=(inventory['Кристалл босса']||0)+1;inventory['Эссенция']=(inventory['Эссенция']||0)+2;scene.remove(b);if(b.userData.nameTag&&b.userData.nameTag.parent)b.userData.nameTag.parent.remove(b.userData.nameTag);if(b.userData.arena&&b.userData.arena.parent)b.userData.arena.parent.remove(b.userData.arena);b.visible=false;updateUI();scheduleBossSpawn(b);}}
 if(d<22&&b.userData.strikeCooldown<=0){let style=b.userData.attackStyle||1;b.userData.strikeCooldown=(b.userData.mineBoss?92:125)+Math.random()*55;let palette={1:0xffbd36,2:0xff542b,3:0x72eaff,4:0x9d72ff,5:0x7be34a,6:0x30264f,7:0xff6a24,8:0xd9b36b};let color=palette[style]||0xff6633;let targetPet=false;let target=player.position.clone().add(new THREE.Vector3(0,1,0));let dmg=(b.userData.damagePerSecond||5)*(1-(window.petBossDamageReduction||0));
 if(style===1){let ring=sphere(b.position.x,.22,b.position.z,1.2,mat(color));ring.visible=false;ring.userData={target,damage:dmg*2.2,speed:.34,shockwave:true,expand:true,targetPet};bossProjectiles.push(ring);b.position.y=(b.userData.baseY||0)+.7;}
 else if(style===2||style===7){for(let n=0;n<(style===2?3:1);n++){let aim=target.clone();if(style===2){aim.x+=(n-1)*2.1;}let orb=sphere(b.position.x,style===7?8:2.1,b.position.z,style===7?1.15:.62,mat(color));orb.userData={target:aim,damage:dmg*(style===7?3:1.5),speed:style===7?.42:.28,meteor:style===7,fall:style===7,targetPet};bossProjectiles.push(orb)}}
 else if(style===3){for(let n=0;n<5;n++){let aim=target.clone();aim.x+=(n-2)*.9;let shard=sphere(b.position.x,2.4,b.position.z,.22,mat(color));shard.userData={target:aim,damage:dmg*1.25,speed:.46,ice:true,targetPet};bossProjectiles.push(shard)}}
 else if(style===4){let beam=sphere(b.position.x,2.1,b.position.z,.8,mat(color));beam.userData={target,damage:dmg*2.5,speed:.72,beam:true,targetPet};bossProjectiles.push(beam)}
 else if(style===5||style===8){let cloud=sphere(target.x,style===5?.3:1.0,target.z,style===5?2.2:1.7,mat(color));cloud.userData={target:target.clone(),damage:dmg*(style===5?2.4:2),speed:0,zone:true,life:95,targetPet};bossProjectiles.push(cloud)}
 else if(style===6){let start=b.position.clone();let dir=target.clone().sub(start).normalize();b.position.addScaledVector(dir,Math.min(5,d*.32));let slash=sphere(b.position.x,1.5,b.position.z,1.0,mat(color));slash.userData={target,damage:dmg*2.7,speed:.5,shadow:true,targetPet};bossProjectiles.push(slash);setTimeout(()=>{if(b.parent)b.position.copy(start)},380)}
 if(petEquipped&&!petCarried&&pet.visible){const petAim=pet.position.clone().add(new THREE.Vector3(0,1,0));const companionBolt=sphere(b.position.x,2.1,b.position.z,style===7?.72:.42,mat(color));companionBolt.userData={target:petAim,damage:dmg*(style===7?1.8:1.0),speed:style===7?.38:.34,targetPet:true,companionStrike:true};bossProjectiles.push(companionBolt)}
 if(b.userData.limbs?.length){let limb=b.userData.limbs[(style-1)%b.userData.limbs.length];limb.rotation.x=-1.05;setTimeout(()=>{if(limb)limb.rotation.x=0},520)}b.rotation.z=style%2?.2:-.2;setTimeout(()=>{if(b.parent)b.rotation.z=0},360)}if(d<18&&b.userData.attackCooldown<=0){b.position.y=(b.userData.baseY||0)+.16}}}

function applyTreasureChestHitV1(chest){
 if(!chest||!chest.parent||!treasureChests.includes(chest))return;
 chest.userData.hp--;
 chest.rotation.z=(Math.random()<.5?-1:1)*.12;
 chest.userData.lid.rotation.x=-.42;
 if(chest.userData.tag&&chest.userData.tag.userData.setText)chest.userData.tag.userData.setText(chest.userData.tier.rarity+' сундук · '+chest.userData.coins+' монет\nHP '+chest.userData.hp+'/'+chest.userData.maxHp);
 if(chest.userData.hp>0)return;
 coins+=chest.userData.coins;
 grantSwordXpV1(chest.userData.xp);
 if(chest.userData.tag&&chest.userData.tag.parent)chest.userData.tag.parent.remove(chest.userData.tag);
 scene.remove(chest);
 treasureChests.splice(treasureChests.indexOf(chest),1);
 say('Сундук открыт: +'+chest.userData.coins+' монет и +'+chest.userData.xp+' XP!');
 updateUI();
 setTimeout(function(){spawnTreasureChestV1();updateGardenVisibilityV1();},180000+Math.random()*180000);
}
function applyCoinPileHitV1(pile){
 if(!pile||!pile.parent||!coinPilesV1.includes(pile))return;
 pile.userData.hp--;
 pile.rotation.z=(Math.random()<.5?-1:1)*.12;
 if(pile.userData.hp>0)return;
 const world=pile.userData.world,x=pile.position.x,z=pile.position.z,amount=pile.userData.coins;
 coins+=amount;grantSwordXpV1(pile.userData.xp);
 scene.remove(pile);coinPilesV1.splice(coinPilesV1.indexOf(pile),1);
 say('Кучка монет разбита питомцем: +'+amount+' монет!');updateUI();
 setTimeout(function(){spawnCoinPileV1(world,x,z);},120000+Math.random()*60000);
}
function petCollect(dt){
 const mayAttack=petEquipped&&!petCarried&&pet.visible&&!petResting;
 for(const chest of [...treasureChests]){
  chest.userData.hitCooldown=Math.max(0,chest.userData.hitCooldown-dt);
  chest.rotation.z*=Math.pow(.72,dt);
  chest.userData.lid.rotation.x+=(0-chest.userData.lid.rotation.x)*Math.min(1,.18*dt);
  chest.userData.glow.material.opacity=.58+Math.sin(performance.now()*.003+chest.userData.phase)*.18;
  if(currentWorld!=='surface'||!mayAttack||pet.position.distanceTo(chest.position)>5||chest.userData.hitCooldown>0)continue;
  chest.userData.hitCooldown=18;
  pet.rotation.y=Math.atan2(chest.position.x-pet.position.x,chest.position.z-pet.position.z);
  pet.userData.attackTimer=.66;
  pet.userData.attackDuration=.66;
  pet.userData.attackDirection=Math.random()<.5?-1:1;
  pet.userData.attackLunge=1;
  pet.userData.attackImpact=1;
  pet.userData.attackChest=chest;
  pet.userData.attackChestHit=false;
  if(typeof secondPetModel!=='undefined'&&secondPetModel.visible)secondPetModel.userData.attackTimer=.66;
 }
 for(const pile of [...coinPilesV1]){
  pile.visible=pile.userData.world===currentWorld;
  pile.userData.hitCooldown=Math.max(0,(pile.userData.hitCooldown||0)-dt);
  if(!pile.visible||!mayAttack||pet.userData.attackTimer>0||pet.position.distanceTo(pile.position)>5||pile.userData.hitCooldown>0)continue;
  pile.userData.hitCooldown=20;
  pet.rotation.y=Math.atan2(pile.position.x-pet.position.x,pile.position.z-pet.position.z);
  pet.userData.attackTimer=.66;pet.userData.attackDuration=.66;pet.userData.attackDirection=Math.random()<.5?-1:1;
  pet.userData.attackLunge=1;pet.userData.attackImpact=1;pet.userData.attackCoinPile=pile;pet.userData.attackCoinPileHit=false;
  if(typeof secondPetModel!=='undefined'&&secondPetModel.visible)secondPetModel.userData.attackTimer=.66;
 }
 for(const m of [...islandMobs]){
  m.userData.combatCooldown=Math.max(0,(m.userData.combatCooldown||0)-dt);
  if(mayAttack&&pet.position.distanceTo(m.position)<4.5&&m.userData.combatCooldown<=0){
   m.userData.hp--;m.userData.combatCooldown=24;
   if(m.userData.hp<=0){if(m.parent)m.parent.remove(m);islandMobs.splice(islandMobs.indexOf(m),1);let drop=Math.random();if(drop<.45)inventory['Яблоко']=(inventory['Яблоко']||0)+1;else inventory['Эссенция']=(inventory['Эссенция']||0)+1;updateUI();}
  }
 }
 for(const m of [...mineMobs]){
  m.userData.playerAttackCooldown=Math.max(0,(m.userData.playerAttackCooldown||0)-dt);
  m.userData.attackAnimation=Math.max(0,(m.userData.attackAnimation||0)-.12*dt);
  m.rotation.x=-Math.sin(m.userData.attackAnimation*Math.PI)*.2;
  if(currentWorld==='mine'&&player.position.distanceTo(m.position)<3.4&&m.userData.playerAttackCooldown<=0){
   playerHP=Math.max(0,playerHP-2);
   m.userData.playerAttackCooldown=165;
   m.userData.attackAnimation=1;
   updateUI();
   if(playerHP===0){playerHP=100;teleportMine('surface');updateUI();say('Пещерные зверьки прогнали тебя домой!');}
  }
  m.userData.combatCooldown=Math.max(0,(m.userData.combatCooldown||0)-dt);
  if(mayAttack&&pet.position.distanceTo(m.position)<5&&m.userData.combatCooldown<=0){
   m.userData.hp--;m.userData.combatCooldown=24;
   if(m.userData.hp<=0){scene.remove(m);mineMobs.splice(mineMobs.indexOf(m),1);inventory['Камень']=(inventory['Камень']||0)+2;inventory['Кристалл']=(inventory['Кристалл']||0)+1;updateUI();}
  }
 }
}


const keys={};onkeydown=e=>{keys[e.key.toLowerCase()]=true;if(e.code==='Space'){e.preventDefault();if(!e.repeat&&onGround){verticalVelocity=.255;onGround=false}}if((e.key.toLowerCase()==='e'||e.key.toLowerCase()==='f')&&!e.repeat)window.doCurrentInteraction();if(e.key.toLowerCase()==='b')shop()};onkeyup=e=>keys[e.key.toLowerCase()]=false;
let joy={x:0,y:0,active:false};const stick=document.getElementById('stick'),nub=document.getElementById('nub');function joyMove(e){let r=stick.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,dx=e.clientX-cx,dy=e.clientY-cy,len=Math.hypot(dx,dy),max=38;if(len>max){dx*=max/len;dy*=max/len}joy.x=dx/max;joy.y=dy/max;nub.style.transform=`translate(${dx}px,${dy}px)`}stick.addEventListener('pointerdown',e=>{joy.active=true;stick.setPointerCapture(e.pointerId);joyMove(e)});stick.addEventListener('pointermove',e=>{if(joy.active)joyMove(e)});function endJoy(){joy.active=false;joy.x=joy.y=0;nub.style.transform=''}stick.addEventListener('pointerup',endJoy);stick.addEventListener('pointercancel',endJoy);
let yaw=0,cameraPitch=0.28,verticalVelocity=0,onGround=true,dragging=false,cameraPointerId=null,lastX=0,lastY=0,tapX=0,tapY=0,tapMoved=false;
let mineHold=null,mineHoldStart=0,mineHoldDone=false;function stopMineHold(){mineHold=null;mineHoldDone=false;}
// Track only the pointer that started the camera gesture. Joystick/jump and
// second-finger events must never rotate or release the camera drag.
renderer.domElement.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button!==0)return;if(cameraPointerId!==null)return;cameraPointerId=e.pointerId;dragging=true;tapMoved=false;tapX=lastX=e.clientX;tapY=lastY=e.clientY;try{renderer.domElement.setPointerCapture(e.pointerId)}catch(_){};window.findTarget();if(currentTarget&&currentTarget.o&&currentTarget.o.userData.type==='mineRock'&&player.position.y< -3){if(['Каменная кирка','Бронзовая кирка','Железная кирка','Золотая кирка','Стальная кирка','Дамасская кирка'].some(k=>(inventory[k]||0)>0)){mineHold=currentTarget.o;mineHoldStart=Date.now();mineHoldDone=false;}else{say('Сначала купи кирку в магазине предметов');}}});
window.addEventListener('pointermove',e=>{if(!dragging||e.pointerId!==cameraPointerId)return;const mx=e.clientX-lastX,my=e.clientY-lastY;if(Math.hypot(e.clientX-tapX,e.clientY-tapY)>9)tapMoved=true;lastX=e.clientX;lastY=e.clientY;yaw-=mx*.009;cameraPitch=Math.max(-.08,Math.min(.68,cameraPitch+my*.006));});
window.addEventListener('pointerdown',()=>{if(musicOn)ensureAudio()},{once:true});window.addEventListener('pointerup',e=>{if(e.pointerId!==cameraPointerId)return;const moved=Math.hypot(e.clientX-tapX,e.clientY-tapY);if(dragging&&moved<9)window.findTarget();if(dragging&&moved<9&&!tapMoved&&document.getElementById('modal').style.display!=='block'&&!document.getElementById('hatchOverlay').classList.contains('show')){if(currentTarget&&currentTarget.act)currentTarget.act();else if(selected&&selected.endsWith(' семена'))plantOnFarm(e.clientX,e.clientY)}dragging=false;cameraPointerId=null;stopMineHold()});window.addEventListener('pointercancel',e=>{if(e.pointerId!==cameraPointerId)return;dragging=false;cameraPointerId=null;stopMineHold()});window.addEventListener('blur',()=>{dragging=false;cameraPointerId=null;stopMineHold()});
const skyDayV33=new THREE.Color(0x79ccef),skyDawnV33=new THREE.Color(0xeaa77e),skyNightV33=new THREE.Color(0x101d36),fogDayV33=new THREE.Color(0x79ccef),fogNightV33=new THREE.Color(0x1b2b45),cameraTargetV33=new THREE.Vector3(),cameraDesiredV33=new THREE.Vector3(),mobileFrameModeV33=matchMedia('(max-width: 800px)').matches;let previous=performance.now(),lastTargetCheck=0,lastPetPanelRefresh=0;document.getElementById('jump').addEventListener('pointerdown',e=>{e.preventDefault();if(onGround){verticalVelocity=.255;onGround=false}});function jumpUpdate(dt){if(currentWorld==='garden'){let gardenDx=player.position.x-gardenCenter.x,gardenDz=player.position.z-gardenCenter.z,gardenDistance=Math.hypot(gardenDx,gardenDz);if(gardenDistance>68){player.position.x=gardenCenter.x+gardenDx/gardenDistance*68;player.position.z=gardenCenter.z+gardenDz/gardenDistance*68;}}if(!onGround){verticalVelocity-=.012*dt;player.position.y+=verticalVelocity*dt;let inMineZone=player.position.y< -3&&player.position.x>-33&&player.position.x<109&&player.position.z>33&&player.position.z<175;let onConveyor=player.position.x>-2.15&&player.position.x<2.15&&player.position.z>conveyorStart-1&&player.position.z<conveyorEnd+1;let floorY=inMineZone?-7.7:(onConveyor?1.08:0);if(player.position.y<=floorY){player.position.y=floorY;verticalVelocity=0;onGround=true}}}function animate(now){requestAnimationFrame(animate);if(document.hidden){previous=now;return;}const minFrameMs=graphicsLevel==='low'?28:(mobileFrameModeV33?20:16);if(now-previous<minFrameMs)return;const dayPhase=(now%240000)/240000;const sunArc=Math.cos((dayPhase-.5)*Math.PI*2);const daylight=Math.max(.18,Math.min(1,(sunArc+.28)/1.18));const nightMix=1-daylight;sun.intensity=.08+daylight*1.48;hemiLight.intensity=.30+daylight*.74;fillLight.intensity=.08+daylight*.13;scene.background.copy(skyDayV33).lerp(skyDawnV33,Math.max(0,1-Math.abs(dayPhase-.5)*7)*.34).lerp(skyNightV33,nightMix);scene.fog.color.copy(fogDayV33).lerp(fogNightV33,nightMix);skyStars.visible=nightMix>.36;skyStars.material.opacity=Math.min(.92,Math.max(0,(nightMix-.25)*1.5));moon.visible=nightMix>.25;moonGlow.visible=moon.visible;moon.material.color.setHex(nightMix>.65?0xe2edff:0x9caec8);fireflies.material.opacity=Math.max(0,(nightMix-.22)*.9);const fp=fireflyGeo.attributes.position.array;for(let fi=0;fi<fireflySeeds.length;fi++){const q=fireflySeeds[fi];fp[fi*3+1]=q.baseY+Math.sin(now*.001*q.speed+q.phase)*.8;fp[fi*3]+=(Math.sin(now*.0003+q.phase)*.002);fp[fi*3+2]+=(Math.cos(now*.00025+q.phase)*.002);}fireflyGeo.attributes.position.needsUpdate=true;pollen.material.opacity=.04+daylight*.23;pollen.visible=daylight>.12;const pp=pollenGeo.attributes.position.array;for(let pi=0;pi<pollenSeed.length;pi++){const q=pollenSeed[pi];pp[pi*3]+=Math.sin(now*.00022+q.phase)*.006*q.drift;pp[pi*3+1]=q.baseY+Math.sin(now*.00045+q.phase)*.7;pp[pi*3+2]+=Math.cos(now*.00019+q.phase)*.005*q.drift;if(pp[pi*3]>175)pp[pi*3]=-175;if(pp[pi*3]<-175)pp[pi*3]=175;if(pp[pi*3+2]>175)pp[pi*3+2]=-175;if(pp[pi*3+2]<-175)pp[pi*3+2]=175;}pollenGeo.attributes.position.needsUpdate=true;butterflies.forEach((b,i)=>{const q=b.userData,phase=now*.001*q.speed+q.phase;q.angle+=Math.sin(phase*.37)*.0008;b.position.x=Math.cos(q.angle)*q.radius+Math.sin(phase)*2.2;b.position.z=Math.sin(q.angle)*q.radius+Math.cos(phase*.8)*2.2;b.position.y=1.5+Math.sin(phase*2.1)*.8;b.rotation.y=-q.angle+Math.PI/2;b.rotation.z=Math.sin(phase*1.7)*.12;q.wings[0].rotation.z=Math.sin(phase*13)*.72;q.wings[1].rotation.z=-Math.sin(phase*13)*.72;b.visible=daylight>.28;});pondRipples.forEach((ring,i)=>{const phase=(now*.00022+i/3)%1;const scale=.7+phase*5.2;ring.scale.setScalar(scale);ring.material.opacity=(1-phase)*.2;});skyClouds.forEach((g,i)=>{g.visible=nightMix<.82;g.position.x+=g.userData.drift;if(g.position.x>225)g.position.x=-225;});wasNight=daylight<.45;let dt=Math.min(Math.max(0,(now-(Number.isFinite(previous)?previous:now))/16.667),1.35);previous=now;crops.forEach(c=>{let age=(now-c.time)/(c.growthSeconds*1000/((Date.now()<activeWeatherUntil?activeWeatherBonus.growth:1))),scale=.015+Math.min(1,age)*c.sizeMultiplier*(c.mutationScale||1);c.mesh.scale.setScalar(scale);const stage=Math.max(0,Math.min(1,age));if(c.growthParts){const stem=c.growthParts.stem;if(stem){stem.scale.y=Math.max(.06,stage);stem.position.y=.52*stem.scale.y;}c.growthParts.leaves.forEach((leaf,i)=>{leaf.visible=stage>.12;const q=Math.max(.015,Math.min(1,(stage-.12)/.5));leaf.scale.set(1.45*q,.32*q,.78*q);leaf.position.y=.72*q;});c.growthParts.fruits.forEach((entry,i)=>{const q=Math.max(0,Math.min(1,(stage-.58)/.42));entry.mesh.visible=q>.02;entry.mesh.scale.copy(entry.base).multiplyScalar(Math.max(.01,q));});}c.mesh.position.y=.5+Math.sin(Math.min(1,age)*Math.PI)*.12*c.sizeMultiplier*(c.mutationScale||1);c.mesh.rotation.z=Math.sin(now*.0018+c.time)*(.025+.025*Math.min(1,age));c.mesh.rotation.x=Math.cos(now*.00125+c.time)*.012;if(age>=1)c.ready=true;if(c.tag)refreshCropTag(c,now)});eggs.forEach((e,i)=>{e.position.z+=.085*dt;if(e.position.z>conveyorEnd-2){e.position.z=conveyorStart+Math.random()*3;let look=randomEgg();e.userData.cost=look.cost;e.userData.rarity=look.name;if(e.children&&e.children[0]&&e.children[0].material&&e.children[0].material.color){e.children[0].material.color.setHex(look.color);if(e.children[2]&&e.children[2].material&&e.children[2].material.emissive)e.children[2].material.emissive.setHex(look.color);}eggTag(e,look)}e.position.y=1.93+Math.sin(now*.002+i)*.035;if(e.userData.tag){e.userData.tag.position.x=e.position.x;e.userData.tag.position.z=e.position.z;e.userData.tag.position.y=3.98+Math.sin(now*.002+i)*.035}e.rotation.y+=.004*dt;e.rotation.z=Math.sin(now*.0015+i)*.012});conveyorParts.forEach((r,i)=>{r.rotation.x=Math.sin(now*.0015+i*.4)*.025});bosses.forEach((b,i)=>{if(b.parent){if(b.userData.hitFlash>0){b.userData.hitFlash=Math.max(0,b.userData.hitFlash-.12*dt);b.rotation.x=Math.sin(now*.06)*b.userData.hitFlash*.13;}else b.rotation.x=0;b.position.y=(b.userData.baseY||0)+Math.sin(now*.0018+i)*.09;b.rotation.y=Math.sin(now*.0008+i)*.12;if(b.userData.nameTag){b.userData.nameTag.position.x=b.position.x;b.userData.nameTag.position.z=b.position.z-3;b.userData.nameTag.position.y=(b.userData.baseY||0)+5.2}}});bossUpdate(dt,now);for(let pi=bossProjectiles.length-1;pi>=0;pi--){const p=bossProjectiles[pi];let dir=p.userData.target.clone().sub(p.position);if(p.userData.zone){p.userData.life-=dt;if(p.userData.life<=0){scene.remove(p);bossProjectiles.splice(bossProjectiles.indexOf(p),1);continue;}let victim=p.userData.targetPet?pet:player;let victimPoint=victim.position.clone().add(new THREE.Vector3(0,1,0));if(p.position.distanceTo(victimPoint)<2.8&&Math.random()<.035*dt){if(p.userData.targetPet){petHP=Math.max(0,petHP-p.userData.damage*.22);petEnergy=Math.max(0,petEnergy-.04);if(petHP<=0)window.handlePetDefeat();}else playerHP=Math.max(0,playerHP-p.userData.damage*.22);updateUI();}continue;}if(p.userData.meteor){p.position.y=Math.max(.6,p.position.y-.22*dt);p.position.x+=(p.userData.target.x-p.position.x)*.025*dt;p.position.z+=(p.userData.target.z-p.position.z)*.025*dt;dir=p.userData.target.clone().sub(p.position);}let victim=p.userData.targetPet?pet:player;let victimPoint=victim.position.clone().add(new THREE.Vector3(0,1,0));if(dir.length()<.8||p.position.distanceTo(victimPoint)<1.6){if(p.userData.targetPet){petHP=Math.max(0,petHP-p.userData.damage);petEnergy=Math.max(0,petEnergy-.08);if(petHP<=0)window.handlePetDefeat();}else playerHP=Math.max(0,playerHP-p.userData.damage);scene.remove(p);bossProjectiles.splice(bossProjectiles.indexOf(p),1);if(!p.userData.targetPet&&playerHP===0){playerHP=100;let home=farms[0];for(const b of bosses){if(b.userData.bossName===window.activeBossName)b.userData.hp=b.userData.maxHp;}for(const b of bosses){if(b.userData.mineBoss&&player.position.y<-3)b.userData.hp=b.userData.maxHp;}player.position.set(home.x,0,home.z+home.d/2+3);pet.position.set(home.x+1,0,home.z+home.d/2+4);say('Ты проиграл бой. Босс восстановил HP!');}updateUI()}else{dir.normalize();p.position.addScaledVector(dir,p.userData.speed*dt);p.rotation.x+=.12*dt;p.rotation.y+=.16*dt}}// Character locomotion: clear alternating arm/leg swing, breathing and head bob.
const walkPhase=now*.014;
if(Math.hypot((keys.d?1:0)-(keys.a?1:0)+joy.x,(keys.s?1:0)-(keys.w?1:0)+joy.y)>.08&&!petCarried){playerLegs.forEach((leg,i)=>{leg.rotation.x=Math.sin(walkPhase+i*Math.PI)*.62;});playerArms.forEach((arm,i)=>{arm.rotation.x=Math.sin(walkPhase+i*Math.PI+Math.PI)*.42;arm.rotation.z=(i===0?-.12:.12)+Math.sin(walkPhase+i*Math.PI)*.055;});torso.position.y=1.35+Math.abs(Math.sin(walkPhase))*.035;}
else{playerLegs.forEach(leg=>leg.rotation.x*=.72);playerArms.forEach((arm,i)=>{arm.rotation.x*=.72;arm.rotation.z+=((i===0?-.12:.12)-arm.rotation.z)*.18;});}
playerShadow.position.set(player.position.x,.026,player.position.z);playerShadow.material.opacity=Math.max(.08,.22-player.position.y*.045);playerShadow.scale.set(1.05+Math.max(0,player.position.y)*.07,.72+Math.max(0,player.position.y)*.04,1);
petShadow.position.set(pet.position.x,.023,pet.position.z);petShadow.visible=pet.visible&&!petCarried&&!petResting;
if(!petResting)petEnergy=Math.min(5,petEnergy+.0012*dt);const activeEnergyPet=petRoster.find(p=>p.name===activePetName);if(activeEnergyPet)activeEnergyPet.energy=petEnergy;petCollect(dt);for(const o of [...mineNodes])if(o.userData.type==='ore'&&player.position.distanceTo(o.position)<2.1){let kind=o.userData.kind;inventory[kind]=(inventory[kind]||0)+1;scene.remove(o);mineNodes.splice(mineNodes.indexOf(o),1);updateUI()}/* Урожай собирается только вручную через кнопку взаимодействия рядом с растением. */let dx=(keys.d?1:0)-(keys.a?1:0)+joy.x,dz=(keys.s?1:0)-(keys.w?1:0)+joy.y;let len=Math.hypot(dx,dz);if(len>1){dx/=len;dz/=len}let speed=.14*dt;let wx=dx*Math.cos(yaw)+dz*Math.sin(yaw),wz=-dx*Math.sin(yaw)+dz*Math.cos(yaw);let nx=player.position.x+wx*speed,nz=player.position.z+wz*speed;let blocked=false;if(Math.abs(nx)<2.35&&nz>conveyorStart-1&&nz<conveyorEnd+1&&Math.abs(player.position.z-nz)>.01&&onGround)blocked=true;for(const f of farms){if(f.world&&f.world!==currentWorld)continue;let w=f.w||24,d=f.d||22,insideX=Math.abs(nx-f.x)<w/2+.45,insideZ=Math.abs(nz-f.z)<d/2+.45;if(insideX&&insideZ){let nearFront=Math.abs(nz-(f.z+d/2))<.7,nearBack=Math.abs(nz-(f.z-d/2))<.7,nearLeft=Math.abs(nx-(f.x-w/2))<.7,nearRight=Math.abs(nx-(f.x+w/2))<.7;let gateGap=Math.abs(nx-f.x)<3.15&&nearFront;if((nearFront||nearBack||nearLeft||nearRight)&&!gateGap){blocked=true;break}}}if(!blocked){player.position.x=nx;player.position.z=nz;}jumpUpdate(dt);let r=Math.hypot(player.position.x,player.position.z);if(r>850){player.position.x*=850/r;player.position.z*=850/r}if(len>.08){player.rotation.y=Math.atan2(wx,wz);torso.rotation.z=Math.sin(now*.012)*.025;}if(petResting){pet.position.x=pet.position.x;pet.position.z=pet.position.z;}else if(petCarried&&petEquipped){const fx=Math.sin(player.rotation.y),fz=Math.cos(player.rotation.y);pet.position.set(player.position.x+fx*.72+fz*.48,player.position.y+.82,player.position.z+fz*.72-fx*.48);pet.rotation.y=player.rotation.y;}else{const followX=player.position.x+(len>.08?Math.sin(player.rotation.y+1)*1.3:1.2),followZ=player.position.z+(len>.08?Math.cos(player.rotation.y+1)*1.3:1.2);pet.position.x+=(followX-pet.position.x)*Math.min(.12,.06*dt);pet.position.z+=(followZ-pet.position.z)*Math.min(.12,.06*dt);pet.position.y=player.position.y;}if(pet.userData.attackTimer>0){pet.userData.attackTimer=Math.max(0,pet.userData.attackTimer-.075*dt);const ap=1-pet.userData.attackTimer,wind=Math.sin(Math.min(1,ap*1.35)*Math.PI),strike=Math.max(0,Math.sin(Math.max(0,(ap-.28)/.72)*Math.PI));const forward=new THREE.Vector3(Math.sin(pet.rotation.y),0,Math.cos(pet.rotation.y));pet.position.addScaledVector(forward,wind*.24*dt);pet.scale.set(1+strike*.42,1-strike*.30,1+strike*.52);pet.rotation.z=Math.sin(ap*Math.PI*4)*.16*pet.userData.attackDirection;pet.rotation.x=-wind*.22+strike*.32;pet.position.y+=Math.sin(ap*Math.PI)*.32;const parts=pet.userData.animParts;if(parts){parts.body.rotation.x=-.42+strike*.95;parts.head.rotation.x=-.55+strike*1.05;parts.legs.forEach((leg,i)=>leg.rotation.x=Math.sin(ap*17+i*Math.PI)*.72);parts.tail.rotation.x=Math.sin(ap*19)*.8;}}else{pet.rotation.z=0;pet.rotation.x=0;pet.scale.set(1,1,1);const parts=pet.userData.animParts;if(parts){parts.body.rotation.x=0;parts.head.rotation.x=0;}}const pa=pet.userData.animParts;if(pa){const moving=!petResting&&len>.08,phase=now*.012;pa.body.position.y=.48+Math.sin(now*.006)*.045+(moving?Math.abs(Math.sin(phase*1.35))*.09:0);if(moving){pet.rotation.z=Math.sin(phase*1.35)*.045;pet.rotation.x=Math.sin(phase*1.35+Math.PI/2)*.035;}pa.head.rotation.x=Math.sin(now*.0035)*.055;pa.ears.forEach((ear,i)=>{ear.rotation.z=Math.sin(now*.007+i*.8)*.12});pa.tail.rotation.x=Math.sin(now*.009)*.48;pa.tail.rotation.y=Math.sin(now*.006)*.2;pa.legs.forEach((leg,i)=>{leg.rotation.x=moving?Math.sin(phase+(i%2)*Math.PI)*.48:Math.sin(now*.004+i)*.035});const sg=pet.userData.speciesGroup;if(sg&&sg.userData.birdSpecies)sg.children.forEach((part)=>{if(part.userData.birdWing)part.rotation.z=Math.sin(now*.012)*.48;});}
if(pet.userData.attackChest){
 const duration=pet.userData.attackDuration||.66;
 const progress=Math.max(0,Math.min(1,1-pet.userData.attackTimer/duration));
 const bite=Math.sin(progress*Math.PI);
 const parts=pet.userData.animParts;
 if(parts){
  parts.body.rotation.x=-.12+bite*.32;
  parts.head.rotation.x=-.2+bite*1.12;
  parts.legs.forEach(function(leg,i){leg.rotation.x=Math.sin(progress*Math.PI+i*Math.PI)*.44;});
  parts.tail.rotation.x=Math.sin(progress*Math.PI*2)*.42;
 }
 if(!pet.userData.attackChestHit&&pet.userData.attackTimer<=duration*.55){
  pet.userData.attackChestHit=true;
  applyTreasureChestHitV1(pet.userData.attackChest);
 }
 if(pet.userData.attackCoinPile&&!pet.userData.attackCoinPileHit&&pet.userData.attackTimer<=duration*.55){
  pet.userData.attackCoinPileHit=true;
  applyCoinPileHitV1(pet.userData.attackCoinPile);
 }
 if(pet.userData.attackTimer<=0){
  pet.userData.attackChest=null;
  pet.userData.attackChestHit=false;
  pet.userData.attackCoinPile=null;
  pet.userData.attackCoinPileHit=false;
 }
}
if(!petResting&&!petCarried){
 const chest=pet.userData.attackChest;
 if(chest&&chest.parent){
  pet.rotation.y=Math.atan2(chest.position.x-pet.position.x,chest.position.z-pet.position.z);
 }else{
  const moveX=pet.position.x-pet.userData.lastFacingX,moveZ=pet.position.z-pet.userData.lastFacingZ;
  if(Number.isFinite(moveX)&&Number.isFinite(moveZ)&&Math.hypot(moveX,moveZ)>.015){
   pet.rotation.y=Math.atan2(moveX,moveZ);
  }else if(Math.hypot(player.position.x-pet.position.x,player.position.z-pet.position.z)>.1){
   pet.rotation.y=Math.atan2(player.position.x-pet.position.x,player.position.z-pet.position.z);
  }
 }
}
pet.userData.lastFacingX=pet.position.x;
pet.userData.lastFacingZ=pet.position.z;
if(currentWorld==='surface'&&onGround&&Math.abs(player.position.x)<1.8&&player.position.z>=conveyorStart&&player.position.z<conveyorEnd){
 player.position.z=Math.min(conveyorEnd,player.position.z+.035*dt);
}
const pickaxeSelected=['Каменная кирка','Бронзовая кирка','Железная кирка','Золотая кирка','Стальная кирка','Дамасская кирка'].includes(selected);
playerPickaxe.visible=pickaxeSelected||!!mineHold;
if(mineHold){playerArms[1].rotation.x=-.8+Math.sin(now*.04)*.35;playerArms[1].rotation.z=.34;}
const target=cameraTargetV33.set(player.position.x,player.position.y< -3?-7.7:0,player.position.z);let horizontal=10.5*Math.cos(cameraPitch);const desired=cameraDesiredV33.set(player.position.x+Math.sin(yaw)*horizontal,(player.position.y< -3?-7.7:0)+Math.max(3.2,2.8+Math.sin(cameraPitch)*10.5),player.position.z+Math.cos(yaw)*horizontal);desired.y=Math.max(player.position.y+2.6,desired.y);camera.position.lerp(desired,1-Math.pow(.82,dt));camera.position.y=Math.max(player.position.y+2.4,camera.position.y);camera.lookAt(target.x,target.y+1.15,target.z);if(mineHold){if(!mineHold.parent){stopMineHold()}else{let kind=mineHold.userData.hiddenKind||'Камень',need=mineDurationFor(kind);if(player.position.distanceTo(mineHold.position)>5){stopMineHold()}else if(Date.now()-mineHoldStart>=need&&!mineHoldDone){mineHoldDone=true;breakMineRock(mineHold);stopMineHold()}}}if(now-lastTargetCheck>(matchMedia('(max-width: 800px)').matches?360:240)){window.findTarget();let ib=document.getElementById('interactBtn');if(ib){const active=!!(currentTarget&&currentTarget.act);ib.classList.toggle('show',active);ib.style.display=active?'block':'none';ib.title=currentTarget&&currentTarget.o&&currentTarget.o.userData.type==='mineRock'?'Для добычи нужна '+({'Железо':'Бронзовая','Золото':'Железная','Алмаз':'Золотая','Дамасская руда':'Стальная'}[currentTarget.o.userData.hiddenKind]||'Каменная')+' кирка; удерживай кнопку':'';ib.textContent=currentTarget&&currentTarget.o&&currentTarget.o.userData.type==='mineRock'?'⛏ '+String(currentTarget.o.userData.hiddenKind||'Камень').toLocaleUpperCase('ru-RU')+' · '+({'Железо':'БРОНЗА','Золото':'ЖЕЛЕЗО','Алмаз':'ЗОЛОТО','Дамасская руда':'СТАЛЬ'}[currentTarget.o.userData.hiddenKind]||'КАМЕНЬ'):(currentTarget&&currentTarget.o&&currentTarget.o.userData.type==='crop'?(currentTarget.o.userData.ready?'СОБРАТЬ':'РАСТЁТ · ОСМОТРЕТЬ'):(currentTarget&&currentTarget.hint&&currentTarget.hint.includes('Поговорить')?'ОБЩАТЬСЯ':(currentTarget&&currentTarget.hint&&currentTarget.hint.includes('Яйцо')?'КУПИТЬ ЯЙЦО':(currentTarget&&currentTarget.hint&&currentTarget.hint.includes('Выйти из шахты')?'ВЫЙТИ ИЗ ШАХТЫ':(currentTarget&&currentTarget.hint&&currentTarget.hint.includes('портал')?'ВОЙТИ / ВЫЙТИ':'ДЕЙСТВИЕ')))))}lastTargetCheck=now}if(document.getElementById('sidePets').classList.contains('open')&&now-lastPetPanelRefresh>650){updateUI();lastPetPanelRefresh=now}const leafArray=leafGeo.attributes.position.array;for(let li=0;li<leafSeeds.length;li++){const q=leafSeeds[li],tt=now*.001*q.speed+q.phase;leafArray[li*3]=q.originX+Math.sin(tt)*1.5;leafArray[li*3+1]=1.4+(Math.sin(tt*.7)+1)*1.6;leafArray[li*3+2]=q.originZ+Math.cos(tt*.8)*1.5;}leafGeo.attributes.position.needsUpdate=true;for(const tr of groveTrees){tr.rotation.z=Math.sin(now*.0008+tr.userData.phase)*tr.userData.amp;tr.rotation.x=Math.cos(now*.00065+tr.userData.phase)*tr.userData.amp*.65;}updateCelestialBodiesV1(dayPhase,daylight,nightMix,sunArc);// v27 ambient flock and shopkeeper idle animation.

polishedNPCs.forEach((n,i)=>{const p=now*.001+n.userData.v27Phase;n.rotation.y=Math.PI+Math.sin(p*.7)*.035;n.position.y=Math.sin(p*1.4)*.018;});
renderer.render(scene,camera)}

// Expanded progression systems: crop catalogue, rarity eggs, pets, mutations, snacks and events.
const cropCatalog=[
 ['Морковь','🥕',220,1],['Клубника','🍓',360,1],['Кабачок','🥒',800,1],
 ['Томат','🍅',520,2],['Кукуруза','🌽',750,2],['Малина','🍇',650,2],
 ['Лимон','🍋',1100,2],['Ананас','🍍',1300,2],['Сахарный тростник','🎋',1100,2],['Дыня','🍈',1200,2],
 ['Абрикос','🍑',1500,2],['Черника','🫐',900,3],['Виноград','🍇',1600,3],
 ['Апельсин','🍊',1700,3],['Арбуз','🍉',900,3],['Кокос','🥥',1800,4],
 ['Помело','🍈',2200,4],['Перец','🌶️',1900,4],['Банан','🍌',2600,5],
 ['Манго','🥭',2600,5],['Тыква','🎃',3200,5],['Вишня','🍒',3600,5],
 ['Драгон фрукт','🐉',4200,6],['Конфетное дерево','🍭',9000,7]
];
const cropRarities={
 'Морковь':'Обычный','Клубника':'Обычный','Кабачок':'Обычный',
 'Томат':'Необычный','Кукуруза':'Необычный','Малина':'Необычный',
 'Лимон':'Необычный','Ананас':'Необычный','Сахарный тростник':'Необычный',
 'Дыня':'Необычный','Абрикос':'Необычный','Черника':'Редкий',
 'Виноград':'Редкий','Апельсин':'Редкий','Арбуз':'Редкий',
 'Кокос':'Сверхредкий','Помело':'Сверхредкий','Перец':'Сверхредкий',
 'Банан':'Эпический','Манго':'Эпический','Тыква':'Эпический',
 'Вишня':'Эпический','Драгон фрукт':'Легендарный','Конфетное дерево':'Мифический'
};
for(const k of Object.keys(seedStocks))delete seedStocks[k];for(const [n] of cropCatalog){const r=cropRarities[n]||'Обычный';seedStocks[n]=r==='Обычный'?5:r==='Необычный'?3:r==='Редкий'?2:r==='Сверхредкий'?1:r==='Эпический'?1:0;}seedStock=Object.values(seedStocks).reduce((a,b)=>a+b,0);nextSeedRestock=Date.now()+240000;
for(const [n] of cropCatalog)inventory[n+' семена']=inventory[n+' семена']||0;
const rareSeedRestockChancesV1={'Редкий':.2,'Сверхредкий':.08,'Эпический':.04};
function refreshRareSeedStocksV1(){
 const cycle=sharedWorldSeedV1?Math.floor((Date.now()-sharedWorldEpochV1)/240000):0;
 for(const [name] of cropCatalog){
  const chance=rareSeedRestockChancesV1[cropRarities[name]];
  if(chance!==undefined)seedStocks[name]=(sharedWorldSeedV1?sharedWorldRollV1('seed:'+name+':'+cycle):Math.random())<chance?1:0;
 }
 seedStock=Object.values(seedStocks).reduce((sum,quantity)=>sum+quantity,0);
}
refreshRareSeedStocksV1();
let observedSeedRestockV1=nextSeedRestock;
setInterval(function(){
 if(nextSeedRestock===observedSeedRestockV1)return;
 observedSeedRestockV1=nextSeedRestock;
 refreshRareSeedStocksV1();
 if(document.getElementById('modal').style.display==='block'&&document.getElementById('mt').textContent==='🌱 Магазин семян')openService('seeds');
},1000);
window.openSeedCatalogue=()=>{
 const rarityColors={'Обычный':'#b8d7b8','Необычный':'#65d68a','Редкий':'#68bbff','Сверхредкий':'#ba85ff','Эпический':'#ffbd66','Легендарный':'#ff7e9f','Мифический':'#f47dff'};
 const rows=cropCatalog.map(([name,emoji,price])=>{
  const rarity=cropRarities[name]||'Обычный';
  return `<div class="seed-row"><span class="pic">${emoji}</span><div class="seed-info"><b>${name}</b><span class="seed-rarity" style="--seed-rarity-color:${rarityColors[rarity]||'#fff'}">⭐ ${rarity}</span><small>В наличии: ${seedStocks[name]||0} · Цена: ${price*2} монет</small></div><button onclick="buySeedType('${name}',${price})">Купить · ${price*2}</button></div>`;
 }).join('');
 modal('🌱 Каталог семян','<p>Каждый сорт показан отдельной строкой. Редкие семена пополняются реже.</p><div class="seed-list">'+rows+'</div>');
};
const oldOpenService=openService;openService=function(type){if(type==='seeds'){openSeedCatalogue();return}return oldOpenService(type)};
// Rarity egg tiers with user-provided prices; random egg is deliberately equally weighted across pets.
const eggTiers=[['Обычный',800,'🐱 🐶 🐦 🐿️ 🕊️'],['Необычный',4500,'🐦 🕊️ 🐦‍⬛ 🐿️ 🐱🐶'],['Редкий',10000,'🦎 🐟 🐠 🦆 🐸 🦢'],['Сверхредкий',13000,'🦊 ✨'],['Эпический',30000,'🦌 🐗 🐕🐬 🐹 🐀'],['Легендарный',100000,'🐷 🐖 🧙 🦖 🐭'],['Мифический',500000,'🦏 🦒 🐻 🦝 🐍 🐢 🦍'],['Космический',1200000,'👨‍🚀 🪳 🐪 🦙 🦎 🐄 🐓 🦒'],['Токсический',3000000,'☣️ 🦇 🕊️🎁 🐹🦖 🦎 🐟 🐠 🐸 🦢']];
const petDefs=[
// name, icon, damage, HP, rarity, relative hatch weight
['Кот','🐱',2,28,'Обычный',50],['Собака','🐶',2.5,34,'Обычный',45],['Воробей','🐦',3.5,22,'Обычный',20],['Белка','🐿️',5,30,'Обычный',5],['Голубь','🕊️',6,32,'Обычный',1],
['Серый воробей','🐦',7,42,'Необычный',40],['Белый голубь','🕊️',8,48,'Необычный',30],['Серая чайка','🐦‍⬛',10,55,'Необычный',10],['Серая белка','🐿️',12,62,'Необычный',8],['Котопёс','🐱🐶',15,70,'Необычный',2],
['Молёк','🦎',16,72,'Редкий',50],['Рыба','🐟',18,78,'Редкий',20],['Щука','🐠',21,84,'Редкий',10],['Утка','🦆',19,90,'Редкий',6],['Лягушка','🐸',24,96,'Редкий',3],['Лебедь','🦢',27,105,'Редкий',1],
['Фенек','🦊',31,118,'Сверхредкий',55],['Светлячок','✨',34,110,'Сверхредкий',45],
['Олень','🦌',42,145,'Эпический',70],['Кабан','🐗',46,165,'Эпический',65],['Собака с головой дельфина','🐕🐬',50,155,'Эпический',30],['Хомяк в деловом костюме','🐹',54,175,'Эпический',16],['Крыса Рито','🐀',60,190,'Эпический',3],
['Поросёнок Джордж','🐷',68,210,'Легендарный',25],['Папа-свин','🐖',74,230,'Легендарный',20],['Ведьма','🧙',82,220,'Легендарный',19],['Динозавр с головой щуки','🦖',90,250,'Легендарный',5],['Мама свинки Джорджика','🐽',96,270,'Легендарный',2],['Хозяин мыши Рито','🐭',105,280,'Легендарный',1],
['Носорог','🦏',118,320,'Мифический',90],['Жираф с головой мышонка Рито','🦒🐭',125,340,'Мифический',60],['Белый медведь Ждёт','🐻‍❄️',132,360,'Мифический',20.26],['Енот на электросамокате','🦝🛴',140,330,'Мифический',5.13],['Змея','🐍',146,350,'Мифический',4],['Черепаха','🐢',150,390,'Мифический',60.60],['Горилла','🦍',158,410,'Мифический',1],['Белый медведь Ждёт с руками гориллы','🐻‍❄️🦍',170,440,'Мифический',.5],
['Кот в скафандре','🐱‍🚀',185,470,'Космический',60],['Таракан','🪳',190,450,'Космический',50],['Верблюд','🐪',198,500,'Космический',1],['Лама','🦙',205,490,'Космический',5.55],['Ягуана','🦎',212,510,'Космический',8],['Хамелеон','🦎',220,520,'Космический',12],['Польская корова','🐄',228,560,'Космический',30],['Петух','🐓',235,530,'Космический',50],['Жираф','🦒',245,580,'Космический',8.99],
['Кислотный плевун','☣️',260,620,'Токсический',40],['Летучая мышь с крыльями птеранодона','🦇',270,640,'Токсический',20],['Голубь с токсичным зелёным подарком','🕊️🎁',280,650,'Токсический',10],['Морская свинка на Ти-рексе','🐹🦖',295,690,'Токсический',1],['Молёк токсичный','🦎',300,680,'Токсический',15],['Рыба токсичная','🐟',310,700,'Токсический',12],['Щука токсичная','🐠',320,720,'Токсический',8],['Лягушка токсичная','🐸',330,740,'Токсический',6],['Лебедь токсичный','🦢',340,760,'Токсический',3]
];
function petChance(p){let list=petDefs.filter(q=>q[4]===p[4]);return list.length?1/list.length:1}function eggTierChance(tier){let weights=eggLooks.map(e=>e.name==='Редкий'?1/12:(e.weight/88)*(11/12));let total=weights.reduce((a,b)=>a+b,0),i=eggLooks.findIndex(x=>x.name===tier);return i>=0?weights[i]/total:0}function oneIn(v){return '1 из '+Math.max(1,Math.round(1/Math.max(v,1e-9)))}
function pickPetForTier(tier){let list=petDefs.filter(p=>p[4]===tier);if(!list.length)list=petDefs.filter(p=>p[4]==='Обычный');let total=list.reduce((sum,p)=>sum+(p[5]||1),0),roll=Math.random()*total;for(const p of list){roll-=(p[5]||1);if(roll<=0)return p}return list[list.length-1]}
const petAbilityRaritiesV1=['Эпический','Легендарный','Мифический','Космический','Токсический'];
const petAbilityStylesV1=[
 {name:'Яростный наскок',kind:'damage'},
 {name:'Крепкая шкура',kind:'guard'},
 {name:'Второе дыхание',kind:'energy'}
];
function abilityForPetV1(p){
 const tier=petAbilityRaritiesV1.indexOf(p[4]);
 if(tier<0)return '';
 const petsOfTier=petDefs.filter(function (candidate) { return candidate[4]===p[4]; });
 const index=petsOfTier.indexOf(p);
 const style=petAbilityStylesV1[(index+tier)%petAbilityStylesV1.length];
 if(style.kind==='damage'){
  const amount=[12,18,22][tier%3];
  return style.name+' «'+p[0]+'» · +'+amount+'% урона';
 }
 if(style.kind==='guard')return style.name+' «'+p[0]+'» · −15% урона босса';
 return style.name+' «'+p[0]+'» · +20% восстановления энергии';
}
window.rollHatchPet=function(){let p=window.currentEggTier==='__RANDOM__'?petDefs[Math.floor(Math.random()*petDefs.length)]:pickPetForTier(window.currentEggTier||'Обычный');let inside=petChance(p),global=inside*eggTierChance(p[4]);return {name:p[0],emoji:p[1],damage:p[2],hp:p[3],rarity:p[4],ability:abilityForPetV1(p),chance:inside,globalChance:global}};
const tapHatchBeforeAbilitiesV1=window.tapHatch;
window.tapHatch=function(event){
 const countBefore=petRoster.length;
 const result=tapHatchBeforeAbilitiesV1(event);
 if(petRoster.length>countBefore){
  const petRecord=petRoster[petRoster.length-1];
  if(petAbilityRaritiesV1.includes(petRecord.rarity)&&!petRecord.ability){
   const definition=petDefs.find(function (candidate) { return candidate[0]===petRecord.name; });
   if(definition)petRecord.ability=abilityForPetV1(definition);
   updateUI();
  }
 }
 return result;
};
window.buyTierEgg=()=>say('Яйца можно получить только на конвейере.');
window.buyRandomEgg=()=>say('Случайные яйца пока отключены.');
const oldShop=shop;shop=function(){oldShop();let mb=document.getElementById('mb');mb.insertAdjacentHTML('beforeend',`<hr><b>❤️ Лечение</b><button onclick="buyHeal()">Аптечка · 650 монет (+45 HP)</button>`)};
window.buyDiamondItem=(kind)=>{const items={training:{cost:12,run:()=>{petRoster.forEach(p=>p.damage=Math.max(1,Math.round(p.damage*1.05*10)/10));say('Все питомцы стали сильнее на 5%!')}},medkits:{cost:5,run:()=>{inventory['Аптечка']=(inventory['Аптечка']||0)+3;say('Куплено 3 аптечки')}},fertilizer:{cost:4,run:()=>{inventory['Удобрение']=(inventory['Удобрение']||0)+5;say('Куплено 5 удобрений')}},luck:{cost:8,run:()=>{window.eggLuckUntil=Date.now()+600000;say('Талисман удачи активен 10 минут: шанс редких яиц на конвейере повышен')}}};let item=items[kind];if(!item)return;if(diamonds<item.cost){say('Не хватает алмазов');return}diamonds-=item.cost;item.run();updateUI()};
window.buyHeal=()=>{if(coins<650){say('Не хватает монет');return}coins-=650;playerHP=Math.min(100,playerHP+45);updateUI();say('Здоровье восстановлено')};window.buySnack=()=>{if(coins<400){say('Не хватает монет');return}coins-=400;inventory['Вкусняшка']=(inventory['Вкусняшка']||0)+1;updateUI();say('Вкусняшка добавлена в инвентарь')};
window.feedPet=function(){if(petEnergy>2.25){say('Питомец пока не отдыхает. Подожди, пока он устанет.');return}let foods=Object.keys(inventory).filter(k=>inventory[k]>0&&(['Яблоко','Морковь','Клубника','Малина','Черника','Кокос','Драгон фрукт','Ананас','Виноград','Арбуз','Дыня','Манго','Абрикос','Перец','Тыква','Кабачок','Помело','Сахарный тростник','Конфетное дерево'].includes(k)||fruitMutationPool.some(q=>k.endsWith(' · '+q[0]))));let food=foods[0];if(!food){say('Нужны фрукты из урожая');return}inventory[food]--;let bonus=fruitMutationPool.find(q=>food.endsWith(' · '+q[0]));let heal=bonus?3:2,energy=bonus?2.5:1.8;petHP=Math.min(petRoster.find(p=>p.name===activePetName)?.hp||petHP,petHP+heal);petEnergy=Math.min(5,petEnergy+energy);let active=petRoster.find(p=>p.name===activePetName);if(active){active.hp=petHP;active.energy=petEnergy}updateUI();say('Питомец поел '+food+' и восстановил HP и энергию')};
// Make each pet's combat contribution distinct; keep all pets in collection, maximum three equipped slots.
const oldChoosePet=choosePet;choosePet=function(i){let p=petRoster[i];if(!p)return;petDamage=p.damage||Math.max(1,Math.round((i+1)*1.5));petHP=p.hp||10;activePetAbility=p.ability||'';oldChoosePet(i)};
// Farm seed restock every four minutes and a broader set of fruit-bearing plants.
function restockSeeds(){const chanceByRarity={'Обычный':.95,'Необычный':.72,'Редкий':.48,'Сверхредкий':.27,'Эпический':.13,'Мифический':.045};for(const [n] of cropCatalog){let chance=chanceByRarity[cropRarities[n]]||.1;if(Math.random()<chance)seedStocks[n]=Math.min(4,(seedStocks[n]||0)+1)}seedStock=Object.values(seedStocks).reduce((a,b)=>a+b,0);nextSeedRestock=Date.now()+240000;const modalTitle=document.getElementById('mt');if(document.getElementById('modal').style.display==='block'&&modalTitle&&modalTitle.textContent.includes('Каталог семян'))openSeedCatalogue();}
setInterval(restockSeeds,240000);
// Crop mutations and variable plant size. Mutation labels are shown when harvesting.
const mutationPool=[['Большой',.065,1.35],['Длинные корни',.035,1.18],['Вторая голова',.018,1.45],['Полголовы',.009,1.55],['Третья голова',.0012,1.85]];
const fruitMutationPool=[['Золотые',.012,1.5],['Сияющие',.008,1.35],['Сочные',.018,1.2],['Кристальные',.003,2]];
function rollFruitMutationV40(){
  if(Date.now()<activeWeatherUntil&&Number.isInteger(activeWeatherBonus.fruitMutationIndex)&&activeWeatherBonus.fruitMutationIndex>=0&&Math.random()<(activeWeatherBonus.fruitMutationChance||0))return fruitMutationPool[activeWeatherBonus.fruitMutationIndex]||null;
  return fruitMutationPool.find(q=>Math.random()<Math.min(.18,q[1]+(Date.now()<activeWeatherUntil?(activeWeatherBonus.fruit||0):0)))||null;
}
let activeWeatherBonus={mutation:0,growth:1,stone:0,big:0,roots:0,cosmic:0,fruit:0,fruitSize:1,energy:1,fruitMutationIndex:-1,fruitMutationChance:0};let activeWeatherUntil=0;const oldPlant=plantOnFarm;plantOnFarm=function(x,y){if(window.__plantCallLock)return true;window.__plantCallLock=true;try{let before=crops.length,ok=oldPlant(x,y);if(crops.length>before){let c=crops[crops.length-1],pool=mutationPool.map(q=>[q[0],Math.min(.28,q[1]+(q[0]==='Большой'?activeWeatherBonus.big:q[0]==='Длинные корни'?activeWeatherBonus.roots:activeWeatherBonus.mutation)),q[2]]);if(activeWeatherBonus.cosmic>0)pool.push(['Космическое сияние',activeWeatherBonus.cosmic,1.5]);let m=pool.find(q=>Math.random()<q[1]);c.mutation=m?m[0]:'Обычное';c.mutationScale=m?m[2]:1;c.mass=c.sizeMultiplier*c.mutationScale*(c.mutation==='Большой'?1.35:1);c.fruitCount=(c.baseFruitCount||c.fruitCount||1)*(c.mutation==='Вторая голова'?2:c.mutation==='Третья голова'?3:1);if(c.mutation==='Полголовы')c.fruitCount=1;if(c.mutation==='Длинные корни'){c.fruitSizeMultiplier=1.35;c.fruitCount=Math.max(1,Math.round(c.fruitCount*.85));}if(m){if(m[0]==='Вторая голова'||m[0]==='Третья голова'){let heads=m[0]==='Третья голова'?2:1;for(let hi=0;hi<heads;hi++){let clone=c.mesh.clone();clone.position.x+=(hi+1)*.62;clone.scale.setScalar(.82);c.mesh.add(clone);(c.extraHeads||(c.extraHeads=[])).push(clone)}}if(m[0]==='Полголовы'){c.fruitSizeMultiplier=1.55;}say('Мутация растения: '+m[0])}c.mesh.userData.mutation=c.mutation;}return ok;}catch(err){console.error('Planting error',err);say('Не удалось посадить — попробуй ещё раз');return true;}finally{window.__plantCallLock=false;}};
// Weather event cycle: each event grants a temporary harvest mutation bonus, no destructive terrain effects.
const weatherEvents=[{name:'☄️ Метеорит',desc:'Редкий шанс кристальных плодов +2%',fruit:.02,cosmic:.01,fruitMutationIndex:3,fruitMutationChance:.22},{name:'🌕 Луна близко',desc:'Шанс длинных корней +5%, плоды крупнее',roots:.05,fruitSize:1.25,fruitMutationIndex:1,fruitMutationChance:.18},{name:'☀️ Опасное солнце',desc:'Шанс мутации «Большой» +8%',big:.08,growth:1.1,fruitMutationIndex:0,fruitMutationChance:.16},{name:'🌎 Землетрясение',desc:'Камень и руда при добыче +2',stone:2},{name:'🌧️ Дождь',desc:'Растения растут на 35% быстрее',growth:1.35,roots:.015,fruitMutationIndex:2,fruitMutationChance:.18},{name:'🌋 Вулканическое извержение',desc:'Урожай +25%, шанс огненных плодов',growth:1.25,fruit:.025,fruitMutationIndex:0,fruitMutationChance:.2},{name:'☄️ Метеоритный дождь',desc:'Шанс мутаций растений +8%',mutation:.08,fruit:.01,fruitMutationIndex:3,fruitMutationChance:.2},{name:'👽 Инопланетяне',desc:'Шанс космической мутации +3%',cosmic:.03,fruit:.015,fruitMutationIndex:3,fruitMutationChance:.22},{name:'⚡ Взрыв электростанции',desc:'Шанс мутации растений +10%, энергия питомцев восстанавливается быстрее',mutation:.10,energy:1.5,fruitMutationIndex:2,fruitMutationChance:.16}];
// v29 weather cycle is scheduled below with visible rain and longer, balanced events.
// Distinct mine-boss data and more readable boss rewards / attack tuning.
const bossBalance=[
 ['Пушистый слизень',90,.2,120,1,'Обычный',100,7000,'Мягкий толчок'],['Каменный жук',135,.3,180,3,'Обычный',72,35000,'Каменный панцирь'],
 ['Лесной голем',110,.6,220,4,'Обычный',100,45000,'Корни из земли'],['Каменный титан',190,.8,360,9,'Необычный',85,60000,'Каменный обвал'],['Лавовый зверь',280,1.1,520,18,'Редкий',70,75000,'Огненная волна'],['Кристальный страж',340,1.3,650,24,'Редкий',65,80000,'Кристальные осколки'],['Пустынный скорпион',460,1.6,850,35,'Сверхредкий',55,95000,'Ядовитое жало'],['Лунный волк',620,2.0,1200,55,'Эпический',45,120000,'Лунный рывок'],['Грибной великан',760,2.2,1450,68,'Эпический',42,125000,'Споры замедления'],['Железный рыцарь',980,2.8,1900,90,'Легендарный',32,150000,'Удар щитом'],['Грозовой дракон',1250,3.2,2400,120,'Легендарный',28,165000,'Молния по земле'],['Ледяной медведь',1600,3.8,3100,160,'Мифический',20,210000,'Ледяное дыхание'],['Песчаный червь',1950,4.4,3800,190,'Мифический',18,225000,'Подземный бросок'],['Теневой страж',2400,5.0,4800,240,'Космический',12,270000,'Теневой разлом'],
 ['КИСЛОТНЫЙ БОСС',1450,4.2,2600,135,'Токсический',10,300000,'Кислотный плевок'],['РУДНЫЙ ГОЛЕМ',4200,6.8,8200,420,'Мифический',7,360000,'Рудный обвал'],['КРИСТАЛЬНЫЙ СТРАЖ',5200,7.4,10500,520,'Космический',5,420000,'Кристальный залп'],['КРИСТАЛЬНЫЙ ДРАКОН',2100,4.8,4200,210,'Мифический',16,240000,'Кристальный шторм'],['ЛАВОВЫЙ ТИТАН',2800,5.6,5600,280,'Космический',10,300000,'Лавовый метеор'],['ПОДЗЕМНЫЙ КОЛОСС',3400,6.2,6800,340,'Космический',8,330000,'Сейсмический удар'],['ЗВЁЗДНЫЙ ХРАНИТЕЛЬ',2600,4.2,5200,220,'Мифический',70,60000,'Звёздный луч']
];
for(const b of bosses){const typeInfo=bossTypes.find(info=>info.name.toLowerCase()===String(b.userData.bossName).toLowerCase());b.userData.baseScale=b.userData.baseScale||(typeInfo&&typeInfo.scale)||(b.userData.mineBoss?1.75:1);let row=bossBalance.find(x=>x[0].toLowerCase()===String(b.userData.bossName).toLowerCase());if(row){b.userData.maxHp=row[1];b.userData.hp=row[1];b.userData.damage=row[2];b.userData.damagePerSecond=row[2];b.userData.reward=row[3];b.userData.minPower=row[4];b.userData.rarity=row[5];b.userData.spawnChance=row[6]??100;b.userData.spawnDelay=row[7]??45000;b.userData.abilityName=row[8]||'Особая атака';b.userData.attackCooldown=0;b.userData.strikeCooldown=0;b.userData.attackStyle=(bosses.indexOf(b)+(b.userData.mineBoss?2:0))%6;if(b.userData.nameTag?.userData?.setText)b.userData.nameTag.userData.setText(b.userData.bossName+'\n'+row[5]+' · HP '+row[1]+'\nУРОН '+row[2]+'/с · МИН. СИЛА '+row[4]+'\n'+row[8]);}}

// Increase boss durability for a longer progression-focused fight. Keep the health bars and labels in sync.
for(const b of bosses){const factor=b.userData.mineBoss?3:2.5;b.userData.maxHp=Math.round((b.userData.maxHp||b.userData.hp||100)*factor);b.userData.hp=b.userData.maxHp;if(b.userData.nameTag?.userData?.setText){const u=b.userData;b.userData.nameTag.userData.setText(u.bossName+'\n'+(u.rarity||'Босс')+' · HP '+u.maxHp+'\nУРОН '+(u.damage||1)+'/с · МИН. СИЛА '+(u.minPower||1)+'\n'+(u.abilityName||'Особая атака'));}}

function bossWorldOf(b){return b.userData.world||(b.userData.mineBoss?'mine':'surface');}
function bossWorldMatches(b){return bossWorldOf(b)===currentWorld;}
function bossSpawnPosition(b){const world=bossWorldOf(b);if(world==='mine')return{x:-22+Math.random()*116,y:-7.7,z:48+Math.random()*112};if(world==='star'){const a=Math.random()*Math.PI*2,r=25+Math.random()*27;return{x:480+Math.cos(a)*r,y:0,z:480+Math.sin(a)*r};}const a=Math.random()*Math.PI*2,r=108+Math.random()*48;return{x:Math.cos(a)*r,y:0,z:Math.sin(a)*r};}
const bossSceneryRockGeometryV1=new THREE.IcosahedronGeometry(1,0),bossSceneryCrystalGeometryV1=new THREE.OctahedronGeometry(1,0);
const bossSceneryRockMaterialV1=mat(0x68706a),bossSceneryCrystalMaterialV1=mat(0x54d8e6),bossSceneryGlowMaterialV1=mat(0xe4c56b);
function createBossSceneryV1(b){
 const group=new THREE.Group(),world=bossWorldOf(b);
 for(let i=0;i<5;i++){
  const angle=i*Math.PI*2/5+(bosses.indexOf(b)%3)*.28,radius=14+(i%3)*2.7;
  const rock=new THREE.Mesh(bossSceneryRockGeometryV1,bossSceneryRockMaterialV1);
  rock.position.set(Math.cos(angle)*radius,.25,Math.sin(angle)*radius);
  rock.scale.set(.9+(i%2)*.55,.55+(i%3)*.24,.8+(i%2)*.35);
  rock.rotation.set(i*.31,i*.7,i*.22);rock.castShadow=true;rock.receiveShadow=true;group.add(rock);
  if(i%2===0){
   const crystal=new THREE.Mesh(bossSceneryCrystalGeometryV1,world==='mine'?bossSceneryGlowMaterialV1:bossSceneryCrystalMaterialV1);
   crystal.position.set(Math.cos(angle)* (radius+1),.85,Math.sin(angle)*(radius+1));
   crystal.scale.set(.48,.95,.48);crystal.rotation.y=i*.4;crystal.castShadow=true;group.add(crystal);
  }
 }
 group.position.set(b.position.x,bossWorldOf(b)==='mine'?-7.7:0,b.position.z);
 group.userData.world=world;group.visible=false;scene.add(group);b.userData.scenery=group;
}
for(const boss of bosses)createBossSceneryV1(boss);
let bossSpawnSchedulerV1=0;
function spawnBossFromPoolV1(){
 const eligible=bosses.filter(b=>{
  if(b.parent)return false;
  const world=bossWorldOf(b),cap=world==='star'?1:world==='mine'?3:4;
  return bosses.filter(other=>other.parent&&bossWorldOf(other)===world).length<cap;
 });
 if(!eligible.length)return;
 const total=eligible.reduce((sum,b)=>sum+Math.max(0,Number(b.userData.spawnChance)||0),0);
 if(total<=0)return;
 let roll=Math.random()*total,boss=eligible[eligible.length-1];
 for(const candidate of eligible){roll-=Math.max(0,Number(candidate.userData.spawnChance)||0);if(roll<=0){boss=candidate;break;}}
 const world=bossWorldOf(boss),point=bossSpawnPosition(boss);
 boss.position.set(point.x,point.y,point.z);boss.userData.homeX=point.x;boss.userData.homeZ=point.z;
 boss.userData.hp=boss.userData.maxHp;boss.userData.attackCooldown=0;boss.userData.strikeCooldown=0;
 boss.visible=currentWorld===world;scene.add(boss);
 if(boss.userData.nameTag){boss.userData.nameTag.position.set(point.x,world==='mine'?-2.2:5,point.z-3);boss.userData.nameTag.visible=boss.visible;scene.add(boss.userData.nameTag);}
 if(boss.userData.arena){boss.userData.arena.position.set(point.x,-.1,point.z);boss.userData.arena.visible=boss.visible;scene.add(boss.userData.arena);}
 if(boss.userData.scenery){boss.userData.scenery.position.set(point.x,world==='mine'?-7.7:0,point.z);boss.userData.scenery.visible=true;}
 if(currentWorld===world)say('Появился босс: '+boss.userData.bossName);
}
function scheduleBossSpawn(b){if(b&&b.userData.scenery)b.userData.scenery.visible=false;if(!bossSpawnSchedulerV1)bossSpawnSchedulerV1=setInterval(()=>{if(!window.__petWorldNetApi?.online)spawnBossFromPoolV1()},30000);}
for(const b of bosses){if(b.parent)scene.remove(b);if(b.userData.nameTag&&b.userData.nameTag.parent)b.userData.nameTag.parent.remove(b.userData.nameTag);if(b.userData.arena&&b.userData.arena.parent)b.userData.arena.parent.remove(b.userData.arena);b.visible=false;scheduleBossSpawn(b);}
// Heal bought in shop is usable while fighting; defeat resets the boss and returns the player to their home plot.
window.currentEggTier=window.currentEggTier||'Обычный';


// Mine progression, home pet bed and pet survival rules.
// Defeated pets return home and recover after a short cooldown.
const homeFarm=farms[0];
/* Beds are player-placed on the marked green lawn. */
let petFainting=false;
window.handlePetDefeat=function(){
 if(petFainting)return;
 const active=petRoster.find(p=>p.name===activePetName);
 if(!active)return;
 petFainting=true;const petId=active.uid,maxHp=active.hpMax||Math.max(14,Number(active.hp)||14);
 active.hpMax=maxHp;active.hp=0;active.energy=0;petHP=0;petEnergy=0;petResting=false;petCarried=false;pet.visible=false;
 updateUI();say('Питомец вымотался и временно отступил. Он не потерян!');
 setTimeout(()=>{
  petFainting=false;const recovered=petRoster.find(p=>p.uid===petId);if(!recovered)return;
  recovered.hp=Math.max(1,Math.ceil((recovered.hpMax||maxHp)*.35));recovered.energy=1.5;
  if(recovered.name===activePetName){petHP=recovered.hp;petEnergy=recovered.energy;pet.visible=petEquipped;pet.position.set(player.position.x+1,player.position.y,player.position.z+1);}
  updateUI();if(recovered.name===activePetName)say(recovered.name+' вернулся: '+recovered.hp+' HP и немного энергии.');
 },12000);
};
// Keep mining rewards gated by the current pickaxe tier. More valuable deposits take longer to break.
window.tradeOre=(ore,cost)=>{cost=Math.max(1,Number(cost)||1);if((inventory['Камень']||0)<cost){say('Нужно '+cost+' камня для обмена');return}inventory['Камень']-=cost;inventory[ore]=(inventory[ore]||0)+1;updateUI();openService('forge');say('Обмен: получено '+ore)};
// Make the forge a real progression station with all ingot recipes, stone exchange and boss-gated tools.
const previousOpenService=openService;
openService=function(type){if(type!=='forge')return previousOpenService(type);modal('🔥 Кузница и большая печь',`<p><b>Ресурсы:</b> 🪨 Камень ${inventory['Камень']||0} · ⚫ Уголь ${inventory['Уголь']||0} · 🟠 Медь ${inventory['Медь']||0} · ⚪ Олово ${inventory['Олово']||0} · ⛓️ Железо ${inventory['Железо']||0} · 🟡 Золото ${inventory['Золото']||0} · 💎 Алмазы ${inventory['Алмаз']||0}</p><p><b>Обмен камня:</b> 25 → уголь · 35 → медь · 40 → олово · 55 → железо · 85 → золото · 180 → алмаз.</p><button onclick="tradeOre('Уголь',25)">25 камня → 1 уголь</button><button onclick="tradeOre('Медь',35)">35 камня → 1 медь</button><button onclick="tradeOre('Олово',40)">40 камня → 1 олово</button><button onclick="tradeOre('Железо',55)">55 камня → 1 железо</button><button onclick="tradeOre('Золото',85)">85 камня → 1 золото</button><button onclick="tradeOre('Алмаз',180)">180 камня → 1 алмаз</button><hr><b>🔥 Плавка в печи</b><button onclick="smelt('Медный слиток','Медь',3)">3 медной руды + 1 уголь → медный слиток</button><button onclick="smelt('Оловянный слиток','Олово',3)">3 оловянной руды + 1 уголь → оловянный слиток</button><button onclick="smelt('Железный слиток','Железо',3)">3 железной руды + 1 уголь → железный слиток</button><button onclick="smelt('Золотой слиток','Золото',3)">3 золотой руды + 1 уголь → золотой слиток</button><button onclick="smeltBronze()">1 медный слиток + 1 оловянный слиток + 1 уголь → бронзовый слиток</button><button onclick="smeltSteel()">5 железа + 5 угля → стальной слиток</button><button onclick="smeltDamascus()">5 стальных слитков → дамасский слиток</button><hr><b>⛏️ Улучшение кирки</b><p>Порядок: каменная → бронзовая → железная → золотая → стальная → дамасская. Для каждого улучшения нужно победить босса.</p><button onclick="upgradePick('Бронзовая кирка','Бронзовый слиток',4,'Кислотный босс')">Бронзовая: 4 бронзы + победа над Кислотным боссом</button><button onclick="upgradePick('Железная кирка','Железный слиток',6,'Кристальный дракон')">Железная: 6 железа + победа над Кристальным драконом</button><button onclick="upgradePick('Золотая кирка','Золотой слиток',8,'Лавовый титан')">Золотая: 8 золота + победа над Лавовым титаном</button><button onclick="upgradePick('Стальная кирка','Стальной слиток',10,'Подземный колосс')">Стальная: 10 стали + победа над Подземным колоссом</button><button onclick="upgradePick('Дамасская кирка','Дамасский слиток',3,'Рудный голем')">Дамасская: 3 дамасских слитка + победа над Рудным големом</button>`)};
// Boss attacks can also injure the active companion while it is fighting in melee.
const previousBossUpdate=bossUpdate;
bossUpdate=function(dt,now){previousBossUpdate(dt,now);if(!petEquipped||petCarried||!pet.visible||!activePetName)return;const active=petRoster.find(p=>p.name===activePetName);if(!active)return;for(const b of bosses){if(!b.parent||!bossWorldMatches(b))continue;if(player.position.distanceTo(b.position)<17&&Math.random()<.0025*dt){petHP=Math.max(0,petHP-1);active.hp=petHP;if(petHP<=0){window.handlePetDefeat();break}}}};


// Two companion slots: equipped pets are kept separate from the pet collection.
const equippedPetIds=new Set();
const starterPet=petRoster.find(p=>p.uid==='starter')||petRoster[0];
if(starterPet){equippedPetIds.add(starterPet.uid);}
const secondPetModel=pet.clone(true);secondPetModel.visible=false;scene.add(secondPetModel);
let secondPetTarget=null;
window.toggleEquipPet=function(i){const p=petRoster[i];if(!p)return;const id=p.uid||(p.uid='pet_'+Date.now()+'_'+i);
 if(equippedPetIds.has(id)){if(equippedPetIds.size===1){say('Нужно оставить хотя бы одного питомца экипированным');return;}equippedPetIds.delete(id);if(activePetName===p.name){const next=petRoster.find(q=>equippedPetIds.has(q.uid));if(next){const ni=petRoster.indexOf(next);window.choosePet(ni);}}say(p.name+' снят с экипировки');}
 else {if(equippedPetIds.size>=2){say('В начале можно экипировать максимум 2 питомцев');return;}equippedPetIds.add(id);if(equippedPetIds.size===1)window.choosePet(i);say(p.name+' экипирован');}
 secondPetModel.visible=equippedPetIds.size>1;updateUI();};
const baseUpdateUIBeforeSlots=updateUI;
window.updateUI=function(){
 baseUpdateUIBeforeSlots();
 const totalPower=petRoster.filter(p=>equippedPetIds.has(p.uid)).reduce((a,p)=>a+(Number(p.damage)||1)*10+Math.sqrt(Math.max(1,Number(p.hp)||14))*2,0);
 const powerEl=document.getElementById('powerValue');if(powerEl)powerEl.textContent=Math.max(0,totalPower);
 const cards=document.getElementById('petCards');if(cards){
  const equipped=petRoster.map((p,i)=>({p,i})).filter(x=>equippedPetIds.has(x.p.uid));
  const stored=petRoster.map((p,i)=>({p,i})).filter(x=>!equippedPetIds.has(x.p.uid));
  const card=({p,i})=>`<div class="pet-card"><div class="pet-avatar item-model">${p.emoji||'🐾'}</div><div><b>${p.name}</b><div class="pet-stats">❤️ HP: ${p.hp??14}<br>⚔️ Урон: ${p.damage??1}<br>⭐ ${p.rarity||'Обычный'}${p.ability?' · ✨ '+p.ability:''}<br>${equippedPetIds.has(p.uid)?'ЭКИПИРОВАН':'В ИНВЕНТАРЕ'}</div></div><button onclick="toggleEquipPet(${i})">${equippedPetIds.has(p.uid)?'Снять':'Экипировать'}</button><button onclick="choosePet(${i})">Выбрать активным</button></div>`;
  cards.innerHTML='<h4>⚔️ Экипированы ('+equipped.length+'/2)</h4>'+(equipped.map(card).join('')||'<p>Пока никого нет</p>')+'<hr><h4>🎒 В инвентаре ('+stored.length+')</h4>'+(stored.map(card).join('')||'<p>Питомцев в запасе нет</p>');
 }
 const bag=document.getElementById('bagPanel');if(bag){const entries=Object.entries(inventory).filter(([k,v])=>v>0);const icons={'Камень':'🪨','Уголь':'⚫','Медь':'🟠','Олово':'⚪','Железо':'⛓️','Золото':'🟡','Алмаз':'💎','Медный слиток':'🟠','Оловянный слиток':'⚪','Железный слиток':'🔩','Золотой слиток':'🟡','Бронзовый слиток':'🟤','Стальной слиток':'⚙️','Дамасский слиток':'🔷','Каменная кирка':'⛏️','Бронзовая кирка':'⚒️','Железная кирка':'⛏️','Золотая кирка':'🪓','Стальная кирка':'⚒️','Дамасская кирка':'🔱','Аптечка':'🧰','Аптечка питомца':'💚','Редкая вкусняшка':'🍬','Вкусняшка':'🍬','Аптечка':'🧰','Удобрение':'🧪'};bag.innerHTML='<b>🎒 Предметы</b><div class="item-grid">'+entries.map(([k,v])=>`<button class="item-tile" onclick="selectItem('${k.replace(/'/g,"\\'")}')"><span class="item-model">${icons[k]||'📦'}</span><b>${k}</b><small>×${v}</small></button>`).join('')+'</div>';}
};
// Add a second visible companion model that follows the player independently.
const oldAnimateForSecondPet=animate;
const originalPetUpdateUI=updateUI;
const petModelTicker=setInterval(()=>{if(!secondPetModel||!secondPetModel.visible)return;const p=petRoster.find(q=>equippedPetIds.has(q.uid)&&q.name!==activePetName);if(!p){secondPetModel.visible=false;return;}const angle=player.rotation.y;const tx=player.position.x-Math.sin(angle)*1.5+Math.cos(angle)*.9;const tz=player.position.z-Math.cos(angle)*1.5-Math.sin(angle)*.9;secondPetModel.position.x+=(tx-secondPetModel.position.x)*.18;secondPetModel.position.z+=(tz-secondPetModel.position.z)*.18;secondPetModel.position.y=player.position.y+Math.sin(performance.now()*.006)*.07;secondPetModel.rotation.y=angle;const ap=secondPetModel.userData.animParts;if(ap){ap.tail.rotation.x=Math.sin(performance.now()*.009)*.48;ap.head.rotation.x=Math.sin(performance.now()*.004)*.05;ap.legs.forEach((leg,i)=>leg.rotation.x=Math.sin(performance.now()*.012+(i%2)*Math.PI)*.35);}},50);
const priorChoosePetForSlots=window.choosePet;
window.choosePet=function(i){const p=petRoster[i];if(!p)return;priorChoosePetForSlots(i);if(!equippedPetIds.has(p.uid)){if(equippedPetIds.size>=2){say('Сначала освободи один слот экипировки');return;}equippedPetIds.add(p.uid);}secondPetModel.visible=equippedPetIds.size>1;updateUI();};
const itemStyle=document.createElement('style');itemStyle.textContent='.item-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-top:8px}.item-tile{display:flex;flex-direction:column;align-items:center;gap:3px;min-width:0;padding:7px 3px!important;background:linear-gradient(145deg,#526b7a,#263b4b)!important;border:1px solid #ffffff44!important;border-radius:10px!important}.item-model{display:grid;place-items:center;width:42px;height:42px;border-radius:10px;background:linear-gradient(145deg,#ffffff55,#15251d88);font-size:27px;filter:drop-shadow(2px 3px 1px #0008);transform:perspective(80px) rotateX(7deg)}.item-tile b{font-size:9px;overflow-wrap:anywhere}.item-tile small{font-size:10px;color:#ffe08a}#sidePets h4{margin:8px 0 4px;color:#ffe08a}';itemStyle.textContent+=' #rightHud,#settingsPanel,#bagPanel,#sidePets{backdrop-filter:blur(9px);-webkit-backdrop-filter:blur(9px)}button{transition:filter .14s ease,transform .14s ease}button:active{filter:brightness(1.18);transform:translateY(1px)}';document.head.appendChild(itemStyle);
// v27: service characters receive layered uniforms and expressive idle motion.
const polishedNPCs=[];
scene.traverse(o=>{if(o.userData&&o.userData.type==='npc'&&!o.userData.v27Polished){o.userData.v27Polished=true;polishedNPCs.push(o);const trim=new THREE.MeshStandardMaterial({color:0xf2d28a,roughness:.72}),darkTrim=new THREE.MeshStandardMaterial({color:0x28384a,roughness:.8}),skinHi=new THREE.MeshStandardMaterial({color:0xffd5b5,roughness:.9});const addNpc=(geo,m,x,y,z)=>{const q=new THREE.Mesh(geo,m);q.position.set(x,y,z);q.castShadow=true;o.add(q);return q;};addNpc(new THREE.BoxGeometry(.48,.09,.055),trim,0,1.72,.265);addNpc(new THREE.BoxGeometry(.3,.23,.06),darkTrim,0,1.02,.29);for(const x of [-.34,.34]){addNpc(new THREE.SphereGeometry(.075,10,8),skinHi,x,.9,.03);addNpc(new THREE.BoxGeometry(.1,.055,.06),trim,x,1.02,.12);}addNpc(new THREE.BoxGeometry(.12,.045,.025),trim,0,1.38,.29);o.userData.v27Phase=Math.random()*6.28;}});
// A small colourful flock follows the player, circles nearby, and flaps its wings.
updateUI();

function resizeGame(){const w=Math.max(1,Math.round(document.documentElement.clientWidth||innerWidth)),h=Math.max(1,Math.round(document.documentElement.clientHeight||innerHeight));if(!camera||!renderer||!Number.isFinite(w/h))return;camera.aspect=w/h;camera.updateProjectionMatrix();const mobile=matchMedia('(max-width: 800px)').matches;const ratio=graphicsLevel==='high'?(mobile?1.3:1.8):graphicsLevel==='medium'?(mobile?1.15:1.5):(mobile?.85:1.05);renderer.setPixelRatio(Math.min(devicePixelRatio||1,ratio));renderer.setSize(w,h,true);renderer.domElement.style.width=w+'px';renderer.domElement.style.height=h+'px';}renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();const n=document.createElement('div');n.id='webglLostNotice';n.style.cssText='position:fixed;inset:0;z-index:100001;background:#10251eeF;color:#fff;display:grid;place-items:center;padding:26px;text-align:center;font:16px Arial';n.textContent='Графика была приостановлена браузером. Перезагрузи страницу, чтобы продолжить игру.';document.body.appendChild(n);});
requestAnimationFrame(animate);window.setGraphics('high');resizeGame();addEventListener('resize',resizeGame,{passive:true});addEventListener('orientationchange',()=>setTimeout(resizeGame,180),{passive:true});if(window.visualViewport)visualViewport.addEventListener('resize',resizeGame,{passive:true});
if(Date.now()>=activeWeatherUntil){document.getElementById('weather').textContent='☀️ Солнечно';}

// --- User-requested polish: pet inventory/equip flow, rest, crop timing, weather and boss HUD ---
document.getElementById('interactBtn').style.display='';
let conveyorFacing=Math.atan2(-player.position.x,(-32)-player.position.z);yaw=conveyorFacing;player.rotation.y=conveyorFacing;camera.position.set(player.position.x+Math.sin(yaw)*10.5,5.7,player.position.z+Math.cos(yaw)*10.5);camera.lookAt(player.position.x,1.15,player.position.z);
// Recover from any invalid coordinates before the first visible frame (mobile Chrome safe-start).
setTimeout(()=>{if(!Number.isFinite(player.position.x)||!Number.isFinite(player.position.y)||!Number.isFinite(player.position.z)||Math.abs(player.position.y)>20){player.position.set(SAFE_START.x,0,SAFE_START.z);verticalVelocity=0;onGround=true;}if(!Number.isFinite(camera.position.x)||!Number.isFinite(camera.position.y)||!Number.isFinite(camera.position.z)){camera.position.set(player.position.x+10,6,player.position.z+10);}camera.lookAt(player.position.x,1.15,player.position.z);},250);
let pendingPetEquipIndex=null,petResting=false,petRestLast=performance.now();
const petPanelTitle=document.querySelector('#sidePets>b');if(petPanelTitle)petPanelTitle.textContent='🐾 Экипированные питомцы';
window.holdPetToEquip=function(i){if(!petRoster[i])return;pendingPetEquipIndex=i;say('Взял '+petRoster[i].name+' в руки. Нажми на любую свободную часть игрового экрана, чтобы экипировать.');};
renderer.domElement.addEventListener('pointerdown',function(e){if(pendingPetEquipIndex===null)return;const i=pendingPetEquipIndex;pendingPetEquipIndex=null;const p=petRoster[i];if(!p)return;if(!equippedPetIds.has(p.uid)&&equippedPetIds.size>=2){say('Максимум 2 экипированных питомца');return;}window.choosePet(i);say(p.name+' экипирован!');updateUI();},{passive:true});
window.updateUI=function(){
 const prior=window.__petUiBase||null;
 if(prior)prior();
 const cards=document.getElementById('petCards');if(cards){const equipped=petRoster.map((p,i)=>({p,i})).filter(x=>equippedPetIds.has(x.p.uid));cards.innerHTML=equipped.map(({p,i})=>`<div class="pet-card"><div class="pet-avatar">${p.emoji||'🐾'}</div><div><b>${p.name}</b><div class="pet-stats">❤️ ${p.hp??14} HP · ⚔️ ${p.damage??1} урон<br>⭐ ${p.rarity||'Обычный'}</div></div><button onclick="toggleEquipPet(${i})">Снять</button></div>`).join('')||'<p>Питомцы пока не экипированы</p>';}
 const bag=document.getElementById('bagPanel');if(bag){const entries=Object.entries(inventory).filter(([k,v])=>v>0);const icons={'Камень':'🪨','Уголь':'⚫','Медь':'🟠','Олово':'⚪','Железо':'⛓️','Золото':'🟡','Алмаз':'💎','Медный слиток':'🟠','Оловянный слиток':'⚪','Железный слиток':'🔩','Золотой слиток':'🟡','Бронзовый слиток':'🟤','Стальной слиток':'⚙️','Дамасский слиток':'🔷','Аптечка':'🧰','Аптечка питомца':'💚','Редкая вкусняшка':'🍬','Вкусняшка':'🍬','Аптечка':'🧰','Удобрение':'🧪'};const items=entries.map(([k,v])=>`<button onclick="selectItem('${k.replace(/'/g,"\\'")}')">${icons[k]||'📦'} ${k} ×${v}</button>`).join('');const pets=petRoster.map((p,i)=>`<div class="pet-card"><div class="pet-avatar">${p.emoji||'🐾'}</div><div><b>${p.name}</b><div class="pet-stats">${p.rarity||'Обычный'} · ❤️ ${p.hp??14} · ⚔️ ${p.damage??1}</div></div><button data-pet-equip-hold="1" onclick="holdPetToEquip(${i})">Взять в руки</button></div>`).join('');bag.innerHTML='<b>🎒 Предметы</b><div>'+items+'</div><hr><b>🐾 Инвентарь питомцев</b>'+pets;}
};
// Keep the pet collection in the backpack; the side flap lists equipped companions only.
const rawPetUpdate=window.updateUI;window.updateUI=function(){rawPetUpdate();const cards=document.getElementById('petCards');if(cards){const equipped=petRoster.map((p,i)=>({p,i})).filter(x=>equippedPetIds.has(x.p.uid));cards.innerHTML=equipped.map(({p,i})=>`<div class="pet-card"><div class="pet-avatar">${p.emoji||'🐾'}</div><div><b>${p.name}</b><div class="pet-stats">❤️ ${p.hp??14} HP · ⚔️ ${p.damage??1} урон<br>⭐ ${p.rarity||'Обычный'}</div></div><button onclick="toggleEquipPet(${i})">Снять</button></div>`).join('')||'<p>Питомцы пока не экипированы</p>';}const bag=document.getElementById('bagPanel');if(bag){const entries=Object.entries(inventory).filter(([k,v])=>v>0);const icons={'Камень':'🪨','Уголь':'⚫','Медь':'🟠','Олово':'⚪','Железо':'⛓️','Золото':'🟡','Алмаз':'💎','Аптечка':'🧰','Аптечка питомца':'💚','Редкая вкусняшка':'🍬','Вкусняшка':'🍬','Аптечка':'🧰','Удобрение':'🧪'};const items=entries.map(([k,v])=>`<button data-item="${k}" onclick="selectItem(this.dataset.item)">${icons[k]||'📦'} ${k} ×${v}</button>`).join('');const pets=petRoster.map((p,i)=>`<div class="pet-card"><div class="pet-avatar">${p.emoji||'🐾'}</div><div><b>${p.name}</b><div class="pet-stats">${p.rarity||'Обычный'} · ❤️ ${p.hp??14} · ⚔️ ${p.damage??1}</div></div><button data-pet-equip-hold="1" onclick="holdPetToEquip(${i})">Взять в руки</button></div>`).join('');bag.innerHTML='<b>🎒 Предметы</b><div>'+items+'</div><hr><b>🐾 Инвентарь питомцев</b>'+pets;}};
// Remove the old direct equip buttons from the side panel and use the hold-then-tap flow.
window.toggleEquipPet=function(i){const p=petRoster[i];if(!p)return;const id=p.uid||(p.uid='pet_'+Date.now()+'_'+i);if(equippedPetIds.has(id)){if(equippedPetIds.size<=1){say('Оставь хотя бы одного питомца экипированным');return;}equippedPetIds.delete(id);if(activePetName===p.name){const next=petRoster.find(q=>equippedPetIds.has(q.uid));if(next)window.choosePet(petRoster.indexOf(next));}say(p.name+' снят');}else{window.holdPetToEquip(i);return;}secondPetModel.visible=equippedPetIds.size>1;updateUI();};
// Crops now have predictable short growth times; remove accidental huge timer values.
const priorPlantForTimer=plantOnFarm;plantOnFarm=function(x,y){const before=crops.length;const result=priorPlantForTimer(x,y);if(crops.length>before){const c=crops[crops.length-1];c.growthSeconds=c.kind==='Морковь'?22:Math.max(24,Math.min(42,Number(c.growthSeconds)||30));c.time=performance.now();c.ready=false;}return result;};
// Boss HP is rendered by the attached green bars added below (one bar per boss).
// Pet only recovers while the player has explicitly placed it on a bed.
setInterval(()=>{const active=petRoster.find(p=>p.name===activePetName);if(!active||!petEquipped||petCarried||!pet.visible)return;const bed=pet.userData.restBed||petBeds.find(b=>b.userData.home)||petBeds[0];if(!bed)return;const maxHp=active.hpMax||active.hp||14;/* resting is player-triggered at a placed bed */
 if(petResting){const dx=bed.position.x-pet.position.x,dz=bed.position.z+0.6-pet.position.z,d=Math.hypot(dx,dz);if(d>0.8){pet.position.x+=dx/d*.18;pet.position.z+=dz/d*.18;pet.rotation.y=Math.atan2(dx,dz);pet.rotation.x=0;}else{pet.rotation.x=-Math.PI/2;}}
},120);
// A different attack pose and a visible hit flash for every companion strike.
const oldBossTick=bossUpdate;bossUpdate=function(dt,now){const wasResting=petResting;if(wasResting){const old=petEquipped;petEquipped=false;oldBossTick(dt,now);petEquipped=old;return;}oldBossTick(dt,now);};
const oldChooseForRest=window.choosePet;window.choosePet=function(i){petResting=false;pet.rotation.x=0;oldChooseForRest(i);const p=petRoster[i];if(p){petHP=p.hp??14;petEnergy=p.energy??5;}};
// Slightly smaller hatch reveal card on phones.
const hatchCss=document.createElement('style');hatchCss.textContent='#hatchCard{width:min(300px,78vw);padding:12px 12px 10px;gap:5px}#hatchEggWrap{width:132px;height:138px}#hatchEgg{font-size:98px}#hatchPet{font-size:42px}#hatchText{font-size:18px}#hatchCount,#hatchLuck{font-size:12px}';document.head.appendChild(hatchCss);

// === Balance / boss / pet inventory polish (2026-12-31) ===
// Keep stable unique IDs: identical pets must never share an equipment slot.
petRoster.forEach((p,i)=>{if(!p.uid||petRoster.some((q,j)=>j<i&&q.uid===p.uid))p.uid='pet_unique_'+i+'_'+Math.random().toString(36).slice(2,8)});
// Rebuild the equipped collection using the stable IDs and never auto-equip a second copy.
for(const id of [...equippedPetIds])if(!petRoster.some(p=>p.uid===id))equippedPetIds.delete(id);
if(equippedPetIds.size>2){for(const id of [...equippedPetIds].slice(2))equippedPetIds.delete(id)}
// A green full-health bar is visible above every boss and follows its current HP.
function attachBossHealthBar(b){
 if(b.userData.hpBar)return;
 const g=new THREE.Group(),bg=new THREE.Mesh(new THREE.PlaneGeometry(3.2,.22),mat(0x26352b)),fill=new THREE.Mesh(new THREE.PlaneGeometry(3.12,.14),mat(0x36e45c));
 bg.position.z=0;fill.position.z=.012;fill.position.x=0;g.add(bg,fill);g.position.set(0, b.userData.mineBoss?5.4:5.0,0);b.add(g);g.userData.fill=fill;g.userData.full=3.12;b.userData.hpBar=g;
}
function refreshBossHealthBars(){for(const b of bosses){if(!b.parent)continue;attachBossHealthBar(b);const bar=b.userData.hpBar,ratio=Math.max(0,Math.min(1,(b.userData.hp||0)/(b.userData.maxHp||1)));bar.userData.fill.scale.x=ratio;bar.userData.fill.position.x=-(1-ratio)*bar.userData.full/2;bar.visible=ratio>0;}}
for(const b of bosses)attachBossHealthBar(b);
const bossAbilityProfiles=[
 {name:'Землетрясение',style:1,cd:80,damage:1.6},{name:'Огненный залп',style:2,cd:72,damage:1.8},
 {name:'Ледяное дыхание',style:3,cd:88,damage:1.5},{name:'Кристальный луч',style:4,cd:68,damage:2.0},
 {name:'Ядовитая волна',style:5,cd:76,damage:1.7},{name:'Теневой рывок',style:6,cd:62,damage:2.1},
 {name:'Метеоритный удар',style:7,cd:105,damage:2.3},{name:'Вихрь песка',style:8,cd:92,damage:1.9}
];
bosses.forEach((b,i)=>{const a=bossAbilityProfiles[i%bossAbilityProfiles.length];b.userData.attackStyle=a.style;b.userData.abilityName=a.name;b.userData.strikeCooldown=Math.max(8,(a.cd||80)*.35);if(b.userData.nameTag?.userData?.setText)b.userData.nameTag.userData.setText(b.userData.bossName+'\n'+(b.userData.rarity||'Босс')+' · HP '+b.userData.maxHp+'\nМИН. СИЛА '+(b.userData.minPower||1)+' · '+a.name)});
const bossUpdateBeforeGreen=bossUpdate;
bossUpdate=function(dt,now){bossUpdateBeforeGreen(dt,now);refreshBossHealthBars();};
// Keep HP bar in sync immediately after the pet's hit, not only on the next frame.
const previousPetDamageUpdate=bossUpdate;
// Pet copies stay in the backpack until the player explicitly takes one in hand and taps the game.
const equipToggleOriginal=window.toggleEquipPet;
window.toggleEquipPet=function(i){const p=petRoster[i];if(!p)return;if(equippedPetIds.has(p.uid)){if(equippedPetIds.size<=1){say('Оставь хотя бы одного питомца экипированным');return;}equippedPetIds.delete(p.uid);if(activePetName===p.name){const next=petRoster.find(q=>equippedPetIds.has(q.uid));if(next){const n=petRoster.indexOf(next);window.choosePet(n);}}say(p.name+' снят с экипировки');secondPetModel.visible=equippedPetIds.size>1;updateUI();return;}window.holdPetToEquip(i);};
window.choosePet=function(i){const p=petRoster[i];if(!p)return;if(!equippedPetIds.has(p.uid)&&equippedPetIds.size>=2){say('Максимум 2 питомца одновременно');return;}if(!equippedPetIds.has(p.uid))equippedPetIds.add(p.uid);petResting=false;petCarried=false;petEquipped=true;activePetName=p.name;activePetEmoji=p.emoji;petHP=p.hp??14;petEnergy=p.energy??5;activePetAbility=p.ability||'';rebuildSpeciesPet(p);pet.visible=true;secondPetModel.visible=equippedPetIds.size>1;updateUI();};
// Equip tap only works on the game canvas; duplicate names are distinguished by UID.
window.holdPetToEquip=function(i){if(!petRoster[i])return;pendingPetEquipIndex=i;say('Питомец взят в руки. Нажми на игровое поле, чтобы экипировать.');};
document.addEventListener('pointerdown',function(e){if(pendingPetEquipIndex===null)return;if(e.target&&e.target.closest&&e.target.closest('[data-pet-equip-hold]'))return;const i=pendingPetEquipIndex;pendingPetEquipIndex=null;const p=petRoster[i];if(!p)return;if(!equippedPetIds.has(p.uid)&&equippedPetIds.size>=2){say('Максимум 2 питомца одновременно');return;}window.choosePet(i);say(p.name+' экипирован!');},{passive:true});
delete inventory['Вкусняшка'];
delete inventory['Редкая вкусняшка'];
// Improve hatch celebration: short sequence of glow, bounce, sparkle and reveal.
const hatchStyle=document.createElement('style');hatchStyle.textContent=`#hatchPet{animation:petRevealPop 1.35s cubic-bezier(.2,1.5,.4,1) both,petGlow 1.2s ease-in-out .2s 3;filter:drop-shadow(0 0 16px #fff8) drop-shadow(0 8px 8px #0008)}#hatchEggWrap.reveal:before,#hatchEggWrap.reveal:after{content:'✦  ✧  ✦';position:absolute;inset:-10px;color:#ffe58a;font-size:23px;letter-spacing:15px;pointer-events:none;animation:hatchSpark .9s ease-in-out 3}#hatchEggWrap.reveal:after{content:'✨';font-size:30px;inset:auto -12px 0 auto;animation:hatchSpark .7s ease-in-out 4}@keyframes petGlow{50%{filter:drop-shadow(0 0 28px #fff) drop-shadow(0 0 18px #ffe58a)}}@keyframes hatchSpark{0%{opacity:0;transform:scale(.3) rotate(-25deg)}50%{opacity:1;transform:scale(1.25) rotate(12deg)}100%{opacity:0;transform:scale(.5) rotate(35deg)}}@keyframes petRevealPop{0%{transform:scale(.1) rotate(-35deg);opacity:0}55%{transform:scale(1.35) rotate(12deg);opacity:1}75%{transform:scale(.9) rotate(-7deg)}100%{transform:scale(1) rotate(0)}}#hatchCard{animation:hatchCardIn .35s ease-out}@keyframes hatchCardIn{from{transform:translateY(18px) scale(.96);opacity:.5}to{transform:translateY(0) scale(1);opacity:1}}`;
document.head.appendChild(hatchStyle);
// Egg-opening sequence: the shell splits, the pet springs out, then its details appear.
const hatchEmergenceStyle=document.createElement('style');
hatchEmergenceStyle.textContent=`#hatchShellTop,#hatchShellBottom{position:absolute;display:none;font-size:72px;line-height:1;z-index:2;pointer-events:none;filter:drop-shadow(0 5px 5px #0007)}#hatchShellTop{clip-path:inset(0 0 52% 0);transform-origin:50% 85%}#hatchShellBottom{clip-path:inset(48% 0 0 0);transform-origin:50% 15%}#hatchEggWrap.reveal #hatchEgg{animation:eggVanish .42s ease-in forwards}#hatchEggWrap.reveal #hatchShellTop,#hatchEggWrap.reveal #hatchShellBottom{display:block;animation-duration:.95s;animation-fill-mode:both;animation-timing-function:cubic-bezier(.2,.8,.2,1)}#hatchEggWrap.reveal #hatchShellTop{animation-name:shellFlyTop}#hatchEggWrap.reveal #hatchShellBottom{animation-name:shellFlyBottom}#hatchEggWrap.reveal #hatchPet{animation:petLeapOut 1.15s cubic-bezier(.16,1.3,.3,1) .18s both,petGlow 1.2s ease-in-out 1.1s 2;z-index:3}#hatchText.hatch-info,#hatchCount.hatch-info,#hatchLuck.hatch-info{animation:petInfoIn .55s ease-out both}#hatchCount.hatch-info{animation-delay:.18s}#hatchLuck.hatch-info{animation-delay:.32s}@keyframes eggVanish{0%{opacity:1;transform:scale(1) rotate(0)}35%{opacity:1;transform:scale(1.18) rotate(8deg)}100%{opacity:0;transform:scale(.5) rotate(-18deg)}}@keyframes shellFlyTop{0%{opacity:0;transform:translateY(12px) rotate(0) scale(.7)}25%{opacity:1}100%{opacity:0;transform:translate(-28px,-68px) rotate(-38deg) scale(.8)}}@keyframes shellFlyBottom{0%{opacity:0;transform:translateY(-8px) rotate(0) scale(.7)}25%{opacity:1}100%{opacity:0;transform:translate(28px,58px) rotate(32deg) scale(.82)}}@keyframes petLeapOut{0%{opacity:0;transform:translateY(52px) scale(.12) rotate(-22deg)}45%{opacity:1;transform:translateY(-18px) scale(1.3) rotate(10deg)}68%{transform:translateY(5px) scale(.92) rotate(-5deg)}84%{transform:translateY(-7px) scale(1.06) rotate(3deg)}100%{opacity:1;transform:translateY(0) scale(1) rotate(0)}}@keyframes petInfoIn{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}`;
document.head.appendChild(hatchEmergenceStyle);

updateUI();refreshBossHealthBars();

updateUI();


// Kitchen extension runs inside the game scope so it can access farms, scene and helpers.

// Kitchen crafting, individual fruit picking, and multi-stage farm expansion.
(function(){
 const kitchenRecipes=[
  {name:'Фруктовый салат',emoji:'🥗',need:{'Клубника':2,'Малина':2,'Черника':1},desc:'+25 HP игроку'},
  {name:'Тропический смузи',emoji:'🥤',need:{'Манго':1,'Кокос':1,'Ананас':1},desc:'+35 HP игроку'},
  {name:'Арбузная тарелка',emoji:'🍉',need:{'Арбуз':1,'Дыня':1},desc:'+20 HP игроку'},
   {name:'Сладкий пирог',emoji:'🥧',need:{'Виноград':2,'Абрикос':2,'Сахарный тростник':1},desc:'+50 HP игроку'},
   {name:'Овощной суп',emoji:'🍲',need:{'Морковь':2,'Томат':2,'Кабачок':1},desc:'+30 HP игроку'},
   {name:'Ягодный пирог',emoji:'🥧',need:{'Клубника':2,'Малина':2,'Черника':1},desc:'+40 HP игроку'},
   {name:'Цитрусовый сок',emoji:'🍹',need:{'Апельсин':2,'Лимон':1,'Манго':1},desc:'+35 HP игроку'},
   {name:'Тыквенный пирог',emoji:'🎃',need:{'Тыква':2,'Сахарный тростник':2,'Абрикос':1},desc:'+45 HP игроку'},
   {name:'Острое рагу',emoji:'🍛',need:{'Томат':2,'Перец':2,'Кабачок':1},desc:'+50 HP игроку'}
 ];
 const oldOpenKitchen=openService;
 openService=function(type){if(type!=='kitchen'){return oldOpenKitchen(type)}
  const cards=kitchenRecipes.map((r,i)=>{
   const owned=inventory[r.name]||0;
   const unlocked=window.isKitchenRecipeUnlockedV1&&window.isKitchenRecipeUnlockedV1(r.name);
   const action=unlocked?`<button onclick="cookDish(${i})">Приготовить</button>${owned?`<button onclick="eatDish('${r.name}')">Использовать ×${owned}</button>`:''}`:'<p>🔒 Рецепт закрыт — открой его в заданиях.</p><button onclick="openPetQuestsV30()">Открыть задания</button>';
   return `<div class="shop-item"><span class="pic">${r.emoji}</span><b>${r.name}</b><p>${Object.entries(r.need).map(([k,v])=>k+' ×'+v+' (есть '+(inventory[k]||0)+')').join('<br>')}</p><p class="small">${r.desc}</p>${action}</div>`;
  }).join('');
  modal('🍳 Кухня — готовка блюд',`<p>Собирай урожай и используй фрукты для рецептов.</p><div class="shop-grid">${cards}</div>`);
 };
 window.openService=openService;
 window.cookDish=function(i){const r=kitchenRecipes[i];if(!r)return;if(!window.isKitchenRecipeUnlockedV1||!window.isKitchenRecipeUnlockedV1(r.name)){say('Этот рецепт закрыт. Открой его в заданиях.');return;}for(const [k,v] of Object.entries(r.need)){if((inventory[k]||0)<v){say('Не хватает: '+k);return;}}for(const [k,v] of Object.entries(r.need))inventory[k]-=v;inventory[r.name]=(inventory[r.name]||0)+1;updateUI();window.openService('kitchen');say('Приготовлено: '+r.name+'!');};
 window.eatDish=function(name){
  if((inventory[name]||0)<1){say('Этого блюда нет в рюкзаке');return;}
  if(name==='Фруктовый салат'){
   const active=petRoster.find(p=>p.name===activePetName&&equippedPetIds.has(p.uid));
   if(!active){say('Сначала выбери питомца');return;}
   inventory[name]--;const max=active.hpMax||Math.max(14,Number(active.hp)||14);
   petHP=Math.min(max,petHP+25);petEnergy=Math.min(5,petEnergy+1.5);active.hp=petHP;active.hpMax=max;active.energy=petEnergy;
   say('Фруктовый салат восстановил питомцу здоровье и энергию!');
  }else{
   const effects={'Тропический смузи':35,'Арбузная тарелка':20,'Сладкий пирог':50};
   if(!effects[name]){say('Неизвестный рецепт');return;}
   inventory[name]--;playerHP=Math.min(100,playerHP+effects[name]);say(name+': восстановлено '+effects[name]+' здоровья!');
  }
  updateUI();
 };
 const baseUpdate=window.updateUI;window.updateUI=function(){baseUpdate();const bag=document.getElementById('bagPanel');if(!bag)return;for(const name of ['Фруктовый салат','Тропический смузи','Арбузная тарелка','Сладкий пирог','Овощной суп','Ягодный пирог','Цитрусовый сок','Тыквенный пирог','Острое рагу'])if((inventory[name]||0)>0)bag.insertAdjacentHTML('beforeend',`<button onclick="eatDish('${name}')">🍽️ Съесть ${name} ×${inventory[name]}</button>`);};
 // A dedicated kitchen stall and cook NPC in the service square.
 if(typeof stall==='function'&&typeof makeNPC==='function'){
  services.push(stall(47,57,mat(0x9a5a35),mat(0xf0b64d),'КУХНЯ','kitchen'));
  makeNPC(47,53,0xb96c42,'kitchen');
 }
 // Fruit pickup is integrated into the original findTarget() closure below.
 // Farm expansion levels are initialized in the main game scope.
})();




// Pet and combat extension shares game variables but has its own block scope.
{

 const oldChoose=window.choosePet;
 function addPetDetail(group,geo,color,pos,scale){const m=new THREE.Mesh(geo,mat(color));m.position.set(...pos);m.scale.set(...scale);m.castShadow=true;group.add(m);return m;}
 function buildUniquePetLook(p){
   const old=pet.userData.uniqueSpeciesGroup;if(old){pet.remove(old);pet.userData.uniqueSpeciesGroup=null;}if(pet.userData.speciesGroup){pet.remove(pet.userData.speciesGroup);pet.userData.speciesGroup=null;}
   const g=new THREE.Group(),e=p.emoji||'🐾',n=(p.name||'').toLowerCase();
   const fur=({'🐼':0xf0eee8,'🐱':0xe9a45e,'🦊':0xd66a32,'🐰':0xf4eee4,'🐲':0x55ad65,'🐶':0xc99761,'🐸':0x59bb64,'🐢':0x5b9b57,'🐍':0x56b86d,'🦅':0x9c8b73,'🐻':0x9a704e,'🦌':0xb98757,'🐗':0x725343,'🐧':0x303b4b,'🐟':0x55a9d8,'🐌':0xb78b53,'🦎':0x73a94d})[e]||0x9a9da7;
   if(e==='🐼'||n.includes('панда')){addPetDetail(g,new THREE.SphereGeometry(.19,12,10),0x17191b,[-.23,1.02,.38],[.65,.85,.25]);addPetDetail(g,new THREE.SphereGeometry(.19,12,10),0x17191b,[.23,1.02,.38],[.65,.85,.25]);addPetDetail(g,new THREE.SphereGeometry(.12,12,8),0x17191b,[-.28,1.35,.05],[1,1,1]);addPetDetail(g,new THREE.SphereGeometry(.12,12,8),0x17191b,[.28,1.35,.05],[1,1,1]);}
   else if(e==='🐱'||n.includes('кот')){for(const x of [-.23,.23])addPetDetail(g,new THREE.ConeGeometry(.15,.43,8),fur,[x,1.35,.18],[1,1,1]);addPetDetail(g,new THREE.SphereGeometry(.055,10,8),0xf08b9d,[0,.82,.65],[1,1,.6]);}
   else if(e==='🦊'||n.includes('лис')){addPetDetail(g,new THREE.ConeGeometry(.2,.62,10),0xf3e7d2,[0,.77,.78],[1,.55,.65]);addPetDetail(g,new THREE.SphereGeometry(.22,12,8),0xf4e8d5,[0,.48,-.9],[1,1,1.7]);}
   else if(e==='🐰'||n.includes('крол')){for(const x of [-.16,.16]){let ear=addPetDetail(g,new THREE.CylinderGeometry(.085,.085,.65,8),fur,[x,1.52,.12],[.8,1,1]);ear.rotation.z=x<0?-.13:.13;}addPetDetail(g,new THREE.SphereGeometry(.12,10,8),0xffffff,[0,.48,-.76],[1,1,1]);}
   else if(e==='🐲'||n.includes('дракон')){for(let i=0;i<4;i++)addPetDetail(g,new THREE.ConeGeometry(.13,.4,7),0x287a43,[-.3+i*.2,.88,-.25-i*.18],[1,1,1]);for(const x of [-.55,.55]){let wing=addPetDetail(g,new THREE.ConeGeometry(.42,.85,3),0x348b51,[x,.78,-.12],[1,.7,.25]);wing.rotation.z=x<0?-.75:.75;}addPetDetail(g,new THREE.ConeGeometry(.1,.35,8),0xe6c85b,[0,1.3,.12],[1,1,1]);}
   else if(e==='🐸'||n.includes('ляг')){for(const x of [-.2,.2])addPetDetail(g,new THREE.SphereGeometry(.13,12,8),0xefffbc,[x,1.2,.32],[1,1,1]);addPetDetail(g,new THREE.SphereGeometry(.08,10,8),0x252525,[0,.76,.53],[1.3,.5,.5]);}
   else if(e==='🐢'||n.includes('череп')){addPetDetail(g,new THREE.SphereGeometry(.53,16,12),0x80613c,[0,.65,-.08],[1.25,.62,1.25]);for(let i=0;i<3;i++)addPetDetail(g,new THREE.BoxGeometry(.035,.025,.5),0xd6b77a,[-.25+i*.25,.99,-.08],[1,1,1]);}
   else if(e==='🐍'||n.includes('зме')){for(let i=0;i<4;i++)addPetDetail(g,new THREE.SphereGeometry(.17,12,8),fur,[0,.3,-.25-i*.28],[1,.8,1]);addPetDetail(g,new THREE.ConeGeometry(.08,.26,8),0xe7d75c,[0,.93,.4],[1,1,1]);}
   else if(e==='🐻'||n.includes('медвед')){addPetDetail(g,new THREE.SphereGeometry(.18,12,8),fur,[-.3,1.25,.12],[1,1,1]);addPetDetail(g,new THREE.SphereGeometry(.18,12,8),fur,[.3,1.25,.12],[1,1,1]);addPetDetail(g,new THREE.SphereGeometry(.19,12,8),0x5a3829,[0,.78,.62],[1.2,.8,.8]);}
   else if(e==='🦌'||n.includes('олень')){for(const x of [-.2,.2]){let horn=addPetDetail(g,new THREE.CylinderGeometry(.035,.065,.58,7),0xd7c29a,[x,1.48,.06],[1,1,1]);horn.rotation.z=x<0?-.25:.25;}}
   else if(e==='🐧'||n.includes('пингвин')){addPetDetail(g,new THREE.SphereGeometry(.27,12,10),0xf5f2e8,[0,.64,.42],[.8,1.1,.35]);addPetDetail(g,new THREE.ConeGeometry(.1,.22,6),0xf2a52c,[0,.84,.72],[1,1,1]);}
   else if(e==='🐟'||n.includes('рыб')){addPetDetail(g,new THREE.ConeGeometry(.24,.5,5),0xf1c85a,[0,.55,-.7],[1,1,1]);addPetDetail(g,new THREE.ConeGeometry(.15,.35,5),0x78d5ed,[0,.9,-.05],[1,1,1]);}
   else {addPetDetail(g,new THREE.SphereGeometry(.16,12,8),fur,[0,.52,-.72],[.9,.8,1.6]);}
   pet.add(g);pet.userData.uniqueSpeciesGroup=g;
 }
 window.choosePet=function(i){const p=petRoster[i];if(!p)return;try{if(oldChoose)oldChoose(i);}catch(err){console.error('Pet selection fallback:',err);petCarried=false;petEquipped=true;activePetName=p.name;activePetEmoji=p.emoji;petHP=Number(p.hp)||14;petEnergy=Number(p.energy)||5;activePetAbility=p.ability||'';pet.visible=true;}try{buildUniquePetLook(p);}catch(err){console.error('Pet model fallback:',err);if(pet.userData.uniqueSpeciesGroup){pet.remove(pet.userData.uniqueSpeciesGroup);pet.userData.uniqueSpeciesGroup=null;}}};
 // Add a visible impact burst and recoil to the existing pet strike animation.
 const impact=new THREE.Group();for(let i=0;i<7;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(.055,8,6),mat(i%2?0xffdf62:0xffffff));impact.add(m);m.userData.a=i*Math.PI*2/7;}impact.visible=false;pet.add(impact);pet.userData.hitSpark=impact;
 const swipeFx=new THREE.Mesh(new THREE.TorusGeometry(.78,.075,7,24),new THREE.MeshBasicMaterial({color:0xffe7a0,transparent:true,opacity:.9}));swipeFx.rotation.x=Math.PI/2;swipeFx.position.set(0,.82,.58);swipeFx.visible=false;pet.add(swipeFx);
 const oldBossUpdate=window.bossUpdate;
 if(typeof oldBossUpdate==='function')window.bossUpdate=function(dt,now){oldBossUpdate(dt,now);if(pet.userData.attackTimer>0){const t=pet.userData.attackTimer,phase=1-t;impact.visible=true;impact.scale.setScalar(.7+Math.sin(phase*18)*.35);impact.rotation.y+=.32*dt;impact.children.forEach(m=>{m.position.set(Math.cos(m.userData.a)*(.35+phase*.18),.7+Math.sin(m.userData.a*2)*.22,Math.sin(m.userData.a)*(.35+phase*.18));});swipeFx.visible=true;swipeFx.rotation.z=-.9+phase*2.8;swipeFx.scale.setScalar(.72+Math.sin(phase*Math.PI)*.55);swipeFx.material.opacity=Math.max(0,1-phase);}else{impact.visible=false;swipeFx.visible=false;}};
 // Fruit compatibility: each species accepts only a subset. Feeding uses the first matching fruit in inventory.
 const fruitByPet={
  '🐼':['Кокос','Манго','Черника','Помело'], '🐱':['Клубника','Абрикос','Малина','Дыня'],
  '🦊':['Малина','Виноград','Драгон фрукт','Ананас'], '🐰':['Морковь','Клубника','Кабачок','Арбуз'],
  '🐲':['Драгон фрукт','Конфетное дерево','Перец','Манго'], '🐶':['Яблоко','Морковь','Клубника','Арбуз'],
  '🐸':['Малина','Черника','Арбуз','Дыня'], '🐢':['Кокос','Помело','Кабачок','Манго'],
  '🐍':['Перец','Ананас','Драгон фрукт','Виноград'], '🐻':['Мёд','Кокос','Манго','Черника'],
  '🦌':['Яблоко','Морковь','Виноград','Абрикос'], '🐟':['Арбуз','Дыня','Виноград','Помело']
 };
 window.feedPet=function(){const active=petRoster.find(p=>equippedPetIds.has(p.uid)&&p.name===activePetName)||petRoster.find(p=>equippedPetIds.has(p.uid));if(!active){say('Сначала экипируй питомца');return;}const allowed=fruitByPet[active.emoji]||['Яблоко','Морковь','Клубника'];const food=allowed.find(k=>(inventory[k]||0)>0);if(!food){say('Этому питомцу не подходят имеющиеся фрукты. Подходят: '+allowed.join(', '));return;}inventory[food]--;const max=active.hpMax||active.hp||14;active.hp=Math.min(max,(active.hp||max)+2);active.energy=Math.min(5,(active.energy??5)+1.5);if(active.name===activePetName){petHP=active.hp;petEnergy=active.energy;}updateUI();say(active.name+' съел '+food+' и восстановил здоровье!');};
 
// Second equipped pet also visibly lunges whenever the active pet lands a boss hit.
setInterval(()=>{if(!secondPetModel||!secondPetModel.visible)return;let t=secondPetModel.userData.attackTimer||0;if(t<=0){secondPetModel.rotation.x=0;secondPetModel.scale.set(1,1,1);return;}secondPetModel.userData.attackTimer=Math.max(0,t-.075);let q=1-secondPetModel.userData.attackTimer,hit=Math.max(0,Math.sin(Math.min(1,q*1.5)*Math.PI));secondPetModel.rotation.x=-.18-hit*.5;secondPetModel.rotation.z=Math.sin(q*18)*.12;secondPetModel.scale.set(1+hit*.3,1-hit*.18,1+hit*.38);let parts=secondPetModel.userData.animParts;if(parts){parts.body.rotation.x=-.2+hit*.7;parts.head.rotation.x=-.25+hit*.8;parts.legs.forEach((leg,i)=>leg.rotation.x=Math.sin(q*18+i*Math.PI)*.55);}},32);

 // Combat healing kit: fixed stock of three, expensive, 5-second use cooldown, usable during fights.
 inventory['Аптечка']=inventory['Аптечка']||0;let medkitNextUse=0,medkitStock=3;setInterval(()=>{medkitStock=3;},240000);
 const oldShop=window.shop;window.shop=function(){if(oldShop)oldShop();const mb=document.getElementById('mb');if(mb){if(!document.getElementById('shopPriceNotice'))mb.insertAdjacentHTML('afterbegin','<p id="shopPriceNotice" class="small">Цены магазина повышены на 50%.</p>');mb.querySelectorAll('button[onclick]').forEach(btn=>{const code=btn.getAttribute('onclick')||'';if(/\bbuy\s*\(/.test(code)||/buySeedType\s*\(/.test(code)){const m=code.match(/,\s*(\d+)\s*\)/);if(m)btn.textContent=btn.textContent.replace(/[\d ]+(?=\s*$)/,String(Math.ceil(Number(m[1])*1.5)));}});}if(mb&&!document.getElementById('petMedkitShop'))mb.insertAdjacentHTML('beforeend','<hr><section id="petMedkitShop"><b>💚 Аптечка питомца</b><p>Лечит выбранного экипированного питомца.</p><button onclick="buyPetMedkit()">Купить · 12000 монет</button></section>');if(mb&&!document.getElementById('combatMedkitShop'))mb.insertAdjacentHTML('beforeend','<hr><section id="combatMedkitShop"><b>🧰 Боевая аптечка</b><p>В наличии: <b id="medkitStockLabel">'+medkitStock+'</b> · Восстанавливает 25 HP · Используется прямо во время боя.</p><button onclick="buyCombatMedkit()" '+(medkitStock?'':'disabled')+'>Купить аптечку · 22500 монет</button></section>');};
 window.buyCombatMedkit=function(){if(medkitStock<1){say('Аптечки закончились до обновления магазина');return;}if(coins<22500){say('Нужно 22500 монет');return;}coins-=22500;medkitStock--;inventory['Аптечка']=(inventory['Аптечка']||0)+1;updateUI();say('Боевая аптечка добавлена в рюкзак · осталось в магазине: '+medkitStock);};
 const __buyBase=window.buy;window.buy=function(name,cost){return __buyBase(name,Math.ceil(cost*1.5));};const __seedBuyBase=window.buySeedType;window.buySeedType=function(kind,cost){return __seedBuyBase(kind,Math.ceil(cost*1.5));};const __openServiceBase=window.openService;window.openService=function(type){const r=__openServiceBase(type);if(type==='seeds'){document.querySelectorAll('#mb button[onclick*=\"buySeedType\"]').forEach(btn=>{const m=(btn.getAttribute('onclick')||'').match(/,\s*(\d+)\s*\)/);if(m)btn.textContent=btn.textContent.replace(/[\d ]+(?=\s*$)/,String(Math.ceil(Number(m[1])*1.5)));});}return r;};const __playerHealBuyBase=window.buyHeal;window.buyHeal=function(){if(coins<975){say('Нужно 975 монет');return;}coins-=975;playerHP=Math.min(100,playerHP+45);updateUI();say('Здоровье восстановлено');};
window.useCombatMedkit=function(){const now=Date.now();if(now<medkitNextUse){say('Аптечка перезаряжается: '+Math.ceil((medkitNextUse-now)/1000)+' сек.');return;}if((inventory['Аптечка']||0)<1){say('В рюкзаке нет аптечек');return;}if(playerHP>=100){say('Здоровье уже полное');return;}inventory['Аптечка']--;playerHP=Math.min(100,playerHP+25);medkitNextUse=now+5000;updateUI();say('🧰 +25 HP · следующая аптечка через 5 секунд');};
 const oldUpdate=window.updateUI;window.updateUI=function(){if(oldUpdate)oldUpdate();const heal=document.getElementById('combatHealBtn');if(heal)heal.remove();};
 
// Final mobile HUD cleanup and backpack threshold.
const __finalUI=window.updateUI;window.updateUI=function(){if(__finalUI)__finalUI();const heal=document.getElementById('combatHealBtn');if(heal)heal.remove();const entries=Object.entries(inventory).filter(([k,v])=>v>0);const hb=document.getElementById('hotbar');if(hb){const buttons=[...hb.querySelectorAll('button')];buttons.forEach((b,i)=>{b.style.display=i<9?'':'none';});}const bag=document.getElementById('bagBtn');if(bag)bag.style.display=entries.length>9?'block':'none';const panel=document.getElementById('bagPanel');if(panel)panel.querySelectorAll('button[data-item="Аптечка"]').forEach(b=>{b.textContent='🧰 Использовать аптечку';b.onclick=window.useCombatMedkit;});};


 // Selected-item use: food is only consumed when it is actually held in the hotbar/backpack.
   window.feedPet=function(){
    const active=petRoster.find(p=>equippedPetIds.has(p.uid)&&p.name===activePetName)||petRoster.find(p=>equippedPetIds.has(p.uid));
    if(!active){say('Сначала экипируй питомца');return;}
    const held=selected||'';
    const base=held.split(' · ')[0],allowed=fruitByPet[active.emoji]||['Яблоко','Морковь','Клубника'];
    if(!allowed.includes(base)){say('Возьми подходящий фрукт в руку. Подходят: '+allowed.join(', '));return;}
    if((inventory[held]||0)<1){say('Этого предмета нет в рюкзаке');return;}
    const fruitMutation=fruitMutationPool.find(q=>held.endsWith(' · '+q[0]));
    inventory[held]--;
    const max=active.hpMax||active.hp||14;
    active.hp=Math.min(max,(active.hp||max)+(fruitMutation?3:2));
    active.energy=Math.min(5,(active.energy??5)+(fruitMutation?2.5:1.5));
    petHP=active.hp;petEnergy=active.energy;
    let message=active.name+' съел '+base+' и восстановил здоровье!';
    if(fruitMutation&&Math.random()<.12){
      active.mutations=Array.isArray(active.mutations)?active.mutations:[];
      if(!active.mutations.includes(fruitMutation[0]))active.mutations.push(fruitMutation[0]);
      active.mutation=fruitMutation[0];
      if(!active.ability&&Math.random()<.5){
        active.ability='Плодовый заряд · +12% урона';
        activePetAbility=active.ability;
        message+=' Новая способность: '+active.ability+'!';
      }else{
        active.xp=(Number(active.xp)||0)+25;
        active.damage=Math.round(((Number(active.damage)||1)+.2)*10)/10;
        petDamage=active.damage;
        message+=' Мутация усилила питомца: +25 XP и +0.2 урона!';
      }
    }
    updateUI();say(message);
  };
 // Pet healing kit must be selected first, then the player presses the explicit heal button.
 window.buyPetMedkit=function(){const price=12000;if(coins<price){say('Нужно 12000 монет');return;}coins-=price;inventory['Аптечка питомца']=(inventory['Аптечка питомца']||0)+1;updateUI();say('Аптечка питомца добавлена в рюкзак. Возьми её в руку.');};
 window.usePetMedkit=function(){if(selected!=='Аптечка питомца'){say('Сначала возьми аптечку питомца в руку');return;}if((inventory[selected]||0)<1){say('В рюкзаке нет аптечек питомца');return;}const active=petRoster.find(p=>equippedPetIds.has(p.uid)&&p.name===activePetName)||petRoster.find(p=>equippedPetIds.has(p.uid));if(!active){say('Сначала экипируй питомца');return;}const max=active.hpMax||active.maxHp||active.hp||14;if((active.hp||max)>=max){say('У питомца уже полное здоровье');return;}inventory[selected]--;active.hp=Math.min(max,(active.hp||max)+Math.max(5,Math.ceil(max*.45)));if(active.name===activePetName)petHP=active.hp;updateUI();say('💚 '+active.name+' вылечен!');};
 // The ordinary snack is removed completely; only the rare shop treat remains.
 delete inventory['Вкусняшка'];
 // A dedicated action button appears only while the pet medkit is held.
 if(!document.getElementById('petHealAction')){const b=document.createElement('button');b.id='petHealAction';b.textContent='💚 Полечить питомца';b.onclick=window.usePetMedkit;document.getElementById('ui').appendChild(b);}
 const __uiBeforePetHeal=window.updateUI;window.updateUI=function(){if(__uiBeforePetHeal)__uiBeforePetHeal();const b=document.getElementById('petHealAction');if(b){b.style.display=selected==='Аптечка питомца'&&(inventory['Аптечка питомца']||0)>0?'block':'none';}};

 window.updateUI();

 // === v14: character polish, reserved bed lawn, manual pet rest and higher seed prices ===
 // A dedicated green placement lawn inside the home farm; no crops are planted here.
 const homeFarmV14=farms[0];
 const bedZoneV14=new THREE.Mesh(new THREE.PlaneGeometry(10.4,7.0),new THREE.MeshStandardMaterial({color:0x54b95c,roughness:.92}));
 bedZoneV14.rotation.x=-Math.PI/2;bedZoneV14.position.set(homeFarmV14.x-6.2,.505,homeFarmV14.z+3.1);bedZoneV14.userData={isBedZone:true};scene.add(bedZoneV14);
 const bedZoneBorderV14=new THREE.Mesh(new THREE.RingGeometry(4.65,5.0,4),new THREE.MeshStandardMaterial({color:0xc9f08b,side:THREE.DoubleSide}));bedZoneBorderV14.rotation.x=-Math.PI/2;bedZoneBorderV14.rotation.z=Math.PI/4;bedZoneBorderV14.position.copy(bedZoneV14.position);bedZoneBorderV14.position.y=.515;scene.add(bedZoneBorderV14);
 const bedSignV14=label('МЕСТО ДЛЯ ЛЕЖАНОК',homeFarmV14.x-6.2,homeFarmV14.z+7.0);
 // Replace the automatically spawned starter bed with the new reserved lawn.
 for(const oldBed of [...petBeds]){if(oldBed.userData.home){scene.remove(oldBed);petBeds.splice(petBeds.indexOf(oldBed),1)}}
 const insideBedZoneV14=(x,z)=>Math.abs(x-(homeFarmV14.x-6.2))<5.0&&Math.abs(z-(homeFarmV14.z+3.1))<3.3;
 // Buying a bed stores it; it is placed only by selecting it and tapping the green lawn.
 const buyBeforeBedV14=window.buy;window.buy=function(name,cost){if(name==='Кровать'){const price=Math.ceil(cost*1.5);if(coins<price){say('Нужно '+price+' монет');return}coins-=price;inventory['Кровать']=(inventory['Кровать']||0)+1;updateUI();say('Лежанка в рюкзаке. Выбери её и нажми на зелёное место фермы.');return}return buyBeforeBedV14(name,cost)};
 // Higher seed prices: x2 total compared with catalogue base prices.
 const seedBuyBeforeV14=window.buySeedType;window.buySeedType=function(kind,cost){return seedBuyBeforeV14(kind,Math.ceil(cost*2/1.5))};
 const openSeedsBeforeV14=window.openSeedCatalogue;window.openSeedCatalogue=function(){openSeedsBeforeV14();document.querySelectorAll('#mb button[onclick*="buySeedType"]').forEach(btn=>{const m=(btn.getAttribute('onclick')||'').match(/,\s*(\d+)\s*\)/);if(m)btn.textContent=btn.textContent.replace(/Купить\s*·\s*[\d ]+/, 'Купить · '+(Number(m[1])*2).toLocaleString('ru-RU'));});document.querySelectorAll('#mb .shop-item p').forEach(p=>{if(p.textContent.startsWith('Цена:')){const m=p.textContent.match(/\d+/);if(m)p.textContent='Цена: '+(Number(m[0])*2).toLocaleString('ru-RU')+' монет'}})};
 // Picking up a pet now visibly carries it; tap a bed to make it rest and heal gradually.
 const holdPetBeforeV14=window.holdPetToEquip;window.holdPetToEquip=function(i){const p=petRoster[i];if(!p)return;window.choosePet(i);petCarried=true;petEquipped=true;pet.visible=true;petResting=false;say('Взял '+p.name+' на руки. Подойди к лежанке и нажми на неё.');updateUI()};
 const findBeforeBedV14=window.findTarget;window.findTarget=function(){findBeforeBedV14();const bx=homeFarmV14.x-6.2,bz=homeFarmV14.z+3.1;const d=Math.hypot(player.position.x-bx,player.position.z-bz);if(selected==='Кровать'&&(inventory['Кровать']||0)>0&&d<7){currentTarget={hint:insideBedZoneV14(player.position.x,player.position.z)?'Поставить лежанку на зелёное место':'Подойди к зелёному месту фермы',act:()=>{if(!insideBedZoneV14(player.position.x,player.position.z)){say('Лежанку можно ставить только на зелёное место');return}const px=bx+(petBeds.length%2)*1.25-.55,pz=bz+Math.floor(petBeds.length/2)*.85-.35;if(petBeds.length>=4){say('На зелёном месте помещается максимум 4 лежанки');return}const bed=new THREE.Group();const base=new THREE.Mesh(new THREE.BoxGeometry(1.85,.22,1.25),mat(0x8c65c4));base.position.y=.22;base.castShadow=true;bed.add(base);const pillow=new THREE.Mesh(new THREE.BoxGeometry(.62,.18,.72),mat(0xe9d9ff));pillow.position.set(0,.42,-.22);bed.add(pillow);const rim=new THREE.Mesh(new THREE.BoxGeometry(1.95,.28,.12),mat(0x68479b));rim.position.set(0,.38,-.58);bed.add(rim);bed.position.set(px,.5,pz);bed.userData={type:'bed',home:false};scene.add(bed);petBeds.push(bed);inventory['Кровать']--;selected=inventory['Кровать']>0?'Кровать':Object.keys(inventory).find(k=>inventory[k]>0)||'';updateUI();say('Лежанка установлена! Возьми питомца на руки и нажми на лежанку.')}};return}
 let nearest=null,nd=4.2;for(const b of petBeds){const q=player.position.distanceTo(b.position);if(q<nd){nearest=b;nd=q}}if(nearest){currentTarget={o:nearest,hint:petCarried?'Положить питомца на лежанку':'Лежанка · восстановление HP и энергии',act:()=>{if(!petCarried){say('Сначала возьми питомца на руки в рюкзаке');return}petCarried=false;petEquipped=true;pet.visible=true;petResting=true;pet.userData.restBed=nearest;pet.position.set(nearest.position.x,0,nearest.position.z+.9);pet.rotation.x=-Math.PI/2;pet.userData.attackTimer=0;say(activePetName+' отдыхает на лежанке: HP и энергия постепенно восстанавливаются.')}};return}};
 // Rest at the exact bed the player chose, not a random/default bed.
 window.__restTimerV14=setInterval(()=>{if(!petResting)return;const active=petRoster.find(p=>p.uid&&equippedPetIds.has(p.uid)&&p.name===activePetName)||petRoster.find(p=>p.name===activePetName);if(!active)return;const max=active.hpMax||active.hp||14;petHP=Math.min(max,petHP+.5);petEnergy=Math.min(5,petEnergy+.25);active.hp=petHP;active.energy=petEnergy;if(petHP>=max&&petEnergy>=4.95){petResting=false;pet.rotation.x=0;pet.userData.restBed=null;say(active.name+' полностью отдохнул!')}},1000);
 // Improve the base companion silhouette with layered muzzle, eye highlights, paws and collar details.
 const detailMatV14=(c,rough=.7)=>new THREE.MeshStandardMaterial({color:c,roughness:rough});
 const addSphereV14=(parent,x,y,z,sx,sy,sz,color)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(1,18,14),detailMatV14(color));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;parent.add(m);return m};
 addSphereV14(pet,0,.79,.53,.2,.13,.12,0xf5dfc4);for(const side of [-1,1]){addSphereV14(pet,side*.13,.99,.615,.055,.065,.035,0xffffff);addSphereV14(pet,side*.13,.99,.646,.026,.038,.018,0x211c1a);addSphereV14(pet,side*.32,.42,.18,.14,.08,.14,0xd4a76f)}
 const collarV14=new THREE.Mesh(new THREE.TorusGeometry(.28,.055,8,24),detailMatV14(0x4ab6c8));collarV14.position.set(0,.73,.12);collarV14.rotation.x=Math.PI/2;pet.add(collarV14);addSphereV14(pet,0,.67,.42,.07,.08,.05,0xffd45c);
 // Give every NPC face detail, clothing trim and a small nameplate-like badge.
 scene.traverse(o=>{if(o.userData?.type==='npc'&&!o.userData.v14Detailed){o.userData.v14Detailed=true;const face=addSphereV14(o,0,2.04,.385,.055,.045,.025,0x2a211c);for(const side of [-1,1]){addSphereV14(o,side*.13,2.09,.355,.065,.07,.035,0xffffff);addSphereV14(o,side*.13,2.09,.382,.027,.04,.018,0x1e1a18)}const badge=new THREE.Mesh(new THREE.BoxGeometry(.2,.2,.05),detailMatV14(0xf1c85b));badge.position.set(.2,1.2,.31);o.add(badge);}});
 // Upgrade boss silhouettes with layered armor, horns and glowing eyes so boss types read clearly.
 bosses.forEach((boss,bi)=>{if(boss.userData.v14Armor)return;boss.userData.v14Armor=true;const armor=detailMatV14([0x526d7d,0x6a4c82,0x6e8b48,0x8b5545][bi%4]);for(const side of [-1,1]){const pa=new THREE.Mesh(new THREE.SphereGeometry(.48,16,12),armor);pa.position.set(side*.92,2.0,.02);pa.scale.set(1,.72,.82);pa.castShadow=true;boss.add(pa);const eye=new THREE.Mesh(new THREE.SphereGeometry(.105,12,10),detailMatV14(0xffdf75,.28));eye.position.set(side*.24,2.72,.64);boss.add(eye);const horn=new THREE.Mesh(new THREE.ConeGeometry(.17,.58,9),detailMatV14(0xd7d0bd));horn.position.set(side*.57,3.0,.02);horn.rotation.z=side*-.24;boss.add(horn)}const chest=new THREE.Mesh(new THREE.BoxGeometry(.78,.5,.16),armor);chest.position.set(0,1.58,.58);chest.castShadow=true;boss.add(chest)});
 // Re-apply the doubled seed prices after the shop's older display wrapper.
 const openServiceDisplayBeforeV14=window.openService;window.openService=function(type){const result=openServiceDisplayBeforeV14(type);if(type==='seeds'){document.querySelectorAll('#mb button[onclick*="buySeedType"]').forEach(btn=>{const m=(btn.getAttribute('onclick')||'').match(/,\s*(\d+)\s*\)/);if(m)btn.textContent='Купить · '+(Number(m[1])*2).toLocaleString('ru-RU')});document.querySelectorAll('#mb .shop-item p').forEach(p=>{if(p.textContent.startsWith('Цена:')){const m=p.textContent.match(/\d+/);if(m)p.textContent='Цена: '+(Number(m[0])*2/1.5).toLocaleString('ru-RU')+' монет'}})}return result};
 // Distinct movement: pets bounce, tilt and swing their tails while following; keep the stride smooth.
 const walkV14=document.createElement('style');walkV14.textContent='#bagBtn{z-index:9}#bagPanel{z-index:9}';document.head.appendChild(walkV14);
 const originalFinalUpdateV14=window.updateUI;window.updateUI=function(){originalFinalUpdateV14();const b=document.getElementById('petHealAction');if(b)b.style.display=selected==='Аптечка питомца'&&(inventory['Аптечка питомца']||0)>0?'block':'none';};
 window.updateUI();

 // V15: premium character pass — layered silhouettes, expressive faces and species-specific accessories.
 const premiumMatV15=(c,rough=.62,metal=0)=>new THREE.MeshStandardMaterial({color:c,roughness:rough,metalness:metal});
 const premiumPartV15=(g,geo,color,pos,scale,rot)=>{const m=new THREE.Mesh(geo,premiumMatV15(color));m.position.set(pos[0],pos[1],pos[2]);m.scale.set(scale[0],scale[1],scale[2]);if(rot)m.rotation.set(rot[0]||0,rot[1]||0,rot[2]||0);m.castShadow=true;m.receiveShadow=true;g.add(m);return m};
 function rebuildPremiumPetV15(p){
   if(pet.userData.premiumDetailGroup){pet.remove(pet.userData.premiumDetailGroup);pet.userData.premiumDetailGroup=null;}
   const g=new THREE.Group(),e=p.emoji||'🐾',n=(p.name||'').toLowerCase(),fur=petFur.color.getHex(),dark=0x302a2b,cream=0xf5e7d2;
   const faceY=.91;
   // Soft muzzle, cheeks, chin, nose and layered eyes give every pet a readable face.
   premiumPartV15(g,new THREE.SphereGeometry(.19,20,16),cream,[0,.77,.58],[1.12,.72,.68]);
   premiumPartV15(g,new THREE.SphereGeometry(.07,16,12),0x35252a,[0,.83,.705],[1.25,.78,.62]);
   for(const side of [-1,1]){
     premiumPartV15(g,new THREE.SphereGeometry(.075,16,12),0xfff8e9,[side*.14,faceY,.594],[1,.98,.48]);
     premiumPartV15(g,new THREE.SphereGeometry(.039,14,10),0x201b1d,[side*.14,faceY,.631],[.9,1.08,.5]);
     premiumPartV15(g,new THREE.SphereGeometry(.016,10,8),0xffffff,[side*.151,faceY+.018,.651],[1,1,.5]);
     premiumPartV15(g,new THREE.SphereGeometry(.105,14,10),fur,[side*.29,.73,.38],[.82,.7,.55]);
     premiumPartV15(g,new THREE.CylinderGeometry(.035,.045,.29,10),fur,[side*.31,.22,.28],[1,1,1],[0,0,side*.08]);
     premiumPartV15(g,new THREE.SphereGeometry(.105,14,10),fur,[side*.31,.105,.32],[1.1,.68,1.25]);
     premiumPartV15(g,new THREE.SphereGeometry(.055,12,10),0xead8c5,[side*.31,.09,.39],[1,.55,.5]);
     // eyebrows add expression without changing the base species silhouette
     premiumPartV15(g,new THREE.CylinderGeometry(.018,.018,.156,7),dark,[side*.14,1.105,.59],[1,1,1],[0,0,-side*.16]);
   }
   // Distinct ears, horns, fins and tails per family.
   if(e==='🐱'||e==='🦊'||e==='🐰'||n.includes('кот')||n.includes('лис')||n.includes('крол')){
     const earColor=(e==='🦊'||n.includes('лис'))?0xe87932:fur;
     for(const side of [-1,1]){
       const earH=e==='🐰'||n.includes('крол')?.68:.42;
       const ear=premiumPartV15(g,new THREE.ConeGeometry(.15,earH,16),earColor,[side*.25,1.23+(earH-.42)*.48,.13],[.92,1,.68],[0,0,side*.12]);
       premiumPartV15(g,new THREE.ConeGeometry(.075,earH*.66,12),0xf0a0a9,[side*.25,1.24+(earH-.42)*.48,.225],[.8,1,.35],[0,0,side*.12]);
     }
   }else if(e==='🐼'||n.includes('панд')||e==='🐻'||n.includes('медвед')){
     for(const side of [-1,1]){premiumPartV15(g,new THREE.SphereGeometry(.16,16,12),dark,[side*.27,1.23,.12],[1,1,.7]);premiumPartV15(g,new THREE.SphereGeometry(.085,12,10),0x9a6b63,[side*.27,1.23,.205],[1,1,.35]);}
   }else if(e==='🐲'||n.includes('дракон')){
     for(const side of [-1,1]){premiumPartV15(g,new THREE.ConeGeometry(.095,.42,12),0xe5c75b,[side*.2,1.35,.04],[1,1,1],[0,0,side*.16]);premiumPartV15(g,new THREE.ConeGeometry(.12,.28,10),0x2d814d,[side*.42,.84,-.16],[1,1,1],[0,0,side*.8]);}
     for(let i=0;i<3;i++)premiumPartV15(g,new THREE.ConeGeometry(.09,.22,10),0x2c7548,[-.18+i*.18,1.12,-.36-i*.06],[1,1,1]);
   }else if(e==='🐸'||n.includes('ляг')){
     for(const side of [-1,1]){premiumPartV15(g,new THREE.SphereGeometry(.14,16,12),fur,[side*.2,1.22,.25],[1,1,.85]);premiumPartV15(g,new THREE.SphereGeometry(.055,12,10),0x171b18,[side*.2,1.24,.365],[1,1,.4]);}
   }else if(e==='🐢'||n.includes('череп')){
     premiumPartV15(g,new THREE.SphereGeometry(.52,20,16),0x6b5136,[0,.67,-.08],[1.18,.62,1.12]);
     premiumPartV15(g,new THREE.SphereGeometry(.43,18,14),0x9c7950,[0,.83,-.08],[1.08,.18,1.03]);
     for(let i=-1;i<=1;i++)premiumPartV15(g,new THREE.BoxGeometry(.035,.025,.72),0xd6bd8b,[i*.23,.96,-.08],[1,1,1]);
   }else if(e==='🐟'||n.includes('рыб')||e==='🦈'){
     premiumPartV15(g,new THREE.ConeGeometry(.22,.48,12),0xf2c85b,[0,.7,-.82],[1,1,1],[Math.PI/2,0,0]);
     premiumPartV15(g,new THREE.ConeGeometry(.15,.35,10),0x5abbd5,[0,1.02,-.1],[1,1,1]);
     for(const side of [-1,1])premiumPartV15(g,new THREE.ConeGeometry(.13,.3,9),0x5abbd5,[side*.42,.65,-.08],[1,1,1],[0,0,side*.9]);
   }
   // Species-neutral collar, medal, paw pads and tail tuft.
   const collar=premiumPartV15(g,new THREE.TorusGeometry(.255,.045,10,28),0x49b8c5,[0,.69,.08],[1,1,1],[Math.PI/2,0,0]);
   premiumPartV15(g,new THREE.SphereGeometry(.075,14,10),0xffd45c,[0,.62,.365],[1,.9,.55]);
   premiumPartV15(g,new THREE.SphereGeometry(.13,14,10),e==='🦊'||n.includes('лис')?0xf5eee4:fur,[0,.52,-.9],[.85,.85,1.15]);
   // Back markings / saddle make rare pets feel less like recolours.
   if(['🐼','🐻','🐲','🐢','🦌','🐴','🐮'].includes(e)||/панд|медвед|дракон|череп|олень|лошад|корова/.test(n)){
     premiumPartV15(g,new THREE.SphereGeometry(.28,16,12),e==='🐼'||n.includes('панд')?dark:0x5a493e,[0,.88,-.43],[1.25,.7,.32]);
   }
   pet.add(g);pet.userData.premiumDetailGroup=g;
 }
 const choosePremiumBaseV15=window.choosePet;
 window.choosePet=function(i){const result=choosePremiumBaseV15(i);const p=petRoster[i];if(p){try{rebuildPremiumPetV15(p)}catch(err){console.warn('Premium pet detail skipped',err)}}return result};
 try{rebuildPremiumPetV15(petRoster.find(p=>p.name===activePetName)||petRoster[0])}catch(err){console.warn('Initial premium pet detail skipped',err)}
 const premiumNpcV15=[];
 scene.traverse(o=>{if(o.userData?.type==='npc'&&!o.userData.v15Tailored){o.userData.v15Tailored=true;premiumNpcV15.push(o)}});
 premiumNpcV15.forEach((o,i)=>{
   const palette=[0x9b382c,0x496b9c,0x3e9b46,0x76513b,0xb96c42],coat=palette[i%palette.length];
   for(const side of [-1,1]){
     premiumPartV15(o,new THREE.SphereGeometry(.105,14,10),coat,[side*.59,1.55,.02],[1.15,.85,1.1]);
     premiumPartV15(o,new THREE.CylinderGeometry(.105,.13,.22,12),0xd5b18a,[side*.61,.91,.03],[1,1,1]);
     premiumPartV15(o,new THREE.BoxGeometry(.29,.12,.34),0x342c2b,[side*.22,.16,.12],[1,1,1]);
     premiumPartV15(o,new THREE.CylinderGeometry(.018,.018,.156,7),0x49301f,[side*.14,2.18,.345],[1,1,1],[0,0,-side*.12]);
   }
   premiumPartV15(o,new THREE.BoxGeometry(.48,.26,.055),0xf0c66a,[0,1.42,.275],[1,1,1]);
   premiumPartV15(o,new THREE.BoxGeometry(.09,.32,.045),0xe9e0d1,[0,1.27,.31],[1,1,1]);
   // hairstyle side locks and hairline add a more intentional silhouette
   for(const side of [-1,1])premiumPartV15(o,new THREE.SphereGeometry(.13,14,10),0x49301f,[side*.29,2.12,.04],[.75,1.25,.8]);
 });
 bosses.forEach((b,i)=>{
   if(b.userData.v15CharacterPass)return;b.userData.v15CharacterPass=true;
   const palettes=[0x8dbd4a,0x6b7b91,0x8c4f9f,0xb45b3e,0x43aab5,0xc0a15b],armor=palettes[i%palettes.length];
   // Larger shoulder plates, layered chest crest and back silhouette distinguish boss classes.
   for(const side of [-1,1]){
     premiumPartV15(b,new THREE.SphereGeometry(.55,18,14),armor,[side*1.03,1.9,.05],[1.25,.8,1.05]);
     premiumPartV15(b,new THREE.ConeGeometry(.2,.72,12),armor,[side*.82,2.55,-.12],[1,1,1],[0,0,side*-.3]);
     premiumPartV15(b,new THREE.SphereGeometry(.14,14,10),0xffdf8a,[side*.26,2.72,.69],[1.05,.8,.55]);
     premiumPartV15(b,new THREE.SphereGeometry(.055,12,8),0x241d1c,[side*.26,2.72,.735],[1,1,.5]);
   }
   premiumPartV15(b,new THREE.BoxGeometry(.95,.62,.2),armor,[0,1.55,.61],[1,1,1]);
   premiumPartV15(b,new THREE.ConeGeometry(.25,.55,10),i%3===0?0x9bd52d:0xd9c7a2,[0,2.12,-.45],[1,1,1],[Math.PI/2,0,0]);
   for(let j=0;j<4;j++)premiumPartV15(b,new THREE.ConeGeometry(.13,.38,9),armor,[-.55+j*.36,2.35,-.3],[1,1,1],[0,0,(j-1.5)*.12]);
   premiumPartV15(b,new THREE.TorusGeometry(.5,.045,8,24),i%2?0x72d9ed:0xf0c45a,[0,1.35,.73],[1,.58,.35],[0,0,0]);
 });
 window.updateUI();


// === v17: explicit crop harvesting, owned farm gate, crisp world labels, real bed rest ===
(function(){
  // Only the home plot belongs to this player. Other plots remain scenery/other players' plots.
  farms.forEach((f,i)=>{
    f.ownerId = f.world==='garden' ? (f===gardenFarms[0]?'player':'other') : (i===0?'player':'other');
    if(i>0){
      scene.traverse(o=>{
        if(o.userData && o.userData.type==='farmExpand' && o.userData.farm===f){
          o.userData.type='otherFarm';
        }
      });
    }
  });

  // Dedicated target marker: ring + floating collect prompt on the exact plant.
  const cropFocusRingV17 = new THREE.Mesh(
    new THREE.RingGeometry(.9,1.12,40),
    new THREE.MeshBasicMaterial({color:0xffe45c,side:THREE.DoubleSide,transparent:true,opacity:.96,depthWrite:false})
  );
  cropFocusRingV17.rotation.x=-Math.PI/2;
  cropFocusRingV17.position.y=.075;
  cropFocusRingV17.visible=false;
  scene.add(cropFocusRingV17);
  const cropFocusTagV17=label('СОБРАТЬ',0,0);
  cropFocusTagV17.scale.set(2.8,.7,1);cropFocusTagV17.material.fog=false;
  cropFocusTagV17.visible=false;
  cropFocusTagV17.position.y=3.1;

  function harvestCropV17(c){
    if(!c || !c.ready){if(c)window.inspectCrop(c);return;}
    const sizeYield=1+Math.log2(Math.max(1,c.sizeMultiplier||1))*.42;
    const fruitQty=Math.max(1,Math.floor((c.fruitCount||1)*sizeYield*(c.mutation==='Большой'?1.25:1)*(c.mutation==='Вторая голова'?1.35:c.mutation==='Третья голова'?1.7:1)));
    const mutation=fruitMutationPool.find(q=>Math.random()<Math.min(.18,q[1]+(Date.now()<activeWeatherUntil?(activeWeatherBonus.fruit||0):0)));
    if(mutation){
      const special=c.kind+' · '+mutation[0];
      inventory[special]=(inventory[special]||0)+fruitQty;
      say('Собрано '+c.kind+' ×'+fruitQty+' · мутация: '+mutation[0]);
    }else{
      inventory[c.kind]=(inventory[c.kind]||0)+fruitQty;
      say('Собрано: '+c.kind+' ×'+fruitQty);
    }
    if(c.mesh){c.mesh.userData.type='';scene.remove(c.mesh);}
    if(c.tag)scene.remove(c.tag);
    const idx=crops.indexOf(c);if(idx>=0)crops.splice(idx,1);
    if(typeof window.__petQuestHarvestV32==='function')window.__petQuestHarvestV32(1);
    updateUI();
  }

  const findTargetBeforeV17=window.findTarget;
  window.findTarget=function(){
    if(typeof findTargetBeforeV17==='function')findTargetBeforeV17();
    let nearest=null,nearestD=3.85;
    for(const c of crops){
      if(!c.mesh||!c.mesh.parent)continue;
      const d=Math.hypot(player.position.x-c.mesh.position.x,player.position.z-c.mesh.position.z);
      if(d<nearestD){nearest=c;nearestD=d;}
    }
    const bedTarget=!!(currentTarget && String(currentTarget.hint||'').toLowerCase().includes('лежанк'));
    let currentD=Infinity;
    if(currentTarget && currentTarget.o && currentTarget.o.position){
      currentD=Math.hypot(player.position.x-currentTarget.o.position.x,player.position.z-currentTarget.o.position.z);
    }
    if(nearest && (!bedTarget) && (currentD===Infinity || nearestD<=currentD+.05)){
      nearest.mesh.userData.type='crop';
      nearest.mesh.userData.ready=!!nearest.ready;
      currentTarget={
        o:nearest.mesh,
        crop:nearest,
        hint:nearest.ready?'Собрать '+nearest.kind:'Растёт: '+Math.max(0,Math.ceil(nearest.growthSeconds-Math.max(0,(performance.now()-nearest.time)/1000)))+' сек.',
        act:()=>harvestCropV17(nearest)
      };
      cropFocusRingV17.visible=true;
      cropFocusRingV17.position.set(nearest.mesh.position.x,.075,nearest.mesh.position.z);
      cropFocusRingV17.scale.setScalar(Math.max(.8,nearest.sizeMultiplier||1));
      cropFocusTagV17.visible=true;
      cropFocusTagV17.userData.setText(nearest.ready?'СОБРАТЬ':'РАСТЁТ');
      cropFocusTagV17.position.set(nearest.mesh.position.x,nearest.mesh.position.y+2.6*Math.max(.8,nearest.sizeMultiplier||1),nearest.mesh.position.z);
      cropFocusTagV17.material.opacity=1;
    }else{
      cropFocusRingV17.visible=false;
      cropFocusTagV17.visible=false;
    }
    // Never allow an expansion sign on somebody else's farm to become an action target.
    if(currentTarget && currentTarget.o && currentTarget.o.userData.type==='farmExpand' && currentTarget.o.userData.farm.ownerId==='other'){
      currentTarget=null;
    }
    return currentTarget;
  };

  // Make the right-side button visible and name its action instead of showing a generic label.
  const btn=document.getElementById('interactBtn');
  if(btn){
    btn.style.display='none';
    btn.style.right='14px';
    btn.style.bottom='112px';
    btn.style.zIndex='20';
    btn.style.minWidth='116px';
    btn.style.fontWeight='900';
    btn.style.border='2px solid #fff4bd';
    btn.style.boxShadow='0 4px 0 #9c6a19,0 6px 16px #0008';
    btn.style.display='';
    btn.classList.add('show');
    btn.textContent='ДЕЙСТВИЕ';
    btn.onclick=()=>window.doCurrentInteraction();
  }

  // While a companion is resting, keep it at the bed; it no longer follows the player or guards.
  // Rest is manual only: hold a pet from the backpack, then press the bed interaction button.
  const style=document.createElement('style');
  style.textContent=`
    #interactBtn{display:none;position:absolute;right:14px;bottom:112px;z-index:20;pointer-events:auto}
    #interactBtn.show{display:block}
    #interactBtn:active{transform:translateY(3px);box-shadow:0 1px 0 #9c6a19}
  `;
  document.head.appendChild(style);

  // Improve label texture sharpness on the conveyor and crops without increasing world-space size.
  try{
    scene.traverse(o=>{
      if(o.isSprite && o.material && o.material.map){
        o.material.map.minFilter=THREE.LinearMipmapLinearFilter;
        o.material.map.magFilter=THREE.LinearFilter;
        o.material.map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
        o.material.map.generateMipmaps=true;
        o.material.map.needsUpdate=true;
      }
    });
  }catch(e){}

  // The garden is not a sleep zone. Only explicit placement on a bed starts recovery.
  // Keep the resting companion stationary even if the player walks away.
  const originalBossUpdateV17=bossUpdate;
  bossUpdate=function(dt,now){
    if(petResting){
      const wasEquipped=petEquipped;
      petEquipped=false;
      originalBossUpdateV17(dt,now);
      petEquipped=wasEquipped;
      return;
    }
    originalBossUpdateV17(dt,now);
  };
 
 // V26: full species silhouettes, layered fur/markings, expressive faces and lightweight procedural animation.
 {
  const animalModels=[];
  const animalMat=(c,rough=.72,metal=0)=>new THREE.MeshStandardMaterial({color:c,roughness:rough,metalness:metal});
  function animalPart(g,geo,color,pos,scale,rot){const m=new THREE.Mesh(geo,animalMat(color));m.position.set(pos[0],pos[1],pos[2]);m.scale.set(scale[0],scale[1],scale[2]);if(rot)m.rotation.set(rot[0]||0,rot[1]||0,rot[2]||0);m.castShadow=true;m.receiveShadow=true;g.add(m);return m;}
  function buildAnimalV26(root,p,isSecond=false){
   if(!root||!p)return null;
   if(root.userData.v26AnimalModel){root.remove(root.userData.v26AnimalModel);root.userData.v26AnimalModel=null;}
   if(root===pet){[pb,ph,petTail].forEach(o=>{if(o)o.visible=false});petEars.forEach(o=>o.visible=false);petLegs.forEach(o=>o.visible=false);for(const key of ['premiumDetailGroup','uniqueSpeciesGroup','speciesGroup']){const old=root.userData[key];if(old){root.remove(old);root.userData[key]=null;}}}
   else{root.children.slice().forEach(o=>{o.visible=false;});}
   const g=new THREE.Group(),e=p.emoji||'🐾',n=(p.name||'').toLowerCase();
   const palette={'🐶':[0xc9955e,0xf4dfc3,0x68432e],'🐱':[0xe7a45e,0xf7e6d1,0x9c633c],'🦊':[0xd96d32,0xf6e5ce,0x9a3e22],'🐰':[0xf0e9df,0xffdce2,0xb7a69a],'🐼':[0xf0eee8,0xffffff,0x202126],'🐲':[0x55ad65,0xa7df83,0x287a43],'🐸':[0x59b96a,0xc8f28c,0x287c46],'🐢':[0x6eaa60,0xd4c18b,0x466344],'🐍':[0x5ab96f,0xd4ec8b,0x287b51],'🦅':[0x9c8b73,0xf0dfbb,0x5d4938],'🐻':[0x98704e,0xe8c9a1,0x593b2b],'🦌':[0xb98757,0xf0dfc0,0x765034],'🐗':[0x795b49,0xc6a17c,0x4d352a],'🐧':[0x303b4b,0xf5f2e8,0xefa52e],'🐟':[0x55a9d8,0xe6f5f8,0xf2bd4b],'🐌':[0xb78b53,0xe8d8a6,0x76502d],'🦎':[0x73a94d,0xc6e58d,0x3e773e],'🦈':[0x6d879b,0xdce9ed,0x405b70],'🐴':[0x9a6844,0xe8d1b3,0x513627],'🐮':[0xf0eee5,0xffffff,0x4a3a31]};
   const colors=palette[e]||palette[Object.keys(palette).find(k=>n.includes(({ '🐶':'щен','🐱':'кот','🦊':'лис','🐰':'крол','🐼':'панд','🐲':'дракон','🐸':'ляг','🐢':'череп','🐍':'зме','🐻':'медвед','🦌':'олен','🐧':'пингвин','🐟':'рыб','🐴':'лошад','🐮':'корова'}[k]||'§')))||'🐶'];
   const fur=colors[0],cream=colors[1],dark=colors[2];
   const bodyY=.48,headY=.91;
   const legs=[],wings=[],ears=[],tailParts=[];
   const sphere=(c,pos,sc,seg=20)=>animalPart(g,new THREE.SphereGeometry(1,seg,Math.max(10,Math.floor(seg*.72))),c,pos,sc);
   // Species-specific torso profiles; body is built as a separate articulated shape.
   if(e==='🐍'||n.includes('зме')){
    for(let i=0;i<7;i++){const a=i/6;const seg=sphere(fur,[0,.28+Math.sin(a*Math.PI)*.12,-.15-i*.19],[.2-a*.035,.19-a*.025,.23],16);tailParts.push(seg);}
   }else if(e==='🐟'||e==='🦈'||n.includes('рыб')||n.includes('акул')){
    const body=sphere(fur,[0,.57,0],[.48,.38,.72]);body.rotation.x=.05;
    animalPart(g,new THREE.ConeGeometry(.27,.62,12),dark,[0,.58,-.92],[1,1,1],[Math.PI/2,0,0]);
    animalPart(g,new THREE.ConeGeometry(.19,.42,10),cream,[0,.88,-.08],[1,1,1]);
    for(const side of [-1,1])animalPart(g,new THREE.ConeGeometry(.14,.36,9),dark,[side*.39,.53,-.08],[1,1,1],[0,0,side*.9]);
   }else{
    const bodyScale=e==='🐧'?[.43,.62,.43]:e==='🐢'?[.47,.38,.55]:e==='🐴'?[.43,.47,.72]:[.57,.43,.72];
    sphere(fur,[0,bodyY,-.12],bodyScale);
    sphere(cream,[0,.35,.34],[.34,.22,.35]);
   }
   // Neck and head proportions vary by animal family.
   if(e==='🦌'||e==='🐴'||e==='🐮'||e==='🦅')sphere(fur,[0,.91,.12],[.25,.4,.27]);
   const hScale=e==='🐧'?[.36,.42,.34]:e==='🐸'?[.4,.34,.34]:e==='🐰'?[.34,.34,.32]:e==='🐴'?[.32,.37,.31]:[.37,.35,.34];
   sphere(fur,[0,headY,.34],hScale);
   const muzzleColor=(e==='🐼'||e==='🐧')?cream:cream;
   if(e==='🐶'||e==='🐻'||e==='🐼'||e==='🦊'||e==='🐱'||e==='🐰'||e==='🐴'||e==='🐮'){
    sphere(muzzleColor,[0,.76,.62],e==='🐶'?[.24,.17,.22]:[.22,.14,.18]);
    sphere(dark,[0,.81,.785],[.075,.055,.045]);
   }else if(e==='🐧'){sphere(cream,[0,.57,.62],[.25,.36,.1]);animalPart(g,new THREE.ConeGeometry(.1,.24,8),colors[2],[0,.88,.68],[1,1,1],[Math.PI/2,0,0]);}
   else if(e==='🐸'){sphere(cream,[0,.72,.62],[.18,.1,.1]);}
   else if(e==='🐢'){sphere(cream,[0,.78,.62],[.19,.13,.17]);}
   else if(e==='🐲'||e==='🦎'||e==='🐍'){sphere(cream,[0,.76,.61],[.23,.12,.19]);}
   // Eyes with iris, pupil and tiny catchlight.
   for(const side of [-1,1]){
    const eyeX=side*(e==='🐸'?.23:.145),eyeY=e==='🐸'?1.2:1.0,eyeZ=.61;
    sphere(0xffffff,[eyeX,eyeY,eyeZ],[.092,.105,.052],16);
    sphere(e==='🐸'?0x315b2d:0x49352c,[eyeX+side*.012,eyeY-.005,eyeZ+.045],[.047,.062,.025],14);
    sphere(0x171719,[eyeX+side*.012,eyeY-.005,eyeZ+.066],[.023,.038,.012],12);
    sphere(0xffffff,[eyeX-.015,eyeY+.025,eyeZ+.078],[.012,.014,.008],10);
   }
   // Ears, antlers, horns and crests.
   if(['🐶','🐱','🦊','🐰','🐻','🐼','🐴'].includes(e)||/кот|лис|крол|медвед|панд/.test(n)){
    for(const side of [-1,1]){
     const h=e==='🐰'||n.includes('крол')?.65:(e==='🦊'||e==='🐱'?.48:.3);
     const ear=animalPart(g,new THREE.ConeGeometry(.13,h,12),fur,[side*.25,1.25+(h-.3)*.42,.18],[1,.95,.8],[0,0,side*.13]);ears.push(ear);
     animalPart(g,new THREE.ConeGeometry(.065,h*.68,10),e==='🐰'?0xeaa5b2:cream,[side*.25,1.26+(h-.3)*.42,.25],[.9,1,.35],[0,0,side*.13]);
    }
   }
   if(e==='🦌'||e==='🐴')for(const side of [-1,1]){const horn=animalPart(g,new THREE.CylinderGeometry(.025,.055,.42,8),0xd8c6a5,[side*.2,1.42,.05],[1,1,1],[0,0,side*.28]);ears.push(horn);if(e==='🦌')animalPart(g,new THREE.CylinderGeometry(.018,.035,.28,7),0xd8c6a5,[side*.32,1.56,.04],[1,1,1],[0,0,side*.7]);}
   if(e==='🐮')for(const side of [-1,1])animalPart(g,new THREE.ConeGeometry(.08,.2,8),0xd9c7a2,[side*.23,1.22,.13],[1,1,1],[0,0,side*.5]);
   if(e==='🐲')for(const side of [-1,1]){animalPart(g,new THREE.ConeGeometry(.09,.38,10),0xe5ca68,[side*.19,1.3,.12],[1,1,1],[0,0,side*.18]);}
   if(e==='🐢'){
    sphere(0x80613c,[0,.68,-.2],[.62,.39,.66]);sphere(0xb28b56,[0,.91,-.2],[.53,.1,.56]);
    for(let i=-1;i<=1;i++)animalPart(g,new THREE.BoxGeometry(.035,.025,.78),0xe1c58b,[i*.25,.99,-.2],[1,1,1]);
   }
   if(e==='🐼'){for(const side of [-1,1])sphere(0x202126,[side*.22,1.03,.59],[.11,.15,.045]);}
   if(e==='🐮'){sphere(0x38312f,[-.27,.55,-.25],[.2,.15,.25]);sphere(0x38312f,[.24,.45,.05],[.16,.13,.2]);}
   if(e==='🐲'){
    for(let i=0;i<4;i++)animalPart(g,new THREE.ConeGeometry(.11,.28,9),0x287c49,[-.3+i*.2,.87,-.25-i*.15],[1,1,1],[Math.PI/2,0,0]);
    for(const side of [-1,1]){const wing=animalPart(g,new THREE.BufferGeometry(),0x3e9b5b,[side*.47,.82,-.1],[1,1,1]);const verts=new Float32Array([0,0,0,side*.68,.34,-.08,side*.42,-.34,-.05,0,0,0,side*.42,-.34,-.05,side*.2,-.48,.03]);wing.geometry.setAttribute('position',new THREE.BufferAttribute(verts,3));wing.geometry.computeVertexNormals();wing.material.side=THREE.DoubleSide;wings.push(wing);}
   }
   if(e==='🦅')for(const side of [-1,1]){const wing=animalPart(g,new THREE.BoxGeometry(.16,.08,.92),0x76634e,[side*.52,.75,-.08],[1,1,1],[0,0,side*.18]);wings.push(wing);}
   if(e==='🐟'||e==='🦈')for(const side of [-1,1]){const fin=animalPart(g,new THREE.ConeGeometry(.15,.38,8),0x8bc9df,[side*.4,.65,-.05],[1,1,1],[0,0,side*.8]);wings.push(fin);}
   // Four articulated legs and padded feet; bird/fish/snake families use their own lower shapes.
   if(!['🐟','🦈','🐍'].includes(e))for(const x of [-.32,.32])for(const z of [-.42,.32]){
    const leg=animalPart(g,new THREE.CylinderGeometry(.095,.12,.34,10),fur,[x,.2,z],[1,1,1]);
    const paw=sphere(cream,[x,.075,z+.035],[.14,.085,.16]);legs.push({leg,paw});
   }
   if(e==='🐧')for(const side of [-1,1])animalPart(g,new THREE.ConeGeometry(.1,.28,7),0xeaa12e,[side*.18,.05,.35],[1,1,1],[Math.PI/2,0,side*.2]);
   // Tail assembly is species-shaped and animated as one articulated part.
   if(e==='🦊'||e==='🐶'||e==='🐱'||e==='🐻'||e==='🐰'||e==='🐴'||e==='🐮'){
    const tail=sphere(e==='🦊'?0xe6e1d9:fur,[0,.53,-.82],e==='🦊'?[.19,.2,.43]:[.12,.13,.4]);tail.rotation.x=-.45;tailParts.push(tail);
    if(e==='🦊')sphere(cream,[0,.48,-1.15],[.14,.15,.16]);
   }
   if(/свин|порос/.test(n)||e==='🐷'||e==='🐖'||e==='🐽'){
    sphere(0xf0a4ad,[0,.76,.69],[.2,.15,.12]);
    for(const side of [-1,1]){sphere(0x63353b,[side*.07,.76,.785],[.025,.035,.02]);animalPart(g,new THREE.ConeGeometry(.1,.24,8),fur,[side*.23,1.22,.16],[1,1,.8],[0,0,side*.35]);}
   }
   if(/хомяк|крыса|мыш/.test(n)||e==='🐹'||e==='🐀'||e==='🐭'){
    for(const side of [-1,1]){
     sphere(0xd58c88,[side*.26,1.19,.18],[.16,.19,.09]);
     animalPart(g,new THREE.CylinderGeometry(.008,.008,.23,5),cream,[side*.3,.77,.71],[1,1,1],[0,0,side*.65]);
    }
   }
   if(/жираф/.test(n)||e==='🦒'){
    for(const side of [-1,1])animalPart(g,new THREE.CylinderGeometry(.035,.05,.22,7),0xd6a164,[side*.16,1.38,.04],[1,1,1]);
    for(const spot of [[-.27,.48,.42],[.25,.62,.42],[-.2,.82,.39],[.23,.96,.35]])sphere(0x9a633a,spot,[.08,.1,.045]);
   }
   if(/динозавр|ти-рекс/.test(n)||e==='🦖')for(let spike=0;spike<6;spike++)animalPart(g,new THREE.ConeGeometry(.08,.2,7),0x6a873e,[-.3+spike*.12,.91,-.25-spike*.11],[1,1,1],[Math.PI/2,0,0]);
   if(/носорог/.test(n)||e==='🦏')animalPart(g,new THREE.ConeGeometry(.1,.4,9),0xd8d0bb,[0,1.05,.65],[1,1,.8],[Math.PI/2,0,0]);
   if(/енот/.test(n)||e==='🦝'){
    for(const side of [-1,1])sphere(0x36333a,[side*.15,1.02,.61],[.14,.09,.04]);
    for(let stripe=0;stripe<4;stripe++)sphere(stripe%2?0xf0eee8:0x474047,[0,.52,-.72-stripe*.11],[.13,.09,.08]);
   }
   if(/верблюд/.test(n)||e==='🐪')for(const hump of [-.25,.25])sphere(0x9c704b,[hump,.88,-.25],[.24,.3,.28]);
   if(/лама/.test(n)||e==='🦙')for(let tuft=0;tuft<5;tuft++)sphere(0xe4d6bd,[-.28+tuft*.14,1.15+Math.sin(tuft)*.04,.2],[.13,.14,.13]);
   if(/петух/.test(n)||e==='🐓'){
    for(let comb=0;comb<3;comb++)sphere(0xc7443b,[-.08+comb*.08,1.32,.37],[.07,.12,.07]);
    for(const side of [-1,1])animalPart(g,new THREE.ConeGeometry(.08,.28,7),0xe6b84f,[side*.2,.04,.48],[1,1,1],[Math.PI/2,0,side*.22]);
   }
   if(/летучая мышь/.test(n)||e==='🦇')for(const side of [-1,1]){
    const wing=animalPart(g,new THREE.ConeGeometry(.36,.72,4),0x47405c,[side*.48,.78,-.04],[1,.85,.25],[0,0,side*.75]);wings.push(wing);
   }
   if(/ведьм/.test(n)||e==='🧙'){
    animalPart(g,new THREE.CylinderGeometry(.36,.36,.06,14),0x392946,[0,1.32,.2]);
    animalPart(g,new THREE.ConeGeometry(.25,.55,12),0x392946,[0,1.6,.2]);
   }
   if(/дельфин|щук/.test(n))animalPart(g,new THREE.ConeGeometry(.16,.42,8),0x70b9ce,[0,.84,-.73],[1,1,1],[Math.PI/2,0,0]);
   if(/кислот|токсич/.test(n)||e==='☣️'){
    sphere(0x8fe24c,[0,1.3,-.03],[.22,.08,.08]);
    for(const side of [-1,1])sphere(0x9be85a,[side*.18,.82,.51],[.065,.08,.04]);
   }
   // A per-species accent set makes pets with shared emoji silhouettes easy to distinguish.
   let lookHash=0;for(let i=0;i<(p.name||'').length;i++)lookHash=(lookHash*31+p.name.charCodeAt(i))>>>0;
   const lookAccents=[0x55c5d0,0xffd45c,0xf079c7,0x88d875,0x8ca8ff,0xff8f58,0xb88cff];
   const accent=lookAccents[lookHash%lookAccents.length],markCount=2+lookHash%3;
   animalPart(g,new THREE.TorusGeometry(.24,.045,8,24),accent,[0,.69,.22],[1,1,.8],[Math.PI/2,0,0]);
   animalPart(g,new THREE.SphereGeometry(.075,12,10),lookAccents[(lookHash+3)%lookAccents.length],[0,.61,.48],[1,1,.65]);
   for(let mark=0;mark<markCount;mark++){
    const side=mark%2===0?-1:1,offset=Math.floor(mark/2);
    animalPart(g,new THREE.SphereGeometry(.055,8,6),accent,[side*(.43+offset*.04),.47+offset*.13,.43-offset*.04],[1.2,.72,.48]);
   }
   if(['Эпический','Легендарный','Мифический','Космический','Токсический'].includes(p.rarity)){
    const halo=animalPart(g,new THREE.TorusGeometry(.23,.026,7,18),lookAccents[(lookHash+5)%lookAccents.length],[0,1.52,0],[1,.72,1]);
    halo.rotation.x=Math.PI/2;
   }
   g.scale.setScalar(isSecond?.83:1);root.add(g);root.userData.v26AnimalModel=g;
   const rec={root,g,legs,wings,ears,tailParts,phase:Math.random()*6.28,second:isSecond};animalModels.push(rec);return rec;
  }
  function currentSecondPet(){if(!secondPetModel)return null;const p=petRoster.find(q=>q.uid&&equippedPetIds.has(q.uid)&&q.name!==activePetName);return p||null;}
  function rebuildAllAnimalModels(){animalModels.length=0;const p=petRoster.find(q=>q.name===activePetName)||petRoster[0];if(p)buildAnimalV26(pet,p,false);const p2=currentSecondPet();if(p2&&secondPetModel)buildAnimalV26(secondPetModel,p2,true);}
  const chooseBeforeV26=window.choosePet;
  window.choosePet=function(i){const r=chooseBeforeV26?chooseBeforeV26(i):undefined;try{rebuildAllAnimalModels()}catch(err){console.warn('V26 animal model fallback',err)}return r;};
  rebuildAllAnimalModels();
  let lastAnimalAnim=performance.now();
  function animateAnimalsV26(){const now=performance.now(),dt=Math.min(.05,(now-lastAnimalAnim)/1000);lastAnimalAnim=now;for(const a of animalModels){if(!a.root.visible)continue;a.phase+=dt*(a.second?5.8:6.5);const moving=!!(a.root.userData.animParts&&a.root.userData.animParts.body&&Math.abs(a.root.userData.animParts.body.rotation.x)>.04);a.g.position.y=Math.sin(a.phase*1.7)*.035+(moving?Math.abs(Math.sin(a.phase*2))*.035:0);a.g.rotation.z=Math.sin(a.phase*.7)*.025;a.legs.forEach((v,i)=>{v.leg.rotation.x=Math.sin(a.phase*2+i*Math.PI/2)*.24;v.paw.rotation.x=v.leg.rotation.x*.35});a.tailParts.forEach((t,i)=>{t.rotation.y=Math.sin(a.phase*1.8+i)*.22;t.rotation.x=-.3+Math.sin(a.phase*1.4+i)*.16});a.wings.forEach((w,i)=>{w.rotation.z=Math.sin(a.phase*5+i)*.18+(i%2?-.08:.08)});a.ears.forEach((e,i)=>{if(e.geometry&&e.geometry.type==='ConeGeometry')e.rotation.z+=(Math.sin(a.phase*1.3+i)*.002)});}}
  setInterval(animateAnimalsV26,33);
  // Rebuild the second companion whenever equipment changes, without touching combat stats.
  const equipBeforeV26=window.toggleEquipPet; if(equipBeforeV26)window.toggleEquipPet=function(i){const r=equipBeforeV26(i);try{rebuildAllAnimalModels()}catch(e){}return r;};
 }
 window.updateUI();
})();


// === v18 combat, mine exit, team power and egg-tier fixes ===
// Team power is a combat rating, not a raw sum of HP and damage.
window.getTeamPower=function(){
  const team=petRoster.filter(p=>equippedPetIds&&equippedPetIds.has(p.uid));
  const scores=team.map(p=>{
    const damage=Math.max(0,Number(p.damage)||0),hp=Math.max(1,Number(p.hp)||14);
    const abilityBonus=p.ability?3:0;
    return damage*3.5+Math.sqrt(hp)*2.5+abilityBonus;
  }).sort((a,b)=>b-a);
  return Math.round((scores[0]||0)+(scores[1]||0)*.65);
};
const updateBeforeV18Power=window.updateUI;
window.updateUI=function(){if(updateBeforeV18Power)updateBeforeV18Power();const v=document.getElementById('powerValue');if(v)v.textContent=window.getTeamPower();const hud=document.getElementById('totalPower');if(hud)hud.title='Боевая сила команды: урон питомца + его живучесть (HP), второй питомец даёт 65% своей силы. Минимум силы босса указан над ним.';};

// Exit portal remains usable anywhere in the cave, so it cannot become unreachable.
const findBeforeV18MineExit=window.findTarget;
window.findTarget=function(){
  if(findBeforeV18MineExit)findBeforeV18MineExit();
  if(player.position.y < -3 && !currentTarget){
    currentTarget={o:mineExit,hint:'Выйти из шахты · портал',act:()=>teleportMine('surface')};
  }
  return currentTarget;
};

// Use the new team score for boss damage scaling and make companion attacks independent of UI interactions.
const bossBeforeV18=bossUpdate;
bossUpdate=function(dt,now){
  bossBeforeV18(dt,now);
  if(petResting||!petEquipped||petCarried||!pet.visible||!activePetName)return;
  const active=petRoster.find(p=>p.name===activePetName&&equippedPetIds.has(p.uid));
  if(!active)return;
  // Ensure the pet continues its attack cycle even after opening shops, inventory or other panels.
  for(const b of bosses){
    if(!b.parent||!bossWorldMatches(b))continue;
    const d=Math.hypot(player.position.x-b.position.x,player.position.z-b.position.z);
    if(d<17 && (b.userData.attackCooldown||0)<=0){
      const power=window.getTeamPower();
      const ratio=Math.max(.2,Math.min(1,power/Math.max(1,b.userData.minPower||1)));
      const damage=Math.max(.1,(Number(active.damage)||petDamage)*ratio);
      // Original bossUpdate already applies the actual hit. This watchdog only repairs stale cooldowns.
      if(!Number.isFinite(b.userData.attackCooldown)||b.userData.attackCooldown<0)b.userData.attackCooldown=0;
    }
  }
};

// Keep the boss requirement line visible even after every label refresh.
for(const b of bosses){
  if(b.userData.nameTag&&b.userData.nameTag.userData&&b.userData.nameTag.userData.setText){
    b.userData.nameTag.userData.setText((b.userData.bossName||'БОСС')+'\n'+(b.userData.rarity||'Босс')+' · HP '+(b.userData.maxHp||b.userData.hp)+'\nМИН. СИЛА '+(b.userData.minPower||1)+' · '+(b.userData.abilityName||'Особая атака'));
  }
}

// === v29: weather that actually appears, crop variety, and fairer farm economy ===
// Rain is visible around the player and only runs during the matching weather event.
const weatherFXCount=150;
const weatherFXGeo=new THREE.BufferGeometry();
const weatherFXPositions=new Float32Array(weatherFXCount*3);
for(let wi=0;wi<weatherFXCount;wi++){
  weatherFXPositions[wi*3]=(Math.random()-.5)*48;
  weatherFXPositions[wi*3+1]=Math.random()*22+2;
  weatherFXPositions[wi*3+2]=(Math.random()-.5)*48;
}
weatherFXGeo.setAttribute('position',new THREE.BufferAttribute(weatherFXPositions,3));
const weatherFXMat=new THREE.PointsMaterial({color:0xb8e5ff,size:.13,transparent:true,opacity:.72,depthWrite:false,sizeAttenuation:true});
const weatherFX=new THREE.Points(weatherFXGeo,weatherFXMat);weatherFX.visible=false;weatherFX.frustumCulled=false;scene.add(weatherFX);
let activeWeatherVisual='';
let lastWeatherIndex=-1;
function clearWeatherV29(){
  activeWeatherUntil=0;activeWeatherVisual='';
  activeWeatherBonus={mutation:0,growth:1,stone:0,big:0,roots:0,cosmic:0,fruit:0,fruitSize:1,energy:1,fruitMutationIndex:-1,fruitMutationChance:0};
  weatherFX.visible=false;
  const w=document.getElementById('weather');if(w)w.textContent='☀️ Солнечно';
}
function startWeatherV29(){
  let idx=Math.floor(Math.random()*weatherEvents.length);
  if(weatherEvents.length>1&&idx===lastWeatherIndex)idx=(idx+1)%weatherEvents.length;
  lastWeatherIndex=idx;
  const e=weatherEvents[idx];
  activeWeatherBonus={mutation:e.mutation||0,growth:e.growth||1,stone:e.stone||0,big:e.big||0,roots:e.roots||0,cosmic:e.cosmic||0,fruit:e.fruit||0,fruitSize:e.fruitSize||1,energy:e.energy||1,fruitMutationIndex:e.fruitMutationIndex??-1,fruitMutationChance:e.fruitMutationChance||0};
  activeWeatherUntil=Date.now()+90000;
  activeWeatherVisual=e.name.includes('Метеорит')?'meteor':(e.name.includes('Дождь')?'rain':'');
  weatherFX.visible=!!activeWeatherVisual;
  weatherFXMat.color.setHex(activeWeatherVisual==='rain'?0xb8e5ff:0xffc56b);
  const w=document.getElementById('weather');if(w)w.textContent=e.name+' · 90с';
  say('Погода изменилась: '+e.name+' — '+e.desc+(e.fruitMutationIndex>=0?' · повышен шанс мутации плодов при сборе':''),8000);
}
setTimeout(startWeatherV29,60000);
setInterval(startWeatherV29,420000);
setInterval(()=>{if(activeWeatherUntil&&Date.now()>=activeWeatherUntil)clearWeatherV29();},1000);
function weatherFXTickV29(){
  if(activeWeatherVisual&&Date.now()<activeWeatherUntil){
    weatherFX.position.set(player.position.x,0,player.position.z);
    const a=weatherFXGeo.attributes.position.array;
    for(let i=0;i<weatherFXCount;i++){
      const k=i*3;
      a[k+1]-=(activeWeatherVisual==='rain'?.52:.19);
      if(a[k+1]<0){a[k]=(Math.random()-.5)*48;a[k+1]=18+Math.random()*8;a[k+2]=(Math.random()-.5)*48;}
    }
    weatherFXGeo.attributes.position.needsUpdate=true;
    weatherFX.visible=player.position.y>-3;
  }else weatherFX.visible=false;
  requestAnimationFrame(weatherFXTickV29);
}
requestAnimationFrame(weatherFXTickV29);

// Give each crop family a recognisable silhouette instead of one generic bush.
const plantOnFarmV29=plantOnFarm;
plantOnFarm=function(x,y){
  const before=crops.length;
  const result=plantOnFarmV29(x,y);
  if(crops.length>before){
    const c=crops[crops.length-1],g=c.mesh;
    const rarity=cropRarities[c.kind]||'Обычный';
    const growByRarity={'Обычный':22,'Необычный':29,'Редкий':37,'Сверхредкий':46,'Эпический':56,'Мифический':68};
    c.growthSeconds=(growByRarity[rarity]||30)+Math.max(0,Math.log2(Math.max(1,c.sizeMultiplier||1))*2.2);
    c.time=performance.now();c.ready=false;
    const add=(geo,color,pos,scale=[1,1,1],rot=[0,0,0])=>{const m=new THREE.Mesh(geo,mat(color));m.position.set(...pos);m.scale.set(...scale);m.rotation.set(...rot);m.castShadow=false;m.receiveShadow=false;g.add(m);return m;};
    if(c.kind==='Морковь'){
      add(new THREE.ConeGeometry(.22,.78,10),0xf18a27,[0,-.12,0],[1,1,1],[Math.PI,0,0]);
      for(let i=0;i<5;i++){const a=i*Math.PI*2/5;add(new THREE.ConeGeometry(.075,.62,7),0x54a947,[Math.cos(a)*.12,.96,Math.sin(a)*.12],[1,1,1],[Math.cos(a)*-.48,0,Math.sin(a)*.48]);}
    }else if(c.kind==='Клубника'){
      for(let i=0;i<3;i++){const a=i*2.094;add(new THREE.SphereGeometry(.055,8,6),0xfff0d2,[Math.cos(a)*.42,1.08,Math.sin(a)*.42]);}
    }else if(c.kind==='Ананас'){
      for(let i=0;i<7;i++){const a=i*Math.PI*2/7;add(new THREE.ConeGeometry(.075,.75,7),0x55ad45,[Math.cos(a)*.12,1.42,Math.sin(a)*.12],[1,1,1],[Math.cos(a)*-.55,0,Math.sin(a)*.55]);}
      for(let i=0;i<4;i++){const a=i*Math.PI/2;add(new THREE.TorusGeometry(.23+i*.035,.018,5,16),0x9b742d,[0,.64+i*.12,0],[1,1,.75],[Math.PI/2,0,a]);}
    }else if(c.kind==='Арбуз'){
      for(let i=0;i<5;i++){const a=i*Math.PI/5;add(new THREE.TorusGeometry(.31,.018,5,18),0x1d6e3b,[0,.88,0],[1,1,.9],[Math.PI/2,a,0]);}
    }else if(c.kind==='Тыква'){
      for(let i=0;i<7;i++){const a=i*Math.PI*2/7;add(new THREE.SphereGeometry(.22,10,8),0xe87921,[Math.cos(a)*.12,.78,Math.sin(a)*.12],[.72,1.05,.72]);}
      add(new THREE.CylinderGeometry(.035,.05,.22,7),0x527b36,[0,1.16,0]);
    }else if(c.kind==='Виноград'||c.kind==='Малина'||c.kind==='Черника'){
      for(let i=0;i<5;i++){const a=i*2.4;add(new THREE.SphereGeometry(.075,8,7),c.kind==='Виноград'?0x7650b8:c.kind==='Малина'?0xd92d75:0x394db5,[Math.cos(a)*.3,.55+(i%2)*.12,Math.sin(a)*.3]);}
    }else if(c.kind==='Кокос'||c.kind==='Манго'||c.kind==='Драгон фрукт'){
      for(let i=0;i<6;i++){const a=i*Math.PI/3;add(new THREE.ConeGeometry(.09,.95,7),0x4eaa4d,[Math.cos(a)*.2,1.35,Math.sin(a)*.2],[1,1,1],[Math.cos(a)*-.5,0,Math.sin(a)*.5]);}
    }else if(c.kind==='Подсолнух'){
      add(new THREE.SphereGeometry(.19,12,10),0x6a4328,[0,1.28,0]);
      for(let i=0;i<10;i++){const a=i*Math.PI/5;add(new THREE.SphereGeometry(.11,8,6),0xffd34d,[Math.cos(a)*.28,1.28,Math.sin(a)*.28],[.8,1.35,.8]);}
    }
    c.mesh.userData.cropRarity=rarity;
  }
  return result;
};
// Rare, large plants remain special, but their harvest scales gently rather than exploding.


// v30: daily + weekly contracts, visit streak, and a useful diamond shop.
const petWorldDailyV30=(()=>{
  const key='petworld_v30_quests';
  const localDay=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
  const monday=()=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-((d.getDay()+6)%7));return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
  let data;try{data=JSON.parse(localStorage.getItem(key)||'null')}catch(e){data=null}
  if(!data||typeof data!=='object'||Array.isArray(data))data={};
  data.day=typeof data.day==='string'?data.day:'';
  data.week=typeof data.week==='string'?data.week:'';
  data.streak=Math.max(0,Number(data.streak)||0);
  data.lastVisit=typeof data.lastVisit==='string'?data.lastVisit:'';
  data.daily=data.daily&&typeof data.daily==='object'?data.daily:{};
  for(const k of ['harvest','plant','boss','hatch'])data.daily[k]=Math.max(0,Number(data.daily[k])||0);
  data.daily.claimed=data.daily.claimed&&typeof data.daily.claimed==='object'?data.daily.claimed:{};
  data.weekly=data.weekly&&typeof data.weekly==='object'?data.weekly:{};
  data.weekly.boss=Math.max(0,Number(data.weekly.boss)||0);
  data.weekly.claimed=!!data.weekly.claimed;
  data.lifetime=data.lifetime&&typeof data.lifetime==='object'?data.lifetime:{};
  for(const k of ['harvest','plant','hatch','claimedDaily'])data.lifetime[k]=Math.max(0,Number(data.lifetime[k])||0);
  const today=localDay();
  if(data.lastVisit!==today){
    const prev=new Date();prev.setDate(prev.getDate()-1);const prevKey=prev.getFullYear()+'-'+String(prev.getMonth()+1).padStart(2,'0')+'-'+String(prev.getDate()).padStart(2,'0');
    if(data.lastVisit===prevKey){data.streak=(data.streak||0)+1;}else{data.streak=1;data.streakRewardClaimed=false;}data.lastVisit=today;
  }
  if(data.day!==today){data.day=today;data.daily={harvest:0,plant:0,boss:0,claimed:{}};}
  const wk=monday();if(data.week!==wk){data.week=wk;data.weekly={boss:0,claimed:false};}
  const save=()=>{try{localStorage.setItem(key,JSON.stringify(data))}catch(e){}};save();
  return {data,save};
})();
const v30q=petWorldDailyV30.data;
const v30DailyDefs=[
 {id:'harvest',name:'Собери урожай',desc:'Собери 8 готовых растений',goal:8,reward:350,icon:'🍓'},
 {id:'plant',name:'Новый урожай',desc:'Посади 5 растений на своей ферме',goal:5,reward:300,icon:'🌱'},
 {id:'boss',name:'Охотник на боссов',desc:'Победи 1 босса',goal:1,reward:500,icon:'⚔️'}
];
function petQuestProgressV30(id){return Math.max(0,Number(v30q.daily[id])||0)}
function renderPetQuestsV30(){
 const d=v30DailyDefs.map(q=>{const n=Math.min(q.goal,petQuestProgressV30(q.id)),done=n>=q.goal,claimed=!!v30q.daily.claimed[q.id];return `<div class="shop-item" style="text-align:left"><b>${q.icon} ${q.name}</b><p>${q.desc}</p><div style="height:9px;background:#ffffff25;border-radius:9px;overflow:hidden"><div style="height:100%;width:${n/q.goal*100}%;background:#79d68a"></div></div><p>${n}/${q.goal} · 🪙 ${q.reward}</p><button ${!done||claimed?'disabled':''} style="width:100%;opacity:${(!done||claimed)?0.55:1}" onclick="claimPetDailyV30('${q.id}')">${claimed?'Получено':done?'Забрать награду':'Выполняется'}</button></div>`}).join('');
 const w=Math.min(5,Number(v30q.weekly.boss)||0),wc=!!v30q.weekly.claimed;
 const streak=Math.min(7,Number(v30q.streak)||0),streakClaim=!!v30q.streakRewardClaimed;
 modal('📜 Задания и награды',`<p><b>Ежедневные задания</b> · обновляются каждый день</p><div class="shop-grid">${d}</div><hr><p><b>🏆 Недельное испытание</b></p><p>Победи 5 боссов за неделю: ${w}/5</p><div style="height:9px;background:#ffffff25;border-radius:9px;overflow:hidden"><div style="height:100%;width:${w/5*100}%;background:#f0c75b"></div></div><p>Награда: 🪙 2000 + 💎 3</p><button style="width:100%;opacity:${(w<5||wc)?0.55:1}" ${w<5||wc?'disabled':''} onclick="claimPetWeeklyV30()">${wc?'Награда получена':w>=5?'Забрать недельную награду':'Продолжай побеждать боссов'}</button><hr><p><b>🔥 Серия посещений: ${streak}/7 дней</b></p><p>Зайди в игру 7 дней подряд — получишь 2 алмаза.</p><button style="width:100%;opacity:${(streak<7||streakClaim)?0.55:1}" ${streak<7||streakClaim?'disabled':''} onclick="claimPetStreakV30()">${streakClaim?'Награда получена':streak>=7?'Забрать 2 алмаза':'Продолжай серию'}</button><p class="small">Прогресс сохраняется на этом устройстве.</p>`);
}
window.openPetQuestsV30=renderPetQuestsV30;
window.claimPetDailyV30=(id)=>{const q=v30DailyDefs.find(x=>x.id===id);if(!q||v30q.daily.claimed[id]||petQuestProgressV30(id)<q.goal)return;v30q.daily.claimed[id]=true;coins+=q.reward;petWorldDailyV30.save();updateUI();renderPetQuestsV30();say('Задание выполнено! +'+q.reward+' монет');};
window.claimPetWeeklyV30=()=>{if(v30q.weekly.claimed||(v30q.weekly.boss||0)<5)return;v30q.weekly.claimed=true;coins+=2000;diamonds+=3;petWorldDailyV30.save();updateUI();renderPetQuestsV30();say('Недельная награда: +2000 монет и 3 алмаза!');};
window.claimPetStreakV30=()=>{if(v30q.streakRewardClaimed||(v30q.streak||0)<7)return;v30q.streakRewardClaimed=true;diamonds+=2;petWorldDailyV30.save();updateUI();renderPetQuestsV30();say('7 дней подряд! Получено 2 алмаза!');};
// Track plant actions only when a new crop actually appears.
const plantBeforeV30=plantOnFarm;plantOnFarm=function(x,y){const n=crops.length;const r=plantBeforeV30(x,y);if(crops.length>n){v30q.daily.plant++;v30q.lifetime.plant++;petWorldDailyV30.save();}return r;};
// Harvests are counted at the exact successful collection point (no timer race).
window.__petQuestHarvestV32=(amount=1)=>{const n=Math.max(1,Math.floor(Number(amount)||1));v30q.daily.harvest=(v30q.daily.harvest||0)+n;v30q.lifetime.harvest=(v30q.lifetime.harvest||0)+n;petWorldDailyV30.save();};
// Boss reward coins are only granted inside bossUpdate, so this detects actual defeats.
const bossUpdateBeforeV30=bossUpdate;bossUpdate=function(dt,now){const before=coins;const r=bossUpdateBeforeV30(dt,now);if(coins>before){v30q.daily.boss+=1;v30q.weekly.boss+=1;petWorldDailyV30.save();}return r;};
// Diamond shop: permanent pet training and useful consumables / timed boosts.
// Diamond shop rebalance: permanent stat upgrade applies to the currently selected equipped pet.
window.buyDiamondItem=function(kind){
 const active=petRoster.find(p=>p.name===activePetName&&(!equippedPetIds||equippedPetIds.has(p.uid)))||petRoster.find(p=>p.name===activePetName);
 const items={
  petUpgrade:{cost:10,run:()=>{if(!active){say('Сначала выбери питомца');return false;}active.damage=Math.round(((Number(active.damage)||1)+2)*10)/10;if(active.name===activePetName)petDamage=active.damage;say(active.name+' усилен: +2 урона навсегда!');return true;}},
  medkits:{cost:12,run:()=>{inventory['Аптечка']=(inventory['Аптечка']||0)+3;say('Куплено 3 аптечки');return true;}},
  fertilizer:{cost:10,run:()=>{inventory['Удобрение']=(inventory['Удобрение']||0)+5;say('Куплено 5 удобрений');return true;}},
  luck:{cost:18,run:()=>{window.eggLuckUntil=Date.now()+600000;say('Талисман удачи активен 10 минут: шанс редких яиц повышен');return true;}},
 };
 const item=items[kind];if(!item)return;if(diamonds<item.cost){say('Не хватает алмазов');return;}if(item.run()===false)return;diamonds-=item.cost;updateUI();openDiamondShopV30();
};
window.openDiamondShopV30=()=>{const active=petRoster.find(p=>p.name===activePetName&&(!equippedPetIds||equippedPetIds.has(p.uid)))||petRoster.find(p=>p.name===activePetName);modal('💎 Алмазный магазин',`<p>Твои алмазы: <b>💎 ${diamonds}</b></p><p>Улучшение питомца применяется к выбранному питомцу: <b>${active?active.name:'никто не выбран'}</b>.</p><div class="shop-grid"><div class="shop-item"><span class="pic">⚔️</span><b>Улучшение питомца</b><p>Навсегда +2 урона выбранному питомцу.</p><button onclick="buyDiamondItem('petUpgrade')">10 алмазов</button></div><div class="shop-item"><span class="pic">🧰</span><b>Набор аптечек</b><p>3 боевые аптечки</p><button onclick="buyDiamondItem('medkits')">12 алмазов</button></div><div class="shop-item"><span class="pic">🧪</span><b>Удобрения</b><p>5 удобрений для фермы</p><button onclick="buyDiamondItem('fertilizer')">10 алмазов</button></div><div class="shop-item"><span class="pic">🍀</span><b>Талисман удачи</b><p>10 минут повышенного шанса редких яиц</p><button onclick="buyDiamondItem('luck')">18 алмазов</button></div><div class="shop-item"><span class="pic">🍬</span><b>Редкая вкусняшка</b><p>Помогает спасти питомца</p><button onclick="buyDiamondItem('rareSnack')">20 алмазов</button></div></div><p class="small">Алмазы можно получить за недельные задания и серии ежедневных посещений. Рудные алмазы из шахты остаются отдельным ресурсом.</p>`);};


// v32: rotating adventures, fair progress tracking, secret challenge and weekly quest chain.
const v32QuestPool=[
 {id:'harvest',icon:'🍓',name:'Фруктовый переполох',desc:'Собери 8 готовых растений.',goal:8,reward:420},
 {id:'plant',icon:'🌱',name:'Зелёные пальцы',desc:'Посади 6 растений на своей ферме.',goal:6,reward:380},
 {id:'boss',icon:'⚔️',name:'Охотник на чудовищ',desc:'Победи 1 босса.',goal:1,reward:650},
 {id:'hatch',icon:'🥚',name:'Сюрприз внутри',desc:'Вылупи 2 яйца.',goal:2,reward:520},
 {id:'harvest',icon:'🧺',name:'Полная корзина',desc:'Собери 18 готовых растений.',goal:18,reward:850},
 {id:'plant',icon:'🌳',name:'Большое озеленение',desc:'Посади 12 растений.',goal:12,reward:720},
 {id:'boss',icon:'👑',name:'Испытание чемпиона',desc:'Победи 3 боссов.',goal:3,reward:1250},
 {id:'hatch',icon:'🐣',name:'Питомцевод',desc:'Вылупи 4 яйца.',goal:4,reward:950}
];
function v32Seed(str){let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function v32DailySet(){let a=v32QuestPool.slice(),seed=v32Seed(v30q.day||new Date().toDateString());for(let i=a.length-1;i>0;i--){seed=(Math.imul(seed,1664525)+1013904223)>>>0;let j=seed%(i+1);[a[i],a[j]]=[a[j],a[i]]}let picked=[],types=new Set();for(const q of a){if(!types.has(q.id)){picked.push(q);types.add(q.id)}if(picked.length===3)break}return picked}
if(!v30q.daily.hatch)v30q.daily.hatch=0;
if(!v30q.daily.claimed)v30q.daily.claimed={};
if(!v30q.lifetime)v30q.lifetime={harvest:0,plant:0,hatch:0,claimedDaily:0};
if(typeof v30q.lifetime.hatch!=='number')v30q.lifetime.hatch=0;
if(typeof v30q.lifetime.claimedDaily!=='number')v30q.lifetime.claimedDaily=0;
const v32DailyDefs=v32DailySet();
function v32Progress(id){return Math.max(0,Number(v30q.daily[id])||0)}
function v32Bar(n,g){return `<div style="height:9px;background:#ffffff25;border-radius:9px;overflow:hidden"><div style="height:100%;width:${Math.min(100,n/g*100)}%;background:linear-gradient(90deg,#64d68b,#b6e76b);border-radius:9px"></div></div>`}
function v32RenderQuests(){
 const cards=v32DailyDefs.map(q=>{const n=Math.min(q.goal,v32Progress(q.id)),done=n>=q.goal,claimed=!!v30q.daily.claimed[q.id];return `<div class="shop-item" style="text-align:left"><b>${q.icon} ${q.name}</b><p>${q.desc}</p>${v32Bar(n,q.goal)}<p>${n}/${q.goal} · 🪙 ${q.reward}</p><button style="width:100%;opacity:${(!done||claimed)?0.55:1}" ${!done||claimed?'disabled':''} onclick="claimPetDailyV32('${q.id}')">${claimed?'Получено':done?'Забрать награду':'Выполняется'}</button></div>`}).join('');
 const w=Math.min(5,Number(v30q.weekly.boss)||0),wc=!!v30q.weekly.claimed,streak=Math.min(7,Number(v30q.streak)||0),streakClaim=!!v30q.streakRewardClaimed;
 const chain=Math.min(10,v30q.lifetime.claimedDaily||0),chainClaim=!!v30q.lifetime.chainClaimed;
 const secretDone=!!v30q.daily.secretDone,secretClaim=!!v30q.daily.secretClaimed;
 modal('📜 Доска приключений',`<p><b>🎯 Три случайных задания дня</b> · обновятся завтра</p><div class="shop-grid">${cards}</div><hr><div class="shop-item" style="text-align:left"><b>🕵️ Секретное поручение</b><p>${secretDone?'Ты нашёл секрет! Забери сюрприз.':'Секретное задание: вылупи яйцо, пока у тебя экипированы два питомца.'}</p><p>Награда: 💎 1 + 🪙 500</p><button style="width:100%" ${!secretDone||secretClaim?'disabled':''} onclick="claimPetSecretV32()">${secretClaim?'Получено':secretDone?'Забрать сюрприз':'???'}</button></div><hr><p><b>🏆 Недельная охота</b> · победи 5 боссов: ${w}/5</p>${v32Bar(w,5)}<p>Награда: 🪙 2000 + 💎 3</p><button style="width:100%" ${w<5||wc?'disabled':''} onclick="claimPetWeeklyV30()">${wc?'Получено':w>=5?'Забрать награду':'Продолжай охоту'}</button><hr><p><b>🔥 Серия посещений: ${streak}/7 дней</b></p><p>Награда за 7 дней подряд: 💎 2</p><button style="width:100%" ${streak<7||streakClaim?'disabled':''} onclick="claimPetStreakV30()">${streakClaim?'Получено':streak>=7?'Забрать награду':'Продолжай серию'}</button><hr><p><b>📚 Длинная цепочка: ${chain}/10 выполненных заданий</b></p>${v32Bar(chain,10)}<p>За 10 выполненных ежедневных заданий: 💎 3 + 🪙 1500</p><button style="width:100%" ${chain<10||chainClaim?'disabled':''} onclick="claimPetQuestChainV32()">${chainClaim?'Получено':chain>=10?'Забрать большую награду':'Выполняй задания каждый день'}</button><p class="small">Прогресс сохраняется на этом устройстве.</p>`);
}
window.openPetQuestsV30=v32RenderQuests;
window.claimPetDailyV32=(id)=>{const q=v32DailyDefs.find(x=>x.id===id);if(!q||v30q.daily.claimed[id]||v32Progress(id)<q.goal)return;v30q.daily.claimed[id]=true;v30q.lifetime.claimedDaily=(v30q.lifetime.claimedDaily||0)+1;coins+=q.reward;petWorldDailyV30.save();updateUI();v32RenderQuests();say('Квест выполнен! +'+q.reward+' монет');};
window.claimPetDailyV30=window.claimPetDailyV32;
window.claimPetSecretV32=()=>{if(!v30q.daily.secretDone||v30q.daily.secretClaimed)return;v30q.daily.secretClaimed=true;coins+=500;diamonds+=1;petWorldDailyV30.save();updateUI();v32RenderQuests();say('Секретное поручение выполнено! +1 алмаз');};
window.claimPetQuestChainV32=()=>{if((v30q.lifetime.claimedDaily||0)<10||v30q.lifetime.chainClaimed)return;v30q.lifetime.chainClaimed=true;coins+=1500;diamonds+=3;petWorldDailyV30.save();updateUI();v32RenderQuests();say('Цепочка завершена! +1500 монет и 3 алмаза');};
// Correct boss counter: only count a new defeated boss, never coin pickups.
bossUpdate=function(dt,now){const before=bosses.reduce((n,b)=>n+(b.parent?1:0),0);const out=bossUpdateBeforeV30(dt,now);const after=bosses.reduce((n,b)=>n+(b.parent?1:0),0);const diff=Math.max(0,before-after);if(diff){v30q.daily.boss=(v30q.daily.boss||0)+diff;v30q.weekly.boss=(v30q.weekly.boss||0)+diff;petWorldDailyV30.save()}return out};
// Count newly hatched pets without tying progress to unrelated inventory changes.
let v32PetCount=Array.isArray(petRoster)?petRoster.length:0;
setInterval(()=>{const n=Array.isArray(petRoster)?petRoster.length:v32PetCount;if(n>v32PetCount){const diff=n-v32PetCount;v30q.daily.hatch=(v30q.daily.hatch||0)+diff;v30q.lifetime.hatch=(v30q.lifetime.hatch||0)+diff;if((v30q.daily.hatch||0)>=1&&typeof equippedPetIds!=='undefined'&&equippedPetIds&&equippedPetIds.size>=2)v30q.daily.secretDone=true;petWorldDailyV30.save()}v32PetCount=n;},700);

const playerProgressKey='petWorldProgressV1';let savedPlayerProgress={};try{savedPlayerProgress=JSON.parse(localStorage.getItem(playerProgressKey)||'{}')||{}}catch(e){console.warn('Player progress could not be loaded.',e)}
let playerXP=Math.max(0,Number(savedPlayerProgress.xp)||0),playerLevel=Math.max(1,Math.floor(Number(savedPlayerProgress.level)||1)),playerXPForNext=250+(playerLevel-1)*150,lastPlayerProgressSave=0;
const updateUIBeforeCombatStats=window.updateUI;
window.updateUI=function(){
  updateUIBeforeCombatStats();
  const displayedPets=petRoster.filter(p=>equippedPetIds&&equippedPetIds.has(p.uid));
  document.querySelectorAll('#petCards .pet-card').forEach((card,index)=>{
    const p=displayedPets[index],stats=card.querySelector('.pet-stats');
    if(!p||!stats)return;
    const progression=document.createElement('span');
    progression.style.cssText='display:block;color:#ffe08a';
    progression.textContent='⭐ XP питомца: '+Math.floor(Number(p.xp)||0)+' · 🔋 '+Math.round(Math.max(0,Math.min(5,Number(p.energy??(p.name===activePetName?petEnergy:5))||0))/5*100)+'% энергии';
    if(Array.isArray(p.mutations)&&p.mutations.length)progression.textContent+=' · 🧬 '+p.mutations.join(', ');
    stats.appendChild(progression);
  });
  const active=petRoster.find(p=>p.name===activePetName&&equippedPetIds&&equippedPetIds.has(p.uid));
  const canAttack=!!active&&petEquipped&&!petCarried&&pet.visible&&!petResting;
  const hitDamage=canAttack?Math.max(0,Number(active.damage)||Number(petDamage)||0):0;
  const powerEl=document.getElementById('powerValue');
  const dpsEl=document.getElementById('dpsValue');
  if(powerEl)powerEl.textContent=hitDamage.toFixed(1).replace(/\.0$/,'');
  if(dpsEl)dpsEl.textContent=(hitDamage*(1+Math.min(.5,(playerLevel-1)*.025))*60/14).toFixed(1);
};
updateUI=window.updateUI;
const bossUpdateBeforeXP=bossUpdate;
bossUpdate=function(dt,now){
  const hpBefore=bosses.map(b=>[b,Math.max(0,Number(b.userData.hp)||0)]);
  const result=bossUpdateBeforeXP(dt,now);
  let xpGained=0,levelsGained=0,diamondsGained=0;
  for(const [boss,before] of hpBefore){
    const after=Math.max(0,Number(boss.userData.hp)||0);
    xpGained+=Math.max(0,before-after);
  }
  playerXP+=xpGained;
  while(playerLevel<50&&playerXP>=playerXPForNext){
    playerXP-=playerXPForNext;playerLevel++;levelsGained++;coins+=250;
    if(playerLevel%5===0){diamonds++;diamondsGained++;}
    playerXPForNext=250+(playerLevel-1)*150;
  }
  if(xpGained>0&&(levelsGained>0||Date.now()-lastPlayerProgressSave>3000)){
    try{localStorage.setItem(playerProgressKey,JSON.stringify({level:playerLevel,xp:playerXP}));lastPlayerProgressSave=Date.now();}
    catch(e){console.warn('Player progress could not be saved.',e);}
  }
  if(levelsGained){updateUI();say('Уровень '+playerLevel+'! +'+(levelsGained*250)+' монет'+(diamondsGained?' и '+diamondsGained+' алмаз(а)':''));}
  const xpEl=document.getElementById('xpValue');
  if(xpEl){xpEl.textContent='ур. '+playerLevel+' · '+Math.floor(playerXP)+'/'+playerXPForNext;xpEl.parentElement.title='XP даётся за урон боссам. Каждый уровень даёт +250 монет и +2.5% урона; каждый 5-й — алмаз.';}
  window.playerLevel=playerLevel;
  return result;
};
window.updateUI();

}

const remotePlayersV1 = new Map();
function makeRemoteAvatarV1(id) {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  const shirtColor = new THREE.Color().setHSL((hash % 360) / 360, .62, .52);
  const root = new THREE.Group();
  const shirt = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: .8 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xf0c7a2, roughness: .9 });
  const pants = new THREE.MeshStandardMaterial({ color: 0x344c68, roughness: .9 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(.34, .42, .95, 10), shirt);
  body.position.y = 1.05;
  root.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.31, 12, 10), skin);
  head.position.y = 1.78;
  root.add(head);
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(.1, .12, .68, 8), shirt);
    arm.position.set(side * .43, 1.08, 0);
    arm.rotation.z = side * -.12;
    root.add(arm);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(.13, .15, .66, 8), pants);
    leg.position.set(side * .18, .34, 0);
    root.add(leg);
  }
  root.traverse(function (part) {
    if (part.isMesh) {
      part.castShadow = false;
      part.receiveShadow = false;
    }
  });
  scene.add(root);
  const tag = label('Игрок', 0, 0);
  tag.scale.set(3.2, .8, 1);
  return { root: root, tag: tag, name: '', displayText: '', carriedEgg: null };
}

window.__petWorldNetApi = {
  getState: function () {
    return {
      x: player.position.x,
      y: player.position.y,
      z: player.position.z,
      yaw: player.rotation.y,
      world: currentWorld,
      power: window.getTeamPower ? window.getTeamPower() : petRoster.reduce(function (sum, record) {
        return sum + (Number(record.damage) || 1) * 10 + Math.sqrt(Math.max(1, Number(record.hp) || 14)) * 2;
      }, 0)
    };
  },
  applySnapshot: function (players, myId) {
    const seen = new Set();
    for (const remote of players) {
      if (!remote || !remote.id || remote.id === myId) continue;
      const x = Number(remote.x), y = Number(remote.y), z = Number(remote.z), yaw = Number(remote.yaw);
      if (![x, y, z, yaw].every(Number.isFinite)) continue;
      seen.add(remote.id);
      let avatar = remotePlayersV1.get(remote.id);
      if (!avatar) {
        avatar = makeRemoteAvatarV1(remote.id);
        remotePlayersV1.set(remote.id, avatar);
      }
      if (avatar.name !== remote.name) {
        avatar.name = String(remote.name || 'Игрок').slice(0, 18);
      }
      avatar.carriedEgg = remote.egg && remote.egg.id
        ? { id: String(remote.egg.id), rarity: String(remote.egg.rarity || 'Обычный'), baseCost: Number(remote.egg.baseCost) || 800, ask: Number(remote.egg.ask) || 1000 }
        : null;
      const displayText = avatar.name + (avatar.carriedEgg ? '\n🥚 ' + Math.ceil(avatar.carriedEgg.ask) + ' 🪙' : '');
      if (avatar.displayText !== displayText) {
        avatar.displayText = displayText;
        avatar.tag.userData.setText(displayText);
      }
      const sameWorld = (remote.world || 'surface') === currentWorld;
      avatar.root.visible = sameWorld;
      avatar.tag.visible = sameWorld;
      avatar.root.position.set(x, y, z);
      avatar.root.rotation.y = yaw;
      avatar.tag.position.set(x, y + 2.8, z);
    }
    for (const [id, avatar] of remotePlayersV1) {
      if (seen.has(id)) continue;
      scene.remove(avatar.root);
      scene.remove(avatar.tag);
      avatar.root.traverse(function (part) {
        if (!part.isMesh) return;
        part.geometry.dispose();
        if (Array.isArray(part.material)) part.material.forEach(function (material) { material.dispose(); });
        else part.material.dispose();
      });
      avatar.tag.material.map.dispose();
      avatar.tag.material.dispose();
      remotePlayersV1.delete(id);
    }
  }
};
function sharedWorldRollV1(key){
 let hash=(sharedWorldSeedV1||1)>>>0;
 const value=String(key);
 for(let i=0;i<value.length;i++)hash=Math.imul(hash^value.charCodeAt(i),16777619)>>>0;
 hash=(Math.imul(hash^(hash>>>15),2246822519)>>>0);
 return (hash>>>0)/4294967296;
}
function refreshBossLabelV1(boss){
 const data=boss.userData,maxHp=Math.max(1,Number(data.maxHp)||100);
 data.minPower=1;data.damagePerSecond=Math.max(1,Number(data.damagePerSecond)||Number(data.damage)||1);
 data.damage=data.damagePerSecond;data.xpReward=Math.max(50,Math.round(maxHp*.15));
 if(data.nameTag&&data.nameTag.userData.setText)data.nameTag.userData.setText(
  (data.bossName||'БОСС')+'\n'+(data.rarity||'Босс')+' · HP '+Math.ceil(Number(data.hp)||0)+'/'+maxHp+
  '\nУРОН '+(Number(data.damagePerSecond)||Number(data.damage)||1)+'/с · XP минимум '+data.xpReward+
  '\n'+(data.abilityName||'Особая атака')
 );
}
function grantBossXpV1(amount){
 let gained=Math.max(0,Math.floor(Number(amount)||0));
 if(!gained)return;
 playerXP+=gained;
 while(playerLevel<50&&playerXP>=playerXPForNext){
  playerXP-=playerXPForNext;playerLevel++;coins+=250;
  if(playerLevel%5===0)diamonds++;
  playerXPForNext=250+(playerLevel-1)*150;
 }
 try{localStorage.setItem(playerProgressKey,JSON.stringify({level:playerLevel,xp:playerXP}));}
 catch(error){console.warn('Boss XP progress could not be saved.',error);}
}
function setSharedEggLookV1(egg,index,cycle){
 const weights=eggLooks.map(item=>item.name==='Редкий'?1/12:(item.weight/88)*(11/12));
 const total=weights.reduce((sum,value)=>sum+value,0);
 let roll=sharedWorldRollV1('egg:'+index+':'+cycle)*total,look=eggLooks[0];
 for(let i=0;i<eggLooks.length;i++){roll-=weights[i];if(roll<=0){look=eggLooks[i];break;}}
 if(egg.userData.sharedEggCycle===cycle&&egg.userData.rarity===look.name)return look;
 egg.userData.sharedEggCycle=cycle;egg.userData.cost=look.cost;egg.userData.rarity=look.name;
 if(egg.children&&egg.children[0]&&egg.children[0].material&&egg.children[0].material.color){
  egg.children[0].material.color.setHex(look.color);
  if(egg.children[2]&&egg.children[2].material&&egg.children[2].material.emissive)egg.children[2].material.emissive.setHex(look.color);
 }
 eggTag(egg,look);
 return look;
}
window.__petWorldNetApi.online=false;
window.__petWorldNetApi.getBossRegistry=function(){
 return bosses.map(function(b,id){
  return {id:id,name:b.userData.bossName,world:bossWorldOf(b),maxHp:Number(b.userData.maxHp)||1,
   spawnChance:Number(b.userData.spawnChance)||1,coins:Number(b.userData.reward)||Math.max(160,Math.round(160+(Number(b.userData.maxHp)||100)*1.6)),
   diamonds:typeof bossDiamondRewardV1==='function'?bossDiamondRewardV1(b):0,
   crystals:1,essence:2,xp:Math.max(50,Math.round((Number(b.userData.maxHp)||100)*.15))};
 });
};
window.__petWorldNetApi.applySharedWorld=function(state){
 if(!state||typeof state!=='object')return;
 const seed=Number(state.seed),epoch=Number(state.epoch);
 if(Number.isFinite(seed)&&seed>0)sharedWorldSeedV1=seed>>>0;
 if(Number.isFinite(epoch)&&epoch>0)sharedWorldEpochV1=epoch;
 const records=Array.isArray(state.bosses)?state.bosses:[];
 for(const record of records){
  const id=Number(record.id),boss=bosses[id];
  if(!boss)continue;
  const active=record.active===true;
  boss.userData.hp=Math.max(0,Number(record.hp)||0);
  if(Number(record.maxHp)>0)boss.userData.maxHp=Number(record.maxHp);
  refreshBossLabelV1(boss);
  if(active){
   const x=Number(record.x),y=Number(record.y),z=Number(record.z);
   if(![x,y,z].every(Number.isFinite))continue;
   boss.position.set(x,y,z);boss.userData.homeX=x;boss.userData.homeZ=z;
   boss.userData.baseY=y;boss.visible=bossWorldOf(boss)===currentWorld;
   if(!boss.parent)scene.add(boss);
   if(boss.userData.nameTag){
    boss.userData.nameTag.position.set(x,bossWorldOf(boss)==='mine'?-2.2:5,z-3);
    boss.userData.nameTag.visible=boss.visible;
    if(!boss.userData.nameTag.parent)scene.add(boss.userData.nameTag);
   }
   if(boss.userData.arena){
    boss.userData.arena.position.set(x,-.1,z);boss.userData.arena.visible=boss.visible;
    if(!boss.userData.arena.parent)scene.add(boss.userData.arena);
   }
   if(boss.userData.scenery){
    boss.userData.scenery.position.set(x,bossWorldOf(boss)==='mine'?-7.7:0,z);
    boss.userData.scenery.visible=boss.visible;
   }
  }else{
   if(boss.parent)scene.remove(boss);
   if(boss.userData.nameTag&&boss.userData.nameTag.parent)scene.remove(boss.userData.nameTag);
   if(boss.userData.arena&&boss.userData.arena.parent)scene.remove(boss.userData.arena);
   boss.visible=false;
   if(boss.userData.scenery)boss.userData.scenery.visible=false;
  }
  if(boss.userData.hpBar&&boss.userData.hpBar.userData.fill){
   const ratio=Math.max(0,Math.min(1,boss.userData.hp/Math.max(1,boss.userData.maxHp)));
   boss.userData.hpBar.userData.fill.scale.x=ratio;
   boss.userData.hpBar.userData.fill.position.x=-(1-ratio)*boss.userData.hpBar.userData.full/2;
  }
 }
 if(sharedWorldSeedV1){
  if(typeof refreshRareSeedStocksV1==='function')refreshRareSeedStocksV1();
  if(typeof refreshPetBandageStockV1==='function')refreshPetBandageStockV1();
 }
};
window.__petWorldNetApi.applyBossReward=function(reward){
 if(!reward)return;
 const defeated=bosses[Number(reward.bossId)];
 if(defeated&&window.defeatedBosses)window.defeatedBosses.add(String(defeated.userData.bossName||'').toLowerCase());
 const earnedCoins=Math.max(0,Math.floor(Number(reward.coins)||0));
 const earnedDiamonds=Math.max(0,Math.floor(Number(reward.diamonds)||0));
 const crystals=Math.max(0,Math.floor(Number(reward.crystals)||0));
 const essence=Math.max(0,Math.floor(Number(reward.essence)||0));
 coins+=earnedCoins;diamonds+=earnedDiamonds;
 inventory['Кристалл босса']=(inventory['Кристалл босса']||0)+crystals;
 inventory['Эссенция']=(inventory['Эссенция']||0)+essence;
 grantBossXpV1(reward.xp);
 if(typeof v30q!=='undefined'){
  v30q.daily.boss=(v30q.daily.boss||0)+1;v30q.weekly.boss=(v30q.weekly.boss||0)+1;
  petWorldDailyV30.save();
 }
 updateUI();
 say('Твоя доля награды за босса: '+Math.round(Number(reward.damagePercent)||0)+'% · +'+earnedCoins+' монет · +'+earnedDiamonds+' 💎 · +'+Math.floor(Number(reward.xp)||0)+' XP');
};
window.setInterval(function(){
 if(!sharedWorldSeedV1)return;
 const cycleSeconds=31200,offsetSeconds=31200/8,elapsed=(Date.now()-sharedWorldEpochV1)/1000;
 eggs.forEach(function(egg,index){setSharedEggLookV1(egg,index,Math.floor((elapsed+index*offsetSeconds)/cycleSeconds));});
},500);

const interactBeforeGardenV1 = interact;
interact = function (object) {
  const data = object && object.userData ? object.userData : {};
  if (data.type === 'portal' && data.returnGarden) {
    teleportMine('star');
    return;
  }
  if (data.type === 'portal' && data.gate === 'garden' && !gardenWorldUnlocked) {
    if ((inventory['Кристалл'] || 0) < 6) {
      say('Нужно 6 кристаллов. Найди их на Звёздных островах.');
      return;
    }
    inventory['Кристалл'] -= 6;
    gardenWorldUnlocked = true;
    gardenGateLabel.userData.setText('САД ОТКРЫТ\nВХОД БЕСПЛАТНЫЙ');
    try {
      localStorage.setItem('petWorldCloudGardenV1', 'true');
    } catch (error) {
      console.warn('Cloud garden progress could not be saved.', error);
    }
    window.updateUI();
  }
  if (data.type === 'ore' && data.kind === 'Радужный лепесток' && Number.isInteger(data.gardenPetalSlot)) {
    const slot = data.gardenPetalSlot;
    interactBeforeGardenV1(object);
    window.setTimeout(function () { spawnGardenPetal(slot); }, 35000);
    return;
  }
  interactBeforeGardenV1(object);
};

const openServiceBeforeGardenV1 = openService;
openService = function (type) {
  if (type !== 'garden') return openServiceBeforeGardenV1(type);
  const petals = inventory['Радужный лепесток'] || 0;
  modal('🌈 Облачный сад', '<p>Посади семена на грядках, собери цветы и помоги Садовому духу.</p><p>Лепестки: <b>' + petals + '/5</b></p><p class="small">За 5 лепестков: 650 монет и 1 алмаз. Цветы возвращаются через 35 секунд.</p><button onclick="claimGardenQuestV1()">Обменять 5 лепестков</button>');
};
window.openService = openService;
window.claimGardenQuestV1 = function () {
  const petals = inventory['Радужный лепесток'] || 0;
  if (petals < 5) {
    say('Собери ещё ' + (5 - petals) + ' радужных лепестков.');
    return;
  }
  inventory['Радужный лепесток'] -= 5;
  coins += 650;
  diamonds++;
  window.updateUI();
  say('Обмен готов! +650 монет и +1 алмаз.');
  openService('garden');
};

const teleportBeforeGardenV1 = teleportMine;
function updateGardenVisibilityV1() {
  gardenWorldGroup.visible = currentWorld === 'garden';
  secondWorldGroup.visible = currentWorld === 'star';
  for (const farm of gardenFarms) {
    for (const part of farm.parts) part.visible = currentWorld === 'garden';
  }
  for (const crop of crops) {
    const cropWorld = crop.farm && crop.farm.world ? crop.farm.world : 'surface';
    const visible = currentWorld === cropWorld;
    crop.mesh.visible = visible;
    if (crop.tag) crop.tag.visible = visible;
  }
  for (const mob of islandMobs) {
    mob.visible = mob.userData.starCreature ? currentWorld === 'star' : currentWorld === 'surface';
  }
  for (const chest of treasureChests) {
    chest.visible = currentWorld === 'surface';
    if (chest.userData.tag) chest.userData.tag.visible = currentWorld === 'surface';
  }
  for (const boss of bosses) {
    const visible = bossWorldOf(boss) === currentWorld;
    boss.visible = visible;
    if (boss.userData.nameTag) boss.userData.nameTag.visible = visible;
    if (boss.userData.arena) boss.userData.arena.visible = visible;
  }
}
teleportMine = function (destination) {
  if (destination === 'garden') {
    currentWorld = 'garden';
    player.position.set(gardenCenter.x, 0, gardenCenter.z);
    verticalVelocity = 0;
    onGround = true;
    pet.position.set(gardenCenter.x + 1, 0, gardenCenter.z + 1);
    if (!gardenWelcomeGiftGiven) {
      inventory['Морковь семена'] = (inventory['Морковь семена'] || 0) + 3;
      inventory['Клубника семена'] = (inventory['Клубника семена'] || 0) + 3;
      selected = 'Морковь семена';
      gardenWelcomeGiftGiven = true;
      updateUI();
      say('Добро пожаловать! Тебе подарены семена для первых грядок.');
    } else {
      say('Ты снова в Облачном саду. Вырасти урожай и собери лепестки!');
    }
  } else {
    teleportBeforeGardenV1(destination);
    verticalVelocity = 0;
    onGround = true;
  }
  updateGardenVisibilityV1();
  pet.position.set(player.position.x + 1, player.position.y, player.position.z + 1);
};

const findTargetBeforeGardenV1 = window.findTarget;
window.findTarget = function () {
  if (findTargetBeforeGardenV1) findTargetBeforeGardenV1();
  if (currentTarget && currentTarget.o) {
    const object = currentTarget.o;
    let node = object;
    let belongsToGarden = false;
    let belongsToStar = false;
    while (node) {
      if (node === gardenWorldGroup) {
        belongsToGarden = true;
      }
      if (node === secondWorldGroup) belongsToStar = true;
      node = node.parent;
    }
    if (object.userData && object.userData.farm && object.userData.farm.world === 'garden') belongsToGarden = true;
    if ((currentWorld !== 'garden' && belongsToGarden) || (currentWorld !== 'star' && belongsToStar)) currentTarget = null;
    else if (object.userData && object.userData.type === 'portal' && object.userData.to === 'garden') {
      currentTarget.hint = gardenWorldUnlocked ? 'Портал в Облачный сад' : 'Портал в Облачный сад · нужны 6 кристаллов';
    } else if (object.userData && object.userData.returnGarden) {
      currentTarget.hint = 'Вернуться на Звёздные острова';
    }
  }
  if (currentWorld !== 'garden' && crops.some(function (crop) {
    return crop.farm && crop.farm.world === 'garden' && player.position.distanceTo(crop.mesh.position) < 5;
  })) currentTarget = null;
  return currentTarget;
};

function ensurePetMaxHpV1(petRecord) {
  const species = petDefs.find(function (definition) { return definition[0] === petRecord.name; });
  const speciesHp = Number(species && species[3]);
  const savedHp = Number(petRecord.hpMax);
  const currentHp = Number(petRecord.hp);
  const maxHp = savedHp > 0 ? savedHp : speciesHp > 0 ? speciesHp : currentHp > 0 ? currentHp : 14;
  petRecord.hpMax = maxHp;
  return maxHp;
}
for (const petRecord of petRoster) ensurePetMaxHpV1(petRecord);
const choosePetBeforeMaxHpV1 = window.choosePet;
window.choosePet = function (index) {
  const petRecord = petRoster[index];
  if (petRecord) ensurePetMaxHpV1(petRecord);
  return choosePetBeforeMaxHpV1(index);
};

const updateUIBeforeItemSelectionV1 = window.updateUI;
window.updateUI = function () {
  updateUIBeforeItemSelectionV1();
  document.querySelectorAll('#hotbar button[data-item], #bagPanel button[data-item]').forEach(function (button) {
    button.classList.toggle('active', button.dataset.item === selected);
  });
};
updateUI = window.updateUI;

document.getElementById('ui').addEventListener('click', function (event) {
  const target = event.target instanceof Element
    ? event.target.closest('#hotbar button[data-item], #bagPanel button[data-item]')
    : null;
  if (!target) return;
  event.preventDefault();
  event.stopPropagation();
  window.selectItem(target.dataset.item);
}, true);

function setGraphicsPerformanceV1(level, persist = true) {
  const quality = ['high', 'medium', 'low'].includes(level) ? level : 'high';
  graphicsLevel = quality;
  const mobile = matchMedia('(max-width: 800px)').matches;
  const pixelRatio = quality === 'high' ? (mobile ? 1.1 : 1.5) : quality === 'medium' ? (mobile ? .9 : 1.2) : (mobile ? .7 : .9);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, pixelRatio));
  renderer.shadowMap.enabled = quality !== 'low';
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  if (renderer.shadowMap.enabled) {
    const shadowSize = quality === 'high' ? (mobile ? 768 : 1024) : (mobile ? 384 : 512);
    sun.shadow.mapSize.set(shadowSize, shadowSize);
    sun.shadow.needsUpdate = true;
  }
  renderer.setSize(innerWidth, innerHeight, true);
  if (persist) {
    try {
      localStorage.setItem('petWorldGraphicsQualityV1', quality);
    } catch (error) {
      console.warn('Graphics preference could not be saved.', error);
    }
  }
}
window.setGraphics = setGraphicsPerformanceV1;
window.addEventListener('resize', function () {
  setGraphicsPerformanceV1(graphicsLevel, false);
}, { passive: true });
const graphicsSelectV1 = document.getElementById('graphicsSelect');
let savedGraphicsQualityV1='';
try {
  savedGraphicsQualityV1=localStorage.getItem('petWorldGraphicsQualityV1')||'';
} catch (error) {
  console.warn('Graphics preference could not be loaded.', error);
}
const deviceMemoryV1=Number(navigator.deviceMemory)||0;
const hardwareConcurrencyV1=Number(navigator.hardwareConcurrency)||0;
const lowEndDeviceV1=(deviceMemoryV1>0&&deviceMemoryV1<=4)||(hardwareConcurrencyV1>0&&hardwareConcurrencyV1<=4);
const recommendedGraphicsQualityV1=lowEndDeviceV1?'low':'medium';
const initialGraphicsQualityV1=['high','medium','low'].includes(savedGraphicsQualityV1)?savedGraphicsQualityV1:recommendedGraphicsQualityV1;
if (graphicsSelectV1) graphicsSelectV1.value = initialGraphicsQualityV1;
window.setGraphics(initialGraphicsQualityV1);

const eggBonusDropsV1 = [
  { chance: .005, item: 'Алмаз', count: 1 },
  { chance: .015, item: 'Кристалл', count: 1 },
];
function eggChanceV1(egg) {
  if (egg.name === 'Редкий') return 1 / 12;
  const commonWeight = eggLooks.filter(function (item) { return item.name !== 'Редкий'; })
    .reduce(function (sum, item) { return sum + item.weight; }, 0);
  return egg.weight / commonWeight * (11 / 12);
}
function makeInfoBoardV1(x, z, title, rows, accent) {
  const frame = new THREE.Mesh(new THREE.BoxGeometry(4.65, 4.25, .28), mat(0x674529));
  frame.position.set(x, 3.2, z);
  frame.castShadow = false;
  frame.receiveShadow = false;
  scene.add(frame);
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(.11, .13, 2.7, 8), mat(0x70472c));
    post.position.set(x + side * 1.72, 1.1, z);
    scene.add(post);
  }
  const canvas = document.createElement('canvas');
  canvas.width = 720;
  canvas.height = 620;
  const context = canvas.getContext('2d');
  context.fillStyle = '#17251df2';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = accent;
  context.fillRect(0, 0, canvas.width, 78);
  context.textAlign = 'center';
  context.fillStyle = '#fff';
  context.font = 'bold 35px Arial';
  context.fillText(title, 360, 51, 680);
  rows.forEach(function (row, index) {
    context.textAlign = 'left';
    context.fillStyle = row.color || '#f4f4e8';
    context.font = (row.small ? '22px' : 'bold 25px') + ' Arial';
    context.fillText(row.text, 28, 132 + index * 75, 665);
  });
  const texture = new THREE.CanvasTexture(canvas);
  const sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthWrite: false }));
  sign.position.set(x, 3.2, z + .18);
  sign.scale.set(4.45, 3.82, 1);
  scene.add(sign);
}
const eggRowsV1 = eggLooks.map(function (egg) {
  const chance = (eggChanceV1(egg) * 100).toFixed(eggChanceV1(egg) < .01 ? 2 : 1);
  return { text: '🥚 ' + egg.name + ' · ' + egg.cost.toLocaleString('ru-RU') + ' · ' + chance + '%', color: '#' + egg.color.toString(16).padStart(6, '0') };
});
makeInfoBoardV1(-7.3, conveyorStart - 2, 'ЯЙЦА · ЦЕНЫ И ШАНСЫ', eggRowsV1.slice(0, 3), '#397b66');
makeInfoBoardV1(-2.45, conveyorStart - 2, 'ЯЙЦА · ЦЕНЫ И ШАНСЫ', eggRowsV1.slice(3, 6), '#536b9c');
makeInfoBoardV1(2.45, conveyorStart - 2, 'ЯЙЦА · ЦЕНЫ И ШАНСЫ', eggRowsV1.slice(6, 9), '#88539a');
makeInfoBoardV1(7.3, conveyorStart - 2, 'МУТАЦИИ И БОНУСЫ', [
  { text: 'Растения: Большой ×1,35; корни — плоды крупнее', small: true },
  { text: 'Вторая голова ×2, третья ×3 плода; космос ×1,5', small: true },
  { text: 'Фрукты: золотой ×1,5; сияющий ×1,35; сочный ×1,2; кристальный ×2', small: true },
  { text: 'Мут. фрукт: питомцу +3 HP/+2,5 энергии', small: true },
  { text: '12% шанс мутации/способности питомца', small: true },
  { text: 'Иначе: +25 XP и +0,2 урона питомцу', small: true },
  { text: 'Бонусы яйца: алмаз 0,5%, кристалл 1,5%, вкусняшка 2%', small: true }
], '#9a6d2d');

let maxEquippedPetsV1 = 2;
function getPetSlotCostV1() {
  return Math.ceil(30 * Math.pow(1.5, maxEquippedPetsV1 - 2));
}
function updatePetSlotButtonV1() {
  let button = document.getElementById('petSlotUpgradeV1');
  if (!button) {
    button = document.createElement('button');
    button.id = 'petSlotUpgradeV1';
    button.type = 'button';
    button.style.cssText = 'width:100%;margin:6px 0;padding:7px;font-size:11px';
    const title = document.querySelector('#sidePets>b');
    if (title) title.insertAdjacentElement('afterend', button);
    button.addEventListener('click', window.buyPetSlotV1);
  }
  button.textContent = maxEquippedPetsV1 >= 8
    ? '🔒 Максимум экипированных питомцев: 8'
    : '➕ Ещё 1 слот питомца · ' + getPetSlotCostV1() + ' 💎';
  button.disabled = maxEquippedPetsV1 >= 8;
}
window.buyPetSlotV1 = function () {
  if (maxEquippedPetsV1 >= 8) return;
  const cost = getPetSlotCostV1();
  if (diamonds < cost) {
    say('Нужно ' + cost + ' алмазов для нового слота.');
    return;
  }
  diamonds -= cost;
  maxEquippedPetsV1++;
  updatePetSlotButtonV1();
  updateUI();
  say('Открыт слот питомца: ' + maxEquippedPetsV1 + '/8.');
};
const choosePetBeforeSlotUpgradeV1 = window.choosePet;
window.choosePet = function (index) {
  const petRecord = petRoster[index];
  if (!petRecord) return;
  if (!equippedPetIds.has(petRecord.uid)) {
    if (equippedPetIds.size >= maxEquippedPetsV1) {
      say('Нужен новый слот: купи его за ' + getPetSlotCostV1() + ' алмазов.');
      return;
    }
    equippedPetIds.add(petRecord.uid);
  }
  const result = choosePetBeforeSlotUpgradeV1(index);
  secondPetModel.visible = equippedPetIds.size > 1;
  updateUI();
  return result;
};
window.toggleEquipPet = function (index) {
  const petRecord = petRoster[index];
  if (!petRecord) return;
  if (equippedPetIds.has(petRecord.uid)) {
    if (equippedPetIds.size <= 1) {
      say('Оставь хотя бы одного питомца экипированным.');
      return;
    }
    equippedPetIds.delete(petRecord.uid);
    if (activePetName === petRecord.name) {
      const next = petRoster.find(function (item) { return equippedPetIds.has(item.uid); });
      if (next) window.choosePet(petRoster.indexOf(next));
    }
  } else {
    if (equippedPetIds.size >= maxEquippedPetsV1) {
      say('Купи дополнительный слот за ' + getPetSlotCostV1() + ' алмазов.');
      return;
    }
    equippedPetIds.add(petRecord.uid);
    window.choosePet(index);
  }
  secondPetModel.visible = equippedPetIds.size > 1;
  updateUI();
};
window.holdPetToEquip = function (index) { window.toggleEquipPet(index); };
const extraPetModelsV1 = [secondPetModel];
function updateExtraPetModelsV1() {
  const needed = Math.max(0, equippedPetIds.size - 1);
  while (extraPetModelsV1.length < needed) {
    const model = pet.clone(true);
    model.visible = false;
    scene.add(model);
    extraPetModelsV1.push(model);
  }
  extraPetModelsV1.forEach(function (model, index) {
    model.visible = index < needed;
    if (!model.visible) return;
    const angle = player.rotation.y + Math.PI + (index - (needed - 1) / 2) * .55;
    const x = player.position.x + Math.sin(angle) * 1.8;
    const z = player.position.z + Math.cos(angle) * 1.8;
    model.position.x += (x - model.position.x) * .18;
    model.position.z += (z - model.position.z) * .18;
    model.position.y = player.position.y + Math.sin(performance.now() * .006 + index) * .07;
    model.rotation.y = angle;
  });
}
window.setInterval(updateExtraPetModelsV1, 100);
updatePetSlotButtonV1();

const tutorialKeyV1 = 'petWorldTutorialSeenV1';
window.showTutorialV1 = function () {
  try { localStorage.setItem(tutorialKeyV1, 'true'); }
  catch (error) { console.warn('Tutorial setting could not be saved.', error); }
  modal('📘 Быстрый старт', '<p><b>Движение:</b> WASD или левый стик; мышь поворачивает камеру; Пробел — прыжок.</p><p><b>Ферма:</b> выбери семена внизу, подойди к грядке и нажми по земле. Урожай собери кнопкой взаимодействия.</p><p><b>Яйца:</b> покупай их на конвейере. Доставь яйцо в Облачный сад, чтобы получить его; рядом с другим игроком яйцо можно перепродать за +25% к текущей цене.</p><p><b>Ночь:</b> воры могут унести готовый фрукт. Питомец, отдыхающий на лежанке, охраняет урожай.</p><p><b>Мутации:</b> таблицы у начала конвейера объясняют эффекты. Комната мультиплеера выбирается в панели «Комната».</p>');
};
const tutorialButtonV1 = document.createElement('button');
tutorialButtonV1.type = 'button';
tutorialButtonV1.textContent = '📘 Обучение';
tutorialButtonV1.style.cssText = 'padding:7px 10px;font-size:11px;background:#203d30;color:#fff;border:1px solid #ffffff55;box-shadow:0 3px 0 #10271d';
tutorialButtonV1.addEventListener('click', window.showTutorialV1);
document.getElementById('rightHud').appendChild(tutorialButtonV1);
let tutorialSeenV1 = false;
try { tutorialSeenV1 = localStorage.getItem(tutorialKeyV1) === 'true'; }
catch (error) { console.warn('Tutorial setting could not be read.', error); }
if (!tutorialSeenV1) window.setTimeout(window.showTutorialV1, 900);

let carriedEggV1 = null;
let pendingEggDeliveryV1 = false;
let eggCarryStatusV1 = document.createElement('div');
eggCarryStatusV1.id = 'eggCarryStatusV1';
eggCarryStatusV1.style.cssText = 'position:absolute;left:8px;bottom:150px;z-index:5;max-width:230px;padding:7px 10px;border-radius:10px;background:#17251ddd;border:1px solid #ffffff55;font-size:12px;pointer-events:none;display:none';
document.getElementById('ui').appendChild(eggCarryStatusV1);
function refreshCarriedEggV1() {
  if (!carriedEggV1) {
    eggCarryStatusV1.style.display = 'none';
    return;
  }
  eggCarryStatusV1.style.display = 'block';
  eggCarryStatusV1.textContent = '🥚 ' + carriedEggV1.rarity + ' · доставка в сад · перепродажа: ' + Math.ceil(carriedEggV1.ask) + ' 🪙';
}
function clearCarriedEggV1() {
  if (carriedEggV1 && carriedEggV1.mesh && carriedEggV1.mesh.parent) carriedEggV1.mesh.parent.remove(carriedEggV1.mesh);
  carriedEggV1 = null;
  refreshCarriedEggV1();
}
function createCarriedEggV1(rarity, baseCost, ask, id, serverTracked) {
  const look = eggLooks.find(function (egg) { return egg.name === rarity; }) || eggLooks[0];
  const mesh = makeConveyorEgg(look, conveyorStart);
  scene.remove(mesh);
  player.add(mesh);
  mesh.position.set(.72, 2.12, .48);
  mesh.scale.setScalar(.62);
  carriedEggV1 = { id: id, rarity: look.name, baseCost: baseCost, ask: ask, mesh: mesh, serverTracked: serverTracked };
  refreshCarriedEggV1();
}
function deliverCarriedEggV1() {
  if (!carriedEggV1) return;
  if (carriedEggV1.serverPending) {
    pendingEggDeliveryV1 = true;
    return;
  }
  const delivered = carriedEggV1;
  if (delivered.serverTracked && window.sendMultiplayerAction)
    window.sendMultiplayerAction('egg-delivered', { eggId: delivered.id });
  inventory['Яйцо'] = (inventory['Яйцо'] || 0) + 1;
  window.currentEggTier = delivered.rarity;
  clearCarriedEggV1();
  updateUI();
  say('Яйцо доставлено в сад! Оно добавлено в рюкзак.');
}
function rollEggBonusV1() {
  const roll = Math.random();
  let cumulative = 0;
  for (const bonus of eggBonusDropsV1) {
    cumulative += bonus.chance;
    if (roll < cumulative) {
      inventory[bonus.item] = (inventory[bonus.item] || 0) + bonus.count;
      say('Редкий бонус яйца: ' + bonus.item + '!');
      return;
    }
  }
}
const interactBeforeCourierV1 = interact;
interact = function (object) {
  if (!object || !object.userData || object.userData.type !== 'egg') return interactBeforeCourierV1(object);
  if (carriedEggV1) {
    say('Сначала доставь или перепродай яйцо, которое несёшь.');
    return;
  }
  const cost = Number(object.userData.cost) || 0;
  if (coins < cost) {
    say('Не хватает монет на это яйцо.');
    return;
  }
  const rarity = String(object.userData.rarity || 'Обычный');
  coins -= cost;
  if (object.parent) object.parent.remove(object);
  if (object.userData.tag && object.userData.tag.parent) object.userData.tag.parent.remove(object.userData.tag);
  createCarriedEggV1(rarity, cost, Math.ceil(cost * 1.25), 'local-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7), false);
  const started = window.sendMultiplayerAction && window.sendMultiplayerAction('egg-start', { rarity: rarity });
  if (started) carriedEggV1.serverPending = true;
  rollEggBonusV1();
  updateUI();
  say('Неси яйцо в Облачный сад. Другой игрок может перекупить его на 25% дороже.');
};
window.__petWorldNetApi.acceptEggStart = function (egg) {
  if (!carriedEggV1 || !egg || carriedEggV1.rarity !== egg.rarity) return;
  carriedEggV1.id = String(egg.id);
  carriedEggV1.ask = Number(egg.ask) || carriedEggV1.ask;
  carriedEggV1.serverPending = false;
  carriedEggV1.serverTracked = true;
  refreshCarriedEggV1();
  if (pendingEggDeliveryV1) {
    pendingEggDeliveryV1 = false;
    deliverCarriedEggV1();
  }
};
window.__petWorldNetApi.acceptEggTransfer = function (message) {
  if (carriedEggV1) return;
  const paid = Number(message.paid) || 0;
  if (coins < paid) {
    say('Недостаточно монет для покупки яйца у игрока.');
    return;
  }
  coins -= paid;
  createCarriedEggV1(String(message.rarity || 'Обычный'), Number(message.baseCost) || 800,
    Number(message.nextAsk) || Math.ceil(paid * 1.25), String(message.eggId), true);
  updateUI();
  say('Ты купил яйцо у игрока. Доставь его в сад или перепродай дальше.');
};
window.__petWorldNetApi.completeEggSale = function (message) {
  if (!carriedEggV1 || carriedEggV1.id !== message.eggId) return;
  coins += Math.max(0, Number(message.amount) || 0);
  clearCarriedEggV1();
  updateUI();
  say('Яйцо перекуплено игроком: +' + Math.round(Number(message.amount) || 0) + ' монет.');
};
window.__petWorldNetApi.requestEggTransfer = function (remoteId) {
  if (carriedEggV1) {
    say('Сначала доставь или перепродай своё яйцо.');
    return;
  }
  const avatar = remotePlayersV1.get(remoteId);
  if (!avatar || !avatar.carriedEgg) return;
  const price = Math.ceil(avatar.carriedEgg.ask);
  if (coins < price) {
    say('Для перепродажи нужно ' + price + ' монет.');
    return;
  }
  if (!window.sendMultiplayerAction || !window.sendMultiplayerAction('egg-transfer', { eggId: avatar.carriedEgg.id }))
    say('Нет соединения с комнатой.');
};
const findTargetBeforeEggCourierV1 = window.findTarget;
window.findTarget = function () {
  findTargetBeforeEggCourierV1();
  if (carriedEggV1) return currentTarget;
  let nearest = null;
  let nearestDistance = 3.8;
  for (const [id, avatar] of remotePlayersV1) {
    if (!avatar.root.visible || !avatar.carriedEgg) continue;
    const distance = player.position.distanceTo(avatar.root.position);
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearest = { id: id, avatar: avatar };
    }
  }
  if (nearest) {
    const price = Math.ceil(nearest.avatar.carriedEgg.ask);
    currentTarget = {
      o: nearest.avatar.root,
      hint: '🥚 Купить яйцо у ' + nearest.avatar.name + ' · ' + price + ' монет (+25%)',
      act: function () { window.__petWorldNetApi.requestEggTransfer(nearest.id); }
    };
  }
  return currentTarget;
};
window.setInterval(function () {
  if (!carriedEggV1 || currentWorld !== 'garden') return;
  if (player.position.distanceTo(new THREE.Vector3(gardenCenter.x, player.position.y, gardenCenter.z)) <= 11)
    deliverCarriedEggV1();
}, 500);

window.setInterval(function () {
  if (!wasNight || petResting) return;
  if (Math.random() > .2) return;
  const readyCrops = crops.filter(function (crop) {
    if (!crop.ready || !crop.farm) return false;
    if (crop.farm.world && crop.farm.world !== currentWorld) return false;
    if (petResting && pet.userData.restBed &&
        Math.hypot(pet.userData.restBed.position.x - crop.farm.x, pet.userData.restBed.position.z - crop.farm.z) < 30) return false;
    return crop.fruitMeshes && crop.fruitMeshes.length > 0;
  });
  if (!readyCrops.length) return;
  const crop = readyCrops[Math.floor(Math.random() * readyCrops.length)];
  const fruit = crop.fruitMeshes.pop();
  if (fruit && fruit.parent) {
    fruit.parent.remove(fruit);
    fruit.geometry.dispose();
    if (Array.isArray(fruit.material)) fruit.material.forEach(function (material) { material.dispose(); });
    else fruit.material.dispose();
  }
  if (crop.perennial && typeof window.__petWorldRegrowPerennialV1 === 'function') {
    window.__petWorldRegrowPerennialV1(crop);
  } else if (!crop.fruitMeshes.length) {
    scene.remove(crop.mesh);
    if (crop.tag) scene.remove(crop.tag);
    const index = crops.indexOf(crop);
    if (index >= 0) crops.splice(index, 1);
  }
  say('Ночью вор утащил фрукт! Питомец на лежанке охраняет урожай.');
}, 15000);

const finalUpdateUIBeforeMutationV1 = window.updateUI;
window.updateUI = function () {
  finalUpdateUIBeforeMutationV1();
  const cards = document.getElementById('petCards');
  const heading = cards && cards.querySelector('h4');
  if (heading) heading.textContent = '⚔️ Экипированы (' + equippedPetIds.size + '/' + maxEquippedPetsV1 + ')';
  updatePetSlotButtonV1();
};
updateUI = window.updateUI;
window.setTimeout(function () {
  if (carriedEggV1 && currentWorld === 'garden') deliverCarriedEggV1();
}, 1000);

let onlineLeaderboardV1 = [];
window.__petWorldNetApi.updateLeaderboard = function (players) {
  onlineLeaderboardV1 = (Array.isArray(players) ? players : []).map(function (entry) {
    return {
      name: String(entry.name || 'Игрок').replace(/[<>]/g, '').slice(0, 18),
      room: Number(entry.room) || 1,
      power: Math.max(0, Number(entry.power) || 0)
    };
  }).sort(function (a, b) { return b.power - a.power; }).slice(0, 50);
};
window.openLeaderboardV1 = function () {
  const rows = onlineLeaderboardV1.length
    ? onlineLeaderboardV1.map(function (entry, index) {
      return '<tr><td>' + (index + 1) + '</td><td>' + entry.name + '</td><td>Комната ' + entry.room + '</td><td>' + Math.floor(entry.power).toLocaleString('ru-RU') + '</td></tr>';
    }).join('')
    : '<tr><td colspan="4">Подключись к комнате, чтобы увидеть игроков.</td></tr>';
  modal('🏆 Топ 50 по силе', '<p>Рейтинг игроков, находящихся онлайн во всех пяти комнатах.</p><table style="width:100%;font-size:12px;border-collapse:collapse"><thead><tr><th>#</th><th>Игрок</th><th>Комната</th><th>Сила</th></tr></thead><tbody>' + rows + '</tbody></table>');
};
const leaderboardButtonV1 = document.createElement('button');
leaderboardButtonV1.type = 'button';
leaderboardButtonV1.textContent = '🏆 Топ 50';
leaderboardButtonV1.style.cssText = 'padding:7px 10px;font-size:11px;background:#203d30;color:#fff;border:1px solid #ffffff55;box-shadow:0 3px 0 #10271d';
leaderboardButtonV1.addEventListener('click', window.openLeaderboardV1);
document.getElementById('rightHud').appendChild(leaderboardButtonV1);

function activeArmorXpMultiplierV1() {
  const active = petRoster.find(function (record) { return record.name === activePetName && equippedPetIds.has(record.uid); });
  const multipliers = { 1: 1.1, 2: 1.2, 3: 1.35 };
  return active ? multipliers[Number(active.armorTier) || 0] || 1 : 1;
}
function applyPetArmorVisualV1(record) {
  if (pet.userData.armorVisual) {
    pet.remove(pet.userData.armorVisual);
    pet.userData.armorVisual.traverse(function (part) {
      if (!part.isMesh) return;
      part.geometry.dispose();
      if (Array.isArray(part.material)) part.material.forEach(function (material) { material.dispose(); });
      else part.material.dispose();
    });
    pet.userData.armorVisual = null;
  }
  const tier = Number(record && record.armorTier) || 0;
  if (!tier) return;
  const colors = [0, 0xb77b42, 0x9aa9b6, 0x70d7ed];
  const group = new THREE.Group();
  const plate = new THREE.Mesh(new THREE.BoxGeometry(.78, .35, .18), new THREE.MeshStandardMaterial({ color: colors[tier], metalness: .48, roughness: .42 }));
  plate.position.set(0, .66, .35);
  plate.castShadow = false;
  group.add(plate);
  for (const side of [-1, 1]) {
    const guard = new THREE.Mesh(new THREE.SphereGeometry(.15, 10, 8), plate.material);
    guard.position.set(side * .42, .78, .23);
    group.add(guard);
  }
  pet.add(group);
  pet.userData.armorVisual = group;
}
const choosePetBeforeArmorVisualV1 = window.choosePet;
window.choosePet = function (index) {
  const result = choosePetBeforeArmorVisualV1(index);
  const active = petRoster[index];
  if (active) applyPetArmorVisualV1(active);
  return result;
};
window.buyPetArmorV1 = function () {
  const active = petRoster.find(function (record) { return record.name === activePetName && equippedPetIds.has(record.uid); });
  if (!active) {
    say('Выбери экипированного питомца.');
    return;
  }
  const tier = Number(active.armorTier) || 0;
  const offers = [
    { tier: 1, name: 'Бронзовая броня', level: 8, cost: 5000, currency: 'coins', materials: { 'Бронзовый слиток': 4 }, xp: 10 },
    { tier: 2, name: 'Стальная броня', level: 18, cost: 18000, currency: 'coins', materials: { 'Стальной слиток': 6, 'Кристалл': 2 }, xp: 20 },
    { tier: 3, name: 'Звёздная броня', level: 30, cost: 40, currency: 'diamonds', materials: { 'Кристалл босса': 1, 'Кристалл': 8 }, xp: 35 }
  ];
  const offer = offers[tier];
  if (!offer) {
    say(active.name + ' уже носит лучшую броню.');
    return;
  }
  if (playerLevel < offer.level) {
    say(offer.name + ' откроется на уровне ' + offer.level + '.');
    return;
  }
  const missingMaterial = Object.entries(offer.materials).find(function (entry) {
    return (inventory[entry[0]] || 0) < entry[1];
  });
  if (missingMaterial) {
    say('Для крафта нужно: ' + missingMaterial[1] + ' × ' + missingMaterial[0] + '.');
    return;
  }
  const balance = offer.currency === 'coins' ? coins : diamonds;
  if (balance < offer.cost) {
    say('Для улучшения нужна ' + offer.cost + (offer.currency === 'coins' ? ' монета.' : ' алмазов.'));
    return;
  }
  if (offer.currency === 'coins') coins -= offer.cost;
  else diamonds -= offer.cost;
  Object.entries(offer.materials).forEach(function (entry) {
    inventory[entry[0]] -= entry[1];
  });
  active.armorTier = offer.tier;
  applyPetArmorVisualV1(active);
  updateUI();
  say(active.name + ': ' + offer.name + ' · +' + offer.xp + '% XP.');
  window.openPetArmorV1();
};
window.openPetArmorV1 = function () {
  const active = petRoster.find(function (record) { return record.name === activePetName && equippedPetIds.has(record.uid); });
  const tier = active ? Number(active.armorTier) || 0 : 0;
  const offers = [
    { name: 'Бронзовая броня', level: 8, cost: '5 000 монет', recipe: '4 бронзовых слитка', xp: '+10% XP' },
    { name: 'Стальная броня', level: 18, cost: '18 000 монет', recipe: '6 стальных слитков + 2 кристалла', xp: '+20% XP' },
    { name: 'Звёздная броня', level: 30, cost: '40 алмазов', recipe: '1 кристалл босса + 8 кристаллов', xp: '+35% XP' }
  ];
  const next = offers[tier];
  modal('🛡️ Крафт брони питомца', '<p>Уровень игрока: <b>' + playerLevel + '</b>. Броня усиливает питомца и повышает XP за урон боссам.</p><p>Питомец: <b>' + (active ? active.name : 'не выбран') + '</b> · броня: <b>' + (tier ? offers[tier - 1].name : 'нет') + '</b></p>' +
    (next ? '<div class="shop-item"><b>' + next.name + '</b><p>Открывается на уровне ' + next.level + ' · рецепт: ' + next.recipe + ' · ' + next.cost + ' · ' + next.xp + '</p><button ' + (playerLevel < next.level ? 'disabled' : '') + ' onclick="buyPetArmorV1()">' + (playerLevel < next.level ? '🔒 Нужен уровень ' + next.level : 'Скрафтить · ' + next.cost) + '</button></div>' : '<p>Лучшая броня уже скрафчена.</p>'));
};
const petArmorButtonV1 = document.createElement('button');
petArmorButtonV1.type = 'button';
petArmorButtonV1.textContent = '🛡️ Броня питомца';
petArmorButtonV1.style.cssText = 'width:100%;margin:5px 0;padding:7px;font-size:11px';
petArmorButtonV1.addEventListener('click', window.openPetArmorV1);
document.getElementById('sidePets').appendChild(petArmorButtonV1);

const swordRootV1 = new THREE.Group();
const swordBladeV1 = new THREE.Mesh(new THREE.BoxGeometry(.12, .92, .08), new THREE.MeshStandardMaterial({ color: 0xb9d7e3, metalness: .82, roughness: .24 }));
swordBladeV1.position.y = .48;
const swordGuardV1 = new THREE.Mesh(new THREE.BoxGeometry(.46, .10, .12), new THREE.MeshStandardMaterial({ color: 0xe9bd54, metalness: .65, roughness: .34 }));
swordGuardV1.position.y = .02;
const swordGripV1 = new THREE.Mesh(new THREE.CylinderGeometry(.07, .08, .38, 8), new THREE.MeshStandardMaterial({ color: 0x56372b, roughness: .88 }));
swordGripV1.position.y = -.22;
swordRootV1.add(swordBladeV1, swordGuardV1, swordGripV1);
swordRootV1.position.set(.65, 1.25, .24);
swordRootV1.rotation.z = -.45;
swordRootV1.visible = false;
player.add(swordRootV1);
let swordOwnedV1 = false;
let nextSwordHitV1 = 0;
function refreshSwordButtonV1() {
  const button = document.getElementById('swordButtonV1');
  if (button) button.remove();
}
window.buySwordV1 = function () {
  if (swordOwnedV1) {
    say('Меч уже куплен. Настрой его в кузнице.');
    return;
  }
  if (coins < 5000) {
    say('Меч стоит 5 000 монет.');
    return;
  }
  coins -= 5000;
  swordOwnedV1 = true;
  inventory['Меч'] = 1;
  swordRootV1.visible = true;
  window.updateUI();
  say('Меч куплен и экипирован!');
  window.openService('forge');
};
window.toggleSwordV1 = function () {
  if (!swordOwnedV1) {
    say('Меч можно купить в кузнице.');
    return;
  } else {
    swordRootV1.visible = !swordRootV1.visible;
    say(swordRootV1.visible ? 'Меч экипирован.' : 'Меч убран.');
  }
  refreshSwordButtonV1();
  window.updateUI();
  window.openService('forge');
};
refreshSwordButtonV1();
const openServiceBeforeForgeSwordV1 = window.openService;
window.openService = function (type) {
  const result = openServiceBeforeForgeSwordV1(type);
  if (type !== 'forge') return result;
  const menu = document.getElementById('mb');
  if (menu) {
    const swordAction = swordOwnedV1
      ? '<button onclick="toggleSwordV1()">' + (swordRootV1.visible ? 'Убрать меч' : 'Экипировать меч') + '</button>'
      : '<button onclick="buySwordV1()">Купить меч · 5 000 монет</button>';
    menu.insertAdjacentHTML('beforeend',
      '<hr><section class="shop-item"><span class="pic">🗡️</span><b>Кузнечное оружие</b><p>Меч автоматически атакует ближайшего босса, пока экипирован.</p>' + swordAction + '</section>');
    const pickaxeLevelByName = pickaxeLevelRequirementsV1;
    menu.querySelectorAll('button[onclick^="upgradePick("]').forEach(function (button) {
      const name = Object.keys(pickaxeLevelByName).find(function (pickaxe) {
        return (button.getAttribute('onclick') || '').includes("'" + pickaxe + "'");
      });
      if (!name) return;
      const requiredLevel = pickaxeLevelByName[name];
      button.title = 'Откроется на уровне ' + requiredLevel;
      if (playerLevel < requiredLevel) {
        button.disabled = true;
        button.textContent = '🔒 Уровень ' + requiredLevel + ' · ' + button.textContent;
      }
    });
    menu.insertAdjacentHTML('beforeend',
      '<hr><section class="shop-item"><span class="pic">🛡️</span><b>Крафт брони питомца</b><p>Рецепты брони открываются по уровню игрока.</p><button onclick="openPetArmorV1()">Открыть рецепты брони</button></section>');
  }
  return result;
};
function grantSwordXpV1(amount) {
  const boostedXp = amount * activeArmorXpMultiplierV1();
  playerXP += boostedXp;
  let levels = 0;
  while (playerLevel < 50 && playerXP >= playerXPForNext) {
    playerXP -= playerXPForNext;
    playerLevel++;
    levels++;
    coins += 250;
    if (playerLevel % 5 === 0) diamonds++;
    playerXPForNext = 250 + (playerLevel - 1) * 150;
  }
  try { localStorage.setItem(playerProgressKey, JSON.stringify({ level: playerLevel, xp: playerXP })); }
  catch (error) { console.warn('Player progress could not be saved.', error); }
  const xpEl = document.getElementById('xpValue');
  if (xpEl) xpEl.textContent = 'ур. ' + playerLevel + ' · ' + Math.floor(playerXP) + '/' + playerXPForNext;
  if (levels) say('Новый уровень: ' + playerLevel + '!');
}
function bossDiamondRewardV1(boss) {
  const power = Number(boss.userData.minPower) || 0;
  if (power < 5) return 0;
  if (power < 20) return 1;
  if (power < 60) return 2;
  if (power < 150) return 3;
  if (power < 300) return 4;
  return 5;
}
function grantBossRewardV1(boss) {
  const coinsReward = boss.userData.reward || Math.max(160, Math.round(160 + boss.userData.maxHp * 1.6));
  const diamondsReward = bossDiamondRewardV1(boss);
  coins += coinsReward;
  diamonds += diamondsReward;
  return { coins: coinsReward, diamonds: diamondsReward };
}
const bossUpdateBeforeArmorXpV1 = bossUpdate;
bossUpdate = function (dt, now) {
  const hpBefore = bosses.map(function (boss) { return [boss, Math.max(0, Number(boss.userData.hp) || 0)]; });
  const result = bossUpdateBeforeArmorXpV1(dt, now);
  const defeatedBossesV1 = hpBefore.filter(function (entry) {
    return entry[1] > 0 && Number(entry[0].userData.hp) <= 0;
  });
  defeatedBossesV1.forEach(function (entry) {
    const boss = entry[0];
    const diamondsReward = bossDiamondRewardV1(boss);
    diamonds += diamondsReward;
    grantBossXpV1(boss.userData.xpReward);
    say('Босс повержен! +' + (boss.userData.reward || 0) + ' монет · +' + diamondsReward + ' 💎');
  });
  if (defeatedBossesV1.length) updateUI();
  const damage = hpBefore.reduce(function (sum, entry) {
    return sum + Math.max(0, entry[1] - Math.max(0, Number(entry[0].userData.hp) || 0));
  }, 0);
  const multiplier = activeArmorXpMultiplierV1();
  if (damage > 0 && multiplier > 1) grantSwordXpV1(damage * (multiplier - 1) / multiplier);
  return result;
};
function defeatBossWithSwordV1(boss) {
  if (!boss.parent) return;
  window.defeatedBosses.add(String(boss.userData.bossName || '').toLowerCase());
  const reward = grantBossRewardV1(boss);
  grantBossXpV1(boss.userData.xpReward);
  inventory['Кристалл босса'] = (inventory['Кристалл босса'] || 0) + 1;
  inventory['Эссенция'] = (inventory['Эссенция'] || 0) + 2;
  scene.remove(boss);
  if (boss.userData.nameTag && boss.userData.nameTag.parent) boss.userData.nameTag.parent.remove(boss.userData.nameTag);
  if (boss.userData.arena && boss.userData.arena.parent) boss.userData.arena.parent.remove(boss.userData.arena);
  boss.visible = false;
  if (typeof v30q !== 'undefined') {
    v30q.daily.boss = (v30q.daily.boss || 0) + 1;
    v30q.weekly.boss = (v30q.weekly.boss || 0) + 1;
    petWorldDailyV30.save();
  }
  scheduleBossSpawn(boss);
  updateUI();
  say('Меч победил ' + boss.userData.bossName + '! +' + reward.coins + ' монет · +' + reward.diamonds + ' 💎');
}
window.setInterval(function () {
  if (!swordOwnedV1 || !swordRootV1.visible || Date.now() < nextSwordHitV1) return;
  const boss = bosses.find(function (target) {
    return target.parent && bossWorldOf(target) === currentWorld && player.position.distanceTo(target.position) < 4.8;
  });
  if (!boss) return;
  nextSwordHitV1 = Date.now() + 1100;
  swordRootV1.rotation.x = -1.2;
  window.setTimeout(function () { swordRootV1.rotation.x = 0; }, 220);
  const active = petRoster.find(function (record) { return record.name === activePetName && equippedPetIds.has(record.uid); });
  const damage = 8 + Math.min(18, playerLevel * .5) + (active ? (Number(active.damage) || 1) * .35 : 0) + (Number(window.swordDamageBonusV1) || 0);
  if (window.__petWorldNetApi && window.__petWorldNetApi.online && window.sendMultiplayerAction) {
    grantSwordXpV1(damage);
    window.sendMultiplayerAction('boss-hit', { bossId: bosses.indexOf(boss), damage: damage });
    say('Удар мечом: −' + Math.round(damage) + ' HP боссу.');
    return;
  }
  const dealt = Math.min(Number(boss.userData.hp) || 0, damage);
  boss.userData.hp = Math.max(0, (Number(boss.userData.hp) || 0) - damage);
  if (boss.userData.hpBar) {
    const fill = boss.userData.hpBar.userData.fill;
    const ratio = Math.max(0, boss.userData.hp / Math.max(1, boss.userData.maxHp));
    fill.scale.x = ratio;
    fill.position.x = -(1 - ratio) * boss.userData.hpBar.userData.full / 2;
  }
  grantSwordXpV1(dealt);
  if (boss.userData.hp <= 0) defeatBossWithSwordV1(boss);
  else say('Удар мечом: −' + Math.round(dealt) + ' HP боссу.');
}, 120);

const loungerFarmV1 = farms[0];
const loungerCenterXv1 = loungerFarmV1.x - 6.2;
const loungerCenterZv1 = loungerFarmV1.z + 3.1;
let loungerFeedingV1 = null;
if ((inventory['Кровать'] || 0) > 0) {
  inventory['Лежанка'] = (inventory['Лежанка'] || 0) + inventory['Кровать'];
  delete inventory['Кровать'];
}

function releaseActiveLoungerV1() {
  const active = petRoster.find(function (record) { return record.name === activePetName; });
  const lounge = pet.userData.restBed;
  if (lounge && lounge.userData.occupiedBy && active && lounge.userData.occupiedBy === active.uid)
    lounge.userData.occupiedBy = null;
  pet.userData.restBed = null;
  petResting = false;
  loungerFeedingV1 = null;
}

function activePetForLoungerV1() {
  return petRoster.find(function (record) {
    return record.name === activePetName && equippedPetIds.has(record.uid);
  }) || null;
}

function feedSuperSnackV1() {
  const active = activePetForLoungerV1();
  if (!active) {
    say('Сначала экипируй питомца');
    return false;
  }
  if ((inventory['Супер вкусняшка'] || 0) < 1) {
    say('В рюкзаке нет супер-вкусняшки');
    return false;
  }
  inventory['Супер вкусняшка']--;
  active.superSnackFed = true;
  active.hp = Math.min(active.hpMax || active.hp || 14, (active.hp || 14) + 5);
  active.energy = Math.min(5, (active.energy ?? 5) + 2);
  if (active.name === activePetName) {
    petHP = active.hp;
    petEnergy = active.energy;
  }
  window.updateUI();
  say(active.name + ' съел супер-вкусняшку. Если питомец падёт, он вернётся!');
  return true;
}

function createLoungerV1(x, z, slot) {
  const lounge = new THREE.Group();
  const wood = mat(0x86563d);
  const cushion = mat(slot % 2 ? 0x7bb5d8 : 0xb47cdb);
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.2, 1.05), wood);
  base.position.y = 0.23;
  base.castShadow = true;
  lounge.add(base);
  const pad = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.18, 0.84), cushion);
  pad.position.set(0, 0.42, 0.01);
  pad.castShadow = true;
  lounge.add(pad);
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.48, 0.16), wood);
  back.position.set(0, 0.54, -0.51);
  back.rotation.x = -0.12;
  back.castShadow = true;
  lounge.add(back);
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.32, 0.9), wood);
    arm.position.set(side * 0.76, 0.42, 0.02);
    arm.castShadow = true;
    lounge.add(arm);
    for (const end of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 0.12), wood);
      leg.position.set(side * 0.65, 0.12, end * 0.38);
      lounge.add(leg);
    }
  }
  lounge.position.set(x, 0.5, z);
  lounge.userData = { type: 'lounger', home: false, occupiedBy: null };
  scene.add(lounge);
  return lounge;
}

function startLoungerFeedingV1() {
  const active = activePetForLoungerV1();
  if (!active || (!petResting && !loungerFeedingV1) || !pet.userData.restBed) {
    say('Сначала уложи питомца на лежанку');
    return;
  }
  if (loungerFeedingV1 && loungerFeedingV1.petId === active.uid) {
    loungerFeedingV1 = null;
    petResting = true;
    pet.rotation.x = -Math.PI / 2;
    say('Кормление закончено. Питомец снова отдыхает; за один только отдых XP не даётся.');
    return;
  }
  if (selected === 'Супер вкусняшка') {
    feedSuperSnackV1();
    return;
  }
  const food = selected || '';
  if (!isPetFoodAllowedLoungerV1(active, food)) {
    say(active.rarity === 'Обычный'
      ? 'Этот питомец не любит такую еду. Выбери его подходящий фрукт.'
      : 'Этот питомец ест только подходящие фрукты своей редкости или выше.');
    return;
  }
  if ((inventory[food] || 0) < 1) {
    say('Эта еда закончилась');
    return;
  }
  loungerFeedingV1 = { petId: active.uid, food: food, seconds: 0 };
  petResting = false;
  pet.rotation.x = 0;
  say(active.name + ' ест на лежанке: 1 XP за каждые 3 секунды и 1 фрукт. За отдых XP не даётся.');
}

const buyBeforeLoungerV1 = window.buy;
window.buy = function (name, cost) {
  if (name === 'Лежанка' || name === 'Кровать') {
    const price = Math.ceil((Number(cost) || 4200) * 1.5);
    if (coins < price) {
      say('Нужно ' + price + ' монет');
      return;
    }
    coins -= price;
    inventory['Лежанка'] = (inventory['Лежанка'] || 0) + 1;
    selected = 'Лежанка';
    updateUI();
    say('Лежанка в рюкзаке. Поставь её на зелёное место своей фермы.');
    return;
  }
  return buyBeforeLoungerV1(name, cost);
};

const shopBeforeLoungerV1 = shop;
shop = function () {
  shopBeforeLoungerV1();
  const itemList = document.getElementById('mb');
  if (!itemList) return;
  const oldLoungerCard = Array.from(itemList.querySelectorAll('.shop-item')).find(function (card) {
    return card.textContent.indexOf('Лежанка питомца') >= 0;
  });
  if (oldLoungerCard) {
    const button = oldLoungerCard.querySelector('button');
    if (button) {
      button.setAttribute('onclick', "buy('Лежанка',4200)");
      button.textContent = 'Купить · 6 300';
    }
    const title = oldLoungerCard.querySelector('b');
    if (title) title.textContent = 'Лежанка для питомца';
    const icon = oldLoungerCard.querySelector('.pic');
    if (icon) icon.textContent = '🛋️';
  }
  itemList.querySelectorAll('button[onclick="buyHeal()"]').forEach(function (button) {
    const heading = button.previousElementSibling;
    const divider = heading && heading.previousElementSibling;
    button.remove();
    if (heading) heading.remove();
    if (divider && divider.tagName === 'HR') divider.remove();
  });
  const petMedkitShop = document.getElementById('petMedkitShop');
  if (petMedkitShop) petMedkitShop.remove();
  itemList.insertAdjacentHTML('beforeend',
    '<hr><section class="shop-item"><span class="pic">🍭</span><b>Супер-вкусняшка</b><p>Съешь её до боя: если питомец падёт, он восстановится. Без неё питомец потеряется.</p><button onclick="buySuperSnackLoungerV1()">Купить · 12 000 монет</button></section>');
  itemList.insertAdjacentHTML('beforeend',
    '<hr><div class="shop-grid"><section class="shop-item"><span class="pic">🌱</span><b>Ускоритель роста</b><p>Сокращает время роста выбранного растения на 45%.</p><button onclick="buyCropBoosterLoungerV1(\'Ускоритель роста\',2200)">Купить · 2 200 монет</button></section><section class="shop-item"><span class="pic">✨</span><b>Стимулятор размера</b><p>Добавляет +40% к шансу вырасти крупнее. Можно применить дважды к одному растению.</p><button onclick="buyCropBoosterLoungerV1(\'Стимулятор размера\',3200)">Купить · 3 200 монет</button></section></div>');
};
let petBandageStockV1 = 0;
function refreshPetBandageStockV1() {
  const cycle=sharedWorldSeedV1?Math.floor((Date.now()-sharedWorldEpochV1)/300000):0;
  const roll=sharedWorldSeedV1?sharedWorldRollV1('bandage:'+cycle):Math.random();
  petBandageStockV1 = roll < 0.1 ? 1 : 0;
}
refreshPetBandageStockV1();
setInterval(refreshPetBandageStockV1, 300000);
const shopBeforePetBandagesV1 = shop;
shop = function () {
  shopBeforePetBandagesV1();
  const itemList = document.getElementById('mb');
  if (!itemList) return;
  itemList.insertAdjacentHTML('beforeend',
    '<hr><section class="shop-item"><span class="pic">🩹</span><b>Бинты для питомца · необычный товар</b><p>Во время боя восстанавливают 10% HP выбранного питомца. Можно применить 1 раз на каждого питомца.</p><p>В наличии: ' + petBandageStockV1 + '</p><button ' + (petBandageStockV1 ? '' : 'disabled') + ' onclick="buyPetBandageV1()">Купить · 2 600 монет</button></section>');
};
window.buyPetBandageV1 = function () {
  const price = 2600;
  if (petBandageStockV1 < 1) {
    say('Бинтов сейчас нет. Они иногда появляются при обновлении магазина.');
    return;
  }
  if (coins < price) {
    say('Нужно ' + price + ' монет');
    return;
  }
  petBandageStockV1--;
  coins -= price;
  inventory['Бинты для питомца'] = (inventory['Бинты для питомца'] || 0) + 1;
  window.updateUI();
  say('Бинты добавлены в рюкзак. Выбери их и нажми «Полечить питомца».');
  shop();
};
window.buyCropBoosterLoungerV1 = function (item, cost) {
  if (item !== 'Ускоритель роста' && item !== 'Стимулятор размера') return;
  const price = Math.max(1, Math.floor(Number(cost) || 0));
  if (coins < price) {
    say('Нужно ' + price + ' монет');
    return;
  }
  coins -= price;
  inventory[item] = (inventory[item] || 0) + 1;
  selected = item;
  window.updateUI();
  say(item + ' добавлен в рюкзак. Выбери растущее растение и нажми на него.');
};
window.buySuperSnackLoungerV1 = function () {
  const price = 12000;
  if (coins < price) {
    say('Нужно ' + price + ' монет');
    return;
  }
  coins -= price;
  inventory['Супер вкусняшка'] = (inventory['Супер вкусняшка'] || 0) + 1;
  updateUI();
  say('Супер-вкусняшка добавлена в рюкзак. Выбери её и покорми питомца у лежанки.');
};

const openDiamondShopBeforeSuperSnackV1 = window.openDiamondShopV30;
if (typeof openDiamondShopBeforeSuperSnackV1 === 'function') {
  window.openDiamondShopV30 = function () {
    openDiamondShopBeforeSuperSnackV1();
    const itemList = document.getElementById('mb');
    if (itemList) {
      Array.from(itemList.querySelectorAll('.shop-item')).forEach(function (card) {
        const title = card.querySelector('b');
        if (title && title.textContent.indexOf('Редкая вкусняшка') >= 0) {
          card.remove();
        }
      });
      itemList.insertAdjacentHTML('beforeend',
        '<div class="shop-item"><span class="pic">🍭</span><b>Супер-вкусняшка</b><p>Защищает одного питомца от потери при поражении.</p><button onclick="buySuperSnackWithDiamondsLoungerV1()">20 алмазов</button></div>');
    }
  };
}
window.buySuperSnackWithDiamondsLoungerV1 = function () {
  if (diamonds < 20) {
    say('Нужно 20 алмазов');
    return;
  }
  diamonds -= 20;
  inventory['Супер вкусняшка'] = (inventory['Супер вкусняшка'] || 0) + 1;
  window.updateUI();
  window.openDiamondShopV30();
  say('Супер-вкусняшка добавлена в рюкзак.');
};

const choosePetBeforeLoungerV1 = window.choosePet;
window.choosePet = function (index) {
  const next = petRoster[index];
  const current = petRoster.find(function (record) { return record.name === activePetName; });
  if (current && next && current.uid !== next.uid) releaseActiveLoungerV1();
  return choosePetBeforeLoungerV1(index);
};

const feedPetBeforeSuperSnackV1 = window.feedPet;
window.feedPet = function () {
  if (selected === 'Супер вкусняшка') return feedSuperSnackV1();
  return feedPetBeforeSuperSnackV1();
};

const findTargetBeforeLoungerV1 = window.findTarget;
window.findTarget = function () {
  findTargetBeforeLoungerV1();
  const zoneDistance = Math.hypot(player.position.x - loungerCenterXv1, player.position.z - loungerCenterZv1);
  if (selected === 'Лежанка' && (inventory['Лежанка'] || 0) > 0 && zoneDistance < 7) {
    currentTarget = {
      hint: insideBedZoneV14(player.position.x, player.position.z) ? 'Поставить лежанку на зелёное место' : 'Подойди к зелёному месту фермы',
      act: function () {
        if (!insideBedZoneV14(player.position.x, player.position.z)) {
          say('Лежанку можно ставить только на зелёное место');
          return;
        }
        const slot = petBeds.filter(function (lounge) {
          return lounge.userData && lounge.userData.type === 'lounger';
        }).length;
        if (slot >= 8) {
          say('На зелёном месте помещается максимум 8 лежанок');
          return;
        }
        const x = loungerCenterXv1 + ((slot % 4) - 1.5) * 2.1;
        const z = loungerCenterZv1 + (Math.floor(slot / 4) ? 1.05 : -1.05);
        petBeds.push(createLoungerV1(x, z, slot));
        inventory['Лежанка']--;
        selected = inventory['Лежанка'] > 0 ? 'Лежанка' : (Object.keys(inventory).find(function (key) { return inventory[key] > 0; }) || '');
        window.updateUI();
        say('Лежанка установлена на ферме. Возьми питомца и нажми на неё.');
      }
    };
    return currentTarget;
  }

  let nearest = null;
  let nearestDistance = 4.2;
  for (const lounge of petBeds) {
    if (!lounge.userData || lounge.userData.type !== 'lounger') continue;
    const distance = player.position.distanceTo(lounge.position);
    if (distance < nearestDistance) {
      nearest = lounge;
      nearestDistance = distance;
    }
  }
  if (!nearest) return currentTarget;

  const active = activePetForLoungerV1();
  if ((petResting || loungerFeedingV1) && pet.userData.restBed === nearest && active) {
    currentTarget = {
      o: nearest,
      hint: selected === 'Супер вкусняшка' ? 'Покормить супер-вкусняшкой' : 'Покормить питомца · 1 XP за 3 секунды',
      act: startLoungerFeedingV1
    };
  } else if (petCarried && active) {
    currentTarget = {
      o: nearest,
      hint: nearest.userData.occupiedBy && nearest.userData.occupiedBy !== active.uid ? 'Лежанка занята' : 'Положить питомца на лежанку',
      act: function () {
        if (nearest.userData.occupiedBy && nearest.userData.occupiedBy !== active.uid) {
          say('Эта лежанка занята');
          return;
        }
        petCarried = false;
        petEquipped = true;
        pet.visible = true;
        petResting = true;
        pet.userData.restBed = nearest;
        nearest.userData.occupiedBy = active.uid;
        pet.position.set(nearest.position.x, 0, nearest.position.z + 0.9);
        pet.rotation.x = -Math.PI / 2;
        pet.userData.attackTimer = 0;
        loungerFeedingV1 = null;
        say(active.name + ' отдыхает на лежанке. Выбери подходящую еду и нажми на лежанку.');
      }
    };
  } else {
    currentTarget = {
      o: nearest,
      hint: 'Лежанка · возьми питомца, чтобы уложить',
      act: function () { say('Возьми питомца в рюкзаке и нажми на лежанку.'); }
    };
  }
  return currentTarget;
};

clearInterval(window.__restTimerV14);
window.setInterval(function () {
  if (!petResting && !loungerFeedingV1) return;
  const active = activePetForLoungerV1();
  const lounge = pet.userData.restBed;
  if (!active || !lounge || lounge.userData.occupiedBy !== active.uid) {
    releaseActiveLoungerV1();
    return;
  }
  const maxHp = active.hpMax || active.hp || 14;
  if (petResting) {
    petHP = Math.min(maxHp, petHP + 0.5);
    petEnergy = Math.min(5, petEnergy + 0.25);
    active.hp = petHP;
    active.energy = petEnergy;
  }

  if (loungerFeedingV1) {
    if (loungerFeedingV1.petId !== active.uid || (inventory[loungerFeedingV1.food] || 0) < 1) {
      loungerFeedingV1 = null;
      petResting = true;
      pet.rotation.x = -Math.PI / 2;
      say('Корм закончился. Питомец продолжает отдыхать.');
    } else {
      loungerFeedingV1.seconds++;
      if (loungerFeedingV1.seconds >= 3) {
        const food = loungerFeedingV1.food;
        inventory[food]--;
        active.xp = (Number(active.xp) || 0) + 1;
        loungerFeedingV1.seconds = 0;
        if ((inventory[food] || 0) < 1) {
          loungerFeedingV1 = null;
          petResting = true;
          pet.rotation.x = -Math.PI / 2;
          say(active.name + ' получил 1 XP. Корм закончился.');
        }
        window.updateUI();
      }
    }
  }

  if (petResting && !loungerFeedingV1 && petHP >= maxHp && petEnergy >= 4.95) {
    petResting = false;
    lounge.userData.occupiedBy = null;
    pet.userData.restBed = null;
    pet.rotation.x = 0;
    say(active.name + ' полностью отдохнул!');
  }
}, 1000);

window.handlePetDefeat = function () {
  if (petFainting) return;
  const active = activePetForLoungerV1();
  if (!active) return;
  petFainting = true;
  const protectedBySnack = active.superSnackFed === true;
  const maxHp = active.hpMax || Math.max(14, Number(active.hp) || 14);
  active.superSnackFed = false;
  active.hp = 0;
  active.energy = 0;
  petHP = 0;
  petEnergy = 0;
  petCarried = false;
  releaseActiveLoungerV1();
  pet.visible = false;

  if (!protectedBySnack) {
    equippedPetIds.delete(active.uid);
    const lostIndex = petRoster.indexOf(active);
    if (lostIndex >= 0) petRoster.splice(lostIndex, 1);
    petEquipped = false;
    const next = petRoster.find(function (record) { return equippedPetIds.has(record.uid); });
    if (next) window.choosePet(petRoster.indexOf(next));
    else activePetName = '';
    secondPetModel.visible = equippedPetIds.size > 1;
    petFainting = false;
    window.updateUI();
    say(active.name + ' потерял силы и пропал. Супер-вкусняшка могла его спасти.');
    return;
  }

  active.hp = Math.max(1, Math.ceil(maxHp * 0.35));
  active.energy = 1.5;
  petHP = active.hp;
  petEnergy = active.energy;
  const freeLounger = petBeds.find(function (lounge) {
    return lounge.userData && lounge.userData.type === 'lounger' && !lounge.userData.occupiedBy;
  });
  if (freeLounger) {
    freeLounger.userData.occupiedBy = active.uid;
    pet.userData.restBed = freeLounger;
    pet.position.set(freeLounger.position.x, 0, freeLounger.position.z + 0.9);
    pet.rotation.x = -Math.PI / 2;
    pet.visible = true;
    petEquipped = true;
    petResting = true;
    say('Супер-вкусняшка спасла ' + active.name + '! Он вернулся на свободную лежанку.');
  } else {
    equippedPetIds.delete(active.uid);
    petEquipped = false;
    const next = petRoster.find(function (record) { return equippedPetIds.has(record.uid); });
    if (next) window.choosePet(petRoster.indexOf(next));
    else activePetName = '';
    say('Супер-вкусняшка спасла ' + active.name + '! Он вернулся в инвентарь питомцев.');
  }
  secondPetModel.visible = equippedPetIds.size > 1;
  petFainting = false;
  window.updateUI();
};

const updateUIBeforeLoungerV1 = window.updateUI;
window.updateUI = function () {
  updateUIBeforeLoungerV1();
  const active = activePetForLoungerV1();
  let xp = document.getElementById('petXpStatusV1');
  const hud = document.getElementById('rightHud');
  if (!xp && hud) {
    xp = document.createElement('div');
    xp.id = 'petXpStatusV1';
    xp.style.cssText = 'background:#17251ddd;border:1px solid #ffffff55;border-radius:10px;padding:7px 9px;font-size:12px;box-shadow:0 3px 10px #0004';
    hud.insertBefore(xp, hud.firstChild);
  }
  if (xp) xp.textContent = active ? '🐾 XP питомца: ' + Math.floor(Number(active.xp) || 0) + (active.superSnackFed ? ' · 🍭 защита' : '') : '🐾 Нет активного питомца';
  let feedButton = document.getElementById('feedSuperSnackButtonV1');
  if (!feedButton && hud) {
    feedButton = document.createElement('button');
    feedButton.id = 'feedSuperSnackButtonV1';
    feedButton.textContent = '🍭 Покормить супер-вкусняшкой';
    feedButton.style.cssText = 'padding:7px 10px;font-size:11px;background:#a75cc8;color:#fff;border:1px solid #ffffff55;box-shadow:0 3px 0 #67347b';
    feedButton.onclick = feedSuperSnackV1;
    hud.appendChild(feedButton);
  }
  if (feedButton) feedButton.style.display = selected === 'Супер вкусняшка' && (inventory['Супер вкусняшка'] || 0) > 0 ? '' : 'none';

  document.querySelectorAll('#hotbar button[data-item="Супер вкусняшка"]').forEach(function (button) {
    const icon = button.querySelector('span');
    if (icon) icon.textContent = '🍭';
  });
  const loungerButton = document.querySelector('#bagPanel button[data-item="Супер вкусняшка"]');
  if (loungerButton) loungerButton.textContent = '🍭 Супер вкусняшка ×' + (inventory['Супер вкусняшка'] || 0);
};

function petCapacityLoungerV1() {
  const placed = petBeds.filter(function (lounge) {
    return lounge.userData && lounge.userData.type === 'lounger';
  }).length;
  return Math.max(1, Math.min(8, placed));
}

const petFoodRarityRanksV1 = {
  Обычный: 0, Необычный: 1, Редкий: 2, Сверхредкий: 3,
  Эпический: 4, Легендарный: 5, Мифический: 6, Космический: 7, Токсический: 8
};
const petFoodByRarityV1 = {
  Обычный: ['Яблоко', 'Морковь', 'Клубника', 'Кабачок'],
  Необычный: ['Малина', 'Ананас', 'Сахарный тростник', 'Дыня', 'Абрикос'],
  Редкий: ['Черника', 'Виноград', 'Арбуз'],
  Сверхредкий: ['Кокос', 'Помело', 'Перец'],
  Эпический: ['Драгон фрукт', 'Манго', 'Тыква'],
  Легендарный: ['Конфетное дерево'],
  Мифический: ['Конфетное дерево'],
  Космический: ['Конфетное дерево'],
  Токсический: ['Конфетное дерево']
};
function isPetFoodAllowedLoungerV1(active, food) {
  const baseFood = String(food || '').split(' · ')[0];
  const petRarity = active.rarity || 'Обычный';
  const foodRarity = cropRarities[baseFood] || 'Обычный';
  const petRank = Math.min(6, petFoodRarityRanksV1[petRarity] || 0);
  const foodRank = petFoodRarityRanksV1[foodRarity] || 0;
  if (foodRank < petRank) return false;
  const speciesFood = fruitByPet[active.emoji] || [];
  const allowedSpeciesFood = speciesFood.filter(function (name) {
    const rarity = cropRarities[name] || 'Обычный';
    return (petFoodRarityRanksV1[rarity] || 0) >= petRank;
  });
  const allowed = allowedSpeciesFood.length
    ? allowedSpeciesFood
    : (petFoodByRarityV1[petRarity] || petFoodByRarityV1.Мифический);
  return allowed.includes(baseFood);
}

const plantBeforePerennialsV1 = plantOnFarm;
plantOnFarm = function (x, y) {
  const seedKey = selected && selected.endsWith(' семена') ? selected : '';
  const seedCountBefore = seedKey ? Math.max(0, Number(inventory[seedKey]) || 0) : 0;
  const previousCount = crops.length;
  const result = plantBeforePerennialsV1(x, y);
  if (crops.length > previousCount) {
    if (seedKey && seedCountBefore > 0) {
      inventory[seedKey] = seedCountBefore - 1;
      updateUI();
    }
    const crop = crops[crops.length - 1];
    const addedCropColors = {
      Томат: 0xe94c40, Кукуруза: 0xf3c942, Лимон: 0xf2dc47,
      Апельсин: 0xf28c28, Банан: 0xf4d45a, Вишня: 0xb8213b
    };
    const addedCropYields = { Томат: 5, Кукуруза: 4, Лимон: 3, Апельсин: 4, Банан: 3, Вишня: 5 };
    if (addedCropColors[crop.kind]) {
      crop.fruitMeshes.forEach(function (fruit) {
        fruit.material.color.setHex(addedCropColors[crop.kind]);
      });
      crop.fruitCount = addedCropYields[crop.kind] || crop.fruitCount;
      crop.baseFruitCount = crop.fruitCount;
    }
    crop.perennial = crop.kind !== 'Морковь';
    crop.baseGrowthSeconds = crop.growthSeconds;
    crop.speedBoosted = false;
    crop.growthSizeChanceBoost = 0;
    crop.sizeBonusRolled = false;
    crop.sizeBoosterUses = 0;
    crop.fruitTemplates = crop.fruitMeshes.map(function (fruit) {
      return {
        geometry: fruit.geometry.clone(),
        material: Array.isArray(fruit.material)
          ? fruit.material.map(function (material) { return material.clone(); })
          : fruit.material.clone(),
        position: fruit.position.clone(),
        rotation: fruit.rotation.clone(),
        scale: fruit.scale.clone()
      };
    });
    if (crop.kind === 'Клубника') {
      const leafMaterial = mat(0x4a9d49);
      for (let i = 0; i < 7; i++) {
        const angle = i * Math.PI * 2 / 7;
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 8), leafMaterial);
        leaf.position.set(Math.cos(angle) * 0.39, 0.71 + (i % 2) * 0.05, Math.sin(angle) * 0.39);
        leaf.scale.set(1.25, 0.22, 0.8);
        crop.mesh.add(leaf);
      }
      const flowerCenter = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), mat(0xffc94a));
      flowerCenter.position.set(0, 1.2, 0.02);
      crop.mesh.add(flowerCenter);
      for (let i = 0; i < 5; i++) {
        const angle = i * Math.PI * 2 / 5;
        const petal = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), mat(0xfff5e5));
        petal.position.set(Math.cos(angle) * 0.12, 1.2, Math.sin(angle) * 0.12);
        crop.mesh.add(petal);
      }
    }
  }
  return result;
};

window.__petWorldRegrowPerennialV1 = function (crop) {
  if (!crop || !crop.perennial || !crop.mesh || !crop.mesh.parent || !crop.fruitTemplates) return false;
  crop.fruitMeshes = crop.fruitTemplates.map(function (template) {
    const fruit = new THREE.Mesh(
      template.geometry.clone(),
      Array.isArray(template.material)
        ? template.material.map(function (material) { return material.clone(); })
        : template.material.clone()
    );
    fruit.position.copy(template.position);
    fruit.rotation.copy(template.rotation);
    fruit.scale.copy(template.scale);
    crop.mesh.add(fruit);
    return fruit;
  });
  crop.growthParts.fruits = crop.fruitMeshes.map(function (fruit) {
    return { mesh: fruit, base: fruit.scale.clone() };
  });
  crop.time = performance.now();
  crop.ready = false;
  crop.mesh.userData.ready = false;
  return true;
};

function harvestPerennialCropV1(crop) {
  if (!crop || !crop.ready) {
    if (crop) window.inspectCrop(crop);
    return;
  }
  applyCropSizeBonusV1(crop);
  const sizeYield = 1 + Math.log2(Math.max(1, crop.sizeMultiplier || 1)) * 0.42;
  const fruitQty = Math.max(1, Math.floor(
    (crop.fruitCount || 1) * sizeYield *
    (crop.mutation === 'Большой' ? 1.25 : 1) *
    (crop.mutation === 'Вторая голова' ? 1.35 : crop.mutation === 'Третья голова' ? 1.7 : 1)
  ));
  const mutation = fruitMutationPool.find(function (entry) {
    return Math.random() < Math.min(0.18, entry[1] + (Date.now() < activeWeatherUntil ? activeWeatherBonus.fruit || 0 : 0));
  });
  if (mutation) {
    const item = crop.kind + ' · ' + mutation[0];
    inventory[item] = (inventory[item] || 0) + fruitQty;
    say('Собраны плоды ' + crop.kind + ' ×' + fruitQty + ' · мутация: ' + mutation[0] + ' · растение останется и снова вырастет');
  } else {
    inventory[crop.kind] = (inventory[crop.kind] || 0) + fruitQty;
    say('Собраны плоды ' + crop.kind + ' ×' + fruitQty + ' · растение останется и снова вырастет');
  }
  crop.time = performance.now();
  crop.ready = false;
  crop.growthSeconds = crop.baseGrowthSeconds || crop.growthSeconds;
  crop.speedBoosted = false;
  crop.sizeBonusRolled = false;
  crop.growthSizeChanceBoost = 0;
  crop.sizeBoosterUses = 0;
  crop.mesh.userData.ready = false;
  if (typeof window.__petQuestHarvestV32 === 'function') window.__petQuestHarvestV32(1);
  window.updateUI();
}

function applyCropSizeBonusV1(crop) {
  if (!crop || crop.sizeBonusRolled || !(crop.growthSizeChanceBoost > 0) || !crop.ready) return;
  const chance = Math.min(0.9, crop.growthSizeChanceBoost);
  crop.sizeBonusRolled = true;
  crop.growthSizeChanceBoost = 0;
  if (Math.random() >= chance) return;
  crop.sizeMultiplier = Math.min(8, (Number(crop.sizeMultiplier) || 1) * 1.35);
  crop.fruitCount = Math.max(1, Math.ceil((Number(crop.fruitCount) || 1) * 1.25));
  crop.mass = crop.sizeMultiplier * (crop.mutationScale || 1);
  say(crop.kind + ' вырос крупнее благодаря стимулятору!');
}

function applyCropBoosterV1(crop, item) {
  if (!crop || !crop.perennial || !crop.mesh || !crop.mesh.parent) return;
  if (crop.ready) {
    say('Стимуляторы можно применять только пока растение растёт.');
    return;
  }
  if ((inventory[item] || 0) < 1) {
    say('В рюкзаке нет этого стимулятора.');
    return;
  }
  if (item === 'Ускоритель роста') {
    if (crop.speedBoosted) {
      say('На этом растении уже действует ускоритель роста.');
      return;
    }
    crop.speedBoosted = true;
    crop.growthSeconds = Math.max(8, (crop.baseGrowthSeconds || crop.growthSeconds) * 0.55);
    inventory[item]--;
    say('Рост ускорен на 45%.');
  } else {
    const uses = Number(crop.sizeBoosterUses) || 0;
    if (uses >= 2 || crop.sizeBonusRolled) {
      say('Стимулятор размера можно применить к растению только 2 раза за цикл.');
      return;
    }
    crop.sizeBoosterUses = uses + 1;
    crop.growthSizeChanceBoost = Math.min(0.8, (crop.growthSizeChanceBoost || 0) + 0.4);
    inventory[item]--;
    say('Стимулятор размера ' + crop.sizeBoosterUses + '/2. Шанс крупного урожая: ' + Math.round(crop.growthSizeChanceBoost * 100) + '%.');
  }
  window.updateUI();
}

window.setInterval(function () {
  for (const crop of crops) applyCropSizeBonusV1(crop);
}, 400);

const findTargetBeforePerennialsV1 = window.findTarget;
window.findTarget = function () {
  findTargetBeforePerennialsV1();
  if (currentTarget && currentTarget.crop && currentTarget.crop.perennial) {
    const crop = currentTarget.crop;
    if (selected === 'Ускоритель роста' || selected === 'Стимулятор размера') {
      currentTarget.hint = selected + ' · применить к растению';
      currentTarget.act = function () { applyCropBoosterV1(crop, selected); };
    } else {
      currentTarget.act = function () { harvestPerennialCropV1(crop); };
    }
  }
  return currentTarget;
};

const selectItemBeforePetCapacityV1 = window.selectItem;
window.selectItem = function (item) {
  if (item === 'Яйцо' && petRoster.length >= petCapacityLoungerV1()) {
    say('Все места для питомцев заняты. Поставь ещё одну лежанку.');
    return;
  }
  const result = selectItemBeforePetCapacityV1(item);
  window.updateUI();
  return result;
};

const updateUIBeforeKitchenV1 = window.updateUI;
window.updateUI = function () {
  updateUIBeforeKitchenV1();
  const hud = document.getElementById('rightHud');
  if (!hud) return;
  const kitchenButton = document.getElementById('openKitchenButtonV1');
  if (kitchenButton) kitchenButton.remove();
  const active = activePetForLoungerV1();
  const xp = document.getElementById('petXpStatusV1');
  if (xp) xp.textContent = '🐾 Питомцы: ' + petRoster.length + '/' + petCapacityLoungerV1() +
    (active ? ' · XP: ' + Math.floor(Number(active.xp) || 0) + (active.superSnackFed ? ' · 🍭 защита' : '') : '');
  let mealButton = document.getElementById('useMealButtonV1');
  if (!mealButton) {
    mealButton = document.createElement('button');
    mealButton.id = 'useMealButtonV1';
    mealButton.textContent = '🍽️ Съесть блюдо';
    mealButton.style.cssText = 'padding:7px 10px;font-size:11px;background:#a65d37;color:#fff;border:1px solid #ffffff55;box-shadow:0 3px 0 #67351f';
    mealButton.onclick = function () { window.eatDish(selected); };
    hud.appendChild(mealButton);
  }
  const meals = ['Фруктовый салат', 'Тропический смузи', 'Арбузная тарелка', 'Сладкий пирог', 'Овощной суп', 'Ягодный пирог', 'Цитрусовый сок', 'Тыквенный пирог', 'Острое рагу'];
  mealButton.style.display = meals.includes(selected) && (inventory[selected] || 0) > 0 ? '' : 'none';
};

window.feedPet = function () {
  const active = activePetForLoungerV1();
  if (!active) {
    say('Сначала экипируй питомца');
    return;
  }
  if (selected === 'Супер вкусняшка') {
    feedSuperSnackV1();
    return;
  }
  if (!isPetFoodAllowedLoungerV1(active, selected)) {
    say(active.rarity === 'Обычный'
      ? 'Этот питомец не любит такую еду. Выбери подходящий фрукт.'
      : 'Обычные фрукты подходят только обычным питомцам; выбери фрукт нужной редкости.');
    return;
  }
  if ((inventory[selected] || 0) < 1) {
    say('Этой еды нет в рюкзаке');
    return;
  }
  inventory[selected]--;
  const maxHp = active.hpMax || active.maxHp || Math.max(14, Number(active.hp) || 14);
  active.hp = Math.min(maxHp, (Number(active.hp) || maxHp) + 2);
  active.energy = Math.min(5, (Number(active.energy) || 0) + 1.5);
  petHP = active.hp;
  petEnergy = active.energy;
  window.updateUI();
  say(active.name + ' съел ' + selected + ' и восстановил здоровье.');
};

const mealHealingV1 = {
  'Фруктовый салат': 25,
  'Тропический смузи': 35,
  'Арбузная тарелка': 20,
  'Сладкий пирог': 50,
  'Овощной суп': 30,
  'Ягодный пирог': 40,
  'Цитрусовый сок': 35,
  'Тыквенный пирог': 45,
  'Острое рагу': 50
};
let nextMealUseV1 = 0;
window.eatDish = function (name) {
  const heal = mealHealingV1[name];
  if (!heal) {
    say('Неизвестное блюдо');
    return;
  }
  if (!window.isKitchenRecipeUnlockedV1 || !window.isKitchenRecipeUnlockedV1(name)) {
    say('Этот рецепт закрыт. Открой его в заданиях.');
    return;
  }
  if ((inventory[name] || 0) < 1) {
    say('Этого блюда нет в рюкзаке');
    return;
  }
  if (playerHP >= 100) {
    say('Здоровье уже полное — сохрани блюдо на бой.');
    return;
  }
  if (Date.now() < nextMealUseV1) {
    say('Подожди ' + Math.ceil((nextMealUseV1 - Date.now()) / 1000) + ' сек. перед следующим блюдом.');
    return;
  }
  inventory[name]--;
  playerHP = Math.min(100, playerHP + heal);
  nextMealUseV1 = Date.now() + 2500;
  window.updateUI();
  say(name + ': +' + heal + ' HP игроку.');
};

const openKitchenForPlayerV1 = window.openService;
window.openService = function (type) {
  const result = openKitchenForPlayerV1(type);
  if (type === 'kitchen') {
    const effects = {
      'Фруктовый салат': '+25 HP игроку во время боя',
      'Тропический смузи': '+35 HP игроку во время боя',
      'Арбузная тарелка': '+20 HP игроку во время боя',
      'Сладкий пирог': '+50 HP игроку во время боя',
      'Овощной суп': '+30 HP игроку во время боя',
      'Ягодный пирог': '+40 HP игроку во время боя',
      'Цитрусовый сок': '+35 HP игроку во время боя',
      'Тыквенный пирог': '+45 HP игроку во время боя',
      'Острое рагу': '+50 HP игроку во время боя'
    };
    document.querySelectorAll('#mb .shop-item').forEach(function (card) {
      const title = card.querySelector('b');
      const description = card.querySelector('.small');
      if (title && description && effects[title.textContent]) description.textContent = effects[title.textContent];
    });
  }
  return result;
};

const selectItemBeforeKitchenV1 = window.selectItem;
window.selectItem = function (item) {
  const result = selectItemBeforeKitchenV1(item);
  window.updateUI();
  return result;
};

function harvestCarrotCropV1(crop) {
  if (!crop || !crop.ready) {
    if (crop) window.inspectCrop(crop);
    return;
  }
  applyCropSizeBonusV1(crop);
  const sizeYield = 1 + Math.log2(Math.max(1, crop.sizeMultiplier || 1)) * 0.42;
  const quantity = Math.max(1, Math.floor(
    (crop.fruitCount || 1) * sizeYield *
    (crop.mutation === 'Большой' ? 1.25 : 1) *
    (crop.mutation === 'Вторая голова' ? 1.35 : crop.mutation === 'Третья голова' ? 1.7 : 1)
  ));
  inventory['Морковь'] = (Number(inventory['Морковь']) || 0) + quantity;
  if (crop.mesh) {
    crop.mesh.userData.type = '';
    scene.remove(crop.mesh);
  }
  if (crop.tag) scene.remove(crop.tag);
  const index = crops.indexOf(crop);
  if (index >= 0) crops.splice(index, 1);
  if (typeof window.__petQuestHarvestV32 === 'function') window.__petQuestHarvestV32(1);
  window.updateUI();
  say('Морковь добавлена в инвентарь ×' + quantity);
}
window.removeFarmPlantV1 = function (crop) {
  if ((inventory['Лопата'] || 0) < 1) {
    say('Сначала купи лопату в магазине.');
    return;
  }
  const index = crops.indexOf(crop);
  if (index < 0) return;
  if (crop.mesh) {
    crop.mesh.userData.type = '';
    scene.remove(crop.mesh);
  }
  if (crop.tag) scene.remove(crop.tag);
  crops.splice(index, 1);
  currentTarget = null;
  window.updateUI();
  say('Растение ' + crop.kind + ' убрано с фермы.');
};
const currentTargetBeforePerennialHarvestV1 = window.findTarget;
window.findTarget = function () {
  currentTargetBeforePerennialHarvestV1();
  if (currentTarget && currentTarget.crop && selected === 'Лопата') {
    const crop = currentTarget.crop;
    currentTarget.hint = 'Убрать растение лопатой';
    currentTarget.act = function () { window.removeFarmPlantV1(crop); };
  } else if (currentTarget && currentTarget.crop && currentTarget.crop.kind === 'Морковь') {
    const crop = currentTarget.crop;
    currentTarget.act = function () { harvestCarrotCropV1(crop); };
  } else if (currentTarget && currentTarget.crop && currentTarget.crop.perennial) {
    const crop = currentTarget.crop;
    if (selected === 'Ускоритель роста' || selected === 'Стимулятор размера') {
      currentTarget.hint = selected + ' · применить к растению';
      currentTarget.act = function () { applyCropBoosterV1(crop, selected); };
    } else {
      currentTarget.act = function () { harvestPerennialCropV1(crop); };
    }
  }
  return currentTarget;
};

window.usePetBandageV1 = function () {
  const active = activePetForLoungerV1();
  if (!active) {
    say('Сначала экипируй питомца');
    return;
  }
  if (selected !== 'Бинты для питомца' || (inventory[selected] || 0) < 1) {
    say('Сначала выбери бинты для питомца');
    return;
  }
  if (!bosses.some(function (boss) {
    return boss.parent && bossWorldMatches(boss) && player.position.distanceTo(boss.position) < 24;
  })) {
    say('Бинты можно использовать только во время боя с боссом.');
    return;
  }
  if (active.bandageUsedV1) {
    say('Бинты уже применялись на этом питомце.');
    return;
  }
  const maxHp = active.hpMax || active.maxHp || Math.max(14, Number(active.hp) || 14);
  if ((Number(active.hp) || 0) >= maxHp) {
    say('У питомца уже полное здоровье');
    return;
  }
  inventory[selected]--;
  active.hpMax = maxHp;
  active.bandageUsedV1 = true;
  active.hp = Math.min(maxHp, (Number(active.hp) || 0) + Math.max(1, Math.ceil(maxHp * 0.1)));
  petHP = active.hp;
  window.updateUI();
  say('🩹 Бинты восстановили ' + active.name + ' 10% здоровья. Повторно на этом питомце применять нельзя.');
};

const updateUIBeforePetBandagesV1 = window.updateUI;
window.updateUI = function () {
  updateUIBeforePetBandagesV1();
  const hud = document.getElementById('rightHud');
  if (!hud) return;
  let bandageButton = document.getElementById('usePetBandageButtonV1');
  if (!bandageButton) {
    bandageButton = document.createElement('button');
    bandageButton.id = 'usePetBandageButtonV1';
    bandageButton.textContent = '🩹 Полечить питомца';
    bandageButton.style.cssText = 'padding:7px 10px;font-size:11px;background:#d56d76;color:#fff;border:1px solid #ffffff55;box-shadow:0 3px 0 #873c46';
    bandageButton.onclick = window.usePetBandageV1;
    hud.appendChild(bandageButton);
  }
  bandageButton.style.display = selected === 'Бинты для питомца' && (inventory[selected] || 0) > 0 ? '' : 'none';
  const icons = {
    'Ускоритель роста': '🌱',
    'Стимулятор размера': '✨',
    'Бинты для питомца': '🩹'
  };
  Object.keys(icons).forEach(function (item) {
    document.querySelectorAll('#hotbar button[data-item="' + item + '"]').forEach(function (button) {
      const icon = button.querySelector('span');
      if (icon) icon.textContent = icons[item];
    });
    document.querySelectorAll('#bagPanel button[data-item="' + item + '"]').forEach(function (button) {
      button.textContent = icons[item] + ' ' + item + ' ×' + (inventory[item] || 0);
    });
  });
};

const kitchenRecipeQuestsV1 = [
  { name: 'Фруктовый салат', harvest: 3, emoji: '🥗' },
  { name: 'Тропический смузи', harvest: 8, emoji: '🥤' },
  { name: 'Арбузная тарелка', harvest: 15, emoji: '🍉' },
  { name: 'Сладкий пирог', harvest: 25, emoji: '🥧' },
  { name: 'Овощной суп', harvest: 35, emoji: '🍲' },
  { name: 'Ягодный пирог', harvest: 50, emoji: '🥧' },
  { name: 'Цитрусовый сок', harvest: 65, emoji: '🍹' },
  { name: 'Тыквенный пирог', harvest: 80, emoji: '🎃' },
  { name: 'Острое рагу', harvest: 100, emoji: '🍛' }
];
const kitchenRecipeUnlockKeyV1 = 'petWorldKitchenRecipeUnlocksV1';
let unlockedKitchenRecipesV1 = [];
try {
  const savedRecipes = JSON.parse(localStorage.getItem(kitchenRecipeUnlockKeyV1) || '[]');
  if (Array.isArray(savedRecipes)) {
    unlockedKitchenRecipesV1 = savedRecipes.filter(function (name) {
      return kitchenRecipeQuestsV1.some(function (quest) { return quest.name === name; });
    });
  }
} catch (error) {
  console.warn('Kitchen recipe unlocks could not be loaded.', error);
}
window.isKitchenRecipeUnlockedV1 = function (name) {
  return unlockedKitchenRecipesV1.includes(name);
};
window.claimKitchenRecipeQuestV1 = function (name) {
  const quest = kitchenRecipeQuestsV1.find(function (entry) { return entry.name === name; });
  if (!quest) return;
  if (window.isKitchenRecipeUnlockedV1(name)) {
    say('Рецепт уже открыт: ' + name);
    return;
  }
  const harvested = Math.max(0, Number(v30q.lifetime.harvest) || 0);
  if (harvested < quest.harvest) {
    say('Для задания нужно собрать ещё ' + (quest.harvest - harvested) + ' растений.');
    return;
  }
  unlockedKitchenRecipesV1.push(name);
  try {
    localStorage.setItem(kitchenRecipeUnlockKeyV1, JSON.stringify(unlockedKitchenRecipesV1));
  } catch (error) {
    console.warn('Kitchen recipe unlock could not be saved.', error);
  }
  window.updateUI();
  say('Открыт новый рецепт: ' + name + '!');
  window.openPetQuestsV30();
};
const openPetQuestsBeforeKitchenRecipesV1 = window.openPetQuestsV30;
window.openPetQuestsV30 = function () {
  openPetQuestsBeforeKitchenRecipesV1();
  const menu = document.getElementById('mb');
  if (!menu) return;
  const harvested = Math.max(0, Number(v30q.lifetime.harvest) || 0);
  const cards = kitchenRecipeQuestsV1.map(function (quest) {
    const unlocked = window.isKitchenRecipeUnlockedV1(quest.name);
    const ready = harvested >= quest.harvest;
    return '<div class="shop-item" style="text-align:left"><b>' + quest.emoji + ' Рецепт: ' + quest.name + '</b><p>' +
      (unlocked ? 'Рецепт уже открыт.' : 'Собери урожай, чтобы изучить рецепт.') + '</p><p>Урожай: ' +
      Math.min(harvested, quest.harvest) + '/' + quest.harvest + '</p><button style="width:100%" ' +
      (!ready || unlocked ? 'disabled' : '') + ' onclick="claimKitchenRecipeQuestV1(\'' + quest.name + '\')">' +
      (unlocked ? 'Открыт' : ready ? 'Получить рецепт' : 'Продолжай собирать') + '</button></div>';
  }).join('');
  menu.insertAdjacentHTML('beforeend', '<hr><p><b>📚 Кулинарные задания · рецепты открываются за урожай</b></p><div class="shop-grid">' + cards + '</div>');
};
const cropItemEmojisV1 = {};
cropCatalog.forEach(function (entry) {
  cropItemEmojisV1[entry[0]] = entry[1];
  cropItemEmojisV1[entry[0] + ' семена'] = entry[1];
});
const updateUIBeforeCropItemEmojisV1 = window.updateUI;
window.updateUI = function () {
  updateUIBeforeCropItemEmojisV1();
  document.querySelectorAll('#hotbar button[data-item]').forEach(function (button) {
    const emoji = cropItemEmojisV1[button.dataset.item];
    const icon = button.querySelector('span');
    if (emoji && icon) icon.textContent = emoji;
  });
  document.querySelectorAll('#bagPanel button[onclick^="selectItem"]').forEach(function (button) {
    const match = (button.getAttribute('onclick') || '').match(/^selectItem\('(.+)'\)$/);
    if (match && cropItemEmojisV1[match[1]]) {
      button.textContent = cropItemEmojisV1[match[1]] + ' ' + match[1] + ' ×' + (inventory[match[1]] || 0);
    }
  });
};
const forgeGearRecipesV1=[
 {metal:'Медный',ingot:'Медный слиток',pickaxe:'Медная кирка',sword:'Медный меч',armor:'Медная броня',level:3,pickQty:3,swordQty:2,armorQty:4,boss:'',color:0xb96c45,swordBonus:2,armorReduction:.06},
 {metal:'Бронзовый',ingot:'Бронзовый слиток',pickaxe:'Бронзовая кирка',sword:'Бронзовый меч',armor:'Бронзовая броня',level:5,pickQty:4,swordQty:3,armorQty:4,boss:'Кислотный босс',color:0xc78748,swordBonus:4,armorReduction:.10},
 {metal:'Железный',ingot:'Железный слиток',pickaxe:'Железная кирка',sword:'Железный меч',armor:'Железная броня',level:10,pickQty:5,swordQty:4,armorQty:5,boss:'Кристальный дракон',color:0xb6c1ca,swordBonus:7,armorReduction:.15},
 {metal:'Золотой',ingot:'Золотой слиток',pickaxe:'Золотая кирка',sword:'Золотой меч',armor:'Золотая броня',level:15,pickQty:6,swordQty:4,armorQty:6,boss:'Лавовый титан',color:0xf3cb55,swordBonus:10,armorReduction:.20},
 {metal:'Стальной',ingot:'Стальной слиток',pickaxe:'Стальная кирка',sword:'Стальной меч',armor:'Стальная броня',level:20,pickQty:8,swordQty:5,armorQty:8,boss:'Подземный колосс',color:0x829eaa,swordBonus:14,armorReduction:.26},
 {metal:'Дамасский',ingot:'Дамасский слиток',pickaxe:'Дамасская кирка',sword:'Дамасский меч',armor:'Дамасская броня',level:30,pickQty:3,swordQty:3,armorQty:5,boss:'Теневой страж',color:0x7774a8,swordBonus:20,armorReduction:.33},
 {metal:'Алмазный',ingot:'Алмазный слиток',pickaxe:'Алмазная кирка',sword:'Алмазный меч',armor:'Алмазная броня',level:35,pickQty:3,swordQty:3,armorQty:4,boss:'ЗВЁЗДНЫЙ ХРАНИТЕЛЬ',color:0x58d9ed,swordBonus:28,armorReduction:.42}
];
const forgePickaxeOrderV1=['Каменная кирка'].concat(forgeGearRecipesV1.map(function (recipe) { return recipe.pickaxe; }));
let playerArmorGroupV1=null;
function applyPlayerArmorV1(recipe){
 if(playerArmorGroupV1){
  player.remove(playerArmorGroupV1);
  playerArmorGroupV1.traverse(function (part) {
   if(part.isMesh){part.geometry.dispose();part.material.dispose();}
  });
  playerArmorGroupV1=null;
 }
 if(!recipe){window.playerArmorReductionV1=0;return;}
 const armor=new THREE.Group(),material=new THREE.MeshStandardMaterial({color:recipe.color,metalness:.62,roughness:.32});
 const chest=new THREE.Mesh(new THREE.BoxGeometry(.62,.72,.12),material);
 chest.position.set(0,1.39,.38);chest.castShadow=true;armor.add(chest);
 const collar=new THREE.Mesh(new THREE.TorusGeometry(.24,.065,8,18),material);
 collar.position.set(0,1.82,.05);collar.rotation.x=Math.PI/2;armor.add(collar);
 for(const side of [-1,1]){
  const shoulder=new THREE.Mesh(new THREE.SphereGeometry(.22,12,10),material);
  shoulder.position.set(side*.55,1.63,.02);shoulder.scale.set(1,.75,1.15);shoulder.castShadow=true;armor.add(shoulder);
  const bracer=new THREE.Mesh(new THREE.CylinderGeometry(.16,.18,.38,10),material);
  bracer.position.set(side*.59,1.28,.02);bracer.rotation.z=side*-.12;armor.add(bracer);
 }
 player.add(armor);playerArmorGroupV1=armor;window.playerArmorReductionV1=recipe.armorReduction;
}
window.smeltDiamondIngotV1=function(){
 if((inventory['Алмаз']||0)<5||(inventory['Кристалл']||0)<1){say('Нужно 5 алмазов и 1 кристалл.');return;}
 inventory['Алмаз']-=5;inventory['Кристалл']--;inventory['Алмазный слиток']=(inventory['Алмазный слиток']||0)+1;
 window.updateUI();say('Получен алмазный слиток.');window.openService('forge');
};
window.craftForgeGearV1=function(category,itemName){
 const recipe=forgeGearRecipesV1.find(function (entry) { return entry[category]===itemName; });
 if(!recipe){say('Не удалось найти рецепт.');return;}
 if(playerLevel<recipe.level){say(itemName+' откроется на уровне '+recipe.level+'.');return;}
 const quantity=category==='pickaxe'?recipe.pickQty:category==='sword'?recipe.swordQty:recipe.armorQty;
 if((inventory[recipe.ingot]||0)<quantity){say('Нужно '+quantity+' × '+recipe.ingot+'.');return;}
 if(category==='pickaxe'){
  if(recipe.boss&&!window.defeatedBosses.has(recipe.boss.toLowerCase())){say('Сначала победи босса: '+recipe.boss+'.');return;}
  const index=forgePickaxeOrderV1.indexOf(itemName),previous=forgePickaxeOrderV1[index-1];
  const legacyBronzePath=itemName==='Бронзовая кирка'&&(inventory['Каменная кирка']||0)>0;
  if(!previous||((inventory[previous]||0)<1&&!legacyBronzePath)){say('Для крафта нужна '+previous+'.');return;}
 }
 inventory[recipe.ingot]-=quantity;
 if(category==='pickaxe'){
  const index=forgePickaxeOrderV1.indexOf(itemName),previous=forgePickaxeOrderV1[index-1];
  if((inventory[previous]||0)>0)inventory[previous]--;
  forgePickaxeOrderV1.forEach(function (name) { inventory[name]=0; });
  inventory[itemName]=1;
  const legacyName=itemName==='Медная кирка'?'Каменная кирка':itemName==='Алмазная кирка'?'Дамасская кирка':itemName;
  inventory[legacyName]=1;selected=legacyName;
 }else if(category==='sword'){
  forgeGearRecipesV1.forEach(function (entry) { inventory[entry.sword]=0; });
  inventory['Меч']=0;inventory[itemName]=1;
  swordOwnedV1=true;swordRootV1.visible=true;
  swordBladeV1.material.color.setHex(recipe.color);
  swordGuardV1.material.color.setHex(recipe.color);
  window.swordDamageBonusV1=recipe.swordBonus;
 }else{
  forgeGearRecipesV1.forEach(function (entry) { inventory[entry.armor]=0; });
  inventory[itemName]=1;applyPlayerArmorV1(recipe);
 }
 window.updateUI();say('Скрафчено: '+itemName+'.');window.openService('forge');
};
window.buyShovelV1=function(){
 if((inventory['Лопата']||0)>0){say('Лопата уже есть в инвентаре.');return;}
 const price=1500;
 if(coins<price){say('Для лопаты нужно '+price+' монет.');return;}
 coins-=price;inventory['Лопата']=1;window.updateUI();say('Лопата куплена. Выбери её и нажми на растение, чтобы убрать его.');
 window.openService('items');
};
const openForgeBeforeMetalGearV1=window.openService;
window.openService=function(type){
 const result=openForgeBeforeMetalGearV1(type);
 if(type==='items'){
  const menu=document.getElementById('mb');
  if(menu){const owned=(inventory['Лопата']||0)>0;menu.insertAdjacentHTML('beforeend','<hr><section class="shop-item"><span class="pic">🪏</span><b>Лопата</b><p>Убери выбранное растение с фермы. Цена: 1 500 монет.</p><button '+(owned?'disabled':'')+' onclick="buyShovelV1()">'+(owned?'Уже куплена':'Купить лопату · 1 500')+'</button></section>');}
  return result;
 }
 if(type!=='forge')return result;
 const menu=document.getElementById('mb');
 if(!menu)return result;
 const categories=[
  {key:'pickaxe',title:'⛏️ Кирки'},
  {key:'sword',title:'🗡️ Мечи'},
  {key:'armor',title:'🛡️ Броня игрока'}
 ];
 const content=categories.map(function (category) {
  const rows=forgeGearRecipesV1.map(function (recipe) {
   const item=recipe[category.key],quantity=recipe[category.key==='pickaxe'?'pickQty':category.key==='sword'?'swordQty':'armorQty'];
   const bossNote=category.key==='pickaxe'&&recipe.boss?' · победа над '+recipe.boss:'';
   const locked=playerLevel<recipe.level;
   return '<div class="shop-item"><b>'+recipe.metal+' · '+item+'</b><p>'+quantity+' × '+recipe.ingot+' · уровень '+recipe.level+bossNote+'</p><button '+(locked?'disabled':'')+' onclick="craftForgeGearV1(\''+category.key+'\',\''+item+'\')">'+(locked?'🔒 Нужен уровень '+recipe.level:'Скрафтить')+'</button></div>';
  }).join('');
  return '<hr><b>'+category.title+'</b><div class="shop-grid">'+rows+'</div>';
 }).join('');
 menu.insertAdjacentHTML('beforeend','<hr><section class="shop-item"><b>💠 Алмазный слиток</b><p>5 алмазов + 1 кристалл · переплавка</p><button onclick="smeltDiamondIngotV1()">Переплавить</button></section>'+content);
 return result;
};
const bossUpdateBeforePlayerArmorV1=bossUpdate;
bossUpdate=function(dt,now){
 const petReduction=activePetAbility.includes('Крепкая шкура')?.15:0;
 const armorReduction=Number(window.playerArmorReductionV1)||0;
 window.petBossDamageReduction=1-(1-petReduction)*(1-armorReduction);
 return bossUpdateBeforePlayerArmorV1(dt,now);
};
const pickaxeItemEmojisV1 = {
  'Каменная кирка': '⛏️',
  'Медная кирка': '⛏️',
  'Бронзовая кирка': '⛏️',
  'Железная кирка': '⛏️',
  'Золотая кирка': '⛏️',
  'Стальная кирка': '⛏️',
  'Дамасская кирка': '⛏️',
  'Алмазная кирка': '⛏️'
};
const updateUIBeforePickaxeEmojisV1 = window.updateUI;
window.updateUI = function () {
  updateUIBeforePickaxeEmojisV1();
  document.querySelectorAll('#hotbar button[data-item]').forEach(function (button) {
    const emoji = pickaxeItemEmojisV1[button.dataset.item];
    const icon = button.querySelector('span');
    if (emoji && icon) icon.textContent = emoji;
  });
  document.querySelectorAll('#bagPanel button[onclick^="selectItem"]').forEach(function (button) {
    const match = (button.getAttribute('onclick') || '').match(/^selectItem\('(.+)'\)$/);
    if (match && pickaxeItemEmojisV1[match[1]]) {
      button.textContent = pickaxeItemEmojisV1[match[1]] + ' ' + match[1] + ' ×' + (inventory[match[1]] || 0);
    }
  });
};
const gearItemEmojisV1={
 'Медный меч':'🗡️','Бронзовый меч':'🗡️','Железный меч':'🗡️','Золотой меч':'🗡️','Стальной меч':'🗡️','Дамасский меч':'🗡️','Алмазный меч':'🗡️',
 'Медная броня':'🛡️','Бронзовая броня':'🛡️','Железная броня':'🛡️','Золотая броня':'🛡️','Стальная броня':'🛡️','Дамасская броня':'🛡️','Алмазная броня':'🛡️',
 'Алмазный слиток':'💠','Лопата':'🪏'
};
const updateUIBeforeForgeGearIconsV1=window.updateUI;
window.updateUI=function(){
 updateUIBeforeForgeGearIconsV1();
 document.querySelectorAll('#hotbar button[data-item]').forEach(function(button){
  const icon=button.querySelector('span'),emoji=gearItemEmojisV1[button.dataset.item];
  if(icon&&emoji)icon.textContent=emoji;
 });
 document.querySelectorAll('#bagPanel button[onclick^="selectItem"]').forEach(function(button){
  const match=(button.getAttribute('onclick')||'').match(/^selectItem\('(.+)'\)$/);
  if(match&&gearItemEmojisV1[match[1]])button.textContent=gearItemEmojisV1[match[1]]+' '+match[1]+' ×'+(inventory[match[1]]||0);
 });
};
updateUI = window.updateUI;

const bossUpdateBeforeOnlineSharedV1=bossUpdate;
bossUpdate=function(dt,now){
 for(const boss of bosses)if(boss.parent&&bossWorldMatches(boss)&&player.position.distanceTo(boss.position)<22)window.lastBossContactAtV1=Date.now();
 if(!window.__petWorldNetApi||!window.__petWorldNetApi.online)return bossUpdateBeforeOnlineSharedV1(dt,now);
 const staged=[];
 for(const boss of bosses){
  if(!boss.parent)continue;
  const hp=Math.max(0,Number(boss.userData.hp)||0),temporaryHp=Math.max(1000000000,hp+1000000);
  staged.push({boss:boss,hp:hp,temporaryHp:temporaryHp});
  boss.userData.hp=temporaryHp;
 }
 const result=bossUpdateBeforeOnlineSharedV1(dt,now);
 for(const entry of staged){
  const dealt=Math.max(0,entry.temporaryHp-(Number(entry.boss.userData.hp)||0));
  entry.boss.userData.hp=entry.hp;
  if(entry.boss.userData.hpBar&&entry.boss.userData.hpBar.userData.fill){
   const ratio=Math.max(0,Math.min(1,entry.hp/Math.max(1,entry.boss.userData.maxHp)));
   entry.boss.userData.hpBar.userData.fill.scale.x=ratio;
   entry.boss.userData.hpBar.userData.fill.position.x=-(1-ratio)*entry.boss.userData.hpBar.userData.full/2;
  }
  if(dealt>0)window.sendMultiplayerAction('boss-hit',{bossId:bosses.indexOf(entry.boss),damage:dealt});
 }
 return result;
};
for(const boss of bosses)refreshBossLabelV1(boss);
const findTargetBeforeBossActionFilterV1=window.findTarget;
window.findTarget=function(){
 const result=findTargetBeforeBossActionFilterV1();
 if(currentTarget&&currentTarget.o&&currentTarget.o.userData.type==='boss'){currentTarget=null;return null;}
 if(result&&result.o&&result.o.userData.type==='boss')return null;
 return currentTarget||result;
};
const plantBeforeSeedCountGuardV1=plantOnFarm;
plantOnFarm=function(x,y){
 const seedKey=selected&&selected.endsWith(' семена')?selected:'';
 const beforeCount=seedKey?Math.max(0,Number(inventory[seedKey])||0):0;
 const cropCount=crops.length,result=plantBeforeSeedCountGuardV1(x,y);
 if(seedKey&&crops.length>cropCount&&Math.max(0,Number(inventory[seedKey])||0)>=beforeCount){
  inventory[seedKey]=Math.max(0,beforeCount-1);
  updateUI();
 }
 return result;
};
window.updateUI();
})();
