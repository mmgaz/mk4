import {createScene} from './scene.js';
import {makeAudio} from './audio.js';
import {messages} from './language.js';
import {step,gear,newMatch,addPlayer,setInput,advance,snapshot,emptyInput,travel} from './simulation.js';
const $=id=>document.getElementById(id),canvas=$('world'),audio=makeAudio();
let pref={lang:'en',quality:'high',sound:.65,sens:1,name:''};
try{Object.assign(pref,JSON.parse(localStorage.getItem('strike.prefs')||'{}'))}catch{}
const save=()=>{try{localStorage.setItem('strike.prefs',JSON.stringify(pref))}catch{}};
const t=k=>messages[pref.lang]?.[k]||messages.en[k]||k;
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let renderer;try{renderer=createScene(canvas);renderer.quality(pref.quality)}catch(e){console.error(e)}
audio.volume(pref.sound);
let mode='',panel='',state=null,own='',roomCode='',socket=null,sim=null,aim={yaw:0,pitch:0},keys=new Set(),trigger=false,slot=0;
let last=performance.now(),acc=0,sendAcc=0,seq=0,pending=[],lastHealth=150,serial=0,walked=new Map(),fps=0,frames=0,elapsed=0,latency=null,lastPing=0,active=false,lockedOnce=false,lockStarted=0,settingsFrom='',scoreFrom='',toastTimer,netError='',buttonTimer=0;
const me=()=>state?.players.find(p=>p.id===own),online=()=>location.protocol==='http:'||location.protocol==='https:';
function txt(id,v){if($(id).textContent!==v)$(id).textContent=v}
function lang(){
 if(!messages[pref.lang])pref.lang='en';document.documentElement.lang=pref.lang;document.documentElement.dir=pref.lang==='ar'?'rtl':'ltr';
 document.querySelectorAll('[data-t]').forEach(el=>el.textContent=t(el.dataset.t));txt('lang',pref.lang==='en'?'العربية':'English');$('close').ariaLabel=t('close');$('pauseBtn').ariaLabel=t('pause');if(panel)renderPanel();hud();
}
function toast(v){txt('toast',v);$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2400)}
function show(p){panel=p;$('veil').hidden=!p;keys.clear();trigger=false;if(p&&document.pointerLockElement===canvas)document.exitPointerLock();if(p)renderPanel()}
function action(id,k,primary=false){return '<button id="'+id+'" class="'+(primary?'primary':'')+'">'+esc(t(k))+'</button>'}
function bind(id,fn){const el=$(id);if(el)el.onclick=fn}
function setLang(v){pref.lang=v;save();lang()}
function select(id,key,values,chosen){return '<label>'+esc(t(key))+'<select id="'+id+'">'+values.map(([v,l])=>'<option value="'+v+'" '+(String(chosen)===String(v)?'selected':'')+'>'+esc(l)+'</option>').join('')+'</select></label>'}
function renderPanel(){
 const body=$('panelBody');$('close').hidden=['wait','over','ready'].includes(panel);
 let title=panel,html='';
 if(panel==='create'||panel==='join'){
  const join=panel==='join';title=join?'join':'create';
  html='<form id="roomForm"><label>'+t('name')+'<input id="nick" maxlength="18" autocomplete="off" placeholder="Falcon" value="'+esc(pref.name)+'"></label>'+
   (join?'<label>'+t('code')+'<input id="codeInput" maxlength="6" autocomplete="off" autocapitalize="characters" required pattern="[A-Za-z2-9]{6}" dir="ltr"></label>':select('capacity','format',[['1',t('duel')],['5',t('team')]],'1'))+
   '<p class="muted">'+t('relay')+'</p><div class="err" id="formError" role="status">'+esc(netError?t(netError):'')+'</div><button id="submitRoom" class="primary">'+t(join?'connect':'host')+'</button></form>';
 }else if(panel==='training'){title='training';html='<p>'+t('trainingHint')+'</p><p>'+t('relay')+'</p><p class="muted">'+t('controls')+'</p>'+action('begin','begin',true)}
 else if(panel==='wait'){
  title='wait';html='<p>'+t('share')+'</p><div class="row"><strong class="code">'+esc(roomCode)+'</strong>'+action('copy','copy')+'</div><p id="count"></p><div id="roster"></div>'+action('leave','leave');
 }else if(panel==='settings'){
  title='settings';html=select('quality','quality',['low','medium','high'].map(k=>[k,t(k)]),pref.quality)+
   '<label>'+t('sound')+' <output id="volOut">'+Math.round(pref.sound*100)+'%</output><input type="range" id="vol" min="0" max="100" value="'+Math.round(pref.sound*100)+'"></label>'+
   '<label>'+t('sens')+' <output id="senOut">'+Number(pref.sens).toFixed(2)+'×</output><input type="range" id="sen" min="25" max="250" value="'+Math.round(pref.sens*100)+'"></label>'+
   select('language','language',[['en','English'],['ar','العربية']],pref.lang)+action('back','back');
 }else if(panel==='ready'||panel==='pause'){
  title=panel==='ready'?'ready':'pause';html='<p>'+t('relay')+'</p><p class="muted">'+t('controls')+'</p><div class="stack">'+action('resume',panel==='ready'?'ready':'resume',true)+action('score','scoreboard')+action('opts','settings')+action('exit','leaveGame')+'</div>';
 }else if(panel==='board'||panel==='over'){
  title=panel==='over'?'finished':'scoreboard';html='<div id="boardRows"></div><div class="stack">'+(panel==='over'?(mode==='training'?action('again','again',true):'')+action('exit','leaveGame'):action('back','back'))+'</div>';
 }
 txt('pTitle',t(title));body.innerHTML=html;
 const f=$('roomForm');if(f)f.onsubmit=e=>{e.preventDefault();openRoom(panel)};
 bind('begin',train);bind('again',train);bind('leave',home);bind('exit',home);bind('resume',startControl);
 bind('copy',async()=>{try{await navigator.clipboard.writeText(roomCode);toast(t('copied'))}catch{const r=document.createRange();r.selectNodeContents(document.querySelector('.code'));getSelection().removeAllRanges();getSelection().addRange(r)}});
 bind('opts',()=>{settingsFrom=panel;show('settings')});bind('score',()=>{scoreFrom=panel;show('board')});bind('back',closePanel);
 if($('quality')){$('quality').onchange=e=>{pref.quality=e.target.value;renderer?.quality(pref.quality);save()};
 $('vol').oninput=e=>{pref.sound=e.target.value/100;audio.volume(pref.sound);txt('volOut',Math.round(pref.sound*100)+'%');save()};$('vol').onchange=()=>{audio.unlock();audio.play('confirm')};
 $('sen').oninput=e=>{pref.sens=e.target.value/100;txt('senOut',pref.sens.toFixed(2)+'×');save()};$('language').onchange=e=>setLang(e.target.value)}
 updateLobby();updateBoard();
}
function closePanel(){if(panel==='settings')show(settingsFrom);else if(panel==='board')show(scoreFrom);else if(panel==='pause')startControl();else if(!['wait','over','ready'].includes(panel)){if(socket&&!active)endSocket();show('')}}
function updateLobby(){if(panel!=='wait'||!state||!$('count'))return;txt('count',t('waiting')+' · '+state.players.length+' / '+(state.cap*2));const html=state.players.map(p=>'<div class="line"><b>'+esc(p.name)+'</b><span>'+t(p.team?'amber':'teal')+'</span></div>').join('');if($('roster').innerHTML!==html)$('roster').innerHTML=html}
function updateBoard(){if(!['board','over'].includes(panel)||!state||!$('boardRows'))return;const h='<p>'+t('teal')+' '+state.score[0]+' – '+state.score[1]+' '+t('amber')+(state.phase==='over'?' · '+(state.winner===-1?t('tie'):t('winner')+' '+t(state.winner?'amber':'teal')):'')+'</p><table class="board"><thead><tr>'+['player','teamLabel','elims','deaths'].map(k=>'<th>'+t(k)+'</th>').join('')+'</tr></thead><tbody>'+state.players.map(p=>'<tr><td>'+esc(p.name)+(p.bot?' ['+t('bot')+']':'')+'</td><td>'+t(p.team?'amber':'teal')+'</td><td>'+p.kills+'</td><td>'+p.deaths+'</td></tr>').join('')+'</tbody></table><p></p>';if($('boardRows').innerHTML!==h)$('boardRows').innerHTML=h}
function endSocket(){const s=socket;socket=null;if(s){s.onclose=s.onmessage=s.onerror=null;s.close()}clearTimeout(buttonTimer)}
function home(){endSocket();document.exitPointerLock?.();mode='';own='';roomCode='';state=sim=null;active=false;netError='';pending=[];keys.clear();walked.clear();latency=null;renderer?.reset();document.body.classList.remove('playing');$('hud').hidden=true;show('')}
function enter(){const p=me();if(!p)return;active=true;aim={yaw:p.yaw,pitch:p.pitch};slot=p.slot;serial=0;walked.clear();lastHealth=p.hp+p.armor;document.body.classList.add('playing');$('hud').hidden=false;show('ready')}
function train(){home();if(!renderer){toast(t('noGL'));return}audio.unlock();mode='training';sim=newMatch(1,true);own='local';addPlayer(sim,own,pref.name||t('validName'));addPlayer(sim,'practice-bot','Atlas',true);state=snapshot(sim);enter();startControl()}
function startControl(){audio.unlock();show('');keys.clear();if(document.pointerLockElement!==canvas){try{canvas.requestPointerLock()?.catch(()=>toast(t('follow')))}catch{toast(t('follow'))}}}
function openRoom(which){
 if(!renderer){txt('formError',t('noGL'));return}if(!online()||window.__TRAINING_PREVIEW__){txt('formError',t('noServer'));return}
 pref.name=$('nick').value.trim()||t('validName');save();const msg=which==='create'?{type:'create',cap:Number($('capacity').value),name:pref.name}:{type:'join',code:$('codeInput').value.trim().toUpperCase(),name:pref.name};
 endSocket();audio.unlock();netError='';$('submitRoom').disabled=true;txt('formError',t('connecting'));
 let s;try{s=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/match')}catch{txt('formError',t('noServer'));$('submitRoom').disabled=false;return}socket=s;
 const failure=reason=>{endSocket();if(active||panel==='wait'){home();toast(t(reason))}else{netError=reason;renderPanel()}};
 buttonTimer=setTimeout(()=>failure('noServer'),9000);s.onopen=()=>s.send(JSON.stringify(msg));s.onerror=()=>failure('noServer');s.onclose=()=>failure('lost');
 s.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch{return}
  if(m.type==='error'){failure(m.reason);return}
  if(m.type==='joined'){clearTimeout(buttonTimer);mode='online';own=m.id;roomCode=m.code;show('wait')}
  if(m.type==='pong')latency=Math.round(performance.now()-m.nonce);
  if(m.type==='state'){const prev=me();state=m.state;const p=me();if(p){pending=pending.filter(a=>a.seq>p.seq);if(p.hp>0)for(const v of pending){const projected={x:p.x,z:p.z,yaw:v.yaw};travel(projected,v,step);p.x=projected.x;p.z=projected.z}if(prev?.hp===0&&p.hp>0){aim.yaw=p.yaw;aim.pitch=p.pitch}}
   if(!active&&state.phase==='live')enter();if(state.phase==='over'&&panel!=='over')show('over');updateLobby();updateBoard();effects()}
 };
}
function effects(){const p=me();if(!p)return;
 for(const e of state.events){if(e.n<=serial)continue;serial=e.n;const dx=e.x-p.x,dz=e.z-p.z,dist=Math.hypot(dx,dz),level=e.id===own?1:Math.min(.75,4/(2+dist));audio.play(e.kind,level,(dx*Math.cos(aim.yaw)-dz*Math.sin(aim.yaw))/Math.max(1,dist),e.slot);
  if(e.kind==='shot'&&e.id===own){renderer?.kick();if(e.hit){$('marker').hidden=false;setTimeout(()=>$('marker').hidden=true,130)}}}
 for(const q of state.players){const prev=walked.get(q.id)??q.walk;if(q.walk-prev>1.55){const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);audio.play('step',q.id===own?.72:Math.min(.55,3/(d+1)),(dx*Math.cos(aim.yaw)-dz*Math.sin(aim.yaw))/Math.max(1,d));walked.set(q.id,q.walk)}else if(!walked.has(q.id))walked.set(q.id,q.walk)}
 if(lastHealth>p.hp+p.armor){$('hurt').style.opacity='.55';setTimeout(()=>$('hurt').style.opacity='0',160)}lastHealth=p.hp+p.armor;
}
function hud(){const p=me();if(!p||!active)return;txt('scoreA',String(state.score[0]));txt('scoreB',String(state.score[1]));const n=Math.ceil(state.time);txt('clock',Math.floor(n/60)+':'+String(n%60).padStart(2,'0'));txt('perf',fps+' FPS  /  '+(mode==='training'?t('trainingPing'):latency==null?'… ms':latency+' ms'));txt('vitals',t('hp')+' '+p.hp+'   /   '+t('armor')+' '+p.armor);txt('weapon',gear[p.slot].name+'   '+p.ammo[p.slot]+' / '+gear[p.slot].mag+(p.reloadAt?' · '+t('reload'):!p.ammo[p.slot]?' · '+t('empty'):''));const zones=new Set(state.players.filter(q=>q.hp&&Math.hypot(q.x,q.z)<3.2).map(q=>q.team));txt('objective',!p.hp?t('out')+' '+Math.max(0,Math.ceil(p.backAt-state.clock)):zones.size===2?t('contest'):zones.size===0?t('neutral'):zones.has(p.team)?t('hold'):t('enemy'));txt('help',t('controls'))}
function input(){return {...emptyInput(),seq:++seq,forward:+keys.has('KeyW')-+keys.has('KeyS'),side:+keys.has('KeyD')-+keys.has('KeyA'),yaw:aim.yaw,pitch:aim.pitch,fire:!panel&&trigger,reload:keys.has('KeyR'),sprint:keys.has('ShiftLeft')||keys.has('ShiftRight'),slot}}
function frame(now){
 const frameTime=Math.max(0,(now-last)/1000),dt=Math.min(.12,frameTime);last=now;frames++;elapsed+=frameTime;if(elapsed>=.6){fps=Math.round(frames/elapsed);frames=0;elapsed=0}
 if(active&&!panel){aim.yaw+=(+keys.has('ArrowLeft')-+keys.has('ArrowRight'))*dt*2.1;aim.pitch=Math.max(-1.35,Math.min(1.35,aim.pitch+(+keys.has('ArrowUp')-+keys.has('ArrowDown'))*dt*1.3))}
 if(mode==='training'&&active&&(!panel||panel==='board')&&sim.phase==='live'){acc+=dt;while(acc>=step){setInput(sim.players[0],input());advance(sim);acc-=step}state=snapshot(sim);effects();if(sim.phase==='over')show('over')}
 if(mode==='online'&&socket?.readyState===WebSocket.OPEN){if(now-lastPing>1200){socket.send(JSON.stringify({type:'ping',nonce:now}));lastPing=now}
  if(active&&state?.phase==='live'){sendAcc+=dt;while(sendAcc>=step){sendAcc-=step;const v=input();socket.send(JSON.stringify({type:'input',input:v}));pending.push(v);if(pending.length>10)pending.shift();const p=me();if(p&&p.hp){const f={x:p.x,z:p.z,yaw:v.yaw};travel(f,v,step);p.x=f.x;p.z=f.z}}}}
 if(active){hud();if(panel==='board')updateBoard()}
 renderer?.draw({playing:active,state,me:me(),aim,time:now/1000,dt,move:keys.has('KeyW')||keys.has('KeyS')||keys.has('KeyA')||keys.has('KeyD')});requestAnimationFrame(frame);
}
bind('createBtn',()=>{netError='';if(window.__TRAINING_PREVIEW__){toast(t('noServer'));return}show('create')});bind('joinBtn',()=>{netError='';if(window.__TRAINING_PREVIEW__){toast(t('noServer'));return}show('join')});bind('trainBtn',()=>show('training'));bind('lang',()=>setLang(pref.lang==='en'?'ar':'en'));bind('settingsBtn',()=>{settingsFrom='';show('settings')});bind('close',closePanel);bind('pauseBtn',()=>show('pause'));
document.addEventListener('keydown',e=>{if(!active)return;if(e.code==='Escape'){if(!panel)show('pause');else if(panel!=='over'&&panel!=='ready')closePanel();return}if(e.code==='Tab'){e.preventDefault();if(!panel){scoreFrom='';show('board')}return}if(panel)return;keys.add(e.code);if(e.code==='Digit1')slot=0;if(e.code==='Digit2')slot=1;if(e.code.startsWith('Arrow'))e.preventDefault()});
document.addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='Tab'&&panel==='board'&&scoreFrom==='')show('')});
canvas.addEventListener('mousedown',e=>{if(!active||panel||e.button!==0)return;audio.unlock();if(document.pointerLockElement!==canvas){try{canvas.requestPointerLock()?.catch(()=>{})}catch{}}trigger=true});
document.addEventListener('mouseup',()=>trigger=false);document.addEventListener('mousemove',e=>{if(!active||panel||document.pointerLockElement!==canvas)return;if(performance.now()-lockStarted<120||Math.abs(e.movementX)>170||Math.abs(e.movementY)>170)return;aim.yaw-=e.movementX*.0021*pref.sens;aim.pitch=Math.max(-1.35,Math.min(1.35,aim.pitch-e.movementY*.0021*pref.sens))});
document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement===canvas){lockedOnce=true;lockStarted=performance.now()}else if(lockedOnce){lockedOnce=false;trigger=false;keys.clear();if(active&&!panel)show('pause')}});
window.addEventListener('blur',()=>{keys.clear();trigger=false});if(window.__TRAINING_PREVIEW__){document.body.classList.add('standalone');$('trainBtn').classList.add('primary');$('createBtn').classList.remove('primary')}
lang();requestAnimationFrame(frame);
