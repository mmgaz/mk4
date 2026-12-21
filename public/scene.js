import * as T from '/three.js';
import {solids} from './simulation.js';
const box=new T.BoxGeometry(), cyl=new T.CylinderGeometry(.5,.5,1,16), sphere=new T.SphereGeometry(.5,12,8), blade=new T.ConeGeometry(.52,1,5);
const material=(color,metalness=0,roughness=.83)=>new T.MeshStandardMaterial({color,metalness,roughness});
const sand=material(0xd4b38c), limestone=material(0xf1d6ae), shade=material(0xa9886b), trim=material(0x78645b), bronze=material(0x967451,.32), charcoal=material(0x293a40,.32), glass=material(0x3c777c,.47,.35), mint=material(0x88bcaf), clay=material(0xad735c), leaves=material(0x586959), leafLight=material(0x74816a);
const lamp=new T.MeshBasicMaterial({color:0xffdf9b}), white=new T.MeshBasicMaterial({color:0xc4eee3});
const mesh=(g,m,parent,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(rx,ry,rz);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o};
function slab(p,m,x,y,z,w,h,d,ry=0){return mesh(box,m,p,x,y,z,w,h,d,0,ry)}
let seed=70301;function rand(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
function pavement(){
 const c=document.createElement('canvas');c.width=c.height=256;const a=c.getContext('2d');a.fillStyle='#c4b29a';a.fillRect(0,0,256,256);
 for(let i=0;i<9000;i++){a.fillStyle=rand()>.5?'rgba(55,49,45,.095)':'rgba(255,255,240,.18)';a.fillRect(rand()*256,rand()*256,rand()*3+1,rand()*2+1)}
 a.strokeStyle='#a39886';a.lineWidth=2;for(let y=0;y<256;y+=64){a.beginPath();a.moveTo(0,y);a.lineTo(256,y);a.moveTo(y%128?64:128,y);a.lineTo(y%128?64:128,y+64);a.stroke()}
 const map=new T.CanvasTexture(c);map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(19,28);map.colorSpace=T.SRGBColorSpace;return new T.MeshStandardMaterial({map,roughness:.94});
}
function tower(p,x,z,h,scale=1){
 slab(p,sand,x,h*.40,z,4.3*scale,h*.80,4.3*scale);
 slab(p,limestone,x,h*.73,z,4.75*scale,.24,4.75*scale);
 slab(p,charcoal,x,h*.86,z,3.96*scale,h*.24,3.96*scale);
 for(const i of [-1,1])for(const j of [-1,1])slab(p,limestone,x+i*1.98*scale,h*.86,z+j*1.98*scale,.43*scale,h*.30,.43*scale);
 for(const i of [-1,1]){for(let k=0;k<5;k++){slab(p,bronze,x,h*(.77+k*.037),z+i*2.04*scale,3.65*scale,.10,.16);slab(p,bronze,x+i*2.04*scale,h*(.77+k*.037),z,.16,.10,3.65*scale)}}
 slab(p,limestone,x,h*1.01,z,4.8*scale,.3,4.8*scale);
 for(let i=0;i<5;i++)slab(p,bronze,x-1.7*scale+i*.78*scale,h*1.045,z,.14,.19,5.35*scale);
}
function facade(p,x,z,w,h,d,m){
 slab(p,m,x,h/2,z,w,h,d);slab(p,limestone,x,h,z,w+.4,.24,d+.4);
 slab(p,shade,x,h-.38,z,w+.16,.14,d+.16);
 for(const side of [-1,1]){
  const f=z+side*(d/2+.035);
  for(let i=0;i<Math.floor(w/2.3);i++){const xx=x-w/2+1.35+i*2.3;
   for(let y=1.5;y<h-.7;y+=2.6){slab(p,trim,xx,y,f,1.18,1.56,.12);slab(p,glass,xx,y,f+side*.085,.88,1.24,.1);slab(p,bronze,xx,y,f+side*.16,.08,1.24,.1);slab(p,limestone,xx,y-.8,f,1.43,.16,.5)}
  }
 }
}
function palm(p,x,z,s){
 mesh(cyl,bronze,p,x,2.7*s,z,.35*s,5.4*s,.35*s,0,0,.035);
 for(let i=0;i<11;i++){const a=i*.571;for(let j=0;j<3;j++){
  const r=(j+.55)*.86*s, o=mesh(blade,i%3?leaves:leafLight,p,x+Math.sin(a)*r,(5.1+Math.sin((j+1)*.96)*.65-j*.15)*s,z+Math.cos(a)*r,.65*s,1.6*s,.36*s);
  o.rotation.order='YXZ';o.rotation.set(1.10+j*.33,a,0,'YXZ');
 }}
}
function sign(p,txt,x,y,z,w,h){
 const c=document.createElement('canvas');c.width=1024;c.height=192;const a=c.getContext('2d');a.fillStyle='#1e4849';a.fillRect(0,0,1024,192);a.strokeStyle='#c5a77c';a.lineWidth=7;a.strokeRect(12,12,1000,168);a.fillStyle='#f3ddbd';a.textAlign='center';a.textBaseline='middle';a.font='bold 72px Tahoma, sans-serif';a.fillText(txt,512,96,945);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
 slab(p,new T.MeshStandardMaterial({map}),x,y,z,w,h,.12);
}
function archPanel(p,x,y,z,w,h,face=1){
 const r=w/2, shoulder=h-r, shape=new T.Shape();
 shape.moveTo(-r,0);shape.lineTo(r,0);shape.lineTo(r,shoulder);
 shape.absarc(0,shoulder,r,0,Math.PI,false);shape.lineTo(-r,0);
 const geo=new T.ExtrudeGeometry(shape,{depth:.06,bevelEnabled:false,curveSegments:12});
 const arch=new T.Mesh(geo,charcoal);arch.position.set(x,y,z);arch.rotation.y=face===1?0:Math.PI;arch.castShadow=arch.receiveShadow=true;p.add(arch);
 for(const side of [-1,1])slab(p,limestone,x+side*(r+.10),y+shoulder/2,z,.2,shoulder,.34);
 for(let i=0;i<13;i++){const a=(i+.5)*Math.PI/13;
  mesh(box,i%3?limestone:sand,p,x+Math.cos(a)*(r+.1),y+shoulder+Math.sin(a)*(r+.1),z,.24,.30,.38,0,0,a);
 }
 for(const dx of [-.30,0,.30])slab(p,bronze,x+dx,y+shoulder*.52,z+face*.10,.047,shoulder,.055);
 slab(p,bronze,x,y+.06,z,w+.4,.12,.62);
}
function bake(group,scene){
 group.updateMatrixWorld(true);const bins=new Map();
 for(const o of group.children){const key=o.geometry.uuid+o.material.uuid;if(!bins.has(key))bins.set(key,[]);bins.get(key).push(o)}
 for(const arr of bins.values()){const m=new T.InstancedMesh(arr[0].geometry,arr[0].material,arr.length);arr.forEach((o,i)=>m.setMatrixAt(i,o.matrixWorld));m.castShadow=m.receiveShadow=true;scene.add(m)}
}
function weaponModel(slot){
 const g=new T.Group(),body=material(slot?0x41636b:0x687977,.55,.45),steel=material(0x263337,.7,.43),strap=material(0x754938),orange=material(0xe1ae67);
 const part=(mat,x,y,z,w,h,d,r=0)=>mesh(box,mat,g,x,y,z,w,h,d,r);
 const len=slot?.48:.85;
 part(body,0,0,0,.16,.15,len);part(steel,0,.087,-len*.20,.105,.045,len*.79);part(steel,0,-.14,.10,.11,.24,.14,-.22);
 part(strap,0,-.16,.10,.12,.1,.15,-.22);part(steel,0,-.085,-.07,.105,.06,.24);
 if(!slot){part(body,0,-.04,.54,.13,.16,.31);part(steel,0,-.18,-.04,.115,.3,.13,-.13);part(body,0,0,-.46,.14,.13,.31);part(steel,0,.15,-.06,.12,.09,.15);part(mint,0,.15,.021,.075,.04,.012)}
 const tube=mesh(cyl,steel,g,0,.015,-len*.58,.083,.25,.083,Math.PI/2);
 for(let i=0;i<(slot?4:8);i++)part(steel,0,.044,-len*.43+i*.046,.165,.053,.019);
 part(orange,.082,.014,.05,.006,.035,.09);part(steel,0,.11,-len*.48,.04,.07,.035);
 const glove=material(0x59463d),sleeve=material(0x53655f);
 mesh(sphere,glove,g,.04,-.16,.17,.19,.20,.19);part(sleeve,.075,-.25,.33,.16,.16,.33,-.24);
 if(!slot){mesh(sphere,glove,g,-.035,-.085,-.28,.19,.16,.19);part(sleeve,-.13,-.16,-.13,.15,.15,.29,-.3)}
 return g;
}
function avatar(team){
 const g=new T.Group(),suit=team?clay:glass,visor=new T.MeshBasicMaterial({color:team?0xffbb89:0xa6ebd9});
 const legs=[];for(const i of [-1,1]){legs.push(slab(g,charcoal,i*.15,.43,0,.21,.84,.23));slab(g,suit,i*.32,1.17,-.07,.19,.54,.22)}
 slab(g,suit,0,1.12,0,.5,.68,.32);slab(g,charcoal,0,1.24,-.15,.41,.36,.12);mesh(sphere,charcoal,g,0,1.68,0,.41,.46,.39);slab(g,visor,0,1.71,-.17,.31,.094,.07);slab(g,charcoal,.23,1.17,-.30,.12,.12,.52);return {g,legs};
}
export function createScene(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.14;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(68,1,.07,270),handScene=new T.Scene(),handCam=new T.PerspectiveCamera(57,1,.015,8);
 scene.fog=new T.FogExp2(0xd9b69c,.0095);
 const sky=new T.Mesh(new T.SphereGeometry(230,40,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{sun:{value:new T.Vector3(-.48,.19,-.86).normalize()}},vertexShader:'varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 dir; uniform vec3 sun; void main(){vec3 n=normalize(dir);float h=max(n.y,0.);vec3 col=mix(vec3(.91,.67,.53),vec3(.25,.43,.55),smoothstep(0.,.47,h));float d=max(dot(n,sun),0.);col+=vec3(.30,.18,.06)*pow(d,22.)+vec3(.55,.49,.32)*smoothstep(.9990,.9994,d);gl_FragColor=vec4(col,1.);}' }));scene.add(sky);
 const hemi=new T.HemisphereLight(0xffefdd,0x9c9b96,1.95),sun=new T.DirectionalLight(0xffd2a1,3.05);sun.position.set(-31,39,-28);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-44,right:44,top:46,bottom:-44,near:.5,far:120});sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.025;sun.shadow.bias=-.00025;scene.add(hemi,sun);
 const geo=new T.Group();slab(geo,pavement(),0,-.27,0,98,.5,147);
 for(const [x,z,w,d,h] of solids){
  const isKiosk=h>=3.5;slab(geo,isKiosk?sand:shade,x,h/2,z,w,h,d);
  slab(geo,limestone,x,h-.03,z,w+.08,.15,d+.08);
  if(isKiosk){for(let j=-1;j<=1;j++){slab(geo,charcoal,x+w/2+.02,1.69,z+j*2,.05,1.45,1.48);slab(geo,bronze,x+w/2+.08,1.7,z+j*2,.08,1.45,.13)}
   slab(geo,glass,x,1.9,z+d/2+.06,w*.72,1.15,.1);slab(geo,bronze,x,2.68,z+d/2+.27,w+.15,.12,.73)}
  else{for(const a of [-1,1])slab(geo,bronze,x+a*w*.36,h*.52,z,.13,h*1.01,d+.045);slab(geo,trim,x,.20,z,w+.02,.18,d+.02)}
 }
 for(const side of [-1,1]){
  slab(geo,sand,side*20.2,1.6,0,2.35,3.2,51);slab(geo,limestone,side*20.2,3.21,0,2.65,.23,51);
  slab(geo,sand,0,1.55,side*25.4,42,3.1,2.5);
  for(let j=-2;j<=2;j++){const z=j*10;facade(geo,side*25.8,z,9,5.4+rand()*3,8.4,j%2?limestone:sand);palm(geo,side*21.9,z+4.3,.92+rand()*.22)}
 }
 facade(geo,2,-31,25,7,11,sand);
 for(let i=0;i<6;i++)archPanel(geo,-7.5+i*3.65,.04,-25.32,2.25,3.9);
 for(let i=0;i<54;i++){const xx=-10+i*.45;
  mesh(box,i%2?glass:bronze,geo,xx,4.78,-25.35,.23,.23,.10,0,0,Math.PI/4);
 }
 tower(geo,7,-29,15.7,1.34);tower(geo,-16,-28,10.9,.84);
 sign(geo,'سكة الوصل   /   SIKKA RELAY',1,5.75,-25.39,10.8,1.62);
 for(let i=0;i<8;i++){const x=-11+i*3;slab(geo,bronze,x,3.25,-23.75,.24,6.5,.24);slab(geo,bronze,x,6.5,-25.1,.17,.17,3.7)}
 slab(geo,trim,0,6.55,-23.75,23,.23,.25);
 for(const side of [-1,1]){const x=side*10.0,z=side*6;
  for(let k=-2;k<=2;k++)slab(geo,bronze,x+k*.73,2.85,z+4.68,.065,.10,1.7);
  const awning=mesh(box,glass,geo,x,2.76,z+4.88,4.21,.09,1.25,.14);
  for(let k=-3;k<=3;k++)slab(geo,limestone,x+k*.57,2.74,z+5.45,.12,.16,.12);
  slab(geo,trim,x,3.77,z,4.35,.16,7.9);
  for(const zz of [-2.8,2.8]){slab(geo,shade,x,4.02,z+zz,1.44,.39,.89);
   for(let k=0;k<5;k++)slab(geo,bronze,x-.5+k*.24,4.23,z+zz,.08,.04,.72)}
 }
 for(let i=0;i<41;i++){const x=-86+i*4.5,z=-56-rand()*49,w=1.9+rand()*3,h=5+rand()*19,d=2+rand()*3;slab(geo,i%3?glass:trim,x,h/2,z,w,h,d);for(let j=2;j<h;j+=2.4)slab(geo,mint,x,j,z,w+.04,.10,d+.04);if(i%4===0)slab(geo,glass,x,h+1,z,w*.54,2.4,d*.57)}
 for(let i=0;i<7;i++){const w=3.8-i*.42,h=7.4;slab(geo,mint,-.3+i*.10,3.7+i*6.1,-79,w,h,w*.76)}
 mesh(cyl,charcoal,geo,.3,46,-79,.12,10,.12);
 for(const x of [-6.8,6.8])for(const z of [-18,18]){slab(geo,bronze,x,1.7,z,.12,3.4,.12);slab(geo,lamp,x,3.32,z,.36,.43,.36)}
 for(let i=0;i<22;i++){const x=-19+i*1.8, y=7.3-1.6*Math.sin(i/21*Math.PI);slab(geo,charcoal,x,y,-16,.99,.035,.035);if(i%2===0)mesh(sphere,lamp,geo,x,y-.14,-16,.13,.2,.13)}
 for(let i=0;i<48;i++){const a=i*Math.PI/24;slab(geo,i%4===0?white:mint,Math.sin(a)*3.15,.026,Math.cos(a)*3.15,.30,.035,.12,a)}
 for(const s of [-1,1]){slab(geo,bronze,s*3.7,.018,0,.05,.025,44);slab(geo,bronze,0,.018,s*6.7,36,.025,.055)}
 bake(geo,scene);
 const hand=new T.Group(),guns=gearModels();hand.add(...guns);handScene.add(hand,new T.HemisphereLight(0xffebcb,0x556377,2.1));const key=new T.DirectionalLight(0xffd5af,2.25);key.position.set(-2,4,-1);handScene.add(key);
 const flash=new T.Mesh(new T.OctahedronGeometry(.105),new T.MeshBasicMaterial({color:0xffe3a3}));hand.add(flash);
 const actors=new Map(),spot=new T.Vector3();let recoil=0,quality='high',camReady=false,localX=0,localZ=0;
 function gearModels(){return [weaponModel(0),weaponModel(1)]}
 function resize(){const w=innerWidth,h=innerHeight;renderer.setPixelRatio(Math.min(devicePixelRatio,quality==='low'?.8:quality==='medium'?1.2:1.65));renderer.setSize(w,h,false);cam.aspect=handCam.aspect=w/h;cam.updateProjectionMatrix();handCam.updateProjectionMatrix()}
 addEventListener('resize',resize);resize();
 return {quality(v){quality=v;renderer.shadowMap.enabled=v!=='low';resize()},kick(){recoil=1},reset(){camReady=false;for(const a of actors.values())scene.remove(a.g);actors.clear()},draw({playing,state,me,aim,time,dt,move}){
 sky.position.copy(cam.position);if(!playing||!me){camReady=false;const a=time*.048;cam.position.set(7.2+Math.sin(a)*1.7,4.8+Math.sin(a*.7)*.25,20.8+Math.cos(a));cam.lookAt(.5,5.5,-24)}
 else{
  if(!camReady||Math.hypot(localX-me.x,localZ-me.z)>2){localX=me.x;localZ=me.z;camReady=true}
  const t=1-Math.exp(-dt*28);localX+=(me.x-localX)*t;localZ+=(me.z-localZ)*t;
  const bob=move&&me.hp>0?Math.sin(time*11)*.027:0;
  cam.position.set(localX,me.hp>0?1.62+bob:.68,localZ);cam.rotation.order='YXZ';cam.rotation.set(aim.pitch,aim.yaw,0,'YXZ');
  const present=new Set();for(const p of state.players){if(p.id===me.id)continue;present.add(p.id);let a=actors.get(p.id);if(!a){a=avatar(p.team);actors.set(p.id,a);scene.add(a.g);a.g.position.set(p.x,0,p.z)}
    a.g.position.lerp(spot.set(p.x,0,p.z),Math.min(1,dt*16));a.g.rotation.y=p.yaw;a.g.visible=p.hp>0;
    a.legs.forEach((leg,i)=>leg.rotation.x=Math.sin(p.walk*3.6+i*Math.PI)*.28)}
  for(const [id,a] of actors)if(!present.has(id)){scene.remove(a.g);actors.delete(id)}
  guns.forEach((g,i)=>g.visible=i===me.slot);const reload=me.reloadAt?Math.sin(Math.PI*Math.min(1,Math.max(0,(me.reloadAt-state.clock)/(me.slot?1.02:1.48)))):0;
  recoil=Math.max(0,recoil-dt*8.5);hand.scale.setScalar(.78);hand.position.set(.235,-.245+bob*.6-.14*reload,-.58+recoil*.085);hand.rotation.set(.045+recoil*.14-.56*reload,-.13,.025-.55*reload);flash.position.set(0,.017,me.slot?-.42:-.66);flash.visible=recoil>.67;flash.rotation.z=time*40;
 }
 renderer.autoClear=true;renderer.render(scene,cam);if(playing&&me?.hp>0){renderer.autoClear=false;renderer.clearDepth();renderer.render(handScene,handCam)}
 }};
}
