import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import WebSocket from 'ws';
import {newMatch,addPlayer,advance,step,snapshot,setInput,emptyInput,travel,solids} from '../public/simulation.js';
test('duel armor, ammo, reload, respawn and shared victory',()=>{
 const m=newMatch(),a=addPlayer(m,'a','A'),b=addPlayer(m,'b','B');setInput(a,{...emptyInput(),fire:true});
 advance(m);assert.equal(b.armor,20);assert.equal(b.hp,100);assert.equal(a.ammo[0],23);
 for(let i=0;i<24;i++)advance(m);assert.equal(b.hp,0);assert.equal(a.kills,1);assert.equal(m.score[0],3);
 setInput(a,{...emptyInput(),reload:true});advance(m);assert.ok(a.reloadAt);
 for(let i=0;i<100;i++)advance(m);assert.equal(a.ammo[0],24);assert.equal(b.hp,100);
 setInput(a,emptyInput());a.x=0;a.z=0;
 for(let i=0;i<1000;i++)advance(m);assert.equal(m.phase,'over');assert.equal(m.winner,0);assert.equal(snapshot(m).score[0],30);
});
test('solid cover stops movement and shots, contested relay stalls scoring',()=>{
 const m=newMatch(),p=addPlayer(m,'a','A'),q=addPlayer(m,'b','B');
 const [x,z,w,d]=solids[0];p.x=x;p.z=z+d/2+1;q.x=x;q.z=z-d/2-1;
 setInput(p,{...emptyInput(),fire:true,forward:1});for(let i=0;i<90;i++)advance(m);
 assert.equal(q.armor,50);assert.ok(p.z>=z+d/2+.39);
 p.x=0;p.z=1;q.x=0;q.z=-1;setInput(p,emptyInput());advance(m);assert.deepEqual(m.score,[0,0]);
 p.x=18.5;p.z=0;for(let i=0;i<60;i++)travel(p,{...emptyInput(),side:1},step);assert.ok(p.x<=18.6);
});
test('ten independent WebSockets join 5v5, sync, isolate rooms and enforce capacity',async()=>{
 const port=31984,server=spawn(process.execPath,['server.js'],{env:{...process.env,PORT:String(port)},stdio:['ignore','pipe','pipe']});const clients=[];
 async function connection(){const ws=new WebSocket('ws://127.0.0.1:'+port+'/match');const q=[];ws.on('message',b=>q.push(JSON.parse(b)));await once(ws,'open');clients.push(ws);return {ws,q}}
 async function take(c,pred){const start=Date.now();while(Date.now()-start<4000){const i=c.q.findIndex(pred);if(i>=0)return c.q.splice(i,1)[0];await new Promise(r=>setTimeout(r,10))}throw Error('message timed out')}
 try{await once(server.stdout,'data');
 const host=await connection();host.ws.send(JSON.stringify({type:'create',cap:5,name:'Test 1'}));const {code}=await take(host,m=>m.type==='joined');const ten=[host];
 for(let i=1;i<10;i++){const c=await connection();ten.push(c);c.ws.send(JSON.stringify({type:'join',code,name:'Test '+(i+1)}));await take(c,m=>m.type==='joined')}
 for(const c of ten){const {state}=await take(c,m=>m.state?.phase==='live');assert.equal(state.players.filter(p=>p.team===0).length,5);assert.equal(new Set(state.players.map(p=>p.id)).size,10)}
 const extra=await connection();extra.ws.send(JSON.stringify({type:'join',code}));assert.equal((await take(extra,m=>m.type==='error')).reason,'full');
 extra.ws.send(JSON.stringify({type:'join',code:'XXXXXX'}));assert.equal((await take(extra,m=>m.type==='error')).reason,'invalidCode');
 extra.ws.send(JSON.stringify({type:'create',cap:1}));await take(extra,m=>m.type==='joined');assert.equal((await take(extra,m=>m.state)).state.players.length,1);
 ten[9].ws.close();const short=await take(host,m=>m.state?.phase==='live'&&m.state.players.length===9);assert.equal(short.state.phase,'live');
 for(const i of [1,3,5,7])ten[i].ws.close();
 const over=await take(host,m=>m.state?.phase==='over');assert.equal(over.state.players.length,5);assert.equal(over.state.winner,0);
 assert.ok(!extra.q.some(m=>m.state?.players.length>1));
 }finally{for(const ws of clients)ws.terminate();server.kill()}
});
