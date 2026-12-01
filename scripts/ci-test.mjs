import {spawn} from 'node:child_process';

const command=process.platform==='win32'?'npm.cmd':'npm';
const child=spawn(command,['run',process.argv[2]],{stdio:['ignore','pipe','pipe']});
let tail='';
for(const stream of [child.stdout,child.stderr])stream.on('data',chunk=>{process.stdout.write(chunk);tail=(tail+chunk).slice(-12000);});
child.on('error',error=>{console.error(error);process.exitCode=1;});
child.on('close',code=>{if(code){const detail=tail.replace(/\x1b\[[0-9;]*m/g,'').replace(/%/g,'%25').replace(/\r/g,'%0D').replace(/\n/g,'%0A');console.log(`::error title=${process.argv[2]}::${detail}`);}process.exitCode=code||0;});
