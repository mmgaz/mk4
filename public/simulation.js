// All distances are game metres. The renderer uses this same list for solid cover.
export const bounds = { x: 19, z: 24 };
export const solids = [
  [-10,-6,5,9,3.6], [10,6,5,9,3.6], [9,-10,5,4,2.4], [-9,10,5,4,2.4],
  [-4,-3,3.5,2.5,1.55], [4,3,3.5,2.5,1.55], [-14,14,3,3,2.15], [14,-14,3,3,2.15],
  [-14,-15,3,4,2.15], [14,15,3,4,2.15],
  [-16,1,1.2,4,3.4], [16,-1,1.2,4,3.4]
];
export const gear = [
  {name:'NAHL // R7',mag:24,damage:30,delay:.16,reload:1.48},
  {name:'SAQR // P4',mag:10,damage:43,delay:.31,reload:1.02}
];
export const step = 1/30;
export const goal = 30;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const emptyInput=()=>({forward:0,side:0,yaw:0,pitch:0,fire:false,reload:false,slot:0,sprint:false});
function clear(x,z,r) {
  return Math.abs(x)<=bounds.x-r && Math.abs(z)<=bounds.z-r &&
    !solids.some(([cx,cz,w,d])=>Math.abs(x-cx)<w/2+r && Math.abs(z-cz)<d/2+r);
}
export function travel(p,input,dt) {
  const f=clamp(input.forward||0,-1,1), s=clamp(input.side||0,-1,1), l=Math.max(1,Math.hypot(f,s));
  const v=(input.sprint && f>0 && !input.fire ? 6.8:4.65)*dt/l;
  const dx=(s*Math.cos(p.yaw)-f*Math.sin(p.yaw))*v, dz=(-f*Math.cos(p.yaw)-s*Math.sin(p.yaw))*v;
  if(clear(p.x+dx,p.z,.4))p.x+=dx;
  if(clear(p.x,p.z+dz,.4))p.z+=dz;
}
export function sightDistance(x,z,dx,dz) {
  let nearest=90;
  for(const [cx,cz,w,d] of solids){
    let a=0,b=nearest;
    for(const [origin,dir,lo,hi] of [[x,dx,cx-w/2,cx+w/2],[z,dz,cz-d/2,cz+d/2]]){
      if(Math.abs(dir)<.00001){if(origin<lo||origin>hi)b=-1;continue}
      const t1=(lo-origin)/dir,t2=(hi-origin)/dir;
      a=Math.max(a,Math.min(t1,t2));b=Math.min(b,Math.max(t1,t2));
    }
    if(b>=a)nearest=a;
  }
  return nearest;
}
export function newMatch(cap=1,training=false){return {cap,training,players:[],phase:'waiting',score:[0,0],time:180,clock:0,events:[],serial:0,winner:null}}
export function addPlayer(m,id,name,bot=false){
  if(m.players.length>=m.cap*2)return null;
  const a=m.players.filter(p=>p.team===0).length,b=m.players.length-a;
  const team=a<=b?0:1,index=team?b:a;
  const p={id,name,bot,team,spawn:index,x:0,z:0,yaw:0,pitch:0,kills:0,deaths:0,seq:0,input:emptyInput(),slot:0,ammo:[24,10],fireAt:0,reloadAt:0,backAt:0,walk:0};
  spawn(p);m.players.push(p);
  if(m.phase==='waiting'&&m.players.length===m.cap*2)m.phase='live';
  return p;
}
function spawn(p){p.x=[0,4,-4,8,-8][p.spawn]??0;p.z=p.team?-19:19;p.yaw=p.team?Math.PI:0;p.pitch=0;p.hp=100;p.armor=50;p.backAt=0;p.reloadAt=0;p.ammo=gear.map(g=>g.mag);p.input=emptyInput();p.input.yaw=p.yaw}
function event(m,kind,p,extra={}){m.events.push({n:++m.serial,kind,id:p.id,x:p.x,z:p.z,...extra});if(m.events.length>40)m.events.shift()}
export function setInput(p,v){
  if(!v||!Number.isFinite(v.yaw)||!Number.isFinite(v.pitch))return;
  p.input={forward:clamp(Number(v.forward)||0,-1,1),side:clamp(Number(v.side)||0,-1,1),yaw:v.yaw%(2*Math.PI),pitch:clamp(v.pitch,-1.35,1.35),fire:v.fire===true,reload:v.reload===true,slot:v.slot===1?1:0,sprint:v.sprint===true};
  if(Number.isSafeInteger(v.seq))p.seq=v.seq;
}
function botInput(m,p){
  const enemy=m.players.filter(q=>q.team!==p.team&&q.hp>0).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0];
  if(!enemy)return;
  const d=Math.hypot(enemy.x-p.x,enemy.z-p.z);
  const angle=-Math.atan2(enemy.x-p.x, -(enemy.z-p.z));
  const visible=sightDistance(p.x,p.z,-Math.sin(angle),-Math.cos(angle))>=d-.4;
  let yaw=angle;
  const onPoint=Math.hypot(p.x,p.z)<3;
  if(!visible || d>22)yaw=-Math.atan2(-p.x,p.z);
  p.input={...emptyInput(),yaw:yaw+Math.sin(m.clock*2.4)*.045,forward:onPoint?0:1,side:onPoint?.25*Math.sin(m.clock):0,fire:visible&&d<23&&Math.sin(m.clock*1.9)>.05,reload:p.ammo[0]===0};
}
function shoot(m,p){
  const g=gear[p.slot];p.ammo[p.slot]--;p.fireAt=m.clock+g.delay;
  const dx=-Math.sin(p.yaw),dz=-Math.cos(p.yaw);
  let nearest=sightDistance(p.x,p.z,dx,dz),hit;
  for(const q of m.players){
    if(q.team===p.team||q.hp<=0)continue;
    const x=q.x-p.x,z=q.z-p.z,t=x*dx+z*dz;
    if(t<=0||t>=nearest||Math.abs(x*dz-z*dx)>.48)continue;
    const h=1.62+Math.tan(p.pitch)*t;
    if(h<.12||h>1.94)continue;
    nearest=t;hit=q;
  }
  event(m,'shot',p,{slot:p.slot,hit:hit?.id||null});
  if(!hit)return;
  const absorbed=Math.min(hit.armor,g.damage);hit.armor-=absorbed;hit.hp=Math.max(0,hit.hp-(g.damage-absorbed));
  if(!hit.hp){p.kills++;hit.deaths++;hit.backAt=m.clock+2.4;hit.reloadAt=0;m.score[p.team]+=3;event(m,'down',hit,{by:p.id})}
}
export function advance(m,dt=step){
  if(m.phase!=='live')return;
  m.clock+=dt;m.time=Math.max(0,m.time-dt);
  for(const p of m.players){
    if(p.hp<=0){if(m.clock>=p.backAt)spawn(p);continue}
    if(p.bot)botInput(m,p);
    const v=p.input;p.yaw=v.yaw;p.pitch=v.pitch;
    const x=p.x,z=p.z;travel(p,v,dt);p.walk+=Math.hypot(x-p.x,z-p.z);
    if(v.slot!==p.slot){p.slot=v.slot;p.reloadAt=0;p.fireAt=Math.max(p.fireAt,m.clock+.19)}
    if(p.reloadAt&&m.clock>=p.reloadAt){p.ammo[p.slot]=gear[p.slot].mag;p.reloadAt=0}
    if(v.reload && !p.reloadAt && p.ammo[p.slot]<gear[p.slot].mag){p.reloadAt=m.clock+gear[p.slot].reload;event(m,'reload',p)}
    if(v.fire && p.ammo[p.slot] && !p.reloadAt && m.clock>=p.fireAt)shoot(m,p);
  }
  const on=m.players.filter(p=>p.hp>0&&Math.hypot(p.x,p.z)<3.2);
  const teams=new Set(on.map(p=>p.team));
  if(teams.size===1)m.score[on[0].team]+=dt;
  if(m.time<.001||m.score.some(s=>s>=goal)){
    m.phase='over';m.winner=Math.abs(m.score[0]-m.score[1])<.001?-1:Number(m.score[1]>m.score[0]);
  }
}
export function snapshot(m){
  return {phase:m.phase,cap:m.cap,score:m.score.map(s=>Math.min(goal,Math.floor(s+1e-6))),time:m.time,clock:m.clock,events:m.events,winner:m.winner,players:m.players.map(({input,fireAt,spawn,...p})=>p)};
}
