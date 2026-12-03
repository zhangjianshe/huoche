import fs from 'node:fs';
import crypto from 'node:crypto';
const version=process.argv[2];if(!/^\d+\.\d+\.\d+$/.test(version||''))throw Error('Usage: npm run release -- 1.4.6');
const game=new URL('../public/index.html',import.meta.url),text=fs.readFileSync(game,'utf8');if(!/const GAME_RELEASE='\d+\.\d+\.\d+'/.test(text))throw Error('Game release constant missing');
const content=text.replace(/const GAME_RELEASE='\d+\.\d+\.\d+'/,`const GAME_RELEASE='${version}'`).replace(/^\uFEFF/,'').replace(/\r\n/g,'\n');
fs.writeFileSync(game,content);const contentSha256=crypto.createHash('sha256').update(content).digest('hex');
fs.writeFileSync(new URL('../public/version.json',import.meta.url),JSON.stringify({version,contentSha256},null,2)+'\n');
const pkg=new URL('../package.json',import.meta.url),data=JSON.parse(fs.readFileSync(pkg,'utf8'));data.version=version;fs.writeFileSync(pkg,JSON.stringify(data,null,2)+'\n');console.log(`Prepared consistent release ${version} (${contentSha256.slice(0,12)}).`);

const offlineWorker=new URL('../public/sw.js',import.meta.url);if(fs.existsSync(offlineWorker))fs.writeFileSync(offlineWorker,fs.readFileSync(offlineWorker,'utf8').replace(/const SHELL_CACHE='[^']+'/,"const SHELL_CACHE='huoche-shell-"+version+"-"+contentSha256.slice(0,12)+"'"));
