import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomInt,randomUUID} from 'node:crypto';
import {WebSocketServer,WebSocket} from 'ws';
import {newMatch,addPlayer,advance,snapshot,setInput,step} from './public/simulation.js';
const root=fileURLToPath(new URL('./public/',import.meta.url));
const files=new Map([['/','index.html'],['/three.js','../node_modules/three/build/three.module.min.js']]);
const mime={'.js':'text/javascript','.html':'text/html; charset=utf-8','.css':'text/css'};
const server=http.createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,'http://localhost'),f=files.get(url.pathname);
    const path=f?resolve(root,f):resolve(root,'.'+decodeURIComponent(url.pathname));
    if(!f&&!path.startsWith(resolve(root)+sep))throw Error();
    const body=await readFile(path);res.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream'});res.end(body);
  }catch{res.writeHead(404);res.end();}
});
const rooms=new Map(),wss=new WebSocketServer({server,path:'/match',maxPayload:2048});
const send=(s,o)=>{if(s.readyState===WebSocket.OPEN&&s.bufferedAmount<120000)s.send(JSON.stringify(o))};
function broadcast(room){const state=snapshot(room.match);for(const s of room.clients.keys())send(s,{type:'state',state})}
function leave(s){
  const room=s.room;if(!room)return;
  room.clients.delete(s);room.match.players=room.match.players.filter(p=>p!==s.player);
  if(!room.clients.size)rooms.delete(room.code);
  else if(room.match.phase==='live'&&!room.match.players.some(p=>p.team===s.player.team)){
    room.match.phase='over';room.match.winner=1-s.player.team;
  }
  s.room=null;s.player=null;broadcast(room);
}
wss.on('connection',(s,req)=>{
  if(req.headers.origin){try{if(new URL(req.headers.origin).host!==req.headers.host){s.close(1008);return}}catch{s.close(1008);return}}
  let burst=0;const budget=setInterval(()=>burst=0,1000);budget.unref();
  s.on('message',raw=>{
    if(++burst>110)return;
    let m;try{m=JSON.parse(raw)}catch{return}if(!m||typeof m!=='object')return;
    if(m.type==='ping'){send(s,{type:'pong',nonce:m.nonce});return}
    if(m.type==='leave'){leave(s);return}
    if(m.type==='input'&&s.player){setInput(s.player,m.input);return}
    if(s.room||!['create','join'].includes(m.type))return;
    let room;
    if(m.type==='create'){
      let code;do{code=Array.from({length:6},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[randomInt(32)]).join('')}while(rooms.has(code));
      room={code,match:newMatch(m.cap===5?5:1),clients:new Map()};rooms.set(code,room);
    }else room=rooms.get(String(m.code).trim().toUpperCase());
    if(!room){send(s,{type:'error',reason:'invalidCode'});return}
    if(room.match.phase!=='waiting'||room.clients.size>=2*room.match.cap){send(s,{type:'error',reason:'full'});return}
    const name=String(m.name||'Player').trim().slice(0,18)||'Player';
    s.player=addPlayer(room.match,randomUUID(),name);s.room=room;room.clients.set(s,s.player);
    send(s,{type:'joined',id:s.player.id,code:room.code});broadcast(room);
  });
  s.on('error',()=>{});s.on('close',()=>{clearInterval(budget);leave(s)});
});
let ticks=0;setInterval(()=>{ticks++;for(const room of rooms.values()){advance(room.match,step);if(ticks%2===0)broadcast(room)}},step*1000).unref();
server.listen(Number(process.env.PORT)||3000,'0.0.0.0',()=>console.log('M7MD STRIKE listening on '+server.address().port));
