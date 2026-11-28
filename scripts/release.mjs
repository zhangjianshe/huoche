import fs from 'node:fs';
const version=process.argv[2];if(!/^\d+\.\d+\.\d+$/.test(version||''))throw Error('Usage: npm run release -- 1.4.1');
const game=new URL('../public/index.html',import.meta.url),text=fs.readFileSync(game,'utf8');if(!/const GAME_RELEASE='\d+\.\d+\.\d+'/.test(text))throw Error('Game release constant missing');
fs.writeFileSync(game,text.replace(/const GAME_RELEASE='\d+\.\d+\.\d+'/,`const GAME_RELEASE='${version}'`));
fs.writeFileSync(new URL('../public/version.json',import.meta.url),JSON.stringify({version},null,2)+'\n');
const pkg=new URL('../package.json',import.meta.url),data=JSON.parse(fs.readFileSync(pkg,'utf8'));data.version=version;fs.writeFileSync(pkg,JSON.stringify(data,null,2)+'\n');
console.log(`Prepared ${version}. Publish the game and version.json together to offer this update.`);
