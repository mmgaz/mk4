import {build} from 'esbuild';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const target=process.argv[2]||'M7MD-STRIKE-Preview.html';
const js=await build({entryPoints:['public/client.js'],bundle:true,minify:true,write:false,legalComments:'inline',plugins:[{name:'three-local',setup(b){b.onResolve({filter:/^\/three\.js$/},()=>({path:resolve('node_modules/three/build/three.module.min.js')}))}}]});
const css=await readFile('public/style.css','utf8');
const original=await readFile('public/index.html','utf8');
const html=original.replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>').replace('<script type="module" src="client.js"></script>',()=>'<script>window.__TRAINING_PREVIEW__=true;</script><script>'+js.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')+'</script>');
await writeFile(target,html);
